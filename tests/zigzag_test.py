# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/zigzag_test.py. A folded ramp climbs evenly, its runs lie side by side, the stairs meet it at every bend, and nobody can fall off."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import shapely
from shapely import LineString, Point, Polygon
import zigzag

ramp = LineString([(0, 0), (12, 0), (12, 1.6), (0, 4), (12, 4), (12, 5.6), (0, 8), (12, 8)]); stairs = LineString([(0, 0), (0, 8), (0, 12)])
made = zigzag.build(ramp, 10., 13., 2., (stairs, 10., 13., 2.4), lambda x, y: 8.); plates = [Polygon([c[:2] for c in p]) for p in made["plates"]]
assert len(zigzag.bends(ramp, stairs)) == 3 and all(p.is_valid for p in plates)
total = shapely.union_all(plates); assert sum(p.area for p in plates) - total.area < .02 * total.area, "no two plates in one place"
for t in (.1, .3, .5, .7, .9):
    p = ramp.interpolate(t, normalized=True); on = [q for q, g in zip(made["plates"], plates) if g.distance(p) < .01]; assert on, f"nothing to stand on at {p}"
    assert min(abs(sum(c[2] for c in q) / len(q) - (10 + 3 * t)) for q in on) < .45, f"wrong height at {p}"
f = made["flights"]; assert f[0][1] == 10 and f[-1][2] == 13 and all(abs(a[2] - b[1]) < .01 for a, b in zip(f, f[1:])), "each flight begins where the one below it ends"
assert all(abs(b - a) / l.length < .7 for l, a, b in f), "steps, no ladder"
level = [min(c[2] for c in q) for q in made["plates"] if max(c[2] for c in q) - min(c[2] for c in q) < .01]; bend = 10 + 3 * ramp.project(Point(0, 4)) / ramp.length; assert any(abs(z - bend) < .02 for z in level), "a landing at the height of the ramp's bend"
rails = [LineString([c[:2] for c in r]) for r in made["rails"]]; assert min(r.distance(Point(13, 3)) for r in rails) < 1.2 and min(r.distance(Point(6, -1)) for r in rails) < .3, "railings along the outside"
assert min(r.distance(Point(0, 0)) for r in rails) > .8, "one can walk in at the foot"
alone = zigzag.build(ramp, 10., 13.); assert not alone["flights"] and alone["plates"], "a ramp without stairs"
print("zigzag ok")
