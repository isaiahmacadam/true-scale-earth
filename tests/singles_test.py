# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""No two trees stand in each other or in a lamp, and a wood stays as dense as it is. usage: python tests/singles_test.py"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import woods

LISTED, GUESSED = 16, 0
keep = lambda rows, wild=False: list(woods.singles(np.array(rows, float), np.full(len(rows), wild)))
assert keep([[0, 0, 4, LISTED], [.6, 0, 12, LISTED]]) == [False, True], "the old tree stays, the young one beside it goes"
assert keep([[0, 0, 4, LISTED], [2.2, 0, 12, GUESSED]]) == [True, False], "a listed tree goes before a guessed one"
assert keep([[0, 0, 4, LISTED], [2.2, 0, 5, LISTED]]) == [True, True], "two listed trees may stand two metres apart"
assert keep([[0, 0, 9, LISTED], [1.2, 0, 8, LISTED], [2.4, 0, 7, LISTED]]) == [True, False, True], "a tree beside one that is left out stays"
assert sum(keep([[i % 7 * .1, i % 5 * .1, 5, LISTED] for i in range(140)])) == 1, "a pile of trees without a known place is one tree"
assert keep([[0, 0, 20, GUESSED], [1, 0, 15, GUESSED]], True) == [True, True], "woods are dense"
T = np.array([[5, 5, 9, LISTED], [9, 5, 9, LISTED], [.2, 0, 9, LISTED]], float); lamps = np.array([[5, 5.3], [0, 0]]); free = lambda x, y: y < 1
t = woods.beside(T, lamps, lambda x, y: np.ones(len(x), bool)); assert abs(np.hypot(*(t[0, :2] - lamps[0])) - 1.3) < .01 and t[0, 1] < 5 and (t[1] == T[1]).all(), "a tree in a lamp steps aside, away from it, others stay"
t = woods.beside(T, lamps, free); assert (t[0] == T[0]).all() and t[2, 1] < 1 and np.hypot(*t[2, :2]) > 1.2, "never into a road or a wall"
t = woods.beside(np.array([[5, 5, 9, LISTED], [5, 3.6, 9, LISTED]], float), np.array([[5, 5.3]]), lambda x, y: np.ones(len(x), bool)); assert np.hypot(*(t[0, :2] - t[1, :2])) > 1.5, "a tree that steps aside does not step into the next one"
print("ok")
