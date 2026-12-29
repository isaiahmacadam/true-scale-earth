# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""How wide a path really is.

The map draws a path as a line, and every path used to get the same width: 2.4 m to walk on, 3 m to ride on. The laser of the scan sees
the real one: grass throws back about half as much again as asphalt (lawns.py), so across a path through a lawn both of its edges stand
out to about 25 cm. This looks across every path and bike path once a metre, and paves what is paved.

Where a walk and a bike path lie side by side without grass between them, that is one strip of asphalt in truth, often with a low curb along it.
The scan shows such a curb as a ridge of 6 to 30 cm: there the two meet, elsewhere in the middle. Step 20_bikeways.py builds the curb.

Where the scan can't tell, because a crown hides the path, or something else than grass lies beside it, the width from before stays, and
one width becomes the other over some metres. usage: step 05 calls measure(), nothing else does."""
import json, warnings
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import STRtree
from common import *

EACH = 1.                # m between two looks along a path
ACROSS, REACH = .25, 7.  # m between two looks across it, and how far they go to each side
SPAN = 9                 # looks along the path that are taken together: a person, a post or a leaf is not an edge
GREEN = 1.25             # a lawn gives at least this many times what the path gives, or there is no edge to see
BRIGHT = 100             # and at least this much of 255: in parts of the map, such as the North Shore, the scan gives a third of what it gives elsewhere, and all of it is noise
PAVED = 60               # and the path itself at least this much: under trees and on roofs it is less
VERGE = 5                # m: so far from a park its lawn may still go on
LAWN = 5                 # looks across, one after the other, that have to be lawn: less is a line of paint or a bright stone
ONE, BOTH = 3.5, 7.      # m: an edge further from the line than this counts only where the other one is seen too, and wider than this from edge to edge is no path but a yard
NARROW, WIDE = .9, 6.    # m from the line to an edge: bikes and feet need that much, and further out it is some other place
SURE = 6                 # looks along that have to see an edge, one after the other
FAR, EASE = 10, 10       # m that a gap below a crown is bridged, and m over which the width from before comes back
OFF = 1.2                # m that the map's line of a path may lie off its middle: a lawn that begins this near to the line of another way lies beyond that way
ALONG = .7               # sine of the angle up to which another way runs along with this one
RIDGE = .06, .3          # m: how high a curb between two ways stands out of both
CURB = 12.               # m: shorter than this it is something else


def frame(c): t = np.gradient(c, axis=0); t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]; return t, np.column_stack([-t[:, 1], t[:, 0]])


def across(raster, c, side):
    """The cells of a raster along the looks across a path, one row for each point of it."""
    o = np.arange(-REACH, REACH + .01, ACROSS); x, y = c[:, :1] + side[:, :1] * o, c[:, 1:] + side[:, 1:] * o; j, i = ((y + OY - Y0) / RES).astype(int), ((x + OX - X0) / RES).astype(int)
    return np.where((j >= 0) & (j < raster.shape[0]) & (i >= 0) & (i < raster.shape[1]), raster[np.clip(j, 0, raster.shape[0] - 1), np.clip(i, 0, raster.shape[1] - 1)], 0).astype(np.float32)


def steady(s, span=SPAN):
    """Each look across together with its neighbours along the path. NaN where fewer than half of them know anything."""
    p = span // 2; q = np.pad(s, ((p, p), (0, 0)), constant_values=np.nan); q = np.stack([q[k:k + len(s)] for k in range(span)])
    with warnings.catch_warnings(): warnings.simplefilter("ignore", RuntimeWarning); m = np.nanmedian(q, 0)
    return np.where(np.isfinite(q).sum(0) > p, m, np.nan)


def edge(ray, own, other, contrast=GREEN):
    """How far the paving reaches along each row of `ray`, which begins at the path's line. own: the echo of the path itself. other: how far
    away another way lies that runs along with this one, inf for none: paved all the way there, the two share what lies between. NaN: nobody knows."""
    n, m = ray.shape; k = np.arange(n); known = np.isfinite(ray); lawn = np.where(known, ray, 0) > np.maximum(contrast * own, BRIGHT)[:, None]
    run = np.lib.stride_tricks.sliding_window_view(np.pad(lawn, ((0, 0), (0, LAWN - 1))), LAWN, 1).all(2); b = run.argmax(1); seen = run.any(1) & (np.cumprod(known, 1).sum(1) > b)
    first = np.minimum(b + 2, m - 1); half = (own + ray[k, first]) / 2; over = np.where(known, ray, 0) > half[:, None]; e = np.maximum(over.argmax(1), 1); lo, hi = ray[k, e - 1], ray[k, e]
    out = np.where(seen & over.any(1), (e - 1 + np.clip((half - lo) / np.maximum(hi - lo, 1e-3), 0, 1)) * ACROSS, np.nan)
    to = np.minimum(np.where(np.isfinite(other), other - OFF, 0) / ACROSS, m - 1).astype(int); shared = np.isfinite(other) & (np.cumprod(known & ~lawn, 1).sum(1) > to) & ~(out < other - OFF)
    return np.where(shared, other / 2, np.where(np.isfinite(other) & (out > other), np.nan, out)), shared


def sure(v):
    """An edge seen here and there is none."""
    ok = (v > .3) & (v < WIDE); ok &= np.abs(v - np.where(np.isfinite(v), ndi.median_filter(np.where(ok, v, np.nanmedian(v[ok]) if ok.any() else 0), 9, mode="nearest"), 0)) < .6
    return np.where(ndi.binary_opening(np.pad(ok, 1), np.ones(SURE))[1:-1], v, np.nan)


def eased(v, usual):
    """A width for every point: the measured one, the one from before where there is none, and a soft change between them."""
    known = np.isfinite(v)
    if not known.any(): return np.full(len(v), usual)
    k = np.arange(len(v)); full = np.interp(k, k[known], v[known]); away = ndi.distance_transform_edt(~known) * EACH; t = np.clip((away - FAR) / EASE, 0, 1)
    return np.maximum(ndi.gaussian_filter1d(ndi.median_filter(full * (1 - t) + usual * t, 7, mode="nearest"), 2 / EACH, mode="nearest"), NARROW)


def ribbon(c, side, left, right):
    """The area between two edges in short pieces, so that a sharp bend can't fold it over itself. Its ends are round: ribbons.straight_ends() cuts the ones that lead nowhere."""
    a, b = c + side * left[:, None], c - side * right[:, None]; q = shapely.make_valid(shapely.polygons(np.stack([a[:-1], a[1:], b[1:], b[:-1]], 1))); tips = [shapely.Point((a[k] + b[k]) / 2).buffer((left[k] + right[k]) / 2, quad_segs=6) for k in (0, -1)]
    return shapely.union_all([*q, *tips], grid_size=.001).buffer(.1, quad_segs=2).buffer(-.1, quad_segs=2)


def ridge(raw, c, side, a, b):
    """Where a low curb runs between two ways, for each point: metres to the left of the line, NaN for none. a, b: from where to where to look."""
    o = np.arange(-REACH, REACH + .01, ACROSS); z = across(raw, c, side); z[z == 0] = np.nan; s = int(.75 / ACROSS)
    with warnings.catch_warnings(): warnings.simplefilter("ignore", RuntimeWarning); z = steady(z - np.nanmedian(z, 1)[:, None])
    up = np.full(z.shape, np.nan); up[:, s:-s] = z[:, s:-s] - np.maximum(z[:, :-2 * s], z[:, 2 * s:]); up[(o < a[:, None]) | (o > b[:, None])] = np.nan; up = np.where(np.isfinite(up), up, -9)
    top = up.max(1); near = up > top[:, None] - .02; at = (near * o).sum(1) / near.sum(1)                 # a cell is 50 cm wide: the middle of those that are as high
    return np.where((top > RIDGE[0]) & (top < RIDGE[1]), at, np.nan)


def runs(ok, least):
    e = np.flatnonzero(np.diff(np.pad(ok.astype(int), 1))); return [(p, q) for p, q in zip(e[::2], e[1::2]) if q - p >= least]


def greenway(name, surface):
    return surface in ("gravel", "fine_gravel", "compacted") and "greenway" in (name or "").lower().split()


def measure(bikes, paths, roads, green, shine=None, raw=None):
    """Gives each row of `bikes` and `paths` whose edges the scan shows its `area`. roads: the roadways, across which no path is measured. green: the parks, lawns and woods. Elsewhere the bright strip beside a path is as often concrete. -> lines of the curbs between a walk and a bike path"""
    if shine is None:
        f = CACHE / "shine.npz"
        if not f.exists(): print("no shine.npz: every path keeps the same width, see pipeline/lawns.py"); return []
        shine = np.load(f)["shine"]
    rows = [r for r in [*bikes, *paths] if r["cls"] != "pedestrian" and r["g"].geom_type == "LineString" and r["g"].length > 8]; tree = STRtree([r["g"] for r in rows]); shapely.prepare(roads); green = green.buffer(VERGE, quad_segs=2); shapely.prepare(green); rides = [j for j, r in enumerate(rows) if r["cls"] == "cycleway"]; curbs, wide, metres, seen_ = [], [], 0, 0
    for me, r in enumerate(rows):
        g = r["g"]; n = max(int(g.length / EACH), 2); c = shapely.get_coordinates(shapely.line_interpolate_point(g, np.linspace(0, g.length, n + 1))); along, side = frame(c); s = across(shine, c, side); s[s == 0] = np.nan; metres += g.length
        # Gravel gives nearly as much back as the lawn. Require a longer run of that weaker contrast
        # and both edges together before using it in place of a missing width.
        gravel = greenway(r.get("name"), r.get("surf"))
        s = steady(s, 31 if gravel else SPAN); mid = s.shape[1] // 2
        with warnings.catch_warnings(): warnings.simplefilter("ignore", RuntimeWarning); own = np.nanmedian(s[:, mid - 2:mid + 3], 1)
        own = np.where(own >= PAVED, own, 1e9); other, lies = np.full((n + 1, 2), np.inf), np.full((n + 1, 2), -1); cut = np.zeros((n + 1, 2), bool); park = shapely.intersects_xy(green, c)
        for j in tree.query(g, "dwithin", REACH):
            if j == me: continue
            q = rows[j]["g"]; at = shapely.line_locate_point(q, shapely.points(c)); p = shapely.get_coordinates(shapely.line_interpolate_point(q, at)); d = p - c; far = np.hypot(*d.T); near = (far < REACH) & (far > .5); u = shapely.get_coordinates(shapely.line_interpolate_point(q, np.minimum(at + .5, q.length))) - shapely.get_coordinates(shapely.line_interpolate_point(q, np.maximum(at - .5, 0)))
            u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]; bend = np.abs(u[:, 0] * along[:, 1] - u[:, 1] * along[:, 0]); lean = (d * side).sum(1); beside = near & (np.abs(lean) > .8 * far) & (bend < ALONG)
            for k, sign in ((0, 1), (1, -1)):
                nearer = beside & (lean * sign > 0) & (far < other[:, k]); other[nearer, k] = far[nearer]; lies[nearer, k] = j; cut[:, k] |= (far < 3) & ~beside & (bend >= ALONG)      # a junction: what looks like an edge there belongs to somebody else
        e = np.full((n + 1, 2), np.nan); shared = np.zeros((n + 1, 2), bool)
        for k, step in ((0, 1), (1, -1)):
            v, m = edge(s[:, mid::step], own, other[:, k], 1.07 if gravel else GREEN); v[cut[:, k] | ~park] = np.nan; end = c + side * (np.nan_to_num(v) * (1 if k == 0 else -1))[:, None]; v[shapely.intersects(roads, shapely.linestrings(np.stack([c, end + (end == c) * 1e-3], 1)))] = np.nan; e[:, k] = sure(v); shared[:, k] = m & np.isfinite(e[:, k])
        lone = ~shared & (e > ONE) & ~np.isfinite(e[:, ::-1]); yard = ~shared.any(1) & (e.sum(1) > BOTH); e[lone | yard[:, None]] = np.nan
        if gravel: e[~shared.any(1) & ~np.isfinite(e).all(1)] = np.nan
        ridden = r["cls"] == "cycleway"; walks = [j for j, q in enumerate(rows) if q["cls"] != "cycleway"] if ridden and raw is not None else []
        for k, sign in ((0, 1), (1, -1)):
            if not ridden: on = shared[:, k] & np.isin(lies[:, k], rides); e[on, k] = np.maximum(other[on, k] - .3, NARROW); continue      # the walk goes on below the bike path, which lies on top: so no slit stays between them
            on = shared[:, k] & np.isin(lies[:, k], walks)
            if on.sum() < CURB: continue
            d = np.where(on, other[:, k], 0); a, b = (.6, d - .4) if sign > 0 else (.4 - d, -.6); at = ridge(raw, c, side, np.broadcast_to(a, d.shape), np.broadcast_to(b, d.shape)); found = np.isfinite(at) & on
            if found.sum() < CURB / 2: continue
            found &= np.abs(at - ndi.median_filter(np.where(found, at, np.median(at[found])), 15, mode="nearest")) < .4; whole = ndi.binary_closing(np.pad(found, 8), np.ones(7))[8:-8] & on
            for p, q in runs(whole, CURB / EACH):
                f = found[p:q]
                if f.mean() < .6: continue
                v = ndi.gaussian_filter1d(ndi.median_filter(np.interp(np.arange(q - p), np.flatnonzero(f), at[p:q][f]), 9, mode="nearest"), 3, mode="nearest"); e[p:q, k] = v * sign; curbs.append(shapely.LineString(c[p:q] + side[p:q] * v[:, None]).simplify(.05))
        ok = np.isfinite(e); seen_ += float(ok.mean()) * g.length
        if not ok.any(): continue
        usual = np.median(e[ok.all(1)]) if gravel and ok.all(1).mean() > .3 else r["w"]
        left, right = eased(e[:, 0], usual), eased(e[:, 1], usual); r["area"] = ribbon(c, side, left, right); r["half"] = float(max(left.max(), right.max())); wide.append((left + right)[ok.all(1)]); r["wide"] = [round(float(np.median(v[o])), 2) if o.any() else None for v, o in zip(e.T, ok.T)]
    # A junction may hide the edges on the next piece of the same greenway. Carry the last
    # width through the join, then return to the ordinary estimate in the absence of a signal.
    gravel = [r for r in rows if greenway(r.get("name"), r.get("surf"))]
    seen = [r for r in gravel if "area" in r]
    for r in gravel:
        if "area" in r: continue
        g = r["g"]; t = np.linspace(0, g.length, int(g.length) + 1); c = shapely.get_coordinates(shapely.line_interpolate_point(g, t)); side = frame(c)[1]
        w = np.full(len(t), float(r["w"]))
        for k in (0, -1):
            for q in seen:
                if q["name"] != r["name"] or min(np.linalg.norm(c[k] - p) for p in (q["g"].coords[0], q["g"].coords[-1])) > .25: continue
                if None in q["wide"]: continue
                h = min(sum(q["wide"]) / 2, BOTH / 2)
                w = np.maximum(w, r["w"] + (h - r["w"]) * np.clip(1 - abs(t - t[k]) / EASE, 0, 1))
        if w.max() > r["w"]: r["area"] = ribbon(c, side, w, w); r["half"] = float(w.max())
    wide = np.concatenate([[0.] if not sum(map(len, wide)) else [], *wide]); print(f"paths: {metres / 1000:.0f} km, edges seen on {seen_ / max(metres, 1):.0%}. Where both are seen the width is", np.percentile(wide, (5, 25, 50, 75, 95)).round(1), f"m. Curbs between a walk and a bike path: {len(curbs)}, {sum(l.length for l in curbs):.0f} m", flush=True); return curbs
