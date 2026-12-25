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
