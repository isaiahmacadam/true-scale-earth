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

    def test_a_walk_between_two_rows_of_boathouses_floats(self):
        walk, pier = box(0, 0, 30, 2.4), box(60, 0, 90, 8); was = planks.surveyed, planks.standing, planks.linked, planks.landings; planks.surveyed, planks.standing, planks.linked, planks.landings = lambda piles, land: piles, lambda g, floating=None: 3.3, lambda parts, ways: list(parts), lambda parts, ways, land: list(parts)
        try: docks, piles = planks.together([box(-20, -12, 40, -9)], [(walk, None), (pier, None)], shapely.Polygon(), [], shapely.union_all([box(-2, -10, 32, .9), box(-2, 1.5, 32, 12)]))
        finally: planks.surveyed, planks.standing, planks.linked, planks.landings = was
        self.assertEqual(len(piles), 1); self.assertTrue(piles[0][0].equals(pier)); self.assertTrue(any(d.intersection(walk).area > 60 for d in docks))

    def test_a_pier_hidden_below_a_building_goes_on_at_the_height_of_the_next(self):
        a, b, c = box(0, 0, 20, 8), box(20.3, 0, 40, 8), box(80, 0, 99, 8); was = planks.surveyed, planks.standing, planks.linked, planks.landings; planks.surveyed, planks.standing, planks.linked, planks.landings = lambda piles, land: piles, lambda g, floating=None: 3.8 if g is a else planks.HIDDEN, lambda parts, ways: list(parts), lambda parts, ways, land: list(parts)
        try: _, piles = planks.together([box(-90, 0, -60, 3)], [(a, None), (b, None), (c, None)], shapely.Polygon(), [])
        finally: planks.surveyed, planks.standing, planks.linked, planks.landings = was
        self.assertEqual([h for _, h in piles], [3.8, 3.8, planks.HIDDEN])

    def test_a_boat_under_a_roof_makes_way_for_a_walk_at_the_end_of_its_berth(self):
        import berths
        a, b = [0., 0., 0., 9., 3.3, 0], [0., 5.5, 0., 9., 3.3, 0]; walk = box(4.2, -3, 6, 3)
        kept = berths.roofed([a, b], [walk]); self.assertEqual(len(kept), 2); self.assertLess(kept[0][0], -.2); self.assertEqual(kept[1][:2], b[:2]); self.assertFalse(berths.hulls(kept[0])[0].intersects(walk))
        self.assertEqual(berths.roofed([a, b], [box(-6, -.5, 6, .5)]), [b], "a walk along the whole berth leaves no room")

    def test_a_building_on_a_pier_stands_on_its_deck(self):
        house = lambda x, front, *z: dict(front=front, base=front - 1, top=9., prisms=[dict(o=[[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]], i=[], z=list(q)) for q in z]); pier = [[3.1, [[0, -5], [40, -5], [40, 15], [0, 15]]]]
        on, tall, half, quay, far = B = [house(5, -4, (-5, 7), (7, 11)), house(20, -7, (-8, 3.4), (-8, 9)), house(-7, 1, (0, 9)), house(-7, 3.4, (2.4, 9)), house(80, -4, (-5, 7))]; self.assertEqual(planks.on_piers(B, pier), 3)
        self.assertEqual((on["front"], on["base"], [p["z"] for p in on["prisms"]]), (3.1, 3.1, [[3.1, 7], [7, 11]])); self.assertAlmostEqual(on["front"] + on["top"], 5); self.assertEqual([p["z"] for p in tall["prisms"]], [[3.1, 9]], "a part below the deck is left out")
        self.assertEqual((half["front"], half["base"], half.get("pier")), (3.1, 0, None), "the wall beside the pier goes on down into the water"); self.assertEqual((quay["front"], far["front"]), (3.4, -4))

    def test_railings_leave_the_way_open_where_a_pier_or_a_gangway_begins(self):
        quay = lambda x, y: 3. if y < 0 else np.nan; out = np.pi / 2; pier, way = [3.1, [[0, -2], [3, -2], [3, 20], [0, 20]]], [20, -.5, 20, 15, 0, 1.6]
        pier[1] = [[0, -.1], [3, -.1], [3, 20], [0, 20]]; rails = [(1, -2.3, out), (1.5, -.3, out), (6, -.3, out), (3.3, 9, 0), (3.6, -.3, out), (-.5, -.3, out), (20, -.3, out), (21.2, -.3, out), (22.4, -.3, out), (20.7, 3, 0)]
        go = planks.in_the_way(rails, [way], [pier], quay); nan = np.isnan(go); self.assertEqual(list(np.flatnonzero(nan)), [1, 6], "no room for these beside the opening"); self.assertEqual(list(np.flatnonzero(go == 0)), [0, 2, 3, 8, 9])
        x = np.array([r[0] for r in rails]) - np.sin(out) * go; self.assertAlmostEqual(x[4], 4, 1); self.assertAlmostEqual(x[5], -1, 1); self.assertAlmostEqual(x[7], 21.75, 1)      # each now ends where the opening begins
        self.assertFalse(planks.in_the_way(rails[1:2], [], [[5., pier[1]]], quay).any(), "a deck two metres above the quay is no way on")
        self.assertFalse(planks.in_the_way(rails[1:2], [], [[pier[0], [[0, -.1], [3, -.1], [3, 2], [0, 2]]]], quay).any(), "a strip of deck along the quay leads nowhere")

    def test_a_pier_gets_its_edges_from_the_scan(self):
        def scan(x, y): return np.where((abs(x) < 3) & (y > -9) & (y < 30) | (y <= -9), 3.5, np.where(abs(y + 11) < 4, 2, .1))      # a pier six metres wide that begins at a quay
        line = shapely.LineString([(1.5, -9), (2.5, 27)]).buffer(1.3); g = planks.edged(planks.edged(planks.placed(line, 3.5, scan), 3.5, scan), 3.5, scan); x0, y0, x1, y1 = g.bounds
        self.assertAlmostEqual(x0, -3, delta=.35); self.assertAlmostEqual(x1, 3, delta=.35); self.assertAlmostEqual(y1, 30, delta=.35); self.assertLess(y0, -8.5); self.assertGreater(g.area, .95 * 6 * 39)
        right = shapely.box(-3, -9, 3, 30); self.assertLess(planks.edged(right, 3.5, scan).symmetric_difference(right).area, 8, "one that is right stays")
        off = planks.placed(shapely.box(-1, 102, 11, 114), 3.5, lambda x, y: np.where((abs(x - 2) < 6) & (abs(y - 106) < 6), 3.5, np.nan)); self.assertAlmostEqual(off.centroid.x, 2, delta=.6); self.assertAlmostEqual(off.centroid.y, 106, delta=.6)

    def test_two_piers_at_one_height_share_no_deck(self):
        big, walk = shapely.box(0, 0, 20, 20), shapely.box(-15, 5, 6, 9); out = planks.parted([(walk, 3.9), (big, 3.95), (walk, 6.)]); self.assertEqual([round(g.area) for g, _ in out], [60, 400, 84]); self.assertLess(out[0][0].distance(big), .1)

    def test_no_planks_lie_on_the_paving(self):
        path = box(-50, -4, 50, 0); (a, _), (b, _) = planks.begin([(box(0, -2, 3, 20), 3.), (box(-20, -3, 20, 1), 3.)], path); self.assertAlmostEqual(a.bounds[1], -.3); self.assertEqual(b.area, 160, "a boardwalk stays")

    def test_the_granite_wall_lies_flush_where_a_pier_begins(self):
        import promenade
        s = np.arange(0, 40.1, 2.); run = (np.column_stack([s, 0 * s]), 3 + s * .02, 0 * s, 3.05 + s * .02); q, t, u, cap = promenade.opened(run, [box(10.9, -5, 13.6, 20), box(-9, 3, 50, 9)]); L = np.diff(q[:, 0]); mid = q[:-1, 0] + L / 2
        self.assertTrue(((L > .3) & (L < 3.4)).all()); low = cap[:-1] - t[:-1] < -.2; self.assertTrue((low == ((mid > 10.9) & (mid < 13.6))).all()); self.assertAlmostEqual(L[low].sum(), 2.7, 1); self.assertEqual(len(t), len(cap)); self.assertIs(promenade.opened(run, [box(0, -1, 30, 1)]), run, "a pier as long as a street is no gap in the wall")


if __name__ == "__main__": unittest.main()
