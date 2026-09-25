/**
 * Shared helpers for the deploy/upload scripts. Uses the AWS CLI (already required for
 * CDK) so the root package needs no AWS SDK dependency. Credentials come from the normal
 * AWS CLI credential chain (AWS_PROFILE, ~/.aws/credentials, SSO, env vars).
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Load ./.env without overriding variables already present in the shell. */
export function loadDotEnv() {
  const before = { ...process.env };
  try {
    process.loadEnvFile(path.join(repoRoot, '.env'));
  } catch {
    /* no .env file: rely on the shell environment */
  }
  for (const [k, v] of Object.entries(before)) if (v !== undefined) process.env[k] = v;
}

export function log(msg) {
  console.log(`\x1b[36m▸\x1b[0m ${msg}`);
}

export function fail(msg) {
  console.error(`\x1b[31m✖ ${msg}\x1b[0m`);
  process.exit(1);
}

/** Run a command, streaming output; exits the process on failure. */
export function run(cmd, args, options = {}) {
  const pretty = [cmd, ...args].map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(' ');
  if (options.dryRun) {
    log(`[dry-run] ${pretty}`);
    return '';
  }
  if (!options.quiet) log(pretty);
  const result = spawnSync(cmd, args, {
    stdio: options.capture ? ['inherit', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8',
    cwd: options.cwd ?? repoRoot,
    env: process.env,
  });
  if (options.capture && options.tee && result.stdout) process.stdout.write(result.stdout);
  if (result.error) fail(`${cmd} could not be started: ${result.error.message}`);
  if (result.status !== 0) fail(`${cmd} exited with code ${result.status}`);
  return result.stdout ?? '';
}

export function requireAwsCli() {
  const r = spawnSync('aws', ['--version'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) fail('AWS CLI v2 is required (https://aws.amazon.com/cli/).');
}

/**
 * Read stack outputs written by `npm run deploy:infra` (infra/cdk-outputs.json).
 * Returns a flat { OutputName: value } map across all stacks.
 */
export function readStackOutputs() {
  const file = path.join(repoRoot, 'infra', 'cdk-outputs.json');
  if (!existsSync(file)) {
    fail(`infra/cdk-outputs.json not found. Run "npm run deploy:infra" first.`);
  }
  const json = JSON.parse(readFileSync(file, 'utf8'));
  const flat = {};
  for (const outputs of Object.values(json)) Object.assign(flat, outputs);
  return flat;
}

/** Parse `--flag`, `--key=value` and `--key value`. `positional` holds the rest. */
export function parseArgs(argv) {
  const flags = new Set();
  const values = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const m = /^--([^=]+)(?:=(.*))?$/.exec(arg);
    if (!m) {
      positional.push(arg);
      continue;
    }
    if (m[2] !== undefined) values[m[1]] = m[2];
    else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) values[m[1]] = argv[++i];
    else flags.add(m[1]);
  }
  return { has: (f) => flags.has(f) || f in values, get: (k) => values[k], positional };
}
