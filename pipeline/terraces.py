# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where a parking deck, a yard or a street edge ends at a wall, the scan has a sharp edge between two levels. The game's ground is
a smooth surface through heights 4 m apart: it could only draw a slope there, and a slope of 7 m looks like a mound of grass.
So the upper side becomes a terrace: a strip that stands on its own wall, with a parapet, right up to the real edge. The ground
below it drops away unseen, and the lower side is level up to the foot of the wall."""
from multiprocessing import Pool
import numpy as np, scipy.ndimage as ndi, shapely, shapely.ops
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Polygon
from common import *
from raster import burn

STEEP = .3          # a slope from which on it is worth looking for a wall
LEAST = 1.6         # metres: a lower step can stay a slope
LONG = 10            # metres of wall that are worth building
DEPTH = 13.         # metres: how far a terrace reaches back from its edge, if nothing else is there
SOFT = 6.           # metres within which the ground of the game mixes the heights of its grid
FAR = 11.           # metres in front of the wall within which its foot is levelled
RAMP = .7            # metres of difference that a way can still climb where it meets a terrace
PORTAL = 14.        # metres that a wall leaves open over a road into a tunnel: it goes on above
LOW = .6            # metres: a step that is nowhere higher has no wall and no parapet, the ground is only closed there (src/city/seams.js)
YARD = 12.          # m2 of floor behind a wall that lies at the lower level, from which on it is a yard
SCRAP = 100                                    # m2 below which a terrace beside a bridge is none
LEAF = .35          # share of such echoes from which on it is a plant
GAP = 6.            # metres that may be missing between two walls, or between a wall and a house: the scan is confused at corners and stairs


def surface(scan, shape):
    """The lowest of the four scanned points in each square metre, with the gaps filled from beside."""
    h, w = shape; top = np.full(shape, np.nan, np.float32)
    for a in range(0, h, 600): q = np.asarray(scan[a * 2:(a + 600) * 2], np.float32).reshape(-1, 2, w, 2).transpose(0, 2, 1, 3).reshape(-1, w, 4); q = np.where(np.isnan(q), 1e9, q).min(2); top[a:a + 600] = np.where(q > 1e8, np.nan, q)
    j, i = ndi.distance_transform_edt(np.isnan(top), return_distances=False, return_indices=True); return top[j, i]


def leafy(shape):
    """Where the scan's pulses came back in several echoes, high above the ground: shrubs let a part of the light through, a floor doesn't.
    A dense belt of them has a top as flat as a terrace, and got a wall and a parapet."""
    f = CACHE / "echoes.npz"
    if not f.exists(): return np.zeros(shape, bool)
    e = np.load(f); every, many = (ndi.uniform_filter(e[k].astype(np.float32), 3) for k in ("every", "many")); return (every > .3) & (many > LEAF * every)


def hedge(p, leaves, x0, y0):
    """Whether what stands along the upper side of an edge is mostly leaves. Trees at the foot of a real wall don't count."""
    d = np.gradient(p, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; q = np.concatenate([p + np.column_stack([-d[:, 1], d[:, 0]]) * m for m in (1.5, 2.5, 3.5)]) - (x0, y0)      # to the left lies the upper side
    j, i = (np.clip(q[:, k].astype(int), 0, n - 1) for k, n in ((1, leaves.shape[0]), (0, leaves.shape[1]))); return bool(leaves[j, i].mean() > .5)


def runs(m, x0, y0):
    """The cells of a grid of 1 m that are set, as polygons."""
    m = m.copy(); m[[0, -1]] = False; m[:, [0, -1]] = False; d = np.diff(m.astype(np.int8), axis=1); (j, a), (_, b) = np.nonzero(d == 1), np.nonzero(d == -1)
    return shapely.union_all(shapely.box(x0 + a + 1, y0 + j - .01, x0 + b + 1, y0 + j + 1.01)) if len(j) else Polygon()


def level(z):
    """A terrace is level or slopes evenly along its wall. Where the scan is confused, at corners, trees and parked cars, its height dipped by up to
    a metre and came back: whatever goes down and up again, or up and down, within 15 m is left out. `z`: one height for every metre."""
    return ndi.grey_opening(ndi.grey_closing(z, 15, mode="nearest"), 15, mode="nearest")


def find(v, top, keep, solid, ways, x0, y0, flights=()):
    """Edges between two levels in one window of the map, each with the upper side on its left. `v` is the ground so far, `top` the
    scanned surface, `keep` where no wall may stand (roadways, water), `solid` where a building does, `ways` the paths that go up and
    down between the levels, `flights` [line, metres to either side] the broad steps: no wall stands on them, also where their middle line stops short of it."""
    z = ndi.gaussian_filter(v, 1); dy, dx = np.gradient(z); steep = ndi.binary_dilation((np.hypot(dx, dy) > STEEP) & ~keep, iterations=5)
    up, down = ndi.maximum_filter(z, 13), ndi.minimum_filter(z, 13); mid = (up + down) / 2; zone = steep & (up - down > LEAST); flat = ndi.median_filter(top, 3)
    seen = ~solid & (flat < up + .8) & (flat > down - 1.5); calm = ndi.maximum_filter(flat, 5) - ndi.minimum_filter(flat, 5) < .7      # level ground, not the slope or the shrubs between
    hi, lo = seen & (flat > mid), seen & (flat <= mid)
    if not (hi & calm).any() or not (lo & calm).any(): return []
    def nearest(m): d, (j, i) = ndi.distance_transform_edt(~m, return_indices=True); return d, flat[j, i]
    (eh, _), (el, _) = nearest(hi), nearest(lo); back, front = hi & calm & (el > 2.5), lo & calm & (eh > 1.5)      # behind the parapet, and out of the shrubs at its foot
    if not back.any() or not front.any(): return []
    (_, zh), (_, zl) = nearest(back), nearest(front); (dh, _), (dl, _) = nearest(hi & (flat > zh - .6)), nearest(lo & (flat < zl + .6))
    high = (ndi.gaussian_filter(np.clip(el - eh, -3, 3).astype(np.float32), .8) > 0) & zone
    edge = runs(high, x0, y0).buffer(.8).buffer(-1.6).buffer(.8).simplify(.6); out = []; paths = shapely.STRtree(ways)
    def cell(a, x, y): return a[np.clip((y - y0).astype(int), 0, a.shape[0] - 1), np.clip((x - x0).astype(int), 0, a.shape[1] - 1)]
    for p in shapely.get_parts(shapely.orient_polygons(edge)):
        if p.geom_type != "Polygon" or p.is_empty: continue
        for ring in [p.exterior, *p.interiors]:
            if ring.length < LONG: continue
            P = shapely.get_coordinates(shapely.line_interpolate_point(ring, np.arange(0, ring.length, 1.))); x, y = P.T; n = len(P); at = lambda a: cell(a, x, y)
            a, b, da, db, hid = at(zh), at(zl), at(dh), at(dl), at(solid); step = a - b
            sharp = ~hid & (da + db < np.clip(step * .7, 3, 4.5))                      # both levels begin within a few metres of the edge: a wall. Further apart it is a bank
            clear = ~at(keep); loop = LineString(np.vstack([P, P[:1]]))
            for k in paths.query(loop, "intersects"):
                for c in shapely.get_parts(paths.geometries[k].intersection(loop)):
                    if not c.is_empty: clear &= np.hypot(*(P - np.array(c.centroid.coords[0])).T) > 2.2      # a path goes through here: leave it its ramp
            for line, half in flights:
                steps = line.buffer(half + .6, cap_style="flat"); clear &= ~shapely.contains_xy(steps, P) | (step > 2 * line.length + 2)      # a stub of 2 m on the map leads down no wall of 11 m: beside Canada Place one took the wall away, and the sidewalk sank
            good = clear & at(zone) & sharp & (step > LEAST); w = ndi.binary_closing(np.tile(good, 3), np.ones(9))[n:2 * n] & clear
            if not w.any(): continue
            s = 0 if w.all() else int(np.argmin(w)); q = (np.arange(n) + s) % n; d = np.diff(np.pad(w[q].astype(int), 1))
            for i, j in zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]):
                k = q[i:j]; ok = good[k]
                if len(k) < LONG or ok.sum() < LONG * .6: continue
                if w.all(): k = np.append(k, k[0]); ok = good[k]
                t = np.arange(len(k)); u, l = (ndi.median_filter(np.interp(t, t[ok], c[k][ok]), 9, mode="nearest") for c in (a, b)); u, l = (ndi.gaussian_filter1d(c, 5, mode="nearest") for c in (level(u), l)); g = ndi.gaussian_filter1d(P[k], 1.2, axis=0, mode="nearest"); g[[0, -1]] = P[k][[0, -1]]
                for end in (0, -1) if not w.all() else ():              # on to the house that it runs up to, and a little into it, so that the corner behind is covered too
                    e = g[end] - g[3 if end == 0 else -4]; e /= max(np.hypot(*e), 1e-6); q_ = g[end] + e * np.arange(1, GAP + 6)[:, None]; h_ = cell(solid, *q_[:int(GAP)].T)
                    if h_.any() and not cell(keep, *q_[:h_.argmax() + 1].T).any():
                        q_ = q_[:h_.argmax() + 6]; m = len(q_); g, u, l = (np.concatenate([q_[::-1], g]), np.pad(u, (m, 0), "edge"), np.pad(l, (m, 0), "edge")) if end == 0 else (np.concatenate([g, q_]), np.pad(u, (0, m), "edge"), np.pad(l, (0, m), "edge"))
                out.append(dict(p=g, up=u, down=l))
    return out


def retained(lines, tree, scan, x0, y0):
    """A mapped retaining wall with a path on each side. A narrow lower walk beside the sea can be
    too narrow for find() to see five level metres. Require two even runs in the scan along the wall.
    Do not infer a wall from one sloping path, or the height of a tree at its edge."""
    if not len(lines): return []
    out = []
    for line in lines:
        if line.length < LONG: continue
        if len(tree.query(line, "dwithin", 4)) < 2: continue
        p = shapely.get_coordinates(shapely.line_interpolate_point(line, np.linspace(0, line.length, round(line.length) + 1)))
        t = np.gradient(p, axis=0); n = t[:, ::-1] * [-1, 1] / np.maximum(np.linalg.norm(t, axis=1)[:, None], 1e-6)

        sides = [p + s * n for s in (-2, 2)]
        right, left = [tree.nearest(shapely.points(q)) for q in sides]
        on = (right != left) & np.logical_and.reduce([shapely.dwithin(shapely.points(q), tree.geometries[k], 1.5) for q, k in zip(sides, (right, left))])
        if on.mean() < .5: continue
        a, b = [ndi.map_coordinates(scan, [(q[:, 1] - y0) / RES - .5, (q[:, 0] - x0) / RES - .5], order=0, mode="constant", cval=np.nan) for q in sides]
        if not np.isfinite(a + b).any(): continue
        lo, hi = np.nanmedian(a), np.nanmedian(b)
        if abs(hi - lo) < LEAST: continue
        good = (np.abs(a - lo) < .35) & (np.abs(b - hi) < .35)
        if good.mean() < .5 or (good & on).sum() < LONG: continue
        # Allow a gap under trees or a roof, up to a terrace depth from either side.
        if ndi.distance_transform_edt(~good).max() > DEPTH: continue
        if hi < lo: p, lo, hi = p[::-1], hi, lo
        out.append(dict(p=p, up=np.full(len(p), hi), down=np.full(len(p), lo)))
    return out


def build(v, scan, keep, solid, ways, taken, drawn, through, wet, mouths=(), decks=None, floor=None, flights=(), mapped=(), cycleways=()):
    """-> the terraces as one area, their height, and the ground without the slopes that they replace, both on the grid of 1 m.
    `taken`: what a terrace leaves alone (roadways, water, bridges, the ground of models). `drawn(low)`: the ground
    as the game draws it, with these heights instead of `v`. `through`: the ways that people follow. Each has to get on to a terrace without a
    step: a small one is ramped, and where that isn't enough, the wall stays a slope. `wet`: water and the shore that falls dry. What
    drops to it is a quay, which has its own wall. `decks`: the outline of the bridges, `floor`: their height, see `beside`. `flights`: see find()."""
    h, w = v.shape; x0, y0 = X0 - OX, Y0 - OY; top = np.where(wet, 1e3, surface(scan, v.shape)).astype(np.float32); step = 4      # a foot in the water is none
    c = v[:h // step * step, :w // step * step].reshape(h // step, step, w // step, step).mean(axis=(1, 3)); zone = ndi.maximum_filter(c, 3) - ndi.minimum_filter(c, 3) > 2; del c      # only here is it worth looking closely
    tree = shapely.STRtree(ways); jobs = []
    for a in range(0, h, 600):
        for b in range(0, w, 600):                      # one window after the other, a little larger than its share
            if not zone[a // step:(a + 600) // step, b // step:(b + 600) // step].any(): continue
            q = slice(max(0, a - 40), min(h, a + 640)), slice(max(0, b - 40), min(w, b + 640)); near = [ways[i] for i in tree.query(shapely.box(x0 + q[1].start, y0 + q[0].start, x0 + q[1].stop, y0 + q[0].stop))]
            here = shapely.box(x0 + q[1].start, y0 + q[0].start, x0 + q[1].stop, y0 + q[0].stop); jobs.append((v[q], top[q], keep[q], solid[q], near, x0 + q[1].start, y0 + q[0].start, [f for f in flights if f[0].distance(here) < f[1]]))
    with Pool(4) as pool: walls = [r for l in pool.starmap(find, jobs, chunksize=1) for r in l]
    del jobs; print("edges in the scan", len(walls), flush=True)
    # Long mapped retaining walls beside the sea may include the short pieces found above.
    for r in retained(mapped, tree, scan, x0, y0):
        # A cycleway can share the paving of a footpath. Keep its full width and shoulder
        # free of the mapped terrace even where no separate strip of asphalt is drawn.
        line = LineString(r["p"])
        r["ride"] = shapely.union_all([g.buffer(2.2) for g in cycleways if line.dwithin(g, DEPTH + 2.2)])
        walls.append(r)
    walls.sort(key=lambda r: -len(r["p"])); each = [LineString(r["p"]) for r in walls]; tree = shapely.STRtree(each); drop = set()
    for n, l in enumerate(each):                        # windows overlap: the longer of two that say the same stays
        if n not in drop: drop |= {int(k) for k in tree.query(l, "dwithin", 2) if k > n and each[k].intersection(l.buffer(2)).length > .3 * each[k].length}
    walls = [r for n, r in enumerate(walls) if n not in drop]; print("one line each", len(walls), round(sum(shapely.length(each))), "m", flush=True)
    leaves = leafy(v.shape); n = len(walls); walls = [r for r in walls if not hedge(r["p"], leaves, x0, y0)]; print("hedges that looked like a wall:", n - len(walls), flush=True)
    n = len(walls); walls = join(walls, list(mouths)); print("walls that go on above a road into a tunnel:", n - len(walls), [tuple(int(c) for c in shapely.get_coordinates(q.centroid)[0]) for r in walls for q in r.get("portals", [])], flush=True)
    shown_, tree = drawn(v), shapely.STRtree(through); sag = sagging(shown_, top)
    model = built(); shapely.prepare(model); solid = ndi.binary_dilation(solid)
    for go in range(6):
        area, high, low, areas = lay(walls, v, keep, taken, shown_, x0, y0, sag, solid, top); land = beside(drawn(low), high, floor); lift, bad = [], set(); pad = shapely.STRtree(areas)
        for i in np.unique(tree.query(area.boundary, "intersects")):
            g = through[i]
            if g.intersection(area).length < 2.5: continue                       # mapped along the foot of the wall, a little too close to it
            for c in shapely.get_parts(shapely.remove_repeated_points(g.intersection(area.boundary))):
                c = c.centroid
                if c.is_empty: continue
                s = g.project(c); a, b = (np.array(g.interpolate(np.clip(s + k, 0, g.length)).coords[0]) for k in (-1., 1.)); m, n = ((int(np.clip(q[1] - y0, 0, h - 1)), int(np.clip(q[0] - x0, 0, w - 1))) for q in (a, b))
                if area.contains(shapely.Point(a)) == area.contains(shapely.Point(b)): continue
                if area.contains(shapely.Point(b)): m, n = n, m
                if solid[n] or model.dwithin(c, 2) or slip(i, c, area, through, tree): continue      # mapped through a building, on to a floor that a model brings, or a little too close to the edge
                gap = float(land[n] - np.nan_to_num(high[m], nan=land[n]))
                if abs(gap) > RAMP: bad |= {int(k) for k in pad.query(c, "dwithin", .5)}
                elif abs(gap) > .06: lift.append((c.x, c.y, gap))
        for c in shapely.get_parts(cliffs(area, high)):      # one terrace close behind another: there is no room for both, the shorter wall stays a slope
            near = pad.query(c, "dwithin", 8); bad |= {int(near.max())} if len(near) > 1 else set()
        if decks is not None: bad |= {n for n, a in enumerate(areas) if 0 < a.area < SCRAP and a.distance(decks) < 4}      # a scrap of a terrace at the corner of a bridge is the side of its own abutment
        print("terraces that ways meet with a step, that run into another, or scraps beside a bridge:", len(bad), "walls that stay a slope,", len(lift), "ramps", flush=True)
        if not bad: break
        walls = [r for n, r in enumerate(walls) if n not in bad]
    for x, y, gap in lift:
        R = 2 + abs(gap) * 10; j0, j1, i0, i1 = max(0, int(y - R - y0)), min(h, int(y + R - y0) + 2), max(0, int(x - R - x0)), min(w, int(x + R - x0) + 2); Y, X = np.mgrid[j0:j1, i0:i1]; t = np.clip((R - np.hypot(X + .5 + x0 - x, Y + .5 + y0 - y)) / (R - 1.5), 0, 1); high[j0:j1, i0:i1] += gap * t * t * (3 - 2 * t)
    meet(area, high, beside(drawn(low), high, floor), x0, y0)
    show = [(round(LineString(r["p"]).length), round(float(np.median(r["up"] - r["down"])), 1), tuple(int(k) for k in r["p"][len(r["p"]) // 2])) for r, a in zip(walls, areas) if not a.is_empty]
    print("terraces on a wall:", len(show), "of", len(each) - len(drop), "edges,", sum(s[0] for s in show), "m,", round(area.area), "m2", sorted(show, reverse=True)[:40], flush=True)
    return area, high, low


def beside(land, high, floor):
    """What a terrace meets at its edge: the ground, or the deck of a bridge that begins there. A sidewalk went down by a metre in front of its bridge,
    towards the ground below the deck. `floor`: the height of the decks and of the first metre beside them, nothing elsewhere. Whichever is closer to the terrace counts."""
    return land if floor is None else np.where(np.abs(floor - high) < np.abs(land - high), floor, land).astype(np.float32)


def meet(area, high, land, x0, y0, exact=False):
    """Beside its wall a terrace ends in ground that is almost as high. There the two meet without a step: changes `high` in place.
    That is laid on so softly that a part of the step stays. `exact` takes that away too, within the last metres."""
    h, w = high.shape; done = 0; share = lambda gap: np.clip((RAMP + .3 - np.abs(gap)) / .3, 0, 1) * gap
    for p in shapely.get_parts(area):
        a, b, c, d = p.bounds; i0, i1, j0, j1 = max(0, int(a - x0) - 4), min(w, int(c - x0) + 5), max(0, int(b - y0) - 4), min(h, int(d - y0) + 5); X, Y = np.meshgrid(np.arange(i0, i1) + .5 + x0, np.arange(j0, j1) + .5 + y0); mine = shapely.contains_xy(p, X, Y)
        if not mine.any() or mine.all(): continue
        H, L = high[j0:j1, i0:i1], land[j0:j1, i0:i1]; far, (j, i) = ndi.distance_transform_edt(mine, return_indices=True); edge = (far > 0) & (far < 1.5); gap = np.where(edge, L[j, i] - H, 0); gap = np.nan_to_num(gap)
        soft = share(gap); k = ndi.gaussian_filter(edge.astype(np.float32), .7); near, (j, i) = ndi.distance_transform_edt(~edge, return_indices=True); lift = ndi.gaussian_filter((ndi.gaussian_filter(soft, .7) / np.maximum(k, 1e-6))[j, i], 1.5)
        t = np.clip(1 - near / (1.5 + 8 * np.abs(lift)), 0, 1); on = ~np.isnan(H) & (mine | (near < 2.5)); H[on] += (lift * t * t * (3 - 2 * t))[on]; done += int((edge & (np.abs(soft) > .1)).sum())
        if exact:                                     # the first row of cells inside gets the height of the land there, the ones behind it less and less of that change
            row = mine & ndi.binary_dilation(~mine, np.ones((3, 3))); soft = np.nan_to_num(share(L - H)); near, (j, i) = ndi.distance_transform_edt(~row, return_indices=True); lift = soft[j, i]; t = np.clip(1 - near / (2 + 8 * np.abs(lift)), 0, 1)
            H[on & mine] += (lift * t * t * (3 - 2 * t))[on & mine]; out = on & ~mine & (np.abs(L - H) < RAMP); H[out] = L[out]
    print("edges of terraces brought level with the ground beside them:", done, "m", flush=True)


def margin(deck, area, bridges, least=.8):
    """The heights along the edge of the terraces belong to the terraces. The cells there, up to a metre outside, held the height of a bridge
    close by or of the ground above the next wall, and the game, which asks for heights around each corner, drew the corner up there: raised
    ground beside Granville Bridge stood up as a spike 31 m high. Such cells take the height of the nearest one that lies well inside. Where a
    terrace runs out in a point beside a bridge that is more than 5 m away, so a cell farther out does too if it holds the height of the bridge."""
    if area.is_empty: return deck
    grow = lambda m: ndi.binary_dilation(m, np.ones((3, 3)), iterations=2); has = np.isfinite(deck); mine = burn([area], 1.0) > 0; over = burn([bridges], 1.0) > 0 if not bridges.is_empty else np.zeros_like(mine)
    core = ndi.binary_erosion(mine, np.ones((3, 3))); firm = (core | mine & ~grow(core)) & has & ~grow(over)      # a narrow strip has no inside
    if not firm.any(): return deck
    j, i = np.nonzero(grow(mine) & has & ~firm); on = bridges.buffer(.25, join_style="mitre"); shapely.prepare(on)      # up to the slit that spans.ledges() lays: a cell is the terrace's if its middle lies on that side, though the bridge may touch it
    free = ~ndi.binary_opening(over, np.ones((2, 2)))[j, i] | ~shapely.contains_xy(on, i + X0 - OX + .5, j + Y0 - OY + .5); j, i = j[free], i[free]; v, u = np.nonzero(firm); far, k = cKDTree(np.column_stack([v, u])).query(np.column_stack([j, i]), distance_upper_bound=12)      # a sliver of a bridge is none
    held = np.zeros(len(j), bool); span = over & has
    if span.any(): q = ndi.distance_transform_edt(~span, return_distances=False, return_indices=True)[:, j, i]; held = (np.abs(deck[j, i] - deck[tuple(q)]) < .5) & ~shapely.contains_xy(bridges, i + X0 - OX + .5, j + Y0 - OY + .5)
    ok = np.isfinite(far) & ((far < 5) | held); j, i, z = j[ok], i[ok], deck[v[k[ok]], u[k[ok]]]; off = np.abs(deck[j, i] - z) > least
    new = deck.copy(); new[j[off], i[off]] = z[off]; print("cells at the edge of terraces that held another height:", int(off.sum()), flush=True); return new


def slip(i, c, area, through, tree):
    """A way that sticks out over the edge by a step or two and goes nowhere from there: the map is a little off, nobody goes down here."""
    out = [q for q in shapely.get_parts(through[i].difference(area)) if q.distance(c) < .3 and q.length > .05]
    if not out or max(q.length for q in out) > 4: return False
    ends = [shapely.Point(p) for q in out for p in (q.coords[0], q.coords[-1]) if not area.dwithin(shapely.Point(p), .3)]; return bool(ends) and not any(k != i and through[k].difference(area).length > 4 for e in ends for k in tree.query(e, "dwithin", .3))


def join(walls, mouths):
    """A road runs through a wall into a tunnel, and the edge above it is lost in the scan: the walls on both sides become one. `mouths`: the ends of tunnels."""
    tree, n = shapely.STRtree(mouths), 0
    while n >= 0 and len(mouths):
        n = -1
        for i, a in enumerate(walls):
            near = [(np.hypot(*(b["p"][0] - a["p"][-1])), k) for k, b in enumerate(walls) if k != i and abs(b["up"][0] - a["up"][-1]) < 1 and np.hypot(*(b["p"][0] - a["p"][-1])) < PORTAL]
            for d, k in sorted(near):
                b = walls[k]; over = LineString([a["p"][-1], b["p"][0]]); into, out = a["p"][-1] - a["p"][-4], b["p"][3] - b["p"][0]; way = b["p"][0] - a["p"][-1]
                if d < .1 or into @ way < 0 or out @ way < 0 or not len(tree.query(over, "dwithin", 8)): continue
                t = np.linspace(0, 1, int(d) + 2)[1:-1]; between = a["p"][-1] + t[:, None] * way; mix = lambda q: np.concatenate([a[q], a[q][-1] + t * (b[q][0] - a[q][-1]), b[q]])
                walls[i] = dict(p=np.vstack([a["p"], between, b["p"]]), up=mix("up"), down=mix("down"), portals=a.get("portals", []) + b.get("portals", []) + [over.buffer(DEPTH, single_sided=True)]); walls.pop(k); n = i; break
            if n >= 0: break
    return walls


def sagging(shown, top):
    """How far the ground as the game draws it (`shown`) lies below the pavement that the scan sees (`top`, once per metre): a terrace followed it down, by up to
    a metre, some steps before its wall. Pavement is where most of nine square metres lie in one plane. Below a car or a shrub it goes on from beside."""
    mid = ndi.median_filter(np.nan_to_num(top, nan=1e3), 3); even = ndi.uniform_filter((np.abs(top - mid) < .15).astype(np.float32), 3) > .6
    if not even.any(): return np.zeros_like(shown)
    far, (j, i) = ndi.distance_transform_edt(~even, return_indices=True); return np.where(far < 4, np.maximum(mid[j, i] - shown, 0), 0).astype(np.float32)


def yards(r, left, top, solid, x0, y0):
    """Where the scan sees the floor of the lower level behind a wall, a light well or a sunken yard, and no terrace. Below trees the edge
    of the wall is lost, its line goes on to the next house, and the paving rose like a hill across the yard."""
    h, w = top.shape; a, b, c, d = left.bounds; i0, i1, j0, j1 = max(0, int(a - x0) - 3), min(w, int(c - x0) + 4), max(0, int(b - y0) - 3), min(h, int(d - y0) + 4); X, Y = np.meshgrid(np.arange(i0, i1) + .5 + x0, np.arange(j0, j1) + .5 + y0)
    l = LineString(r["p"]); foot = np.interp(shapely.line_locate_point(l, shapely.points(X, Y)), np.linspace(0, l.length, len(r["p"])), r["down"]); house = solid[j0:j1, i0:i1] > 0; floor = ndi.binary_opening(ndi.binary_closing((np.abs(top[j0:j1, i0:i1] - foot) < .5) | house, np.ones((3, 3))), np.ones((3, 3))) & ~house      # a narrow well along a house counts, a single gap between two trees doesn't
    if runs(floor, i0 + x0, j0 + y0).intersection(left).difference(l.buffer(2.5)).area < YARD: return Polygon()      # close behind the line it only says that the line lies a step off
    v, u = ndi.distance_transform_edt(house, return_distances=False, return_indices=True); floor |= house & floor[v, u]      # and what of a house stands in it
    return shapely.union_all([p for p in shapely.get_parts(runs(floor, i0 + x0, j0 + y0).buffer(1).buffer(-1.6).buffer(.8).simplify(.5).intersection(left)) if p.difference(l.buffer(2.5)).area > YARD])


def lay(walls, v, keep, taken, shown_, x0, y0, sag=None, solid=None, top=None):
    """The terraces behind these walls: their area, their height, the ground without the slopes, and the share of each wall. `sag`: see above.
    `solid`: buildings. The ground under one is no ground that a terrace has to meet."""
    h, w = v.shape; high = np.full(v.shape, np.nan, np.float32); low = v.copy(); best = np.full(v.shape, 99., np.float32); areas = []
    for r in walls:
        l = LineString(r["p"]); left = l.buffer(DEPTH, single_sided=True); mine = shapely.clip_by_rect(taken, *left.buffer(1).bounds); mine = mine.difference(shapely.union_all(r["portals"])) if r.get("portals") else mine
        if "ride" in r: mine = mine.union(r["ride"])
        if "yard" not in r: r["yard"] = Polygon() if top is None else yards(r, left, top, solid, x0, y0)
        g = left.difference(shapely.union_all([mine, r["yard"], l.buffer(-FAR, single_sided=True).buffer(-.05)])); g = g.buffer(-.4).buffer(.4)
        g = shapely.union_all([p for p in shapely.get_parts(g) if p.geom_type == "Polygon" and p.area > 12 and p.distance(l) < .5]); r["area"] = g; areas.append(g)
    area = shapely.union_all(areas) if areas else Polygon(); shut = area.buffer(GAP / 2, join_style="mitre").buffer(-GAP / 2, join_style="mitre").difference(area)      # corners where the scan lost the edge
    ends = shapely.union_all([shapely.points(r["p"][k]).buffer(GAP) for r in walls if not r["area"].is_empty for k in (0, -1)]); shut = [p for p in shapely.get_parts(shut) if p.geom_type == "Polygon" and p.area > .2 and p.intersects(ends) and p.area < 60]
    gaps = shapely.union_all([p.buffer(.05) for p in shut]).difference(taken)
    for r in walls:
        if "ride" in r: gaps = gaps.difference(r["ride"])
    area = shapely.union_all([area, gaps]).buffer(.02).buffer(-.02); area = shapely.union_all([p for p in shapely.get_parts(area) if p.geom_type == "Polygon" and p.area > 12]).simplify(.05); shapely.prepare(area)
    for r in walls:
        g = r["area"]
        if g.is_empty: continue
        l = LineString(r["p"]); a, b, c, d = l.buffer(DEPTH + 8).bounds; i0, i1, j0, j1 = max(0, int(a - x0)), min(w, int(c - x0) + 2), max(0, int(b - y0)), min(h, int(d - y0) + 2)
        X, Y = np.meshgrid(np.arange(i0, i1) + .5 + x0, np.arange(j0, j1) + .5 + y0); pt = shapely.points(X, Y); far = shapely.distance(pt, l); t = shapely.line_locate_point(l, pt); m = np.linspace(0, l.length, len(r["p"])); up, down = np.interp(t, m, r["up"]), np.interp(t, m, r["down"])
        mine = shapely.intersects_xy(area, X, Y); on = ndi.binary_dilation(mine) & (far < DEPTH + 3); q = shapely.get_coordinates(shapely.line_interpolate_point(l, np.clip(t, .5, l.length - .5) - .5)).reshape(*X.shape, 2); e = shapely.get_coordinates(shapely.line_interpolate_point(l, np.clip(t, .5, l.length - .5) + .5)).reshape(*X.shape, 2)
        left = (e[..., 0] - q[..., 0]) * (Y - q[..., 1]) - (e[..., 1] - q[..., 1]) * (X - q[..., 0]) > 0; past = (t <= 0) | (t >= l.length); was, old = v[j0:j1, i0:i1], shown_[j0:j1, i0:i1]; near = far < best[j0:j1, i0:i1]; best[j0:j1, i0:i1][near & on] = far[near & on]
        shown = ~mine & (left | past) & (np.abs(old - up) < .15 + .12 * far); shown &= ~solid[j0:j1, i0:i1] if solid is not None else True; back = ndi.distance_transform_edt(~shown); share = far / np.maximum(far + back, .1); share = share * share * (3 - 2 * share)      # the ground beside it that must stay as it is
        if sag is not None: s_ = sag[j0:j1, i0:i1]; old = old + ndi.gaussian_filter(np.where(np.abs(old + s_ - up) < .15 + .12 * far, s_, 0), 1) * np.clip((back - 1) / 3, 0, 1)      # beside ground that it has to meet it goes by that ground
        z = up + np.clip(old - up, -.15 - .12 * far, .15 + .12 * far) * share; high[j0:j1, i0:i1][near & on] = z[near & on]
        ease = np.clip((FAR - far) / 5, 0, 1); flat = (mine & left | ~left & ~past) & (back > SOFT); L_ = low[j0:j1, i0:i1]; to = np.where(mine & left, down, was + (down - was) * ease); keep_ = keep[j0:j1, i0:i1] & ~left
        if "ride" in r: keep_ |= shapely.intersects_xy(r["ride"], X, Y)
        L_[flat & ~keep_] = np.minimum(L_, to)[flat & ~keep_]
    return area, high, low, areas


def cliffs(area, deck):
    """Where one terrace runs into another at a different height, as lines a little inside the upper one."""
    x0, y0 = X0 - OX, Y0 - OY; j, i = np.nonzero(np.isfinite(deck)); shapely.prepare(area); k = shapely.contains_xy(area, i + .5 + x0, j + .5 + y0); z = np.full(deck.shape, np.nan, np.float32); z[j[k], i[k]] = deck[j[k], i[k]]; seg = []
    with np.errstate(invalid="ignore"): e, n = z[:, 1:] - z[:, :-1], z[1:] - z[:-1]; e, n = (np.where(np.abs(q) > RAMP + .1, q, 0) for q in (e, n))
    for j, i in np.argwhere(e): a, b = ((i + 1, j), (i + 1, j + 1)); seg.append((b, a) if e[j, i] > 0 else (a, b))      # the upper side is on the left
    for j, i in np.argwhere(n): a, b = ((i, j + 1), (i + 1, j + 1)); seg.append((a, b) if n[j, i] > 0 else (b, a))
    if not seg: return LineString()
    line = shapely.line_merge(shapely.multilinestrings(shapely.linestrings(np.array(seg, float) + (x0, y0))), directed=True)
    out = [q for l in shapely.get_parts(line) if l.length > 2.5 for q in shapely.get_parts(l.simplify(1.).offset_curve(.35)) if q.length > 1.5]; return shapely.union_all(out) if out else LineString()


def rim(area, deck, land, through=()):
    """Where the edge of a terrace needs its wall and a parapet: wherever the land beside it lies lower. `deck`, `land`: heights on the
    grid of 1 m. `through`: the ways that people follow. Where one gets on to the terrace over its ramp, no parapet stands across it."""
    h, w = deck.shape; at = lambda a, p: a[np.clip((p[:, 1] + OY - Y0).astype(int), 0, h - 1), np.clip((p[:, 0] + OX - X0).astype(int), 0, w - 1)]; out = []; shapely.prepare(area)
    ways = shapely.STRtree(through); on = [through[k] for k in ways.query(area, "intersects") if through[k].intersection(area).length > 2.5]
    gate = shapely.union_all([q.buffer(1.8) for g in on for q in shapely.points(shapely.get_coordinates(g.intersection(area.boundary)))]); shapely.prepare(gate)
    for p in shapely.get_parts(shapely.orient_polygons(area)):
        for r in [p.exterior, *p.interiors] if p.geom_type == "Polygon" else ():
            n = max(4, round(r.length)); t = np.arange(n) * r.length / n; c, e = (shapely.get_coordinates(shapely.line_interpolate_point(r, (t + o) % r.length)) for o in (0, .3)); e -= c; e /= np.maximum(np.hypot(*e.T), 1e-6)[:, None]; off = np.column_stack([e[:, 1], -e[:, 0]])
            top = np.nanmax([at(deck, c - off * k) for k in (.4, 1.)], axis=0); foot = np.nanmin([np.where(shapely.contains_xy(area, *(c + off * k).T), 99, at(land, c + off * k)) for k in (1., 1.8)], axis=0); near, next_ = (at(land, c + off * k) for k in (.5, 1.5)); edge = np.minimum(top - foot, at(deck, c - off * .5) - near - np.clip(near - next_, 0, 1) / 2)      # right at the edge: on a slope the land a step further out is lower by itself
            high = ndi.binary_closing(np.tile(top - foot > .25, 3), np.ones(5))[n:2 * n]; high &= ~(shapely.contains_xy(gate, *c.T) & (top - foot < RAMP + .1))
            if not high.any(): continue
            s = 0 if high.all() else int(np.argmin(high)); d = np.diff(np.pad(np.roll(high, -s).astype(int), 1))
            for a, b in zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0]):
                if b - a < 2 or np.take(edge, np.arange(s + a, s + b), mode="wrap").max() < LOW: continue
                u, v = (s + a - .5) * r.length / n % r.length, (s + b - .5) * r.length / n % r.length; out += [r] if high.all() else [shapely.ops.substring(r, u, v)] if u < v else [shapely.ops.substring(r, u, r.length), shapely.ops.substring(r, 0, v)]
    return shapely.union_all([LineString(shapely.get_coordinates(l)) for l in out if l.length > .3]) if out else LineString()
