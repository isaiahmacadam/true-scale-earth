# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A lawn that no map knows is found by its bright echo, and paving stays paving. Run: python tests/lawns_test.py"""
import os, sys, tempfile
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
import lawns
from common import H, OX, OY, RES, W, X0, Y0

m = np.zeros((H, W), np.uint8); y0, x0 = Y0 - OY, X0 - OX
def lay(x, y, w, h, v): m[int((y - y0) / RES):int((y + h - y0) / RES), int((x - x0) / RES):int((x + w - x0) / RES)] = v
lay(0, 0, 100, 100, 130); lay(0, 40, 100, 10, 100)            # a paved block with a street
lay(10, 60, 30, 20, 190); lay(20, 60, 5, 6, 0)                 # a lawn, and a tree at its edge that hides the ground
lay(60, 60, 4, 4, 190); lay(60, 75, 12, 12, 140); lay(5, 10, 60, 1, 200)      # a car, light concrete, a painted line
with tempfile.TemporaryDirectory() as d:
    lawns.CACHE = Path(d); street = shapely.box(0, 40, 100, 50); free = shapely.box(0, 0, 100, 100).difference(street)
    assert lawns.found(street, free).is_empty, "without the scan nothing changes"
    np.savez_compressed(Path(d) / "shine.npz", shine=m); out = lawns.found(street, free)
    want = shapely.box(10, 60, 40, 80); assert out.symmetric_difference(want).area < 40, out.wkt[:300]
    assert out.contains(shapely.Point(22, 62)), "the lawn goes on below the tree"
    strip = lawns.found(street, free.difference(shapely.box(0, 57, 100, 58.8))); assert strip.contains(shapely.Point(30, 59.4)), "no strip of paving along the edge"
    assert not out.intersects(shapely.box(0, 40, 100, 55)), "the street and what lies beside it stay"
print("lawns ok")
