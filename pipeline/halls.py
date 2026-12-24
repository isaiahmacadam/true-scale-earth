# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Large halls with a gable roof: storage sheds, warehouses, churches, armouries.

Step 04 fits pitched roofs to houses and other small buildings only. The roof of a larger one it cut into levels, and a smooth slope
became a staircase of blocks. Here every large building with a simple outline is compared with a roof of two slopes, which may be steeper
on one side and may meet beside the middle, and with a round one. Where the laser scan agrees, the levels give way to that roof. A building with
several roofs side by side, or with wings, is cut into parts that each have two slopes, one slope or none, see wings(). Step 09 calls this."""
import math
import numpy as np, scipy.ndimage as ndi, shapely
from shapely import affinity
from shapely.geometry import Polygon, box

AREA, FILL = 420, .8                  # m2, and how much of the rectangle around it a building fills
NEAR, GAIN = .86, .5                  # so much of the roof lies close to the two slopes, and they explain it so much better than one flat roof
ARCH = 7                              # strips of a round roof
RISE, SLOPE = 1.5, .1                 # what is lower or flatter than that is a flat roof
WINGS, CLOSE, BETTER = 150, .8, .2    # m2 of a building that is looked at for wings, how much of its roof they have to explain, and how much more than the levels do
DEEP, NARROW, FEW = 5, 4., 260        # cuts one after the other, m that a wing is wide at least, and so many heights are enough to compare two cuts


def robust(A, z):
    """Least squares with little weight on what lies far off. -> how far off on average, the answer, how far off each one"""
    w = np.ones(len(z))
    for _ in range(7): q = np.linalg.lstsq(A * w[:, None], z * w, rcond=None)[0]; r = np.abs(z - A @ q); w = 1 / np.sqrt(np.maximum(r, .1))
    return float(np.minimum(r, 3).mean()), q, r


def slopes(t, h, width):
    """The best two slopes over a hall that is `width` metres across, t from one side. -> off, share near, [slope, height in the middle] of both"""
    best = None; share = lambda r, rise: float((r < max(.6, .05 * rise)).mean())
    for step in (width / 24, width / 120):
        for m in np.arange(.2 * width, .8 * width + .01, step) if best is None else np.arange(best[0] - width / 24, best[0] + width / 24, step):
            off, q, r = robust(np.column_stack([np.ones(len(t)), -np.maximum(m - t, 0), -np.maximum(t - m, 0)]), h)
            if best is None or off < best[1]: best = (m, off, q, r)
    m, off, (top, a, b), r = best; mid = width / 2 - m; return off, share(r, max(a * m, b * (width - m))), [[a, top + a * mid], [-b, top - b * mid]]


def arch(t, h, width):
    """The same for a round roof: a parabola, drawn as ARCH flat strips."""
    u = t - width / 2; off, (top, a, b), r = robust(np.column_stack([np.ones(len(u)), u, u * u]), h); f = lambda v: top + a * v + b * v * v; at = np.linspace(-width / 2, width / 2, ARCH + 1)
    return off, float((r < max(.6, .05 * abs(b) * width * width / 4)).mean()), [[k, f(v) - k * v] for v, w in zip(at, at[1:]) for k in [(f(w) - f(v)) / (w - v)]] if b < 0 else None


def roof(b, scan, part=0, area=AREA):
    """Over the outline of one part of the building: the direction of the ridge, the rise and the slopes, [slope, height in the middle of the hall above its lower eave] each, and the height
    of that eave above the street. None if the building has another roof. `scan(x, y)`: heights of roofs."""
    low = b["prisms"][part]; p = Polygon(low["o"], low["i"]).buffer(0)
    if p.geom_type != "Polygon" or p.interiors or p.area < area: return None
    q = shapely.minimum_rotated_rectangle(p); c = np.asarray(q.exterior.coords); ang = math.atan2(*(c[1] - c[0])[::-1])
    if p.area < FILL * q.area: return None
    o = p.centroid; pr = affinity.rotate(p, -ang, origin=o, use_radians=True); x0, y0, x1, y1 = pr.bounds; st = max(.5, math.sqrt(p.area / 4000)); gx, gy = np.meshgrid(np.arange(x0 + .5, x1, st), np.arange(y0 + .5, y1, st))
    ca, sa = math.cos(ang), math.sin(ang); z = scan(o.x + (gx - o.x) * ca - (gy - o.y) * sa, o.y + (gx - o.x) * sa + (gy - o.y) * ca) - b["front"]; ok = shapely.contains_xy(pr.buffer(-.8), gx, gy) & np.isfinite(z) & (z > 1.5)
    if ok.sum() < 300 or ok.mean() < .5: return None
    x, y, h = gx[ok] - x0, gy[ok] - y0, z[ok]; flat = float(np.minimum(np.abs(h - np.median(h)), 3).mean())
    if flat < .45: return None
    # the ridge runs along x, or along y: there the other coordinate counts from the far side, so that it grows to the left of the ridge
    sides = (y, y1 - y0, ang), (x1 - x0 - x, x1 - x0, ang + math.pi / 2); fits = [(*slopes(t, h, w), a, w) for t, w, a in sides]; off, near, both, a, w = min(fits, key=lambda q: q[0]); t = sides[0 if a == ang else 1][0]
    round_ = arch(t, h, w)
    if round_[2] and round_[0] < .8 * off: off, near, both = round_
    if near < NEAR or off > GAIN * flat or both[0][0] < SLOPE or both[-1][0] > -SLOPE or max(both[0][0], -both[-1][0]) > 2: return None
    height = lambda v: min(e + s * v for s, e in both); eave = min(height(-w / 2), height(w / 2)); rise = max(height(v) for v in np.linspace(-w / 2, w / 2, 401)) - eave
    return ([a, rise, [[s, e - eave] for s, e in both]], eave) if rise > RISE and eave > .4 else None


def aisled(b, scan):
    """A hall with lower aisles or a flat rim around it, such as a church: the lowest level stays, and what stands on it gets the roof. -> roof, number of the part, or None"""
    r = roof(b, scan)
    if r: return r, 0
    P = b["prisms"]; on = [n for n, p in enumerate(P) if n and p["z"][0] > b["front"] + 1]
    if not on or len(on) + 1 != len(P): return None
    n = min(on, key=lambda n: P[n]["z"][0]); base = Polygon(P[n]["o"]).buffer(.6)      # the levels above it all stand on this one
    if sum(P[m]["z"][0] < P[n]["z"][0] + .1 for m in on) > 1 or not all(base.contains(Polygon(P[m]["o"]).buffer(0)) for m in on): return None
    r = roof(b, scan, n, AREA / 2); return (r, n) if r and b["front"] + r[1] > P[n]["z"][0] + .3 else None


def leans(z, on, cell=.5):
    """Which share of a roof slopes like a roof, and which is flat. z: a grid of heights, on: where the roof is"""
    gy, gx = np.gradient(ndi.gaussian_filter(ndi.median_filter(z, 5), 1.2), cell); s = np.hypot(gx, gy)[on]; return (float(((s > .12) & (s < 1.2)).mean()), float((s < .06).mean())) if len(s) > 200 else (0., 1.)


def lines(A, h):
    """robust(), but quick: how far off all heights together are, the answer, how far off each one"""
    w = np.ones(len(h))
    for _ in range(3): q = np.linalg.lstsq(A * w[:, None], h * w, rcond=None)[0]; r = np.abs(h - A @ q); w = 1 / np.sqrt(np.maximum(r, .15))
    return float(np.minimum(r, 2.5).sum()), q, r


def wing(at, h, at_ridge=(.3, .4, .5, .6, .7), most=FEW):
    """The simplest roof over some points: flat, one slope or two. at: (x, y). -> cost, share that lies close, [axis it slopes along, [slope, height where that axis is 0] of each strip]"""
    f = 1.
    if len(h) > most: k = np.linspace(0, len(h) - 1, most).astype(int); f = len(h) / most; at, h = [t[k] for t in at], h[k]
    m = float(np.median(h)); r = np.abs(h - m); best = (float(np.minimum(r, 2.5).sum()) + 2, r, [0, [[0., m]]]); one = np.ones(len(h))
    for n, t in enumerate(at):
        a, b = t.min(), t.max()
        if b - a < 3: continue
        c, q, r = lines(np.column_stack([one, t]), h)
        if c + 4 < best[0] and SLOPE / 2 < abs(q[1]) < 1.6: best = c + 4, r, [n, [[float(q[1]), float(q[0])]]]
        for s in (a + (b - a) * g for g in at_ridge):
            c, q, r = lines(np.column_stack([one, -np.maximum(s - t, 0), -np.maximum(t - s, 0)]), h)
            if c + 6 < best[0] and min(q[1:]) > SLOPE / 2 and max(q[1:]) < 1.8: best = c + 6, r, [n, [[float(q[1]), float(q[0] - q[1] * s)], [-float(q[2]), float(q[0] + q[2] * s)]]]
    return best[0] * f, float((best[1] < .6).mean()), best[2]


def divide(at, h, rect, deep, price):
    """Cuts a roof in two, and the halves again, as long as that explains the heights so much better. -> cost, [rectangle, points in it]"""
    whole = wing(at, h)[0]; best = None
    def split(n, s):
        nonlocal best; m = at[n] < s
        if min(m.sum(), (~m).sum()) < 60: return
        c = sum(wing([q[k] for q in at], h[k])[0] for k in (m, ~m))
        if best is None or c < best[0]: best = c, n, float(s)
    if deep and whole > price * 1.2:
        for n, t in enumerate(at):
            for s in np.arange(t.min() + NARROW, t.max() - NARROW + .01, max(1, np.ptp(t) / 24)): split(n, s)
        if best:                          # and then to a quarter of a metre
            _, n, s = best; reach = max(1, np.ptp(at[n]) / 24)
            for v in np.arange(-reach + .25, reach, .25): split(n, s + v)
    if best is None: return whole, [(rect, np.arange(len(h)))]
    _, n, s = best; m = at[n] < s; out, cost = [], price
    for k, side in ((np.flatnonzero(m), n + 2), (np.flatnonzero(~m), n)):
        r = list(rect); r[side] = s; c, l = divide([q[k] for q in at], h[k], r, deep - 1, price); cost += c; out += [(e, k[i]) for e, i in l]
    return (cost, out) if cost < whole else (whole, [(rect, np.arange(len(h)))])


def seat(outline, ang, strips):
    """Sets slopes, [slope, height where the axis across the ridge is 0], on an outline. -> height of the lower eave, [direction, rise, [slope, height in the middle above that eave] ...]"""
    o = np.asarray(outline); t = o[:, 1] * math.cos(ang) - o[:, 0] * math.sin(ang); high = lambda v: np.min([m * v + c for m, c in strips], 0); eave = float(high(t).min()); mid = (t.min() + t.max()) / 2
    return eave, [float(ang), float(high(np.linspace(t.min(), t.max(), 201)).max()) - eave, [[float(m), float(m * mid + c - eave)] for m, c in strips]]


def wings(b, scan):
    """The parts of a building with several roofs: its walls up to the lowest eave, and on them one part for each roof. None if they don't explain the scan much better than the levels."""
    p = Polygon(b["prisms"][0]["o"], b["prisms"][0]["i"]).buffer(0)
    if p.geom_type != "Polygon" or p.area < WINGS or any(Polygon(q["o"]).buffer(0).difference(p.buffer(.6)).area > 5 for q in b["prisms"][1:]): return None
    x0, y0, x1, y1 = p.bounds; gx, gy = np.meshgrid(np.arange(x0, x1 + .5, .5), np.arange(y0, y1 + .5, .5)); z = scan(gx, gy).astype(float)
    if min(z.shape) < 9: return None
    a, flat = leans(z, shapely.contains_xy(p.buffer(-2 if p.area > AREA else -1.2), gx, gy))
    if a < .7 or flat > .1: return None
    e = np.diff(np.asarray(p.exterior.coords), axis=0); way = np.arctan2(e[:, 1], e[:, 0]) % (math.pi / 2); T = np.linspace(0, math.pi / 2, 181)[:-1]; ang = float(T[np.argmax((np.hypot(*e.T) * np.maximum(0, 1 - np.abs((way - T[:, None] + math.pi / 4) % (math.pi / 2) - math.pi / 4) / .05)).sum(1))])      # most walls run along or across this direction
    c, s = math.cos(ang), math.sin(ang); on = shapely.contains_xy(p.buffer(-.8), gx, gy) & (z - b["front"] > 1.5); at = [(gx * c + gy * s)[on], (gy * c - gx * s)[on]]; h = z[on] - b["front"]
    if len(h) < 200: return None
    if len(h) > 4000: k = np.linspace(0, len(h) - 1, 4000).astype(int); at, h = [q[k] for q in at], h[k]
    _, parts = divide(at, h, [-1e6, -1e6, 1e6, 1e6], DEEP, .022 * len(h) + 6); near = 0; out = []
    for rect, k in parts:
        _, share, (n, strips) = wing([q[k] for q in at], h[k], np.arange(.2, .81, .05), 1200); near += share * len(k) / len(h); q = affinity.rotate(box(*rect).intersection(affinity.rotate(p, -ang, origin=(0, 0), use_radians=True)), ang, origin=(0, 0), use_radians=True)
        # the ridge runs across the axis that the roof slopes along; along x the other way round, as in roof()
        for g in shapely.get_parts(q):
            if g.geom_type == "Polygon" and g.area > 3: out.append((shapely.geometry.polygon.orient(g), ang if n else ang + math.pi / 2, strips if n else [[-m, v] for m, v in strips]))
    levels = np.array([q["z"][1] - b["front"] for q in b["prisms"]]); now = float((np.abs(h[:, None] - levels).min(1) < .6).mean())
    if near < CLOSE or near < now + BETTER: return None
    seats = [seat(g.exterior.coords, a, l) for g, a, l in out]; low = min(q[0] for q in seats) - .05
    if low < 2 or max(q[0] + q[1][1] for q in seats) > h.max() + 1.5: return None
    first = b["prisms"][0]; ring = lambda r: [[round(float(v), 3) for v in q[:2]] for q in r.coords[:-1]]
    return [dict(first, z=[first["z"][0], b["front"] + low])] + [dict(o=ring(g.exterior), i=[ring(r) for r in g.interiors], z=[b["front"] + low, b["front"] + e], wing=[*q, b["front"] + e, g.area]) for (g, *_), (e, q) in zip(out, seats)]


def fit(B, own, scan, spread):
    """Gives every large hall in `B` its roof as b["hall"], in place of the levels, and buildings with several roofs their wings: parts with a "wing", [direction, rise, strips, height of the eave, m2].
    b["top"] stays as it was: the look of the walls is guessed from it, and a better roof is no reason for other walls. `own`: ids and names with a hand-made model or look."""
    some = [n for n, b in enumerate(B) if b["src"] == "lidar" and not b.get("gable") and b["area"] >= WINGS and not {b["id"], b["name"]} & own]; out = []
    for n, (r, w) in zip(some, spread(lambda n: (r, None) if B[n]["area"] >= AREA and (r := aisled(B[n], scan)) else (None, wings(B[n], scan)), some)):
        b = B[n]; steps = len(b["prisms"])
        if w: b["prisms"] = w
        elif r: (b["hall"], eave), part = r; low = b["prisms"][part]; b["prisms"] = [*b["prisms"][:1 if part else 0], dict(low, z=[low["z"][0], b["front"] + eave])]
        else: continue
        out.append((b["id"][:8], *(round(v) for v in b["c"]), steps, len(w or [1]) - 1))
    return out
