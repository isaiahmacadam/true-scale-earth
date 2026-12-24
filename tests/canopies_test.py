# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""python tests/canopies_test.py: a roof on posts has room below it, and its posts stand under it and out of the way."""
import sys
from pathlib import Path
from shapely.geometry import Polygon, box
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "pipeline"))
import canopies

ground = lambda x, y: 3 + .02 * x
def made(w, l, top, **k):
    o = [[0, 0], [l, 0], [l, w], [0, w]]; b = dict(cls="roof", front=3., base=2.8, prisms=[dict(o=o, i=[], z=[2.8, 3 + top])]); assert canopies.is_open(b, {}); return o, canopies.raised(b, b["prisms"], ground, **k)
for w, l, top in ((3, 5, 2.6), (6, 9, 3.4), (12, 30, 5.5), (28, 58, 4.5)):
    for fuel in (False, True):
        if fuel and w < 6: continue
        o, p = made(w, l, top, fuel=fuel); slab, rest = p[-1], p[:-1]; assert slab["o"] == o and slab["z"][1] == 3 + top and slab["z"][0] - 3 - .02 * l > 2., (w, l, slab["z"])
        assert len(rest) >= (4 if not fuel else 3) and all(Polygon(o).contains(Polygon(q["o"])) for q in rest), "posts stand below the roof"
        assert all(q["z"][0] < ground(*q["o"][0]) for q in rest) and any(q["z"][1] > slab["z"][0] for q in rest), "posts reach from the ground to the roof"
        assert any(q["z"][1] < 5.5 and q["z"][1] < slab["z"][0] - .5 for q in rest) == fuel, "pumps only where cars are filled up"
road = box(8, -5, 14, 20); _, p = made(12, 30, 5.5, avoid=road); assert not any(Polygon(q["o"]).intersects(road) for q in p[:-1]), "no post in a street"
assert canopies.raised(dict(front=3.), [dict(o=[[0, 0], [5, 0], [5, 3], [0, 3]], i=[], z=[2.8, 4.6])], ground) is None, "no room below"
assert not canopies.is_open(dict(cls="roof", front=3., base=2.8, prisms=[dict(z=[2.8, 30])]), {}) and not canopies.is_open(dict(cls="house", front=3., base=2.8, prisms=[dict(z=[2.8, 6])]), {})
print("canopies: ok")
