# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Needless corners go from the ground, no gap opens, and the container gives back what was put in. Run: python tests/thin_test.py"""
import pathlib, sys, unittest
import numpy as np, shapely
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import container, thin


def cut(polys):
    """{material: polygon in cm} -> {material: (corners, triangles)}"""
    out = {}
    for m, p in polys.items():
        t = [q for q in shapely.get_parts(shapely.constrained_delaunay_triangles(p))]; c = np.array([np.array(q.exterior.coords)[:3] if q.exterior.is_ccw else np.array(q.exterior.coords)[2::-1] for q in t]).astype(int)
        u, i = np.unique(c.reshape(-1, 2), axis=0, return_inverse=True); out[m] = u, i.reshape(-1, 3)
    return out


def area(v, i): q = np.asarray(v, float)[i]; return ((q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])) / 2


class Thin(unittest.TestCase):
    def setUp(self):
        a = np.linspace(0, 2 * np.pi, 400, endpoint=False); lawn = shapely.Polygon(np.round(np.column_stack([400 + 250 * np.cos(a), 400 + 250 * np.sin(a)]))); self.lawn = lawn; self.rest = shapely.box(0, 0, 800, 800).difference(lawn)

    def test_round_lawn(self):
        old = cut({2: self.lawn, 11: self.rest}); new = thin.thin(old)
        self.assertLess(sum(len(i) for _, i in new.values()), sum(len(i) for _, i in old.values()) / 5)
        self.assertTrue(all((area(*t) > 0).all() for t in new.values()))                       # nothing turned over
        self.assertAlmostEqual(sum(area(*t).sum() for t in new.values()), 640000)               # and no gap
        drawn = shapely.union_all(shapely.polygons(np.asarray(new[2][0], float)[new[2][1]])); self.assertLess(shapely.hausdorff_distance(drawn.boundary, self.lawn.boundary), 2.5 * thin.ROUGH)

    def test_curb_stays(self):
        old = cut({2: self.lawn, 0: self.rest}); new = thin.thin(old); self.assertEqual({tuple(p) for p in old[2][0].tolist()}, {tuple(p) for p in new[2][0].tolist()})

    def test_container(self):
        r = np.random.default_rng(1); a = dict(gv=r.integers(0, 65536, 1000).astype(np.uint16), ti=r.integers(0, 2 ** 32, 999).astype(np.uint32), dedge=r.integers(-32768, 32767, 10).astype(np.int16), tv=np.zeros(0, np.uint16), xy=np.arange(5, dtype=np.int16))
        meta, b = container.unpack(container.pack({"x": 1}, a, container.STEPS)); self.assertEqual(meta, {"x": 1})
        for k in a: self.assertEqual(a[k].dtype, b[k].dtype); np.testing.assert_array_equal(a[k], b[k])


if __name__ == "__main__": unittest.main()
