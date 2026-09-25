#!/usr/bin/env python3
"""
Export the Hyperreal Media lockups from brand/logo/*.svg to brand/exports/ as:
  PNG  transparent background, 4000 px wide
  JPG  on the site's dark ground and on off-white
  PDF  true vector (paths converted directly from the SVG), transparent

Run: python3 scripts/export-logo.py
"""
import re
import subprocess
import zlib
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / 'brand' / 'logo'
OUT = ROOT / 'brand' / 'exports'
OUT.mkdir(exist_ok=True)
BIN = ROOT / '.cache' / 'rasterize-svg'
DARK = (11, 11, 12)
LIGHT = (242, 239, 233)

NUM = r'-?\d*\.?\d+(?:e-?\d+)?'


def hex_rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def svg_to_pdf(svg_path, pdf_path):
    """Convert our generated SVG (rect / circle / path with absolute M L H V Q C Z) to a vector PDF."""
    src = svg_path.read_text()
    vb = [float(v) for v in re.search(r'viewBox="([^"]+)"', src).group(1).split()]
    minx, miny, W, H = vb
    ops = []
    kappa = 0.5522847498

    def color(fill):
        r, g, b = hex_rgb(fill); ops.append(f'{r:.4f} {g:.4f} {b:.4f} rg')

    def P(x, y):  # svg -> pdf coords (flip y, shift viewBox origin)
        return f'{x - minx:.3f} {H - (y - miny):.3f}'

    for m in re.finditer(r'<(rect|circle|path)\b([^>]*)/?>', src):
        tag, attrs = m.group(1), m.group(2)
        a = dict(re.findall(r'(\w[\w-]*)="([^"]*)"', attrs))
        color(a.get('fill', '#000000'))
        if tag == 'rect':
            x, y, w, h = (float(a[k]) for k in ('x', 'y', 'width', 'height'))
            ops.append(f'{x - minx:.3f} {H - (y - miny) - h:.3f} {w:.3f} {h:.3f} re f')
        elif tag == 'circle':
            cx, cy, r = (float(a[k]) for k in ('cx', 'cy', 'r'))
            k = kappa * r
            ops.append(f'{P(cx + r, cy)} m')
            for (x1, y1, x2, y2, x3, y3) in (
                (cx + r, cy + k, cx + k, cy + r, cx, cy + r), (cx - k, cy + r, cx - r, cy + k, cx - r, cy),
                (cx - r, cy - k, cx - k, cy - r, cx, cy - r), (cx + k, cy - r, cx + r, cy - k, cx + r, cy)):
                ops.append(f'{P(x1, y1)} {P(x2, y2)} {P(x3, y3)} c')
            ops.append('f')
        else:
            d = a['d']
            cur = start = (0.0, 0.0)
            for cmd, arg in re.findall(r'([MLHVQCZ])([^MLHVQCZ]*)', d):
                nums = [float(n) for n in re.findall(NUM, arg)]
                if cmd == 'M':
                    cur = start = (nums[0], nums[1]); ops.append(f'{P(*cur)} m')
                    for i in range(2, len(nums), 2):  # extra pairs after M are implicit line-tos
                        cur = (nums[i], nums[i + 1]); ops.append(f'{P(*cur)} l')
                elif cmd == 'L':
                    for i in range(0, len(nums), 2):
                        cur = (nums[i], nums[i + 1]); ops.append(f'{P(*cur)} l')
                elif cmd == 'H':
                    for x in nums:
                        cur = (x, cur[1]); ops.append(f'{P(*cur)} l')
                elif cmd == 'V':
                    for y in nums:
                        cur = (cur[0], y); ops.append(f'{P(*cur)} l')
                elif cmd == 'Q':
                    for i in range(0, len(nums), 4):
                        qx, qy, x, y = nums[i:i + 4]
                        c1 = (cur[0] + 2 / 3 * (qx - cur[0]), cur[1] + 2 / 3 * (qy - cur[1]))
                        c2 = (x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y))
                        ops.append(f'{P(*c1)} {P(*c2)} {P(x, y)} c'); cur = (x, y)
                elif cmd == 'C':
                    for i in range(0, len(nums), 6):
                        x1, y1, x2, y2, x, y = nums[i:i + 6]
                        ops.append(f'{P(x1, y1)} {P(x2, y2)} {P(x, y)} c'); cur = (x, y)
                elif cmd == 'Z':
                    ops.append('h'); cur = start
            ops.append('f')  # nonzero fill; glyph contours are consistently wound

    content = zlib.compress('\n'.join(ops).encode())
    objs = [
        b'<< /Type /Catalog /Pages 2 0 R >>',
        b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        f'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {W:.3f} {H:.3f}] /Contents 4 0 R /Resources << >> >>'.encode(),
        b'<< /Length ' + str(len(content)).encode() + b' /Filter /FlateDecode >>\nstream\n' + content + b'\nendstream',
    ]
    out = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
    offsets = []
    for i, o in enumerate(objs, 1):
        offsets.append(len(out)); out += f'{i} 0 obj\n'.encode() + o + b'\nendobj\n'
    xref = len(out)
    out += f'xref\n0 {len(objs) + 1}\n0000000000 65535 f \n'.encode()
    for off in offsets:
        out += f'{off:010d} 00000 n \n'.encode()
    out += f'trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()
    pdf_path.write_bytes(out)


def raster(svg, width):
    tmp = OUT / '.tmp.png'
    subprocess.run([str(BIN), str(svg), str(tmp), str(width)], check=True, capture_output=True, timeout=60)
    im = Image.open(tmp).convert('RGBA'); tmp.unlink()
    a = np.array(im)[..., 3]; ys, xs = np.where(a > 0)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def on_ground(im, rgb, pad_ratio=0.12):
    pad = int(im.width * pad_ratio)
    bg = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), rgb + (255,))
    bg.alpha_composite(im, (pad, pad))
    return bg.convert('RGB')


for variant, label, ground in (
    ('hyperreal-media-horizontal', 'white', DARK),
    ('hyperreal-media-horizontal-on-light', 'black', LIGHT),
):
    svg = LOGO / f'{variant}.svg'
    im = raster(svg, 4000)
    im.save(OUT / f'hyperreal-media-lockup-{label}.png', optimize=True)
    on_ground(im, ground).save(OUT / f'hyperreal-media-lockup-{label}-on-{"dark" if ground == DARK else "light"}.jpg', quality=95)
    svg_to_pdf(svg, OUT / f'hyperreal-media-lockup-{label}.pdf')

print('\n'.join(sorted(p.name for p in OUT.iterdir() if not p.name.startswith('.'))))
