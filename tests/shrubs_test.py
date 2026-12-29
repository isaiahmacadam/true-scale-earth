# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/shrubs_test.py. No measured shrub in a park leans over a path, a step or a pond."""
import importlib, re, sys, pathlib; ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ROOT / "pipeline")]
import numpy as np

# shrubs beside a path along x = 0: each keeps its leaves off it
yards = importlib.import_module("22_yards"); room = lambda x, y: np.maximum(0, np.asarray(x))
X, Y, H = yards.fit([.4, 9., .1], [0., 0., 0.], [2., 2., .6], room); assert (H * yards.SPREAD <= room(X, Y) + 1e-9).all() and X[0] > 1.3 and H[0] > 1.8, "it moves off the path instead of shrinking"; assert X[1] == 9 and H[1] == 2, "one with room stays"
slot = lambda x, y: np.maximum(0, .25 - abs(np.asarray(x))); assert yards.fit([0.], [0.], [2.], slot)[2][0] == 0, "no room, no shrub"

# the step knows every kind of paving that the game draws: paths, bike paths and the seawall were missing once, and about 430 shrubs in Stanley Park leaned over them
names = re.search(r"'(road sidewalk [a-z ]+)'\.split", (ROOT / "src/city/tile.worker.js").read_text())[1].split(); open_ = set("grass sand gravel forest turf kerb granite concrete planks metal deck shorerock shoresand".split())
assert {names[k] for k in yards.HARD} == set(names) - open_, "paving that shrubs would lean over"
print("shrubs ok")
