# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Docks that come out ragged from the laser scan have to become straight without moving. Run: python tests/straight_test.py"""
import sys, unittest
from pathlib import Path

import numpy as np, shapely
from shapely import affinity
from shapely.geometry import Point, box

sys.path.insert(0, str(Path(__file__).parents[1] / "pipeline"))
from straight import bearing, square, stairs

# a walkway with four fingers on one side
DOCK = shapely.union_all([box(0, 0, 60, 3)] + [box(8 + 14 * i, 2, 10 + 14 * i, 14) for i in range(4)])


def ragged(p, seed=1):
    """The outline as the scan sees it: in steps of half a metre, with the corners of moored boats on it."""
    rng = np.random.default_rng(seed); a, b, c, d = p.bounds; cells = [box(x, y, x + .5, y + .5) for x in np.arange(a - 1, c + 1, .5) for y in np.arange(b - 1, d + 1, .5)]
    on = [k for k in cells if p.buffer(rng.uniform(-.35, .35)).contains(k.centroid)]
    return max(shapely.get_parts(shapely.union_all(on).buffer(.05, join_style="mitre")), key=lambda g: g.area)


class Straight(unittest.TestCase):
    def test_right_angles_in_place(self):
        for deg in (0, 17, 45, 71):
            true = affinity.rotate(DOCK, deg, origin=(0, 0)); seen = ragged(true); got = square(seen)
            self.assertTrue(got.is_valid)
            self.assertGreater(got.intersection(true).area / got.union(true).area, .8, f"moved at {deg} degrees")
            self.assertLess(len(got.exterior.coords), len(seen.exterior.coords) / 3)
            away = abs((bearing(got)[0] - deg + 45) % 90 - 45); self.assertLess(away, 3, f"turned away at {deg} degrees")

    def test_a_straight_dock_stays(self):
        self.assertLess(square(DOCK).symmetric_difference(DOCK).area, .01)

    def test_curves_do_not_become_stairs(self):
        ring = Point(0, 0).buffer(20) - Point(0, 0).buffer(15); bow = ring.intersection(box(0, -30, 30, 30)); bent = shapely.LineString([(0, 0), (40, 3), (75, 25), (95, 60)]).buffer(3, cap_style="flat")
        for p in (ring, bow, bent):
            got = square(ragged(p)); self.assertLess(stairs(got), .6); self.assertGreater(got.intersection(p).area / got.union(p).area, .75)
        self.assertEqual(stairs(DOCK), 0)


if __name__ == "__main__":
    unittest.main()
