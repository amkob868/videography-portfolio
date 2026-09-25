#!/usr/bin/env node
/**
 * Generates the SVG placeholder posters in media/placeholders and the social share
 * image source (public/og-image.svg). Run with `npm run placeholders`.
 *
 * These are intentionally quiet, tonal images (dark field, a horizon line, a soft light
 * source) so the layout reads well before real stills are dropped in.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('media/placeholders');
mkdirSync(OUT, { recursive: true });

/** Per-category tonal palette: [background, light source, horizon line]. */
const PALETTES = {
  'live-music': ['#100d14', '#6b3f7a', '#2a1f33'],
  'music-video': ['#120f0e', '#8a4a3a', '#2c221e'],
  wedding: ['#14120f', '#a88a68', '#332c24'],
  commercial: ['#0e1114', '#4a5c6e', '#1f2831'],
  corporate: ['#101213', '#5a6266', '#22282b'],
  'real-estate': ['#131110', '#8c6f52', '#2e2723'],
  drone: ['#0d1013', '#55687a', '#1d262d'],
  cinematic: ['#12100c', '#a5713d', '#2f2618'],
  'hero-poster': ['#0a0a0b', '#7a5236', '#1f1a16'],
  'reel-poster': ['#0b0b0d', '#5c4a5e', '#1c1a1f'],
};

function poster(name, [bg, light, line], w = 1600, h = 900, opts = {}) {
  const cx = opts.cx ?? 0.68;
  const cy = opts.cy ?? 0.42;
  const horizon = opts.horizon ?? 0.66;
  const id = name.replace(/[^a-z0-9]/gi, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Placeholder poster">
  <defs>
    <radialGradient id="g-${id}" cx="${cx}" cy="${cy}" r="0.55">
      <stop offset="0" stop-color="${light}" stop-opacity="0.85"/>
      <stop offset="0.45" stop-color="${light}" stop-opacity="0.32"/>
      <stop offset="1" stop-color="${bg}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="v-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0.15"/>
      <stop offset="0.6" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.35"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="${bg}"/>
  <rect width="${w}" height="${h}" fill="url(#g-${id})"/>
  <rect x="0" y="${Math.round(h * horizon)}" width="${w}" height="${h}" fill="${bg}" opacity="0.55"/>
  <rect x="0" y="${Math.round(h * horizon)}" width="${w}" height="1.5" fill="${line}"/>
  <rect width="${w}" height="${h}" fill="url(#v-${id})"/>${opts.text ?? ''}
</svg>
`;
}

for (const [name, palette] of Object.entries(PALETTES)) {
  const isHero = name === 'hero-poster';
  const svg = poster(name, palette, isHero ? 1920 : 1600, isHero ? 1080 : 900, {
    cx: isHero ? 0.72 : 0.68,
    horizon: name === 'drone' ? 0.58 : 0.66,
  });
  writeFileSync(path.join(OUT, `${name}.svg`), svg);
}

// Portrait placeholder (4:5) for the About section.
writeFileSync(
  path.join(OUT, 'portrait.svg'),
  poster('portrait', ['#111010', '#7a5a45', '#2a231f'], 1200, 1500, {
    cx: 0.5,
    cy: 0.3,
    horizon: 0.8,
  }),
);

// Social share image source (1200x630). Rasterise to public/og-image.png (see README).
mkdirSync('public', { recursive: true });
const ogText = `
  <text x="72" y="470" font-family="Georgia, 'Times New Roman', serif" font-size="84" fill="#f2efe9" letter-spacing="-1">Hyperreal Media</text>
  <text x="74" y="530" font-family="Menlo, Consolas, monospace" font-size="22" fill="#b5b0a8" letter-spacing="4">VIDEOGRAPHER / EDITOR  —  ARIZONA</text>`;
writeFileSync(
  'public/og-image.svg',
  poster('og', ['#0a0a0b', '#7a5236', '#1f1a16'], 1200, 630, {
    cx: 0.78,
    cy: 0.35,
    horizon: 0.72,
    text: ogText,
  }),
);

console.log(
  `Wrote ${Object.keys(PALETTES).length + 1} placeholder posters to ${OUT} and public/og-image.svg`,
);
