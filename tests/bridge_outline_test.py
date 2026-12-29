# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Keep both lanes between the forest shoulder and the inside face of the measured parapet."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
from shapely import LineString, Polygon, Point
import lanes, decking

def xy(u, v): return -1070 + .54 * u + .842 * v, 2493 - .842 * u + .54 * v
road = dict(g=LineString([(-1060.345,2474.291),(-1078.061,2502.071)]), cls="tertiary", name="Stanley Park Drive", ow=True,
            deck=True, told=True, nf=2, nb=0, nc=0, tf=None, tb=None, link=False, wl=3, w=5.5, want=(0,0), next=(False,False))
lanes.layout(road)
deck = Polygon([xy(-12,-4.93), xy(21,-4.93), xy(21,3.59), xy(-12,3.59)])
edge = lanes.trim_decks(deck)
assert edge.area < deck.area
for u,v in [(-10,3.54),(-5,3.27),(0,3.04),(5,2.87),(10,2.66),(20,2.68)]:
    assert edge.boundary.distance(Point(xy(u,v))) < .01
    assert edge.boundary.distance(Point(xy(u,-4.93))) < .01
marks = decking.painted(lanes.paint([road], [], [], []), edge, Polygon())
for kind in [lanes.WHITE, lanes.DASH, lanes.YELLOW]:
    line, = [LineString(p) for k,p in marks if k == kind + 16]
    assert line.length > 32, (kind, line)
    if kind == lanes.WHITE: assert line.distance(Point(xy(10,2))) < .08
