# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What a plaza is laid with, and which paths across it are only lines of the map.

The map draws a plaza as an area, and the ways that lead across it as lines. A strip of asphalt along each of those lines, with brick beside
it and asphalt again where two of them meet, is not what stands there: most plazas are one floor from edge to edge. The laser of the scan
tells (see lawns.py): asphalt, concrete and brick throw back different amounts. Where the strip along a way gives the same echo as the plaza
beside it, the plaza simply goes on. Where it differs, there is a strip of its own, such as a bike path across a forecourt, and it stays.

What the floor is made of the map often says (`surface`). usage: step 05 calls whole() and floors()."""
import warnings
import numpy as np, shapely
from shapely import STRtree
from common import *

KINDS = ("pedestrian", "plaza")
SAME = .1          # share by which the echo of a strip may differ from that of the floor beside it and still be the same floor. A bike path of asphalt beside concrete differs by 15 to 30 %
HALF = 1.2         # m to each side of a way's line that surely belong to it
BESIDE = 2.5, 6.   # m from the line between which the floor beside it lies
LEAST = 6.         # m of a way inside a plaza that are worth asking about: shorter it only touches the edge
SEEN = 40          # cells of the scan, 50 cm wide, that both have to have

# what the map calls a surface -> how it is drawn. Paving stones get the same plain concrete ones as the paths of paving stones (paving.py, stones()), so that a path runs into its plaza without a seam
LAID = dict(paving_stones="seawalk", concrete="paved", **{"concrete:plates": "slab", "concrete:lanes": "slab"}, asphalt="path", sett="setts", cobblestone="setts", unhewn_cobblestone="setts", bricks="brick", brick="brick", wood="boards", gravel="gravel", fine_gravel="gravel", compacted="gravel", pebblestone="pebble", grass="grass")


def mapped(rows):
    """The plazas that the map draws as areas, [(area, surface or None)]."""
    return [(shapely.make_valid(r["geometry"]), dict(r.get("source_tags") or []).get("surface")) for r in rows if r["class"] in KINDS and r["geometry"].geom_type in ("Polygon", "MultiPolygon")]


def echo(shine, area):
    """The usual echo inside an area, NaN where the scan saw too little of it."""
    if area.is_empty: return np.nan
    x0, y0, x1, y1 = area.bounds; i0, j0 = max(int((x0 + OX - X0) / RES), 0), max(int((y0 + OY - Y0) / RES), 0); a = shine[j0:max(int((y1 + OY - Y0) / RES) + 1, 0), i0:max(int((x1 + OX - X0) / RES) + 1, 0)]
    if not a.size: return np.nan
    y, x = np.mgrid[j0:j0 + a.shape[0], i0:i0 + a.shape[1]]; m = shapely.contains_xy(area, (x + .5) * RES + X0 - OX, (y + .5) * RES + Y0 - OY) & (a > 0); return float(np.median(a[m])) if m.sum() >= SEEN else np.nan


def whole(bike, path, areas, bikes, paths, shine=None):
    """The bike paths and the footpaths without their strips across plazas that are one floor. `areas`: from mapped(), `bikes` and `paths`: the ways with their lines g."""
    if shine is None:
        f = CACHE / "shine.npz"; shine = np.load(f)["shine"] if f.exists() else np.zeros((1, 1), np.uint8)
    rows = [r for r in [*bikes, *paths] if r["cls"] != "pedestrian"]; tree = STRtree([r["g"] for r in rows]); bikes_ = {id(r) for r in bikes}; gone, kept, told = [], [], []
    for area, _ in areas:
        across = [(rows[k], rows[k]["g"].intersection(area)) for k in tree.query(area, "intersects")]; across = [(r, l) for r, l in across if l.length > 0]
        if not across: continue
        strips = shapely.union_all([l.buffer(BESIDE[0], quad_segs=2) for _, l in across]); floor = area.difference(strips); stay = []
        for r, l in across:
            if l.length < LEAST: continue
            a, b = echo(shine, l.buffer(HALF, cap_style="flat").intersection(area)), echo(shine, l.buffer(BESIDE[1], cap_style="flat").intersection(floor)); same = abs(a / b - 1) < SAME if a == a and b == b else id(r) not in bikes_      # not seen: a footpath is laid as one with its plaza, a bike path rather not
            if not same: stay.append((r.get("area") or r["g"].buffer(r["w"])).intersection(l.buffer(9, cap_style="flat"))); told.append((round(area.centroid.x), round(area.centroid.y), r["cls"], round(a / b, 2) if a == a and b == b else None))
        gone.append(area); kept += stay
    if not gone: return bike, path
    cut = shapely.union_all(gone); stay = shapely.union_all(kept).buffer(.02) if kept else shapely.Polygon(); cut = cut.difference(stay); lost = bike.intersection(cut).area, path.intersection(cut).area
    print("plazas with ways across them", len(gone), "strips that belong to the floor", round(lost[0]), "m2 of bike paths and", round(lost[1]), "m2 of paths. Strips of their own:", told, flush=True); return bike.difference(cut), path.difference(cut)


def floors(areas):
    """What each plaza is laid with where the map says so, [(surface of paving.py, area)]. A smaller plaza inside a larger one says it more exactly."""
    out = {}
    for area, surface in sorted(areas, key=lambda q: q[0].area):
        name = LAID.get(surface)
        if name: out.setdefault(name, []).append(area)
    return [(name, shapely.union_all(list_)) for name, list_ in out.items()]
