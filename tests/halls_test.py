# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python tests/halls_test.py: large halls get the roof that the scan shows, and nothing else does."""
import math, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
import halls
from shapely.geometry import Polygon

L, W, TURN = 60., 40., .6
c, s = math.cos(TURN), math.sin(TURN)
out = lambda u, v: [c * u - s * v, s * u + c * v]


def hall(shape):
    """A hall of L by W, turned by TURN on ground 4 m high, whose roof has the height `shape(v)` at v from -W/2 to W/2 across it."""
    b = dict(id="a", name=None, src="lidar", front=4., area=L * W, prisms=[dict(o=[out(*q) for q in ((-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2))], i=[], z=[3.5, 10.])]); rng = np.random.default_rng(1)
    def scan(x, y): v = -s * x + c * y; return 4 + shape(v) + rng.normal(0, .08, x.shape)
    return halls.roof(b, scan)


at = lambda r, v: r[1] + min(e + k * v for k, e in r[0][2])
r = hall(lambda v: 25 - np.abs(v)); assert abs((r[0][0] - TURN + .1) % math.pi - .1) < .01 and abs(r[0][1] - 20) < .3 and abs(r[1] - 5) < .3 and len(r[0][2]) == 2, r
off = lambda v: np.minimum(25 - .9 * (v - 6), 25 + .9 * (v - 6)); r = hall(off); assert all(abs(at(r, v) - off(v)) < .3 for v in (-19, -5, 6, 12, 19)), ("a ridge beside the middle", r)
dome = lambda v: 20 - v * v / 40; r = hall(dome); assert len(r[0][2]) == halls.ARCH and all(abs(at(r, v) - dome(v)) < .6 for v in (-19, -8, 0, 8, 19)), ("a round roof", r)
assert hall(lambda v: 0 * v + 12) is None, "a flat roof"
assert hall(lambda v: np.where(np.abs(v) < 8, 30., 10.)) is None, "a tower on a podium"
assert hall(lambda v: 10 + .3 * v) is None, "a roof that only slopes one way"
ridge = lambda b: max(p["z"][1] + (p["wing"][1] if "wing" in p else 0) for p in b["prisms"]) - b["front"] + (b["hall"][1] if b.get("hall") else 0)
B = [dict(id="a", name=None, src="lidar", front=4., area=L * W, top=1, prisms=[dict(o=[out(*q) for q in ((-L / 2, -W / 2), (L / 2, -W / 2), (L / 2, W / 2), (-L / 2, W / 2))], i=[], z=[3.5, z]) for z in (10., 14., 18.)])]
for b in B: b["c"] = [0, 0]
one = halls.fit(B, set(), lambda x, y: 29 - np.abs(-s * x + c * y), lambda f, q: [f(v) for v in q]); assert len(one) == 1 and one[0][3] == 3 and len(B[0]["prisms"]) == 1 and abs(B[0]["prisms"][0]["z"][1] - 9) < .3 and abs(ridge(B[0]) - 25) < .3
# a hall with a flat rim around it: the rim stays, the roof stands on it
rim = lambda x, y: np.where(np.abs(-s * x + c * y) < 13, 24 - .6 * np.abs(-s * x + c * y), 9.); box = lambda l, w: [out(*q) for q in ((-l, -w), (l, -w), (l, w), (-l, w))]
b = dict(id="b", name=None, src="lidar", front=4., area=L * W, c=[0, 0], top=1, prisms=[dict(o=box(30, 20), i=[], z=[3.5, 9.]), dict(o=box(30, 13), i=[], z=[9., 18.]), dict(o=box(30, 6), i=[], z=[18., 22.])])
assert halls.fit([b], set(), rim, lambda f, q: [f(v) for v in q]) and [p["z"][0] for p in b["prisms"]] == [3.5, 9.] and abs(b["prisms"][1]["z"][1] - 16.2) < .4 and abs(ridge(b) - 20) < .4, b
# two roofs side by side and a third one across them: each gets its own slopes, the walls below stay whole
def wing(x, y):
    u, v = x * c + y * s, -s * x + c * y; return np.where(u > 12, 16 - .5 * np.abs(u - 21), np.where(v > 0, 15 - .5 * np.abs(v - 10), 13 - .5 * np.abs(v + 10)))
b = dict(id="c", name=None, src="lidar", front=4., area=L * W, c=[0, 0], top=1, prisms=[dict(o=box(30, 20), i=[], z=[3.5, 12.])])
assert halls.fit([b], set(), wing, lambda f, q: [f(v) for v in q]) and len(b["prisms"]) in (4, 5), b
low, *roofs = b["prisms"]; assert low["o"] == box(30, 20) or abs(Polygon(low["o"]).area - 2400) < 1; assert abs(sum(Polygon(p["o"]).area for p in roofs) - 2400) < 5 and all(abs(p["z"][0] - low["z"][1]) < 1e-6 and len(p["wing"][2]) == 2 for p in roofs), roofs
assert {round(p["wing"][3] + p["wing"][1]) for p in roofs} == {13, 15, 16} and abs(ridge(b) - 12) < .5, [p["wing"] for p in roofs]
print("halls: ok")
