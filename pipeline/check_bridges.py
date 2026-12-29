# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where bridges, ramps and raised walkways meet the ground: finds what looks torn or broken there, in any city.

usage: CITY=<city> python pipeline/check_bridges.py        after step 05, exits with 1 if something is over its limit

hill     the ground beside or below a bridge lies metres above the bare ground of the scan: a street was laid out past the wall that ends it
through  the ground comes up through the roadway of a bridge
torn     the height of a deck jumps from one metre to the next
slit     two edges of a deck close beside each other: each gets its own wall, in the middle of the way
house    a deck reaches into a house that is higher than it, and no way leads through that house
hole     neither ground nor deck nor house: the sea shows, far from any shore
across   the land dips just before a deck that a street drives on to: a parapet closes the street there
step     a street crosses the end of a deck and jumps by 10 cm or more there: a kerb across the road (first number: cm)
drop     the floor jumps by 80 cm or more along a walk or street on a bridge, also beside a slit (first number: cm)
sunk     beside a wall or a steep drop the roadway is drawn 30 cm or more off its measured height: a dent, or a mound across it
lean     one side of a street lies half a metre or more above or below its middle: the roadway is bent, below a bridge for example, where the scan sees no ground
shut     a walk or bike path that leads through below a street's bridge is filled with earth, has no floor there, or leaves less than 1.9 m of room (metres of the way). The lowest one that the scan shows, by Second Beach, has 2.0 to 2.2 m
own      a walkway in the air lies 60 cm or more off the even floor that the scan shows there for 6 m and more: pulled down to the street beside it (first number: height of that floor)
joint    two walkways in the air join, and the floor of one lies half a metre or more above the other's, a metre before and after the joint (first number: cm)
post     a lamp, sign or tree on a bridge stands in a wall, on a lane or on the track for bikes (needs step 06)"""
import pickle, sys
import numpy as np, shapely
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import STRtree
from common import *
from raster import burn
import common, decking, lanes, spans, terraces

LIMITS = dict(hill=40, through=6, torn=6, slit=1.5, house=1.5, hole=12, across=2, step=10, drop=80, sunk=3, lean=6, shut=2, own=60, joint=50, post=0)      # square metres (across: metres, step: cm) in one place: less is too small to notice


def out_(a, b, far):
    """Points past the end `b` of a way that comes from `a`, from the outermost to `b`: as far as its floor goes on."""
    u = (b - a) / max(np.hypot(*(b - a)), 1e-6); return b + u * np.arange(far, 0, -.5)[:, None]


def main():
    G = pickle.load(open(CACHE / "ground.pkl", "rb")); deck, land = np.load(CACHE / "deck1.npy"), np.load(CACHE / "ground.npy"); step = G["step"]; roads = G["road_deck"].difference(step.buffer(.5)); x0, y0 = X0 - OX, Y0 - OY; found = {}
    inner = (burn([roads.buffer(-1)], 1.0) > 0) & np.isfinite(deck); drawn = common.drawn(name="ground4_low.npy"); bare = np.load(CACHE / "dtm.npy", mmap_mode="r").reshape(H // 2, 2, W // 2, 2).min(axis=(1, 3))
    ways = [r["g"] for r in G["decks"]]; tops = [p for r in layer("building") for p in shapely.get_parts(r["geometry"]) if p.geom_type == "Polygon"]; houses = burn(shapely.buffer(tops, 2), 1.0) > 0 if tops else np.zeros(deck.shape, bool)
    def places(name, m, least=1):
        lab, n = ndi.label(ndi.binary_dilation(m)); size = np.bincount(lab.ravel(), m.ravel(), minlength=n + 1); at = ndi.center_of_mass(m, lab, np.arange(1, n + 1)) if n else []
        found[name] = sorted([(round(float(size[k + 1])), round(x0 + i), round(y0 + j)) for k, (j, i) in enumerate(at) if size[k + 1] > LIMITS[name]], reverse=True)
    around = burn([shapely.union_all([r["g"].buffer(max(r.get("hw", [r["w"]])) + 4, cap_style="flat") for r in G["decks"]])], 1.0) > 0 if ways else np.zeros(deck.shape, bool)
    places("hill", around & ~houses & (land - bare > 2.5) & (np.abs(land - np.nan_to_num(deck, nan=-99)) < 1.5))
    places("through", inner & (drawn > deck + .25))
    jump = np.zeros(deck.shape, bool)
    with np.errstate(invalid="ignore"): jump[1:] |= np.abs(deck[1:] - deck[:-1]) > .9; jump[:, 1:] |= np.abs(deck[:, 1:] - deck[:, :-1]) > .9
    cut = burn([shapely.union_all(G["rifts"]).buffer(1.5)], 1.0) > 0 if len(G["rifts"]) else np.zeros(deck.shape, bool); places("torn", inner & jump & ~cut)      # a jump along a slit is meant
    def level(p):                                           # a deck high above a terrace has a wall of its own by right
        a, b, c, d = p.bounds; z = deck[max(int(b - y0) - 1, 0):int(d - y0) + 2, max(int(a - x0) - 1, 0):int(c - x0) + 2]; return np.isfinite(z).any() and np.nanmax(z) - np.nanmin(z) < 2
    all_ = G["road_deck"]; shut = all_.buffer(.45, join_style="mitre").buffer(-.45, join_style="mitre").difference(all_).difference(shapely.union_all(G["rifts"]).buffer(.7)); found["slit"] = sorted([(round(p.area, 1), round(p.centroid.x), round(p.centroid.y)) for p in shapely.get_parts(shut) if p.area > LIMITS["slit"] and p.length > 6 and level(p)], reverse=True)
    dsm = np.load(CACHE / "dsm.npy", mmap_mode="r"); tree = STRtree(ways) if ways else None; found["house"] = []
    for h in [tops[i] for i in STRtree(tops).query(roads, "intersects")] if tops else []:
        p = h.intersection(roads); c = h.representative_point()
        if p.area < LIMITS["house"] or any(ways[k].intersection(h).length > 4 for k in tree.query(h, "intersects")): continue
        q = p.representative_point(); z = deck[int(q.y - y0), int(q.x - x0)]
        if np.isfinite(z) and dsm[int((c.y - y0) * 2), int((c.x - x0) * 2)] > z + 2: found["house"].append((round(p.area, 1), round(q.x), round(q.y)))
    # where a street drives on to a deck, the land as the game draws it must reach up to it, or a parapet closes the street there
    way = shapely.union_all([*(lanes.body(r) for r in G["streets"]), *(r["g"].buffer(1.5) for r in G["bikes"])]).buffer(-.5); shapely.prepare(way); found["across"] = []
    for l in shapely.get_parts(shapely.line_merge(roads.boundary.intersection(way)) if roads.boundary.intersection(way).geom_type == "MultiLineString" else roads.boundary.intersection(way)):
        if l.geom_type != "LineString": continue
        n = 0
        for d in np.arange(.5, l.length, 1):
            p, q = l.interpolate(d), l.interpolate(min(d + .2, l.length)); u = np.array([q.x - p.x, q.y - p.y]); u /= max(np.hypot(*u), 1e-6)
            at = [(p.x - u[1] * k, p.y + u[0] * k) for k in (1.5, -1.5)]; out = [a for a in at if not roads.contains(shapely.Point(a))]
            if not out: continue
            cell = lambda a: (min(max(int(a[1] - y0), 0), deck.shape[0] - 1), min(max(int(a[0] - x0), 0), deck.shape[1] - 1)); z = deck[cell((p.x, p.y))]
            if abs(land[cell(out[0])] - z) < .35 and z - min(drawn[cell((p.x, p.y))], drawn[cell(out[0])]) > .5: n += 1
        if n > LIMITS["across"]: c = l.interpolate(.5, normalized=True); found["across"].append((n, round(c.x), round(c.y)))
    ground = shapely.union_all([G["road_deck"], *G["final"].values(), G["flush"], G["sea"], G["lake"], G["pier"], common.built()], grid_size=.01); edge = shapely.box(x0, y0, x0 + deck.shape[1], y0 + deck.shape[0]).buffer(-3)
    open_ = edge.difference(shapely.union_all([ground, *[t.buffer(.3) for t in tops]], grid_size=.01)); seen = open_.buffer(-.25).buffer(.25)
    found["hole"] = sorted([(round(p.area), round(p.centroid.x), round(p.centroid.y)) for p in shapely.get_parts(seen) if p.area > LIMITS["hole"]], reverse=True)
    f = CACHE / "props.pkl"; found["post"] = []
    if f.exists():
        from footing import CREST, DECK, EDGES, lane_area
        walls = shapely.union_all([roads.boundary.buffer(.25), *(l.buffer(.3 if k == decking.BARRIER else .1) for k, l in G["dividers"])], grid_size=.01); lanes_ = [q for r in G["decks"] if "lay" in r and (q := lane_area(r)) is not None]; bad = shapely.union_all([walls, *(q.buffer(-.2) for q in lanes_), *(g.buffer(-.3) for m, g in G["on_deck"] if m == 6)], grid_size=.01); bad = bad.difference(roads.buffer(-CREST).boundary.buffer(.03)); shapely.prepare(bad)      # right on top of the outer wall is fine
        found["post"] = [(int(q[0]) & 63, round(q[1]), round(q[2])) for q in pickle.load(open(f, "rb"))["props"] if int(q[0]) & DECK and int(q[0]) & 63 not in EDGES and roads.contains(shapely.Point(q[1], q[2])) and bad.contains(shapely.Point(q[1], q[2]))]
    seen = common.drawn(water=True); rim = G["road_deck"].boundary; at = lambda a, p: np.nanmedian(a[(j := int(p.y + OY - Y0)) - 1:j + 2, (i := int(p.x + OX - X0)) - 1:i + 2]); inner = inner_ = shapely.box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY).buffer(-3); found["step"] = []
    for r in [*G["streets"], *(r for r in G["decks"] if "lay" in r)]:
        for p in shapely.get_parts(r["g"].intersection(rim)):
            if p.geom_type == "Point" and inner.contains(p) and LIMITS["step"] <= abs(up := (at(deck, p) - at(seen, p)) * 100) < 120: found["step"].append((round(up), round(p.x), round(p.y)))      # more than that is a street under a bridge
    stairs = [r["g"] for r in G["decks"] if r["cls"] == "steps"]; stairs = shapely.union_all(stairs).buffer(3) if stairs else shapely.Polygon(); floor = np.where(np.isfinite(deck) & (burn([G["road_deck"].buffer(-.3)], 1.0) > 0), deck, np.nan); found["drop"] = []
    for r in G["decks"]:
        if r["cls"] == "steps" or r["cls"] not in lanes.RANK and r["cls"] not in ("footway", "path", "cycleway", "pedestrian", "service"): continue
        by = r.get("past") or (0, 0); c = shapely.get_coordinates(r["g"]); n = np.arange(0, r["g"].length, .5); c = np.vstack([out_(c[1], c[0], by[0]), shapely.get_coordinates(shapely.line_interpolate_point(r["g"], n)), out_(c[-2], c[-1], by[1])[::-1]]) if len(c) > 1 else c; keep = shapely.contains_xy(inner_, *c.T)
        z = np.where(keep, floor[np.clip((c[:, 1] - y0).astype(int), 0, deck.shape[0] - 1), np.clip((c[:, 0] - x0).astype(int), 0, deck.shape[1] - 1)], np.nan); up = np.abs(z[3:] - z[:-3]) * 100      # over a metre and a half
        if r.get("z") is not None: own = np.interp(np.linspace(0, 1, len(z)), np.linspace(0, 1, len(r["z"])), np.asarray(r["z"], float)); up[np.maximum(z[3:], z[:-3]) > own[1:-2] + 2.8] = 0      # it leads through below another deck there
        for k in np.nonzero(np.nan_to_num(up) > LIMITS["drop"])[0]:
            q = c[k + 1]
            if not stairs.contains(shapely.Point(q)) and all(np.hypot(q[0] - f[1], q[1] - f[2]) > 6 for f in found["drop"]): found["drop"].append((round(float(up[k])), round(q[0]), round(q[1])))
    raw = np.load(CACHE / "dsm.npy", mmap_mode="r"); roofs = STRtree(tops) if tops else None; o = np.arange(-1.5, 1.6, .5); found["own"], found["joint"] = [], []; afoot = [r for r in G["decks"] if r["cls"] in common.ON_FOOT]
    def scan(c, nx, ny):
        x, y = c[:, :1] + nx[:, None] * o, c[:, 1:2] + ny[:, None] * o; seen = np.percentile(raw[np.clip(((y - y0) * 2).astype(int), 0, raw.shape[0] - 1), np.clip(((x - x0) * 2).astype(int), 0, raw.shape[1] - 1)], (15, 40, 65), axis=1).T
        if roofs is not None: seen[np.unique(roofs.query(shapely.points(c), "dwithin", 1.5)[0])] = np.nan
        return seen
    streets_ = cKDTree(np.load(CACHE / "profile.npz")["xy"])
    def ours(i, t, c, z): h = np.interp(t / afoot[i]["g"].length, np.linspace(0, 1, len(afoot[i]["z"])), np.asarray(afoot[i]["z"], float)); return np.where((np.abs(h - z) < 2.8) & (streets_.query(c)[0] < 17), h, np.nan)      # higher than that is another deck above it
    p, z, part = spans.floors([r["g"] for r in afoot], scan, ours, off=LIMITS["own"] / 100)
    for k in np.unique(part): j = np.flatnonzero(part == k)[(part == k).sum() // 2]; found["own"].append((round(float(z[j]), 1), round(p[j][0]), round(p[j][1])))
    ends = [(i, k, shapely.Point(r["g"].coords[k])) for i, r in enumerate(afoot) if r["g"].length > 1 for k in (0, -1)]; near = STRtree([e[2] for e in ends]) if ends else None
    def finished(i, k):                                     # the floor a metre before the end of a way, not that of another deck above it
        g = afoot[i]["g"]; q = g.interpolate(1 if k == 0 else g.length - 1); h = floor[min(max(int(q.y - y0), 0), deck.shape[0] - 1), min(max(int(q.x - x0), 0), deck.shape[1] - 1)]; return h if h < float(afoot[i]["z"][k]) + 2.8 else np.nan
    for n, (i, k, e) in enumerate(ends):
        for m in near.query(e, "dwithin", .3):
            if m > n and ends[m][0] != i and inner_.contains(e) and not stairs.contains(e) and (up := abs(finished(i, k) - finished(*ends[m][:2])) * 100) > LIMITS["joint"]: found["joint"].append((round(float(up)), round(e.x), round(e.y)))
    places("sunk", (burn([lanes.body(r) for r in G["streets"]], 1.0) > 0) & ~np.isfinite(deck) & ~np.load(CACHE / "sea.npy") & (np.abs(land - drawn) > .3))
    # a street is level from side to side, on its way through below a bridge too. A deck on top of it hides nothing: seen from below it is open
    tip = np.zeros(deck.shape, bool); wet = np.load(CACHE / "sea.npy"); flown = burn([r["g"].buffer(max(r.get("hw", [r["w"]])), cap_style="flat") for r in G["decks"]], 1.0) > 0; cell = lambda p: (np.clip((p[:, 1] - y0).astype(int), 0, deck.shape[0] - 1), np.clip((p[:, 0] - x0).astype(int), 0, deck.shape[1] - 1))
    for r in G["streets"]:
        g = lanes.course(r); t = np.arange(4, g.length - 4, 1.)
        if not len(t): continue
        p, u = (shapely.get_coordinates(shapely.line_interpolate_point(g, t + o)) for o in (0, .5)); u = (u - p) * 2; mid = drawn[cell(p)]
        for o in (*np.arange(1, r["wl"] - .5), *-np.arange(1, r["w"] - .5)): j, i = cell(p + np.column_stack([-u[:, 1], u[:, 0]]) * o); tip[j, i] |= (np.abs(drawn[j, i] - mid) > .5) & flown[j, i] & ~wet[j, i] & (np.nan_to_num(deck[j, i], nan=1e3) - mid > 3)
    places("lean", tip)
    # who walks or rides below a street comes out on the other side: `floor` is what the scan shows in front of both ends (edges.passages)
    floor = np.array(json.loads((CACHE / "passages.json").read_text())["floor"]).reshape(-1, 3); shut = np.zeros(deck.shape, bool); laid = burn([common.built()], 1.0) > 0      # laid: a model's own floor
    if len(floor):
        j, i = cell(floor); on = np.where(laid[j, i], floor[:, 2], np.maximum(drawn[j, i], floor[:, 2])); high = np.nan_to_num(deck[j, i], nan=1e3) - floor[:, 2]; thin = np.maximum(np.minimum(.65, np.maximum(.45, high - 2.3)), high - 2.95)      # as thin as the game draws the bridge there: girder() in tile.worker.js
        shut[j, i] = (np.abs(drawn[j, i] - floor[:, 2]) > .5) | (high + floor[:, 2] - np.minimum(thin, 1.5) - on < 1.9)
    if (c := json.loads((CACHE / "passages.json").read_text())["closed"]): print("note  the map leads these ways below a street, but the scan shows no way down, so they end there:", [[r["class"], *(round(v) for v in substring(r["geometry"], a, b, normalized=True).centroid.coords[0])] for r in layer("segment") if r["id"] in c for a, b in flagged(r, "is_tunnel")])
    places("shut", ndi.binary_dilation(shut) & (burn([shapely.union_all([r["geometry"].buffer(1) for r in layer("segment") if r["class"] in common.ON_FOOT])], 1.0) > 0), 0)
    for k, l in found.items(): print(f"{'WRONG' if l else 'ok':6}{k:9}{len(l):4} places, [(m2, east, north)]", l[:25])
    return any(found.values())


if __name__ == "__main__": sys.exit(1 if main() else 0)
