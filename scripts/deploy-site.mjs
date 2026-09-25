#!/usr/bin/env node
/**
 * Build the site and publish it to the WEBSITE bucket, then invalidate CloudFront.
 *
 *   npm run deploy:site              build + upload + invalidate
 *   npm run deploy:site -- --dry-run show the commands without running them
 *   npm run deploy:site -- --no-build upload the existing dist/ folder
 *
 * Cache strategy (CloudFront honours these origin headers):
 *   dist/assets/*   -> public, max-age=31536000, immutable   (fingerprinted by Vite)
 *   everything else -> public, max-age=0, must-revalidate     (index.html, robots, sitemap…)
 *
 * Safety: this script only ever touches the WEBSITE bucket. `--delete` removes stale build
 * files from that bucket; the MEDIA bucket is a different bucket and is never referenced.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  fail,
  loadDotEnv,
  log,
  parseArgs,
  readStackOutputs,
  repoRoot,
  requireAwsCli,
  run,
} from './lib/common.mjs';

loadDotEnv();
requireAwsCli();
const args = parseArgs(process.argv.slice(2));
const dryRun = args.has('dry-run');

const outputs = readStackOutputs();
const bucket = outputs.WebsiteBucketName;
const distributionId = outputs.DistributionId;
const mediaBucket = outputs.MediaBucketName;
if (!bucket || !distributionId)
  fail('WebsiteBucketName / DistributionId missing from cdk-outputs.json.');
if (bucket === mediaBucket)
  fail('Refusing to deploy: website bucket and media bucket are the same.');

// Frontend build-time configuration. Values in .env win; otherwise fall back to stack outputs.
process.env.VITE_CONTACT_API_URL ||= outputs.ContactApiUrl ?? '';
process.env.VITE_SITE_URL ||= outputs.SiteUrl ?? '';
log(`Site URL: ${process.env.VITE_SITE_URL}`);
log(
  `Contact API: ${process.env.VITE_CONTACT_API_URL || '(not configured — form will use mailto fallback)'}`,
);

if (!args.has('no-build')) {
  run('npm', ['run', 'build'], { dryRun });
}
const dist = path.join(repoRoot, 'dist');
if (!dryRun && !existsSync(path.join(dist, 'index.html')))
  fail('dist/index.html not found; build failed?');

const dest = `s3://${bucket}`;
log(`Uploading dist/ to ${dest}`);

// 1) Fingerprinted assets: immutable, cached for a year.
run(
  'aws',
  [
    's3',
    'sync',
    path.join(dist, 'assets'),
    `${dest}/assets`,
    '--cache-control',
    'public, max-age=31536000, immutable',
    '--delete',
  ],
  { dryRun },
);

// 2) Everything else (index.html, robots.txt, sitemap.xml, favicon, og image): revalidate every time.
run(
  'aws',
  [
    's3',
    'sync',
    dist,
    dest,
    '--exclude',
    'assets/*',
    '--cache-control',
    'public, max-age=0, must-revalidate',
    '--delete',
  ],
  { dryRun },
);

// 3) Invalidate CloudFront so the new index.html (and rewritten SPA routes) go live now.
log('Invalidating CloudFront cache');
run(
  'aws',
  [
    'cloudfront',
    'create-invalidation',
    '--distribution-id',
    distributionId,
    '--paths',
    '/*',
    '--output',
    'text',
    '--query',
    'Invalidation.Id',
  ],
  { dryRun },
);

log(`Done. ${process.env.VITE_SITE_URL}`);
