#!/usr/bin/env node
/**
 * Cut a short muted loop for the work grid from a full video (macOS only; uses AVFoundation).
 *
 *   npm run loop -- media/my-project.mp4 --start 12 --duration 6 [--height 720]
 *
 * Writes media/loops/my-project.mp4 (540p by default, no audio, ~2–4 MB for 6 s), then add
 * `loop: 'loops/my-project.mp4'` to the project in src/data/projects.ts and run upload:media.
 */
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fail, log, parseArgs, repoRoot } from './lib/common.mjs';

const args = parseArgs(process.argv.slice(2));
const input = args.positional[0];
if (!input)
  fail(
    'usage: npm run loop -- <video.mp4> --start <seconds> --duration <seconds> [--height 540|720]',
  );
const src = path.resolve(repoRoot, input);
if (!existsSync(src)) fail(`not found: ${src}`);

const start = Number(args.get('start') ?? 0);
const duration = Number(args.get('duration') ?? 6);
const height = args.get('height') ?? '540';
const out = path.resolve(
  repoRoot,
  'media',
  'loops',
  path.basename(src).replace(/\.[^.]+$/, '.mp4'),
);
mkdirSync(path.dirname(out), { recursive: true });

// Compile the Swift helper once into .cache/ (recompiles if the source is newer).
const swiftSrc = path.join(repoRoot, 'scripts', 'make-loop.swift');
const bin = path.join(repoRoot, '.cache', 'make-loop');
if (!existsSync(bin) || statSync(bin).mtimeMs < statSync(swiftSrc).mtimeMs) {
  mkdirSync(path.dirname(bin), { recursive: true });
  log('Compiling scripts/make-loop.swift (first run only)');
  const c = spawnSync('swiftc', ['-O', swiftSrc, '-o', bin], { stdio: 'inherit' });
  if (c.status !== 0)
    fail('swiftc failed. Xcode command line tools are required (xcode-select --install).');
}

const r = spawnSync(bin, [src, out, String(start), String(duration), height], { stdio: 'inherit' });
if (r.status !== 0) fail('loop export failed');
log(
  `Wrote ${path.relative(repoRoot, out)} — add loop: '${path.relative(path.join(repoRoot, 'media'), out)}' to the project.`,
);
