# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Roof shapes for a hand-made model, read from the laser scan, so that nobody has to guess a ridge or a shed roof.

usage: python pipeline/roofs.py cities/vancouver/models/granville-island.json

The file lists the buildings with their looks (see src/world/sheds.js): "i" the first letters of a map id, or "o" an outline drawn by hand where the map has none. This step
adds "f", the flat faces of the roof as [x, y, z] corners, "w", the walls below their edges, and "u", the boxes that stand on the
roof. A roof is taken as a profile across the building that stays the same for some length: gables, sheds, saw teeth and flat roofs
in any order. Needs steps 01 and 02. Options per building: "a" the direction of the ridge in degrees, "cap" the height above which
the scan shows something else (a bridge, a tree), "flat" one height for a roof that the scan can't see, "price" what one
more length costs (higher is simpler), "g" the height of the ground, "near" how far the outline may be moved, in metres, to where the scan
shows the building: what floats is often drawn a little beside its real place. "lift" for what floats: how much higher the water of the
game stands than the water on the day of the scan (0.7 m in Coal Harbour: docks lie at 0.25 in the scan and at 0.95 in the game)."""
import json, math, sys, warnings
from pathlib import Path
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import affinity
from shapely.geometry import Polygon, Point, LineString, box

from common import *

STEP = 1.                                                # m, along a building
warnings.filterwarnings("ignore", "All-NaN")


def cuts(cost, n, price, least):
    """The cheapest way to split 0..n into runs, where cost(i, j) is what one run from i to j costs."""
    best, back = [0.] + [1e18] * n, [0] * (n + 1)
    for j in range(least, n + 1):
        for i in range(0, j - least + 1):
            c = best[i] + cost(i, j) + price
            if c < best[j]: best[j], back[j] = c, i
    out, j = [], n
    while j: out.append((back[j], j)); j = back[j]
    return best[n], out[::-1]


def line(v, h):
    """A straight line through a run of heights that doesn't mind a few odd ones."""
    ok = np.isfinite(h)
    if ok.sum() < 2: return 0., float(np.nanmedian(h)) if ok.any() else np.nan
    v, h = v[ok], h[ok]; w = np.ones(len(v))
    for _ in range(6): m = np.average(v, weights=w); s = np.average((v - m) * (h - np.average(h, weights=w)), weights=w) / max(np.average((v - m) ** 2, weights=w), 1e-6); c = np.average(h, weights=w) - s * m; w = 1 / np.maximum(np.abs(h - s * v - c), .08)
    return s, c


class Scan:
    def __init__(self):
        self.h = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); e = np.load(CACHE / "echoes.npz"); self.every, self.many = e["every"], e["many"]

    def at(self, x, y):
        j, i = ((np.asarray(y) - (Y0 - OY)) * 2).astype(int), ((np.asarray(x) - (X0 - OX)) * 2).astype(int); lo = (slice(j.min() - 3, j.max() + 4), slice(i.min() - 3, i.max() + 4)); h = np.asarray(self.h[lo]).astype(float)
        half = tuple(slice(q.start // 2, q.stop // 2 + 1) for q in lo)                    # the echoes were counted per metre, the heights per half metre
        leaf = ndi.uniform_filter(self.many[half].astype(np.float32), 3) / np.maximum(ndi.uniform_filter(self.every[half].astype(np.float32), 3), .04)
        return h[j - lo[0].start, i - lo[1].start], leaf[j // 2 - half[0].start, i // 2 - half[1].start]


def read(scan, poly, turn, b):
    """The heights inside an outline on a grid along (u) and across (v) the ridge, and what the best split costs."""
    c = poly.centroid; loc = affinity.translate(affinity.rotate(poly, -turn, origin=c, use_radians=True), -c.x, -c.y); u0, v0, u1, v1 = loc.bounds; U = np.arange(u0 + .5, u1, STEP); V = np.arange(v0 + .25, v1, .5)
    uu, vv = np.meshgrid(U, V); X = c.x + uu * math.cos(turn) - vv * math.sin(turn); Y = c.y + uu * math.sin(turn) + vv * math.cos(turn); hs = np.stack([scan.at(X + dx * math.cos(turn), Y + dx * math.sin(turn)) for dx in (-.25, .25)]); H = np.nanmedian(hs[:, 0], axis=0); leaf = hs[:, 1].max(0)
    H[~shapely.contains_xy(loc.buffer(-.35), uu, vv)] = np.nan; H[(H > b.get("cap", 30)) | (H < b.get("g", 3.8) + 1.8)] = np.nan; bare = H.copy(); bare[leaf > .3] = np.nan
    if np.isfinite(bare).mean() > .25 * np.isfinite(H).mean(): H = bare
    memo = {}
    def cost(i, j):
        s = H[:, i:j]; m = np.nanmedian(s, axis=1); memo[i, j] = m; return float(np.nansum(np.minimum(np.abs(s - m[:, None]), 1.2))) * .5
    price = b.get("price", max(26, len(V) * .6)); total, runs = cuts(cost, len(U), price, 3); return dict(c=c, loc=loc, U=U, V=V, H=H, runs=[(i, j, memo[i, j]) for i, j in runs], total=total + price * .3 * len(runs), turn=turn)


def profile(V, m, wide, b):
    """A profile across the building as straight pieces: [v from, v to, z from, z to]."""
    ok = np.isfinite(m)
    if ok.sum() < 3: return []
    a, z = np.flatnonzero(ok)[[0, -1]]; v, h = V[a:z + 1], m[a:z + 1]; h = np.interp(v, v[np.isfinite(h)], h[np.isfinite(h)]); fit = {}
    def cost(i, j): s, c = fit[i, j] = line(v[i:j], h[i:j]); return float(np.minimum(np.abs(h[i:j] - s * v[i:j] - c), 1.).sum()) * .5
    _, runs = cuts(cost, len(v), b.get("fine", .55), 3); out = []
    for i, j in runs: s, c = fit[i, j]; s = 0 if abs(s) < .035 else s; c = c if s else float(np.median(h[i:j])); lo, hi = v[i] - .25, v[j - 1] + .25; out.append([lo, hi, s * lo + c, s * hi + c])
    for p, q in zip(out, out[1:]):                       # two slopes that meet, meet in one ridge or valley
        s, t = (p[3] - p[2]) / (p[1] - p[0]), (q[3] - q[2]) / (q[1] - q[0])
        if abs(s - t) > .06 and abs(x := ((q[2] - t * q[0]) - (p[2] - s * p[0])) / (s - t) - p[1]) < 1.3: x += p[1]; z = p[2] + s * (x - p[0]); p[1] = q[0] = x; p[3] = q[2] = z
        elif abs(p[3] - q[2]) < .3: p[3] = q[2] = (p[3] + q[2]) / 2
    for e, inner in ((out[0], 3), (out[-1], 2)):         # a wall that the scan has smeared over a metre or two isn't a roof
        if len(out) > 1 and e[1] - e[0] < 3 and abs(e[3] - e[2]) > 1.3 * (e[1] - e[0]) and e[5 - inner] < e[inner]: e[5 - inner] = e[inner]
    p, q = out[0], out[-1]; s, t = (p[3] - p[2]) / (p[1] - p[0]), (q[3] - q[2]) / (q[1] - q[0]); p[2] -= s * .6; p[0] -= .6; q[3] += t * .6; q[1] += .6       # the eaves stand out a little
    return ([[p[0] - 99, p[0], p[2], p[2]]] if p[0] > V[0] + 1 else []) + out + ([[q[1], q[1] + 99, q[3], q[3]]] if q[1] < V[-1] - 1 else [])


def settle(scan, b, poly):
    """The outline moved to where the scan shows the building: most of it high, and little of a rim around it."""
    x0, y0, x1, y1 = poly.buffer(b["near"] + 3).bounds; x, y = np.meshgrid(np.arange(x0, x1, .5), np.arange(y0, y1, .5)); high = np.nan_to_num(scan.at(x, y)[0]) > b.get("g", 3.8) + 1; n = int(b["near"] * 2)
    inside, rim = (shapely.contains_xy(g, x, y).astype(float) for g in (poly, poly.buffer(2.5).difference(poly))); fits = lambda i, j: (lambda h: (h * inside).sum() / inside.sum() - (h * rim).sum() / rim.sum())(np.roll(high, (-j, -i), (0, 1)))
    i, j = max(((i, j) for i in range(-n, n + 1) for j in range(-n, n + 1)), key=lambda k: fits(*k) - .002 * math.hypot(*k)); return affinity.translate(poly, i / 2, j / 2)


def roof(scan, b, poly):
    if "flat" in b: c = np.asarray(shapely.geometry.polygon.orient(poly).exterior.coords)[:-1]; return [[[round(float(x), 2), round(float(y), 2), b["flat"]] for x, y in c]], [], 0
    rect = np.asarray(shapely.minimum_rotated_rectangle(poly).exterior.coords); t = math.atan2(*(rect[1] - rect[0])[::-1]); turns = [math.radians(b["a"])] if "a" in b else [t, t + math.pi / 2]; r = min((read(scan, poly, k, b) for k in turns), key=lambda r: r["total"])
    faces, U, V, loc, turn, c = [], r["U"], r["V"], r["loc"], r["turn"], r["c"]; world = lambda u, v: (c.x + u * math.cos(turn) - v * math.sin(turn), c.y + u * math.sin(turn) + v * math.cos(turn)); fitted = np.full(r["H"].shape, np.nan)
    for k, (i, j, m) in enumerate(r["runs"]):
        lo, hi = U[i] - (.5 if k else 9), U[j - 1] + (.5 if k < len(r["runs"]) - 1 else 9)
        for a, z, p, q in profile(V, m, j - i, b):
            on = (V >= a) & (V < z); fitted[np.ix_(on, np.arange(i, j))] = (p + (V[on] - a) / (z - a) * (q - p))[:, None]
            for g in shapely.get_parts(shapely.make_valid(loc.intersection(box(lo, a, hi, z)))):
                if g.geom_type == "Polygon" and g.area > .8: g = shapely.geometry.polygon.orient(g.simplify(.05)); faces.append((g, lambda v, a=a, z=z, p=p, q=q: p + (v - a) / (z - a) * (q - p)))
    up = np.nan_to_num(r["H"] - fitted, nan=0); lab, n = ndi.label(ndi.binary_opening(np.repeat(up > .6, 2, axis=1), np.ones((3, 3)))); units = []
    for k, sl in enumerate(ndi.find_objects(lab), 1):
        m = lab[sl] == k; w, d = m.shape[1] * .5, m.shape[0] * .5
        if m.sum() * .25 < 2 or m.mean() < .55 or w > 16 or d > 16: continue
        h = float(np.median(np.repeat(r["H"], 2, axis=1)[sl][m])); u, v = U[0] - .5 + (sl[1].start + sl[1].stop) / 4, V[0] - .25 + (sl[0].start + sl[0].stop) / 4; low = np.nanmin(np.repeat(fitted, 2, axis=1)[sl]); units.append([*(round(q, 1) for q in world(u, v)), round(w, 1), round(d, 1), round(float(low), 1), round(h, 1)])
    out = []
    for g, z in faces:
        for ring in [np.asarray(g.exterior.coords)[:-1]]: out.append([[*(round(float(q), 1) for q in world(*p)), round(float(z(p[1])), 1)] for p in ring])
    return out, sorted(units, key=lambda q: -q[2] * q[3])[:b.get("units", 10)], round(turn % math.pi, 4)


def plane(f):
    a = np.array(f); m = a.mean(0); (s, t), *_ = np.linalg.lstsq(a[:, :2] - m[:2], a[:, 2] - m[2], rcond=None); return lambda x, y: float(m[2] + s * (x - m[0]) + t * (y - m[1]))


def sides(all_faces, ground):
    """Walls below the edges of all faces, also between buildings that touch: [ax, ay, bx, by, foot a, foot b, top a, top b, outside?], outside on the right."""
    P = [max(shapely.get_parts(shapely.make_valid(Polygon([q[:2] for q in f]))), key=lambda g: g.area if g.geom_type == "Polygon" else 0) for _, f in all_faces]; Z = [plane(f) for _, f in all_faces]; tree = shapely.STRtree(P); out = {}
    for n, (k, f) in enumerate(all_faces):
        ring = shapely.geometry.polygon.orient(P[n]); C = np.asarray(ring.exterior.coords); near = [m for m in tree.query(ring.buffer(.3)) if m != n]
        for a, b in zip(C, C[1:]):
            L = math.dist(a, b)
            if L < .05: continue
            d = (b - a) / L; o = np.array([d[1], -d[0]]); edge = LineString([a + o * .12, b + o * .12]); ts = {0., L}
            for m in near:
                g = edge.intersection(P[m])
                for s in shapely.get_parts(g):
                    if s.geom_type == "LineString": ts |= {round(float((np.asarray(q) - a) @ d), 2) for q in s.coords}
            ts = sorted(t for t in ts if 0 <= t <= L); ts = [t for i, t in enumerate(ts) if not i or t - ts[i - 1] > .12 or t == L]
            for s, t in zip(ts, ts[1:]):
                p, q = a + d * s, a + d * t; mid = Point(*((p + q) / 2 + o * .12)); hit = [m for m in near if P[m].contains(mid)]; top = (Z[n](*p), Z[n](*q)); foot = max(((Z[m](*p), Z[m](*q)) for m in hit), key=sum) if hit else (ground[k], ground[k])
                if top[0] - foot[0] < .12 and top[1] - foot[1] < .12: continue
                w = out.setdefault(k, [])
                if w and not hit and w[-1][8] and math.dist(w[-1][2:4], p) < .15 and abs((w[-1][2] - w[-1][0]) * d[1] - (w[-1][3] - w[-1][1]) * d[0]) < .05 * math.dist(w[-1][:2], w[-1][2:4]) and abs(w[-1][7] - top[0]) < .15 and abs((w[-1][7] - w[-1][6]) / math.dist(w[-1][:2], w[-1][2:4]) - (top[1] - top[0]) / (t - s)) < .03: w[-1][2:4] = [round(float(e), 1) for e in q]; w[-1][5] = round(foot[1], 1); w[-1][7] = round(top[1], 1); continue
                w.append([*(round(float(e), 1) for e in (*p, *q)), *(round(float(e), 1) for e in (*foot, *top)), 0 if hit else 1])
    return out


def main(path):
    path = Path(path); d = json.loads(path.read_text()); scan = Scan(); B = {r["id"]: r["geometry"] for r in layer("building")}; faces = []
    for k, b in enumerate(d["buildings"]):
        poly = Polygon(b["o"]) if "o" in b else next(g for i, g in B.items() if i.startswith(b["i"])); poly = max(shapely.get_parts(shapely.make_valid(poly.simplify(.3))), key=lambda g: g.area)
        if b.get("near"): poly = settle(scan, b, poly)
        f, b["u"], b["t"] = roof(scan, b, poly); f = [[[x, y, round(z + b.get("lift", 0), 1)] for x, y, z in q] for q in f]; faces += [(k, q) for q in f]; b["f"] = f
        print(b.get("i", b.get("n")), "faces", len(f), "z", sorted({q[2] for p in f for q in p})[:: max(1, len(f) // 3)][:6], "units", len(b["u"]))
    for k, w in sides(faces, [b.get("g", 3.8) + b.get("lift", 0) for b in d["buildings"]]).items(): d["buildings"][k]["w"] = w
    keys = lambda b: "    " + json.dumps(b, separators=(",", ":"), ensure_ascii=False)
    path.write_text(json.dumps({k: v for k, v in d.items() if k != "buildings"}, ensure_ascii=False)[:-1] + ',\n  "buildings": [\n' + ",\n".join(map(keys, d["buildings"])) + "\n  ]}\n"); print(path.stat().st_size // 1024, "KB")


if __name__ == "__main__": main(sys.argv[1])
