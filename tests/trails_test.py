# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/trails_test.py. Where a gravel trail crosses a paved way, all of the paving stays: also where the way is wider there than
elsewhere, and where the map's line does not run along its middle. At Lost Lagoon square pieces of lawn lay on the bike path."""
import sys, pathlib, tempfile, importlib.util; root = pathlib.Path(__file__).resolve().parents[1]; sys.path[:0] = [str(root / "pipeline")]; sys.argv = ["23_trails.py", "vancouver"]
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon
spec = importlib.util.spec_from_file_location("trails", root / "pipeline" / "23_trails.py"); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

ox, oy = T.GRID + 200                                    # the middle of a tile. A bike path 200 m long, 2 m wide at first; around the crossing it reaches 3 m to the north and 2 m to the south of its line
wide = shapely.union_all([shapely.box(ox - 100, oy - 1, ox + 100, oy + 1), Polygon([(ox - 25, oy - 1), (ox - 14, oy - 2), (ox + 14, oy - 2), (ox + 25, oy - 1), (ox + 25, oy + 1), (ox + 14, oy + 3), (ox - 14, oy + 3), (ox - 25, oy + 1)])])
T.OUT = pathlib.Path(tempfile.mkdtemp()); (T.OUT / "tiles").mkdir(); (T.OUT / "tiles" / "0_0.bin").touch(); T.read = lambda n: (dict(x=0, y=0), None); T.ground = lambda a, o, kinds: [wide]
way = lambda *p: dict(subtype="road", subclass=None, geometry=LineString(p)); bike = dict(way((ox - 100, oy), (ox + 100, oy)), **{"class": "cycleway"}); trail = dict(p=np.array([(ox, oy - 40.), (ox, oy + 40.)]), half=1.5, line=LineString([(ox, oy - 40), (ox, oy + 40)]))
kept = shapely.union_all([LineString(l).buffer(w) for l, w in T.paving([trail], [bike])]); near = wide.intersection(shapely.box(ox - 4, oy - 9, ox + 4, oy + 9))
assert near.difference(kept).area < .3, f"{near.difference(kept).area:.1f} m2 of the bike path turn into lawn at the crossing"
assert kept.difference(wide.buffer(1)).area < 1, "much more than the way is kept"

# a way in the middle of a square has no edge near by: all of the square stays
wide = shapely.box(ox - 100, oy - 50, ox + 100, oy + 50); kept = shapely.union_all([LineString(l).buffer(w) for l, w in T.paving([trail], [bike])]); assert kept.contains(Point(ox + 3, oy + 3.5))
print("ok")
