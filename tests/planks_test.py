# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Docks and gangways found in a laser scan: straight walks with their fingers, no strips of beach, and a slope that is not a dock. Run: python tests/planks_test.py"""
import sys, unittest
from pathlib import Path
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).parents[1] / "pipeline"))
import planks

WALK = shapely.union_all([box(20, 40, 90, 42.4)] + [box(26 + 12 * i, 42, 27.4 + 12 * i, 54) for i in range(6)])      # a walk with six fingers on one side


def scan(shape, height=.32, turn=0., seed=1):
    """A bay with docks as the scan sees it: cells of half a metre, boats between the fingers, no echo from the water."""
    rng = np.random.default_rng(seed); g = affinity.rotate(shape, turn, origin=(55, 45)); z = np.full((200, 240), np.nan); y, x = np.mgrid[:200, :240] * .5 + .25
    boats = affinity.rotate(shapely.union_all([box(29.2 + 12 * i, 43.6, 32.4 + 12 * i, 52) for i in range(6)]), turn, origin=(55, 45))
    z[shapely.contains_xy(g, x, y)] = height; on = shapely.contains_xy(boats, x, y); z[on] = 1.5; z += rng.normal(0, .015, z.shape); z[rng.random(z.shape) < .03] = np.nan; return z, g


class Planks(unittest.TestCase):
    def test_a_walk_and_its_fingers(self):
        for turn in (0, 27, 68):
            z, true = scan(WALK, turn=turn); found = planks.docks(z, np.ones(z.shape, bool)); self.assertEqual(len(found), 1, f"turned {turn}")
            both = found[0].intersection(true).area / found[0].union(true).area; self.assertGreater(both, .74, f"turned {turn}: {both:.2f} in common")
            for p in shapely.get_parts(true.difference(found[0].buffer(.6))): self.assertLess(p.area, 3, f"turned {turn}: a finger is missing")

    def test_a_beach_is_not_a_dock(self):
        y, x = np.mgrid[:200, :240] * .5 + .25; z = (y - 40) * .06 + .3 + np.random.default_rng(2).normal(0, .02, y.shape); z[y < 34] = np.nan; z[60, 60:70] = 2
        self.assertEqual(planks.docks(z, np.ones(z.shape, bool)), [])

    def test_water_between_two_docks_stays_open(self):
        z, true = scan(shapely.union_all([box(20, 30, 90, 32), box(20, 40, 90, 42)])); z[60:63, 100:103] = 3      # a pile on the dock without boats
        self.assertEqual(len(planks.docks(z, np.ones(z.shape, bool))), 2)


class Gangways(unittest.TestCase):
    def test_a_slope_with_railings(self):
        import gangways
        x0, y0 = gangways.X0 - gangways.OX, gangways.Y0 - gangways.OY; z = np.full((200, 200), np.nan); y, x = np.mgrid[:200, :200] * .5 + .25; z[x < 20] = 3.2; z[(x > 38) & (x < 41)] = .3       # a quay, 18 m of water, a dock
        way = (x >= 20) & (x <= 38) & (abs(y - 50) < .9); z[way] = (3.2 - (x - 20) / 18 * 2.9)[way]; rail = way & (abs(y - 50) > .6); z[rail] += 1.05
        gangways._Z = z; gangways.ready(box(38, 0, 41, 100).buffer(0) if not x0 and not y0 else affinity.translate(box(38, 0, 41, 100), x0, y0))
        hits = [gangways.search(((x0 + 20, y0 + q), np.array([1., 0.]))) for q in np.arange(5., 95, 1)]; good = [h for h in hits if h and h[0] > 1.62]; self.assertTrue(good, "the gangway was not found")
        best = max(good, key=lambda h: h[0]); self.assertLess(abs(best[1][1] - y0 - 50), .8); self.assertGreater(best[2][0], .98); self.assertTrue(all(abs(h[1][1] - y0 - 50) < 4 for h in good), "a gangway where there is only water")

    def test_docks_lie_on_the_sea_with_the_water_on_the_right_of_their_edge(self):
        ring = box(0, 0, 30, 30).difference(box(5, 5, 25, 25)); pond = box(100, 0, 103, 7)
        for pier in (shapely.union_all([ring, pond]), shapely.MultiPolygon([shapely.orient_polygons(ring, exterior_cw=True), pond.reverse()])):
            left = planks.afloat(pier, lambda x, y: 2.8 if x > 60 else -5.); self.assertEqual(len(left), 1, "the pier in a pond on the land is no floating dock")
            for r in [q for p in planks.wound(shapely.MultiPolygon(left)) for q in (p.exterior, *p.interiors)]:
                for (ax, ay), (bx, by) in zip(r.coords, r.coords[1:]):
                    l = np.hypot(bx - ax, by - ay); p = shapely.Point((ax + bx) / 2 - (by - ay) / l * .4, (ay + by) / 2 + (bx - ax) / l * .4); self.assertTrue(ring.contains(p), "the dock is on the left")

    def test_a_pier_hidden_below_a_building_goes_on_at_the_height_of_the_next(self):
        a, b, c = box(0, 0, 20, 8), box(20.3, 0, 40, 8), box(80, 0, 99, 8); was = planks.standing, planks.linked, planks.landings; planks.standing, planks.linked, planks.landings = lambda g, floating=None: 3.8 if g is a else planks.HIDDEN, lambda parts, ways: list(parts), lambda parts, ways, land: list(parts)
        try: _, piles = planks.together([box(-90, 0, -60, 3)], [(a, None), (b, None), (c, None)], shapely.Polygon(), [])
        finally: planks.standing, planks.linked, planks.landings = was
        self.assertEqual([h for _, h in piles], [3.8, 3.8, planks.HIDDEN])

    def test_a_building_on_a_pier_stands_on_its_deck(self):
        house = lambda x, front, *z: dict(front=front, base=front - 1, top=9., prisms=[dict(o=[[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]], i=[], z=list(q)) for q in z]); pier = [[3.1, [[0, -5], [40, -5], [40, 15], [0, 15]]]]
        on, tall, half, quay, far = B = [house(5, -4, (-5, 7), (7, 11)), house(20, -7, (-8, 3.4), (-8, 9)), house(-7, 1, (0, 9)), house(-7, 3.4, (2.4, 9)), house(80, -4, (-5, 7))]; self.assertEqual(planks.on_piers(B, pier), 3)
        self.assertEqual((on["front"], on["base"], [p["z"] for p in on["prisms"]]), (3.1, 3.1, [[3.1, 7], [7, 11]])); self.assertAlmostEqual(on["front"] + on["top"], 5); self.assertEqual([p["z"] for p in tall["prisms"]], [[3.1, 9]], "a part below the deck is left out")
        self.assertEqual((half["front"], half["base"], half.get("pier")), (3.1, 0, None), "the wall beside the pier goes on down into the water"); self.assertEqual((quay["front"], far["front"]), (3.4, -4))


if __name__ == "__main__": unittest.main()
