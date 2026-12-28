# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A shop without a wall on its own lot can move next door, but not across its street."""
import importlib, json, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import numpy as np, shapely

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
shops = importlib.import_module("11_shops")


def block(x, y, n):
    ring = np.array([[x, y], [x + 10, y], [x + 10, y + 6], [x, y + 6]], float)
    return dict(tile=(0, 0), n=n, front=0, parts=[([ring], 0, 5)])


class ShopSide(unittest.TestCase):
    def place(self, buildings, reverse=False, parcel=True, addresses=(), corner=False, spur=False, marks=None, footprints=()):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            city = root / "cities" / "test"
            city.mkdir(parents=True)
            row = dict(name="Test", kind="cafe", at=[["A Street", 20, 0, 20]])
            (city / "shops.json").write_text(json.dumps([row]))
            (city / "landmarks.json").write_text(json.dumps(marks or {}))
            (root / "buildings.json").write_text(json.dumps(footprints))
            road = [[-100, 0], [100, 0]]
            streets = [dict(name="A Street", line=road[::-1] if reverse else road, w=10)]
            if corner:
                streets.append(dict(name="B Street", line=[[9, 6], [9, 18]], w=5))
                if spur: streets.append(dict(name="A Street", line=[[1.5, 16], [1.5, 19]], w=5))
            with patch("modelled.CACHE", root), patch.multiple(shops, ROOT=root, OUT=root, CITY="test", write=lambda *args: 0, buildings=lambda: buildings, streets=lambda: streets,
                                city_layer=lambda name: addresses if name == "addresses" else [dict(g=shapely.box(-5, 7, 5, 32))] if parcel else []):
                placed = shops.main()
                return [s["no"] for s in placed] if corner else [s["n"] for s in placed if s["no"] > 0]

    def test_widening_the_lot_stops_at_the_road(self):
        opposite = block(-5, -17, 1)
        self.assertEqual(self.place([opposite]), [])
        self.assertEqual(self.place([opposite, block(12, 12, 2)], reverse=True), [2])

    def test_the_limit_includes_the_alignment_allowance(self):
        self.assertEqual(self.place([block(26, 12, 3)]), [])
        self.assertEqual(self.place([block(21, 12, 4)]), [4])
        self.assertEqual(self.place([block(21, 12, 4)], parcel=False), [])

    def test_a_corner_window_has_its_own_side_check(self):
        wall = block(-5, 8, 1)
        self.assertEqual(self.place([wall], corner=True), [-20, 20])
        self.assertEqual(self.place([wall], corner=True, spur=True), [20])

    def test_a_low_shop_under_a_roof_the_game_can_raise(self):
        wall = block(-5, 15, 1)
        ring = wall["parts"][0][0]
        wall["parts"] = [(ring, 0, 2.6)]
        self.assertEqual(self.place([wall]), [1])
        wall["parts"] = [(ring, 0, 2)]
        self.assertEqual(self.place([wall]), [])

    def test_a_low_neighbour_cannot_take_another_buildings_shop(self):
        low = block(-5, 8, 2)
        low["parts"] = [(low["parts"][0][0], 0, 2.6)]
        own = block(40, 12, 1)
        own["parts"].append(([np.array([[-1, 18], [1, 18], [1, 24], [-1, 24]], float)], 0, 5))
        self.assertEqual(self.place([own, low]), [1])

    def test_a_bend_crossed_twice_ends_on_the_same_side(self):
        bend = shapely.LineString([[-5, 0], [5, 0], [5, 5], [-5, 5]])
        self.assertFalse(shops.opposite((0, -2), (0, 8), bend))
        self.assertTrue(shops.opposite((0, -2), (0, 2), bend))
        self.assertFalse(shops.opposite((-1, 4), (1, 4), bend))
        tip = shapely.LineString([[-2, 1], [0, 0], [2, 1]])
        self.assertFalse(shops.opposite((-5, 0), (5, 0), tip))

    def test_same_address_on_several_parcels(self):
        points = [dict(std_street="A ST", civic_number="20", g=shapely.Point(x, y)) for x, y in [(0, 20), (45, 14), (45, -14)]]
        self.assertEqual(self.place([block(40, 12, 1)], addresses=points), [1])
        self.assertEqual(self.place([block(40, 12, 1)], addresses=points, parcel=False), [1])
        self.assertEqual(self.place([block(40, -17, 2)], addresses=points), [])
        self.assertEqual(self.place([block(40, 12, 1)], addresses=[dict(r, civic_number=22) for r in points]), [])

    def test_the_survey_is_in_another_wing_of_the_same_building(self):
        rear = block(40, 12, 1)
        rear["parts"].append(([np.array([[-1, 18], [1, 18], [1, 24], [-1, 24]], float)], 0, 5))
        self.assertEqual(self.place([rear]), [1])

    def test_only_a_model_with_its_own_shops_takes_the_survey_point(self):
        wall = block(12, 12, 1)
        footprint = lambda k, x: dict(id=k, name=None, prisms=[dict(o=[[x, 17], [x + 4, 17], [x + 4, 23], [x, 23]])])
        marks = {"a": dict(model="hall", own_shops=True), "b": dict(model="hall")}
        # Both outlines share a parcel and the same model file.
        self.assertEqual(self.place([wall], marks=marks, footprints=[footprint("a", 1), footprint("b", -3)]), [1])
        self.assertEqual(self.place([wall], marks=marks, footprints=[footprint("a", -3), footprint("b", 1)]), [])


if __name__ == "__main__": unittest.main()
