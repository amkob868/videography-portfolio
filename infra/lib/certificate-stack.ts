import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import type { Construct } from 'constructs';
import { lookupHostedZone } from './hosted-zone.ts';

export interface CertificateStackProps extends cdk.StackProps {
  domainName: string;
  includeWww: boolean;
  hostedZoneId?: string;
}

/**
 * ACM certificate for CloudFront. CloudFront only accepts certificates from us-east-1,
 * so this stack is always deployed there regardless of the site region. Validation is
 * automatic via DNS records written to the Route 53 hosted zone.
 */
export class CertificateStack extends cdk.Stack {
  readonly certificate: acm.ICertificate;

  constructor(scope: Construct, id: string, props: CertificateStackProps) {
    super(scope, id, props);

    const hostedZone = lookupHostedZone(this, props.domainName, props.hostedZoneId);

    this.certificate = new acm.Certificate(this, 'Certificate', {
      domainName: props.domainName,
      subjectAlternativeNames: props.includeWww ? [`www.${props.domainName}`] : [],
      validation: acm.CertificateValidation.fromDns(hostedZone),
    });

    new cdk.CfnOutput(this, 'CertificateArn', { value: this.certificate.certificateArn });
  }
}
