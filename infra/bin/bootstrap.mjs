#!/usr/bin/env node
/**
 * One-time CDK bootstrap for this account. Bootstraps the site region and us-east-1
 * (needed for the CloudFront certificate when a custom domain is configured later).
 * Bootstrapping creates a small S3 bucket + IAM roles per region; it has no ongoing cost.
 */
import { execSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
try {
  process.loadEnvFile(path.join(repoRoot, '.env'));
} catch {
  /* no .env */
}

const region = process.env.AWS_REGION?.trim() || 'us-west-2';
const account = JSON.parse(
  execSync('aws sts get-caller-identity --output json', { encoding: 'utf8' }),
).Account;

const regions = [...new Set([region, 'us-east-1'])];
console.log(`Bootstrapping account ${account} in: ${regions.join(', ')}`);

const targets = regions.map((r) => `aws://${account}/${r}`);
const result = spawnSync('npx', ['cdk', 'bootstrap', ...targets], {
  cwd: path.resolve(repoRoot, 'infra'),
  stdio: 'inherit',
  env: process.env,
});
process.exit(result.status ?? 1);
