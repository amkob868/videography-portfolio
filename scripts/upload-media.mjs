#!/usr/bin/env node
/**
 * Upload the local ./media folder to the MEDIA bucket (served at https://<site>/media/...).
 *
 *   npm run upload:media                 upload new/changed files
 *   npm run upload:media -- --dry-run    show what would be uploaded
 *   npm run upload:media -- --invalidate also purge the uploaded files from CloudFront (after
 *                                        replacing a file with the same name)
 *
 * media/originals/ is skipped: keep full-resolution masters there and export web-sized
 * derivatives next to them (see media/README.md).
 *
 * This NEVER deletes anything from the bucket. To remove a file, delete it in the S3 console
 * or with `aws s3 rm s3://<media-bucket>/<key>`.
 *
 * Cache-Control on uploads: public, max-age=86400 (1 day), so a replaced file reaches browsers
 * and CloudFront within a day even without --invalidate.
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
const bucket = outputs.MediaBucketName;
if (!bucket)
  fail('MediaBucketName missing from cdk-outputs.json. Run "npm run deploy:infra" first.');

const source = path.resolve(repoRoot, args.get('dir') ?? 'media');
if (!existsSync(source)) fail(`Media directory not found: ${source}`);

log(`Uploading ${path.relative(repoRoot, source)}/ → s3://${bucket}/ (no deletions)`);
const syncOutput = run(
  'aws',
  [
    's3',
    'sync',
    source,
    `s3://${bucket}/`,
    '--exclude',
    '.*',
    '--exclude',
    '*/.*', // .DS_Store, .gitkeep, etc.
    '--exclude',
    'README*',
    '--exclude',
    'originals/*', // full-resolution masters stay local; only web derivatives ship
    '--cache-control',
    'public, max-age=86400',
    // Only new or changed files are transferred; multipart upload handles multi-GB MP4s.
  ],
  { dryRun, capture: true, tee: true },
);

if (args.has('invalidate')) {
  const distributionId = outputs.DistributionId;
  if (!distributionId) fail('DistributionId missing from cdk-outputs.json.');
  // CloudFront caches media under the key AFTER the edge function strips the /media prefix
  // (s3 key /loops/x.mp4 is cached as /loops/x.mp4), so invalidate those keys, not /media/*.
  const keys = [...syncOutput.matchAll(/ to s3:\/\/[^/\s]+\/(\S+)/g)].map((m) => `/${m[1]}`);
  const paths = dryRun ? ['/*'] : keys;
  if (paths.length === 0) {
    log('Nothing changed; no invalidation needed.');
  } else {
    log(`Invalidating ${paths.length} path(s) on CloudFront`);
    run(
      'aws',
      [
        'cloudfront',
        'create-invalidation',
        '--distribution-id',
        distributionId,
        '--paths',
        ...paths,
        '--output',
        'text',
        '--query',
        'Invalidation.Id',
      ],
      { dryRun },
    );
  }
}

log('Done.');
