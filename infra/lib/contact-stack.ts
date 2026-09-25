import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cdk from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, OutputFormat } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import type { Construct } from 'constructs';

const here = path.dirname(fileURLToPath(import.meta.url));

export interface ContactStackProps extends cdk.StackProps {
  /** Browser origins allowed to call the API (the site origins + any extras for local dev). */
  allowedOrigins: string[];
  /** Destination inbox. When undefined the API deploys but replies 503 "not configured". */
  toEmail?: string;
  /** Verified SES identity to send from. */
  fromEmail?: string;
}

/**
 * Contact form backend:  browser ──POST /contact──▶ API Gateway (HTTP API) ──▶ Lambda ──▶ SES
 *
 * Entirely usage-based: nothing runs (or bills) between submissions.
 */
export class ContactStack extends cdk.Stack {
  readonly apiUrl: string;

  constructor(scope: Construct, id: string, props: ContactStackProps) {
    super(scope, id, props);

    const configured = Boolean(props.toEmail && props.fromEmail);

    const fn = new NodejsFunction(this, 'ContactFunction', {
      description: 'Validates contact-form submissions and emails them via SES',
      entry: path.join(here, '..', 'lambda', 'contact', 'handler.ts'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      logGroup: new logs.LogGroup(this, 'ContactFunctionLogs', {
        retention: logs.RetentionDays.ONE_MONTH,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      }),
      environment: {
        ALLOWED_ORIGINS: props.allowedOrigins.join(','),
        ...(configured
          ? { CONTACT_TO_EMAIL: props.toEmail!, CONTACT_FROM_EMAIL: props.fromEmail! }
          : {}),
      },
      bundling: {
        format: OutputFormat.ESM,
        target: 'node22',
        minify: true,
        sourceMap: false,
        // The AWS SDK v3 ships inside the Node 22 runtime; keep it out of the bundle.
        externalModules: ['@aws-sdk/*'],
      },
    });

    // Least privilege: send only, only from the configured identity, only to the inbox.
    if (configured) {
      const fromDomain = props.fromEmail!.split('@')[1]!;
      fn.addToRolePolicy(
        new iam.PolicyStatement({
          sid: 'SendContactEmail',
          actions: ['ses:SendEmail'],
          resources: [
            // SES identity ARNs: the exact from-address or its domain, whichever is verified.
            cdk.Stack.of(this).formatArn({
              service: 'ses',
              resource: 'identity',
              resourceName: props.fromEmail!,
            }),
            cdk.Stack.of(this).formatArn({
              service: 'ses',
              resource: 'identity',
              resourceName: fromDomain,
            }),
          ],
          conditions: {
            StringEquals: { 'ses:FromAddress': props.fromEmail! },
            'ForAllValues:StringEquals': { 'ses:Recipients': [props.toEmail!] },
          },
        }),
      );
    }

    const api = new apigw.HttpApi(this, 'ContactApi', {
      description: 'Portfolio contact form',
      corsPreflight: {
        allowOrigins: props.allowedOrigins,
        allowMethods: [apigw.CorsHttpMethod.POST, apigw.CorsHttpMethod.OPTIONS],
        allowHeaders: ['content-type'],
        maxAge: cdk.Duration.hours(1),
      },
    });

    api.addRoutes({
      path: '/contact',
      methods: [apigw.HttpMethod.POST],
      integration: new HttpLambdaIntegration('ContactIntegration', fn),
    });

    // Gentle throttling: a portfolio form never needs more than a handful of requests/second.
    const stage = api.defaultStage?.node.defaultChild as apigw.CfnStage | undefined;
    if (stage) {
      stage.defaultRouteSettings = { throttlingBurstLimit: 10, throttlingRateLimit: 5 };
    }

    this.apiUrl = api.apiEndpoint;

    new cdk.CfnOutput(this, 'ContactApiUrl', { value: this.apiUrl });
    new cdk.CfnOutput(this, 'ContactEmailConfigured', { value: String(configured) });
  }
}
