# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""usage: python tests/kerbs_test.py     the curb runs in front of the rows of trees and lamps that the city has measured"""
import sys
from pathlib import Path
import numpy as np, shapely
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import kerbs, ways


def street(coords=((0, 0), (100, 0)), left=6., right=6., lanes=2, **more):
    return dict(dict(g=shapely.LineString(coords), wl=left, w=right, want=[1., 1.], nf=lanes, nb=0, nc=0, name="A", ow=True, link=False), **more)


row = lambda y, xs=range(10, 95, 10): np.array([(x, y) for x in xs], float)
r = street(); kerbs.follow([r], row(4.5)); assert abs(r["wl"] - 3.8) < .01 and r["w"] == 6, r      # y up is to the left of a street that runs east
r = street(); kerbs.follow([r], row(-4.5)); assert abs(r["w"] - 3.8) < .01 and r["wl"] == 6, r
r = street(); kerbs.follow([r], row(7.5)); assert (r["wl"], r["w"]) == (6, 6), "a row behind the curb moves nothing"
r = street(); kerbs.follow([r], row(4.5, (50, 52, 54))); assert r["wl"] == 6, "three things in one place are no row"
r = street(); kerbs.follow([r], row(4.5, (1, 3, 97, 99))); assert r["wl"] == 6, "what stands at the corners belongs to the other street"
r = street(left=3.5, right=3.5); kerbs.follow([r], row(2.)); assert r["wl"] + r["w"] >= 5.99 and r["w"] > 3.5 and abs(r["wl"] - 1.3) < .3, r      # the mapped line is not the middle: the other side gives the room
a, b = street(), street(((100, 0), (115, 0))); kerbs.follow([a, b], row(4.5)); assert b["wl"] == a["wl"], "a short piece follows its neighbour"
a, b = street(), street(((115, 0), (100, 0)), ow=False); a["ow"] = False; kerbs.follow([a, b], row(4.5)); assert b["w"] == a["wl"] and b["wl"] == 6, "also when it is drawn the other way round"

# what one curb gives up the other one gets back, as far as the sidewalk there leaves room: the street keeps its width and its parked cars
beside = lambda y: [shapely.LineString([(0, y), (100, y)])]
r = street(); kerbs.follow([r], row(4.5), beside(-10)); assert (r["wl"], r["w"]) == (3.8, 8.2), r
r = street(); kerbs.follow([r], row(4.5), beside(-8)); assert (r["wl"], r["w"]) == (3.8, 6.8), "not into the sidewalk"
r = street(); kerbs.follow([r], np.vstack([row(4.5), row(-7.2)]), beside(-10)); assert (r["wl"], r["w"]) == (3.8, 6.5), "not past the trees on that side"
r = street(next=[None, (14., 1)]); kerbs.follow([r], row(4.5), beside(-10)); assert r["w"] == 6, "not into the other half of a divided street"

import lanes
def small(room, told=False, **more): r = street(left=room / 2, right=room / 2, **dict(dict(want=[0, 0], nf=1, nb=1, ow=False, cls="residential", told=told, next=[None, None], cyc=[0, 0], tf=None, tb=None), **more)); return r, lanes.layout(r)
parked = lambda r: sum(q >= 1.95 for q in (r["w"] - r["lay"]["x1"], r["wl"] + r["lay"]["x0"]))
for room, sides in ((6, 0), (6.4, 1), (7.6, 1), (8.3, 1), (8.35, 2), (8.8, 2), (10, 2)):
    for told in (False, True): r, l = small(room, told); assert parked(r) == sides and l["lw"] >= 2.2 and l["x1"] - l["x0"] <= room, (room, told, l)
r, l = small(7.6, g=shapely.LineString([(0, 0), (100, 0)])); q, m = small(7.6, g=shapely.LineString([(100, 0), (0, 0)])); assert abs(l["x0"] + m["x1"]) < .02, "cars stay on the same side of a street, whichever way round its next piece is drawn"
for told in (False, True):      # a bridge has no tags of its own that anybody read
    r = street(left=5, right=5, want=[0, 0], nf=1, nb=1, nc=0, ow=False, cls="residential", told=told, next=[None, None], deck=True); lanes.layout(r); assert r["lay"]["lw"] >= 3, "nobody parks on a bridge"
wide = lambda room, **more: small(room, True, cls="secondary", **more)
r, _ = wide(9.6); assert parked(r) == 0; r, l = wide(9.6, was=11.4); assert parked(r) == 2 and l["lw"] >= 2.8, "cars stood here before the curb moved in: the lanes give way first"
r, l = wide(8.6, was=11.4); assert parked(r) == 1, l
r, l = wide(8.6, was=8.8); assert parked(r) == 0, "nobody parked here before"

track = lambda: [dict(g=shapely.LineString([(0, 0), (100, 0)]), w=1.5)]
t = track(); kerbs.clear(t, row(1.)); out = shapely.points(row(1.)); assert not shapely.contains(t[0]["g"].buffer(1.5), out).any() and t[0]["g"].hausdorff_distance(track()[0]["g"]) < kerbs.SHIFT + .1, "a track makes room for a row of trees"
assert t[0]["g"].coords[0] == (0, 0) and t[0]["g"].coords[-1] == (100, 0), "and its ends stay"
t = track(); kerbs.clear(t, row(1.), [street(((0, -4.3), (100, -4.3)), tags={"lanes": "2"})]); assert t[0]["g"].hausdorff_distance(track()[0]["g"]) < .1, "but it doesn't move into the lanes beside it"
t = track(); kerbs.clear(t, row(2.)); assert t[0]["g"].equals(track()[0]["g"]), "a row beside it moves nothing"
gap = shapely.box(0, 0, 80, 5); assert kerbs.strips(gap, row(2.5), []).area > 380 and kerbs.strips(gap, row(20.), []).is_empty and kerbs.strips(gap, row(20.), [shapely.LineString([(5, 2), (70, 2)])]).area > 380, "trees or a walk between two roadways: no roadway"

empty = shapely.Polygon(); G = dict(final=dict(road=shapely.box(0, 0, 100, 8), bike=empty), sea=empty, lake=empty, road_deck=empty)
W = ways.Ways(G, [], [], [shapely.LineString([(0, 11), (100, 11)])])
x, y = W.aside(50, 11, listed=True); assert np.hypot(x - 50, y - 11) <= ways.NEAR and abs(y - 11) >= ways.WALK - .01
W = ways.Ways(G, [], [shapely.box(0, 11.5, 100, 20)], [shapely.LineString([(0, 10), (100, 10)])]); assert W.aside(50, 10, listed=True) is not None, "a measured tree stays, whatever the map draws there"
assert W.aside(50, 3, listed=True) is None, "but not in a lane"
import importlib; trails = importlib.import_module("23_trails"); T = np.array([[0, 0], [.4, 0], [9, 9.]]); out = trails.apart(T.copy(), np.array([False, True, False]), lambda q: q[1] > -.1)
assert (out[[0, 2]] == T[[0, 2]]).all() and np.hypot(*(out[1] - out[0])) >= 1.5 and out[1, 1] > -.1, "a tree that makes room for a trail doesn't step into the next tree"
print("ok")
