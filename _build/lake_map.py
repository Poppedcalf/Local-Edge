"""Generates the stylised Lake Kariba field map used in the Local Edge hero.

Illustrative only, not a survey: the lake is built from a south-west to north-east
centreline with a width profile (narrow gorge in the west, wide eastern basins,
narrow again at the dam wall), seeded shoreline noise and a few river inlets.
Contour lines are outward buffers of that outline.

Run: python3 _build/lake_map.py > _build/partials/lake-map.svg   (needs shapely)
"""
import math, random
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union

random.seed(16.52)
W, H = 640, 520


def lerp(a, b, t):
    return a + (b - a) * t


# Centreline from the western tip to the dam wall (north-east).
centre = [(40, 432), (120, 402), (200, 372), (270, 338), (330, 306), (392, 270), (450, 232),
          (500, 198), (545, 166), (580, 136), (604, 108)]
line = LineString(centre)
L = line.length

# Half-width along the lake (t = 0 west tip, 1 dam wall).
def half_width(t):
    base = 4 + 30 * math.sin(math.pi * min(1, t * 1.08)) ** 1.6
    if t > 0.55:
        base += 16 * math.sin(math.pi * (t - 0.55) / 0.42)  # wide eastern basins
    if t > 0.93:
        base *= max(0.18, (1 - t) / 0.07)                      # narrow gorge at the dam wall
    return max(3, base)


phase = [random.uniform(0, 6.28) for _ in range(6)]
def noise(t, side):
    s = 0
    for k, (f, a) in enumerate([(5, 5.0), (11, 3.2), (23, 1.8), (41, 1.0), (67, 0.6), (97, 0.35)]):
        s += a * math.sin(2 * math.pi * f * t + phase[k] + side * 1.7)
    return s


north, south = [], []
N = 220
for i in range(N + 1):
    t = i / N
    p = line.interpolate(t * L)
    p2 = line.interpolate(min(L, t * L + 1))
    p1 = line.interpolate(max(0, t * L - 1))
    dx, dy = p2.x - p1.x, p2.y - p1.y
    n = math.hypot(dx, dy) or 1
    nx, ny = -dy / n, dx / n  # normal pointing "south" (down-right in screen space)
    hw = half_width(t)
    taper = min(1, t / 0.03) * min(1, (1 - t) / 0.01 + 0.15)
    north.append((p.x - nx * (hw + noise(t, 0)) * taper, p.y - ny * (hw + noise(t, 0)) * taper))
    south.append((p.x + nx * (hw + noise(t, 1)) * taper, p.y + ny * (hw + noise(t, 1)) * taper))
lake = Polygon(north + south[::-1]).buffer(0)

# River inlets (drowned valleys) mostly on the southern (Zimbabwean) shore.
inlets = [(0.12, 1, 22, 4), (0.27, 1, 30, 5), (0.39, 1, 18, 4), (0.47, -1, 16, 3.5), (0.58, 1, 40, 6),
          (0.66, 1, 26, 5), (0.74, -1, 20, 4), (0.84, 1, 46, 6.5), (0.9, -1, 14, 3)]
shapes = [lake]
for t, side, length, width in inlets:
    p = line.interpolate(t * L)
    p2 = line.interpolate(min(L, t * L + 1)); p1 = line.interpolate(max(0, t * L - 1))
    dx, dy = p2.x - p1.x, p2.y - p1.y; n = math.hypot(dx, dy) or 1
    nx, ny = -dy / n, dx / n
    start = (p.x + side * nx * half_width(t) * 0.6, p.y + side * ny * half_width(t) * 0.6)
    pts = [start]
    ang = math.atan2(side * ny, side * nx) + random.uniform(-0.35, 0.35)
    x, y = start
    for k in range(6):
        ang += random.uniform(-0.45, 0.45)
        x += math.cos(ang) * (half_width(t) * 0.8 + length) / 6
        y += math.sin(ang) * (half_width(t) * 0.8 + length) / 6
        pts.append((x, y))
    river = LineString(pts)
    shapes.append(river.buffer(width, cap_style=1, join_style=1).buffer(0))
lake = unary_union(shapes).buffer(2.5, join_style=1).buffer(-2.5, join_style=1)
if hasattr(lake, 'geoms'):
    lake = max(lake.geoms, key=lambda g: g.area)  # drop tiny fragments at the gorge

islands = []
for t, off, r in [(0.44, 0.15, 5), (0.61, -0.25, 7), (0.69, 0.3, 4.5), (0.77, -0.1, 6), (0.86, 0.2, 3.5)]:
    p = line.interpolate(t * L)
    c = Point(p.x + off * 20, p.y + off * 14)
    isl = c.buffer(r, resolution=6)
    isl = Polygon([(x + random.uniform(-1.2, 1.2), y + random.uniform(-1.2, 1.2)) for x, y in isl.exterior.coords]).buffer(0)
    if lake.contains(isl):
        islands.append(isl)


def path_d(geom, precision=1):
    parts = []
    for g in getattr(geom, 'geoms', [geom]):
        rings = [g.exterior] + list(g.interiors) if hasattr(g, 'exterior') else [g]
        for ring in rings:
            pts = list(ring.coords)
            if len(pts) < 3:
                continue
            f = lambda q: f'{q[0]:.{precision}f} {q[1]:.{precision}f}'
            parts.append('M' + f(pts[0]) + ''.join('L' + f(q) for q in pts[1:]) + 'Z')
    return ''.join(parts)


water = lake.difference(unary_union(islands)) if islands else lake
out = [f'<path class="map-water" d="{path_d(water.simplify(0.45))}"/>']
for i, dist in enumerate([8, 18, 30, 44, 60, 78]):
    ring = lake.buffer(dist, join_style=1).simplify(1.1)
    out.append(f'<path class="map-contour map-contour--{i + 1}" pathLength="1" d="{path_d(ring)}"/>')
inner = lake.buffer(-4, join_style=1).simplify(0.7)
if not inner.is_empty:
    out.append(f'<path class="map-depth" pathLength="1" d="{path_d(inner)}"/>')
print('\n'.join(out))
