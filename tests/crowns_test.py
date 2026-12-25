# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A crown that stands free is as wide as the scan shows it, and every conifer is drawn as one. usage: python tests/crowns_test.py"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import crowns, species

N = 120; y, x = (np.mgrid[:2 * N, :2 * N] + .5) / 2; top = np.full((2 * N, 2 * N), 5.); ground = np.full((N, N), 5.); shut = np.zeros((N, N), bool)
def tree(cx, cy, h, r): d = np.hypot(x - cx, y - cy); top[:] = np.where(d < r, np.maximum(top, 5 + h * (1 - .7 * d / r)), top)
tree(20, 20, 12, 2.); tree(50, 20, 12, 5.); tree(20, 60, 12, 4.); tree(26, 60, 12, 4.); [tree(100 + u, 20 + v, 12, 4.) for u, v in ((0, 0), (5, 0), (-5, 0), (0, 5), (0, -5))]; tree(60, 60, 12, 4.); tree(90, 60, 12, 3.); tree(90, 90, 12, 3.); shut[86:95, 92:99] = True
P = np.array([[20, 20], [51, 20], [20, 60], [60, 60], [90, 60], [90, 90], [100, 20], [110, 110]], float); size = np.array([12, 12, 12, 5, 11, 12, 12, 12.]); wide = np.full(8, 3.)
r, seen = crowns.measured(P, size, wide, top, ground, shut, 0, 0, many=3)
assert seen.tolist() == [True, True, True, False, True, True, False, False], seen
assert abs(r[0] - 2) < .35 and abs(r[1] - 5) < .35 and abs(r[2] - 4) < .35 and abs(r[4] - 3) < .35, f"a slim and a broad crown, one that touches its neighbour on one side, one a metre lower on the list: {r.round(2)}"
assert r[3] == r[6] == r[7] == 3, "another height, a crown among four others, and a tree younger than the scan keep the guess"

shape = lambda *n: species.look(*n) & 7
for n in [("CALLITROPSIS", "NOOTKATENSIS", "PENDULA"), ("CUPRESSOCYPARIS   X", "LEYLANDII", None), ("X CUPRESSOCYPARIS", None, None), ("THUJOPSIS", None, None), ("CUNNINGHAMIA", None, None), ("UNIDENTIFIED", "CONIFEROUS", None)]:
    assert shape(*n) in (1, 5) and species.YEARS[species.year(*n)] in ("evergreen", "cedar", "pine", "blue needles", "yew"), f"{n} is a conifer that keeps its needles"
assert shape("GLYPTOSTROBUS", None, None) == 1 and species.year("GLYPTOSTROBUS", None, None) == 12, "a conifer that drops its needles"
assert shape("UNIDENTIFIED", "DECIDUOUS", None) == 0 and shape("SALIX", "BABYLONICA", None) == 7 and shape("ACER", "RUBRUM", "KARPICK") == 2
print("ok")
