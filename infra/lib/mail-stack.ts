import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cdk from 'aws-cdk-lib';
import * as cr from 'aws-cdk-lib/custom-resources';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction, OutputFormat } from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ses from 'aws-cdk-lib/aws-ses';
import * as sesActions from 'aws-cdk-lib/aws-ses-actions';
import type { Construct } from 'constructs';
import { lookupHostedZone } from './hosted-zone.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

export interface MailStackProps extends cdk.StackProps {
  domainName: string;
  hostedZoneId?: string;
  /** Local part of the public address, e.g. "hello" → hello@<domain>. */
  mailbox: string;
  /** Private inbox that receives forwarded mail. Never published. */
  forwardTo: string;
}

/**
 * A public address on the site's domain that forwards to a private inbox:
 *
 *   sender ──▶ MX (SES inbound) ──▶ receipt rule ──▶ S3 (raw message) ──▶ Lambda ──▶ SES send ──▶ forwardTo
 *
 * Also verifies the domain for sending (DKIM records in Route 53), so the contact form can
 * send from the same address. Nothing runs between emails; the inbox bucket keeps raw
 * messages for 30 days as a safety net.
 */
export class MailStack extends cdk.Stack {
  readonly address: string;

  constructor(scope: Construct, id: string, props: MailStackProps) {
    super(scope, id, props);
    this.address = `${props.mailbox}@${props.domainName}`;

    const zone = lookupHostedZone(this, props.domainName, props.hostedZoneId);

    // Domain identity with DKIM: makes the domain a verified sender and enables receiving.
    new ses.EmailIdentity(this, 'DomainIdentity', {
      identity: ses.Identity.publicHostedZone(zone),
    });

    // Route inbound mail for the domain to SES in this region.
    new route53.MxRecord(this, 'InboundMx', {
      zone,
      values: [{ priority: 10, hostName: `inbound-smtp.${this.region}.amazonaws.com` }],
      ttl: cdk.Duration.hours(1),
    });

    const inbox = new s3.Bucket(this, 'InboxBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      lifecycleRules: [{ expiration: cdk.Duration.days(30) }],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const forwarder = new NodejsFunction(this, 'Forwarder', {
      description: `Forwards mail for ${this.address} to the private inbox`,
      entry: path.join(here, '..', 'lambda', 'mail', 'forward.ts'),
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: cdk.Duration.seconds(20),
      logGroup: new logs.LogGroup(this, 'ForwarderLogs', {
        retention: logs.RetentionDays.ONE_MONTH,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      }),
      environment: {
        BUCKET: inbox.bucketName,
        PREFIX: 'inbox/',
        FROM_ADDRESS: this.address,
        FORWARD_TO: props.forwardTo,
      },
      bundling: {
        format: OutputFormat.ESM,
        target: 'node22',
        minify: true,
        sourceMap: false,
        externalModules: ['@aws-sdk/*'],
      },
    });
    inbox.grantRead(forwarder, 'inbox/*');
    forwarder.addToRolePolicy(
      new iam.PolicyStatement({
        sid: 'ForwardViaSes',
        actions: ['ses:SendRawEmail', 'ses:SendEmail'],
        resources: [
          cdk.Stack.of(this).formatArn({
            service: 'ses',
            resource: 'identity',
            resourceName: props.domainName,
          }),
          cdk.Stack.of(this).formatArn({
            service: 'ses',
            resource: 'identity',
            resourceName: this.address,
          }),
        ],
        conditions: { StringEquals: { 'ses:FromAddress': this.address } },
      }),
    );

    // Receipt rule: store the raw message, then invoke the forwarder. Spam/virus scanning on.
    const ruleSet = new ses.ReceiptRuleSet(this, 'RuleSet', {
      rules: [
        {
          receiptRuleName: `${props.mailbox}-forward`,
          recipients: [this.address],
          scanEnabled: true,
          tlsPolicy: ses.TlsPolicy.OPTIONAL,
          actions: [
            new sesActions.S3({ bucket: inbox, objectKeyPrefix: 'inbox/' }),
            new sesActions.Lambda({
              function: forwarder,
              invocationType: sesActions.LambdaInvocationType.EVENT,
            }),
          ],
        },
      ],
    });

    // Only one rule set can be active per region and CloudFormation cannot activate one,
    // so a tiny custom resource does it. ses:SetActiveReceiptRuleSet has no resource-level
    // permissions, hence the "*" resource on this one call (documented in the README).
    new cr.AwsCustomResource(this, 'ActivateRuleSet', {
      onCreate: {
        service: 'SES',
        action: 'setActiveReceiptRuleSet',
        parameters: { RuleSetName: ruleSet.receiptRuleSetName },
        physicalResourceId: cr.PhysicalResourceId.of('active-receipt-rule-set'),
      },
      onUpdate: {
        service: 'SES',
        action: 'setActiveReceiptRuleSet',
        parameters: { RuleSetName: ruleSet.receiptRuleSetName },
        physicalResourceId: cr.PhysicalResourceId.of('active-receipt-rule-set'),
      },
      onDelete: { service: 'SES', action: 'setActiveReceiptRuleSet', parameters: {} },
      policy: cr.AwsCustomResourcePolicy.fromStatements([
        new iam.PolicyStatement({ actions: ['ses:SetActiveReceiptRuleSet'], resources: ['*'] }),
      ]),
      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    new cdk.CfnOutput(this, 'PublicAddress', { value: this.address });
    new cdk.CfnOutput(this, 'ForwardsTo', { value: props.forwardTo });
    new cdk.CfnOutput(this, 'InboxBucketName', { value: inbox.bucketName });
  }
}
