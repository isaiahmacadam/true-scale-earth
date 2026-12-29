# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A raised edge around a flat roof, measured against that roof's level in the raw scan."""
import numpy as np, shapely
from shapely.geometry import Polygon

UNKNOWN = 255


def rise(roof, open_roof, top, scan, origin, cell):
    """Height in steps of 5 cm. Count all stretches around the original outline, even under another part.
    Only observed cells in the inside 75 cm count. Cutting off a tower must not add an edge around its foot."""
    if open_roof.is_empty: return UNKNOWN
    lo, hi = (np.array(open_roof.bounds).reshape(2, 2) - origin) / cell
    x, y = np.maximum(0, np.floor(lo).astype(int)); right, end = np.minimum(scan.shape[::-1], np.ceil(hi).astype(int))
    if x >= right or y >= end: return UNKNOWN
    z = scan[y:end, x:right]
    gx = origin[0] + (np.arange(x, right) + .5) * cell
    gy = origin[1] + (np.arange(y, end) + .5) * cell
    seen = shapely.contains_xy(open_roof, gx, gy[:, None]) & np.isfinite(z)
    # Two disjoint roofs can share one level. The reference for a rim is the inside of this roof.
    # Leave out the outer one or two scan cells and require at least 3 m² of observed interior.
    inside = shapely.contains_xy(roof.buffer(-.75), gx, gy[:, None])
    middle = z[seen & inside]
    if len(middle) < 12: return UNKNOWN
    level = float(np.median(middle))
    if abs(level - top) > 1.6: return UNKNOWN
    j, i = np.nonzero(seen & ~inside)
    if not len(i): return UNKNOWN
    # Assign each return to just one stretch of about 4 m, also around a courtyard.
    rings = [r for p in shapely.get_parts(roof) for r in [p.exterior, *p.interiors]]
    n = np.maximum(1, np.rint(shapely.length(rings) / 4).astype(int))
    points = shapely.points(gx[i], gy[j])
    nearest = shapely.STRtree(rings).nearest(points) if len(rings) > 1 else np.zeros(len(i), int)
    along = shapely.line_locate_point(np.asarray(rings)[nearest], points, normalized=True)
    stretch = np.cumsum(n)[nearest] - n[nearest] + np.minimum(n[nearest] - 1, (along * n[nearest]).astype(int))
    high = np.full(n.sum(), -np.inf)
    np.maximum.at(high, stretch, z[j, i] - level)
    enough = np.bincount(stretch, minlength=len(high)) >= 2
    # A street return or a tall wall cannot establish a bare roof. Ignore float32 noise at 1.6 m.
    enough &= np.abs(high.round(4)) < 1.6
    if enough.sum() <= len(high) / 2: return UNKNOWN
    raised = enough & (high > .2)
    return round(20 * np.median(high[raised])) if raised.sum() > len(high) / 2 else 0


def measure(buildings, scan, origin, cell):
    """Look above the low roofs close to trees and traffic. A pitched or map-only roof cannot establish a parapet."""
    parts = [(b, p, Polygon(p["o"], p["i"]).buffer(0)) for b in buildings for p in b["prisms"]]
    tree = shapely.STRtree([g for _, _, g in parts])
    count = 0
    for b, p, roof in parts:
        top = p["z"][1]
        p["edge"], p["edge_at"] = UNKNOWN, top
        if "survey_edge" in p:                      # the older scan may still see a storey that is gone
            p["edge"] = p["survey_edge"]
            if 0 < p["edge"] < UNKNOWN: count += 1
            continue
        if b["src"] != "lidar" or b["gable"] or top - b["front"] <= 7: continue
        cover = [parts[i][2] for i in tree.query(roof, "intersects") if parts[i][1]["z"][1] > top + .05]
        seen = roof.difference(shapely.union_all(cover)) if cover else roof
        edge = rise(roof, seen, top, scan, origin, cell)
        p["edge"] = edge
        if 0 < edge < UNKNOWN: count += 1
    return count


def packed(buildings, owners):
    """One byte per packed part. Cuts inherit a measurement only at its original height.
    A cap, deck, support, fitted hall or raised eave can replace that top before the tile is written."""
    values = []
    for b in buildings:
        pitched = {part for part, _ in b["wings"]}
        if b["gable"] or b.get("hall"): pitched.add(len(b["prisms"]) - 1)
        for part, (_, _, _, top) in enumerate(b["prisms"]):
            at, edge = b["edges"][part]
            values.append(0 if part in pitched else edge if top == at else UNKNOWN)
    if len(values) != len(owners): raise ValueError("wrong number of roof edges")
    return np.asarray(values, np.uint8)
