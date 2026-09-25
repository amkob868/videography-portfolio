#!/usr/bin/env python3
"""
Derive raster brand assets from the SVG logos in brand/logo (run generate-logo.py first).

  public/apple-touch-icon.png   180x180, mark on the site background
  public/favicon.png            256x256 fallback for browsers without SVG favicon support
  public/og-image.jpg           1200x630 share image: hero photo + stacked logo
  brand/logo/preview.png        review sheet of the lockups at real sizes

Requires Pillow + numpy and macOS (SVG rasterised with scripts/rasterize-svg.swift).
Run: python3 scripts/generate-brand-assets.py
"""
import subprocess
import tempfile
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / 'brand' / 'logo'
TMP = Path(tempfile.mkdtemp())
BG = (243, 241, 236, 255)  # paper


BIN = ROOT / '.cache' / 'rasterize-svg'


def rasterizer():
    """Compile scripts/rasterize-svg.swift once (running it as a script recompiles every call)."""
    src = ROOT / 'scripts' / 'rasterize-svg.swift'
    if not BIN.exists() or BIN.stat().st_mtime < src.stat().st_mtime:
        BIN.parent.mkdir(exist_ok=True)
        subprocess.run(['swiftc', '-O', str(src), '-o', str(BIN)], check=True, capture_output=True)
    return str(BIN)


def raster(name, width):
    out = TMP / f'{name}-{width}.png'
    subprocess.run([rasterizer(), str(LOGO / f'{name}.svg'), str(out), str(width)], check=True, capture_output=True, timeout=60)
    im = Image.open(out).convert('RGBA')
    a = np.array(im)[..., 3]
    ys, xs = np.where(a > 0)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def fit(im, w):
    return im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)


# Icons: the mark centred on the site background.
mark = raster('hyperreal-media-mark-on-light', 1024)
for size, path in ((180, 'apple-touch-icon.png'), (256, 'favicon.png')):
    canvas = Image.new('RGBA', (size, size), BG)
    m = fit(mark, int(size * 0.62))
    canvas.alpha_composite(m, ((size - m.width) // 2, (size - m.height) // 2))
    canvas.save(ROOT / 'public' / path, optimize=True)

# Share image: hero photo, darkened toward the bottom, stacked logo centred.
hero = Image.open(ROOT / 'media' / 'hero-poster.jpg').convert('RGB')
hero = hero.resize((int(hero.width * 630 / hero.height), 630), Image.LANCZOS)
left = (hero.width - 1200) // 2
og = hero.crop((left, 0, left + 1200, 630)).convert('RGBA')
grad = np.linspace(0, 1, 630)[:, None]
shade = np.zeros((630, 1200, 4), dtype=np.uint8)
shade[..., 3] = (np.clip((grad - 0.2) / 0.8, 0, 1) ** 1.1) * 170 + 50
og.alpha_composite(Image.fromarray(shade, 'RGBA'))
logo = fit(raster('hyperreal-media-horizontal', 1600), 720)
og.alpha_composite(logo, ((1200 - logo.width) // 2, (630 - logo.height) // 2))
og.convert('RGB').save(ROOT / 'public' / 'og-image.jpg', quality=86, optimize=True)

# Preview sheet for humans.
sheet = Image.new('RGBA', (1500, 1000), (11, 11, 12, 255))
sheet.alpha_composite(Image.new('RGBA', (1500, 200), (242, 239, 233, 255)), (0, 800))
def put(im, w, x, y):
    im = fit(im, w); sheet.alpha_composite(im, (x, y))
put(raster('hyperreal-media-horizontal', 1600), 700, 40, 40)
put(raster('hyperreal-media-horizontal', 1600), 200, 40, 180)
put(raster('hyperreal-media-horizontal-accent', 1600), 700, 40, 240)
put(raster('hyperreal-media-stacked', 1600), 300, 1000, 40)
plain = raster('hyperreal-media-mark-on-light', 1024)
for w, x in ((120, 900), (64, 1050), (32, 1140), (16, 1200)):
    put(plain, w, x, 330 + (120 - int(plain.height * w / plain.width)) // 2)
put(mark, 120, 1300, 330)
photo = Image.open(ROOT / 'public' / 'og-image.jpg').convert('RGBA').resize((600, 315))
sheet.alpha_composite(photo, (860, 470))
put(raster('hyperreal-media-horizontal-on-light', 1600), 600, 40, 850)
put(raster('hyperreal-media-stacked-on-light', 1600), 200, 760, 810)
put(raster('hyperreal-media-mark-on-light', 1024), 90, 1150, 840)
sheet.convert('RGB').save(LOGO / 'preview.png', optimize=True)
print('wrote favicon.png, apple-touch-icon.png, og-image.jpg, brand/logo/preview.png')
