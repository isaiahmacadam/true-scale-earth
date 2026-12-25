# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The land under a building, which no scan can see. Where a house stands between a high street and a low lane, the difference has to
go somewhere. An even slope from wall to wall began right at the sidewalk, and since the game mixes heights 4 m apart, it pulled the
sidewalk down with it: by a metre and more beside a drop of 12 m. So the land goes on level for some metres behind every wall, and the
slope lies in the middle of the house, where nobody sees it."""
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, maximum_filter, median_filter, minimum_filter, uniform_filter

LEVEL = 8.          # metres behind the wall that stay level: the game mixes heights up to 6 m apart, and the smoothing reaches 2 m more
DEEP = 20.          # metres from which on it is the even slope again
AISLE = 14.         # metres beside tracks through a building within which the land keeps to them
EVEN = 1.2          # metres: the height at the wall is what the scan shows around that place, not a single point of it

SPAN = 8.           # metres past the last measured ground that a street or a sidewalk goes on as firm land, where a bridge begins
SIDE = 20.          # metres on each side of a street's middle line: its sidewalks, and the forecourt of a house beside it
TRACK = 6.          # metres around a railway: a platform is no street
PLANE = .15         # metres: where most of the scan around a place lies within this, it is pavement, not a car, a shrub or a stair. A few points are always missing
MOST = .6           # of the nine square metres around it
STEP = .2           # metres: more than this between the pavement and the ground beside it is a step, and what lies on it is something else
RISE = .06          # and as much more for each metre further away

SMOOTH = .8         # metres of difference among nine square metres: ground that goes on, not a wall
WIDE = 500          # m2 of ordinary ground that a place far below its surroundings has to go on to, or it is a hole


def reached(g, plain, free):
    """At the foot of a high wall the ground lies 9 m and more below most of what surrounds it, and was taken for a fault of the scan. Then the fill
    rose there, and the lower street climbed the wall. Ground that goes on without a step to plenty of ordinary ground is real.
    `plain`: ground that nobody doubts, `free`: where neither water nor a building is. -> all of the ground that is real."""
    calm = free & (maximum_filter(g, 3) - minimum_filter(g, 3) < SMOOTH); parts, n = label(calm)
    if not n: return plain
    real = np.bincount(parts.ravel(), (plain & calm).ravel()) > WIDE; real[0] = False
    return plain | real[parts]


def paved(scan):
    """What the scan sees from above, once per metre, and where that is even enough to be a floor."""
    h, w = scan.shape; seen = np.asarray(scan, np.float32).reshape(h // 2, 2, w // 2, 2).mean(axis=(1, 3)); top = median_filter(seen, 3)
    return top, uniform_filter((np.abs(seen - top) < PLANE).astype(np.float32), 3) > MOST


def rim(g, scan, free):
    """The scan counts a bridge as "not ground", from the first metre on. The bare ground sloped down there from the last point that was
    measured, still under the sidewalk in front of it. Where the scanned surface goes on level from firm ground, it is firm ground too, for a few metres.
    `g`: bare ground once per metre, `scan`: the surface twice per metre, `free`: along the streets,
    where neither water nor a building is. A platform or a parking deck is no bridge: terraces.py gives it a wall. -> the ground."""
    top, even = paved(scan); even &= free; firm = even & (np.abs(top - g) < STEP)
    if not firm.any(): return g
    far, (j, i) = distance_transform_edt(~firm, return_indices=True)
    return np.where(even & ~firm & (top > g) & (far < SPAN) & (np.abs(top - top[j, i]) < STEP + RISE * far), top, g).astype(np.float32)


def land(v, house, known, way=None):
    """`v`: heights once per metre, filled in everywhere. `house`: where a building hides the ground, `known`: where the ground was seen.
    `way`: where tracks run through below a building, as at a station: there the land stays the even slope that they need.
    -> the same with the land under each building level behind its walls, and untouched everywhere else."""
    if not (house & ~known).any() or not known.any(): return v
    w = gaussian_filter(known.astype(np.float32), EVEN); z = gaussian_filter(np.where(known, v, 0).astype(np.float32), EVEN) / np.maximum(w, 1e-4)
    far, (j, i) = distance_transform_edt(~known, return_indices=True); far = far.astype(np.float32); t = np.clip((far - LEVEL) / (DEEP - LEVEL), 0, 1); t = t * t * (3 - 2 * t)
    if way is not None and (way & house).any(): t = np.maximum(t, np.clip((AISLE - distance_transform_edt(~(way & house))) / 8, 0, 1))
    return np.where(house & ~known, z[j, i] * (1 - t) + v * t, v).astype(np.float32)
