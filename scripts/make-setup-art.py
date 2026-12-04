#!/usr/bin/env python3
"""Draws the animated artwork for the setup window: design/prototype/assets/setup-art.gif (and a still, setup-art.png).

The loop is about 5 seconds and does one thing: a slow sweep of light crosses the disc. No shards, no pulsing. Everything is drawn from the official logo; nothing is invented.
Run again whenever the logo changes. Needs Pillow only, and takes a few seconds."""
import math, os
from PIL import Image, ImageDraw, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'design', 'prototype', 'assets')
W, H, N, MS = 236, 466, 48, 110          # size, frames, milliseconds per frame (about 3 s loop)
src = Image.open(os.path.join(OUT, 'logo.jpg')).convert('RGB')
disc = src.crop((368 - 316, 368 - 316, 368 + 316, 368 + 316))

def circ(img, size):
    img = img.resize((size, size), Image.LANCZOS).convert('RGBA')
    m = Image.new('L', (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    img.putalpha(m.resize((size, size), Image.LANCZOS)); return img

def background(pulse):
    base = Image.new('RGB', (W, H), (7, 4, 15))
    g = Image.radial_gradient('L').resize((W * 2, W * 2)).crop((0, 0, W * 2, W * 2))   # 0 at the centre, 255 at the edge
    g = ImageChops.invert(g).resize((W + 200, H + 200)); k = 0.78 + 0.22 * pulse
    glow = Image.new('RGB', g.size, (60, 34, 150)); glow.putalpha(g.point(lambda v: int(v * 0.55 * k)))
    base.paste(glow.convert("RGB"), (-100, -170), glow.split()[3])
    return base

def frame(i):
    t = i / N; pulse = 0.5
    im = background(pulse).convert('RGBA')
    size = 150; lg = circ(disc, size)
    # glint: a diagonal band of light that crosses the disc once per loop, clipped to the disc
    band = Image.new('L', (size * 3, size), 0); d = ImageDraw.Draw(band)
    x0 = int((t * 2.2 - 0.6) * size * 1.6)
    d.polygon([(x0, 0), (x0 + 30, 0), (x0 + 30 - 40, size), (x0 - 40, size)], fill=150)
    band = band.filter(ImageFilter.GaussianBlur(7)).crop((0, 0, size, size))
    lit = Image.new('RGBA', (size, size), (255, 255, 255, 0)); lit.putalpha(ImageChops.multiply(band, lg.split()[3]))
    lg.alpha_composite(lit)
    cx, cy = W // 2, 132
    # soft halo behind the disc
    halo = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(halo).ellipse((cx - 92, cy - 92, cx + 92, cy + 92), fill=(120, 70, 255, int(46 + 34 * pulse)))
    im.alpha_composite(halo.filter(ImageFilter.GaussianBlur(22)))
    im.alpha_composite(lg, (cx - size // 2, cy - size // 2))
    # the name and the line under the disc
    tx = ImageDraw.Draw(im); return im.convert('RGB')

frames = [frame(i) for i in range(N)]
frames[0].save(os.path.join(OUT, 'setup-art.png'), optimize=True)
pal = frames[0].quantize(128, method=Image.Quantize.MEDIANCUT)
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
q[0].save(os.path.join(OUT, 'setup-art.gif'), save_all=True, append_images=q[1:], duration=MS, loop=0, optimize=True, disposal=1)
print('setup-art.gif', os.path.getsize(os.path.join(OUT, 'setup-art.gif')) // 1024, 'KB,', N, 'frames')
