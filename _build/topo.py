"""Decorative topographic contour lines (no data meaning) for section backgrounds.

Contours of a smooth height field (sum of gaussian hills plus gentle noise),
traced with matplotlib, so the lines never cross. Output: _build/partials/topo.svg
Run: python3 _build/topo.py   (needs numpy, matplotlib)
"""
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from pathlib import Path

rng = np.random.default_rng(1652)
W, H = 1400, 760
xs, ys = np.meshgrid(np.linspace(0, W, 280), np.linspace(0, H, 152))
z = np.zeros_like(xs)
for cx, cy, s, a in [(980, 260, 230, 1.0), (1220, 560, 170, .75), (640, 620, 210, .6), (300, 180, 160, .45)]:
    z += a * np.exp(-(((xs - cx) ** 2 + (ys - cy) ** 2) / (2 * s ** 2)))
for k in range(5):
    fx, fy, ph = rng.uniform(.002, .006), rng.uniform(.002, .006), rng.uniform(0, 6.28)
    z += .05 * np.sin(xs * fx + ph) * np.cos(ys * fy - ph)
fig = plt.figure()
cs = plt.contour(xs, ys, z, levels=np.linspace(z.min() + .05, z.max() - .02, 15))
paths = []
for level_segs in cs.allsegs:
    for seg in level_segs:
        if len(seg) < 8:
            continue
        seg = seg[::2]
        d = 'M' + ' L'.join(f'{x:.0f} {y:.0f}' for x, y in seg)
        paths.append(d)
plt.close(fig)
svg = (f'<svg viewBox="0 0 {W} {H}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'
       f'<g fill="none" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke">'
       + ''.join(f'<path d="{d}"/>' for d in paths) + '</g></svg>')
out = Path(__file__).resolve().parent / 'partials' / 'topo.svg'
out.write_text(svg)
print(len(paths), 'paths', len(svg), 'bytes')
