# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Offline tests. Run python cities/richmond/ground_test.py with the pipeline dependencies."""
import contextlib
import io
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

import laspy
import numpy as np
from shapely import box

import ground

os.environ["CITY"] = "richmond"
sys.path.insert(0, str(ground.PIPELINE))
import common


class Ground(unittest.TestCase):
    def test_lowest_ground_return_inside_extent(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "sample.las"
            scan = laspy.create()
            scan.x = np.array([9.9, 10.1, 10.2, 10.3, 11.2, 12.0])
            scan.y = np.array([20.5, 20.5, 20.6, 20.7, 21.1, 20.1])
            scan.z = np.array([0., 3., 2., 1., 4., 9.])
            scan.classification = np.array([2, 2, 2, 1, 2, 2], dtype=np.uint8)
            scan.write(path)
            low = ground.measured_ground([path], [10, 20, 12, 22])
            np.testing.assert_array_equal(low, [[2, np.inf], [np.inf, 4]])

    def test_missing_ground_cannot_pass(self):
        with self.assertRaisesRegex(ValueError, "No open site"):
            list(ground.sites(np.full((40, 40), np.inf), np.zeros((40, 40), bool)))

    def test_rejects_missing_and_extra_scans(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(common, "CACHE", Path(folder)):
            scans = common.CACHE / "laz"
            scans.mkdir()
            names = (ground.ROOT / "cities/richmond/lidar_tiles.txt").read_text().split()
            for name in names[:-1]:
                (scans / name).touch()
            with self.assertRaisesRegex(ValueError, "Expected the six"):
                ground.scan_files(common)
            (scans / names[-1]).touch()
            self.assertEqual(ground.scan_files(common), [scans / name for name in names])
            (scans / "unrelated.laz").touch()
            with self.assertRaisesRegex(ValueError, "Expected the six"):
                ground.scan_files(common)

    def test_invalid_ground_fails_before_point_selection(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(common, "CACHE", Path(folder)):
            grid = np.zeros((2000, 2000), np.float32)
            grid[7, 9] = np.nan
            np.save(common.CACHE / "ground.npy", grid)
            with self.assertRaisesRegex(ValueError, "ground.npy"):
                ground.check(common, [])
            grid[7, 9] = 0
            np.save(common.CACHE / "ground.npy", grid)
            np.save(common.CACHE / "ground4.npy", np.zeros((499, 500)))
            with self.assertRaisesRegex(ValueError, "ground4.npy"):
                ground.check(common, [])

    def test_sites_avoid_buildings_and_do_not_move_to_hide_bad_heights(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(common, "CACHE", Path(folder)):
            terrain = np.full((500, 500), 2., np.float32)
            scan = np.full((2000, 2000), 2., np.float32)
            np.save(common.CACHE / "ground.npy", scan)

            def layer(name):
                return [{"geometry": box(-510, -510, -490, -490)}] if name == "building" else []

            with patch.object(common, "layer", layer), patch.object(ground, "measured_ground", return_value=scan):
                output = io.StringIO()
                with contextlib.redirect_stdout(output):
                    np.save(common.CACHE / "ground4.npy", terrain)
                    ground.check(common, [])
                    rows = output.getvalue().splitlines()[1:]
                    self.assertEqual(len(rows), 5)
                    self.assertFalse(rows[0].startswith("489400.5 5445400.5 "))
                    terrain[248:252, 248:252] += 0.4
                    np.save(common.CACHE / "ground4.npy", terrain)
                    with self.assertRaisesRegex(ValueError, "0.30 m"):
                        ground.check(common, [])


if __name__ == "__main__":
    unittest.main()
