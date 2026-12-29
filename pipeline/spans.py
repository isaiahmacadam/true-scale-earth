# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Small bridges over the water as the laser scan shows them. The map only knows the middle line of the paths on such a bridge, and a
width guessed for each of them turns one broad curved bridge with two paths into two narrow ones with a gap between them. From above
the scan sees the floor, the water beside it, and the top of the railing in some of its points: in a few only, so one looks through it."""
import math
import numpy as np, shapely, shapely.ops
from scipy import ndimage as ndi
from scipy.signal import savgol_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from shapely import LineString, Point, Polygon, box
from common import *
from raster import burn

LEVEL, REACH, REST, PAST = .5, 14, .6, 6.         # m: how far the floor may differ from the path's height, how far it may reach from the middle line, how far a bridge rests on the land, how far past its ends to look
RAIL, PIECE, INSET = 18, 1.9, .14       # the grey railing in src/world/props.js, the length of a piece, and how far inside the edge it stands. Its colour is a guess
SAME = .45     # metres: closer to the height of a deck than this, what the scan shows beside it is a part of it
SEAM = 1.1      # metres: a deck and a terrace that differ by less go on into one another
LAMPS = (8, 11, 22, 23, 24, 25, 26, 38)      # the lamps in src/world/props.js
EDGES = (16, 17, 18, 19, 20, 21, 30)     # railings, granite blocks and timber kerbs, as in pipeline/brims.py
RANK = ("motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "service", "standard_gauge", "subway", "light_rail")


def low_walk(top, fit, bed):
    """Keep a mapped low bridge where the raw scan shows its floor in two separate stretches.
    Each cross section needs three adjacent half-metre returns level across the walk and close to the fit."""
    bands = np.lib.stride_tricks.sliding_window_view(top, 3, axis=1)
    floor = bands.mean(axis=2)
    level = (np.ptp(bands, axis=2) < .15) & (floor - bed[:, None] > .35) & (np.abs(floor - fit[:, None]) < .35)
    clear = level.any(axis=1) & (fit - bed > .35)
    pairs = np.flatnonzero(clear[1:] & clear[:-1])
    return len(pairs) >= 2 and pairs[-1] - pairs[0] >= 3


def crown(z, seen, step, grade=.2):
    """Recover a short hump lost to smoothing. A tree or a higher crossing is not
    evidence: require a coherent rise and fall across three narrow bands of returns.
    Keep both landings and let a correction run out at the existing grade limit."""
    if len(z) < 5: return z
    mid = seen[:, 1]
    clear = (seen[:, 2] - seen[:, 0] < .35) & (mid > z + .6) & (mid < z + 2.8)
    rise = grade * step
    out = z.copy()
    for i in range(2, len(z) - 2):
        if not clear[i - 1:i + 2].all(): continue
        if not all(.2 <= mid[i] - mid[j] <= rise for j in (i - 1, i + 1)): continue
        for j in (i - 1, i, i + 1):
            height = min(mid[j], z[0] + j * rise, z[-1] + (len(z) - 1 - j) * rise)
            out = np.maximum(out, height - np.abs(np.arange(len(z)) - j) * rise)
    out[0], out[-1] = z[0], z[-1]
    return out


def tip(g, end, by, left, right):
    """The strip that carries a way straight on past one of its ends, as wide as the way itself and cut off square."""
    p, q = (g.interpolate(d) for d in ((0, min(1, g.length)) if end == 0 else (g.length, max(g.length - 1, 0)))); k = by / max(p.distance(q), 1e-6); l = LineString([q, (p.x + (p.x - q.x) * k, p.y + (p.y - q.y) * k)])
    if end == 0: left, right = right, left                  # seen from the bridge its left is the way's right
    return shapely.union_all([l.buffer(left, cap_style="flat", single_sided=True), l.buffer(-right, cap_style="flat", single_sided=True)])


def reaches(lines, short, rim=5., most=9.):
    """How far each way carries on past its two ends: at the wall where a bridge begins the game's ground bends down some metres too
    early, and there the deck reaches on to where the ground is level with it. `lines`: (middle line, half width to the left, to the right), `short`: says
    for places whether the ground lies too low there. All ways that come down side by side end on one straight cut across the bridge."""
    tree = shapely.STRtree([g for g, *_ in lines]); out = [[0., 0.] for _ in lines]; free = []
    for n, (g, left, right) in enumerate(lines):
        for end, (a, b) in enumerate(((0, min(1, g.length)), (g.length, max(g.length - 1, 0)))):
            p, q = (np.array(g.interpolate(d).coords[0][:2]) for d in (a, b)); u = (p - q) / max(np.hypot(*(p - q)), 1e-6)
            if any(m != n for m in tree.query(Point(p + u * 3), "dwithin", 2)): continue      # the next piece goes on here
            v = np.array([-u[1], u[0]]); l, r = (right, left) if end == 0 else (left, right); side = np.linspace(-r + .3, l - .3, max(3, int((l + r) / .7))); by = np.arange(.25, rim, .5)
            low = [short(p + u * d + v * side[:, None]).mean() > .1 for d in by]; free.append((l + r, n, end, p, u, by[np.nonzero(low)[0][-1]] + .5 if any(low) else 0.))
    free.sort(key=lambda t: -t[0]); done = set()
    for k, (w, n, end, p, u, by) in enumerate(free):
        if k in done: continue
        row = [j for j, t in enumerate(free) if j not in done and t[4] @ u > .94 and abs((t[3] - p) @ u) < 8 and abs((t[3] - p) @ [-u[1], u[0]]) < w / 2 + t[0] / 2 + 3.5]; done |= set(row); cut = max([(free[j][3] - p) @ u + free[j][5] for j in row if free[j][5] > 0], default=None)
        if cut is None: continue
        for j in row: _, m, e, q, _, by_ = free[j]; to = cut - (q - p) @ u; out[m][e] = round(float(to), 2) if 0 < to < most else by_
    return out


def hidden(seen, ground, streets):
    """Does a tree hide the end of a walkway beside a raised street? `seen`: what the scan has around it, `ground`: the bare ground there, `streets`: heights of
    the streets nearby. Then its height is not known, and the bare ground, which may be the foot of the wall, must not stand in for it."""
    return bool((np.asarray(seen) < ground + 1).mean() < .2 and (np.asarray(seen) > ground + 3).any() and (np.asarray(streets) > ground + 1.2).any())      # what shows between the leaves is mostly not that ground. The street itself may show there too


def landing(line, end, scan, ground, up=1.2, near=.6, most=18.):
    """How many metres a footbridge goes on past the end that the map gives it. The map often ends it at the foot of a mound or a bank, the scan shows it floating on over that
    slope, until it lies on the top. With its end pinned to the foot, the whole bridge was laid metres too low. `end`: 0 or -1, `scan`, `ground`: heights at places x, y.
    -> 0 where it lies on the ground already, or where the scan loses it: at a house, below trees."""
    c = shapely.get_coordinates(line); p = c[end]; a = shapely.get_coordinates(line.interpolate(min(3, line.length) if end == 0 else -min(3, line.length)))[0]; u = (p - a) / max(np.hypot(*(p - a)), 1e-6)
    s = np.arange(0, most, .5); o = np.arange(-1.25, 1.3, .5); x, y = p[0] + u[0] * s, p[1] + u[1] * s; v = np.percentile(scan(x[:, None] - u[1] * o, y[:, None] + u[0] * o), 25, axis=1); room = v - ground(x, y)
    if not room[0] > up: return 0.
    level, lost = v[0], 0
    for k in range(1, len(s)):
        if not abs(v[k] - level) < .5:          # a railing's post, a low branch or somebody who stood there
            lost += 1
            if lost > 2: return 0.
            continue
        level, lost = v[k], 0
        if room[k] < near: return float(s[k])
    return 0.


def floors(ways, scan, street, off=.6, true=.35, run=6., link=2.5, rise=.2):
    """Where walkways beside a street have a floor of their own. They mostly share the height of that street, and the scan of a sidewalk is full of lamps and people. But where the
    scan shows a floor that is even across the way and goes on evenly along it for `run` metres, at another height than the street, the walkway lies there: one that runs on
    level beside a falling street was pulled down to it, and climbed back to its bridge as a ramp that nobody has built. Ways that join count as one, however
    short their pieces are: else one piece kept its floor, the next was too short to tell, and a step was left between them. `scan(c, nx, ny)`: scanned heights across the way, one
    row for each point, `street(i, t, c, z)`: height of the street beside way `i` at `t` metres, NaN where there is none. Returns points, their heights and which belong together."""
    P, Z, L = [np.zeros((0, 2))], [np.zeros(0)], [np.zeros(0)]
    for i, g in enumerate(ways):
        n = max(2, int(round(g.length)) + 1); t = np.linspace(0, g.length, n); c = shapely.get_coordinates(shapely.line_interpolate_point(g, t)); d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
        seen = scan(c, -d[:, 1], d[:, 0]); z = seen[:, 1]
        with np.errstate(invalid="ignore"): on = (np.abs(seen - z[:, None]).max(1) < true) & (np.abs(street(i, t, c, z) - z) > off)
        with np.errstate(invalid="ignore"): same = np.r_[False, on[1:] & on[:-1] & (np.abs(np.diff(z)) < .1 + rise * g.length / (n - 1)), False]; on &= same[1:] | same[:-1]      # a floor goes on to at least one side
        P.append(c[on]); Z.append(z[on]); L.append(np.full(on.sum(), g.length / n))
    P, Z, L = np.vstack(P), np.concatenate(Z), np.concatenate(L)
    if not len(P): return P, Z, np.zeros(0, int)
    e = cKDTree(P).query_pairs(link, output_type="ndarray"); e = e[np.abs(Z[e[:, 0]] - Z[e[:, 1]]) < .1 + rise * np.hypot(*(P[e[:, 0]] - P[e[:, 1]]).T)]
    n, part = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(P),) * 2), directed=False); keep = np.bincount(part, L, n)[part] >= run
    return P[keep], Z[keep], part[keep]


def spot(p):
    """The same key for two ends that meet."""
    return round(float(p[0]) * 5), round(float(p[1]) * 5)


def on_floor(floor, c, z, near=2., true=.35):
    """Which points `c` of a way at the heights `z` lie on one of these floors."""
    if not len(floor[0]): return np.zeros(len(c), bool)
    return np.array([any(abs(floor[1][k] - h) < true for k in ks) for ks, h in zip(cKDTree(floor[0]).query_ball_point(c, near), z)], bool)


def alongside(hit, after):
    """Which points of a street run beside a bridge, so that the bridge ends there. `hit`: near it and lower, `after`: off its end, where the street that goes
    on from the bridge lies. That one is not beside it, but one that ran along the bridge before does so at its end as well."""
    return hit & (~after | (hit & ~after).any())


def land(lines, past, deck, drawn, ends, run=8., most=1.2, floor=None):
    """Lets the decks down to the ground `drawn` at the joint where they end, across their whole width, so that nobody feels a lip: what is missing at
    the joint is made up over the last `run` metres of the bridge. `ends`: the height of each way at its start and end. A higher bridge right beside it had lent the new metres its own height; where they lie on the ground already, they stay there. Changes `deck` in place. Where the bank beside the way falls off by more than `most` metres it stays as it is.
    `floor`: all decks. Where another one goes on past the joint, nothing ends and the ground far below it tells nothing."""
    x0, y0 = X0 - OX, Y0 - OY; whole = burn([floor], 1.0) > 0 if floor is not None else None; cell = lambda a, x, y: a[np.clip((y - y0).astype(int), 0, a.shape[0] - 1), np.clip((x - x0).astype(int), 0, a.shape[1] - 1)]
    for first in (True, False):
        if not first: was = deck.copy()
        for (g, left, right), two, tall in zip(lines, past, ends):
            for end, by in enumerate(two):
                if by < .3: continue
                p, q = (np.array(g.interpolate(k).coords[0][:2]) for k in ((0, min(1, g.length)) if end == 0 else (g.length, max(g.length - 1, 0)))); u = (p - q) / max(np.hypot(*(p - q)), 1e-6); back = min(run, .7 * g.length)
                l, r = (right, left) if end == 0 else (left, right); corners = np.array([p + u * s + np.array([-u[1], u[0]]) * v for s in (-back, by + 3) for v in (-r - 1.5, l + 1.5)]); (a, b), (c, d) = corners.min(0), corners.max(0)
                i0, j0, i1, j1 = max(0, int(a - x0)), max(0, int(b - y0)), min(deck.shape[1], int(c - x0) + 1), min(deck.shape[0], int(d - y0) + 1)
                if i1 <= i0 or j1 <= j0: continue            # it ends beyond the edge of the map
                X, Y = np.meshgrid(np.arange(i0, i1) + .5 + x0, np.arange(j0, j1) + .5 + y0)
                s = (X - p[0]) * u[0] + (Y - p[1]) * u[1]; v = (Y - p[1]) * u[0] - (X - p[0]) * u[1]; z = deck[j0:j1, i0:i1]
                joint = p + u * by; x, y = joint[0] - u[1] * v, joint[1] + u[0] * v; stop = np.ones(v.shape, bool) if whole is None else ~cell(whole, x + u[0] * 2, y + u[1] * 2)
                if first:                                    # from the way's own end straight to the ground at the joint. Where that is too far down, only what lies high above or below both is put right
                    own = stop & (s > -.5) & (s < by + 1) & (v > -r) & (v < l); down = np.nan_to_num(cell(drawn, x, y) - tall[end], nan=99.); near = np.abs(down) < .75 * most
                    z[own & near] = (tall[end] + down * np.clip(s / by, 0, 1))[own & near]; z[own & ~near & (np.abs(z - tall[end]) > .8) & (np.abs(z - drawn[j0:j1, i0:i1]) > .8)] = tall[end]; continue
                lack = np.nan_to_num(cell(drawn, x, y) - cell(was, x, y)); lack *= np.clip((most - np.abs(lack)) / (most / 2), 0, 1); t = np.clip((s + back) / (by + back), 0, 1); on = stop & np.isfinite(z) & (s > -back) & (s < by + 3) & (v > -r - 1.5) & (v < l + 1.5) & (np.abs(z - was[j0:j1, i0:i1]) < 1e-4); z[on] += (lack * t * t * (3 - 2 * t))[on]


def sills(road_deck, streets, deck, drawn, land=None, middles=(), run=9., most=.6):
    """The last look at every place where a street drives on to a deck: what the deck lies above or below the ground `drawn` there is made up over `run`
    metres, so that no sill is left across the lanes, whatever rule gave the deck its height. `streets`: outlines of the streets on land. More than `most` metres is a street
    below or beside the bridge. `middles`: the streets' own lines. Where one runs on over a deck it lies on the ground all the way,
    as long as `drawn` is the `land` there and does not bend down to the wall below the bridge. Returns the heights."""
    def on_land(m):
        m = m.intersection(road_deck); c = shapely.get_coordinates(shapely.segmentize(shapely.get_parts(m)[0], 1.)) if m.length > 1 and len(shapely.get_parts(m)) == 1 else np.zeros((0, 2)); j, i = (np.clip((c[:, k] - o).astype(int), 0, n - 1) for k, o, n in ((1, y0, deck.shape[0]), (0, x0, deck.shape[1])))
        flat = np.abs(land[j, i] - drawn[j, i]) < .15 if land is not None else np.ones(len(c), bool); return [LineString(c[k:k + 2]) for k in range(len(c) - 1) if flat[k] and flat[k + 1]]
    x0, y0 = X0 - OX, Y0 - OY; line = road_deck.boundary.intersection(shapely.union_all(streets).buffer(-.5)) if len(streets) else LineString(); line = [g for g in [*shapely.get_parts(line), *(q for m in middles for q in on_land(m))] if g.geom_type == "LineString" and g.length > .2]
    if not line: return deck
    p = np.vstack([shapely.get_coordinates(shapely.line_interpolate_point(g, np.arange(.1, g.length, .5))) for g in line]); inside = burn([road_deck], 1.0) > 0; h, w = deck.shape; J, I = (np.clip((p[:, k] - o).astype(int), 1, n - 2) for k, o, n in ((1, y0, h), (0, x0, w)))
    side = [(a, b) for a in (-1, 0, 1) for b in (-1, 0, 1)]; near = np.stack([np.where(inside[J + b, I + a], deck[J + b, I + a], np.nan) for a, b in side]); off = np.stack([np.hypot(I + a + .5 + x0 - p[:, 0], J + b + .5 + y0 - p[:, 1]) for a, b in side]); off[~np.isfinite(near)] = np.inf
    has = np.isfinite(off).any(0); p, J, I, near, off = p[has], J[has], I[has], near[:, has], off[:, has]
    if not len(p): return deck
    top = near[off.argmin(0), np.arange(len(p))]; lack = drawn[J, I] - top; lack *= np.clip((most - np.abs(lack)) / .15, 0, 1); tree = cKDTree(p); j, i = np.nonzero((burn([shapely.MultiPoint(p).buffer(run)], 1.0) > 0) & np.isfinite(deck)); c = np.column_stack([i + x0 + .5, j + y0 + .5])
    d, k = tree.query(c, k=min(5, len(p))); d, k = (a.reshape(len(c), -1) for a in (d, k)); new = deck.copy(); t = np.clip(1 - np.maximum(d[:, 0] - .7, 0) / run, 0, 1); on = np.abs(deck[j, i] - top[k[:, 0]]) < 1.5
    new[j[on], i[on]] += (lack[k].mean(1) * t * t * (3 - 2 * t))[on].astype(np.float32); print("sills where streets drive on to a deck, evened out along", round(sum(g.length for g in line)), "m, up to", round(float(np.abs(lack).max()), 2), "m"); return new


def floor(road_deck, lines, deck, dsm, land, drawn, houses, known, wide=6.):
    """What lies between two decks, or between a deck and the land it comes down to, and belongs to the same structure: the scan shows a
    floor at their height, high above the bare ground. The map knows only the middle lines of the ways across it, and a wall would stand
    in the middle of the floor along each of them. At the ends the deck reaches on to where the game's ground, `drawn` with heights 4 m
    apart, is level with it, see `reaches` (step 05 has let it down to the ground by then, so what is left of 30 cm is 5).
    `lines`: the middle lines of the decks with their half widths to the left and right, `deck`: heights around the decks, `dsm`: the scanned surface on the grid of 0.5 m,
    `land`: the ground on that of 1 m, `known`: where the width is known already, beside a footbridge over the water: a wider floor there left its railing inside and
    drew a wall at the edge. Returns the floor, and how far each line carries on past its start and its end."""
    import terraces
    x0, y0 = X0 - OX, Y0 - OY; free = shapely.union_all([road_deck, houses.buffer(.5)]); close = road_deck.buffer(wide).buffer(.1 - wide).difference(free); z = np.nan_to_num(deck); has = np.isfinite(deck)
    bare = np.asarray(np.load(CACHE / "dtm.npy", mmap_mode="r")).reshape(H // 2, 2, W // 2, 2).mean((1, 3)) if (CACHE / "dtm.npy").exists() else np.full_like(land, np.nan)
    short = has & (z - land < .5) & (z - drawn > .05) & ~((np.abs(drawn - bare) < .22) & (np.abs(drawn - land) < .16))      # where the ground is drawn as the scan saw it, the street has only begun to fall (beside it `drawn` is 13 cm of curb higher)
    past = reaches(lines, lambda p: short[np.clip((p[:, 1] - y0).astype(int), 0, short.shape[0] - 1), np.clip((p[:, 0] - x0).astype(int), 0, short.shape[1] - 1)])
    heads = shapely.union_all([tip(g, e, by, l, r) for (g, l, r), two in zip(lines, past) for e, by in enumerate(two) if by]).difference(houses)
    top = np.median(np.asarray(dsm).reshape(H // 2, 2, W // 2, 2).transpose(0, 2, 1, 3).reshape(H // 2, W // 2, 4), axis=2); d = top - z
    up = has & (burn([close], 1.0) > 0) & (z - land > .5); level = up & (np.abs(d) < SAME); hidden = up & (d >= SAME)
    lab, n = ndi.label(level | hidden, np.ones((3, 3))); size = np.maximum(np.bincount(lab.ravel(), minlength=n + 1), 1); good = np.bincount(lab.ravel(), level.ravel(), minlength=n + 1) / size > .4; good[0] = False      # below a tree nobody knows, but its surroundings tell
    out = terraces.runs(good[lab], x0, y0).buffer(.7).difference(houses); whole = shapely.union_all([road_deck, out]).buffer(1).buffer(-2).buffer(1)      # the grid's stairs are rounded off, or the walls along this edge zigzag
    soft = [shapely.make_valid(Polygon(eased(p.exterior), [eased(h) for h in p.interiors if h.length > 8])) for p in shapely.get_parts(whole) if p.geom_type == "Polygon" and p.area > 1 and p.intersects(out)]
    out = shapely.union_all([p for p in shapely.get_parts(shapely.union_all(soft).intersection(out.buffer(2)).difference(shapely.union_all([road_deck, houses]))) if p.geom_type == "Polygon" and p.area > .3]).simplify(.08) if soft else Polygon()
    out = shapely.union_all([p for p in shapely.get_parts(shapely.union_all([out, heads]).difference(road_deck)) if p.geom_type == "Polygon" and p.area > .3])
    out = shapely.union_all([p for p in shapely.get_parts(out.difference(known)) if p.geom_type == "Polygon" and p.area > .3])
    print("floor beside the decks, as the scan shows it:", round(out.area), "m2 in", len(shapely.get_parts(out)), "pieces", sorted([(round(p.area), round(p.centroid.x), round(p.centroid.y)) for p in shapely.get_parts(out)], reverse=True)[:30]); return out.buffer(.02), past


def clear_of(road_deck, lines, houses, deck, dsm):
    """A walkway along a house, mapped as a line with a guessed width, reaches a little way into it: its floor stuck out of a glass front as
    a spike. What lies inside a house that is higher than the deck goes, unless the way itself leads through that house."""
    tree = shapely.STRtree(houses); ways = shapely.STRtree(lines); cut = []; at = lambda a, p, r: a[np.clip(((p[:, 1] + OY - Y0) * r).astype(int), 0, a.shape[0] - 1), np.clip(((p[:, 0] + OX - X0) * r).astype(int), 0, a.shape[1] - 1)]
    for i in tree.query(road_deck, "intersects"):
        h = houses[i]; part = road_deck.intersection(h)
        if part.area < .05 or any(lines[k].intersection(h).length > 4 for k in ways.query(h, "intersects")): continue
        c = h.representative_point(); q = np.vstack([shapely.get_coordinates(h.buffer(-1.5)), [[c.x, c.y]]]); z = float(np.nanmax(np.append(at(deck, shapely.get_coordinates(part), 1), -99)))
        if np.median(at(dsm, q, 2)) > z + 2: cut.append(h)
    print("houses that a deck reached into:", len(cut), [(round(h.centroid.x), round(h.centroid.y)) for h in cut][:20]); return shapely.union_all([p for p in shapely.get_parts(road_deck.difference(shapely.union_all(cut).buffer(.05)).buffer(-.2).buffer(.2)) if p.geom_type == "Polygon"]) if cut else road_deck


def seam(road_deck, step, deck):
    """The slit between a deck and a terrace that go on at one height, piece by piece. Without it each got its own wall there."""
    gap = road_deck.buffer(.6).intersection(step.buffer(.6)).difference(shapely.union_all([road_deck, step])); out = []; deck = np.where(burn([road_deck, step], 1.0) > 0, deck, np.nan)      # what lies in the slit itself tells nothing
    for p in shapely.get_parts(gap):
        if p.geom_type != "Polygon" or p.is_empty: continue
        a, b, c, d = p.bounds
        for x in np.arange(a, c, 3):
            for y in np.arange(b, d, 3):
                q = shapely.clip_by_rect(p, x, y, x + 3, y + 3)
                if q.is_empty: continue
                m = q.bounds; z = deck[max(0, int(m[1] + OY - Y0) - 1):int(m[3] + OY - Y0) + 2, max(0, int(m[0] + OX - X0) - 1):int(m[2] + OX - X0) + 2]
                if np.isfinite(z).any() and np.nanmax(z) - np.nanmin(z) < SEAM: out.append(q)
    out = shapely.union_all(out).buffer(.03) if out else Polygon(); print("seams between decks and terraces:", round(out.area), "m2"); return out


def folds(line, near=4.5, apart=8.):
    """The share of a way that has two or more other runs of itself right beside it."""
    n = int(line.length); c = shapely.get_coordinates(shapely.line_interpolate_point(line, np.arange(n))); count = 0
    for i, close in enumerate(cKDTree(c).query_ball_point(c, near) if n > 2 * apart else []):
        k = np.array(sorted(j for j in close if abs(j - i) > apart)); count += len(k) > 0 and 1 + (np.diff(k) > apart).sum() > 1
    return count / max(n, 1)


def calm(c, wide=31, stray=1.):
    """Points a metre apart along a jump on the grid, as a driver would see that edge: straight where the bridge is straight, bent where it
    bends. Over a corner, where the wide mean would leave the jump by more than `stray` metres, a narrow one takes over."""
    n = min(wide, (len(c) - 1) // 2 * 2 + 1); near = ndi.gaussian_filter1d(c, 2, axis=0, mode="nearest")
    if n < 7: return near
    far = savgol_filter(savgol_filter(c, n, 2, axis=0), n, 2, axis=0); k = ndi.gaussian_filter1d(ndi.maximum_filter1d((np.hypot(*(far - c).T) > stray).astype(float), 9), 3)[:, None]; return far * (1 - k) + near * k


def gap(line, deck, land, raw, most=2.):
    """How wide the gap between two decks really is, in metres: the share of the scan's points beside the line that fell through between them. 0 where the two
    share a wall. None where nobody can tell, because the lower deck lies on the ground."""
    k = raw.shape[0] / (Y1 - Y0); n = max(2, int(line.length * 2)); c = shapely.get_coordinates(shapely.line_interpolate_point(line, np.linspace(0, line.length, n))); u = np.gradient(c, axis=0); u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]; side = np.column_stack([-u[:, 1], u[:, 0]])
    at = lambda a, p, r: a[np.clip(((p[:, 1] + OY - Y0) * r).astype(int), 0, a.shape[0] - 1), np.clip(((p[:, 0] + OX - X0) * r).astype(int), 0, a.shape[1] - 1)]
    low = np.fmin(at(deck, c + side * 2, 1), at(deck, c - side * 2, 1)); deep = low - at(land, c, 1) > 2
    if deep.sum() < 8: return None
    if np.nanmedian(np.abs(at(deck, c + side * 2, 1) - at(deck, c - side * 2, 1))) > 6: return 1.      # one bridge far above another: no wall reaches from one to the other
    through = np.stack([at(raw, c + side * d, k) < low - 1.2 for d in np.arange(-1.5, 1.6, .25)]); return min(most, float(through[:, deep].sum(0).mean() * .25))


def between(line, road_deck, far=.9):
    """The stretch of a slit that really has a deck on both its sides. Further on it would only cut a notch into the wall of the one deck that is left. None where one side is a mere sliver."""
    n = max(2, int(line.length * 2)); d = np.linspace(0, line.length, n); c = shapely.get_coordinates(shapely.line_interpolate_point(line, d)); u = np.gradient(c, axis=0); u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]; side = np.column_stack([-u[:, 1], u[:, 0]]) * far
    both = np.nonzero(shapely.contains_xy(road_deck, *(c + side).T) & shapely.contains_xy(road_deck, *(c - side).T))[0]; return shapely.ops.substring(line, max(d[both[0]] - .7, 0), min(d[both[-1]] + .7, line.length)) if len(both) > 1 else None


def apart(road_deck, lines, deck, stairs=(), least=.45, wide=lambda line: 1., own=.3, half=None):
    """Two bridges side by side at different heights, or a ramp that leaves a bridge, are two floors and not one with a cliff in it: a
    slit goes in along the jump, so that each side gets its own edge with a wall. The heights move with it, for the jump on the grid
    runs in stairs. The game's own grid is coarser
    still, so it gets the slits as lines and asks for heights on the right side of them (src/city/land.js). A jump across a way is a fault in the heights and stays as it is, for `check_bridges.py` to find.
    `lines`: the middle lines of the ways, `stairs`: those of stairs, which climb by themselves, `wide`: tells how wide the gap along a line
    really is, see `gap`, `half`: how far each way reaches from its middle line, so that no slit runs across a roadway. Below `own` the two decks share one wall. Returns the outline, the heights, the lines of the slits, and those of them with a shared wall."""
    x0, y0 = X0 - OX, Y0 - OY; inside = burn([road_deck], 1.0) > 0; edges = []; climb = burn([shapely.union_all(list(stairs)).buffer(1.4)], 1.0) > 0 if len(stairs) else np.zeros_like(inside)
    for axis in (0, 1):                                     # the sides of the grid's cells where the height jumps
        a, b = (deck[1:], deck[:-1]) if axis == 0 else (deck[:, 1:], deck[:, :-1]); on = (inside[1:] & inside[:-1]) if axis == 0 else (inside[:, 1:] & inside[:, :-1])
        with np.errstate(invalid="ignore"): j, i = np.nonzero(on & (np.abs(a - b) > np.where((climb[1:] & climb[:-1]) if axis == 0 else (climb[:, 1:] & climb[:, :-1]), 1.2, least)))
        edges += [LineString([(x0 + u, y0 + v + 1), (x0 + u + 1, y0 + v + 1)] if axis == 0 else [(x0 + u + 1, y0 + v), (x0 + u + 1, y0 + v + 1)]) for v, u in zip(j, i)]
    if not edges: return road_deck, deck, [], []
    cuts = []; way = lambda g, p: (lambda d: np.subtract(*(shapely.get_coordinates(g.interpolate(min(max(d + k, 0), g.length)))[0] for k in (1, -1))))(g.project(p))
    def slant(a, b, p): u, v = way(a, p), way(b, p); return abs(u[0] * v[1] - u[1] * v[0]) / max(np.hypot(*u) * np.hypot(*v), 1e-6)      # a way that only grazes the jump runs along it
    tree = shapely.STRtree(lines) if len(lines) else None
    for l in shapely.get_parts(shapely.line_merge(shapely.union_all(edges))):
        if l.length < 4: continue
        l = l.simplify(.8); n = max(3, round(l.length)); c = np.array([l.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)]); q = longer(calm(c), 2); cross = shapely.union_all([p for g in lines for p in shapely.get_parts(q.intersection(g)) if p.geom_type == "Point" and slant(q, g, p) > .5])
        if half is not None:                                # nor across its outer lanes, where it does not meet the middle line
            c = shapely.get_coordinates(shapely.line_interpolate_point(q, np.arange(0, q.length, 1.))); wrong = [k for k in range(len(c)) for n_ in tree.query(Point(c[k]), "dwithin", 12) if lines[n_].distance(Point(c[k])) < half[n_] and slant(q, lines[n_], Point(c[k])) > .75]; cross = shapely.union_all([cross, *(Point(c[k]) for k in wrong)])
        for p in shapely.get_parts(q if cross.is_empty else q.difference(cross.buffer(3))):
            if p.intersection(road_deck).length > (2.5 if cross.is_empty else 4.5): cuts.append(between(p, road_deck))
        cuts = [p for p in cuts if p is not None]
    if not cuts: return road_deck, deck, [], []
    slit = shapely.union_all(cuts); new = deck.copy(); shapely.prepare(slit); cell = burn([slit.buffer(2)], 1.0) > 0; j, i = np.nonzero(cell & np.isfinite(deck)); at = lambda v, u: shapely.points(x0 + u + .5, y0 + v + .5)
    solid = np.isfinite(deck) & (burn([slit.buffer(1.2)], 1.0) == 0) & inside; v, u = np.nonzero(solid & (burn([slit.buffer(6)], 1.0) > 0))
    if len(v):                                              # each cell beside the slit takes its height from further in on its own side
        d, k = cKDTree(np.column_stack([v, u])).query(np.column_stack([j, i]), k=24, distance_upper_bound=4.5); k_ = np.minimum(k, len(v) - 1); here = at(j, i)
        for m in range(24)[::-1]:
            ok = np.isfinite(d[:, m]); ok[ok] = ~shapely.intersects(shapely.linestrings(np.stack([shapely.get_coordinates(here[ok]), shapely.get_coordinates(at(v[k_[ok, m]], u[k_[ok, m]]))], axis=1)), slit); new[j[ok], i[ok]] = deck[v[k_[ok, m]], u[k_[ok, m]]]
    room = [wide(q) for q in cuts]; shared = [q for q, m in zip(cuts, room) if (m or 0) < own]
    out = shapely.union_all([p for p in shapely.get_parts(road_deck.difference(shapely.union_all([q.buffer(max(m or 0, own) / 2, cap_style="flat") for q, m in zip(cuts, room)]))) if p.geom_type == "Polygon" and p.area > 1])
    print("decks side by side at two heights, set apart over", round(slit.length), "m", sorted([(round(p.length), round(p.centroid.x), round(p.centroid.y), m if m is None else round(m, 1)) for p, m in zip(cuts, room)], key=lambda t: -t[0])[:20]); return out, new, cuts, shared


def ledges(bridges, step, high, least=.8, reach=2.2, each=2):
    """The slits along the edge of a bridge beside a terrace that lies higher or lower. The game's grid has one height every 2 m, so without
    such a line a corner at the edge of one took the height of the other: raised ground stood up beside Granville Bridge as a spike 31 m high,
    and its sidewalk had a hole down to the ground. `high`: the heights as the game gets them, every `each` metres. Each edge of a bridge has
    a slit as far as a place on it could meet a height that is not its own, also where the terrace itself has turned away already."""
    x0, y0 = X0 - OX, Y0 - OY; out = []; near = step.buffer(3 * reach); edge = bridges.buffer(.25, join_style="mitre").boundary.intersection(near)      # step 05 keeps terraces half a metre away from bridges
    if edge.is_empty: return out
    v, u = np.nonzero(np.isfinite(high)); c = np.column_stack([x0 + u * each + .5, y0 + v * each + .5]); shapely.prepare(near); k = shapely.contains_xy(near, *c.T); c, z = c[k], high[v[k], u[k]]
    shapely.prepare(bridges); inner = shapely.contains_xy(bridges, *c.T); beside = ~inner & shapely.dwithin(shapely.points(c), step, reach + .1)
    if not inner.any() or not beside.any(): return out
    own, other = cKDTree(c[inner]), cKDTree(c[beside]); lines = [l for l in shapely.get_parts(edge) if l.geom_type == "LineString"]
    for l in shapely.get_parts(shapely.line_merge(shapely.union_all(lines))) if lines else []:
        if l.length < 1: continue
        t = np.unique(np.concatenate([np.linspace(0, l.length, round(l.length) + 1), [l.project(shapely.Point(q)) for q in l.simplify(.05).coords]])); p = shapely.get_coordinates(shapely.line_interpolate_point(l, t)); n = len(p)      # every metre, and every corner
        d, k = own.query(p, distance_upper_bound=3); far = np.array([np.isfinite(e) and any(abs(z[beside][q] - z[inner][i]) > least for q in other.query_ball_point(w, reach)) for w, e, i in zip(p, d, k)])
        far = ndi.binary_dilation(far) if far.any() else far
        for k in np.split(np.arange(n), np.nonzero(np.diff(far.astype(int)))[0] + 1):
            if far[k[0]] and len(k) > 1: out.append(LineString(p[k]))
    print("slits between terraces and bridges:", round(sum(q.length for q in out)), "m in", len(out), "places"); return out


def whole(road_deck, ways, most=1.12):
    """A small bridge that carries two paths, one mapped a few metres longer than the other: its floor got a notch at that end, and the wall along it a gap. What is nearly
    convex becomes so. `ways`: the ways on decks with their class and line. Bridges that carry a road stay as they are."""
    foot = shapely.STRtree([r["g"] for r in ways if r["cls"] in ("footway", "path", "cycleway", "pedestrian")]); road = shapely.STRtree([r["g"] for r in ways if r["cls"] in RANK]); out = []; n = 0
    for p in shapely.get_parts(road_deck):
        if p.geom_type == "Polygon" and p.area < 400 and not p.interiors and len(foot.query(p, "intersects")) > 1 and not len(road.query(p, "intersects")) and 1.005 < p.convex_hull.area / p.area < most: p = p.convex_hull; n += 1
        out.append(p)
    print("small bridges whose floor had a notch:", n); return shapely.union_all(out)


def rounded(ring, step=1.):
    """A closed outline without the stairs of the grid: every metre a point, each the mean of its neighbours within about 3 m."""
    l = LineString(ring.coords); n = max(8, int(l.length / step)); p = np.array([l.interpolate(k / n, normalized=True).coords[0] for k in range(n)]); return ndi.gaussian_filter1d(p, 1.6, axis=0, mode="wrap")


def eased(ring):
    """The same for the edge of a wide deck, which is as straight as the roadway on it: only corners keep a narrow mean."""
    p = rounded(ring); n = len(p)
    if n < 40: return p
    l = LineString(ring.coords); p = np.array([l.interpolate(k / n, normalized=True).coords[0] for k in range(n)]); return calm(np.vstack([p[-32:], p, p[:32]]), 25, .8)[32:-32]


def measured(decks, sea):
    """The outline of every footbridge over the water, [(polygon, paths on it)]. `decks`: the bridges with their middle line `c` and height `z`."""
    raw = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); k = raw.shape[0] / (Y1 - Y0); shapely.prepare(sea)
    foot = [d for d in decks if d["cls"] not in RANK and d["cls"] != "steps" and sea.intersects(d["g"])]; wet = lambda g: g.intersection(shapely.clip_by_rect(sea, *g.buffer(5).bounds)).length; foot = [d for d in foot if wet(d["g"]) > max(5, .6 * d["g"].length)]
    big = shapely.union_all([d["g"].buffer(max(d.get("hw", [d["w"]])) + 6) for d in decks if d["cls"] in RANK and d["cls"] != "service"]); foot = [d for d in foot if d["g"].intersection(big).length < .3 * d["g"].length]      # a walk on a road bridge belongs to that bridge
    left, out = list(range(len(foot))), []
    while left:
        group = [left.pop(0)]                               # paths that lie side by side share a floor
        for i in group: near = [j for j in left if foot[j]["g"].distance(foot[i]["g"]) < 8 and abs(np.median(foot[j]["z"]) - np.median(foot[i]["z"])) < .5]; group += near; left = [j for j in left if j not in near]
        d = [foot[i] for i in group]; x0, y0, x1, y1 = shapely.union_all([r["g"] for r in d]).buffer(REACH + 2).bounds; i0, j0, i1, j1 = [int(v * k) for v in (x0 + OX - X0, y0 + OY - Y0, x1 + OX - X0, y1 + OY - Y0)]
        a = np.asarray(raw[j0:j1, i0:i1]); here = shapely.clip_by_rect(sea, x0, y0, x1, y1).buffer(0); shapely.prepare(here); X, Y = np.meshgrid((np.arange(i0, i0 + a.shape[1]) + .5) / k + X0 - OX, (np.arange(j0, j0 + a.shape[0]) + .5) / k + Y0 - OY)
        lines = [longer(np.asarray(r["c"])[:, :2], PAST) for r in d]; pts = shapely.points(X, Y); far = np.stack([shapely.distance(l, pts) for l in lines]); which = far.argmin(0)[None]; along = np.stack([shapely.line_locate_point(l, pts) for l in lines]); pick = lambda v: np.take_along_axis(v, which, 0)[0]
        z = pick(np.stack([np.interp(a_ - PAST, np.r_[0, np.cumsum(np.hypot(*np.diff(np.asarray(r["c"]), axis=0).T))], r["z"]) for a_, r in zip(along, d)])); length = np.array([l.length for l in lines])[which[0]]; s = pick(along); far = far.min(0)
        over = shapely.contains_xy(here, X, Y); up = a - z; mid = (s > PAST) & (s < length - PAST); floor = (over | ~mid) & (far < REACH) & (np.abs(up) < LEVEL); lab, _ = ndi.label(floor, np.ones((3, 3))); mine = np.unique(lab[floor & (far < .8)]); floor = np.isin(lab, mine[mine > 0])
        # its usual width, separately on each side of each path: what sticks out further is another floor that touches this one. And it ends where its path ends
        keep = np.zeros_like(floor)
        for q, l in enumerate(lines):
            e = shapely.get_coordinates(shapely.line_interpolate_point(l, np.minimum(along[q] + .5, l.length))).reshape(*X.shape, 2) - shapely.get_coordinates(shapely.line_interpolate_point(l, np.maximum(along[q] - .5, 0))).reshape(*X.shape, 2); m = shapely.get_coordinates(shapely.line_interpolate_point(l, along[q])).reshape(*X.shape, 2); left_ = e[..., 0] * (Y - m[..., 1]) - e[..., 1] * (X - m[..., 0]) > 0
            for side in (left_, ~left_):
                on = floor & (which[0] == q) & side & mid; wide = ndi.maximum(far, np.where(on, s.astype(int) + 1, 0), np.unique(s[on].astype(int) + 1)) if on.any() else [0]; keep |= floor & (which[0] == q) & side & (far < np.median(wide) + .8)
        floor = keep & (s > .05) & (s < length - .05)
        rail = (over | ~mid) & (up > .6) & (up < 1.7) & ndi.binary_dilation(floor); full = ndi.binary_fill_holes(ndi.binary_closing(np.pad(floor | rail, 4), np.ones((3, 3)), iterations=2)[4:-4, 4:-4]); full = ndi.binary_opening(full, np.ones((3, 3)), iterations=1)
        if full.sum() < 40 or full[over & mid & (far < .5)].mean() < .7: out.append((None, d)); continue     # younger than the scan, or hidden from it
        cells = shapely.union_all([box(X[j, i] - .5 / k, Y[j, i] - .5 / k, X[j, i] + .5 / k, Y[j, i] + .5 / k) for j, i in zip(*np.nonzero(full))]).buffer(.3).buffer(-.3)
        paths = shapely.union_all([l.buffer(.9, cap_style="flat") for l in lines]); shape = shapely.union_all([Polygon(rounded(p.exterior)) for p in polys(cells) if p.intersects(paths)])
        way = shapely.union_all([r["g"] for r in d]); shape = shape.intersection(here.buffer(REST)).buffer(.4).buffer(-.4); shape = shapely.union_all([p for p in polys(shape.intersection(shape.buffer(-1).buffer(1.3, join_style="mitre"))) if p.intersects(way)]); out.append((shape, d))      # over the water, and a step onto the land
    return out


def longer(c, by):
    """The same line, straight on over the land at both ends: so the bridge keeps its full width up to the quay, whatever the angle between them."""
    u, v = c[0] - c[1], c[-1] - c[-2]; return LineString([c[0] + u / np.hypot(*u) * by, *c, c[-1] + v / np.hypot(*v) * by])


def onward(r, line=None):
    """The way of a bridge up to where its deck really ends, see `reaches`."""
    c = shapely.get_coordinates(r["g"] if line is None else line); a, b = r.get("past", (0, 0)); u, v = c[0] - c[1], c[-1] - c[-2]
    return LineString([*([c[0] + u / np.hypot(*u) * a] if a > .05 else []), *c, *([c[-1] + v / np.hypot(*v) * b] if b > .05 else [])])


def outlines(decks, sea):
    """The floor of all of them together: measured where the scan shows it, otherwise as wide as the map says."""
    out = measured(decks, sea); wide = lambda d: d["g"].buffer(max(d["w"], 1.6) + .3, cap_style="flat"); print("footbridges over the water:", len(out), "measured", [(round(d[0]["g"].centroid.x), round(d[0]["g"].centroid.y), round(p.area)) for p, d in out if p is not None], "guessed", [(round(d[0]["g"].centroid.x), round(d[0]["g"].centroid.y)) for p, d in out if p is None])
    return shapely.union_all([g for p, d in out for g in [*([p] if p is not None else []), *map(wide, d)]]).buffer(.4).buffer(-.4)


def landings(edges, onto):
    """Mark just the edges where paving reaches a deck. A footbridge (4)
    has its own railing, but needs the same height joint as any other deck."""
    out = []
    for line, kind in edges:
        if kind not in (0, 4, 11) or not onto.intersects(line):
            if line.length > .05: out.append((line, kind))
            continue
        for g, flag in ((line.intersection(onto), 64), (line.difference(onto), 0)):
            pieces = shapely.line_merge(g) if g.geom_type == "MultiLineString" else g
            out.extend((q, kind | flag) for q in shapely.get_parts(pieces) if q.geom_type == "LineString" and q.length > .05)
    return out


def edge_of(deck, spans):
    """The edges of all decks, [(line, on a footbridge over the water)]."""
    near = spans.buffer(.25); out = []
    for p in shapely.get_parts(deck):
        if p.geom_type != "Polygon" or p.is_empty: continue
        for r in (p.exterior, *p.interiors):
            l = LineString(r.coords)
            if not l.intersects(near): out.append((l, False)); continue
            for g, foot in ((l.intersection(near), True), (l.difference(near), False)): out += [(q, foot) for q in shapely.get_parts(shapely.line_merge(g) if g.geom_type == "MultiLineString" else g) if q.geom_type == "LineString" and q.length > .02]
    return out


def railings(props, G, deck_height, bed):
    """Open railings along both sides of these bridges, wherever it goes down beside them, in place of what the quay had in their way.
    `bed`: the height of the ground at a place, and of the seabed where there is water."""
    over = G["road_deck"]; shapely.prepare(over); floors = shapely.union_all([d["g"].buffer(1.3, cap_style="flat") for d in G["decks"] if d["cls"] not in RANK and d["cls"] != "steps"]); mouth = shapely.union_all([G["spans"].buffer(.45), floors]); shapely.prepare(mouth); f = ROOT / "cities" / CITY / "seawall.json"; known = json.loads(f.read_text()).get("footbridges", []) if f.exists() else []
    kept = [p for p in props if int(p[0]) & 63 not in EDGES or not mouth.contains(Point(p[1], p[2]))]; out = []
    own = built()          # what a landmark model builds itself, such as Canoe Bridge
    for l, foot in edge_of(over, G["spans"]):
        if not foot or l.length < .8: continue
        m = np.append(np.arange(0, l.length, .25), l.length); q = shapely.get_coordinates(shapely.line_interpolate_point(l, m)); u = shapely.get_coordinates(shapely.line_interpolate_point(l, np.minimum(m + .3, l.length))) - shapely.get_coordinates(shapely.line_interpolate_point(l, np.maximum(m - .3, 0))); u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]
        n = np.column_stack([u[:, 1], -u[:, 0]]); inside = shapely.contains_xy(over, *(q + n * .5).T); n[inside] *= -1; free = ~shapely.contains_xy(over, *(q + n * .5).T)
        drop = np.array([deck_height(x, y) - bed(x + a, y + b) > .7 for (x, y), (a, b) in zip(q, n * .8)]); lab, k = ndi.label(ndi.binary_closing(np.pad(free & drop, 6), iterations=4)[6:-6])
        for i in range(1, k + 1):
            a, b = m[lab == i][[0, -1]]; c = max(1, round((b - a) / PIECE))
            if b - a < .9: continue
            for t in a + (np.arange(c) + .5) * (b - a) / c:
                e = (b - a) / c / 2; p0, p1 = (np.array(l.interpolate(v).coords[0]) for v in (max(t - e, 0), min(t + e, l.length))); d = p1 - p0; j = min(int(t / .25), len(n) - 1); w = np.array([d[1], -d[0]]) / (np.hypot(*d) or 1); w = w if w @ n[j] > 0 else -w; x, y = (p0 + p1) / 2 - w * INSET
                if own.distance(Point(x, y)) < .5: continue          # a hand-made bridge has a railing of its own
                kind = next((b_["rail"] for b_ in known if math.hypot(b_["at"][0] - x, b_["at"][1] - y) < b_["reach"]), RAIL); out.append([kind | 64, x, y, math.atan2(w[1], w[0])])
    kept = beside(kept, out, G["spans"])
    print("railings on footbridges over the water:", len(out), "pieces, and out of their way", len(props) - len(kept), [(round(p[1]), round(p[2])) for p in props if int(p[0]) & 63 in EDGES and mouth.contains(Point(p[1], p[2]))][:60]); return kept + out


def polys(g): return [p for p in shapely.get_parts(g) if p.geom_type == "Polygon" and p.area > 1]


def beside(props, rails, spans, close=.9, inside=.32):
    """The city's list places some lamps in the middle of these bridges. They stand along the railing, where nobody runs into them."""
    if not rails: return props
    at = shapely.multipoints([r[1:3] for r in rails]); shapely.prepare(spans); moved = 0; out = []
    for p in props:
        q = Point(p[1], p[2])
        if int(p[0]) & 63 in LAMPS and spans.contains(q) and close < q.distance(at) < 9:
            r = min(rails, key=lambda r: math.hypot(r[1] - q.x, r[2] - q.y)); p = [p[0], r[1] - math.cos(r[3]) * inside, r[2] - math.sin(r[3]) * inside, r[3] + math.pi]; moved += 1
        out.append(p)
    print("lamps moved from the middle of a bridge to its railing:", moved); return out


def fords(lakes, ways, floor, longest=15):
    """A path crosses a brook or a pond, the scan shows no floor of its own there, only level ground: then it lies on a short culvert or a
    bridge as low as its banks, and the water ends on either side of it. Takes these strips out of the `lakes` in place."""
    tree = shapely.STRtree([w["g"] for w in ways]); found = []
    for r in lakes:
        g = shapely.make_valid(r["geometry"]); cut = []
        for i in tree.query(g, "intersects"):
            for p in shapely.get_parts(ways[i]["g"].intersection(g)):
                if p.geom_type == "LineString" and .5 < p.length < longest and p.intersection(floor).length < .5 * p.length: cut.append(p.buffer(max(ways[i]["w"], 1.5) + .7)); found.append((round(p.centroid.x), round(p.centroid.y), round(p.length)))
        if cut: r["geometry"] = shapely.union_all(polys(g.difference(shapely.union_all(cut).buffer(1.2).buffer(-1.2))))
    print("paths on a level crossing over still water:", found, flush=True)
