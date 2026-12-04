#!/usr/bin/env python3
"""Builds ui/branding/painz/ from the official p4inz logo.

For every icon/image in Mozilla's branding template (browser/branding/unofficial) it writes a Painz
replacement of the SAME size and format, so no Mozilla artwork is left behind. Text files (names, prefs)
are written by hand in ui/branding/painz/ and are not touched here.

Usage: python scripts/make-branding.py [path-to-unofficial-template]
Needs: Pillow. Run again whenever the logo changes."""
import base64, io, os, sys
from PIL import Image, ImageDraw, ImageColor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'work', 'src', 'browser', 'branding', 'unofficial')
OUT = os.path.join(ROOT, 'ui', 'branding', 'painz')
LOGO = os.path.join(ROOT, 'design', 'prototype', 'assets', 'logo.jpg')
BG = (13, 10, 24)

src = Image.open(LOGO).convert('RGB')
cx = cy = 368; r = 316                      # the disc inside the 736 px photo
disc = src.crop((cx - r, cy - r, cx + r, cy + r))

def circ(img, size):
    img = img.resize((size, size), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    img.putalpha(m.resize((size, size), Image.LANCZOS))
    return img

def cyan(img):                              # purple -> cyan, for private / Tor windows
    rgba = img.convert('RGBA'); a = rgba.split()[3]
    h, s, v = rgba.convert('RGB').convert('HSV').split()
    h = h.point(lambda x: (x + 199) % 256)
    out = Image.merge('HSV', (h, s, v)).convert('RGB').convert('RGBA'); out.putalpha(a)
    return out

MASTER = circ(disc, 1024)
MASTER_CYAN = cyan(MASTER)

def is_private(name):
    n = name.lower()
    return 'private' in n or 'pbmode' in n

def render(name, w, h, flat=False):
    m = MASTER_CYAN if is_private(name) else MASTER
    if w == h and not flat:                              # icon: logo fills the square, transparent corners
        pad = max(0, round(w * 0.04)); s = w - 2 * pad
        canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        canvas.alpha_composite(m.resize((s, s), Image.LANCZOS), (pad, pad)); return canvas
    canvas = Image.new('RGBA', (w, h), BG + (255,))      # wide / bitmap: logo centred on the brand surface
    s = int(min(w, h) * 0.78); lg = m.resize((s, s), Image.LANCZOS)
    canvas.alpha_composite(lg, ((w - s) // 2, (h - s) // 2)); return canvas

done = []
for dp, _, files in os.walk(TEMPLATE):
    for f in files:
        p = os.path.join(dp, f); rel = os.path.relpath(p, TEMPLATE); ext = f.lower().rsplit('.', 1)[-1]
        if ext not in ('png', 'ico', 'bmp', 'icns') or f == 'Assets.car':
            continue
        dst = os.path.join(OUT, rel); os.makedirs(os.path.dirname(dst), exist_ok=True)
        try:
            if ext == 'ico':
                sizes = sorted(set(Image.open(p).info.get('sizes') or {(256, 256)}))
                big = max(sizes)[0]; render(f, big, big).save(dst, sizes=[s for s in sizes if s[0] <= 256])
            elif ext == 'icns':
                n = 512 if f.startswith('firefox') else 128      # only the app icon needs to be large
                render(f, n, n).save(dst, format='ICNS')
            else:
                w, h = Image.open(p).size; im = render(f, w, h, flat=(ext == 'bmp'))
                im = im.convert('RGB') if ext == 'bmp' else im
                if ext == 'png' and w * h > 400000:          # big art: 256 colours is plenty and 5x smaller
                    im = im.convert('RGB').quantize(256, method=Image.Quantize.MEDIANCUT)
                im.save(dst, optimize=True) if ext == 'png' else im.save(dst)
            done.append(rel)
        except Exception as e:
            print('SKIP', rel, e)

# about-page SVGs: the logo embedded, plus a plain wordmark in the system font
buf = io.BytesIO(); circ(disc, 256).save(buf, 'PNG'); b64 = base64.b64encode(buf.getvalue()).decode()
logo_svg = f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256" viewBox="0 0 256 256"><image width="256" height="256" xlink:href="data:image/png;base64,{b64}"/></svg>\n'
word_svg = '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="64" viewBox="0 0 260 64"><text x="0" y="46" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif" font-size="46" font-weight="600" letter-spacing="-1" fill="context-fill">Painz</text></svg>\n'
os.makedirs(os.path.join(OUT, 'content'), exist_ok=True)
for name, data in (('content/about-logo.svg', logo_svg), ('content/about-wordmark.svg', word_svg), ('content/firefox-wordmark.svg', word_svg)):
    open(os.path.join(OUT, name), 'w', encoding='utf-8').write(data); done.append(name)
print(f'wrote {len(done)} files into {os.path.relpath(OUT, ROOT)}')
