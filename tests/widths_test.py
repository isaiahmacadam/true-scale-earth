# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A path is as wide as the scan shows it, a walk and a bike path without grass between them share their strip, and where nobody can tell nothing changes. usage: python tests/widths_test.py"""
import sys
from pathlib import Path
import numpy as np
from shapely import LineString, Point, Polygon, box
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import widths

widths.X0 = widths.Y0 = widths.OX = widths.OY = 0; widths.RES = .5
N = 240; y, x = (np.mgrid[:N, :N] + .5) / 2; ASPHALT, GRASS = 130, 195; nothing, park = Polygon(), box(0, 0, 120, 120)
def lawn(*strips):
    s = np.full((N, N), GRASS, np.uint8)
    for a, b in strips: s[(y > a) & (y < b)] = ASPHALT
    return s
way = lambda at, w, cls: dict(g=LineString([(10, at), (110, at)]), w=w, cls=cls)
wide = lambda r: r["area"].intersection(LineString([(60, 0), (60, 120)])).length

r = way(60, 1.2, "footway"); widths.measure([], [r], nothing, park, lawn((58, 62))); assert abs(wide(r) - 4) < .5, f"a walk 4 m wide: {wide(r):.2f}"
r = way(60.5, 1.2, "footway"); widths.measure([], [r], nothing, park, lawn((58, 62))); assert abs(r["area"].bounds[1] - 58) < .3 and abs(r["area"].bounds[3] - 62) < .3, "also where the map's line lies off its middle"
r = way(60, 1.2, "footway"); widths.measure([], [r], nothing, park, np.full((N, N), ASPHALT, np.uint8)); assert "area" not in r, "no lawn, no edge"
r = way(60, 1.2, "footway"); widths.measure([], [r], nothing, park, (lawn((58, 62)) * .3).astype(np.uint8)); assert "area" not in r, "where the scan is weak all over nobody measures"
r = way(60, 1.2, "footway"); widths.measure([], [r], nothing, nothing, lawn((58, 62))); assert "area" not in r, "what is bright beside a street is concrete"
r = way(60, 1.2, "footway"); widths.measure([], [r], nothing, park, lawn((55, 65))); assert "area" not in r, "a yard is no path"
r = way(60, 1.2, "footway"); widths.measure([], [r], LineString([(0, 60.8), (120, 60.8)]).buffer(.5), park, lawn((57.5, 62))); assert r["area"].bounds[3] < 61.5, "not across a road"

# one strip of 7 m: a bike path of 3 m, a curb 15 cm high, a walk
curb = np.full((N, N), 5., np.float32); curb[(y > 60) & (y < 60.5)] = 5.15; bike, walk = way(58.7, 1.5, "cycleway"), way(62, 1.2, "footway")
c = widths.measure([bike], [walk], nothing, park, lawn((57, 64)), curb); assert len(c) == 1 and c[0].length > 80 and c[0].distance(Point(60, 60.25)) < .2, "the curb lies where the scan has it"
assert abs(bike["area"].bounds[1] - 57) < .3 and abs(bike["area"].bounds[3] - 60.25) < .3 and abs(walk["area"].bounds[3] - 64) < .3 and wide({"area": bike["area"].union(walk["area"])}) > 6.6, "the two meet at the curb, without a slit"
bike, walk = way(58.7, 1.5, "cycleway"), way(62, 1.2, "footway"); assert widths.measure([bike], [walk], nothing, park, lawn((57, 64)), np.full((N, N), 5., np.float32)) == [] and abs(bike["area"].bounds[3] - 60.35) < .3, "without a curb they meet in the middle"
print("ok")

# The echo of gravel is much closer to that of grass than the echo of asphalt.
pale = np.where(lawn((57, 63)) == ASPHALT, 177, 195).astype(np.uint8)
r = dict(way(60, 1.2, "path"), name="Seaside Greenway - Park", surf="gravel")
widths.measure([], [r], nothing, park, pale)
assert "area" in r and abs(wide(r) - 6) < .4, "a gravel greenway six metres wide"
for name, surf, scan in [("Creek Trail", "gravel", pale), ("Creek Greenway", "dirt", pale), ("Creek Greenway", "gravel", np.maximum(pale, 193))]:
    r = dict(way(60, 1.2, "path"), name=name, surf=surf)
    widths.measure([], [r], nothing, park, scan)
    assert "area" not in r

# A junction hides both edges on a short continuation. The far end keeps its old width.
start = dict(way(60, 1.2, "path"), name="Park Greenway", surf="gravel", g=LineString([(10, 60), (70, 60)]))
end = dict(start, g=LineString([(70, 60), (100, 60)]))
pale[:, 140:] = 177
widths.measure([], [end, start], nothing, park, pale)
assert end["area"].contains(Point(71, 62)) and not end["area"].contains(Point(97, 62))
