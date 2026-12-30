# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A new city must lie where it really is, and what helpers note about a front must reach the right building. Run: python tests/world_test.py"""
import copy, json, sys, tempfile, unittest
import numpy as np
from pathlib import Path

ROOT = Path(__file__).parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
sys.path.insert(1, str(ROOT / "tools"))
import check_lists, check_place, looks
from check_place import wrong_neighbours, wrong_place, wrong_seasons, wrong_sources

CITY = json.loads((ROOT / "cities/vancouver/city.json").read_text())


def at(crs, half=1000, **more):
    """Vancouver's city.json as somebody would fill it in with another map system."""
    from pyproj import Transformer
    c = copy.deepcopy(CITY); w = c["where"]; x, y = Transformer.from_crs(4326, crs, always_xy=True).transform(w["lon"], w["lat"])
    return {**c, "crs": crs, "origin": [x, y], "extent": [x - half, y - half, x + half, y + half], **more}


class Place(unittest.TestCase):
    def test_data_only_cities_pass_the_place_check(self):
        for config in (ROOT / "cities").glob("*/city.json"):
            city = config.parent.name
            if check_place.data_only(city):
                with self.subTest(city=city):
                    self.assertEqual(check_place.main(city), 0)

    def test_only_an_unbuilt_stage_zero_city_has_no_surfaces_to_check(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            manifest = root / "public/data/town/city.json"
            manifest.parent.mkdir(parents=True)
            places = root / "public/places.json"
            places.write_text("{}")
            region = root / "packs/regions/region.json"
            region.parent.mkdir(parents=True)
            region.write_text('{"cities":[{"id":"town","state":"data-checked"}]}')
            self.assertTrue(check_place.data_only("town", root))
            self.assertFalse(check_place.data_only("other", root))
            manifest.write_text("{}")
            self.assertFalse(check_place.data_only("town", root))
            manifest.unlink()
            places.write_text('{"town":{}}')
            self.assertFalse(check_place.data_only("town", root))
            places.write_text("{}")
            region.write_text('{"cities":[{"id":"town","state":"core-started"}]}')
            self.assertFalse(check_place.data_only("town", root))


    def says(self, city, word): self.assertTrue(any(word in w for w in wrong_place(city)), wrong_place(city))

    def test_vancouver_is_right(self): self.assertEqual(wrong_place(CITY), [])
    def test_feet(self): self.says(at("EPSG:2285"), "metres are needed")
    def test_degrees(self): self.says(at("EPSG:4326"), "counts in degrees")
    def test_stretched_web_map(self): self.says(at("EPSG:3857"), "in reality")
    def test_grid_of_another_zone(self): self.says(at("EPSG:32612"), "true north")
    def test_too_large(self): self.says(at("EPSG:3157", half=9000), "too much")
    def test_somewhere_else(self): self.says(at("EPSG:3157", where={"lat": 48.43, "lon": -123.37, "tz": "America/Vancouver"}), "lies outside")
    def test_clock(self): self.says({**CITY, "where": {k: v for k, v in CITY["where"].items() if k != "clock"}}, "8:33 PM")
    def test_heights_above_the_sea(self):
        for h in ("WGS84 ellipsoid", "GPS", "", "unknown"): self.says({**CITY, "heights": h}, "above sea level")
    def test_side_of_the_road(self): self.says({k: v for k, v in CITY.items() if k != "drives"}, "side of the road")
    def test_seasons_of_the_other_half_of_the_world(self):
        self.assertEqual(wrong_seasons(CITY["seasons"], -33.9)[0][:19], "seasons: Summer on "); self.assertEqual(wrong_seasons({"Summer": 15, "Winter": 196}, -33.9), []); self.assertEqual(wrong_seasons({}, 1.3), [])
    def test_no_ground_belongs_to_two_cities(self):
        x0, y0, x1, y1 = CITY["extent"]; beside = {**CITY, "name": "Beside", "extent": [x1, y0, x1 + 2000, y1]}; self.assertEqual(wrong_neighbours(CITY, [beside]), []); self.assertIn("Beside", wrong_neighbours(CITY, [{**beside, "extent": [x1 - 500, y0, x1 + 2000, y1]}])[0])
    def test_bbox_too_small(self): self.says(at("EPSG:3157", bbox=[-123.121, 49.282, -123.12, 49.283]), "must cover")
    def test_unfinished(self): self.says(json.loads((ROOT / "templates/city/city.json").read_text()), "TODO")
    def test_half_filled_in(self):
        begun = {**at("EPSG:32612"), "seasons": "TODO"}
        self.says(begun, "TODO: seasons"); self.says(begun, "true north")
        self.assertEqual(len(wrong_place({**CITY, "seasons": "TODO"})), 1)

    def test_licences(self):
        good = {k: "x" for k in ("what", "name", "by", "surveyed", "area")} | {"url": "https://example.org"}
        for l in ("ODbL 1.0", "CC0 1.0", "Open Government Licence 3.0", "public domain"): self.assertEqual(wrong_sources([{**good, "licence": l}]), [])
        for l in ("CC BY-NC 4.0", "CC BY-SA 4.0", "CC-BY-ND 4.0", "non-commercial use only"): self.assertIn("can't go", wrong_sources([{**good, "licence": l}])[0])
        self.assertIn("written yes", wrong_sources([{**good, "licence": "CC BY 4.0"}])[0]); self.assertEqual(wrong_sources([{**good, "licence": "CC BY 4.0", "permission": "https://example.org/letter"}]), [])


class Lists(unittest.TestCase):
    PLACES = np.array([(10. * k, 50.) for k in range(10)])

    def test_what_the_city_lists_has_to_stand_there(self):
        self.assertEqual(check_lists.missing(self.PLACES, self.PLACES + 1), (0, [])); self.assertEqual(check_lists.missing(self.PLACES, self.PLACES[:4]), (6, [((50, 50), 6, 10)]))
        self.assertEqual(check_lists.missing(self.PLACES, self.PLACES[:7]), (3, []))                          # a few that are gone are normal
        self.assertEqual(check_lists.missing(self.PLACES, self.PLACES[:0])[0], 10)
        self.assertEqual(check_lists.missing(self.PLACES * [.2, 1], self.PLACES[:1])[0], 9)                  # one tree can't stand for two

    def test_a_square_with_a_reason_is_left_alone_until_it_gets_worse(self):
        why = [{"rule": "list", "what": "tree", "at": [50, 50], "value": 6}]; self.assertEqual(check_lists.missing(self.PLACES, self.PLACES[:4], why)[1], [])
        self.assertEqual(len(check_lists.missing(self.PLACES, self.PLACES[:3], why)[1]), 1); self.assertEqual(len(check_lists.missing(self.PLACES, self.PLACES[:4], why, "lamp")[1]), 1)


class Notes(unittest.TestCase):
    HEAD = "lat,lon,number,storeys,wall,colour,ground_floor,recognise,link,photographer,date,link_2,photographer_2,date_2\n"
    B = {"id": "27b09a59-ce53", "sub": None, "cls": "office", "top": 12, "front": 0, "area": 300, "name": None}

    def setUp(self): looks._rows = {}, {}; self.land, looks.on_land = looks.on_land, lambda *_: False        # no downloaded land use is needed here
    def tearDown(self): looks._rows = None; looks.on_land = self.land

    def test_a_note_finds_its_building_or_none(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "a.csv").write_text(self.HEAD + "1.0,2.0,,,brick,,,,https://a.org,Robin,2026,,,\n50.0,2.0,,,brick,,,,https://a.org,Robin,2026,,,\n3.0,4.0,,3,,,,,https://a.org,Robin,2026,,,\n")
            found = looks.notes(Path(d), lambda lon, lat: (lon, lat))
        self.assertEqual(len(found), 2); self.assertEqual(list(looks.noted(found, [(0, 0, 100, 1), (-8, -9, 12, 11)])), [1])

    def test_one_photographer_is_used_and_two_are_known(self):
        note = {"wall": "brick", "colour": "#8f4a37", "link_2": ""}; style, colour, _, flags = looks.look(self.B, 0, 0, {}, note)
        self.assertEqual((style, colour, flags >> 3 & 3), ("brick", "#8f4a37", looks.MATERIAL)); self.assertEqual(looks.look(self.B, 0, 0, {}, {**note, "link_2": "https://b.org"})[3] >> 3 & 3, looks.COLOUR)
        self.assertEqual(looks.look(self.B, 0, 0, {"color": "#112233"}, note)[1], "#112233")                  # a hand-set look wins

    def test_without_notes_nothing_changes(self): self.assertEqual(looks.look(self.B, 0, 0, {}), looks.look(self.B, 0, 0, {}, None))


if __name__ == "__main__": unittest.main()
