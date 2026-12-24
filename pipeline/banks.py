# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Slopes that nobody could have paved. Where two streets lie at different heights the map often says nothing about the
ground between them, and it would be drawn as concrete that bends over like cloth. There it becomes a planted bank."""
import numpy as np, scipy.ndimage as ndi, shapely
from shapely.geometry import LineString, Polygon
from skimage.measure import find_contours

STEEP = .3          # rise per metre: more than any ramp, sidewalk or parking lot has
LEAN = .17         # beside a walk on a quay, which is flat, even this is a bank: slabs that lean there look like a fault
PLAZA = .33        # and no plaza is laid like this
WALK = .4          # no sidewalk of a street climbs like this, except by a stair
SHEER = .6         # steeper than this is no path either, whatever the map says: a wall stands there that we do not have yet
SMALL = 30          # m²: a smaller patch would look like a stray tuft


def steep(ground, x0, y0, free, over=STEEP):
    """Outlines of the steep parts of `free`, the places where nothing is mapped, or nothing that counts. Both are grids of 1 m whose corner lies at x0, y0."""
    z = ndi.uniform_filter(np.nan_to_num(np.asarray(ground, np.float32)), 3); dy, dx = np.gradient(ndi.uniform_filter(z, 3)); m = (np.hypot(dx, dy) > over) & free
    m = ndi.binary_opening(ndi.binary_closing(m, iterations=2) & free, iterations=1); m[[0, -1]] = False; m[:, [0, -1]] = False
    if not m.any(): return Polygon()
    return shapely.union_all([p for p in outlines(m, x0, y0) if p.area > SMALL])


def outlines(m, x0, y0):
    """The fields of a yes-or-no grid of 1 m as polygons with smooth edges. Drawn along its squares, a slanting edge would be a saw."""
    soft = np.pad(ndi.gaussian_filter(m.astype(np.float32), .8), 1); rings = [LineString(c[:, ::-1] + [x0 - .5, y0 - .5]) for c in find_contours(soft, .46) if len(c) > 8]
    faces = np.array([p for p in shapely.get_parts(shapely.polygonize(rings))], object)
    if not len(faces): return []
    at = shapely.get_coordinates(shapely.point_on_surface(faces)); on = m[np.clip((at[:, 1] - y0).astype(int), 0, m.shape[0] - 1), np.clip((at[:, 0] - x0).astype(int), 0, m.shape[1] - 1)] > 0
    return [q for p in faces[on] for q in shapely.get_parts(shapely.make_valid(p.simplify(.12))) if q.geom_type == "Polygon"]
