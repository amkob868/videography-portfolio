#!/usr/bin/env node
/**
 * CDK app entry point. Stacks:
 *
 *   <prefix>-certificate   us-east-1   ACM certificate (only when DOMAIN_NAME is set)
 *   <prefix>-site          AWS_REGION  S3 buckets + CloudFront (+ Route 53 alias records)
 *   <prefix>-contact       AWS_REGION  API Gateway + Lambda + SES permissions
 *   <prefix>-mail          AWS_REGION  hello@<domain> forwarding (only with DOMAIN_NAME + CONTACT_TO_EMAIL)
 *
 * Configuration comes from the repo-root .env file / environment (see .env.example).
 */
import * as cdk from 'aws-cdk-lib';
import { loadDotEnv, readConfig } from '../lib/config.ts';
import { CertificateStack } from '../lib/certificate-stack.ts';
import { SiteStack, type SiteStackProps } from '../lib/site-stack.ts';
import { ContactStack } from '../lib/contact-stack.ts';
import { MailStack } from '../lib/mail-stack.ts';

loadDotEnv();
const config = readConfig();

const account = process.env.CDK_DEFAULT_ACCOUNT;
if (!account) {
  throw new Error(
    'No AWS account resolved. Configure AWS CLI credentials (aws configure / AWS_PROFILE) before running cdk.',
  );
}

const app = new cdk.App();
cdk.Tags.of(app).add('Project', config.stackPrefix);

let customDomain: SiteStackProps['customDomain'];

if (config.domainName) {
  // CloudFront only accepts certificates from us-east-1. The site stack (in AWS_REGION)
  // consumes the certificate through a CDK cross-region reference.
  const certificateStack = new CertificateStack(app, `${config.stackPrefix}-certificate`, {
    env: { account, region: 'us-east-1' },
    crossRegionReferences: true,
    description: `ACM certificate for ${config.domainName} (CloudFront)`,
    domainName: config.domainName,
    includeWww: config.includeWww,
    ...(config.hostedZoneId ? { hostedZoneId: config.hostedZoneId } : {}),
  });

  customDomain = {
    domainName: config.domainName,
    includeWww: config.includeWww,
    certificate: certificateStack.certificate,
    ...(config.hostedZoneId ? { hostedZoneId: config.hostedZoneId } : {}),
  };
}

const site = new SiteStack(app, `${config.stackPrefix}-site`, {
  env: { account, region: config.region },
  crossRegionReferences: true,
  description: 'Videography portfolio: private S3 buckets behind CloudFront (OAC)',
  ...(customDomain ? { customDomain } : {}),
});

// Public forwarding address on the custom domain → private inbox.
if (config.domainName && config.contactToEmail) {
  new MailStack(app, `${config.stackPrefix}-mail`, {
    env: { account, region: config.region },
    description: `Videography portfolio: ${config.mailbox}@${config.domainName} forwarding via SES`,
    domainName: config.domainName,
    mailbox: config.mailbox,
    forwardTo: config.contactToEmail,
    ...(config.hostedZoneId ? { hostedZoneId: config.hostedZoneId } : {}),
  });
}

new ContactStack(app, `${config.stackPrefix}-contact`, {
  env: { account, region: config.region },
  description: 'Videography portfolio: contact form API (API Gateway + Lambda + SES)',
  allowedOrigins: [...site.siteOrigins, ...config.contactExtraOrigins],
  ...(config.contactToEmail ? { toEmail: config.contactToEmail } : {}),
  ...(config.contactFromEmail ? { fromEmail: config.contactFromEmail } : {}),
});
