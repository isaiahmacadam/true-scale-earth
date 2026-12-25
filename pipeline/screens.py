# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Walls that stand round the machines on a flat roof, from the cells of the laser scan. Cells are half a metre wide."""
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely.geometry import Polygon


def screens(high, solid, outlines):
    """A wall around the machines on a roof, 1 to 3 m thick, with a lower roof inside it. Taking out what is thin leaves only its thick
    corners, and they stand on the roof as open wedges. Where the wall closes around 30 m² or more, all of it stays.
    high: cells above the cut, solid: the same without what is thin, outlines(cells): their outlines in metres -> the walls as outlines with a hole, and solid without them"""
    out, (L, n) = [], ndi.label(ndi.binary_closing(np.pad(high, 3), iterations=2)[3:-3, 3:-3])
    for k in range(1, n + 1):
        one = L == k; full = ndi.binary_fill_holes(one); W, w = ndi.label(ndi.binary_opening(full & ~one, iterations=2)); wells = [W == i for i in range(1, w + 1) if (W == i).sum() >= 120]
        rim = full & ~ndi.binary_erosion(full, iterations=3)
        if not wells or full.sum() > 8000 or (rim & solid).sum() > .75 * rim.sum() or sum(q.sum() for q in wells) < .15 * full.sum(): continue      # a whole storey round a court, or a wall that is thick nearly all the way round
        edge = [g for g in outlines(full) if g.area > 40]; inner = [g for q in wells for g in outlines(q)]
        for g in edge:
            g = Polygon(g.exterior); hole = shapely.union_all(inner).intersection(g.buffer(-1)); q = g.difference(hole)
            if hole.area > 25 and q.geom_type == "Polygon": out.append(q); solid = solid & ~full
    return out, solid
