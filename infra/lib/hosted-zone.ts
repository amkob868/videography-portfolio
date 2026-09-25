import * as route53 from 'aws-cdk-lib/aws-route53';
import type { Construct } from 'constructs';

/**
 * Resolve the Route 53 hosted zone for a domain inside a stack.
 * A zone construct must live in the stack that uses it, so both the certificate stack
 * (us-east-1) and the site stack call this separately.
 *
 * Without HOSTED_ZONE_ID the lookup queries Route 53 at synth time (needs credentials)
 * and caches the result in cdk.context.json.
 */
export function lookupHostedZone(
  scope: Construct,
  domainName: string,
  hostedZoneId?: string,
): route53.IHostedZone {
  if (hostedZoneId) {
    return route53.HostedZone.fromHostedZoneAttributes(scope, 'HostedZone', {
      hostedZoneId,
      zoneName: domainName,
    });
  }
  return route53.HostedZone.fromLookup(scope, 'HostedZone', { domainName });
}
