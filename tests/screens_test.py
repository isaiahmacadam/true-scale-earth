# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python tests/screens_test.py: a thin wall round the machines on a roof stays whole (pipeline/screens.py)"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np
from scipy import ndimage as ndi
from shapely.geometry import Point, Polygon
from skimage.measure import find_contours
from screens import oblong, screens, straight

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

# A tower with three sides: a wall 1 m thick, a lift room joined to it by partitions of half a metre. All that is narrow used to be filled, and ragged pits were left
side = lambda px, py, nx, ny: (x - px) * nx + (y - py) * ny; a = np.radians(27); depth = np.minimum.reduce([side(8, 0, 1, 0), side(0, 8, 0, 1), side(66, 8, -np.cos(a), -np.sin(a))])
three = depth > 0; wall = three & (depth < 2); room = (abs(x - 26) < 7) & (abs(y - 30) < 6); thin = three & ((abs(y - 30) < .6) & (x < 26) | (abs(x - 26) < .6) & (y < 30) | (abs(y - 52) < .6)); high = wall | room | thin
at = lambda gs, i, j: any(g.contains(Point(j * .5 + .25, i * .5 + .25)) for g in gs); fit = lambda m: straight(m, 0, 0); got, rest = screens(high, opened(high), fit)
assert not rest.any() and at(got, 30, 26) and all(at(got, i, j) for i, j in ((9, 30), (40, 9))), "the wall and the room stand"
yard = three & ~high & (ndi.distance_transform_edt(~(wall | room)) > 2.5); open_ = np.mean([not at(got, i, j) for i, j in np.argwhere(yard)]); assert open_ > .97, f"the yard between them is filled: {open_:.2f}"
# what the scan saw higher than the wall, or not at all, is no yard: a room with a hat used to get a pit in its middle
ring = block & ~oval(12, 12); assert screens(ring, opened(ring), outlines, below=~block)[0] == []
# machines in rows with 1 m between them: what is narrow is filled there, and the wide part stays a yard. It used to be lost with the wall
box = (abs(x - 40) < 30) & (abs(y - 40) < 20); wall = box & ~((abs(x - 40) < 28) & (abs(y - 40) < 18)); high = wall | box & (x > 40) & (x % 5 < 3)
got, _ = screens(high, opened(high), fit, grid=((x + .5) * .5, (y + .5) * .5)); assert at(got, 40, 55) and at(got, 40, 11) and at(got, 40, 68) and not at(got, 40, 25), "rows of machines and the yard beside them"
# a room at an angle, with a stub of a partition at two of its corners, keeps four straight sides. It used to get a ragged outline
a = np.radians(18); u, v = (x - 40) * np.cos(a) + (y - 40) * np.sin(a), (y - 40) * np.cos(a) - (x - 40) * np.sin(a); room = (abs(u) < 10) & (abs(v) < 9); stubs = (abs(u - 9) < 1) & (v > 0) & (v < 14) | (abs(v + 8) < 1) & (u < 0) & (u > -15)
g = oblong(room | stubs, 0, 0); on = np.array([[g.contains(Point(j * .5 + .25, i * .5 + .25)) for j in range(80)] for i in range(80)]); assert len(g.exterior.coords) == 5 and (on & room).sum() > .9 * (on | room).sum(), (on & room).sum() / (on | room).sum()
box = (abs(x - 40) < 30) & (abs(y - 40) < 28); wall = box & ~((abs(x - 40) < 27) & (abs(y - 40) < 25)); got, _ = screens(wall | room | stubs, opened(wall | room | stubs), fit); inner = [q for q in got if not q.interiors]; assert len(inner) == 1 and len(inner[0].exterior.coords) == 5, "a plain room behind the wall"
assert oblong(three & ~((x > 20) & (y > 20)), 0, 0) is None, "a corner is no rectangle"
# a slanting wall keeps its angle
g = max(fit(three), key=lambda q: q.area); c = np.asarray(g.exterior.coords); d = np.diff(c, axis=0); k = np.argmax([np.hypot(*q) if min(abs(q)) > 1 else 0 for q in d]); assert abs(abs(np.degrees(np.arctan2(d[k][0], d[k][1]))) % 180 - 27) < 1.5 or abs(abs(np.degrees(np.arctan2(d[k][0], d[k][1]))) % 180 - 153) < 1.5, d[k]
print("ok")
