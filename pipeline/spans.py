# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Small bridges over the water as the laser scan shows them. The map only knows the middle line of the paths on such a bridge, and a
width guessed for each of them turns one broad curved bridge with two paths into two narrow ones with a gap between them. From above
the scan sees the floor, the water beside it, and the top of the railing in some of its points: in a few only, so one looks through it."""
import math
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import LineString, Point, Polygon, box
from common import *
from raster import burn

LEVEL, REACH, REST, PAST = .5, 14, .6, 6.         # m: how far the floor may differ from the path's height, how far it may reach from the middle line, how far a bridge rests on the land, how far past its ends to look
RAIL, PIECE, INSET = 18, 1.9, .14       # the grey railing in src/world/props.js, the length of a piece, and how far inside the edge it stands. Its colour is a guess
LAMPS = (8, 11, 22, 23, 24, 25, 26, 38)      # the lamps in src/world/props.js
EDGES = (16, 17, 18, 19, 20, 21, 30)     # railings, granite blocks and timber kerbs, as in pipeline/brims.py
RANK = ("motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "service", "standard_gauge", "subway", "light_rail")


def floor(road_deck, lines, deck, dsm, land, drawn, houses, known, wide=6., rim=5.):
    """What lies between two decks, or between a deck and the land it comes down to, and belongs to the same structure: the scan shows a
    floor at their height, high above the bare ground. The map knows only the middle lines of the ways across it, and a wall would stand
    in the middle of the floor along each of them. And at the wall where a bridge begins the game's ground, `drawn` with heights 4 m
    apart, bends down some metres too early: there the deck reaches on to where the ground is level with it.
    `lines`: the middle lines of the decks with their half widths, `deck`: heights around the decks, `dsm`: the scanned surface on the grid of 0.5 m, `land`: the ground on that of 1 m,
    `known`: where the width is known already, beside a footbridge over the water: a wider floor there left its railing inside and drew a wall at the edge."""
    import terraces
    x0, y0 = X0 - OX, Y0 - OY; free = shapely.union_all([road_deck, houses.buffer(.5)]); close = road_deck.buffer(wide).buffer(.1 - wide).difference(free); tips = []; tree = shapely.STRtree([g for g, _ in lines])
    for n_, (g, w) in enumerate(lines):
        for a, b in ((0, min(1, g.length)), (g.length, max(g.length - 1, 0))):
            p, q = g.interpolate(a), g.interpolate(b); k = rim / max(p.distance(q), 1e-6)
            on = 3 / max(p.distance(q), 1e-6); past = Point(p.x + (p.x - q.x) * on, p.y + (p.y - q.y) * on)
            if any(m != n_ for m in tree.query(past, "dwithin", 2)): continue      # the next piece goes on here
            tips.append(LineString([q, (p.x + (p.x - q.x) * k, p.y + (p.y - q.y) * k)]).buffer(w + .6, cap_style="flat"))
    near = shapely.union_all(tips).difference(free)
    top = np.median(np.asarray(dsm).reshape(H // 2, 2, W // 2, 2).transpose(0, 2, 1, 3).reshape(H // 2, W // 2, 4), axis=2); z = np.nan_to_num(deck); d = top - z; has = np.isfinite(deck)
    up = has & ((burn([close], 1.0) > 0) & (z - land > .5) | (burn([near], 1.0) > 0) & (z - land < .5) & (z - drawn > .2)); level = up & (np.abs(d) < .6); hidden = up & (d >= .6)
    lab, n = ndi.label(level | hidden, np.ones((3, 3))); size = np.maximum(np.bincount(lab.ravel(), minlength=n + 1), 1); good = np.bincount(lab.ravel(), level.ravel(), minlength=n + 1) / size > .4; good[0] = False      # below a tree nobody knows, but its surroundings tell
    out = terraces.runs(good[lab], x0, y0).buffer(.7).difference(houses); whole = shapely.union_all([road_deck, out]).buffer(1).buffer(-2).buffer(1)      # the grid's stairs are rounded off, or the walls along this edge zigzag
    soft = [shapely.make_valid(Polygon(rounded(p.exterior), [rounded(h) for h in p.interiors if h.length > 8])) for p in shapely.get_parts(whole) if p.geom_type == "Polygon" and p.area > 1 and p.intersects(out)]
    out = shapely.union_all([p for p in shapely.get_parts(shapely.union_all(soft).intersection(out.buffer(2)).difference(shapely.union_all([road_deck, houses]))) if p.geom_type == "Polygon" and p.area > .3]).simplify(.08) if soft else Polygon()
    lip = terraces.runs(good[lab] & (burn([near], 1.0) > 0) & (z - land < .5), x0, y0).buffer(1.6, join_style="mitre").intersection(near).difference(houses); out = shapely.union_all([p for p in shapely.get_parts(shapely.union_all([out, lip]).difference(road_deck)) if p.geom_type == "Polygon" and p.area > .3])      # a narrow strip before the wall counts too: it ends on level ground, without a wall that could zigzag
    out = shapely.union_all([p for p in shapely.get_parts(out.difference(known)) if p.geom_type == "Polygon" and p.area > .3])
    print("floor beside the decks, as the scan shows it:", round(out.area), "m2 in", len(shapely.get_parts(out)), "pieces", sorted([(round(p.area), round(p.centroid.x), round(p.centroid.y)) for p in shapely.get_parts(out)], reverse=True)[:30]); return out.buffer(.02)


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
    gap = road_deck.buffer(.6).intersection(step.buffer(.6)).difference(shapely.union_all([road_deck, step])); out = []; h, w = deck.shape
    for p in shapely.get_parts(gap):
        if p.geom_type != "Polygon" or p.is_empty: continue
        a, b, c, d = p.bounds
        for x in np.arange(a, c, 3):
            for y in np.arange(b, d, 3):
                q = shapely.clip_by_rect(p, x, y, x + 3, y + 3)
                if q.is_empty: continue
                m = q.bounds; z = deck[max(0, int(m[1] + OY - Y0) - 1):int(m[3] + OY - Y0) + 2, max(0, int(m[0] + OX - X0) - 1):int(m[2] + OX - X0) + 2]
                if np.isfinite(z).any() and np.nanmax(z) - np.nanmin(z) < .6: out.append(q)
    out = shapely.union_all(out).buffer(.03) if out else Polygon(); print("seams between decks and terraces:", round(out.area), "m2"); return out


def rounded(ring, step=1.):
    """A closed outline without the stairs of the grid: every metre a point, each the mean of its neighbours within about 3 m."""
    l = LineString(ring.coords); n = max(8, int(l.length / step)); p = np.array([l.interpolate(k / n, normalized=True).coords[0] for k in range(n)]); return ndi.gaussian_filter1d(p, 1.6, axis=0, mode="wrap")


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


def outlines(decks, sea):
    """The floor of all of them together: measured where the scan shows it, otherwise as wide as the map says."""
    out = measured(decks, sea); wide = lambda d: d["g"].buffer(max(d["w"], 1.6) + .3, cap_style="flat"); print("footbridges over the water:", len(out), "measured", [(round(d[0]["g"].centroid.x), round(d[0]["g"].centroid.y), round(p.area)) for p, d in out if p is not None], "guessed", [(round(d[0]["g"].centroid.x), round(d[0]["g"].centroid.y)) for p, d in out if p is None])
    return shapely.union_all([g for p, d in out for g in [*([p] if p is not None else []), *map(wide, d)]]).buffer(.4).buffer(-.4)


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
