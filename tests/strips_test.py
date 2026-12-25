# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/strips_test.py. No strip of lawn two hands wide is left between a sidewalk and the curb, and a real boulevard with trees stays one."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import shapely, strips
from shapely import STRtree, box
from shapely.geometry import Point

def street(gap, walk=2.1): return dict(road=box(0, 0, 60, 8), sidewalk=box(0, 8 + gap, 60, 8 + gap + walk), grass=shapely.union(box(0, 8, 60, 8 + gap), box(0, 8 + gap + walk, 60, 20)))
def same_ground(a, b): x, y = (shapely.union_all(list(t.values()), grid_size=.01) for t in (a, b)); assert x.symmetric_difference(y).area < .05, "ground is missing"; assert abs(sum(g.area for g in b.values()) - y.area) < .05, "two surfaces lie in one place"

for gap in (.25, .5, .8):
    t = street(gap); o, moves = strips.closed(t); same_ground(t, o); assert o["sidewalk"].distance(o["road"]) < .02, f"a strip of {gap} m is left"; assert not strips.found(o); assert abs(o["road"].area - 480) < .05, "the street grew"
t = street(1.2); o, moves = strips.closed(t); assert not moves, "a boulevard of 1.2 m is gone"
t = street(.5); o, moves = strips.closed(t, STRtree([Point(20, 8.2), Point(40, 8.3)])); same_ground(t, o); assert not strips.found(o) and o["grass"].contains(Point(20, 8.8)), "the strip with trees did not get the width they need"; assert o["sidewalk"].buffer(-.74).area > 0, "the walk got too narrow"
t = street(.5, 1.6); o, moves = strips.closed(t, STRtree([Point(20, 8.2)])); same_ground(t, o); assert o["sidewalk"].distance(o["road"]) < .02, "a narrow walk lost more of its width"
t = dict(road=shapely.union(box(0, 0, 60, 8), box(0, 8.5, 60, 16)), grass=box(0, 8, 60, 8.5)); o, moves = strips.closed(t); assert not moves, "the island between two roadways is gone"
t = street(.5); final = dict(t); o, moves = strips.closed(dict(road=t["road"], brickwalk=t["sidewalk"], grass=t["grass"])); f = strips.everywhere(final, moves); same_ground(final, f); assert f["sidewalk"].distance(f["road"]) < .02, "the plain surfaces don't follow"
t = dict(road=box(0, 0, 60, 8), paved=box(0, 8, 60, 10), grass=box(0, 10, 60, 10.5), sidewalk=box(0, 10.5, 60, 12.6)); o, moves = strips.closed(t); same_ground(t, o); assert o["grass"].area < .5, "lawn is left between a walk and the bare paving at the curb"
def split(lawn, bare): w = 8 + bare + lawn; return dict(road=box(0, 0, 60, 8), paved=box(0, 8, 60, 8 + bare), sidewalk=box(0, w, 60, w + 2.1), grass=shapely.union(box(0, 8 + bare, 60, w), box(0, w + 2.1, 60, 20)))
t = split(1.2, 1.3); o, moves = strips.closed(t); same_ground(t, o); assert o["paved"].area < .5 and o["grass"].contains(Point(30, 8.5)), "the strip along the street is half lawn and half paving"
t = split(1.2, 3); o, moves = strips.closed(t); same_ground(t, o); assert o["grass"].distance(o["road"]) > 5 and o["paved"].contains(Point(30, 11.5)), "a ribbon of lawn splits the paving between walk and curb"
t = split(2.5, 1.3); o, moves = strips.closed(t); assert not moves, "paving beside a real lawn is not a strip"
t = split(1.2, 9); o, moves = strips.closed(t); assert not moves, "a planted strip in front of a car park is gone"
t = dict(road=box(0, 0, 60, 8), paved=box(0, 8, 60, 9.3), grass=box(0, 9.3, 60, 20)); o, moves = strips.closed(t); assert not moves, "the unmapped walk between a street and a park is gone"
t = dict(sidewalk=box(0, 0, 60, 2), path=box(0, 2, 60, 2.4), sand=box(0, 2.4, 60, 9)); o, moves = strips.closed(t); same_ground(t, o); assert o["path"].area < .5, "a sliver of path is left beside the sidewalk that lies over it"
t = dict(path=box(0, 2, 60, 2.7), grass=shapely.union(box(0, 0, 60, 2), box(0, 2.7, 60, 9))); o, moves = strips.closed(t); assert not moves, "a narrow trail through a lawn is gone"
print("strips ok")
