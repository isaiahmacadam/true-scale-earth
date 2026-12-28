# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run python tests/approaches_test.py. The end of a deck and the floor that carries on from it."""
import importlib, pathlib, pickle, sys, tempfile, unittest
from unittest.mock import patch
import numpy as np
from shapely import LineString, MultiPolygon, Point, Polygon, box, polygons, union_all

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import brims, camber
from common import X0, Y0, OX, OY

mesh = importlib.import_module("05_ground")
stairs = importlib.import_module("21_stairs")


def group():
    def way(a, b, low, high, cls="footway"):
        return dict(g=LineString([a, b]), cls=cls, z=[low, high])
    low = way((4, 4), (14, 4), 5., 8.)
    low["tips"] = [5., 9.2]
    upper = way((14, 4), (24, 4), 9.2, 9.4)
    down = way((6, 4), (6, 8), 5.6, 4., "steps")
    other = way((4, 24), (24, 24), 8., 8.)
    return dict(decks=[low, upper, down, other], road_deck=MultiPolygon([box(3, 3, 25, 5).union(box(5, 4, 7, 8)), box(3, 23, 25, 25)]),
                sea=Polygon(), lake=Polygon(), step=Polygon(), spans=Polygon(), pier=Polygon(), on_deck=[])


class Landings(unittest.TestCase):
    def test_parallel_path_below(self):
        # The street fades the upper path. A lower path close by must not take its place.
        low = np.broadcast_to(3.15 + (np.arange(64)[:, None] - 32) * .35, (64, 64)).astype(np.float32)
        mat = np.full((128, 128), 3, np.uint8)
        mat[68:] = 0
        upper, lower = [LineString([(8.5, y), (56.5, y)]) for y in (32.5, 28.5)]
        for line in (upper, upper.reverse()):
            rows, *_ = camber.pieces([line, lower], low, mat, 0, 0, [], [[8.5, 32.5]])
            ground = camber.drawn(low, rows, 0, 0)
            self.assertLess(abs(ground[32, 10] - 3.15), .1)
            self.assertLess(abs(ground[28, 10] - 1.75), .1)
            self.assertLess(rows[0][2][24], .5)

    def test_first_rideable_square(self):
        for reverse in (False, True):
            upper = np.column_stack([np.arange(15.), np.zeros(15)])
            if reverse: upper = upper[::-1]
            top = upper, np.full(15, 10.), np.full(15, .25), 2
            low = upper + [0., 3.5], np.full(15, 8.), np.ones(15), 3
            rows = [top, low]
            camber.approaches(rows, [[0., 0.]], lambda p: p[:, 0] <= -2.5)
            c, z, f, _ = rows[0]
            tip = -1 if reverse else 0
            np.testing.assert_allclose(c[tip], [-2.5, 0.])
            self.assertEqual((z[tip], f[tip]), (10., 1.))
            self.assertIs(rows[1], low)

    def test_failed_group(self):
        data = group()
        lost = brims.at_grade(data)
        self.assertEqual(len(data["decks"]), 1)
        self.assertTrue(lost.covers(Point(6, 7)))
        self.assertTrue(data["road_deck"].equals(box(3, 23, 25, 25)))
        for protect in ("water", "street", "level"):
            data = group()
            if protect == "water": data["sea"] = box(6, 0, 8, 12)
            if protect == "street": data["decks"][2]["cls"] = "primary"
            if protect == "level": data["decks"][0]["z"][-1] = 9.2
            self.assertTrue(brims.at_grade(data).is_empty)

    def test_cut_away_ground(self):
        lost = brims.at_grade(group())
        road = box(10, 0, 16, 16)
        grass = box(0, 0, 32, 16).difference(road)
        hole = box(5.5, 4, 6.5, 7)
        _, _, cells, tris = mesh.cut_tile((0, 0, [(0, road), (2, grass.difference(hole))]))
        _, tris = brims.restore(0, 0, cells, tris, lost, dict(road=road, grass=grass), mesh)
        def area(kind):
            v, t = tris[kind]
            return union_all(polygons(v[t] / 100))
        self.assertTrue(area(3).covers(hole))
        self.assertTrue(area(0).covers(Point(12, 4)))
        self.assertEqual(area(3).intersection(area(0)).area, 0)
        self.assertEqual(area(3).intersection(area(2)).area, 0)

    def test_supported_stair(self):
        rows = [[0, 5.6, 4., 6, 4, 6, 8], [1, 5.6, 4., 6, 4, 6, 8], [0, 8., 5., 6, 24, 6, 28]]
        with tempfile.TemporaryDirectory() as folder, patch.object(stairs, "CACHE", pathlib.Path(folder)):
            (stairs.CACHE / "ground.pkl").write_bytes(pickle.dumps(group()))
            self.assertEqual(stairs.raised(rows), rows[1:])

    def test_stair_beside_split(self):
        x, y = X0 - OX + .5, Y0 - OY + .5
        flight = dict(cls="steps", g=LineString([(x, y + 4), (x + 8, y + 4)]), w=1.2, z=[18., 16.])
        split = LineString([(x, y + 5.5), (x + 8, y + 5.5)])
        grid = np.zeros((5, 5), np.uint16)
        grid[2] = [3800, 3750, 3731, 3650, 3600]
        grid[3] = 3900
        before = grid.copy()
        brims.stair_cells(grid, [flight], [])
        np.testing.assert_array_equal(grid, before)
        brims.stair_cells(grid, [flight], [split])
        before[2, 2] = 3700
        np.testing.assert_array_equal(grid, before)


if __name__ == "__main__": unittest.main()
