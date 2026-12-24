# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A map is never built on outlines older than the landmark models. Run: python tests/noted_test.py"""
import hashlib, pathlib, sys, tempfile, unittest
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import common


class Noted(unittest.TestCase):
    def test_stops_when_a_model_changed(self):
        with tempfile.TemporaryDirectory() as t:
            root, cache = pathlib.Path(t), pathlib.Path(t) / "cache"; folder = root / "cities" / common.CITY / "models"; (folder / "parts").mkdir(parents=True); cache.mkdir()
            files = {"b.js": b"1", "parts/a.js": b"2"}; [(folder / n).write_bytes(b) for n, b in files.items()]
            old, common.ROOT, common.CACHE = (common.ROOT, common.CACHE), root, cache
            try:
                common.models_noted()                                           # no outlines yet: nothing to be older than
                (cache / "built.json").write_text("[]"); self.assertRaises(SystemExit, common.models_noted)
                h = hashlib.sha256(); [h.update(n.encode() + files[n]) for n in sorted(files)]; (cache / "built.sum").write_text(h.hexdigest()); common.models_noted()
                (folder / "parts" / "a.js").write_bytes(b"3"); self.assertRaises(SystemExit, common.models_noted)
            finally: common.ROOT, common.CACHE = old


if __name__ == "__main__": unittest.main()
