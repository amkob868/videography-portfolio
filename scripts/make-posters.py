#!/usr/bin/env python3
"""
Generate responsive variants of every still in media/ (top level only) so the grid can serve
an image sized to the tile instead of a 1600px JPEG.

  media/rino.jpg  →  media/rino.w480.webp, rino.w800.webp, rino.w1200.webp, rino.w1600.webp
                     (+ .avif at the same widths when the encoder is available)

The original JPEG stays as the fallback. Widths and formats match src/components/ui/ResponsiveImage.tsx.
Run: npm run posters   (then npm run upload:media)
Requires Pillow; AVIF needs `pip install pillow-avif-plugin`.
"""
from pathlib import Path
from PIL import Image

try:
    import pillow_avif  # noqa: F401  (registers the AVIF encoder)
    AVIF = True
except ImportError:
    AVIF = False

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / 'media'
WIDTHS = [480, 800, 1200, 1600]
WIDE = [800, 1200, 1600, 2560]  # for full-width photographs (wider than 1600px)

made = 0
for src in sorted(MEDIA.glob('*.jp*g')):
    im = Image.open(src).convert('RGB')
    widths = WIDE if im.width > 1600 else WIDTHS
    for w in widths:
        if w > im.width:
            continue
        h = round(im.height * w / im.width)
        resized = im.resize((w, h), Image.LANCZOS)
        webp = src.with_name(f'{src.stem}.w{w}.webp')
        if not webp.exists() or webp.stat().st_mtime < src.stat().st_mtime:
            resized.save(webp, 'WEBP', quality=78, method=6); made += 1
        if AVIF:
            avif = src.with_name(f'{src.stem}.w{w}.avif')
            if not avif.exists() or avif.stat().st_mtime < src.stat().st_mtime:
                resized.save(avif, 'AVIF', quality=58, speed=4); made += 1
print(f'{made} variant(s) written (avif={"yes" if AVIF else "no"})')
