# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where the gangways between the quays and the floating docks lie.

usage: python pipeline/gangways.py        writes "ways" in cities/<city>/models/gangways.json, which models/gangways.js draws

The laser scan shows them: a narrow deck with railings that falls evenly from the height of the quay to that of the docks, with nothing on either side.
Docks near a quay for which it shows none get one by rule, because everybody has to get to their boat: through an opening in the railing if there is one,
with a walk of 10 to 22 m, never steeper than 1 in 3.2, clear of boats. "guess" marks those. Needs steps 01 to 05 and dsm_raw.npy."""
import json, math
from multiprocessing import Pool
import numpy as np, shapely, shapely.ops
from shapely import STRtree
from shapely.geometry import LineString, Point
import common, planks, shore
from common import *

DECK, WIDTH, FOOT = .95, 1.5, .3                       # the docks of the game, a usual gangway, and how high docks lay in the scan
SIDE = np.array([-3.6, -3.3, -2.5, -2.2, 2.2, 2.5, 3.3, 3.6]); MID = np.array([-.5, -.25, 0, .25, .5]); T = np.arange(0, 33, .5); _Z = _NEAR = None


def heights(x, y):
    global _Z
    if _Z is None: _Z = np.load(CACHE / "dsm_raw.npy", mmap_mode="r")
    j, i = ((y + OY - Y0) * 2).astype(int), ((x + OX - X0) * 2).astype(int); ok = (i >= 0) & (j >= 0) & (i < _Z.shape[1]) & (j < _Z.shape[0]); out = np.full(x.shape, np.nan); out[ok] = _Z[j[ok], i[ok]]; return out


def across(m, w, off): return np.array(m)[None, None, None] + w[:, None, None] * T[None, :, None, None] + np.stack([-w[:, 1], w[:, 0]], 1)[:, None, None] * off[None, None, :, None]


def fits(v, line): e = v - line; return (abs(e) < .22) | (abs(e - 1.05) < .2)        # the deck, or its railing over it


def slopes(m, w, q, reach, off=MID):
    """All even slopes from `q` metres at the point `m` down to a dock, along the directions `w`, where `reach` says which lengths end on one: [how sure, direction, length, level part, foot]."""
    P, S = across(m, w, off), across(m, w, SIDE); h, s = heights(P[..., 0], P[..., 1]), heights(S[..., 0], S[..., 1]); out = []
    for low in (FOOT, 2 * FOOT):
        for flat in (-1., 1., 3., 5.):
            for L in np.arange(10 + max(flat, 0), 33, 1.):
                if not reach[:, int(L)].any() or not .03 < (q - low) / (L - flat) < .36: continue
                k = int(L * 2); line = (q + (low - q) * np.maximum(T[:k] - flat, 0) / (L - flat))[None, :, None]; core = (T[:k] > max(flat, 1)) & (T[:k] < L - 2); on = fits(h[:, :k], line).any(2)[:, core].mean(1)
                free = (np.isnan(s[:, :k]) | (s[:, :k] < line - .5))[:, core]; free = np.maximum(free[:, :, 2:6].reshape(len(w), -1).mean(1), free[:, :, [0, 1, 6, 7]].reshape(len(w), -1).mean(1) - .05)
                out += [(float(on[i] + free[i] + min(L, 20) * .01), i, L, flat, low) for i in np.flatnonzero((on > .8) & (free > .6) & reach[:, int(L)])]
    return out


def ready(docks):
    """Every worker keeps its own copy of the docks."""
    global _NEAR; _NEAR = docks; shapely.prepare(_NEAR)


def search(job):
    """The best gangway that starts at one place of a quay, `n` points out over the water."""
    m, n = job; back = np.arange(.5, 3, .5); base = heights(m[0] - n[0] * back, m[1] - n[1] * back)
    if np.isnan(base).all() or not 1.5 < (q := float(np.nanmedian(base))) < 5.2: return None
    a = np.arange(-81, 82, 3) * math.pi / 180; c, s = np.cos(a), np.sin(a); w = np.stack([n[0] * c - n[1] * s, n[0] * s + n[1] * c], 1)
    feet = np.array(m) + w[:, None] * np.arange(34)[None, :, None]; reach = shapely.dwithin(_NEAR, shapely.points(feet), 2.5); reach[:, :10] = False
    if not reach.any(): return None
    found = slopes(m, w, q, reach)
    if not found: return None
    sure, i, L, flat, low = max(found); d = w[i]; off = np.arange(-2.5, 2.6, .25); P = across(m, d[None], off); k = int(L * 2); line = (q + (low - q) * np.maximum(T[:k] - flat, 0) / (L - flat))[:, None]
    core = (T[:k] > max(flat, 1)) & (T[:k] < L - 2); on = fits(heights(P[..., 0], P[..., 1])[0, :k], line)[core].mean(0) > .5; u = off[on]; mid, wide = ((u[0] + u[-1]) / 2, u[-1] - u[0]) if len(u) > 2 else (0., WIDTH)
    b = np.array(m) + np.array([-d[1], d[0]]) * np.clip(mid, -1, 1); return sure, tuple(b), tuple(d), float(L), round(float(np.clip(wide - .1, 1.3, 3.2)), 1), q


def edges(land, near, step):
    """Places along the shore, with the direction out over the water."""
    out = []
    for l in shapely.get_parts(shapely.intersection(land.boundary, near)):
        if l.geom_type != "LineString" or l.length < 2: continue
        for t in np.arange(.5, l.length - .5, step):
            m, p, q = l.interpolate(t), l.interpolate(max(0, t - 1)), l.interpolate(t + 1); n = np.array([q.y - p.y, p.x - q.x]); n = n / (np.hypot(*n) or 1)
            if land.contains(Point(m.x + n[0] * .8, m.y + n[1] * .8)): n = -n
            if not land.contains(Point(m.x + n[0] * .8, m.y + n[1] * .8)): out.append(((m.x, m.y), n))
    return out


def follows(wharves, quays):
    """Which pier outlines take their height from the timber walk along them?
    Both ends of the quay must meet the same pier, not a short one beside it."""
    boards = [q for q in quays if q.get("surface") == "boards"]
    def near(p, q):
        return all(any(math.hypot(x - u, y - v) < 2 * q["walk"] for u, v in p) for x, y in (q["from"], q["to"]))
    return [i for i, (_, poly) in enumerate(wharves) if any(near(poly, q) for q in boards)]


def main():
    G = np.load(CACHE / "ground.pkl", allow_pickle=True); land = shapely.union_all([shapely.make_valid(g) for g in G["final"].values()], grid_size=.01); low = G.get("flush"); high = np.load(CACHE / "ground.npy", mmap_mode="r")
    D, piles = planks.together(shore.docks(planks.seen(G["sea"], planks.flats())), planks.mapped(G["sea"]), land, [], planks.roofs()); quay = shapely.union_all([land, *[p for p, _ in piles]], grid_size=.01); shapely.prepare(quay); docks = shapely.union_all(D); shapely.prepare(docks)
    with Pool(initializer=ready, initargs=(docks,)) as pool: found = [f for f in pool.imap_unordered(search, edges(quay, docks.buffer(34), 1.), 32) if f]
    path = ROOT / "cities" / CITY / "models/gangways.json"; old = json.loads(path.read_text()); out = [list(w) for w in old.get("seen", [])]; taken = [LineString([w[:2], w[2:4]]) for w in out]
    for sure, b, d, L, wide, q in sorted(found, key=lambda f: -f[0]):
        way = LineString([b, (b[0] + d[0] * L, b[1] + d[1] * L)])
        if sure < 1.62 or any(way.distance(o) < 2.5 for o in taken): continue
        taken.append(way); a = np.array(b) - np.array(d) * .7; e = way.coords[1]; f = Point(e)
        if docks.distance(f): e = shapely.ops.nearest_points(docks, f)[0].coords[0]
        out.append([round(float(a[0]), 2), round(float(a[1]), 2), round(e[0] + d[0] * .4, 2), round(e[1] + d[1] * .4, 2), int(low is not None and low.distance(Point(a)) < .5), wide])
    out = [w for w in out if not any(np.hypot(w[2] - x, w[3] - y) < r for x, y, r in old.get("own", []))]      # the heliport's model brings its own two bridges
    print("gangways in the scan", len(out), flush=True); guessed = guess(D, quay, piles, low, high, G, taken, old["areas"]); print("by rule", len(guessed))
    built = common.built().buffer(.5); note = "ways: written by pipeline/gangways.py: start on the quay x, y, end on the dock x, y, 1 where the ground has no kerb, width. Found in the federal laser scan, those after `guess` ways are set by rule. seen: read from the scan by hand, where a gangway hides beside a pier or is wide enough for a truck; they come first in ways. areas: where the rule may add some, west, south, east, north. piers: piers read from the scan by hand, height and outline, in place of the one on the map. own: x, y, radius of a model that draws its own ways and floats."; piles = planks.aside(piles, out + guessed)
    piles = [(g, h) for g, h in piles if not any(g.centroid.distance(Point(x, y)) < r for x, y, r in old.get("own", []))]      # nor does a pier on piles stand where a model brings a float: the scan sees the roof of the SeaBus terminal
    piles = planks.begin(piles, shapely.union_all([shapely.make_valid(G["final"][k]) for k in ("path", "bike") if k in G["final"]], grid_size=.01))
    path.write_text('{\n  "_help": ' + json.dumps(note) + ',\n  "areas": ' + json.dumps(old["areas"]) + ',\n  "seen": ' + json.dumps(old.get("seen", [])) + ',\n  "piers": ' + json.dumps(old.get("piers", [])) + ',\n  "own": ' + json.dumps(old.get("own", [])) + f',\n  "guess": {len(out)}' + ',\n  "ways": [\n    ' + ",\n    ".join(json.dumps(o) for o in out + guessed) + "\n  ]\n}\n")
    wharves = [[h, [[round(x, 2), round(y, 2)] for x, y in shapely.geometry.polygon.orient(q.simplify(.1)).exterior.coords[:-1]]] for g, h in piles for q in shapely.get_parts(g.difference(built)) if q.geom_type == "Polygon" and q.area > 12 and not (g.intersects(built) and q.buffer(-.7).is_empty)]      # no ledge along a model that lays the rest of its pier itself
    paving = path.parent.parent / "paving.json"
    along = follows(wharves, json.loads(paving.read_text()).get("quays", [])) if paving.exists() else []
    field = '  "follows": ' + json.dumps(along) + ',\n' if along else ''
    (path.parent / "wharves.json").write_text('{\n  "_help": "Piers that stand on piles, written by pipeline/gangways.py: height above the sea of the scan, and outline. Outlines: OpenStreetMap, their edges and heights: federal laser scan.",\n' + field + '  "wharves": [\n    ' + ",\n    ".join(map(json.dumps, wharves)) + "\n  ]\n}\n"); print("piers on piles", len(piles))


def guess(D, quay, piles, low, high, G, taken, areas):
    """One gangway for each group of docks near a quay for which the scan shows none."""
    bar = [Point(x, y) for kind, x, y, *_ in G["paving"].props if 16 <= kind <= 21]; tr = STRtree(bar) if bar else None; out = []; shapely.prepare(quay)
    solid = [r["geometry"].buffer(.6) for r in layer("building")] + [d["g"].buffer(d["w"] / 2 + .6) for d in G["decks"] if min(d["z"]) < 8]; th = STRtree(solid)      # houses, also floating ones, and low walkways
    for g in shapely.get_parts(shapely.union_all([p.buffer(1.2) for p in D])):
        if not any(a[0] < g.centroid.x < a[2] and a[1] < g.centroid.y < a[3] for a in areas) or any(g.dwithin(w, 3) for w in taken): continue
        docks = shapely.union_all([p for p in D if g.intersects(p)]).intersection(g); inner = docks.buffer(-.45); others = shapely.union_all([p for p in D if not g.intersects(p)]).buffer(.3); shapely.prepare(others)
        if docks.area < 60 or g.distance(quay) > 14 or inner.is_empty: continue
        found = []
        for m, n in edges(quay, g.buffer(16), 2.):
            k = tr.query_nearest(Point(m), max_distance=2.2) if tr else []
            if len(k): m = (bar[k[0]].x, bar[k[0]].y)                          # one piece of the railing makes room, see 09_pack.py
            back = np.array(m) - n * .7; z = next((h for g_, h in piles if g_.dwithin(Point(*back), .1)), None) or float(high[int(back[1] + OY - Y0), int(back[0] + OX - X0)]); drop = z + .15 - DECK
            if not .6 < drop < 6 or not quay.contains(Point(*(back - n * 1.5))) or len(th.query(Point(*back), "dwithin", 1)): continue
            for turn in (0, .5, -.5, 1, -1, 1.35, -1.35):
                w = np.array([n[0] * math.cos(turn) - n[1] * math.sin(turn), n[0] * math.sin(turn) + n[1] * math.cos(turn)])
                for L in np.arange(max(9.5, drop * 3.2), 22.5, 1.5):
                    e = np.array(m) + w * L; way = LineString([m, tuple(e)]); body = way.buffer(WIDTH / 2 + .15, cap_style="flat")
                    if not inner.contains(Point(*e)) or quay.intersects(LineString([tuple(np.array(m) + w * .9), tuple(e)])) or len(th.query(body, "intersects")) or others.intersects(way) or any(way.distance(o) < 4.5 for o in taken): continue
                    found.append((abs(L - 15) + abs(turn) * 6 + 4 * drop / L + 3 * docks.intersection(way).length, [*(float(v) for v in np.round(back, 2)), *(float(v) for v in np.round(e, 2)), int(low is not None and low.distance(Point(*back)) < .5), WIDTH]))
        print("no gangway in the scan for", round(docks.area), "m2 at", tuple(round(v) for v in docks.centroid.coords[0]), "places", len(found))
        if found: out.append(min(found, key=lambda f: f[0])[1])
    return out


if __name__ == "__main__": main()
