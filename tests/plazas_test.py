# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/plazas_test.py. A plaza is one floor where the scan sees one floor, stones reach from edge to edge, and a small bridge has no notch."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, scipy.ndimage as ndi, shapely
from shapely import LineString, Point, box
import paving, plazas, spans

plazas.X0 = plazas.Y0 = plazas.OX = plazas.OY = 0; plazas.RES = .5
N = 200; y, x = (np.mgrid[:N, :N] + .5) / 2; square = box(20, 20, 80, 80); STONE, ASPHALT = 150, 120
def across(strip, cls="cycleway", seen=True):
    """A way along y = 50 across a plaza of 60 m, whose floor is strip there. What is left of it on the plaza, in square metres."""
    shine = np.where(abs(y - 50) < 2, strip, STONE).astype(np.uint8) * seen; way = dict(g=LineString([(0, 50), (100, 50)]), w=1.5, cls=cls); area = way["g"].buffer(1.5); none = shapely.Polygon(); bike = cls == "cycleway"
    b, p = plazas.whole(area if bike else none, none if bike else area, [(square, None)], [way] if bike else [], [] if bike else [way], shine); left = b if bike else p; assert abs(left.difference(square).area - area.difference(square).area) < .1, "the way beyond the plaza stays"; return left.intersection(square).area
assert across(STONE) < 1, "a strip of the same floor is only a line of the map"
assert across(ASPHALT) > 170, "a bike path of asphalt across a plaza of stone is there"
assert across(STONE, "footway") < 1 and across(ASPHALT, "footway") > 170, "the same for a footpath"
assert across(STONE, seen=False) > 170 and across(STONE, "footway", seen=False) < 1, "where the scan saw nothing a bike path stays and a footpath goes"
got = dict(plazas.floors([(square, "paving_stones"), (box(30, 30, 40, 40), "grass"), (box(0, 0, 9, 9), None), (box(0, 0, 5, 5), "metal")])); assert set(got) == {"seawalk", "grass"} and got["seawalk"].area == 3600, "what the map says, and nothing where it says nothing"
import re; code = (pathlib.Path(__file__).resolve().parents[1] / "pipeline/paving.py").read_text(); lost = [n for n in set(plazas.LAID.values()) if not re.search(rf"\b{n}\b", code)]; assert not lost, f"paving.py knows no {lost}"

# two ways side by side, one that branches off, one that crosses
line = LineString([(0, 0), (40, 0)]); assert paving.twin(line, LineString([(-10, 4), (50, 4)])).length > 38, "beside each other"
assert paving.twin(line, LineString([(20, -30), (20, 30)])) is None and paving.twin(line, LineString([(0, 0), (30, 30)])) is None and paving.twin(line, LineString([(0, 9), (40, 9)])) is None, "crossing, branching off, too far away"

# a bridge for two paths of which one is mapped 3 m longer, a longer one that turns a corner, and one that carries a road
foot = [dict(g=LineString([(0, 1), (30, 1)]), cls="footway"), dict(g=LineString([(0, 4), (27, 4)]), cls="cycleway")]; notched = box(0, 0, 30, 2.5).union(box(0, 2.5, 27, 5))
assert abs(spans.whole(notched, foot).area - notched.convex_hull.area) < .01, "the notch is closed"; corner = box(0, 0, 30, 5).union(box(0, 0, 5, 30)); assert abs(spans.whole(corner, foot).area - corner.area) < .01, "a corner stays a corner"
assert abs(spans.whole(notched, foot + [dict(g=LineString([(0, 2), (30, 2)]), cls="residential")]).area - notched.area) < .01, "a road bridge is not touched"
print("plazas ok")
