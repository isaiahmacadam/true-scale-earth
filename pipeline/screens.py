# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Walls that stand round the machines on a flat roof, from the cells of the laser scan. Cells are half a metre wide."""
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely.geometry import Polygon
from skimage.measure import find_contours


def straight(cells, x0, y0, res=.5):
    """Outlines of cells with straight walls: every wall is the line that fits its cells best, and what is within 5 degrees of the grid lies on it.
    A tower with three sides or a bent front keeps its true angles. -> outlines in metres, without holes"""
    out = []
    for c in find_contours(np.pad(cells.astype(float), 1), .5):
        c = np.column_stack([(c[:, 1] - .5) * res + x0, (c[:, 0] - .5) * res + y0])[:-1]
        if len(c) < 8 or Polygon(c).area < 8: continue
        ring = Polygon(c); far = np.argmax(np.hypot(*(c - c.mean(0)).T)); c = np.roll(c, -far, 0)      # begins at a corner
        at = np.asarray(Polygon(c).simplify(.9).exterior.coords)[:-1]; i = np.sort([np.argmin(np.hypot(*(c - q).T)) for q in at]); walls = []
        for a, b in zip(i, [*i[1:], i[0] + len(c)]):
            q = c[np.arange(a, b + 1) % len(c)]; q = q[1:-1] if len(q) > 6 else q; m = q.mean(0); d = np.linalg.svd(q - m)[2][0]; d = d if d @ (c[b % len(c)] - c[a]) > 0 else -d
            w = np.arctan2(d[1], d[0]); g = round(w / (np.pi / 2)) * np.pi / 2; w = g if abs(w - g) < .09 else w; walls.append((m, np.array([np.cos(w), np.sin(w)]), c[a]))
        pts = []
        for (m, d, _), (n, e, corner) in zip([walls[-1], *walls], walls):
            x = d[0] * e[1] - d[1] * e[0]; q = m + d * ((n - m)[0] * e[1] - (n - m)[1] * e[0]) / x if abs(x) > .2 else corner; pts.append(q if np.hypot(*(q - corner)) < 1.5 else corner)
        g = Polygon(pts) if len(pts) > 2 else ring; out.append(g if g.is_valid and abs(g.area - ring.area) < .1 * ring.area + 4 else ring.simplify(.5))
    return out


def oblong(cells, x0, y0, res=.5, least=.75):
    """The rectangle, at any angle, that fits some cells best: a room on a roof has four straight sides, and what sticks out of them is a stub of a partition.
    Its sides lie where 5 % of the cells are left outside, moved out by as much as that takes off. -> the outline in metres, or None if less than `least` of both is common to them"""
    i, j = np.nonzero(cells); x, y, best = (j + .5) * res + x0, (i + .5) * res + y0, (least, None)
    if len(x) < 12: return None
    gx, gy = np.meshgrid((np.arange(cells.shape[1]) + .5) * res + x0, (np.arange(cells.shape[0]) + .5) * res + y0)
    for a in np.radians(np.arange(0, 90, 3)):
        c, s = np.cos(a), np.sin(a); (u0, u1), (v0, v1) = [(lo - (hi - lo) / 18, hi + (hi - lo) / 18) for lo, hi in (np.percentile(q, (5, 95)) for q in (x * c + y * s, y * c - x * s))]
        g = Polygon([(u * c - v * s, u * s + v * c) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]); on = shapely.contains_xy(g, gx, gy); same = (on & cells).sum() / (on | cells).sum()
        if same > best[0]: best = same, g
    return best[1]


def screens(high, solid, outlines, below=None, level=None, grid=None):
    """A wall around the machines on a roof, 1 to 3 m thick, with a lower roof inside it. Taking out what is thin leaves only its thick
    corners, and they stand on the roof as open wedges. Filling what is narrow makes a slab with ragged pits of it. So the wall follows its outside
    line, as thick as most of it is. Of what stands inside, a room beside the wall becomes a part of it and one further in stands on its own.
    high: cells above the cut, solid: the same without what is thin, outlines(cells): their outlines in metres, below: cells that the scan saw
    lower than the wall, for a gap in the scan is no yard, level: cells as high as the wall or higher,
    grid: x and y of every cell, to leave out a wall that agrees worse with the scan than what is solid alone
    -> the walls as outlines with a hole and the rooms, and solid without them"""
    below, level = ~high if below is None else below, high if level is None else level; corner = (0, 0) if grid is None else (grid[0][0, 0] - .25, grid[1][0, 0] - .25)
    out, (L, n) = [], ndi.label(ndi.binary_closing(np.pad(high, 3), iterations=2)[3:-3, 3:-3])
    for k in range(1, n + 1):
        full = ndi.binary_fill_holes(L == k); low = ndi.binary_opening(full & below); rim = full & ~ndi.binary_erosion(full, iterations=3)
        if low.sum() < max(120, .15 * full.sum()) or full.sum() > 8000 or (rim & solid).sum() > .75 * rim.sum(): continue      # a whole storey round a court, or a wall that is thick nearly all the way round
        deep = ndi.distance_transform_edt(np.pad(full, 1))[1:-1, 1:-1]; rows = [high[(deep > i) & (deep <= i + 1)] for i in range(6)]
        thick = max(2, next((i for i, q in enumerate(rows) if not len(q) or q.mean() < .5), 6))
        B, b = ndi.label(ndi.binary_opening(level & full & (deep > thick), iterations=2)); rooms = [B == i for i in range(1, b + 1) if (B == i).sum() >= 36]
        for g in outlines(full):
            if g.area < 40: continue
            g = Polygon(g.exterior); hole = g.buffer(-thick / 2, join_style="mitre"); inside = []
            for q in rooms:
                core = ndi.binary_opening(q, iterations=3); q = core if core.sum() > .75 * q.sum() else q; near = (q & (deep <= thick + 2)).any()
                q = oblong(q, *corner) or shapely.union_all(outlines(q))
                if near: hole = hole.difference(q.buffer(1, join_style="mitre"))
                else: inside += [u for u in shapely.get_parts(q.intersection(hole)) if u.geom_type == "Polygon" and u.area > 8]
            hole = shapely.union_all([q for q in shapely.get_parts(hole.buffer(-1, join_style="mitre").buffer(1, join_style="mitre")) if q.area > 12]); q = g.difference(hole)
            whole = hole.area > 25 and q.geom_type == "Polygon" and len(q.interiors)
            if grid is not None:
                here = full & shapely.contains_xy(g.buffer(.5), *grid); miss = lambda m: (here & below & m).sum() + (here & high & ~m).sum(); wrong = lambda *q: miss(shapely.contains_xy(shapely.union_all(q), *grid))
                clear = high[full & (deep <= thick)].mean() >= .8      # without it only open pieces of a clear wall are left, so that one may miss a little more
                bad, least = wrong(q, *inside) / (1.15 if clear else 1) if whole else np.inf, miss(solid)
                if min(bad, least) > 0:      # rooms, ridges and partitions close together: what is narrow between them is filled, and only the wide parts are yards
                    W, w = ndi.label(ndi.binary_opening(full & (L != k), iterations=2)); wide = [u for i in range(1, w + 1) if (W == i).sum() >= 120 for u in outlines(W == i)]
                    slab = g.difference(shapely.union_all(wide).intersection(g.buffer(-1)))
                    if wide and slab.geom_type == "Polygon" and len(slab.interiors) and wrong(slab) < min(bad, least): out.append(slab); solid = solid & ~full; continue
                if bad > least: continue
            if whole: out += [q, *inside]; solid = solid & ~full
    return out, solid
