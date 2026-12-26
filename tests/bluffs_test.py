# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python3 tests/bluffs_test.py: which banks count as overgrown bluffs (pipeline/bluffs.py), and that shrubs keep apart."""
import sys, unittest; from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import bluffs


def shore(rise=8., wide=8, leaves=2.):
    """60 m of shore: the sea in the south, a beach, then a bank `wide` metres deep and `rise` high with leaves on it, then a lawn."""
    y = np.arange(80)[:, None] * np.ones((1, 60)); ground = np.clip((y - 20) / wide, 0, 1) * rise + 1; bank = (y >= 20) & (y < 20 + wide)
    return ground.astype(np.float32), (ground + np.where(bank, leaves, 0)).astype(np.float32), np.maximum(y - 9, 0)


class Bluffs(unittest.TestCase):
    def test_an_overgrown_bank_is_found_and_no_more(self):
        g, top, dry = shore(); m = bluffs.find(g, top, dry, np.zeros(g.shape, bool)); self.assertTrue(m[22:26, 10:50].all()); self.assertFalse(m[:16].any()); self.assertFalse(m[33:].any())

    def test_a_bare_wall_and_a_gentle_lawn_are_none(self):
        none = np.zeros((80, 60), bool); self.assertFalse(bluffs.find(*shore(leaves=0), none).any()); self.assertFalse(bluffs.find(*shore(rise=2., wide=20), none).any())

    def test_houses_and_ways_stay_free(self):
        g, top, dry = shore(); taken = np.zeros(g.shape, bool); taken[:, 28:32] = True; self.assertFalse(bluffs.find(g, top, dry, taken)[taken].any())

    def test_shrubs_keep_apart_and_the_tallest_come_first(self):
        g, top, dry = shore(); tall = top - g + np.random.default_rng(1).random(g.shape); m = bluffs.find(g, top, dry, np.zeros(g.shape, bool)); s = bluffs.shrubs(m, tall); p = np.array([q[:2] for q in s])
        far = np.hypot(*(p[:, None] - p[None]).transpose(2, 0, 1)); self.assertGreater(len(s), 20); self.assertGreaterEqual(far[far > 0].min(), bluffs.APART); self.assertEqual([q[2] for q in s], sorted((q[2] for q in s), reverse=True))

    def test_what_is_packed_comes_back(self):
        rows = [[5, 3, 40, 42, 47], [6, 2, 41, 40, 43], [6, 9, 12], [7, 4, 50, 51], [90, 1, 7]]; packed, plants = bluffs.pack(rows, [[4, 5, 1.5], [2, 9, 3.0]]); self.assertEqual(bluffs.unpack(packed), rows); self.assertEqual(plants, [[2, 9, 3.0], [2, -4, 1.5]])

    def test_what_is_written_lies_inside_its_areas(self):
        import json; d = json.loads((bluffs.ROOT / "cities/vancouver/bluffs.json").read_text()); inside = lambda x, y: any(a <= x < c and b <= y < e for a, b, c, e in (q["box"] for q in d["areas"]))
        self.assertTrue(all(inside(x, y) and inside(x + len(z) - 1, y) for y, x, *z in bluffs.unpack(d["skin"]))); self.assertTrue(all(inside(x, y) for x, y in np.cumsum([q[:2] for q in d["shrubs"]], 0))); self.assertGreater(bluffs.cells().sum(), 1e4)


if __name__ == "__main__": unittest.main()
