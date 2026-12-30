# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python tests/own_floor_test.py. A walkway beside a street keeps the height that the scan shows, and shares the street's height everywhere else."""
import os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np
from shapely import LineString
import spans

falls = lambda x: 18.4 - x / 15; street = lambda i, t, c, z: falls(c[:, 0]); way = [LineString([(0, 0), (30, 0)])]
def found(top, ways=way, beside=street): return spans.floors(ways, lambda c, nx, ny: np.column_stack([top(c[:, 0])] * 3) if np.ndim(top(c[:, 0])) == 1 else top(c[:, 0]), beside)
def kept(floor, ways, z): return [spans.on_floor(floor, np.array(g.segmentize(3).coords), np.full(len(g.segmentize(3).coords), z)) for g in ways]
level = lambda x: np.full(len(x), 19.2)

floor = found(level); assert len(floor[0]) == 31 and all(k.all() for k in kept(floor, way, 19.2)), "a level walkway beside a falling street was pulled down to it"
assert not len(found(lambda x: falls(x) + .15)[0]), "a sidewalk that lies on its street has no floor of its own"
assert not len(found(lambda x: level(x)[:, None] + [[0, .2, 1.4]])[0]), "what is not even across the way is no floor"
assert not len(found(lambda x: np.where((x > 10) & (x < 15), 19.2, falls(x)))[0]), "a van beside the way is no floor"
assert not len(found(lambda x: 19.4 + (np.arange(len(x)) % 2) * .8)[0]), "what goes up and down along the way is no floor"
assert not len(found(level, beside=lambda i, t, c, z: np.full(len(c), np.nan))[0]), "no street beside it, nothing to decide"
roof = found(lambda x: np.where((x > 11) & (x < 19), np.nan, 19.2)); on = kept(roof, [LineString([(0, 0), (30, 0)])], 19.2)[0]; assert on[:4].all() and on[-4:].all() and not on[5], "below a roof the scan shows nothing"
lamp = found(lambda x: np.where(np.abs(x - 15) < .6, 23., 19.2)); assert kept(lamp, way, 19.2)[0].all(), "one lamp in the middle of the way cut its floor in two"
# a way that the map cuts into a long and a short piece, or into short pieces only, is still one way
for cuts in ((0, 12, 20), (0, 5, 10, 15, 20), (0, 18, 20)):
    ways = [LineString([(a, 0), (b, 0)]) for a, b in zip(cuts, cuts[1:])]; floor = found(level, ways, lambda i, t, c, z: np.full(len(c), 18.)); assert all(k.all() for k in kept(floor, ways, 19.2)), f"a step between the pieces {cuts}"
assert not len(found(level, [LineString([(0, 0), (4, 0)])])[0]), "four metres by themselves are too short to tell"
print("own floor ok")
