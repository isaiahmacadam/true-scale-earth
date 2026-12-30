# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/trails_test.py. Where a gravel trail crosses a paved way, all of the paving stays: also where the way is wider there than
elsewhere, and where the map's line does not run along its middle. At Lost Lagoon square pieces of lawn lay on the bike path."""
import sys, pathlib, tempfile, importlib.util; root = pathlib.Path(__file__).resolve().parents[1]; sys.path[:0] = [str(root / "pipeline")]; sys.argv = ["23_trails.py", "vancouver"]
from unittest.mock import patch
import numpy as np, shapely
from shapely.geometry import LineString, Point, Polygon
spec = importlib.util.spec_from_file_location("trails", root / "pipeline" / "23_trails.py"); T = importlib.util.module_from_spec(spec); spec.loader.exec_module(T)

ox, oy = T.GRID + 200                                    # the middle of a tile. A bike path 200 m long, 2 m wide at first; around the crossing it reaches 3 m to the north and 2 m to the south of its line
wide = shapely.union_all([shapely.box(ox - 100, oy - 1, ox + 100, oy + 1), Polygon([(ox - 25, oy - 1), (ox - 14, oy - 2), (ox + 14, oy - 2), (ox + 25, oy - 1), (ox + 25, oy + 1), (ox + 14, oy + 3), (ox - 14, oy + 3), (ox - 25, oy + 1)])])
T.OUT = pathlib.Path(tempfile.mkdtemp()); (T.OUT / "tiles").mkdir(); (T.OUT / "tiles" / "0_0.bin").touch(); T.read = lambda n: (dict(x=0, y=0), None); T.ground = lambda a, o, kinds: [wide]
way = lambda *p: dict(subtype="road", subclass=None, geometry=LineString(p)); bike = dict(way((ox - 100, oy), (ox + 100, oy)), **{"class": "cycleway"}); trail = dict(p=np.array([(ox, oy - 40.), (ox, oy + 40.)]), half=1.5, line=LineString([(ox, oy - 40), (ox, oy + 40)]))
kept = shapely.union_all([LineString(l).buffer(w) for l, w in T.paving([trail], [bike])]); near = wide.intersection(shapely.box(ox - 4, oy - 9, ox + 4, oy + 9))
assert near.difference(kept).area < .3, f"{near.difference(kept).area:.1f} m2 of the bike path turn into lawn at the crossing"
assert kept.difference(wide.buffer(1)).area < 1, "much more than the way is kept"

# a way in the middle of a square has no edge near by: all of the square stays
wide = shapely.box(ox - 100, oy - 50, ox + 100, oy + 50); kept = shapely.union_all([LineString(l).buffer(w) for l, w in T.paving([trail], [bike])]); assert kept.contains(Point(ox + 3, oy + 3.5))
print("ok")

# A gravel greenway follows the outline of the path. Its unpaved neighbours keep their forest edges.
rows = [dict(way((0, i), (20, i)), names={"primary": name}, road_surface=[dict(value=surface, between=None)], road_flags=[], **{"class": "path"})
        for i, (name, surface) in enumerate([("Park Greenway", "gravel"), ("Park Greenway", "dirt"), ("Park Trail", "gravel")])]
cut, _ = T.trails(rows, [], {"surfaces": ["gravel", "dirt"], "half": {"path": .75}})
assert [r["kind"] for r in cut] == [3, 2, 0]

# Only an actual junction breaks a rail. A way passing overhead need not have a vertex at the crossing.
deck = LineString([(0, 0), (10, 0), (20, 0)])
north = LineString([(10, 0), (10, 8)])
over = LineString([(4, -4), (4, 4)])
tree = shapely.STRtree([deck, north, over])
gaps = T.openings(deck, 1, deck, tree)
assert len(gaps) == 1 and gaps[0][0] == 1 and gaps[0][1] < 9 and gaps[0][2] > 11
assert len(T.openings(north, .75, north, tree)) == 2

# False Creek. The side path goes almost five metres before it crosses the left rail.
fork = (-797.6365, -1766.1514)
walk = LineString([(-803.2427, -1764.6186), fork, (-730.46, -1784.49)])
branch = LineString([fork, (-755.4296, -1762.9898)])
rail = walk.offset_curve(1.67)
hit = walk.project(rail.intersection(branch))
gap, = T.openings(walk, 1.55, walk, shapely.STRtree([walk, branch]))
assert gap[0] == 1 and 0 < gap[1] < hit - 3 and hit + 3 < gap[2] < walk.length
for near in [LineString([fork, branch.interpolate(4)]), LineString([fork, (-760., -1776.)])]:
    assert not T.openings(walk, 1.55, walk, shapely.STRtree([walk, near]))

# Deck heights in terrain.bin reach past the concrete. Only the tile triangles
# say which metres of this line the roads already draw.
def strip(x, high=2):
    return np.array([x, 0, x + 4, 0, x + 4, high, x, high]) * 100

faces = np.array([0, 1, 2, 0, 2, 3])
o = np.array([ox - 200, oy - 200])
def spans(start, end):
    line = LineString([o + [x, 1] for x in (start, (start + end) / 2, end)])
    return T.deck_intervals(line, {})

# A road, a terrace, and a raised sidewalk. The sidewalk's indices are local.
tile = dict(deckv=strip(4), decki=faces, tmat=[3, 131], tnv=[4, 4], tni=[6, 6],
            tv=np.r_[strip(8), strip(12)], ti=np.r_[faces, faces])
T.read = lambda n: (dict(x=o[0], y=o[1]), tile)
assert spans(6, 10) == [[0, 2]]
assert spans(5, 7) == [[0, 2]]
assert spans(9, 11) == []
assert spans(1, 11) == [[3, 7]]
assert spans(18, 1) == [[2, 6], [10, 14]]
assert spans(8, 10) == [[0, 0]], "only the end meets the road deck"
assert spans(8.01, 10) == [[0, 0]], "the centimetre grids can round away from one another"
assert spans(8.03, 10) == []

# A tile can still have the road's own guard across a timber landing. Keep
# the face below that guard, the parallel rail, and the rail at the far end.
entry = dict(kind="bridge", half=1.5, line=[[2, 3], [10, 3]], decks=[[0, 0]])
edges = dict(dedge=np.array([2, 0, 2, 6, 2, 3, 8, 3, 10, 0, 10, 6], np.int16) * 50,
             dedgek=np.array([0, 4, 11], np.uint8), dedgen=np.array([2, 2, 2], np.uint16))
assert not T.open_rails(edges, np.zeros(2), T.landings([dict(entry, decks=[[0, 8]])]))
good = [3., 3.21, 3.21, 3.19, 3.21, 3.19, 3.21]
level = lambda things, samples: [[good] * 5] * len(samples)
joints = T.landings([entry], level)
assert T.open_rails(edges, np.zeros(2), joints)
assert list(edges["dedgek"]) == [0, 128, 0, 4, 11]
assert edges["dedge"].reshape(-1, 2)[2:4].tolist() == [[100, 75], [100, 225]]
assert not T.open_rails(edges, np.zeros(2), joints), "a second run leaves the opening alone"

# At an interior crossing distinguish an independent overpass from an approach.
interior = [dict(entry, line=[[-4, 3], [10, 3]], decks=[[6, 9]])]
crossing = T.landings(interior, level)
rail = dict(dedge=np.array([2, 0, 2, 6], np.int16) * 50, dedgen=np.array([2]), dedgek=np.array([0]))
assert not T.open_rails(rail, np.zeros(2), crossing)
rail["dedgek"][0] = 64
assert T.open_rails(rail, np.zeros(2), crossing) and list(rail["dedgek"]) == [64, 192, 64]

# Even a marked approach can be a road crossing high overhead. A missing
# board, a low board or a step on either side keeps the guard shut too.
for bad in (None, [3., 12., 12., 12., 12., 12., 12.], [3., 3.21, 3.10, 3.21, 3.21, 3.21, 3.21],
            [3., 3.21, 3.21, 3.21, 3.21, 3.21, 3.14]):
    for side in range(5):
        rows = [good] * 5; rows[side] = bad
        assert not T.landings(interior, lambda things, samples: [rows] * len(samples))
assert not T.landings([entry], lambda things, samples: [])

with patch.object(T.subprocess, "run", side_effect=FileNotFoundError("node")):
    assert not T.landings([entry])
with patch.object(T.subprocess, "run", side_effect=T.subprocess.CalledProcessError(1, "no terrain")):
    assert not T.landings([entry])


# Along a timber quay the existing boards carry the walk. A bridge that runs on
# past them keeps its own planks, as does one beside the quay.
with patch.object(T, "ground", lambda a, o, kinds: [shapely.box(2, 0, 10, 4)]):
    blank = dict(deckv=np.array([]), decki=np.array([], int), tmat=[], tnv=[], tni=[])
    with patch.object(T, "read", lambda f: (dict(x=0, y=0), blank)), patch.object(T, "GRID", np.zeros(2)):
        quay = shapely.box(0, 0, 12, 5)
        assert T.deck_intervals(LineString([(3, 2), (14, 2)]), {}, quay) == [[0, 7]]
        assert T.deck_intervals(LineString([(14, 2), (3, 2)]), {}, quay) == [[4, 11]]
        assert T.deck_intervals(LineString([(3, 6), (14, 6)]), {}, quay) == []
        assert T.deck_intervals(LineString([(3, 2), (14, 2)]), {}, Polygon()) == []

# The bridge tag can end partway along a single way. At Beaver Creek
# that same way turns left across the end post. A straight exit stays closed.
for finish, side in [((8, 4), 1), ((8, -4), -1), ((12, 0), 0), ((12, 4), 0)]:
    own = LineString([(-4, 0), (0, 0), (8, 0), finish])
    board = LineString([(0, 0), (8, 0)])
    assert T.openings(board, 1.55, own, shapely.STRtree([own]), {id(own): 1.55}) == ([[side, 6.37, 8]] if side else [])
    back = own.reverse()
    assert T.openings(board.reverse(), 1.55, back, shapely.STRtree([back]), {id(back): 1.55}) == ([[-side, 0, 1.63]] if side else [])
