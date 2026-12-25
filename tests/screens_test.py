# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python tests/screens_test.py: a thin wall round the machines on a roof stays whole (pipeline/screens.py)"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np
from scipy import ndimage as ndi
from shapely.geometry import Polygon
from skimage.measure import find_contours
from screens import screens

outlines = lambda m: [Polygon(c[:, ::-1] * .5).buffer(0) for c in find_contours(np.pad(m.astype(float), 1), .5) if len(c) > 4]
y, x = np.mgrid[:80, :80]; oval = lambda a, b: ((x - 40) / a) ** 2 + ((y - 40) / b) ** 2 < 1
opened = lambda m: ndi.binary_opening(m, iterations=2)

wall = oval(24, 34) & ~oval(21, 31) | (oval(24, 34) & (y > 62))              # 1.5 m thick, with a thick end: only that end used to be left
left = opened(wall); assert 0 < left.sum() < .7 * wall.sum()
got, rest = screens(wall, left, outlines); assert len(got) == 1 and len(got[0].interiors) == 1 and not rest.any(), got
assert abs(got[0].area - wall.sum() * .25) < .35 * wall.sum() * .25, (got[0].area, wall.sum() * .25)

gap = wall & ~((abs(x - 40) < 6) & (y < 40)); assert screens(gap, opened(gap), outlines)[0] == [], "a wall with a wide gap is not closed"
court = oval(36, 38) & ~oval(16, 16); assert screens(court, opened(court), outlines)[0] == [], "a storey round a court is no wall"
block = oval(20, 20); got, rest = screens(block, opened(block), outlines); assert got == [] and (rest == opened(block)).all()
print("ok")
