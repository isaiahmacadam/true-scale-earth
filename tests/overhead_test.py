# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Trees end below bridges and walkways, and rock keeps clear of the ramps in walks.json. usage: python tests/overhead_test.py"""
import json, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import overhead
from common import OX, OY, X0, Y0

E = 100 + X0 - OX, 100 + Y0 - OY
class Here:                                     # a ramp 20 m long and 2 m wide that falls from 4 m to 1 m, east of a corner of the map
    def exists(self): return True
    def read_text(self): x, y = E; a, b, c, d = [x, y, 4], [x + 20, y, 1], [x + 20, y + 2, 1], [x, y + 2, 4]; return json.dumps([[a, b, c], [a, c, d]])
class Folder:
    def __truediv__(self, name): return Here()
overhead.CACHE = Folder(); z = overhead.lowest(); at = lambda u, v: z[100 + v, 100 + u]
assert abs(overhead.lowest(0)[101, 110] - 2.5) < .1, "the height halfway along the ramp"
assert at(10, 4) < 2.5 and at(10, -2) < 2.5, "two metres beside the ramp count"
assert at(10, 7) == overhead.NONE and at(30, 1) == overhead.NONE, "further off nothing is in the way"
import shapely; foot = shapely.box(E[0] - .3, E[1] - .3, E[0] + 20.3, E[1] + 2.3)
assert (overhead.lowest(but=[foot]) == overhead.NONE).all(), "steps that end on the shore don't push it down"
assert (overhead.lowest(but=[shapely.box(E[0] + 10, E[1] - .3, E[0] + 20.3, E[1] + 2.3)]) == z).all(), "a ramp that only passes over them still counts"
T = np.array([[E[0] + 300, E[1] + 300, 20, 0], [E[0] + 310, E[1] + 300, 20, 0], [E[0] + 320, E[1] + 300, 20, 0], [E[0] + 330, E[1] + 300, 6, 0]], float)
h = overhead.trees(T, lambda x, y: np.array([10, 3, np.nan, 10.]), lambda x, y: np.zeros(4)); assert list(h) == [9, 0, 20, 6], h
x, y = E; assert overhead.boats([[x + 18, y + 1, 0, 8, 3], [x + 18, y + 12, 0, 8, 3]], .35) == [[x + 18, y + 12, 0, 8, 3]], "a boat lies beside the ramp, not in it"
flat = lambda z: lambda x, y: np.full(len(x), float(z)); P = np.array([[17, x + 10, y + 1, 0], [17, x + 10, y + 9, 0], [8, x + 10, y + 1, 0], [35, x + 10, y + 1, 0], [35, x + 10, y + 9, 0]], float)      # there the ramp is 2.5 m high
import shapely; sea = lambda *b: shapely.box(x + b[0], y + b[1], x + b[2], y + b[3]); kinds = lambda *a: list(overhead.things(P, *a)[0][:, 0]); dry = sea(500, 500, 600, 600)
assert kinds(flat(2.), flat(1.5), dry) == [17, 8, 35], "a railing and a boulder in the ramp go, those beside it and a lamp stay"
assert len(kinds(flat(2.5), flat(0), dry)) == 5, "a railing at the foot of a ramp stays, and so does a boulder far below it"
P = np.array([[19, x + 10, y + 1.8, 0]], float); left, tops = overhead.things(P, flat(2.), flat(0), sea(-50, 2, 50, 50)); assert len(left) == 1 and np.allclose(tops, [[x + 10, y + 1.8, 2.5]]), "a railing on the outer edge of a walkway stays and stands on it"
assert overhead.things(P, flat(2.), flat(0), sea(-50, -50, 50, 0.5))[0].size == 0, "but none stands where the walkway goes on over the water"
# A narrow notch of water at the corner is visible in only one of the eight
# compass directions. The panel faces it, while a panel across the ramp does not.
corner = sea(9.4, 2, 10.6, 5)
bar = np.array([[19, x + 10, y + 1.8, np.pi / 2]])
left, tops = overhead.things(bar, flat(2.), flat(0), corner)
assert len(left) == len(tops) == 1 and abs(tops[0, 2] - 2.5) < .01
assert overhead.things(P, flat(2.), flat(0), corner)[0].size == 0
assert overhead.things(bar, flat(2.), flat(0), sea(9.4, 2, 10.6, 3.5))[0].size == 0
Folder.__truediv__ = lambda self, name: Here() if name == "walks.json" else Path("/nowhere"); top = overhead.caps(); assert abs(top[101, 110] - 2.18) < .1 and top[150, 150] > 90, "rock ends a foot below the ramp"
h = np.zeros((200, 200), np.uint16); h[101, 110], h[101, 112], h[150, 150] = 400, 400 + 1024, 400; r = overhead.rock(h, 1024, 2048); assert abs(r[101, 110] - 318) < 10 and r[101, 112] == 1424 and r[150, 150] == 400, "rock is cut down, a beach is not"
h = np.zeros((60, 60), np.uint16); h[5:50, 5:50] = 40; h[10, 10:12] = 250; h[20:23, 5:50] = 120; h[21, 20:22] = 300; h[30:35, 30:35] = 250; h[49, 40:42] = 250 + 1024; low = np.full((59, 59), -.65); low[50:] = 2.; r = overhead.lone(h, low)
assert (r[10, 10:12] == 100).all() and (r[30:35, 30:35] == 250).all() and (r[49, 40:42] == 1274).all() and (r[21, 20:22] == 100).all() and r[25, 20] == 40, "a splinter alone in the water sinks, also one on a shoal that the water covers; a rock, and what touches the land, stay"
import seams; T = 40; L = np.zeros((T * 2, T * 2), bool); L[:, :40] = True; W, g = np.zeros_like(L), np.full((T, T), 1.6, np.float32); h = np.zeros((T + 1, T + 1), np.uint16); h[:, 17:32] = 70
free, below = seams.close(L, W, h, g), seams.close(L, W, h, g, np.full((T + 1, T + 1), .3)); up = lambda q: ((q & 1023) / 100 - 1)[20, 20:24]
assert up(free).max() > 1 and up(below).max() < .31, "the strip closes the gap, but not up through a walkway"
h = np.full((T + 1, T + 1), 280, np.uint16); h[:, :20] = 280 + 2048; h[:, 18] = 200 + 2048; g[:] = 1.6; g[:, 19:] = -.85; r = seams.sink(h, g); assert np.isin(r[:, [*range(18), 19]], (244 + 2048, 245 + 2048)).all() and (r[:, 18] == 200 + 2048).all() and (r[:, 20:] == 280).all(), "what runs on below the land stays under it, up to the edge of the land, the bank before it keeps its height"
print("ok")
