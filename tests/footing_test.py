# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/footing_test.py. The edge of a quay goes on under a high bridge, and a railing that leads onto a deck stays on it."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import shapely
from footing import DECK, aside, grounded


def line(kind, on, deck, ground, n=30):
    """A row of pieces 2 m apart, of which those in `on` were put onto the deck."""
    home = [(i * 2., 0.) for i in range(n)]; out = [[kind + (DECK if i in on else 0), x + (.4 if i in on else 0), y, 0] for i, (x, y) in enumerate(home)]; count = {0: n - len(on), DECK: len(on)}
    grounded(out, home, deck, ground, count); return [i for i, q in enumerate(out) if q[0] & DECK], out, count


under = range(10, 20)
left, out, count = line(30, under, lambda x, y: 17.4, lambda x, y: 3.)
assert not left and all(q[1] == i * 2 for i, q in enumerate(out)) and count == {0: 30, DECK: 0}, "the stones of a quay lie on the bridge above it"
assert line(16, range(10, 30), lambda x, y: 3.1 + max(0, x - 20) * .08, lambda x, y: 3. if x < 20 else -1.)[0] == list(range(10, 30)), "the railing of a ramp fell into the water"
assert line(16, range(30), lambda x, y: 17.4, lambda x, y: 3.)[0] == list(range(30)), "the railing of a bridge came down"
assert line(8, under, lambda x, y: 17.4, lambda x, y: 3.)[0] == list(under), "a lamp is no edge"
G = dict(final=dict(bike=shapely.box(0, 0, 100, 3), road=shapely.box(0, 3, 100, 12))); house = shapely.STRtree([shapely.box(40, -9, 60, -.1)])
P = aside([[10, 20, 2, 0], [10, 50, 1, 0], [7, 20, 1.5, 0], [8, 20, -2, 0]], G, house)
assert P[0][2] < -.2 and abs(P[0][1] - 20) < 1.5, "a signal stands in the bike path, or in the road beside it"
assert P[1] == [10, 50, 1, 0], "a post without room beside the path was put into a house or a road"
assert P[2:] == [[7, 20, 1.5, 0], [8, 20, -2, 0]], "a bollard or a lamp that stood well was moved"
print("footing ok")
