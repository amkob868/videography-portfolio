#!/usr/bin/env python3
"""
Hyperreal Media identity, generated as vector SVG.

Concept
  The mark is the rule of thirds: a 3:2 frame with hairline thirds lines and a single dot on
  the upper-right power point — where a photographer places the subject. The dot is the only
  element that ever takes colour (desert clay in the accent/favicon variant).
  The wordmark is one lowercase word, "hyperrealmedia", set in Instrument Sans with weight
  contrast — "hyperreal" semibold, "media" regular, no space — shaped with HarfBuzz for
  correct kerning and converted to outlines.

Outputs (brand/logo/)
  hyperreal-media-horizontal.svg   primary lockup: mark + wordmark, one line
  hyperreal-media-stacked.svg      mark above the wordmark, left-aligned (narrow layouts)
  hyperreal-media-wordmark.svg     wordmark alone
  hyperreal-media-mark.svg         mark alone (favicon, watermark, avatar)
  *-on-light.svg                   dark-ink variants for light backgrounds
  *-accent.svg                     variant with the subject dot in desert clay

Requires: fonttools, uharfbuzz.   Run: python3 scripts/generate-logo.py
"""
from pathlib import Path
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / 'brand' / 'fonts'
OUT = ROOT / 'brand' / 'logo'
OUT.mkdir(parents=True, exist_ok=True)

INK = '#f2efe9'
INK_DARK = '#0b0b0c'
ACCENT = '#c8744a'


class Face:
    def __init__(self, path):
        self.tt = TTFont(path)
        self.glyphset = self.tt.getGlyphSet()
        self.upem = self.tt['head'].unitsPerEm
        self.hb = hb.Font(hb.Face(Path(path).read_bytes()))
        self.hb.scale = (self.upem, self.upem)
        self.names = self.tt.getGlyphOrder()
        os2 = self.tt['OS/2']
        self.cap = os2.sCapHeight / self.upem
        self.xh = os2.sxHeight / self.upem
        # ascender of lowercase letters (use the 'h' glyph's actual top)
        from fontTools.pens.boundsPen import BoundsPen
        bp = BoundsPen(self.glyphset); self.glyphset[self.tt.getBestCmap()[ord('h')]].draw(bp)
        self.asc = bp.bounds[3] / self.upem

    def shape(self, text):
        buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
        hb.shape(self.hb, buf, {'kern': True, 'liga': True})
        return list(zip(buf.glyph_infos, buf.glyph_positions))

    def paths(self, text, size, x, y, tracking=0.0):
        """(svg path strings, advance) for `text` with baseline at (x, y). tracking in em."""
        scale = size / self.upem
        pen_x = x
        out = []
        glyphs = self.shape(text)
        for i, (info, pos) in enumerate(glyphs):
            pen = SVGPathPen(self.glyphset)
            tpen = TransformPen(pen, (scale, 0, 0, -scale, pen_x + pos.x_offset * scale, y - pos.y_offset * scale))
            self.glyphset[self.names[info.codepoint]].draw(tpen)
            d = pen.getCommands()
            if d:
                out.append(d)
            pen_x += pos.x_advance * scale + (tracking * size if i < len(glyphs) - 1 else 0)
        return out, pen_x - x


heavy = Face(FONTS / 'InstrumentSansSemiBold-SemiBold.ttf')
light = Face(FONTS / 'InstrumentSans-Regular.ttf')


def mark_paths(x, y, h, ink, dot=None):
    """Rule-of-thirds mark. 3:2 frame, hairline thirds grid, subject dot on the upper-right
    power point. Frame stroke 0.08h, grid 0.028h, dot radius 0.085h. Returns (elements, width)."""
    w = h * 1.5
    t = h * 0.08
    g = h * 0.028
    r = h * 0.085
    dot = dot or ink
    els = []
    for rx, ry, rw, rh in ((x, y, w, t), (x, y + h - t, w, t), (x, y, t, h), (x + w - t, y, t, h)):
        els.append(f'<rect x="{rx:.2f}" y="{ry:.2f}" width="{rw:.2f}" height="{rh:.2f}" fill="{ink}"/>')
    for i in (1, 2):
        els.append(f'<rect x="{x + w*i/3 - g/2:.2f}" y="{y + t:.2f}" width="{g:.2f}" height="{h - 2*t:.2f}" fill="{ink}"/>')
        els.append(f'<rect x="{x + t:.2f}" y="{y + h*i/3 - g/2:.2f}" width="{w - 2*t:.2f}" height="{g:.2f}" fill="{ink}"/>')
    els.append(f'<circle cx="{x + 2*w/3:.2f}" cy="{y + h/3:.2f}" r="{r:.2f}" fill="{dot}"/>')
    return els, w


def wordmark_paths(x, baseline, S, ink):
    """'hyperreal' semibold + 'media' regular, one line. Returns (elements, width)."""
    a, wa = heavy.paths('hyperreal', S, x, baseline, tracking=-0.012)
    gap = 0  # one word: "hyperrealmedia", the weight change does the separating
    b, wb = light.paths('media', S, x + wa + gap, baseline, tracking=0.0)
    els = [f'<path d="{d}" fill="{ink}"/>' for d in a + b]
    return els, wa + gap + wb


def svg(w, h, els, pad):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad:.2f} {-pad:.2f} {w + 2*pad:.2f} {h + 2*pad:.2f}" '
            f'width="{w + 2*pad:.0f}" height="{h + 2*pad:.0f}" role="img" aria-label="Hyperreal Media">\n' + '\n'.join(els) + '\n</svg>\n')


def horizontal(ink, bar, name):
    S = 100
    asc = S * heavy.asc                    # height of the 'h'
    mh = asc                               # mark height = ascender height
    mark, mw = mark_paths(0, 0, mh, ink, bar)
    gap = mh * 0.40
    word, ww = wordmark_paths(mw + gap, asc, S, ink)
    w, h = mw + gap + ww, asc + S * 0.22  # leave room for the descenders (y, p)
    (OUT / f'{name}.svg').write_text(svg(w, h, mark + word, pad=S * 0.10))


def stacked(ink, bar, name):
    S = 100
    asc = S * heavy.asc
    mh = asc * 1.1
    _, ww = wordmark_paths(0, 0, S, ink)
    # Mark sits flush left above the wordmark (the site composition is left-aligned).
    mark, mw = mark_paths(0, 0, mh, ink, bar)
    gap = mh * 0.42
    word, _ = wordmark_paths(0, mh + gap + asc, S, ink)
    w, h = ww, mh + gap + asc + S * 0.22
    (OUT / f'{name}.svg').write_text(svg(w, h, mark + word, pad=S * 0.10))


def wordmark_only(ink, name):
    S = 100
    asc = S * heavy.asc
    word, ww = wordmark_paths(0, asc, S, ink)
    (OUT / f'{name}.svg').write_text(svg(ww, asc + S * 0.22, word, pad=S * 0.10))


def mark_only(ink, bar, name):
    mark, mw = mark_paths(0, 0, 100, ink, bar)
    (OUT / f'{name}.svg').write_text(svg(mw, 100, mark, pad=12))


horizontal(INK, None, 'hyperreal-media-horizontal')
stacked(INK, None, 'hyperreal-media-stacked')
wordmark_only(INK, 'hyperreal-media-wordmark')
mark_only(INK, None, 'hyperreal-media-mark')
horizontal(INK, ACCENT, 'hyperreal-media-horizontal-accent')
mark_only(INK, ACCENT, 'hyperreal-media-mark-accent')
horizontal(INK_DARK, None, 'hyperreal-media-horizontal-on-light')
stacked(INK_DARK, None, 'hyperreal-media-stacked-on-light')
mark_only(INK_DARK, None, 'hyperreal-media-mark-on-light')
print('wrote', len(list(OUT.glob('*.svg'))), 'svgs')
