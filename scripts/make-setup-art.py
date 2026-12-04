#!/usr/bin/env python3
"""Draws the animated artwork for the setup window: design/prototype/assets/setup-art.gif (and a still, setup-art.png).

The loop is 3 seconds: the logo breathes, a glint of light crosses the disc, the glow behind it pulses, and a few
shards drift around it. Everything is drawn from the official logo; nothing is invented.
Run again whenever the logo changes. Needs Pillow only, and takes a few seconds."""
import math, os
from PIL import Image, ImageDraw, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'design', 'prototype', 'assets')
W, H, N, MS = 236, 466, 45, 66          # size, frames, milliseconds per frame (about 3 s loop)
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
    t = i / N; pulse = 0.5 + 0.5 * math.sin(2 * math.pi * t)
    im = background(pulse).convert('RGBA')
    size = int(150 * (1 + 0.018 * math.sin(2 * math.pi * t))); lg = circ(disc, size)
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
    # three shards drifting on slow orbits
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    for k, (r, ph, s) in enumerate([(96, 0.0, 9), (110, 0.37, 7), (88, 0.71, 6)]):
        a = 2 * math.pi * (t + ph); px, py = cx + r * math.cos(a), cy + (r * 0.55) * math.sin(a) - 4
        sd.polygon([(px, py - s), (px + s, py + s * .6), (px - s * .8, py + s * .4)], fill=(176, 140, 255, 120 - 30 * k))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(0.4)))
    # the name and the line under the disc
    tx = ImageDraw.Draw(im); return im.convert('RGB')

frames = [frame(i) for i in range(N)]
frames[0].save(os.path.join(OUT, 'setup-art.png'), optimize=True)
pal = frames[0].quantize(128, method=Image.Quantize.MEDIANCUT)
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
q[0].save(os.path.join(OUT, 'setup-art.gif'), save_all=True, append_images=q[1:], duration=MS, loop=0, optimize=True, disposal=1)
print('setup-art.gif', os.path.getsize(os.path.join(OUT, 'setup-art.gif')) // 1024, 'KB,', N, 'frames')
