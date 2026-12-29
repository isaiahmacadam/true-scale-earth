# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""How high the water of every pond and lake stands, and what holds it in.

The map has only outlines. The laser scan saw the water itself: its lowest echoes inside an outline lie on one plane. Where that plane falls, the
pond is a chain of pools, and it is cut into level pieces with a weir between them. Where the land beside a pool is lower than its water, a stone
edge stands, as the scan shows it around the ponds between the towers of Coal Harbour. Step 09 calls lakes(). Paths get heights of their own only after
that, and take the land beside them along, so step 23 calls hold(): it asks tools/check-ponds.mjs where water still stands open, and sets the rest of the stone.
Alone, this file does both to the city.json of a finished map (needs the cache of steps 02 and 05, takes seconds), with `hold` only the second (needs none). Step 05 calls soften() before it cuts the ground: a pond in a
lawn or a wood gets a curved outline there, and lakes() says where such a bank runs."""
import json
import sys
import numpy as np
import shapely
from shapely.geometry import LineString, Polygon

LIFT = .22                        # m, the game draws the water this much above `z` (src/world/water.js)
FALL, STEP = .3, .25              # m: a pond that falls less is level; two pools differ by more than this
THIN = .6                         # echoes per m² under which it is open water
LEAST, SHARE = 18, .04            # m², and part of the whole pond: a smaller pool belongs to its neighbour
FREE = .1                         # m, how far the water stays below the land where the scan leaves a choice
RAISED = .35                      # m, a basin can stand this high above the land around it; more, and the scan saw a roof or a tree
DROP = .4                         # m that a fall between two pools can be higher than in the scan, where the game's land is lower
FINE = .06                        # m, how closely an outline follows the map's
TIDE = .3                         # m above the sea: lower land around a water means that the tide runs in there
CURB, EDGE = .15, .12             # m: the wall that every lake has in the tiles ends this far above the land; an edge ends this far above the water
BESIDE = np.array([.4, .8, 1.4])  # m from the water at which the land is looked at
EVERY, TIMES, MOST = .75, 40, 2.5  # m between two points of a bank, how often each gives way to its neighbours, m it moves at most
NEEDLE, ROUND = 60, .8            # degrees: a sharper tip than this becomes round, with a radius of so many metres
BENT = 145                        # degrees: the same for a corner in a bank of earth
NEAR = .04                        # m, water this close below the top of the tiles' own wall needs an edge too


def echoes(raw, box, corner, res=.5):
    """[x, y, z] of the lowest echo per square metre in a box of city metres. corner: where the raster begins"""
    i0, j0 = (max(0, int((box[k] - corner[k]) / res / 2)) for k in (0, 1)); i1, j1 = (min(raw.shape[1 - k] // 2, int((box[2 + k] - corner[k]) / res / 2) + 1) for k in (0, 1))
    if i1 <= i0 or j1 <= j0: return np.zeros((0, 3))
    a = np.asarray(raw[j0 * 2:j1 * 2, i0 * 2:i1 * 2], float); a = np.where(np.isfinite(a), a, 1e9).reshape(j1 - j0, 2, i1 - i0, 2).min((1, 3)); j, i = np.nonzero(a < 1e8)
    return np.c_[corner[0] + i0 + i + .5, corner[1] + j0 + j + .5, a[j, i]]


def plane(e):
    """The plane under the lowest echoes -> which of them lie on it, and its slope. Trees, bridges and people stand above it."""
    keep = e[:, 2] < np.percentile(e[:, 2], 75) + .5; keep &= e[:, 2] > np.percentile(e[:, 2], 5) - 1; A = np.c_[e[:, :2] - e[:, :2].mean(0), np.ones(len(e))]
    for _ in range(6):
        if keep.sum() < 6: return None
        c = np.linalg.lstsq(A[keep], e[keep, 2], rcond=None)[0]; r = e[:, 2] - A @ c; keep = (r < max(.12, 1.5 * np.std(r[keep]))) & (r > -max(.3, 3 * np.std(r[keep])))
    return keep, c[:2]


def levels(s, z):
    """The heights z at the places s along the fall, as level stretches -> [(from, to, height)], as few as describe them."""
    w = 1 if np.ptp(s) < 80 else 2; b = np.floor((s - s.min()) / w).astype(int); at = [k for k in range(b.max() + 1) if (b == k).sum() > 1]; h = np.array([np.percentile(z[b == k], 15) for k in at]); n = len(h)
    if not n: return []
    best, came = [0.] + [1e9] * n, [0] * (n + 1)
    for j in range(1, n + 1):
        for i in range(j):
            v = np.sort(h[i:j]); m = v[(j - i) // 2]; c = best[i] + float(np.abs(v - m).sum()) + .8
            if c < best[j]: best[j], came[j] = c, i
    cuts = [n]
    while cuts[-1]: cuts.append(came[cuts[-1]])
    cuts = cuts[::-1]; out = [[at[i] * w, (at[j - 1] + 1) * w, float(np.median(h[i:j])), j - i] for i, j in zip(cuts[:-1], cuts[1:])]
    while len(out) > 1:                                    # steps too low to see are no steps
        d = [abs(a[2] - b[2]) for a, b in zip(out[:-1], out[1:])]; k = int(np.argmin(d))
        if d[k] >= STEP: break
        a, b = out[k], out[k + 1]; out[k:k + 2] = [[a[0], b[1], (a[2] * a[3] + b[2] * b[3]) / (a[3] + b[3]), a[3] + b[3]]]
    return [(s.min() + a, s.min() + b, z) for a, b, z, _ in out]


def pools(p, e):
    """One outline and the echoes in it -> [(outline of a pool, height the scan gives its water, or None[, is it a creek])]"""
    inside = p.buffer(-.8); e = e[shapely.contains_xy(inside, e[:, 0], e[:, 1])] if len(e) and not inside.is_empty else e[:0]
    f = plane(e) if len(e) > 20 else None
    if f is None: return [(p, None)]
    keep, slope = f; dark = keep.sum() < THIN * inside.area; e = e[keep]; flat = float(np.percentile(e[:, 2], 20)); one = [(p, sure(flat, e[:, 2]))]
    l = float(np.hypot(*slope)); d = slope / l if l > 1e-9 else np.array([1., 0.])
    if np.ptp(np.percentile(e[:, :2] @ d, [3, 97])) * l < FALL or np.ptp(np.percentile(e[:, 2], [8, 50])) < FALL: return one
    best = None                                            # the direction in which level stretches describe the water best
    for a in np.arange(-80, 81, 8) * np.pi / 180:
        v = np.array([d[0] * np.cos(a) - d[1] * np.sin(a), d[0] * np.sin(a) + d[1] * np.cos(a)]); s = e[:, :2] @ v; steps = levels(s, e[:, 2]); up = np.diff([z for _, _, z in steps])
        if not len(up) or up.min() < 0: continue           # a chain of pools only ever falls one way; anything else is bushes over level water
        z = np.array([z for _, _, z in steps])[np.clip(np.searchsorted([b for _, b, _ in steps], s), 0, len(steps) - 1)]; miss = float(np.minimum(np.abs(e[:, 2] - z), .5).mean()) + .01 * len(steps)
        if best is None or miss < best[0]: best = (miss, v, s, steps)
    if best is None: return one
    _, d, s, steps = best; k = 1
    while k < len(steps):                                  # water as low as in the pool below means that it is the same pool, with reeds in it
        a, b = steps[k - 1], steps[k]; h = e[(s >= b[0]) & (s <= b[1]), 2]
        if len(h) and np.percentile(h, 4) < a[2] + .1: steps[k - 1:k + 1] = [(a[0], b[1], a[2])]
        else: k += 1
    # still water swallows most of the light. Ground that answers everywhere and slopes evenly is a wet meadow, unless it is long and narrow like a creek
    if len(steps) < 2 or not dark and np.ptp(s) ** 2 < 2.5 * p.area: return one
    creek = not dark; out = []; x0, y0, x1, y1 = p.bounds; m = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); R = np.hypot(x1 - x0, y1 - y0); side = np.array([-d[1], d[0]]); ends = [-1e4] + [(a[1] + b[0]) / 2 for a, b in zip(steps[:-1], steps[1:])] + [1e4]
    for (_, _, z), a, b in zip(steps, ends[:-1], ends[1:]):
        c = m @ d; a, b = max(a, c - R), min(b, c + R); q = [m + d * (u - c) + side * v for u, v in ((a, -R), (b, -R), (b, R), (a, R))]
        for g in shapely.get_parts(p.intersection(Polygon(q))):
            if g.geom_type == "Polygon" and g.area > .01: out.append([g, z])
    while len(out) > 1:                                    # a corner that a cut left over goes to the pool it touches most
        k = min(range(len(out)), key=lambda k: out[k][0].area)
        if out[k][0].area >= max(LEAST, SHARE * p.area): break
        g, _ = out.pop(k); o = max(out, key=lambda o: g.buffer(.01).intersection(o[0]).area); u = shapely.make_valid(o[0].buffer(.005, join_style="mitre").union(g.buffer(.005, join_style="mitre")).buffer(-.005, join_style="mitre")); o[0] = max(shapely.get_parts(u), key=lambda v: v.area)
    return [(g, z, creek) for g, z in out]


def sure(z, seen):
    """A level that enough of the echoes agree on, or None: under trees and between reeds the scan does not see the water."""
    return z if (np.abs(seen - z) < .12).mean() > .4 else None


def stairs(mine, seen):
    """The pools of a chain with heights that rise as the scan says. Where the land leaves less than half a step between two, they share the lower water."""
    at = sorted(range(len(mine)), key=lambda k: seen[k]); h = [mine[k][1] for k in at]
    for k in range(len(h) - 2, -1, -1): h[k] = min(h[k], h[k + 1])
    for k in range(1, len(h)):                             # and none falls much farther than the scan says
        fall = min(h[k] - h[k - 1], seen[at[k]] - seen[at[k - 1]] + DROP); h[k] = h[k - 1] + (fall if fall >= STEP / 2 else 0)
    return [[g, z] for z in sorted(set(h)) for g in shapely.get_parts(shapely.union_all([mine[k][0].buffer(.02, join_style="mitre") for k, v in zip(at, h) if v == z]).buffer(-.02, join_style="mitre")) if g.geom_type == "Polygon" and g.area > .01]


def rim(g, land, step=1.):
    """Places along the edge of an outline, and how high the land is just outside -> [x, y, nx, ny], heights. n points to the land."""
    c = np.asarray(shapely.geometry.polygon.orient(g).exterior.coords)[:, :2]; out = []
    for a, b in zip(c[:-1], c[1:]):
        L = float(np.hypot(*(b - a)))
        if L < .05: continue
        t = (b - a) / L; n = max(1, round(L / step)); u = (np.arange(n) + .5) / n * L; out.append(np.c_[a + t * u[:, None], np.full(n, t[1]), np.full(n, -t[0])])
    q = np.concatenate(out); return q, np.asarray(land(q[:, 0] + q[:, 2] * .8, q[:, 1] + q[:, 3] * .8), float)


def height(seen, land, sea=-99., creek=False):
    """Where the water of a pool stands. seen: what the scan says, or None. land: heights along its edge. No wall holds a creek in: it runs lower than its banks"""
    low, mid = np.percentile(land, [5, 50]); shore = max(low - FREE, sea + .05)
    if seen is None or seen > mid + RAISED: return float(shore)
    if creek: return float(min(seen, shore))
    return float(max(seen, min(shore, seen + .3)))


def lakes(outlines, land, raw=None, corner=(0, 0), sea=-99., green=()):
    """[outline] -> the `lakes` of city.json: one entry per pool, z and p as ever. `edge` where stone has to hold the water in: [height of its top, x, y,
    x, y, ...] per piece, the water on its left. `fall` where the water runs over into the next pool: [height of the water there, x, y, ...], this pool on
    its left. `bank` where the land runs down into the water as earth: [what grows there, first corner, last corner, ...], counted along p.
    land(x, y): the ground as the game draws it. green: [(number of the surface, where it lies)]"""
    out = []
    for p in outlines:
        box = p.bounds; e = raw if callable(raw) else (lambda b: echoes(raw, b, corner)) if raw is not None else (lambda b: np.zeros((0, 3))); q, z = rim(p, land); mine = []; tide = np.percentile(z, 25) < sea + TIDE; parts = [(p, None)] if tide else pools(p, e(box))
        for g, seen, *creek in parts:
            q, z = rim(g, land); own = shapely.dwithin(shapely.points(q[:, :2]), p.exterior, .1); mine.append([g, height(seen, z[own] if own.any() else z, sea, any(creek))])
        if len(mine) > 1: mine = stairs(mine, [s for _, s, *_ in parts])
        for k, (g, z) in enumerate(mine):
            c = np.round(np.asarray(shapely.geometry.polygon.orient(g).exterior.coords)[:-1, :2], 2); more = {} if tide else edges(g, z, p, land, [o for j, o in enumerate(mine) if j != k]); b = banks(c, p, green, [LineString(np.array(e[1:]).reshape(-1, 2)) for v in more.values() for e in v])
            out.append(dict(z=round(z - LIFT, 2), p=c.reshape(-1).tolist(), **more, **({"bank": b} if b else {})))
    return out


def banks(c, whole, green, stone, short=4.):
    """Where along the corners c of a pool grass or wood grows down to the water: [surface, first corner, last corner, ...]; the last can lie past the end,
    where the outline begins again. No stub of stone in a bank, and none of bank between stones."""
    n = len(c); d = np.roll(c, -1, 0) - c; L = np.hypot(*d.T); m = c + d / 2; o = np.c_[d[:, 1], -d[:, 0]] / np.maximum(L, 1e-6)[:, None]; kind = np.zeros(n, int); rim = shapely.dwithin(whole.exterior, shapely.points(m), .15)
    for k, g in green:
        shapely.prepare(g)
        for e in (.4, .8): kind[(kind == 0) & rim & shapely.contains_xy(g, *(m + o * e).T)] = k
    return tidy(c, kind, rim, stone, short)


def runs(kind):
    """The stretches of one kind round a ring -> [(kind, first, last + 1)]; the last one can go on past the end, where the ring begins again"""
    n = len(kind); s = next((i for i in range(n) if kind[i] != kind[i - 1]), None); out = []
    if s is None: return [(kind[0], 0, n)]
    i = s
    while i < s + n:
        j = i
        while j < s + n and kind[j % n] == kind[i % n]: j += 1
        out.append((kind[i % n], i, j)); i = j
    return out


def tidy(c, kind, rim, stone, short=4.):
    """The list `bank` from the surface on every side of the outline c. rim: the sides that lie on the shore, not between two pools"""
    n = len(c); d = np.roll(c, -1, 0) - c; L = np.hypot(*d.T); m = c + d / 2; kind = kind.copy()
    if stone: kind[shapely.dwithin(shapely.union_all(stone), shapely.points(m), .3)] = 0
    for soft in (True, False):      # first short pieces of stone go, then short pieces of bank
        for k, i, j in runs(kind > 0):
            if j - i < n and bool(k) != soft and sum(L[q % n] for q in range(i, j)) < short:
                if soft and rim[[q % n for q in range(i, j)]].all() and not (stone and any(l.distance(shapely.Point(m[q % n])) < .3 for l in stone for q in range(i, j))): kind[[q % n for q in range(i, j)]] = kind[(i - 1) % n]
                elif not soft: kind[[q % n for q in range(i, j)]] = 0
    return [int(v) for k, i, j in runs(kind) if k for v in (k, i, j)]


def edges(g, z, whole, land, others):
    """What holds the water of one pool in: stone where the land outside is lower, and the falls where the next pool is."""
    c = np.asarray(shapely.geometry.polygon.orient(g).exterior.coords)[:, :2]; runs, now, outer = [], None, whole.exterior
    for a, b in zip(c[:-1], c[1:]):
        L = float(np.hypot(*(b - a)))
        if L < .02: continue
        n = max(1, round(L)); t = (b - a) / L; o = np.array([t[1], -t[0]])
        for i in range(n):
            u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; m = (u + v) / 2; pt = shapely.Point(m)
            if outer.dwithin(pt, .1): kind = ("edge", z + EDGE) if float(np.min(land(m[0] + o[0] * BESIDE, m[1] + o[1] * BESIDE))) + CURB < z + NEAR else None
            else: low = min((h for q, h in others if q.dwithin(pt, .15)), default=z); kind = ("fall", low) if low < z - .05 else None
            if kind is None: now = None; continue
            if now is None or now[0] != kind or np.hypot(*(now[1][-1] - u)) > .01: now = [kind, [u]]; runs.append(now)
            now[1].append(v)
    if len(runs) > 1 and runs[0][0] == runs[-1][0] and np.hypot(*(runs[0][1][0] - runs[-1][1][-1])) < .01: runs[0][1] = runs.pop()[1] + runs[0][1][1:]      # round the corner where the outline begins
    out = {}
    for (kind, h), q in runs:
        l = LineString(q)
        if kind == "fall" or l.length >= 1.5: out.setdefault(kind, []).append([round(h, 2), *np.round(np.asarray(l.simplify(.03).coords), 2).reshape(-1).tolist()])
    return out


def hold(lakes, open_, short=4.):
    """Stone where water still stands open: open_ as tools/check-ponds.mjs writes it, `lake` and the middles `at` of the open pieces. Between two stones no gap
    shorter than `short` m stays, and no bank runs behind them. Changes `lakes` in place -> how many metres of edge it set"""
    line = lambda e: LineString(np.array(e[1:]).reshape(-1, 2)); long = 0.
    for k in sorted({o["lake"] for o in open_}):
        l = lakes[k]; c = np.array(l["p"]).reshape(-1, 2); ring = shapely.segmentize(shapely.LinearRing(c), 1.); q = np.asarray(ring.coords); n = len(q) - 1; pts = shapely.points((q[:-1] + q[1:]) / 2); each = np.hypot(*np.diff(q, axis=0).T)
        falls = shapely.union_all([line(e) for e in l.get("fall", [])]); had = shapely.dwithin(shapely.union_all([line(e) for e in l.get("edge", [])]), pts, .1)
        on = had | shapely.dwithin(shapely.multipoints([p for o in open_ if o["lake"] == k for p in o["at"]]), pts, .5)
        for v, i, j in runs(on):
            r = np.arange(i, j) % n
            if not v and j - i < n and each[r].sum() < short and not shapely.dwithin(falls, pts[r], .1).any(): on[r] = True
        for v, i, j in runs(on & ~had):
            if not v: continue
            g = LineString(q[np.append(np.arange(i, j) % n, (j - 1) % n + 1)]); long += g.length; l.setdefault("edge", []).append([round(l["z"] + LIFT + EDGE, 2), *np.round(np.asarray(g.simplify(.03).coords), 2).reshape(-1).tolist()])
        kind = np.zeros(len(c), int); old = l.pop("bank", [])
        for v, i, j in zip(old[::3], old[1::3], old[2::3]): kind[np.arange(i, j) % len(c)] = v
        if new := tidy(c, kind, ~shapely.dwithin(falls, shapely.points((c + np.roll(c, -1, 0)) / 2), .15), [line(e) for e in l["edge"]]): l["bank"] = new
    return long


def tips(lakes):
    """The needle-sharp tips of ponds: an angle of less than 60 degrees between two sides of a few metres, on dry land and not where the next pool begins. Nobody digs one.
    Where earth is on both sides, every corner that sticks out into the land: water wears a bank of earth round.
    -> (pool, corner, the round end that takes its place, from side to side)"""
    out = []; pools = [Polygon(np.array(l["p"]).reshape(-1, 2)) for l in lakes]
    for k, l in enumerate(lakes):
        c = np.array(l["p"]).reshape(-1, 2); u, v = np.roll(c, 1, 0) - c, np.roll(c, -1, 0) - c; a, b = np.maximum(np.hypot(*u.T), 1e-9), np.maximum(np.hypot(*v.T), 1e-9); angle = np.arccos(np.clip((u * v).sum(1) / (a * b), -1, 1)); convex = (u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]) * _area(c) < 0
        earth = np.zeros(len(c), bool); w = l.get("bank", [])
        for i, j in zip(w[1::3], w[2::3]): earth[np.arange(i, j) % len(c)] = True
        soft = earth & np.roll(earth, 1) & (angle < np.radians(BENT)) & (np.minimum(a, b) > .8)
        for i in np.where(((angle < np.radians(NEEDLE)) & (np.minimum(a, b) > 2.5) | soft) & convex)[0]:
            if any(j != k and p.distance(shapely.Point(c[i])) < 1 for j, p in enumerate(pools)): continue
            back = min(ROUND / np.tan(angle[i] / 2), .45 * a[i], .45 * b[i]); r = back * np.tan(angle[i] / 2); d, e = u[i] / a[i], v[i] / b[i]; mid = c[i] + (d + e) / np.hypot(*(d + e)) * np.hypot(back, r)
            s, t = c[i] + d * back - mid, c[i] + e * back - mid; f = np.arctan2(s[1], s[0]); g = (np.arctan2(t[1], t[0]) - f + np.pi) % (2 * np.pi) - np.pi; m = int(np.ceil(abs(g) / np.radians(20))); w = f + g * np.arange(m + 1) / m
            out.append((k, int(i), mid + r * np.stack([np.cos(w), np.sin(w)], 1)))
    return out


def _area(c): x, y = c.T; return float((x * np.roll(y, -1) - y * np.roll(x, -1)).sum() / 2)


def rounded(line, tip, arc, near=.06):
    """A line that runs round the tip of a pond, with the round end in its place. None where the line begins or ends in the tip, so that one cannot tell"""
    l = np.asarray(line, float); cut = shapely.LineString([arc[0], tip, arc[-1]]); on = shapely.dwithin(cut, shapely.points(l), near)
    if not on.any(): return l
    i = np.where(on)[0]; i, j = i[0], i[-1]
    if not on[i:j + 1].all() or i == 0 or j == len(l) - 1: return None
    return np.vstack([l[:i], arc if np.hypot(*(l[i - 1] - arc[0])) < np.hypot(*(l[i - 1] - arc[-1])) else arc[::-1], l[j + 1:]])


def blunt(d, x0, y0, tip, arc):
    """The arrays of a tile, corner x0, y0, with land where the tip was. None where something else begins or ends there"""
    import mapbox_earcut as earcut
    o, near = np.array([x0, y0]), []; v = d["shore"].reshape(-1, 2) / 50 + o; at = np.cumsum([0, *d["shoren"]]); shore = [v[a:b] for a, b in zip(at, at[1:])]; new = [rounded(l, tip, arc) for l in shore]
    # A change of bank material may split the shore exactly at this corner.
    # Round a single, unambiguous continuation and keep the split on the
    # first tangent, where round_tips leaves the old bank index.
    ends = [i for i, line in enumerate(new) if line is None]
    if len(ends) == 2:
        i, j = ends
        if np.hypot(*(shore[j][-1] - tip)) < .06: i, j = j, i
        if np.array_equal(shore[i][-1], shore[j][0]) and np.hypot(*(shore[i][-1] - tip)) < .06:
            joined = rounded(np.vstack([shore[i], shore[j][1:]]), tip, arc)
            if joined is not None:
                split = np.argmin(np.hypot(*(joined - arc[0]).T))
                new[i], new[j] = joined[:split + 1], joined[split:]
    if any(l is None for l in new) or all(len(l) == len(m) for l, m in zip(shore, new)): return None
    g = d["gv"].reshape(-1, 2) / 100 + o; cut = shapely.LineString([arc[0], tip, arc[-1]]); nv, ni = np.cumsum([0, *d["gnv"]]), np.cumsum([0, *d["gni"]]); beside = tip + (tip - arc[[0, -1]].mean(0)) / np.hypot(*(tip - arc[[0, -1]].mean(0))) * .4; mats = []
    for k in range(len(d["gmat"])):
        t = d["gi"][ni[k]:ni[k + 1]].reshape(-1, 3); w = g[nv[k]:nv[k + 1]]; near.append(w[shapely.dwithin(cut, shapely.points(w), .03)]) if len(w) else None
        if len(t): mats.append((float(shapely.distance(shapely.polygons(w[t]), shapely.Point(beside)).min()), k))
    if not mats or min(mats)[0] > .3: return None
    k = min(mats)[1]; c = np.array([arc[0], tip, arc[-1]]); q = np.unique(np.round(np.vstack([c, *near]), 2), axis=0); q = q[np.argsort(shapely.line_locate_point(cut, shapely.points(q)))]; q = q[np.hypot(*(q - np.vstack([q[:1] + 9, q[:-1]])).T) > .02]; ring = np.vstack([q, arc[-2:0:-1]])
    t = earcut.triangulate_float64(ring, np.array([len(ring)], np.uint32)).reshape(-1, 3); f = lambda t: (ring[t[:, 1], 0] - ring[t[:, 0], 0]) * (ring[t[:, 2], 1] - ring[t[:, 0], 1]) - (ring[t[:, 1], 1] - ring[t[:, 0], 1]) * (ring[t[:, 2], 0] - ring[t[:, 0], 0]); e = f(t); t = t[np.abs(e) > 1e-4]
    if (e[np.abs(e) > 1e-4] < 0).any(): t = np.where((f(t) < 0)[:, None], t[:, ::-1], t)
    if nv[k + 1] - nv[k] + len(ring) > 65535: return None
    d = dict(d); put = lambda a, i, b: np.concatenate([a[:i], np.asarray(b).reshape(-1).astype(a.dtype), a[i:]]); d["gi"] = put(d["gi"], ni[k + 1], t + (nv[k + 1] - nv[k])); d["gv"] = put(d["gv"], nv[k + 1] * 2, np.round((ring - o) * 100)); d["gnv"], d["gni"] = d["gnv"].copy(), d["gni"].copy(); d["gnv"][k] += len(ring); d["gni"][k] += t.size
    d["shore"] = np.round((np.vstack(new) - o) * 50).astype(d["shore"].dtype).reshape(-1); d["shoren"] = np.array([len(l) for l in new], d["shoren"].dtype); return d


def round_tips(lakes, corner, size, tile):
    """Rounds the tips() of all ponds, in `lakes` and in the tiles of a finished map. corner: of the first tile, tile: its arrays by number -> the changed tiles, and the places"""
    new, places = {}, []
    for k, i, arc in sorted(tips(lakes), key=lambda t: (t[0], -t[1])):
        l = lakes[k]; c = np.array(l["p"]).reshape(-1, 2); all_ = np.vstack([arc, c[i]]); at = np.floor((all_ - corner) / size).astype(int)
        if (at != at[0]).any(): continue                                             # two tiles share it
        key = tuple(int(v) for v in at[0]); d = blunt(new.get(key) or tile(key), *(np.array(corner) + at[0] * size), c[i], arc); lines = {n: [(e[0], rounded(np.array(e[1:]).reshape(-1, 2), c[i], arc)) for e in l.get(n, [])] for n in ("edge", "fall") if n in l}
        if d is None or any(q is None for v in lines.values() for _, q in v): continue
        new[key] = d; places.append(c[i].tolist()); n, more = len(c), len(arc) - 1; move = lambda j: j if j <= i else j + more if j <= n else move(j - n) + n + more
        l["p"] = np.round(np.vstack([c[:i], arc, c[i + 1:]]), 2).reshape(-1).tolist(); l.update({n: [[z, *np.round(q, 2).reshape(-1).tolist()] for z, q in v] for n, v in lines.items()})
        if l.get("bank"): l["bank"] = [int(v) if j % 3 == 0 else move(v) for j, v in enumerate(l["bank"])]
    return new, places


def finish():
    """round_tips() and hold() for the finished map in public/data"""
    import container, os, subprocess, tempfile
    from common import CITY, OUT, ROOT
    f = OUT / "city.json"; man = json.loads(f.read_text())
    if not man.get("lakes"): return
    file = lambda k: OUT / f"tiles/{k[0]}_{k[1]}.bin"; new, places = round_tips(man["lakes"], man["grid"][:2], man["tile"], lambda k: container.unpack(file(k).read_bytes())[1])
    for k, d in new.items(): file(k).write_bytes(container.pack(container.unpack(file(k).read_bytes())[0], d, container.STEPS))
    if new: f.write_text(json.dumps(man, separators=(",", ":"), ensure_ascii=False)); print("corners of ponds made round:", len(places), [(round(x), round(y)) for x, y in places])
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(["node", str(ROOT / "tools/check-ponds.mjs"), CITY], env={**os.environ, "MEND": f"{t}/open.json"}, check=True, capture_output=True); long = hold(man["lakes"], json.load(open(f"{t}/open.json")))
    if long: f.write_text(json.dumps(man, separators=(",", ":"), ensure_ascii=False))
    print(f"stone edges set where paths changed the land beside a pond: {long:.0f} m;", report(man["lakes"]))


def outlines(rows, sea, area, own=Polygon()):
    """The ponds and lakes of the map that lie in the city, without the sea. Finely drawn: the ground has a hole of the same shape, and the sea would show between the two.
    own: ground that landmark models lay. A pond that lies all on it is a fountain or a pool of the model, which has its own water."""
    return [Polygon(p.simplify(FINE).exterior) for r in rows for p in shapely.get_parts(shapely.make_valid(r["geometry"]).difference(sea)) if p.geom_type == "Polygon" and p.area >= 60 and p.within(area) and p.intersection(own).area < .98 * p.area]


def soften(rows, hard):
    """The map draws a pond with a few straight lines. Water wears a bank of earth round: where nothing built stands at the edge, its corners become curves, in place.
    hard: everything that keeps the edge where it is mapped. A basin with straight sides is built, it stays as it is.
    The map cuts a creek into several pieces: where two of them meet is no bank, and a border that each of them bent its own way left slivers of land, walls like pillars in the water. -> how many metres of bank, and how many sharp corners before and after"""
    hard = shapely.make_valid(hard); shapely.prepare(hard); before = after = 0; long = 0.; mapped = [shapely.make_valid(r["geometry"]) for r in rows]; tree = shapely.STRtree(mapped)
    def curve(r, next_):
        nonlocal before, after, long
        p = np.asarray(shapely.segmentize(r, EVERY).coords)[:-1, :2]; d = np.fmin(shapely.distance(hard, shapely.points(p)), shapely.distance(next_, shapely.points(p))); w = np.clip((d - .6) / 3, 0, 1)[:, None]; far = np.clip(.6 * (d - .3), 0, MOST)[:, None]; q = p.copy()
        for _ in range(TIMES):
            q += .5 * w * ((np.roll(q, 1, 0) + np.roll(q, -1, 0)) / 2 - q); o = q - p; l = np.hypot(*o.T)[:, None]; q = p + o * np.minimum(1, far / np.maximum(l, 1e-6))
        long += float((w[:, 0] > 0).mean() * r.length); before += corners(np.array(r.coords)[:-1], hard); new = Polygon(q).simplify(.08).exterior; after += corners(np.array(new.coords)[:-1], hard); return new
    for i, r in enumerate(rows):
        out = []; next_ = shapely.union_all([mapped[j] for j in tree.query(mapped[i], "dwithin", .5) if j != i])
        for g in shapely.get_parts(mapped[i]):
            if g.geom_type != "Polygon": continue
            if g.area > .9 * g.minimum_rotated_rectangle.area: out.append(g); continue
            n = shapely.make_valid(Polygon(curve(g.exterior, next_), [curve(h, next_) for h in g.interiors if h.length > 6])); out += [q for q in shapely.get_parts(n) if q.geom_type == "Polygon"]
        if out: r["geometry"] = shapely.union_all(out)
    return round(long), before, after


def corners(p, hard, sharp=35.):
    """How many corners of a ring turn by more than so many degrees within a metre, away from everything built"""
    r = shapely.LinearRing(p); n = max(8, round(r.length)); q = np.array([r.interpolate(t, normalized=True).coords[0] for t in np.arange(n) / n]); a, b = q - np.roll(q, 1, 0), np.roll(q, -1, 0) - q
    turn = np.degrees(np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))); return int(((turn > sharp) & (shapely.distance(hard, shapely.points(q)) > 2)).sum())


def green(final): return [(2, final["grass"]), (9, final["forest"])]


def main():
    import pickle
    from common import CACHE, OUT, OX, OY, X0, X1, Y0, Y1, built, drawn
    f = OUT / "city.json"; man = json.loads(f.read_text()); G = pickle.load(open(CACHE / "ground.pkl", "rb")); o = (X0 - OX, Y0 - OY)
    man["lakes"] = lakes(outlines(G["lakes"], G["sea"], shapely.box(*o, X1 - OX, Y1 - OY), built()), grid(drawn(0, 1, name="ground4_low.npy"), *o), np.load(CACHE / "dsm_raw.npy", mmap_mode="r"), o, man["seaLevel"], green(G["final"])); f.write_text(json.dumps(man, separators=(",", ":"), ensure_ascii=False)); print(report(man["lakes"]))


def grid(z, x0, y0):
    """Heights once per metre -> height at any place"""
    def at(x, y):
        u, v = np.clip(np.asarray(x, float) - x0, 0, z.shape[1] - 1.001), np.clip(np.asarray(y, float) - y0, 0, z.shape[0] - 1.001); i, j = u.astype(int), v.astype(int); u, v = u - i, v - j
        return (z[j, i] * (1 - u) + z[j, i + 1] * u) * (1 - v) + (z[j + 1, i] * (1 - u) + z[j + 1, i + 1] * u) * v
    return at


def report(l):
    long = lambda k: sum(LineString(np.array(e[1:]).reshape(-1, 2)).length for q in l for e in q.get(k, [])); soft = sum(np.hypot(*(np.roll(c, -1, 0) - c).T)[np.arange(i, j) % len(c)].sum() for q in l for c in [np.array(q["p"]).reshape(-1, 2)] for i, j in zip(q.get("bank", [])[1::3], q.get("bank", [])[2::3])); return f"ponds: {len(l)} pools, {long('edge'):.0f} m of stone edge, {long('fall'):.0f} m of falls, {soft:.0f} m of bank"


if __name__ == "__main__":
    if "hold" not in sys.argv: main()
    finish()
