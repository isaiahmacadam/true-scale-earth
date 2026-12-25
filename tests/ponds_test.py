# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""How high the water of ponds stands, and what holds it in. Run: python tests/ponds_test.py"""
import os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon, box
import ponds

rnd = np.random.default_rng(3); flat = lambda h: lambda x, y: np.full(np.shape(x), float(h)); top = lambda l: round(l["z"] + ponds.LIFT, 2)
long = lambda l, k: sum(LineString(np.array(e[1:]).reshape(-1, 2)).length for e in l.get(k, []))


def scan(height, share=.4):
    """Echoes of a water: some of the places in it, a little rough, and trees over a tenth of them."""
    def at(b):
        x, y = [v.ravel() for v in np.meshgrid(np.arange(np.floor(b[0]) + .5, b[2]), np.arange(np.floor(b[1]) + .5, b[3]))]; k = rnd.random(len(x)) < share; x, y = x[k], y[k]
        return np.c_[x, y, height(x, y) + rnd.normal(0, .02, len(x)) + (rnd.random(len(x)) < .1) * rnd.uniform(1, 9, len(x))]
    return at


# water below its banks, and nothing round it: up to 30 cm above what the scan says, if the banks allow it, or they would look like the walls of a pit
[l] = ponds.lakes([box(0, 0, 30, 20)], flat(4), scan(flat(3.8))); assert abs(top(l) - 3.9) < .02 and "edge" not in l and "fall" not in l
[l] = ponds.lakes([box(0, 0, 30, 20)], flat(4), scan(flat(3.2))); assert abs(top(l) - 3.5) < .05
# a basin that stands above the land on one side gets a stone edge there and only there
low = lambda x, y: np.where(np.asarray(y) < 0, 3.6, 4.2); [l] = ponds.lakes([box(0, 0, 30, 20)], low, scan(flat(3.9))); e = np.array(l["edge"][0][1:]).reshape(-1, 2)
assert len(l["edge"]) == 1 and abs(long(l, "edge") - 30) < 3 and np.abs(e[:, 1]).max() < 1.1 and l["edge"][0][0] > top(l) + .1, l["edge"]
# pools that step down: level each, with a fall between two, and never one that runs uphill
steps = lambda x, y: np.select([np.asarray(x) < 15, np.asarray(x) < 32], [3., 3.8], 4.9); r = ponds.lakes([box(0, 0, 50, 14)], lambda x, y: steps(x, y) + .2, scan(steps)); at = sorted(top(l) for l in r)
assert len(r) == 3 and np.allclose(at, [3, 3.8, 4.9], atol=.12), at
assert sorted(round(long(l, "fall")) for l in r) == [0, 14, 14] and abs(sum(Polygon(np.array(l["p"]).reshape(-1, 2)).area for l in r) - 700) < 3
for l in r:
    for f in l.get("fall", []): assert f[0] < top(l) - .5 and round(f[0], 2) in at
# a wet meadow on a slope is not a chain of pools, but a long narrow creek is, and it needs no wall
slope = lambda x, y: 5 + np.asarray(x) * .03; assert len(ponds.lakes([box(0, 0, 45, 40)], lambda x, y: slope(x, y) + .3, scan(slope, 1.))) == 1
creek = ponds.lakes([box(0, 0, 120, 12)], lambda x, y: slope(x, y) + .1, scan(slope, 1.)); assert len(creek) > 3 and not any("edge" in l for l in creek)
# where the scan saw a roof, or nothing at all, the water stays below the land. Where the tide runs in it stands at the sea
[l] = ponds.lakes([box(0, 0, 30, 20)], flat(4), scan(flat(9))); assert abs(top(l) - 3.9) < .02 and "edge" not in l
[l] = ponds.lakes([box(0, 0, 30, 20)], flat(4)); assert abs(top(l) - 3.9) < .02
[l] = ponds.lakes([box(0, 0, 30, 20)], flat(.1), scan(flat(-.4)), sea=0); assert 0 < top(l) < .1 and "edge" not in l
# a fountain on ground that a landmark model lays has its own water
row = [{"geometry": box(0, 0, 30, 20)}]; assert len(ponds.outlines(row, Polygon(), box(-99, -99, 99, 99))) == 1 and not ponds.outlines(row, Polygon(), box(-99, -99, 99, 99), box(-1, -1, 31, 21))
# the corners of a pond in a lawn become curves, but beside a path the edge stays as it is mapped; a basin with straight sides stays too
kite = Polygon([(0, 0), (30, -6), (44, 18), (20, 34), (-8, 20)]); path = LineString([(-20, -10), (60, -10)]).buffer(2).union(LineString([(30, -30), (30, -6)]).buffer(1.5)); rows = [{"geometry": kite}, {"geometry": box(100, 0, 130, 20)}]; far, before, after = ponds.soften(rows, path); g = rows[0]["geometry"]
assert before >= 4 and after == 0 and rows[1]["geometry"].equals(box(100, 0, 130, 20)), (before, after); assert max(kite.exterior.distance(q) for q in map(Point, g.exterior.coords)) < ponds.MOST + .1 and abs(g.area / kite.area - 1) < .05
assert g.exterior.distance(Point(30, -6)) < .1, "where the path meets the water nothing moves"
# where grass and wood grow down to the water there is a bank: no stub of stone in it, and none of bank between stones
lawn, wood = box(-9, -9, 60, 0).difference(box(20, -9, 22, 0)), box(-9, 20, 60, 29); [l] = ponds.lakes([Polygon([(x, 0) for x in range(0, 51)] + [(50, 20), (0, 20)])], flat(4), scan(flat(3.8)), green=[(2, lawn), (9, wood)])
assert l["bank"] == [2, 0, 50, 9, 51, 52], l["bank"]
[l] = ponds.lakes([box(0, 0, 30, 20)], flat(4), scan(flat(3.8)), green=[(2, box(-9, -9, 39, 29))]); assert l["bank"] == [2, 0, 4]
[l] = ponds.lakes([box(0, 0, 30, 20)], low, scan(flat(3.9)), green=[(2, box(-9, -9, 39, 29))]); assert sorted(k % 4 for k in l["bank"][1:]) and l["bank"][2] - l["bank"][1] == 3, "no bank where stone holds the water in"
# a path that got its own height after the water was set leaves a part of the shore open: stone there, joined over short gaps, and the bank ends at it
pond = lambda: ponds.lakes([box(0, 0, 30, 20)], flat(4), scan(flat(3.8)), green=[(2, box(-9, -9, 39, 29))]); l = pond(); south = [[x + .5, 0] for x in range(30) if x not in (12, 13)]
assert abs(ponds.hold(l, [dict(lake=0, at=south)]) - 30) < .1 and len(l[0]["edge"]) == 1 and abs(l[0]["edge"][0][0] - top(l[0]) - ponds.EDGE) < .02, l[0]["edge"]
q = np.array(l[0]["edge"][0][1:]).reshape(-1, 2); assert np.abs(q[:, 1]).max() < .01 and q[0, 0] < q[-1, 0], "the water lies on its left"
assert l[0]["bank"][2] - l[0]["bank"][1] == 3; was = [list(e) for e in l[0]["edge"]]; assert ponds.hold(l, []) == 0 and l[0]["edge"] == was
l = pond(); assert abs(ponds.hold(l, [dict(lake=0, at=[[x + .5, y] for x in range(30) for y in (0, 20)] + [[x, y + .5] for y in range(20) for x in (0, 30)])]) - 100) < .1 and "bank" not in l[0] and len(l[0]["edge"]) == 1
print("ok")

# a creek that the map cut into two pieces: no sliver of land where they meet
line = [(20, 0), (24, 7), (21, 15), (26, 22), (22, 30)]; west, east = Polygon([(0, 0), *line, (0, 34)]), Polygon([(60, 3), *line[::-1][:-1], (20, 0)][:1] + line + [(58, 27)]); rows = [{"geometry": west}, {"geometry": east}]
ponds.soften(rows, box(900, 900, 901, 901)); both = shapely.union_all([r["geometry"] for r in rows]); assert both.geom_type == "Polygon" and not both.interiors, f"{len(shapely.get_parts(both))} pieces, {len(getattr(both, 'interiors', []))} slivers of land in a creek"
print("pieces of a creek meet")
