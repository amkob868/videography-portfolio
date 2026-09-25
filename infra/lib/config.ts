/**
 * Deployment configuration, read from environment variables (and the repo-root .env file).
 * See .env.example at the repository root for documentation of every value.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Load ../.env into process.env without overriding values already set in the shell. */
export function loadDotEnv(): void {
  const before = { ...process.env };
  try {
    process.loadEnvFile(path.join(repoRoot, '.env'));
  } catch {
    // No .env file: rely on the shell environment.
  }
  // Shell/CI values win over .env values.
  for (const [k, v] of Object.entries(before)) if (v !== undefined) process.env[k] = v;
}

export interface DeployConfig {
  stackPrefix: string;
  region: string;
  /** Apex domain, e.g. "example.com". Undefined = use the *.cloudfront.net domain. */
  domainName?: string;
  includeWww: boolean;
  hostedZoneId?: string;
  contactToEmail?: string;
  contactFromEmail?: string;
  /** Extra origins allowed to call the contact API (the site origins are always included). */
  contactExtraOrigins: string[];
  /** Local part of the public forwarding address on the custom domain (default "hello"). */
  mailbox: string;
}

function clean(value: string | undefined): string | undefined {
  const v = value?.trim();
  return v ? v : undefined;
}

export function readConfig(): DeployConfig {
  const stackPrefix = clean(process.env.STACK_PREFIX) ?? 'videography-portfolio';
  if (!/^[a-zA-Z][a-zA-Z0-9-]{0,40}$/.test(stackPrefix)) {
    throw new Error(
      `STACK_PREFIX "${stackPrefix}" must be letters, numbers and hyphens (max 41 chars).`,
    );
  }

  const domainName = clean(process.env.DOMAIN_NAME)
    ?.toLowerCase()
    .replace(/^www\./, '');
  if (domainName && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domainName)) {
    throw new Error(
      `DOMAIN_NAME "${domainName}" does not look like a domain (expected e.g. example.com).`,
    );
  }

  const contactToEmail = clean(process.env.CONTACT_TO_EMAIL);
  const contactFromEmail = clean(process.env.CONTACT_FROM_EMAIL) ?? contactToEmail;
  for (const [key, email] of [
    ['CONTACT_TO_EMAIL', contactToEmail],
    ['CONTACT_FROM_EMAIL', contactFromEmail],
  ] as const) {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error(`${key} "${email}" is not a valid email address.`);
    }
  }

  return {
    stackPrefix,
    region: clean(process.env.AWS_REGION) ?? clean(process.env.CDK_DEFAULT_REGION) ?? 'us-west-2',
    ...(domainName ? { domainName } : {}),
    includeWww: (clean(process.env.INCLUDE_WWW) ?? 'true').toLowerCase() !== 'false',
    ...(clean(process.env.HOSTED_ZONE_ID)
      ? { hostedZoneId: clean(process.env.HOSTED_ZONE_ID) }
      : {}),
    ...(contactToEmail ? { contactToEmail } : {}),
    ...(contactFromEmail ? { contactFromEmail } : {}),
    contactExtraOrigins: (clean(process.env.CONTACT_EXTRA_ORIGINS) ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    mailbox: clean(process.env.MAILBOX) ?? 'hello',
  };
}
