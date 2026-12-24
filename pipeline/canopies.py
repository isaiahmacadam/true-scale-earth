# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Roofs that stand on posts: gas stations, picnic shelters, pavilions, carports.

The map marks them as "roof" and draws their outline like that of any house. Here the walls go away: what stays is a slab at the height
that the laser scan measured, thin posts below it, and pumps where cars are filled up. People ride and walk through underneath.
The outline and the height are measured. Thickness, posts, pumps and colours are guesses. Step 09 calls this."""
import math
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon

OPEN = ("roof", "carport")
HIGH, HEAD = 8.3, 2.15                # m: anything higher is part of a larger building, or has more below it than thin posts, and the least room below the roof
STEP, INNER = 6., 9.                  # m between posts along the edge, and further in
PUMP = (.28, .5, 1.8)                 # half a pump's width and length, and its height


def is_open(b, own):
    """`own`: what landmarks.json says about it."""
    p = b["prisms"]; return b.get("cls") in OPEN and not own.get("model") and not own.get("walls") and 0 < len(p) <= 2 and p[0]["z"][1] - b["front"] <= HIGH and p[0]["z"][0] < b["base"] + 1.5


def posts(poly, inset, avoid=None):
    """Where posts stand: at the corners, along the sides and, below a wide roof, in rows between."""
    g = poly.buffer(-inset, join_style="mitre"); g = max(shapely.get_parts(g), key=lambda q: q.area) if not g.is_empty else Point(poly.representative_point()).buffer(.1)
    r = np.asarray(shapely.geometry.polygon.orient(g.simplify(.3)).exterior.coords)[:-1]; n = len(r); a = np.arctan2(*(np.roll(r, -1, 0) - r).T[::-1]); turn = np.abs((a - np.roll(a, 1) + math.pi) % (2 * math.pi) - math.pi)
    k = [i for i in range(n) if turn[i] > .45] or [0]; out = []; ring = LineString([*r, r[0]])
    at = [ring.project(Point(r[i])) if i else 0. for i in k] + [ring.length + (ring.project(Point(r[k[0]])) if k[0] else 0.)]
    for u, v in zip(at, at[1:]):
        m = max(1, math.ceil((v - u) / STEP - .25)); out += [ring.interpolate((u + (v - u) * j / m) % ring.length) for j in range(m)]
    box = np.asarray(shapely.minimum_rotated_rectangle(poly).exterior.coords); e = [box[1] - box[0], box[3] - box[0]]; count = [int(np.hypot(*q) // INNER) for q in e]
    if min(count) > 1: out += [p for i in range(1, count[0]) for j in range(1, count[1]) if g.buffer(-3).contains(p := Point(box[0] + e[0] * i / count[0] + e[1] * j / count[1]))]
    kept = []
    for p in out:
        if (avoid is None or not avoid.dwithin(p, .35)) and all(p.distance(q) > 1.6 for q in kept): kept.append(p)
    return kept


def square(x, y, half, long=None, turn=0.):
    c, s, v = math.cos(turn), math.sin(turn), long or half; return [[x + c * a * half - s * b * v, y + s * a * half + c * b * v] for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def raised(b, prisms, ground, avoid=None, fuel=False):
    """The parts of an open roof, with the roof itself last, where step 09 looks for a gable. `ground(x, y)`: height of the ground, `avoid`:
    where no post may stand, streets and other buildings. None if there is no room below it."""
    low, rest = prisms[0], prisms[1:]; poly = Polygon(low["o"], low["i"]).buffer(0); poly = max(shapely.get_parts(poly), key=lambda g: g.area); top = low["z"][1]; big = poly.area > 60
    here = [ground(*q) for q in np.asarray(poly.exterior.coords)] + [ground(*poly.representative_point().coords[0])]; floor = float(np.percentile(here, 80))
    thick = .85 if fuel else .5 if poly.area > 150 else .3 if big else .2; thick = min(thick, max(.14, top - floor - HEAD - .25)); under = top - thick
    if under - max(floor, b["front"]) < HEAD: return None
    wide = 2 * poly.area / max(poly.length / 2, 1e-6); inset = min(1.6 if fuel else .5 if big else .25, wide * .18); half = .2 if fuel or poly.area > 300 else .11 if big else .075
    slab = dict(low, z=[under, top]); free = lambda x, y, d: poly.contains(Point(x, y)) and (avoid is None or not avoid.dwithin(Point(x, y), d))
    if fuel:                           # islands with a post between two pumps, where the cars stop on both sides
        box = np.asarray(shapely.minimum_rotated_rectangle(poly).exterior.coords); e = sorted((box[1] - box[0], box[2] - box[1]), key=lambda q: -np.hypot(*q)); u, v = (q / np.hypot(*q) for q in e); L, W = (float(np.hypot(*q)) for q in e); c = box[:4].mean(0); n = max(2, round(L / 7.5)); turn = math.atan2(u[1], u[0]); out = []
        for i in range(n):
            for d in (-W * .22, W * .22) if W > 9 else (0.,):
                x, y = c + u * ((i + .5) / n - .5) * L * .94 + v * d
                if free(x, y, .8): out.append(dict(o=square(x, y, half, None, turn), i=[], z=[ground(x, y) - .3, under + .06])); out += [dict(o=square(X, Y, *PUMP[:2], turn), i=[], z=[ground(X, Y) - .3, ground(X, Y) + PUMP[2]]) for k in (-1.25, 1.25) for X, Y in [(x + v[0] * k, y + v[1] * k)] if free(X, Y, .8)]
        if len(out) > 1: return [*rest, *out, slab]
    out = [dict(o=square(q.x, q.y, half), i=[], z=[ground(q.x, q.y) - .3, under + .06]) for q in posts(poly, inset, avoid)]
    return [*rest, *out, slab] if out or rest else None
