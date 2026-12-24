# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Slopes that nobody could have paved. Where two streets lie at different heights the map often says nothing about the
ground between them, and it would be drawn as concrete that bends over like cloth. There it becomes a planted bank."""
import numpy as np, scipy.ndimage as ndi, shapely
from shapely.geometry import Polygon

STEEP = .3          # rise per metre: more than any ramp, sidewalk or parking lot has
LEAN = .17         # beside a walk on a quay, which is flat, even this is a bank: slabs that lean there look like a fault
WALK = .4          # no sidewalk of a street climbs like this, except by a stair
SHEER = .6         # steeper than this is no path either, whatever the map says: a wall stands there that we do not have yet
SMALL = 30          # m²: a smaller patch would look like a stray tuft


def steep(ground, x0, y0, free, over=STEEP):
    """Outlines of the steep parts of `free`, the places where nothing is mapped, or nothing that counts. Both are grids of 1 m whose corner lies at x0, y0."""
    z = ndi.uniform_filter(np.nan_to_num(np.asarray(ground, np.float32)), 3); dy, dx = np.gradient(ndi.uniform_filter(z, 3)); m = (np.hypot(dx, dy) > over) & free
    m = ndi.binary_opening(ndi.binary_closing(m, iterations=2) & free, iterations=1); m[[0, -1]] = False; m[:, [0, -1]] = False
    d = np.diff(m.astype(np.int8), axis=1); (j, a), (_, b) = np.nonzero(d == 1), np.nonzero(d == -1)
    if not len(j): return Polygon()
    runs = shapely.union_all(shapely.box(x0 + a + 1, y0 + j - .01, x0 + b + 1, y0 + j + 1.01))
    round_ = runs.buffer(1.5).buffer(-2.5).buffer(1.2).simplify(.25)      # soft outlines, no thin strips
    return shapely.union_all([p for p in shapely.get_parts(round_) if p.geom_type == "Polygon" and p.area > SMALL])
