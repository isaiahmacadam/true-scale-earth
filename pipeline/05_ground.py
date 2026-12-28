# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Streets, sidewalks, parks, shorelines, bridge decks and road markings.

The land is split into one non-overlapping polygon set per surface material, then cut on an
8 m grid. Cells made of a single material are stored as one byte; the rest are triangulated.
Heights are not stored here: the game drapes everything on the LiDAR ground grid.
"""
import json, math, pickle
from multiprocessing import Pool
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Polygon, box, MultiPolygon, Point
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
import mapbox_earcut as earcut
import abutments, banks, benches, bluffs, brims, camber, common, decking, hold, kerbs, lawns, planks, plazas, ponds, promenade, ribbons, shopfloor, spans, stairbanks, strips, terraces, widths, zigzag
from common import *
from raster import burn
import lanes, crossings
from open_data import city_layer

from paving import unpainted, PROP, Paving, SURFACE, WALKS, by_quays, car_parks, on_paving
import shore as seawall, woods
MAT = dict(road=0, sidewalk=1, grass=2, path=3, sand=4, alley=5, bike=6, plaza=7, gravel=8, forest=9, turf=10, paved=11, **SURFACE)
HALF = dict(trunk=6.6, primary=6.4, secondary=6.2, tertiary=5.6, unclassified=4.6, residential=4.4, living_street=3.6)
LIM = dict(trunk=(5, 8.5), primary=(5, 8.5), secondary=(4.6, 8), tertiary=(4.2, 7), unclassified=(3.4, 6), residential=(3.8, 5.2), living_street=(3, 4.5))
EXT = box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)
ALL = shapely.get_parts


def lines(g):
    return [l for l in ALL(g) if l.geom_type == "LineString" and l.length > .5]


def polys(g):
    return [p for p in ALL(g) if p.geom_type == "Polygon" and not p.is_empty] if g is not None else []


def areal(g):
    return MultiPolygon(polys(g))


def rays(ln, tree, lines, step=12, reach=16):
    """Median distance from a street centreline to the nearest mapped sidewalk on each side."""
    d = []
    for t in np.arange(min(step, ln.length / 2), ln.length, step):
        p, q = ln.interpolate(t), ln.interpolate(min(t + .5, ln.length)); r = ln.interpolate(max(0, t - .5))
        dx, dy = q.x - r.x, q.y - r.y; L = math.hypot(dx, dy)
        if L == 0: continue
        for s in (1, -1):
            ray = LineString([(p.x, p.y), (p.x - s * dy / L * reach, p.y + s * dx / L * reach)])
            c = [p.distance(lines[i].intersection(ray)) for i in tree.query(ray, "intersects")]
            if c: d.append(min(c))
    return float(np.median(d)) if len(d) >= 2 else None


def cut_tile(a):
    """Triangulate one 400 m tile's partial cells."""
    tx, ty, mats = a
    T, C = 400, 8
    full = np.full((T // C, T // C), 255, np.uint8); tris = {}
    bx = [(i, j, box(tx + i * C, ty + j * C, tx + i * C + C, ty + j * C + C)) for j in range(T // C) for i in range(T // C)]
    bg = np.array([b for *_, b in bx])
    for m, g in mats:
        shapely.prepare(g)
        cov = shapely.covers(g, bg); hit = shapely.intersects(g, bg) & ~cov
        for k in np.flatnonzero(cov): full[bx[k][1], bx[k][0]] = m
        V, I = [], []; n = 0
        for p in shapely.get_parts(shapely.intersection(bg[hit], g)):
            for q in ALL(p):
                if q.geom_type != "Polygon" or q.area < .002: continue
                r = [np.asarray(q.exterior.coords)[:-1]] + [np.asarray(h.coords)[:-1] for h in q.interiors]
                v = np.vstack(r); e = np.cumsum([len(x) for x in r]).astype(np.uint32)
                t = earcut.triangulate_float64(v, e).reshape(-1, 3)
                a_, b_, c_ = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
                cr = (b_[:, 0] - a_[:, 0]) * (c_[:, 1] - a_[:, 1]) - (b_[:, 1] - a_[:, 1]) * (c_[:, 0] - a_[:, 0])
                t = np.where((cr < 0)[:, None], t[:, ::-1], t)[np.abs(cr) > 1e-5]
                V.append(v); I.append(t + n); n += len(v)
        if V:
            v = np.round((np.vstack(V) - [tx, ty]) * 100).astype(np.int32); i = np.vstack(I)
            u, inv = np.unique(v, axis=0, return_inverse=True); i = inv.reshape(-1)[i]
            i = i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 0] != i[:, 2])]
            tris[m] = (u.astype(np.uint16), i.astype(np.uint16) if len(u) < 65536 else i.astype(np.uint32))
    return tx, ty, full, tris


def parking_walks(paving, props):
    """A parking aisle has a guessed row of bays on either side. Where that row
    covered a mapped walk with benches, the walk keeps its ordinary paving."""
    seats = shapely.points(props[np.isin(props[:, 0].astype(int) & 63, (0, 29, 43)), 1:3])
    tree = STRtree(seats)
    return shapely.union_all([p for name, area, takes in paving.lay if name == "alley" and takes == ("path",)
                              for p in ALL(area) if len(tree.query(p, "contains"))], grid_size=.01)


def repave(x, y, cells, tris, walks):
    """Cut just the parking cells that contain the walk. Leave the lane itself alone."""
    from thin import ordered
    if walks.is_empty or not walks.intersects(box(x, y, x + 400, y + 400)): return cells, tris
    lane, plain = MAT["alley"], MAT["paved"]
    j, i = np.nonzero(cells == lane)
    boxes = shapely.box(x + 8 * i, y + 8 * j, x + 8 * i + 8, y + 8 * j + 8)
    use = shapely.intersects(walks, boxes)
    area = list(boxes[use]); out = dict(tris)
    if lane in tris:
        v, t = tris[lane]; panels = shapely.polygons(v[t] / 100 + [x, y])
        take = shapely.intersects(walks, panels)
        area.extend(panels[take])
        if take.all(): del out[lane]
        else: out[lane] = ordered(v[t[~take]].reshape(-1, 2))
    if not area: return cells, tris
    old = shapely.union_all(area, grid_size=.01)
    _, _, full, new = cut_tile((x, y, [(lane, old.difference(walks, grid_size=.01)), (plain, old.intersection(walks, grid_size=.01))]))
    for m, (v, t) in new.items():
        if m in out:
            a, b = out[m]; out[m] = ordered(np.vstack([a[b], v[t]]).reshape(-1, 2))
        else: out[m] = v, t
    cells = cells.copy(); cells[j[use], i[use]] = 255; cells[full != 255] = full[full != 255]
    return cells, out


def empty_pads(seats, props, plain, pads):
    """Only now, after the last move and the overhead clearance check, do we know which benches remain.
    Keep the pad if another bench can use it, or if restoring it would need a new edge between surfaces."""
    if not seats or pads.is_empty: return {}
    # These slabs serve benches alone. Check for other uses before applying this to a different set of pads.
    kept = props[np.isin(props[:, 0].astype(int) & 63, (0, 29, 43)), 1:3]
    nearby = STRtree(shapely.points(kept)); shapely.prepare(pads)
    gone = [p for q in seats if not len(nearby.query(p := benches.slab_at(*q), "dwithin", 1.75)) and pads.covers(p)]
    if not gone: return {}
    out = {}
    for name in ("grass", "paved"):
        land = plain[name]; shapely.prepare(land)
        areas = [p for p in gone if land.covers(p.buffer(-.01))]      # plain was snapped to centimetres
        if areas: out[MAT[name]] = shapely.union_all(areas).buffer(.05)      # rounding and thinning at a slab edge
    return out


def restore_pads(x, y, tris, unused):
    """Give whole triangles back to the surface below. No change to the mesh or to neighbouring walks."""
    from thin import ordered
    slab = MAT["slab"]
    if slab not in tris or not unused: return tris
    v, i = tris[slab]; panels = v[i]; out = tris
    for k, area in unused.items():
        if not area.intersects(box(x, y, x + 400, y + 400)): continue
        take = shapely.covers(area, shapely.polygons(panels / 100 + [x, y]))
        if not take.any(): continue
        if out is tris: out = dict(tris)
        add = panels[take]
        if k in out:
            a, b = out[k]; add = np.vstack([a[b], add])
        out[k] = ordered(add.reshape(-1, 2)); panels = panels[~take]
    if out is not tris:
        if len(panels): out[slab] = ordered(panels.reshape(-1, 2))
        else: del out[slab]
    return out


def quay_scan(walls, trees):
    """Keep just the part of the half-metre scan around the walls, shared by the packing workers."""
    path = CACHE / "shine.npz"
    if not path.exists(): return None
    lo, hi = shapely.total_bounds(walls).reshape(2, 2) - [X0 - OX, Y0 - OY]
    x, y = np.maximum(0, np.floor((lo - 10) / RES).astype(int))
    r, t = np.ceil((hi + 10) / RES).astype(int)
    with np.load(path) as f: patch = f["shine"][y:t, x:r].copy()
    # The city lists street trees. Many of the trees in parks come only from the map and scan.
    xy = trees[:, :2] - [X0 - OX, Y0 - OY]
    near = trees[np.all((xy >= lo - 10) & (xy <= hi + 10), axis=1)]
    return strips.echoes(patch, X0 - OX + x * RES, Y0 - OY + y * RES, RES), strips.street_trees(city_layer("trees"), near)


def quay_banks(x, y, tris, walls, scan):
    """Join loose paving above a seat wall. Work on the final outlines: bridges, the bike path and the wall's own
    strip have all taken their share by now. Only a whole piece of lawn bounded by these surfaces can change."""
    from thin import ordered
    grass, paved, bike, band = (MAT[k] for k in ("grass", "paved", "bike", "band"))
    here = box(x, y, x + 400, y + 400); near = [w for w in walls if w.intersects(here)]
    if not scan or not near or not all(k in tris for k in (grass, paved, bike, band)): return tris

    area = shapely.union_all(near).buffer(8); shapely.prepare(area)
    def surface(k):
        if k not in tris: return Polygon()
        v, i = tris[k]; q = shapely.polygons(v[i] / 100 + [x, y])
        return shapely.union_all(q[shapely.intersects(area, q)], grid_size=.01)

    lawn, plain, cycle, base = map(surface, (grass, paved, bike, band))
    changes = [(p, q) for p, q in strips.by_wall(lawn, plain, cycle, base, near, *scan) if p.disjoint(here.boundary)]
    if not changes: return tris
    # Cut just the affected pieces again on the same 8 m grid. Leave the walk, the bike path and even the narrow bands intact.
    old = shapely.union_all([p for p, _ in changes], grid_size=.01)
    moved = shapely.union_all([g for _, g in changes], grid_size=.01)
    _, _, _, new = cut_tile((x, y, [(grass, old.difference(moved, grid_size=.01)), (paved, moved)]))
    # If a cut changed the outside of the bank at centimetre precision, keep the old outlines.
    pieces = [shapely.polygons(v[i] / 100 + [x, y]) for v, i in new.values()]
    if not pieces: return tris
    v, i = tris[grass]; take = shapely.contains_xy(old, *(v[i].mean(1) / 100 + [x, y]).T)
    before = shapely.polygons(v[i[take]] / 100 + [x, y]); after = np.concatenate(pieces)
    if abs(shapely.area(before).sum() - shapely.area(after).sum()) > 1e-6: return tris
    if shapely.union_all(before).symmetric_difference(shapely.union_all(after)).area > 1e-6: return tris
    out = dict(tris)
    for k in (grass, paved):
        v, i = tris[k]
        if k == grass: i = i[~take]
        if k in new:
            a, b = new[k]; i = np.vstack([i, b.astype(np.uint32) + len(v)]); v = np.vstack([v, a])
        if len(i): out[k] = ordered(v[i].reshape(-1, 2))
        else: del out[k]
    return out


def partition(a):
    """Give every point of a tile to the first surface in priority order that covers it."""
    tx, ty, left, layers = a; out = {}
    left = areal(shapely.set_precision(left, .01))
    for k, g in layers:
        if left.is_empty: break
        q = areal(areal(shapely.set_precision(g, .01)).intersection(left, grid_size=.01))
        if q.is_empty: continue
        out[k] = q; left = areal(left.difference(q, grid_size=.01))
    return out


def track(ground, seen, step, grade, ends=(None, None), top=22., res=.2):
    """The height of a raised track or walkway along its line, given the scanned heights that might be its deck.
    A scan sees roofs, trees and wires as well, so a single place can be wrong by many metres. This finds the one line
    that agrees with most of the scan and never climbs faster than `grade`; a scanned height that does not fit counts as
    unknown. `seen` has one row per place, nan where nothing is known. `ends` fixes the height of the first or last place."""
    lo = float(np.nanmin(ground)) - 3; n = len(ground); high = float(np.nanmax(ground)) + top; known = seen[~np.isnan(seen)]
    if len(known): high = max(high, min(float(np.percentile(known, 95)) + 2, high + 45))      # a high bridge stands well over 22 m above its land
    Z = np.arange(lo, high, res); reach = max(1, int(np.ceil(grade * step / res)))
    gap = np.abs(Z[None, :, None] - seen[:, None, :]); cost = np.minimum(np.nanmin(np.where(np.isnan(gap), 9., gap), 2), 1.2); cost += np.where(Z[None] < ground[:, None] - .4, 3., 0) + np.maximum(Z[None] - ground[:, None], 0) * .004
    for k, z in zip((0, -1), ends):
        if z is not None: cost[k] = np.minimum(np.abs(Z - z), 3) * 40
    total = cost[0].copy(); back = np.zeros((n, len(Z)), np.int16); moves = np.arange(-reach, reach + 1); pay = np.abs(moves) * res * 1.5
    for k in range(1, n):
        opts = np.stack([np.concatenate([np.full(max(m, 0), 1e9), total[max(-m, 0):len(Z) - max(m, 0)], np.full(max(-m, 0), 1e9)]) + w for m, w in zip(moves, pay)]); pick = opts.argmin(0); total = opts[pick, np.arange(len(Z))] + cost[k]; back[k] = moves[pick]
    at = int(total.argmin()); out = np.empty(n)
    for k in range(n - 1, -1, -1): out[k] = Z[at]; at -= back[k, at]
    off = np.where(np.isnan(seen), 9., seen - out[:, None]); near = np.take_along_axis(off, np.abs(off).argmin(1)[:, None], 1)[:, 0]; near[[k for k, z in zip((0, -1), ends) if z is not None]] = 0; out += np.where(np.abs(near) < .35, near, 0)      # the way is found, now its real heights: the search takes steps and would rather stay level
    return slope_on(out, 2.5) if n > 5 else out


def walk_tips(ends, tips, met, free):
    """One unanchored arc of a loop can pick up a tree at both ends. Let the other arc find its own floor
    if both ends lie over 3 m below the first fit, the same gap that marks a hanging end."""
    pair = [met.get(end, (None, None)) for end in ends]
    first = pair[0][1]
    if ends[0] != ends[1] and first is not None and first is pair[1][1] and tips == first["tips"] == [None, None]:
        z = free()
        if z[0] < pair[0][0] - 3 and z[-1] < pair[1][0] - 3: return tips
    return [z if h is None else h for h, (z, _) in zip(tips, pair)]


def slope_on(z, soft):
    """Smoothed heights along a line that keep their slope up to both ends. A plain average flattens the last metres, and a ramp would end 40 cm above the street."""
    edge = lambda v: ndi.gaussian_filter1d(v, soft, mode="constant"); x = np.arange(len(z), dtype=float); w, wx, wz = edge(np.ones(len(z))), edge(x), edge(z); xx, xz = edge(x * x), edge(x * z)
    return (wz + (w * xz - wx * wz) / np.maximum(w * xx - wx * wx, 1e-9) * (w * x - wx)) / w


def road_paint(everyst, cross, axes, lights, stops, avoid, road_deck, ends, bare):
    """Keep existing walking reservations even where people cross without painted stripes."""
    marks = lanes.paint(everyst, [l for l, _ in axes] + cross, lights, stops, avoid)
    marks = decking.painted(marks, road_deck, ends)
    if not bare.is_empty: marks = list(unpainted(marks, bare))
    # The axes already respect the pedestrian exclusions. Some paving excludes lane paint only.
    for l, style in axes: marks.extend(lanes.crosswalk(l, style))
    return marks


if __name__ == "__main__":
    models_noted()
    dsm = np.load(CACHE / "dsm.npy"); ground = np.load(CACHE / "ground.npy")
    seg = layer("segment"); use = layer("land_use"); land = layer("land"); water = layer("water"); infra = layer("infrastructure")
    bld = shapely.union_all([g for r in layer("building") for g in [r["geometry"]] if g.is_valid])
    print("loaded", flush=True)

    # --- lines -------------------------------------------------------------
    walk = [s["geometry"] for s in seg if s["class"] == "footway" and s["subclass"] == "sidewalk"]
    wt = STRtree(walk)
    streets, alleys, bridges, paths, cross, bikes, sidewalks, rails, stairs = [], [], [], [], [], [], [], [], []
    tracks = STRtree([ln for s in seg if s["subtype"] == "rail" and s["geometry"].intersects(EXT) for kind, ln in split(s) if kind == "bridge"])
    for s in seg:
        if s["subtype"] == "water" or not s["geometry"].intersects(EXT): continue
        c, sub = s["class"], s["subclass"]; name = (s["names"] or {}).get("primary")
        for kind, ln in split(s):
            if ln.geom_type != "LineString" or ln.length < .5: continue
            if s["subtype"] == "rail":
                up = kind == "bridge" or c == "subway" and ln.length < 40 and bool(len(tracks.query(ln, "dwithin", 1)))       # the map leaves short gaps in a guideway; any longer stretch without a bridge lies on the land
                if c in ("subway", "standard_gauge", "light_rail") and kind != "tunnel": (bridges if up else rails).append(dict(g=ln, w=2.6 if c != "subway" else 2.4, cls=c, name=None) if up else ln)
                continue
            if kind == "tunnel": continue
            if c == "steps": stairs.append(ln)
            if c in HALF:
                ow = any((a["access_type"] == "denied" and (a["when"] or {}).get("heading") == "backward" and not (a["when"] or {}).get("mode")) for a in s["access_restrictions"] or [])
                fw = any((a["access_type"] == "denied" and (a["when"] or {}).get("heading") == "forward" and not (a["when"] or {}).get("mode")) for a in s["access_restrictions"] or [])
                w = HALF[c] * (.75 if (ow or fw) and c in ("trunk", "primary") else 1)
                if kind == "ground":
                    d = rays(ln, wt, walk)
                    if d: w = min(max(d - (2.9 if c == "residential" else 2.3), LIM[c][0]), LIM[c][1])
                    if sub == "link": w = min(w, 3.2)
                elif sub == "link": w = 3.2
                r = dict(g=ln if not fw else ln.reverse(), w=w, cls=c, name=name, ow=ow or fw, link=sub == "link", tags=lanes.tags(s, s["geometry"].project(ln.interpolate(.5, normalized=True), normalized=True)))
                (streets if kind == "ground" else bridges).append(r)
            elif c == "service":
                w = {"alley": 2.7, "driveway": 1.8, "parking_aisle": 2.8, "drive_through": 1.6}.get(sub, 2.8)
                (alleys if kind == "ground" else bridges).append(dict(g=ln, w=w, cls=c, name=name, sub=sub, ow=False))
            elif c == "cycleway":
                (bikes if kind == "ground" else bridges).append(dict(g=camber.round_off(ln) if kind == "ground" else ln, w=1.5, cls=c, name=name, ow=False))
            elif c == "footway" and sub == "sidewalk" and kind == "ground": sidewalks.append(ln)
            elif c == "footway" and sub == "crosswalk" and kind == "ground": cross.append(ln)
            elif c in ("footway", "path", "pedestrian", "track", "bridleway"):
                w = 3.4 if c == "pedestrian" else 1.2
                (paths if kind == "ground" else bridges).append(dict(g=camber.round_off(ln) if kind == "ground" and sub != "sidewalk" else ln, w=w, cls=c, name=name, ow=False, side=sub == "sidewalk", surf=(s["road_surface"] or [{}])[0].get("value")))
    # blend widths along each named street so that kerbs do not jump at every block
    by = {}
    for r in streets: by.setdefault((r["name"], r["cls"], r["ow"]), []).append(r)
    for k, rs in by.items():
        if k[0]:
            for r in rs:
                near = [q["w"] for q in rs if q["g"].distance(r["g"]) < 60]; r["w"] = round((r["w"] + 2 * float(np.median(near))) / 3, 2)
    print(len(streets), "street segments", len(bridges), "bridge segments", flush=True)

    # --- bridge decks ------------------------------------------------------
    S = lambda a, x, y: a[np.clip(((np.asarray(y) + OY - Y0) / .5).astype(int), 0, H - 1), np.clip(((np.asarray(x) + OX - X0) / .5).astype(int), 0, W - 1)]
    # g1: a walkway may end up to 5 m past the edge of a quay and still end on it. bed1: what lies below, water from the shore on
    np.save(CACHE / "firm.npy", common.firm(5)); g1, bed1 = np.load(CACHE / "firm.npy", mmap_mode="r"), common.firm(); best = np.full((H // 2, W // 2), 9., np.float32); deck = np.full_like(best, np.nan); deckpoly = []; decks = []
    prof = np.load(CACHE / "profile.npz"); on = np.unique(prof["bridge"]); on, ptree = (on, cKDTree(prof["xy"][on])) if len(on) else (np.zeros(2, int), cKDTree([[1e7, 1e7]] * 2))      # heights solved together with the streets, so decks meet them exactly
    alltree = cKDTree(prof["xy"]); bridges.sort(key=lambda r: r["cls"] not in HALF)      # streets first: walkways only fill what is left beside them
    def across(c, nx, ny):                                                   # what the scan offers along a line; under a building's roof it offers nothing
        o = np.arange(-1.5, 1.6, .5); v = S(dsm, c[:, :1] + nx[:, None] * o, c[:, 1:2] + ny[:, None] * o); seen = np.percentile(v, (15, 40, 65), axis=1).T; seen[shapely.contains_xy(roofs, c[:, 0], c[:, 1])] = np.nan; return seen
    def looks(c, nx, ny, grade, step, ends=(None, None)):
        seen = across(c, nx, ny)
        gz = g1[np.clip((c[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((c[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]; return track(np.asarray(gz, float), seen, step, grade, ends)
    broad = {}
    def beside_street(c, z, q, k):                              # the points of a walkway that share the height of the street next to them: as far out as that street's own deck reaches, and a wide bridge reaches more than 12 m from its middle line
        if "deck" not in broad: broad["deck"] = shapely.union_all([g.buffer(2.5) for g, cls in deckpoly if cls in HALF]); shapely.prepare(broad["deck"])
        return ((q < 12) | (q < 17) & shapely.contains_xy(broad["deck"], c[:, 0], c[:, 1])) & (np.abs(prof["z"][k] - z) < 2.5)
    def street_beside(i, t, c, z): q, k = alltree.query(c); return np.where(beside_street(c, z, q, k), prof["z"][k], np.nan)
    roofs = bld.buffer(1.5); shapely.prepare(roofs); RAIL = ("subway", "standard_gauge", "light_rail")
    # a guideway is one structure from end to end, however many pieces the map cuts it into
    guides = []; UNDER_STREET = 4        # metres that a guideway keeps from the edge of a street's deck. Heights are kept every 2 m, and closer than that each would take the other's
    for ln in [l for l in ALL(shapely.line_merge(shapely.union_all([r["g"] for r in bridges if r["cls"] in RAIL]))) if l.length > 1]:
        n = max(3, int(ln.length / 3)); c = np.array([ln.interpolate(a).coords[0] for a in np.linspace(0, ln.length, n)]); d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; guides.append([ln, c, looks(c, -d[:, 1], d[:, 0], .05, ln.length / (n - 1))])
    if guides:                                            # the two tracks of one deck lie at one height
        gx, gz_ = np.vstack([g[1] for g in guides]), np.concatenate([g[2] for g in guides]); gt = cKDTree(gx); even = np.array([np.median(gz_[k][np.abs(gz_[k] - z) < 1.5]) for k, z in zip(gt.query_ball_point(gx, 6), gz_)]); at = 0
        for g in guides: g.append(cKDTree(g[1])); m_ = len(g[1]); g[2] = ndi.gaussian_filter1d(even[at:at + m_], 3, mode="nearest"); at += m_
    # where a walkway ends: on the ground, unless another deck, a stair or a building takes over there
    tips = [(Point(r["g"].coords[k]), i) for i, r in enumerate(bridges) for k in (0, -1)]; lines_ = [r["g"] for r in bridges]; ltree = STRtree(lines_); stairs = lines(shapely.line_merge(shapely.union_all(stairs))) if stairs else []; steps_ = STRtree(stairs) if stairs else None      # flights that follow each other are one stair
    def ground_at(p): return float(g1[int(np.clip(p.y + OY - Y0, 0, H // 2 - 1)), int(np.clip(p.x + OX - X0, 0, W // 2 - 1))])
    def ground_z(c): return g1[np.clip((c[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((c[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]
    near2 = np.array([(i, j) for i in np.arange(-2, 2.1, .5) for j in np.arange(-2, 2.1, .5)])
    def joins(p):                                                             # ... or on the street beside it, where the scan shows a good part of the place level with that street, high above the land (lamps and railings stand there too)
        v = S(dsm, p.x + near2[:, 0], p.y + near2[:, 1]); best_ = (.35, None)
        for z in {round(float(prof["z"][k]), 1) for k in alltree.query_ball_point((p.x, p.y), 14)}:
            share = float((np.abs(v - z) < .8).mean())
            if z > ground_at(p) + 1.2 and share > best_[0]: best_ = (share, z)
        return best_[1]
    # a footbridge that the scan shows farther than the map: it lands on top of the bank, not at its foot. What the map leads across below that piece ends beside it
    past_ = []
    for i, r in enumerate(bridges):
        if r["cls"] not in ON_FOOT or r["cls"] == "steps" or r["g"].length < 6: continue
        for end in (0, -1):
            p = Point(r["g"].coords[end])
            if joins(p) is not None or roofs.contains(p) or steps_ is not None and len(steps_.query(p.buffer(1.5), "intersects")) or any(k != i for k in ltree.query(p.buffer(1.5), "intersects")): continue
            more = spans.landing(r["g"], end, lambda x, y: S(dsm, x, y), lambda x, y: ground_z(np.column_stack([x, y])))
            if not more: continue
            c = shapely.get_coordinates(r["g"]); u = c[end] - c[1 if end == 0 else -2]; e = c[end] + u / np.hypot(*u) * more; r["g"] = LineString([e, *c] if end == 0 else [*c, e]); past_.append(LineString([c[end], e]))
    if past_:
        lines_ = [r["g"] for r in bridges]; ltree = STRtree(lines_); under_ = shapely.union_all([g.buffer(1.8, cap_style="flat") for g in past_])
        for list_ in (paths, bikes): list_[:] = [dict(r, g=g) for r in list_ for g in (shapely.get_parts(r["g"].difference(under_)) if r["g"].intersects(under_) else [r["g"]]) if g.length > 1.5 or g.length == r["g"].length]
        print("footbridges that go on past the end the map gives them:", [(round(g.coords[-1][0]), round(g.coords[-1][1]), round(g.length, 1)) for g in past_])
    def hidden(p):                                                            # ... or below a tree beside such a street, where the scan shows neither: the way goes on as it came
        v = S(dsm, p.x + near2[:, 0], p.y + near2[:, 1]); return spans.hidden(v, ground_at(p), prof["z"][alltree.query_ball_point((p.x, p.y), 14)])
    def tip(p, own): return joins(p) if joins(p) is not None else None if hidden(p) or roofs.contains(p) or steps_ is not None and len(steps_.query(p.buffer(1.5), "intersects")) or any(lines_[k] is not own for k in ltree.query(p.buffer(1.5), "intersects")) else ground_at(p)
    # a sidewalk that runs on beside the end of a bridge, high above the land, is still a part of the bridge
    high = STRtree([r["g"] for r in bridges if r["cls"] in HALF]); on_foot = []
    for ln in sidewalks:
        if ln.length < 4 or not len(high.query(ln, "dwithin", 14)) or len(high.query(ln, "crosses")): on_foot.append(ln); continue      # one that crosses the bridge's own line runs below it
        t = np.linspace(0, ln.length, max(3, int(ln.length) + 1)); up = np.array([len(high.query(p, "dwithin", 25)) > 0 and joins(p) is not None for p in shapely.line_interpolate_point(ln, t)]); up = ndi.binary_opening(ndi.binary_closing(up, np.ones(5)) | up, np.ones(4))
        for a, b in zip(*[np.nonzero(np.diff(np.pad(up.astype(int), 1)) == k)[0] for k in (1, -1)]):
            g = shapely.ops.substring(ln, t[max(a - 1, 0)], t[min(b, len(t) - 1)]); ends_z = [joins(p) or (None if hidden(p) else ground_at(p)) for p in (Point(g.coords[0]), Point(g.coords[-1]))]; bridges.append(dict(g=g, w=1.2, cls="footway", name=None, ow=False, surf=None, tips=ends_z, seen=True))
        for a, b in zip(*[np.nonzero(np.diff(np.pad((~up).astype(int), 1)) == k)[0] for k in (1, -1)]):
            if b - a > 1: on_foot.append(shapely.ops.substring(ln, t[a], t[b - 1]))
    print("sidewalks that belong to a bridge", len(sidewalks), "->", len(on_foot), [(round(r["g"].centroid.x), round(r["g"].centroid.y), round(r["g"].length)) for r in bridges[len(lines_):]]); sidewalks = on_foot
    # a ramp folded up like a ruler, three runs and more in the width of a street: closer together than the heights can tell apart
    folded = [r for r in bridges if r["cls"] not in HALF and r["cls"] != "service" and r["cls"] not in RAIL and spans.folds(r["g"]) > .3]; bridges = [r for r in bridges if not any(r is q for q in folded)]      # zigzag.py builds them
    for r in folded:                                          # the map often marks only its upper runs as a bridge
        while more := next(((p, g) for p in paths if p["g"].distance(r["g"]) < .05 and p["g"].within(r["g"].convex_hull.buffer(12)) and (g := shapely.line_merge(shapely.union_all([p["g"], r["g"]]))).geom_type == "LineString" and spans.folds(g) > .3), None): r["g"] = more[1]; paths = [p for p in paths if p is not more[0]]
    if folded: print("folded ramps:", [(round(r["g"].centroid.x), round(r["g"].centroid.y), round(r["g"].length)) for r in folded])
    shine = np.load(CACHE / "shine.npz")["shine"] if (CACHE / "shine.npz").exists() else None; raw_ = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); walked_ = [r["g"] for r in [*bridges, *paths, *bikes] if r["cls"] not in HALF and r["cls"] != "service" and r["cls"] not in RAIL] + list(sidewalks)
    portals = shapely.points(json.loads((CACHE / "passages.json").read_text())["ends"] or np.zeros((0, 2)))      # where a path comes out from below a bridge the scan shows the bridge's edge to the half metre
    queue = sorted(bridges, key=lambda r: r["cls"] not in HALF); street = np.zeros(best.shape, bool)        # the cells of the streets' decks with their rim: a railway that passes below must not pull that rim down
    def heights_of(r):          # its height into the grid, out to its edge and a little more. Where two overlap, the nearer middle counts
        ln, c, z = r["g"], r["c"], r["z"]; t = np.linspace(0, ln.length, len(c)); d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; nx, ny = -d[:, 1], d[:, 0]
        m = np.arange(0, ln.length + .6, .7); m = np.minimum(m, ln.length); C = np.column_stack([np.interp(m, t, c[:, k]) for k in (0, 1)]); N = np.column_stack([np.interp(m, t, v) for v in (nx, ny)]); zz = np.interp(m, t, z); left, right = r.get("hw", [r["w"] + .6] * 2)      # each side by itself: where a ramp leaves on one side, the floor there is not this one
        for off in np.arange(-right - 1.4, left + 1.5, .7):
            j = np.clip((C[:, 1] + N[:, 1] * off + OY - Y0).astype(int), 0, H // 2 - 1); i = np.clip((C[:, 0] + N[:, 0] * off + OX - X0).astype(int), 0, W // 2 - 1); d_ = abs(off) / (left if off > 0 else right); k = (d_ < best[j, i] - 1e-6) & ((best[j, i] > 1) | (r["cls"] in HALF)) & ~((r["cls"] in RAIL) & street[j, i]); best[j[k], i[k]] = d_; deck[j[k], i[k]] = zz[k]
            if r["cls"] in HALF: street[j, i] = True
    mapped = {g for s in seg if s["class"] in ON_FOOT and flagged(s, "is_bridge") for kind, g in split(s, measured=False) if kind == "bridge"}
    level_ = spans.floors([r["g"] for r in bridges if r["cls"] not in HALF and r["cls"] != "service" and r["cls"] not in RAIL], across, street_beside)
    met = {}                                                   # where one walkway ends and the next goes on, the second takes up the height of the first
    while queue:
        r = queue.pop(0); ln = r["g"]; n = max(2, int(ln.length / 3)); t = np.linspace(0, ln.length, n)
        c = np.array([ln.interpolate(a).coords[0] for a in t]); d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
        nx, ny = -d[:, 1], d[:, 0]
        o = np.arange(-2, 2.1, .5); z = np.percentile(S(dsm, c[:, :1] + nx[:, None] * o, c[:, 1:2] + ny[:, None] * o), 35, axis=1)
        way = r["cls"] not in HALF and r["cls"] != "service" and r["cls"] not in RAIL
        if r["cls"] in RAIL:
            g = min(guides, key=lambda g: g[0].distance(Point(c[n // 2]))); q_, k_ = g[3].query(c, k=2); w_ = 1 / np.maximum(q_, .05); z = (g[2][k_] * w_).sum(1) / w_.sum(1)
            if r["cls"] == "standard_gauge" and ln.length < 60:      # over a creek: a train that stood there during the scan is not the bridge
                a, b = (ground_at(Point(c[k])) for k in (0, -1)); level = a + (b - a) * t / ln.length + .3; z = np.where(np.median(z - level) > 1.2, level, z)
        elif way:
            if "tips" not in r: r["tips"] = [tip(Point(c[0]), ln), tip(Point(c[-1]), ln)]
            def fit(tips=(None, None)): return looks(c, nx, ny, .16, ln.length / (n - 1), tips)
            r["tips"] = walk_tips([spans.spot(c[e]) for e in (0, -1)], r["tips"], met, fit); z = fit(r["tips"])
            if r.get("side") and ptree:      # the sidewalk of a street bridge lies level with the street. Mapped a step too far out, the scan shows the ground or the trains below it
                sq, sk = ptree.query(c); over = prof["z"][on][sk]; z = np.where((sq < 12) & (over - ground_z(c) > 2.5), over, z)
        else: z = slope_on(ndi.median_filter(z, 9, mode="nearest"), 2.5)
        if r["cls"] in HALF or r["cls"] == "service":
            q_, k_ = ptree.query(c, k=2); w_ = 1 / np.maximum(q_, .05); w_ /= w_.sum(1, keepdims=True); near = q_[:, 0] < 4.5; z = np.where(near, (prof["z"][on][k_] * w_).sum(1), z)
        gz = bed1[np.clip((c[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((c[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]
        low_walk = False
        if r["cls"] not in HALF and r["cls"] != "service" and r["cls"] not in RAIL and not r.get("cut"):
            # a walkway beside a street shares its height; where it lies on the land it is an ordinary path
            q_, k_ = alltree.query(c); side = beside_street(c, z, q_, k_) & ~spans.on_floor(level_, c, z); z = np.where(side, prof["z"][k_], z); up = ndi.binary_dilation(ndi.binary_closing(np.pad(z - gz > .9, 4), iterations=3)[4:-4], iterations=2)
            if not up.any() and ln in mapped and not side.any() and None not in r["tips"] and np.max(z - gz) > .35:
                o = np.arange(-1.5, 1.6, .5)
                low_walk = spans.low_walk(S(raw_, c[:, :1] + nx[:, None] * o, c[:, 1:2] + ny[:, None] * o), z, gz)
            if not up.all() and not low_walk:
                cutp = np.flatnonzero(np.diff(up.astype(int))) + 1; ks = [0, *cutp, n - 1]
                for a, b in zip(ks, ks[1:]):
                    if t[b] - t[a] < 1: continue
                    piece = dict(r, g=shapely.ops.substring(ln, t[a], t[b]), cut=True, tips=[r["tips"][0] if a == 0 else float(z[a]), r["tips"][1] if b == n - 1 else float(z[b])])
                    if up[(a + b) // 2]: queue.append(piece)
                    else: (bikes if r["cls"] == "cycleway" else paths).append(piece)
                continue
        elif r.get("cut"): q_, k_ = alltree.query(c); side = beside_street(c, z, q_, k_) & ~spans.on_floor(level_, c, z); z = np.where(side, prof["z"][k_], z)
        if way:
            step = ln.length / (n - 1)
            z = track(np.asarray(gz, float), z[:, None], step, .2, r["tips"])       # one smooth line again after the parts beside streets
            if r["cls"] in ON_FOOT and not r.get("side") and not side.any() and None not in r["tips"] and n >= 5:
                z = spans.crown(z, across(c, nx, ny), step)
        flat = np.isin(on[ptree.query(c[1:-1] if n > 2 else c)[1]], prof["flat"]).mean() > .5 if r["cls"] in HALF or r["cls"] == "service" else np.max(z - gz) < 1.2 or ln.length < 4
        if flat and not low_walk: # not a real deck in the LiDAR: treat as ground
            tgt = streets if r["cls"] in HALF else alleys if r["cls"] == "service" else bikes if r["cls"] == "cycleway" else paths if r["cls"] not in RAIL else None
            if tgt is not None: r.setdefault("link", False); tgt.append(r)
            else: rails.append(ln)
            continue
        if r["cls"] in HALF:                          # measure the real deck edge from LiDAR
            hw = []
            for sgn in (1, -1):
                e = np.arange(2, 17, .5); zz = S(dsm, c[:, :1] + sgn * nx[:, None] * e, c[:, 1:2] + sgn * ny[:, None] * e)
                bad = np.abs(zz - z[:, None]) > 1.6; near = bad[:, :22]; f = min(np.median(np.where(near.any(1), e[near.argmax(1)], 13)), 11)
                if f == 11: bad = ndi.binary_opening(bad, np.ones((1, 4))); f = max(f, min(np.median(np.where(bad.any(1), e[bad.argmax(1)], 11)), 14))      # a wide one: look past lamps and trusses for its real edge, but not where another deck lies beside it
                side = shapely.offset_curve(ln, sgn * 6).buffer(5.5, cap_style="flat"); out = [ln.distance(p) for p in portals if side.contains(p)]; hw.append(min(f, max(float(np.median(out)), 3)) if out else f)
            r["w"] = float(np.clip(min(hw), 3, 9)); r["hw"] = [float(hw[0]), float(hw[1])]
            q = shapely.union_all([ln.buffer(r["hw"][0], cap_style="flat", single_sided=True), ln.buffer(-r["hw"][1], cap_style="flat", single_sided=True)])
        else: q = ln.buffer(max(r["w"], 1.6) + (.9 if r["cls"] == "subway" else .3), cap_style="flat")
        if way: [met.setdefault(spans.spot(c[e]), (float(z[e]), r)) for e in (0, -1)]
        r["z"] = z; r["c"] = c; decks.append(r); deckpoly.append((q, r["cls"]))
        if r["cls"] in HALF and shine is not None:
            for g in decking.unmapped(r, walked_, S, shine, raw_): walked_.append(g); queue.append(dict(g=g, w=1.2, cls="footway", name=None, ow=False, surf=None, side=True, seen=True, tips=[float(np.interp(ln.project(Point(g.coords[k])), t, z)) for k in (0, -1)])); print("a sidewalk on a bridge that only the scan shows:", tuple(round(v) for v in g.centroid.coords[0]), round(g.length), "m")
        heights_of(r)
    del bed1, shine
    built = common.built().buffer(6); road_lines = shapely.union_all([r["g"] for r in streets]); shapely.prepare(road_lines)
    # a walkway that ends in mid-air is one we do not know well enough: leave it out
    brought = [shapely.Polygon(q) for q in json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text()).get("_models", {}).get("no_decks", [])]
    allp = np.vstack([d["c"] for d in decks]); own = np.concatenate([[i] * len(d["z"]) for i, d in enumerate(decks)]); az = np.concatenate([d["z"] for d in decks]); near_ = cKDTree(allp); lost = set()
    ocean = areal(seawall.tidal(water).intersection(EXT)); shapely.prepare(ocean); afloat = lambda i, q: ocean.contains(q.buffer(4)) and not any(own[j] != i for j in near_.query_ball_point((q.x, q.y), 4))      # only areas: the tide line can leave bare lines in the water, and such a collection has no outline
    for i, d in enumerate(decks):
        if d["cls"] in HALF or d["cls"] == "service" or d["cls"] in RAIL: continue
        if afloat(i, Point(d["c"][0])) and afloat(i, Point(d["c"][-1])): lost.add(i); continue      # a piece of footbridge out in the water that leads nowhere
        if d.get("seen"): continue
        if d["z"].min() < CFG["sea_level"] + .5 or built.intersection(d["g"]).length > d["g"].length / 4: lost.add(i); continue        # a gangway the scan could not see, or a walkway that a landmark model brings itself. One that only passes over a model's ground stays
        if any(q.covers(shapely.LineString(d["c"])) for q in brought): lost.add(i); continue      # a hand-made model has its own walkway here
        far_ = [ground_at(Point(p)) for p in d["c"]]; over = [shapely.Point(p).distance(road_lines) < 3 for p in d["c"]]
        if min((z - f for z, f, o in zip(d["z"], far_, over) if o), default=9) < 2.2: lost.add(i); continue      # nobody could drive below it: the map joins two things here that do not belong together
        if np.median(d["z"] - far_) > 13 and np.median(ptree.query(d["c"])[0]) > 25: lost.add(i); continue        # nobody walks that high except beside a street bridge: that was a roof
        for k in (0, -1):
            p = Point(d["c"][k]); h = d["z"][k] - ground_at(p)
            if h > 3 and not roofs.contains(p) and not any(own[j] != i and abs(az[j] - d["z"][k]) < 3 for j in near_.query_ball_point(d["c"][k], 9)) and not (steps_ is not None and len(steps_.query(p.buffer(2), "intersects"))) and not any(abs(prof["z"][j] - d["z"][k]) < 2.5 for j in alltree.query_ball_point(d["c"][k], 14)): lost.add(i)
    print("walkways left out, in mid-air or replaced by a model:", [tuple(int(v) for v in decks[i]["c"][0]) for i in lost]); gone = [decks[i] for i in lost]; decks[:] = [d for i, d in enumerate(decks) if i not in lost]; deckpoly[:] = [d for i, d in enumerate(deckpoly) if i not in lost]
    # What the scan loses below trees is not lost where both its ends lie on walkways that stay: it goes from one to the other. And a path that begins on a walkway climbs up to it.
    # Only where the land is a little low there: more than 2 m are stairs or something else that we do not know, and over water the "path" is a dock
    kept = [d for d in decks if d["cls"] in ON_FOOT]; on_deck = lambda p, most: min(((d["g"].distance(p), float(np.interp(d["g"].project(p), np.linspace(0, d["g"].length, len(d["z"])), d["z"]))) for d in kept if d["g"].distance(p) < most), default=(0, None))[1]
    def back(r, z): r["z"] = np.asarray(z, float); decks.append(r); deckpoly.append((r["g"].buffer(max(r["w"], 1.6) + .3, cap_style="flat"), r["cls"])); kept.append(r)
    again = []
    for r in gone:
        ends_z = [on_deck(Point(r["g"].coords[k]), .5) for k in (0, -1)]
        if r["cls"] not in ON_FOOT or None in ends_z or built.intersects(r["g"]) or abs(ends_z[0] - ends_z[1]) > .16 * r["g"].length: continue
        c = r["c"]; d = np.gradient(c, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]; back(r, looks(c, -d[:, 1], d[:, 0], .16, r["g"].length / (len(c) - 1), ends_z)); r["tips"] = ends_z; again.append((round(c[0][0]), round(c[0][1])))
    climbs = []; not_here = shapely.union_all([*(q.buffer(3) for q in brought), built, *(q for q, cls in deckpoly if cls in HALF or cls in RAIL)]); shapely.prepare(not_here)       # a model's own walkways, and what lies below streets and railways on several levels
    for list_ in (paths, bikes):
        for r in list(list_):
            for k in (0, -1):
                p = Point(r["g"].coords[k]); top_ = on_deck(p, .1) if r["g"].length > 2 else None
                if top_ is None or not .35 < top_ - ground_at(p) < 2 or ocean.intersects(r["g"].intersection(p.buffer(25))) or steps_ is not None and len(steps_.query(p.buffer(2), "intersects")) or roofs.contains(p) or not_here.intersects(r["g"].intersection(p.buffer(12))): continue
                g = r["g"] if k == 0 else r["g"].reverse(); s_ = np.arange(0, g.length + .01, .5); c = shapely.get_coordinates(shapely.line_interpolate_point(g, s_)); room = top_ - ground_z(c)
                meets = next((float(a) for steep in (.08, .12, .16, .2) for a, q in zip(s_, room - steep * s_) if q < .05 and a <= 20), None)
                if meets is None or meets < 1: continue
                n = max(3, int(meets / 1.5) + 1); ramp = shapely.ops.substring(g, 0, meets); c = shapely.get_coordinates(shapely.line_interpolate_point(ramp, np.linspace(0, ramp.length, n))); foot = float(ground_z(c[-1:])[0])
                back(dict(r, g=ramp, c=c, w=1.2, tips=[top_, foot], cut=True, seen=True, ow=False, surf=None), np.linspace(top_, foot, n)); climbs.append((round(p.x), round(p.y), round(top_ - foot, 1), round(meets)))
                rest = shapely.ops.substring(g, meets, g.length); list_[:] = [q for q in list_ if q is not r]
                if rest.length < 1: break
                r = dict(r, g=rest if k == 0 else rest.reverse()); list_.append(r)
    if again or climbs: print("walkways found again between two others:", again, "paths that climb up to a walkway:", climbs)
    if gone or climbs:        # and its height goes with it: a scrap that the scan had at the top of a tree pulled the end of the bridge beside it 10 m up
        was = burn([r["g"].buffer(r.get("w", 1.2) + 3) for r in [*gone, *decks[len(decks) - len(climbs):]]], 1.0) > 0; best[was] = 9; deck[was] = np.nan; was = shapely.union_all([r["g"].buffer(r.get("w", 1.2) + 3) for r in [*gone, *decks[len(decks) - len(climbs):]]])
        for r in decks:
            if r["g"].distance(was) < 16: heights_of(r)
    # stairs from a walkway down to the street
    ends_ = cKDTree(np.vstack([d["c"] for d in decks if d["cls"] not in RAIL])); ez = np.concatenate([d["z"] for d in decks if d["cls"] not in RAIL])
    flights, cut_by, ramps = [], {}, []
    for ln in stairs:
        if ln.length < 2: continue
        n = max(2, int(ln.length)); t = np.linspace(0, ln.length, n); c = np.array([ln.interpolate(a).coords[0] for a in t]); opts = []
        for k in (0, -1):
            p = Point(ln.coords[k]); g_ = ground_at(p); near_top = {round(float(ez[j]), 1) for j in ends_.query_ball_point((p.x, p.y), 2.5) if ez[j] > g_ + 1.2}; opts.append([(g_, 0)] + [(z, 1) for z in near_top])
        # the foot of a flight often lies right below another walkway: of all ways to join decks and ground, the scan shows which one is there
        top = np.percentile(S(dsm, c[:, :1] + near2[:, 0], c[:, 1:2] + near2[:, 1]), 30, axis=1); over = deck[np.clip((c[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((c[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]; best_ = None
        for a, up_a in opts[0]:
            for b, up_b in opts[1]:
                if up_a + up_b == 0 or abs(a - b) < .5 or abs(a - b) / ln.length > 1.1: continue
                z = a + (b - a) * t / ln.length; off = top - z; seen_ = ~((np.abs(over - top) < .8) & (off > 1)); cost = float(np.minimum(np.where(off > 0, off * .7, -off), 3)[seen_].mean()) if seen_.sum() > 2 else 1.5      # a deck above hides the flight, a tree may, nothing can lie below it
                if best_ is None or cost < best_[0]: best_ = cost, a, b
        if best_ is None: continue
        _, a, b = best_; z = a + (b - a) * t / ln.length; under_ = bool((over - z > 1.5).any()); flights.append([int(under_), round(a, 2), round(b, 2)] + [round(v, 1) for p in ln.simplify(.15).coords for v in p[:2]])
        beside_ = [r for r in folded if len(zigzag.bends(r["g"], ln)) > 1]
        if beside_: flights.pop(); cut_by[id(beside_[0])] = (ln, round(a, 2), round(b, 2), 2.4); continue      # it cuts across the bends of a folded ramp: built together with it
        if under_: continue                                 # it begins below another deck. Decks have one height at each place, so step 21 alone builds this one
        z = a + (b - a) * t / ln.length; r = dict(g=ln, w=1.2, cls="steps", name=None, z=z, c=c); decks.append(r); q = ln.buffer(1.4, cap_style="flat"); deckpoly.append((q, "steps")); x0, y0, x1, y1 = q.bounds
        for j in range(int(y0 + OY - Y0) - 1, int(y1 + OY - Y0) + 2):
            for i in range(int(x0 + OX - X0) - 1, int(x1 + OX - X0) + 2):
                p = Point(i + .5 + X0 - OX, j + .5 + Y0 - OY)
                if 0 <= j < H // 2 and 0 <= i < W // 2 and ln.distance(p) < 2.2 and np.isnan(deck[j, i]): deck[j, i] = np.interp(ln.project(p), t, z)
    for r in folded:
        st = cut_by.get(id(r)); z_ = []
        for p in (Point(r["g"].coords[0]), Point(r["g"].coords[-1])):
            tops = [float(ez[j]) for j in ends_.query_ball_point((p.x, p.y), 2.5) if ez[j] > ground_at(p) + 1.2]; z_.append(next((st[1 + k] for k in (0, 1) if st and Point(st[0].coords[-k]).distance(p) < 2.5), max(tops, default=ground_at(p))))
        q = zigzag.build(r["g"], *z_, 2., st, lambda x, y: ground_at(Point(x, y))); ramps.append(dict(plates=q["plates"], rails=q["rails"])); flights += [[2, round(a, 2), round(b, 2)] + [round(v, 1) for p in ln.coords for v in p[:2]] for ln, a, b in q["flights"]]
    (CACHE / "ramps.json").write_text(json.dumps(ramps))
    (CACHE / "flights.json").write_text(json.dumps(flights)); print("stairs from a walkway in the air:", len(flights), [(int(f[3]), int(f[4]), f[1], f[2], ["", "from below a deck", "beside a folded ramp"][f[0]]) for f in flights])      # step 21 lays steps on them
    miss = np.isnan(deck); near = ndi.distance_transform_edt(miss, return_distances=False, return_indices=True); far = ndi.distance_transform_edt(miss) > 6; full = deck[tuple(near)]
    # past its end a deck carries on along the street's own profile, so that it never hangs over a falling road
    j, i = np.nonzero(miss & ~far); q_, k_ = alltree.query(np.column_stack([i + .5 + X0 - OX, j + .5 + Y0 - OY]), k=4); fz = full[j, i]; ok_ = (np.abs(prof["z"][k_] - fz[:, None]) < 1) & (q_ < 9); first = ok_.argmax(1); r_ = np.arange(len(j)); full[j, i] = np.where(ok_.any(1), prof["z"][k_[r_, first]], fz)
    deck = np.where(far, np.nan, ndi.median_filter(full, 3)).astype(np.float32)
    ridden = [r for r in decks if r["cls"] in HALF]; decking.widths(ridden, [r for r in decks if r["cls"] == "cycleway" or r["cls"] in ("footway", "path", "pedestrian")])
    # beside a wall or a steep bank the roadway keeps its height, up to its edge. From the finer ground each time, so that this step can run again
    # the floors of underpasses, but for those that a model lays, and the ways that lead to them, which come down between two banks
    below = shapely.multipoints(np.array(json.loads((CACHE / "passages.json").read_text())["floor"]).reshape(-1, 3)[:, :2]); led_ = [g for r in bikes + paths if not below.is_empty and r["g"].distance(below) < 1 for g in shapely.get_parts(r["g"].intersection(below.buffer(14))) if g.distance(below) < 1]
    below = burn(polys(shapely.union_all([below.buffer(1.6), shapely.union_all([g.buffer(1.6) for g in led_]).difference(shapely.union_all([q for q, _ in deckpoly]))]).difference(common.built())), 1.0) > 0
    q4 = np.load(CACHE / "ground.npy").reshape(H // 8, 4, W // 8, 4).mean(axis=(1, 3)); q4, held = hold.streets(q4, np.load(CACHE / "ground.npy", mmap_mode="r"), common.drawn(heights=np.round(q4 * 50) / 50), burn([r["g"].buffer(r["w"] + .5, cap_style="flat") for r in streets], 1.0) > 0, np.where(burn([q for q, _ in deckpoly], 1.0) > 0, deck, np.nan), np.load(CACHE / "sea.npy"), below=below); np.save(CACHE / "ground4.npy", q4.astype(np.float32))
    print("streets beside a drop that keep their height:", len(held), [(m, round(i + X0 - OX), round(j + Y0 - OY), a, b) for m, i, j, a, b in sorted(held, reverse=True)[:30]], flush=True); del q4
    # where a deck comes down to the land, both are drawn at one height: a street meets the roadway, a walkway the land a kerb above it
    low = common.drawn() + np.where(burn([lanes.body(dict(r, w=r["wr"], g=spans.longer(shapely.get_coordinates(r["g"]), 7)), .3) for r in ridden], 1.0) > 0, 0, .13).astype(np.float32); up = deck - low; t = np.clip((np.abs(up) - .15) / .5, 0, 1); deck = low + up * t * t * (3 - 2 * t); del up, t
    small = spans.outlines(decks, ocean)      # footbridges over the water, as the scan shows them
    road_deck = shapely.union_all([small, *[q for q, c in deckpoly if c not in RAIL]]).buffer(.6).buffer(-.6)
    own_decks = [Polygon(q) for q in json.load(open(ROOT / "cities" / CITY / "landmarks.json")).get("_models", {}).get("own_decks", [])]; own_area = shapely.union_all([q.convex_hull for q in own_decks])
    if own_decks: road_deck = road_deck.difference(own_area).union(shapely.union_all(own_decks)).buffer(.02).buffer(-.02)        # a bridge with a model of its own: exactly the outline that the model follows
    # a small gap between a roadway and its walkway is not a hole that somebody would put a railing around
    S1 = lambda ring: deck[np.clip((np.asarray(ring.coords)[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((np.asarray(ring.coords)[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]; level = lambda ring, z=S1: np.ptp(z(ring)) < 1
    closed = lambda area, level=level: shapely.union_all([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 15 or not level(h)]) for p in polys(area)]); road_deck = closed(road_deck)
    ways_on = [r for r in decks if r["cls"] not in RAIL]; on_foot_ = [(r["g"], *r.get("hw", [r["w"] + .3] * 2)) for r in ways_on]; more, past = spans.floor(road_deck, on_foot_, deck, dsm, g1, low, bld, small.buffer(4).intersection(ocean)); road_deck = shapely.union_all([road_deck, more]); spans.land(on_foot_, past, deck, low, [(r["z"][0], r["z"][-1]) for r in ways_on], floor=road_deck); del low
    for r, two in zip(ways_on, past): r["past"] = two
    road_deck = shapely.union_all(polys(road_deck.buffer(.35, join_style="mitre").buffer(-.6, join_style="mitre").buffer(.25, join_style="mitre").simplify(.05))); road_deck = closed(road_deck)      # nor teeth where the two outlines meet, nor a gap that has closed at its mouth
    road_deck = spans.clear_of(road_deck, [g for g, *_ in on_foot_], [p for r in layer("building") for p in polys(r["geometry"])], deck, dsm)
    road_deck = spans.whole(road_deck, decks)
    # beside a street that climbs next to it, a deck ends where that street begins
    onto_ = shapely.union_all([spans.tip(g, e, by + 14, l, r) for (g, l, r), two in zip(on_foot_, past) for e, by in enumerate(two)]); shapely.prepare(onto_)      # the street that goes on from a deck's end does not run beside it
    ZB = prof["z"]; aside = []; middle = STRtree([d["g"] for d in decks if d["cls"] in HALF])
    for r in streets:
        g = r["g"]; m = max(2, int(g.length / 3)); p = np.array([g.interpolate(a).coords[0] for a in np.linspace(0, g.length, m)]); hz = g1[np.clip((p[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((p[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]
        q_, k_ = ptree.query(p); up = ZB[on][k_] - hz; hit = (q_ < 14) & (q_ > .5) & (up > .1) & (up < 3)
        for k in middle.query(g, "crosses"):                    # unless it dives under
            for X in shapely.get_parts(shapely.force_2d(g.intersection(middle.geometries[k]))): d_ = np.hypot(*(p - np.array(X.centroid.coords[0])).T); hit &= (d_ > 12) | (up[d_.argmin()] < 2.2)
        hit[1:] |= hit[:-1].copy(); hit[:-1] |= hit[1:].copy(); hit = spans.alongside(hit, shapely.contains_xy(onto_, *p.T))
        for a in range(m - 1):
            if hit[a] and hit[a + 1]: aside.append(LineString(p[a:a + 2]).buffer(min(r["w"] + .5, max((q_[a] + q_[a + 1]) / 4, .6))))
    if aside: road_deck = shapely.union_all(polys(road_deck.difference(shapely.union_all(aside)).buffer(-.4).buffer(.4)))
    road_deck = lanes.trim_decks(road_deck)
    deck = spans.sills(road_deck, [r["g"].buffer(r["w"]) for r in streets], deck, common.drawn(), g1, middles=[r["g"] for r in streets])      # before the slits: a sill would become one
    before = road_deck; road_deck, deck, rifts, shared = spans.apart(road_deck, [spans.onward(dict(r, past=[k + 1 if k else 0 for k in r["past"]])) for r in ways_on], deck, [r["g"] for r in decks if r["cls"] == "steps"], wide=lambda l: spans.gap(l, deck, g1, raw_), half=[max(l, r) for _, l, r in on_foot_]); rift = before.difference(road_deck)
    rail_deck = shapely.union_all([q for q, c in deckpoly if c in RAIL]).difference(shapely.union_all([road_deck.buffer(UNDER_STREET), *brought]))
    np.save(CACHE / "deck1.npy", deck)
    print("decks", len(decks), "area", round(road_deck.area), round(rail_deck.area), flush=True)

    # --- surface partition ---------------------------------------------------
    sea = ocean
    lakes = [r for r in water if r["class"] in ("lagoon", "lake", "pond", "water", "stream", "river") and r["geometry"].geom_type in ("Polygon", "MultiPolygon") and r["geometry"].area > 60 and r["geometry"].intersects(EXT)]
    lake = shapely.union_all([shapely.make_valid(r["geometry"]) for r in lakes]).difference(sea)
    buf = lambda rs, x=0: shapely.union_all([r["g"].buffer(r["w"] + x, quad_segs=5) for r in rs]) if rs else Polygon()
    wide = lambda rs, x: shapely.union_all([lanes.body(r, x) for r in rs])      # the same on each side of the curbs, which need not be equally far from the mapped line
    pick = lambda rows, cl: shapely.union_all([shapely.make_valid(r["geometry"]) for r in rows if r["class"] in cl and r["geometry"].geom_type in ("Polygon", "MultiPolygon") and r["geometry"].intersects(EXT)])
    listed = kerbs.things(); kerbs.clear(bikes, listed, streets)
    near_by = lanes.sides(streets, walk, [r["g"] for r in bikes])                # each roadway its own lanes and width, and the raised ground between two of them
    kerbs.follow(streets, listed, walk)
    everyst = streets + [dict(r, deck=True, w=r["wr"], of=r) for r in decks if r["cls"] in HALF]
    for r in everyst: lanes.layout(r)
    lanes.straighten(everyst)
    for r in everyst[len(streets):]: r.pop("of").update({k: r[k] for k in ("lay", "shift", "way") if k in r})
    island, inside = lanes.medians(streets, near_by, cross); print("medians", round(island.area), "m2, and left out inside crossings", round(inside.area), "m2")
    road = shapely.union_all([lanes.body(r) for r in streets] + [inside.buffer(.6, join_style="mitre")])
    round_ = road.buffer(4.5, quad_segs=5).buffer(-4.5, quad_segs=5); road = round_.difference(kerbs.strips(round_.difference(road), listed, walk)).union(road)      # kerb returns: rounded corners
    road = seawall.beside(road, streets, seg).buffer(-1.2).buffer(1.2).simplify(.06).union(shapely.union_all(lanes.to_docks())).difference(island)
    # what lies on the bridges: a track for bikes, a sidewalk, and the curbs and barriers beside them
    tracked, walked, dividers = decking.split(road_deck, decks, ridden, [(r["g"], r["w"]) for r in decks if r["cls"] == "service"]); print("on bridges: tracks", round(tracked.area), "m2, sidewalks", round(walked.area), "m2, barriers", round(sum(g.length for k, g in dividers if k == decking.BARRIER)), "m, curbs", round(sum(g.length for k, g in dividers if k == decking.CURB)), "m", flush=True)
    # under the end of a bridge the land carries the roadway on: at kerb height it would stand out of the deck
    hem = common.drawn(water=True); feet = []; ends = []
    for r in decks:
        if r["cls"] not in HALF: continue
        t = np.linspace(0, r["g"].length, len(r["z"])); c = r["c"]; h = hem[np.clip((c[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((c[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]; on_land = np.abs(r["z"] - h) < .5
        v = np.gradient(c[:, :2], axis=0); v /= np.maximum(np.hypot(*v.T), 1e-6)[:, None]; level = np.abs(r["z"] - h) < .13
        for o in (*(-r["hw"][1] * k for k in (.2, .4, .6, .8, 1)), *(r["hw"][0] * k for k in (.2, .4, .6, .8, 1))):      # over its whole width: the wall below its end often stands at an angle
            q = c[:, :2] + np.column_stack([-v[:, 1], v[:, 0]]) * o; level &= np.abs(r["z"] - hem[np.clip((q[:, 1] + OY - Y0).astype(int), 0, H // 2 - 1), np.clip((q[:, 0] + OX - X0).astype(int), 0, W // 2 - 1)]) < .2
        for a in np.nonzero(on_land[1:] | on_land[:-1])[0]:
            g = shapely.ops.substring(r["g"], t[a], t[a + 1]); foot = [g.buffer(s * w, cap_style="flat", single_sided=True) for s, w in ((1, r["hw"][0]), (-1, r["hw"][1])) if g.length > .1]; feet += foot
            if level[a] and level[a + 1]: ends += foot
    # only as far as the land really comes up to the deck: beside a path that dives below the bridge the ground was once taken away over the bridge's whole width, and the sea showed there
    brow = shapely.union_all(feet).buffer(.3).buffer(-.3).intersection(road_deck)      # all of it: no terrace is built below a bridge's end
    if feet: near_ = burn(feet, 1.0) > 0; near_ &= np.abs(deck - hem) < .7; feet = [g.intersection(shapely.union_all(banks.outlines(near_, X0 - OX, Y0 - OY)).buffer(.3)) for g in [shapely.union_all(feet)]]; del near_
    road = shapely.union_all([road, shapely.union_all(feet).buffer(.3).buffer(-.3).intersection(road_deck)]); del hem
    # where the two lie at one height there is only the land: two surfaces in one place flicker
    ends = shapely.union_all(ends).buffer(.3).buffer(-.3).intersection(road_deck).difference(shapely.union_all([own_area.buffer(1), tracked, walked])); ends = shapely.union_all([p for p in polys(ends) if p.area > 6]); road_deck = shapely.union_all(polys(road_deck.difference(ends).buffer(-.2).buffer(.2))); print("roadway under bridge ends", len(feet), "of it without a deck", round(ends.area), "m2")
    road_deck = closed(road_deck.union(road_deck.buffer(.35, join_style="mitre").buffer(-.35, join_style="mitre"))).difference(rift)              # no slit where one piece ends and the next begins
    under = shapely.union_all(feet).intersection(road_deck).buffer(-.15)              # and where the deck lies just above the land, nobody sees the land beneath it
    lay = {}
    lay["road"] = road
    lay["alley"] = buf(alleys).simplify(.05)
    # how wide each path really is, and the low curb between a walk and a bike path, both as the scan shows them
    green = shapely.union_all([pick(use, ("grass", "park", "garden", "recreation_ground", "dog_park", "playground")), pick(land, ("grass", "wood", "forest", "scrub"))])
    low_curbs = widths.measure(bikes, paths, road, green, raw=np.load(CACHE / "dsm_raw.npy", mmap_mode="r")); strips_ = shapely.union_all([r["area"] for r in [*bikes, *paths] if "area" in r]); (CACHE / "curbs.json").write_text(json.dumps([[[round(v, 2) for v in p] for p in l.coords] for l in low_curbs]))
    every_ = [q for r in seg for q in shapely.get_parts(r["geometry"])]; lay["bike"] = ribbons.straight_ends(bikes, every_).simplify(.05)
    core = shapely.union_all([pick(use, ("retail", "commercial")), Polygon([(-650, 330), (900, 900), (1500, 200), (1200, -500), (250, -1300), (-250, -1200), (-800, -250)])])
    # A footway that runs along a street is its sidewalk, of concrete, also where nobody has marked it as one. Paths through grass stay paths.
    beside = buf(streets, 8); shapely.prepare(beside); shapely.prepare(green)
    along = [p for p in paths if p["cls"] == "footway" and p.get("surf") in (None, "paved", "concrete", "unknown") and p["g"].length > 4 and p["g"].intersection(beside).length > .85 * p["g"].length and p["g"].intersection(green).length < .3 * p["g"].length]
    gone = {id(p) for p in along}; print("footways that belong to a sidewalk", len(along), round(sum(p["g"].length for p in along)), "m")
    lay["sidewalk"] = shapely.union_all([shapely.union_all([p["g"].buffer(1.6 if core.intersects(p["g"]) else 1.25) for p in along]), shapely.union_all([g.buffer(1.05) for g in sidewalks]), wide(streets, 3.6).intersection(core), island]).simplify(.05)
    lay["path"] = ribbons.straight_ends([p for p in paths if p["cls"] != "pedestrian" and id(p) not in gone], every_).simplify(.05); del every_
    # Two ways a step apart, such as the two directions of a bike path or a walk beside it, are paved as one: no ribbon and no pointed wedge of something else stays between them.
    lay["bike"], lay["path"], n_ = ribbons.as_one(lay["bike"], lay["path"], lay["sidewalk"], shapely.union_all([lay["road"], lay["alley"]])); print("ribbons between ways, paved", n_, "m2")
    lay["bike"], lay["path"] = stairbanks.divide(lay["bike"], lay["path"], stairbanks.find(seg))
    lay["plaza"] = shapely.union_all([buf([p for p in paths if p["cls"] == "pedestrian"]), pick(use, ("pedestrian", "plaza"))])
    # a plaza is one floor: a path across it is only a line of the map, unless the scan sees another surface there
    squares = plazas.mapped(use); lay["bike"], lay["path"] = plazas.whole(lay["bike"], lay["path"], squares, bikes, paths)
    lay["sand"] = pick(land, ("beach", "sand"))
    lay["turf"] = pick(use, ("pitch", "playground"))
    lay["forest"] = pick(land, ("wood", "forest", "scrub"))
    lay["grass"] = shapely.union_all([pick(use, ("grass", "park", "garden", "golf_course", "recreation_ground", "dog_park", "village_green", "allotments", "flowerbed")), pick(land, ("grass", "scrub", "wetland"))])
    # Lawns and woods that the open map leaves out, drawn by hand in city.json after the laser scan. What the map does have there stays on top.
    for k, rings in CFG.get("drawn", {}).items(): lay[k] = lay[k].union(shapely.union_all([Polygon(q) for q in rings]))
    # the map draws a building site up to the street, but its fence leaves the sidewalk open
    # and works inside a park are over some day: there the park stays, as everybody knows it
    site = pick(use, ("construction", "brownfield")); site = site.difference(shapely.union_all([g for g in ALL(pick(use, ("park",))) if g.intersects(site) and g.contains(site.intersection(g.buffer(20)).buffer(-2))])); kept = site.intersection(buf(streets, 8.5)); lay["sidewalk"] = lay["sidewalk"].union(kept)
    own_track = common.built(); rails = [l for g in rails for l in lines(g.difference(own_track))]        # a model that lays its own ground there, such as a cutting, brings the track too
    lay["gravel"] = shapely.union_all([shapely.union_all([g.buffer(2.3) for g in rails]), pick(use, ("railway",)), site.difference(kept)])
    lay["grass_mapped"] = lay["grass"]
    resi = pick(use, ("residential",)).difference(core)
    lay["grass"] = lay["grass"].union(shapely.union_all([resi, wide([r for r in streets if r["cls"] == "residential"], 3.4).difference(core)]))
    # Outside the dense city, land that nobody has mapped is more often a verge than a pavement, except right beside buildings and in yards.
    if CFG.get("verges"): lay["grass"] = lay["grass"].union(shapely.union_all([Polygon(q) for q in CFG["verges"]]).difference(shapely.union_all([bld.buffer(12), pick(use, ("retail", "commercial", "industrial", "quarry", "parking")), pick(infra, ("parking", "parking_space"))])))
    # and at the foot of such land the water has washed the soil off the stones
    if CFG.get("verges"): lay["gravel"] = lay["gravel"].union(shapely.union_all([Polygon(q) for q in CFG["verges"]]).intersection(sea.buffer(14)).difference(shapely.union_all([lay["grass_mapped"], lay["forest"], lay["turf"], lay["sand"], lay["plaza"]])))
    # Nobody mows a lawn between a shop window and the street.
    doorstep = shopfloor.doorsteps(bld, streets).difference(lay["grass_mapped"]); print("paved before shops, not grass", round(lay["grass"].intersection(doorstep).area), "m2"); lay["grass"] = lay["grass"].difference(doorstep)
    # Under closed treetops lies forest floor, also where the map calls the whole park a lawn.
    shade = woods.closed(np.asarray(dsm).reshape(H // 2, 2, W // 2, 2).max(axis=(1, 3)) - ground, X0 - OX, Y0 - OY).intersection(lay["grass"].difference(resi.union(bld.buffer(3)))); print("forest floor under closed treetops", round(shade.area), "m2"); lay["forest"] = lay["forest"].union(shapely.union_all([p for p in polys(shade.buffer(-1).buffer(1)) if p.area > 300]))
    lay.pop("grass_mapped", None)
    spans.fords(lakes, paths + bikes, shapely.union_all([road_deck, pick(infra, ("pier", "boardwalk")), common.built()]))
    print("banks of earth, metres, and sharp corners before and after:", *ponds.soften(lakes, shapely.union_all([bld, road_deck, sea, common.built().buffer(3), pick(infra, ("pier", "boardwalk")), buf(paths), *(g.buffer(2) for g in stairs), *(lay[k] for k in ("road", "alley", "bike", "sidewalk", "path", "plaza"))])), flush=True)
    lake = shapely.union_all([shapely.make_valid(r["geometry"]) for r in lakes]).difference(sea)
    wet = areal(shapely.union_all([sea, lake]))
    dry = EXT.difference(wet)
    # What is too steep to be paved, and mapped as nothing, is planted. Where it is as steep as a wall, a footpath gives way too, but not a stair, nor the top of a quay, where the sea floor begins.
    # Where the scan has a sharp edge between two levels, the upper one ends at a wall instead.
    del dsm, ground      # a gigabyte that nothing below needs
    g1 = np.load(CACHE / "ground.npy", mmap_mode="r")
    # Outside the dense city, what is left between the buildings is old asphalt, not the pale slabs of a plaza: car parks, lots of shops, yards of works and terminals. Heaps in such a yard are bare, other slopes are planted. A strip beside the streets stays, so that they keep their kerbs.
    yards_ = Polygon()
    if CFG.get("yards"):
        yard = shapely.union_all([Polygon(q) for q in CFG["yards"]]).difference(shapely.union_all([bld.buffer(2), buf(streets, 2), wet, *lay.values()])); slope = banks.steep(g1, X0 - OX, Y0 - OY, burn([yard], 1.0) > 0).intersection(yard); works = pick(use, ("industrial", "port", "depot"))
        print("yards", round(yard.area), "m2, slopes in them", round(slope.area), "m2, of these heaps in works", round(slope.intersection(works).area)); lay["gravel"] = lay["gravel"].union(slope.intersection(works)); lay["grass"] = lay["grass"].union(slope.difference(works)); lay["alley"] = lay["alley"].union(yard.difference(slope))
        # Between such a yard and the water lies no asphalt but stones, away from houses, streets and wharves
        stones = shapely.union_all([p for p in polys(yard.difference(slope).intersection(sea.buffer(10)).difference(shapely.union_all([works, bld.buffer(12), buf(streets, 10)]))) if p.area > 40])
        yards_ = yard.difference(shapely.union_all([slope, works, stones])); lay["alley"] = lay["alley"].difference(stones); lay["gravel"] = lay["gravel"].union(stones); print("stones between yards and the water", round(stones.area), "m2")
    mouths = shapely.union_all([g.boundary.buffer(6) for r in seg if r["subtype"] == "road" for k, g in split(r) if k == "tunnel"])      # a road into a tunnel ends at the wall, it does not climb it
    coarse = lambda low: np.round((np.load(CACHE / "ground4.npy") + (low - g1).reshape(H // 8, 4, W // 8, 4).mean(axis=(1, 3))) * 50) / 50
    ways_ = shapely.union_all([lay["road"], lay["bike"], brow]); wet_ = wet.buffer(3); hole_ = common.built()
    through = [q for r in seg if r["subtype"] == "road" and r["class"] != "steps" and r["geometry"].intersects(EXT) for k, g in split(r) if k == "ground" for q in shapely.get_parts(g.difference(mouths)) if q.length > 2]      # what people follow
    over_ = burn([road_deck], 1.0) > 0; floor_ = np.where(ndi.binary_dilation(over_, np.ones((3, 3))), deck - .13, np.nan).astype(np.float32)      # the bridges, as high as the land would be there: a sidewalk lies a curb above it
    f_ = ROOT / "cities" / CITY / "models" / "outdoor-stairs.json"; outdoor = [(LineString(np.reshape(r[2:], (-1, 2))), r[1] / 2) for r in json.loads(f_.read_text())["flights"]] if f_.exists() else []
    broad = [(l, w) for l, w in outdoor if w > 1.6]      # as wide as step 21 measured them last time
    retained = [l for r in infra if r["class"] == "retaining_wall" for l in lines(r["geometry"]) if EXT.covers(l) and l.dwithin(sea, terraces.DEPTH)]
    step, high, cut = terraces.build(np.asarray(g1, np.float32), np.load(CACHE / "dsm_raw.npy", mmap_mode="r"), (burn([ways_, wet_, lay["sand"], hole_], 1.0) > 0) | ndi.binary_dilation(bluffs.cells(), iterations=3), burn(polys(bld), 1.0) > 0, [g for g in (r["g"].difference(mouths) for r in alleys + paths + bikes) if not g.is_empty] + stairs,
                                      shapely.union_all([shapely.make_valid(q) for q in (ways_.buffer(.1), wet_, hole_.buffer(1), road_deck.buffer(.5), rail_deck.buffer(.5), own_area)], grid_size=.01), lambda low: common.drawn(heights=coarse(low)), through, burn(polys(wet), 1.0) > 0,
                                      [shapely.Point(p) for r in seg if r["subtype"] == "road" for k, g in split(r) if k == "tunnel" for q in shapely.get_parts(g) if q.geom_type == "LineString" for p in (q.coords[0], q.coords[-1])], decks=road_deck, floor=floor_, flights=broad, mapped=retained, cycleways=[r["g"] for r in bikes])
    next_ = deck[tuple(ndi.distance_transform_edt(~over_, return_distances=False, return_indices=True))] if over_.any() else deck      # the height of the deck next to each place
    on_ = np.isfinite(high) & ~over_ & (~(burn([road_deck.buffer(1), rail_deck.buffer(1)], 1.0) > 0) | (np.abs(high - next_) < spans.SEAM) & ~(burn([rail_deck.buffer(1)], 1.0) > 0)); del over_, next_; raised = lambda: np.where(on_, np.round((high + .13) * 50) / 50, deck).astype(np.float32); deck = raised()      # everything beside a roadway lies a curb above the land, lanes too
    # The land that drops away behind a terrace pulled the street and the sidewalk beside it down with it, by up to 1.6 m. Ground that a model lays needs no height here: an underpass
    # and the street above its walls wanted two heights at once, and the land under both was thrown up and down.
    low4 = coarse(cut); low4, held = hold.streets(low4, g1, common.drawn(heights=low4), burn([lay["road"]], 1.0) > 0, deck, np.load(CACHE / "sea.npy"), walk=burn([shapely.union_all([lay[k] for k in ("alley", "bike", "sidewalk", "path", "plaza")]).difference(common.built())], 1.0) > 0, below=below); np.save(CACHE / "ground4_low.npy", low4.astype(np.float32)); terraces.meet(step, high, terraces.beside(common.drawn(heights=np.round(low4 * 50) / 50), high, floor_), X0 - OX, Y0 - OY, exact=True); deck = terraces.margin(raised(), step, shapely.union_all([road_deck, rail_deck])); np.save(CACHE / "deck1.npy", deck); del on_, high, raised, floor_      # and the terraces go by the land as it is now
    print("ways beside a terrace that keep their height:", len(held), [(m, round(i + X0 - OX), round(j + Y0 - OY), a, b) for m, i, j, a, b in sorted(held, reverse=True)[:30]], flush=True); del low4; np.save(CACHE / "ground_low.npy", cut); g1 = cut
    at_ = (g1, X0 - OX, Y0 - OY); free_ = burn([*lay.values(), wet, common.built(), step.buffer(1)], 1.0) == 0; bank = banks.steep(*at_, free_); bank = shapely.union_all([bank, banks.steep(*at_, free_ & (burn([by_quays(wet)], 1.0) > 0), banks.LEAN)], grid_size=.01)
    sheer = banks.steep(*at_, burn([lay[k] for k in ("road", "alley", "bike", "sand", "turf", "gravel", "forest")] + [g.buffer(3) for g in stairs] + [wet.buffer(5), common.built(), road_deck, step.buffer(1)], 1.0) == 0, banks.SHEER)
    print("planted banks", round(bank.area), "m2, and on footpaths as steep as a wall", {k: round(lay[k].intersection(sheer).area) for k in ("sidewalk", "path", "plaza")}, [(round(p.centroid.x), round(p.centroid.y), round(p.area)) for p in sorted(polys(sheer.intersection(shapely.union_all([lay["sidewalk"], lay["path"], lay["plaza"]]))), key=lambda p: -p.area)[:40]])
    for k in ("sidewalk", "path", "plaza"): lay[k] = lay[k].difference(sheer)
    # A sidewalk that fills the gap between two streets at different heights lies on top of what is mapped there, a wood for example.
    bent = banks.steep(*at_, burn([lay["sidewalk"]], 1.0) & (burn([lay[k] for k in ("road", "alley", "bike")] + [g.buffer(3) for g in stairs] + [wet.buffer(5), common.built(), road_deck, step.buffer(1)], 1.0) == 0), banks.WALK)
    print("sidewalks bent between two streets", round(lay["sidewalk"].intersection(bent).area), "m2", [(round(p.centroid.x), round(p.centroid.y), round(p.area)) for p in polys(bent)]); lay["sidewalk"] = lay["sidewalk"].difference(bent); sheer = sheer.union(bent)
    # Nor does a plaza bend up to the street above it: only the part that somebody can stand on is paved.
    bent = banks.steep(*at_, burn([lay["plaza"]], 1.0) & (burn([lay[k] for k in ("road", "alley", "bike", "path", "sidewalk")] + [g.buffer(3) for g in stairs] + [wet.buffer(5), common.built(), road_deck, step.buffer(1)], 1.0) == 0), banks.PLAZA)
    print("plazas bent up a slope", round(lay["plaza"].intersection(bent).area), "m2", [(round(p.centroid.x), round(p.centroid.y), round(p.area)) for p in polys(bent)]); lay["plaza"] = lay["plaza"].difference(bent); sheer = sheer.union(bent)
    scrap = abutments.scraps(lay["road"], road_deck, deck, common.drawn(name="ground4_low.npy"), [(r["g"], r["w"]) for r in streets + alleys], [r["g"] for r in ridden]); lay["road"] = lay["road"].difference(scrap)      # the end of a street's asphalt below its own bridge
    lay["grass"] = shapely.union_all([lay["grass"], bank, sheer, scrap])
    taken = shapely.union_all([bld.buffer(.5), wet.buffer(2), common.built(), road_deck.buffer(1), rail_deck.buffer(1), step.buffer(1), *(shapely.make_valid(lay[k]) for k in ("road", "bike", "sidewalk", "alley", "path", "plaza", "sand", "turf", "gravel", "forest", "grass"))])
    green = lawns.found(lay["road"], EXT.difference(taken).union(yards_)); lay["grass"] = lay["grass"].union(green); lay["alley"] = lay["alley"].difference(green.intersection(yards_))        # and where nobody has mapped anything, the scan tells lawn from paving
    order = ["road", "bike", "sidewalk", "alley", "path", "plaza", "sand", "turf", "gravel", "forest", "grass"]
    order += ["paved"]
    lay["paved"] = EXT      # estimate: assume paving wherever the earlier surfaces leave ground unclaimed, even where the scan says nothing
    tb = [(tx, ty) for ty in range(int(Y0 - OY), int(Y1 - OY), 400) for tx in range(int(X0 - OX), int(X1 - OX), 400)]
    clipped = {k: shapely.clip_by_rect(g, -1e6, -1e6, 1e6, 1e6) if k == "paved" else g for k, g in lay.items()}
    tj = []
    for tx, ty in tb:
        q = box(tx, ty, tx + 400, ty + 400)
        tj.append((tx, ty, dry.intersection(q), [(k, clipped[k].intersection(q)) for k in order]))
    with Pool(4) as pool: tiled = pool.map(partition, tj, chunksize=2)
    final = {k: shapely.union_all([t[k] for t in tiled if k in t], grid_size=.01) for k in order}
    print({k: round(g.area) for k, g in final.items()}, flush=True)
    # landmark models that bring their own ground (tools/built.mjs lists their outlines) replace what the map has there
    hole = common.built()
    if not hole.is_empty: print("built ground", round(hole.area), "m2"); final = {k: g.difference(hole) for k, g in final.items()}; tiled = [{k: g.difference(hole) for k, g in t.items()} if hole.intersects(box(tx, ty, tx + 400, ty + 400)) else t for (tx, ty), t in zip(tb, tiled)]
    # places where somebody has looked at the paving get their own surfaces; `final` keeps the plain ones, which other steps read
    paving = Paving(sea, dry, hole, bld, streets, bikes, final["road"], cross, final["path"], final["plaza"]); seawall.foreshore(final["sand"], water, road_deck, shapely.union_all([final[k] for k in ("road", "bike", "sidewalk", "alley", "path", "plaza", "paved") if k in final])); seawall.pave(paving, seg, final)
    paving.riding = final["bike"]
    trod = shapely.union_all([*[final[k] for k in ("path", "bike", "sidewalk", "plaza")], paving.paved], grid_size=.01); seats = benches.off_roads(benches.place(wet, trod, bld, final["road"]), shapely.union_all([final["road"], final["bike"], final["alley"], *[q[1] for q in paving.lay if q[0] in ("road", "bike", "alley")]]), shapely.union_all([wet, bld], grid_size=.01))
    pads = shapely.union_all([s for *_, s in seats if s is not None]).difference(trod).difference(wet)
    curbs = [q for k, q, _ in paving.lay if k == "slab"]
    paving.put("slab", pads, ("grass", "forest", "gravel", "sand", "turf", "paved"))
    if curbs: pads = pads.difference(shapely.union_all(curbs))      # only benches own the slabs we may give back
    paving.links(paths); paving.held, paving.banks = promenade.seat_walls(paving, through, final["grass"])
    # Steps climb the same bank. Keep its height profile, open only the wall and its strip of paving.
    paving.walls = promenade.at_stairs(paving.banks, outdoor)
    paving.lay.insert(0, ("band", shapely.union_all([l.buffer(.23, cap_style="flat") for l in paving.walls]), (*WALKS, "bike", "turf")))
    paving.props = [q for q in paving.props if q[0] not in (PROP["rock_small"], PROP["tall_grass"]) or not road_deck.contains(Point(q[1], q[2]))]      # nothing is planted on a bridge, nor in its shade
    paving.shores(final["alley"]); paving.natural(seawall.natural(), final["sand"]); paving.reeds(lake); paving.put("alley", car_parks(alleys), ("paved",))
    bare = on_paving(tiled, paving.lay); [paving.put(n, a.intersection(bare), ("path",)) for n, a, takes in list(paving.lay) if takes == ("paved",)]      # such a path is what lies around it: also asphalt or gravel, not slabs in the middle of them
    paving.put("paved", bare, ("path",)); print("footpaths that only cross paved ground", round(bare.area), "m2", flush=True); paving.stones(seg, bikes, paths)
    for name, area in plazas.floors(squares): paving.put(name, area, ("plaza",))
    tiled = [paving.cut(dict(t), box(tx, ty, tx + 400, ty + 400)) for (tx, ty), t in zip(tb, tiled)]; del paving.rounded
    with Pool(4, strips.ready, (city_layer("trees"),)) as pool: done = pool.map(strips.close, tiled, chunksize=2)
    tiled = [t for t, _ in done]; moves = [m for _, l in done for m in l]; tiled, scraps = strips.crumbs(tiled); print("scraps of paving that belong to what lies around them", len(scraps), "pieces", round(sum(p.area for *_, p in scraps)), "m2", flush=True); moves += scraps; final = strips.everywhere(final, moves); print("strips between two paved surfaces", len(moves), "in all", round(sum(p.area for *_, p in moves)), "m2", flush=True); del done, moves
    print("paved places", len(paving.areas), "pieces of edge", len(paving.props), "fans", len(paving.fans), flush=True)
    pl = shapely.union_all([r["geometry"].buffer(1.3) if r["geometry"].geom_type.endswith("LineString") else shapely.make_valid(r["geometry"]) for r in infra if (r["class"] in ("pier", "boardwalk") or dict(r["source_tags"] or []).get("man_made") == "pier") and r["geometry"].intersects(lake)]).intersection(lake)
    ways = ROOT / "cities" / CITY / "models/gangways.json"; ways = json.loads(ways.read_text())["ways"] if ways.exists() else []      # a gangway is not a dock: the flat docks end where it comes down
    found = seawall.docks(planks.seen(sea, planks.flats())); pier, piles = planks.together(found, planks.mapped(sea), shapely.union_all(list(final.values()), grid_size=.01), ways, planks.roofs()); wharf = shapely.union_all([g for g, _ in piles])
    print("floating docks", len(pier), "piers on piles", len(piles), flush=True); pier = shapely.union_all([*pier, pl]).difference(seawall.stone().buffer(1))
    pier = shapely.union_all(polys(pier.intersection(wet).difference(road_deck).difference(hole))).simplify(.1)
    pier = shapely.union_all([g for g in seawall.lasting(polys(pier)) if g.area > 40 or hole.distance(g) > .3])      # no slivers of the mapped dock beside one that a model builds
    shapely.prepare(pier); paving.props = [q for q in paving.props if q[0] not in (PROP["rock"], PROP["riprap"], PROP["rock_small"]) or not pier.dwithin(Point(q[1], q[2]), 1)]      # no boulder comes up through a dock

    # at the end of a bridge the land may lie as high as the deck or a little higher: the deck is what one walks on, so no lawn comes up through it
    low_ = common.drawn(name="ground4_low.npy"); up_ = ndi.binary_dilation((burn([road_deck], 1.0) > 0) & (low_ > deck - .16) & (low_ < deck + 1), np.ones((3, 3))) & (low_ > deck - .6); up_ = shapely.union_all([shapely.make_valid(p) for p in banks.outlines(up_, X0 - OX, Y0 - OY)]).intersection(road_deck.buffer(-.15)); under = under.union(up_); print("land that came up through bridge ends", round(up_.area), "m2", flush=True); del low_, up_

    # what lies on the terraces, and the wall and parapet at their edge; the land carries on a little way under them, so that no slit is left
    paved = {(tx, ty): [(MAT[k], g.intersection(step)) for k, g in t.items() if g.intersects(step)] for (tx, ty), t in zip(tb, tiled)}; seam = spans.seam(road_deck, step, deck); road_deck = shapely.union_all([road_deck, seam, step]); under = under.union(step.buffer(-.3))
    rim = terraces.rim(step, deck, common.drawn(name="ground4_low.npy"), through).difference(seam.buffer(.25)); print("walls and parapets of the terraces", round(rim.length), "m", flush=True)

    # --- tiles -------------------------------------------------------------------
    jobs = [(tx, ty, [(MAT[k], g.difference(under)) for k, g in t.items()]) for (tx, ty), t in zip(tb, tiled)]
    with Pool(4) as pool: tiles = pool.map(cut_tile, jobs, chunksize=2)
    print("tiles", len(tiles), "verts", sum(len(v) for t in tiles for v, _ in t[3].values()), "tris", sum(len(i) for t in tiles for _, i in t[3].values()), flush=True)

    # --- kerbs, shoreline ----------------------------------------------------
    low = shapely.union_all([final["road"], final["alley"]], grid_size=.01)
    def lines(g): return [l for l in ALL(shapely.line_merge(g)) if l.geom_type == "LineString" and l.length > .3]
    kerb = lines(final["road"].boundary.difference(shapely.union_all([final["alley"], wet]).buffer(.05)).intersection(EXT.buffer(-.1)))
    paving.slants = []; shore = seawall.flush(lines(seawall.kept((shapely.LineString() if wet.is_empty else wet.boundary).intersection(EXT.buffer(-1)), hole, wet)), paving.slants)

    # --- markings ---------------------------------------------------------------
    lights = [r["geometry"] for r in infra if r["class"] == "traffic_signals" and r["geometry"].geom_type == "Point"] + [r["g"] for r in city_layer("signals")]; stops = [r["geometry"] for r in infra if r["class"] == "stop" and r["geometry"].geom_type == "Point"]
    # Keep the ground and median openings independent of the markings. An unmarked walk is still a route.
    walks = [(p.line, s["subclass"] == "crosswalk") for s in seg if s["class"] == "footway" and s["geometry"].intersects(EXT)
             for p in crossings.sections(s) if p.level == "ground" and p.role == "crosswalk"]
    ctags = [(r["geometry"], dict(r["source_tags"] or [])) for r in infra if r["class"] == "crossing" and r["geometry"].geom_type == "Point"]
    bare = shapely.union_all(paving.nomarks); shapely.prepare(bare)
    axes = list(crossings.painted(walks, final["road"], [r["g"] for r in streets], ctags, rails, bare))
    avoid = [g.buffer(w) for g, w in ((island, .2), (inside, .6)) if not g.is_empty]
    marks = road_paint(everyst, cross, axes, lights, stops, avoid, road_deck, ends, shapely.union_all([bare, *paving.no_lanes]))
    if own_decks: shapely.prepare(own_area); marks = [m for m in marks if not own_area.contains(LineString(m[1]).interpolate(.5, normalized=True))]
    if not hole.is_empty: marks = [m for m in marks if not hole.intersects(LineString(m[1]))]
    # paint ends where the road does
    room = final["road"].buffer(.35); shapely.prepare(room); marks = [n for m in marks for n in ([m] if m[0] >= 8 or m[0] == lanes.BAR or room.contains(LineString(m[1])) else [(m[0], [list(np.round(q, 2)) for q in g.coords]) for g in ALL(LineString(m[1]).intersection(room)) if g.geom_type == "LineString" and g.length > 1])]
    bad = lanes.crossed(marks); print("painted lines that cross:", len(bad), [tuple(round(v) for v in a.centroid.coords[0]) for a, _ in bad[:12]])
    print("kerb km", round(sum(l.length for l in kerb) / 1000, 1), "shore km", round(sum(l.length for l in shore) / 1000, 1), "marks", len(marks), "painted crossings", len(axes), flush=True)
    green = shapely.union_all([final[k].intersection(paving.level) for k in ("grass", "turf", "forest", "sand") if k in final]); flush = areal(paving.level.difference(green.difference(paving.bare)))      # places without kerbs: only their lawns have an edge
    pickle.dump(dict(tiles=tiles, flush=flush, kerb=kerb, shore=shore, marks=marks, streets=streets, alleys=alleys, bikes=bikes, paths=paths, decks=decks, cross=cross,
                     road_deck=road_deck, spans=small.intersection(road_deck), rail_deck=rail_deck, pier=pier, wharf=wharf, sea=sea, lakes=lakes, lake=lake, final=final, rails=rails, paving=paving, pads=pads, benches=[q[:3] for q in seats], step=step, seam=seam, rifts=rifts, shared=shared, strips=strips_, step_rim=rim, paved=paved, on_deck=[(MAT[k], g.intersection(road_deck).difference(step.buffer(.01))) for k, g in (("bike", tracked), ("sidewalk", walked))], dividers=dividers), open(CACHE / "ground.pkl", "wb"))
