import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cdk from 'aws-cdk-lib';
import type * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as s3 from 'aws-cdk-lib/aws-s3';
import type { Construct } from 'constructs';
import { lookupHostedZone } from './hosted-zone.ts';

const here = path.dirname(fileURLToPath(import.meta.url));

export interface SiteStackProps extends cdk.StackProps {
  /** Custom domain configuration. Omit to serve from the default *.cloudfront.net domain. */
  customDomain?: {
    domainName: string;
    includeWww: boolean;
    hostedZoneId?: string;
    /** Must live in us-east-1 (see CertificateStack). */
    certificate: acm.ICertificate;
  };
}

/**
 * Static site + media hosting:
 *
 *   viewer ──HTTPS──▶ CloudFront ──OAC──▶ website bucket (private)   default behaviour
 *                               └──OAC──▶ media bucket   (private)   /media/*
 *
 * Both buckets block all public access; CloudFront's Origin Access Control is the only
 * principal allowed to read them. The media bucket is retained on stack deletion so a
 * teardown (or a mistake) can never delete your footage.
 */
export class SiteStack extends cdk.Stack {
  readonly websiteBucket: s3.Bucket;
  readonly mediaBucket: s3.Bucket;
  readonly distribution: cloudfront.Distribution;
  /** Origins (scheme + host) the site is served from, for CORS on the contact API. */
  readonly siteOrigins: string[];
  readonly siteUrl: string;

  constructor(scope: Construct, id: string, props: SiteStackProps = {}) {
    super(scope, id, props);

    // ----- Buckets -----------------------------------------------------------------------
    this.websiteBucket = new s3.Bucket(this, 'WebsiteBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      // The website bucket only ever holds build output, which is trivially recreated.
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    this.mediaBucket = new s3.Bucket(this, 'MediaBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      // Never delete media automatically. `cdk destroy` leaves this bucket in place.
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      lifecycleRules: [
        // Multi-GB uploads that get interrupted would otherwise bill for orphaned parts.
        { abortIncompleteMultipartUploadAfter: cdk.Duration.days(7) },
      ],
      cors: [
        {
          allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.HEAD],
          allowedOrigins: ['*'],
          allowedHeaders: ['*'],
          exposedHeaders: ['Content-Length', 'Content-Range', 'Accept-Ranges'],
          maxAge: 3000,
        },
      ],
    });

    // ----- CloudFront Functions (URL rewrites at the edge) ----------------------------------
    const spaRewrite = new cloudfront.Function(this, 'SpaRewrite', {
      comment: 'Serve index.html for extensionless SPA routes',
      code: cloudfront.FunctionCode.fromFile({
        filePath: path.join(here, '..', 'cloudfront', 'spa-rewrite.js'),
      }),
      runtime: cloudfront.FunctionRuntime.JS_2_0,
    });
    const mediaRewrite = new cloudfront.Function(this, 'MediaRewrite', {
      comment: 'Strip the /media prefix before hitting the media bucket',
      code: cloudfront.FunctionCode.fromFile({
        filePath: path.join(here, '..', 'cloudfront', 'media-rewrite.js'),
      }),
      runtime: cloudfront.FunctionRuntime.JS_2_0,
    });

    // ----- Response headers -------------------------------------------------------------
    // The contact API lives on API Gateway in this region; allow XHR to it and nothing else.
    const csp = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "media-src 'self' blob:",
      "font-src 'self'",
      `connect-src 'self' https://*.execute-api.${this.region}.amazonaws.com`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests',
    ].join('; ');

    const securityHeaders: cloudfront.ResponseSecurityHeadersBehavior = {
      contentTypeOptions: { override: true },
      frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
      referrerPolicy: {
        referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
        override: true,
      },
      strictTransportSecurity: {
        accessControlMaxAge: cdk.Duration.days(365),
        includeSubdomains: true,
        preload: true,
        override: true,
      },
    };

    const siteHeaders = new cloudfront.ResponseHeadersPolicy(this, 'SiteHeaders', {
      comment: 'Security headers for the website',
      securityHeadersBehavior: {
        ...securityHeaders,
        contentSecurityPolicy: { contentSecurityPolicy: csp, override: true },
      },
      customHeadersBehavior: {
        customHeaders: [
          {
            header: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
            override: true,
          },
        ],
      },
    });

    const mediaHeaders = new cloudfront.ResponseHeadersPolicy(this, 'MediaHeaders', {
      comment: 'Security + CORS headers for media',
      securityHeadersBehavior: securityHeaders,
      corsBehavior: {
        accessControlAllowOrigins: ['*'],
        accessControlAllowMethods: ['GET', 'HEAD'],
        accessControlAllowHeaders: ['*'],
        accessControlAllowCredentials: false,
        accessControlExposeHeaders: ['Content-Length', 'Content-Range', 'Accept-Ranges'],
        accessControlMaxAge: cdk.Duration.hours(1),
        originOverride: true,
      },
    });

    // ----- Cache policies -----------------------------------------------------------------
    // Website: CACHING_OPTIMIZED honours origin Cache-Control (set per file by deploy-site),
    // so fingerprinted /assets/* stay for a year and index.html is revalidated every time.
    // Media: long default TTL; videos and posters change rarely and are large.
    const mediaCache = new cloudfront.CachePolicy(this, 'MediaCache', {
      comment: 'Long-lived caching for MP4s and images',
      defaultTtl: cdk.Duration.days(30),
      minTtl: cdk.Duration.seconds(0),
      maxTtl: cdk.Duration.days(365),
      enableAcceptEncodingGzip: false,
      enableAcceptEncodingBrotli: false,
      queryStringBehavior: cloudfront.CacheQueryStringBehavior.none(),
      headerBehavior: cloudfront.CacheHeaderBehavior.none(),
      cookieBehavior: cloudfront.CacheCookieBehavior.none(),
    });

    // ----- Distribution -------------------------------------------------------------------
    const domain = props.customDomain;
    const domainNames = domain
      ? [domain.domainName, ...(domain.includeWww ? [`www.${domain.domainName}`] : [])]
      : undefined;

    this.distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: `${cdk.Stack.of(this).stackName} portfolio`,
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      // A minimum TLS policy only applies with a custom certificate.
      ...(domain
        ? { minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021 }
        : {}),
      // North America + Europe edges only: the cheapest class, fine for a US portfolio.
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      ...(domainNames ? { domainNames } : {}),
      ...(domain ? { certificate: domain.certificate } : {}),
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(this.websiteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        compress: true,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        responseHeadersPolicy: siteHeaders,
        functionAssociations: [
          { function: spaRewrite, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
        ],
      },
      additionalBehaviors: {
        '/media/*': {
          origin: origins.S3BucketOrigin.withOriginAccessControl(this.mediaBucket),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
          // Video is already compressed; gzip/brotli would only add CPU and break ranges.
          compress: false,
          cachePolicy: mediaCache,
          originRequestPolicy: cloudfront.OriginRequestPolicy.CORS_S3_ORIGIN,
          responseHeadersPolicy: mediaHeaders,
          functionAssociations: [
            { function: mediaRewrite, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
          ],
        },
      },
    });

    // ----- DNS ------------------------------------------------------------------------------
    if (domain) {
      const zone = lookupHostedZone(this, domain.domainName, domain.hostedZoneId);
      const target = route53.RecordTarget.fromAlias(
        new targets.CloudFrontTarget(this.distribution),
      );
      for (const name of domainNames ?? []) {
        const idSuffix = name.startsWith('www.') ? 'Www' : 'Apex';
        new route53.ARecord(this, `AliasA${idSuffix}`, { zone, recordName: name, target });
        new route53.AaaaRecord(this, `AliasAAAA${idSuffix}`, { zone, recordName: name, target });
      }
    }

    this.siteOrigins = domainNames
      ? [
          ...domainNames.map((d) => `https://${d}`),
          `https://${this.distribution.distributionDomainName}`,
        ]
      : [`https://${this.distribution.distributionDomainName}`];
    this.siteUrl = this.siteOrigins[0]!;

    // ----- Outputs (read by scripts/deploy-site.mjs and scripts/upload-media.mjs) -----------
    new cdk.CfnOutput(this, 'WebsiteBucketName', { value: this.websiteBucket.bucketName });
    new cdk.CfnOutput(this, 'MediaBucketName', { value: this.mediaBucket.bucketName });
    new cdk.CfnOutput(this, 'DistributionId', { value: this.distribution.distributionId });
    new cdk.CfnOutput(this, 'DistributionDomainName', {
      value: this.distribution.distributionDomainName,
    });
    new cdk.CfnOutput(this, 'SiteUrl', { value: this.siteUrl });
  }
}
