# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A landing drawn 3 m wide that the scan shows 5 m wide is found, one drawn as wide as it is isn't. 3D made with: Claude Opus 5.6"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
import check_widths as W


def deck(half): return np.array([[[10, 30 - half, 4], [30, 30 - half, 4], [30, 30 + half, 4]], [[10, 30 - half, 4], [30, 30 + half, 4], [10, 30 + half, 4]]], float) + [W.X0 - W.OX, W.Y0 - W.OY, 0]


def test_widths():
    scan, ground = np.zeros((120, 120)), np.zeros((60, 60)); scan[54:66, 20:60] = 4.05      # 5 to 6 m wide, 20 m long
    assert len(W.narrow(deck(1.5), scan, ground, shapely.Polygon())) > 60 and len(W.narrow(deck(2.5), scan, ground, shapely.Polygon())) == 0


if __name__ == "__main__": test_widths(); print("ok")
