# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python tests/landing_test.py. A footbridge that lands on top of a mound goes on until it lies there, also where the map ends it at the foot of the mound."""
import os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
import spans

line = shapely.LineString([(0, 0), (30, 0)]); mound = lambda x, y: np.clip((np.asarray(x) - 28) * .9, 0, 6.6)       # from 3 to 9.6 m, the bridge at 10
ground = lambda x, y: 3 + mound(x, y); deck = lambda x, y: np.maximum(ground(x, y), np.where(np.asarray(x) < 36, 10., 0))
far = spans.landing(line, -1, deck, ground); assert 4.5 < far < 7, f"it lands {far} m on, where the mound is as high as the bridge"
assert spans.landing(line.reverse(), 0, deck, ground) == far, "whichever way the line runs"
assert spans.landing(line, 0, deck, ground) == 0, "its other end hangs in the air, and no land comes up to it"
assert spans.landing(line, -1, ground, ground) == 0, "what lies on the ground already stays as it is"
post = lambda x, y: deck(x, y) + ((np.asarray(x) > 33) & (np.asarray(x) < 34)) * 1.; assert spans.landing(line, -1, post, ground) == far, "a railing across it is no end"
tree = lambda x, y: np.where(np.asarray(x) > 31, 18., deck(x, y)); assert spans.landing(line, -1, tree, ground) == 0, "below a tree nobody knows"
print("landing ok")
