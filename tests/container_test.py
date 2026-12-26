# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""What the pipeline packs can be unpacked again, in every form of docs/DATA_FORMAT.md. The bytes in tests/folded.json are those that tests/format.test.js reads. Run: python tests/container_test.py"""
import gzip, importlib, json, struct, sys, unittest
from pathlib import Path
import numpy as np

ROOT = Path(__file__).parents[1]; sys.path.insert(0, str(ROOT / "pipeline"))
import container

FOLDED = json.loads((ROOT / "tests/folded.json").read_text())
TYPES = ("uint8", "int8", "uint16", "int16", "uint32", "int32")


def lists():
    """numbers of every type: any, small ones up and down, and a grid that is mostly empty"""
    r = np.random.default_rng(1)
    for t in TYPES:
        i = np.iinfo(t); yield t + "any", r.integers(i.min, i.max, 600, t, endpoint=True); yield t + "small", np.cumsum(r.integers(-3, 4, 600)).astype(t); a = np.zeros(6000, t); a[70:90] = 9; yield t + "empty", a


class Forms(unittest.TestCase):
    def test_the_game_reads_these_bytes(self):
        for t, values, want in FOLDED: a = np.array(values, t); self.assertEqual(container.fold(a).hex(), want, t); self.assertEqual(container.unfold(bytes.fromhex(want), a.dtype, a.size).tolist(), values, t)

    def test_there_and_back(self):
        for name, a in lists(): self.assertTrue(np.array_equal(container.unfold(container.fold(a), a.dtype, a.size), a), name)
        for step in (1, 2, 3): meta, back = container.unpack(container.pack({"w": 60}, dict(lists()), {k: step for k, _ in lists()})); self.assertTrue(all(back[k].dtype == a.dtype and np.array_equal(back[k], a) for k, a in lists()))

    def test_the_last_step_changes_no_number(self):
        try: import deflate                                             # only who builds a map has it
        except ImportError: self.skipTest("needs the packages of pipeline/requirements.txt")
        squeeze = importlib.import_module("24_squeeze"); old = container.pack({"w": 60, "name": "Café"}, {**dict(lists()), "f": np.linspace(0, 1, 99, dtype=np.float32), "none": np.zeros(0, np.uint16)}); new = squeeze.tight(old); (m, a), (n, b) = container.unpack(old), container.unpack(new)
        self.assertLess(len(new), len(old)); self.assertEqual(m, n); self.assertEqual(list(a), list(b)); self.assertTrue(all(a[k].dtype == b[k].dtype and a[k].tobytes() == b[k].tobytes() for k in a)); self.assertEqual(squeeze.tight(new), new)
        raw = gzip.decompress(new); kinds = {v[0] for v in json.loads(raw[4:4 + struct.unpack("<I", raw[:4])[0]])["arrays"].values()}; self.assertTrue(any(k.endswith("~") for k in kinds))


if __name__ == "__main__": unittest.main()
