# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Unmarked crossings on through paths. Run python tests/path_ramps_test.py."""
import importlib, pathlib, sys, tempfile
from unittest.mock import patch
import numpy as np
from shapely import LineString

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
ramps = importlib.import_module("21_ramps")
bikes = importlib.import_module("20_bikeways")


def way(kind, coords, at=.5):
    return {"id": kind, "class": kind, "subtype": "road", "geometry": LineString(coords),
            "connectors": [dict(connector_id="join", at=at)], "road_flags": [], "level_rules": []}


# The street ends on a shared path. One continuous kerb turns around its head.
path = way("path", [(-10, 0), (0, 0), (10, 0)])
street = way("residential", [(0, -20), (0, 0)], 1)
kerb = [(4, -10), (4, 3), (-4, 3), (-4, -10)]


def run(p=path, r=street, edge=kerb, post=(), paint=None):
    def local(xy): return ((np.array(xy).reshape(-1) + 100) * 50).astype(np.int16)
    data = dict.fromkeys(("cxy", "ca", "cs", "txy", "markn", "markk"), np.array([], np.int16))
    data.update(oxy=local(post), kerbn=np.array([len(edge)]), kerb=local(edge))
    if paint is not None:
        data.update(kerbn=np.array([2, 2]), markn=np.array([2]), markk=np.array([35]), mark=local(paint))
    files = {"tiles/0_0.bin": (dict(x=-100, y=-100), data), "shops.bin": (dict(types=[]), {})}
    with tempfile.TemporaryDirectory() as folder:
        root = pathlib.Path(folder)
        (root / "city.json").write_text('{"tiles":[[0,0]]}')
        def store(name, arrays, meta): files[name] = meta, arrays
        with patch.multiple(ramps, OUT=root, layer=lambda name: [p, r], read=files.__getitem__, write=store), patch.object(bikes, "tracks", return_value=[]):
            ramps.main()
    return files["tiles/0_0.bin"][1].get("ramp", np.array([])).reshape(-1, 4).tolist()


assert sorted(run()) == [[4800, 5000, -18000, ramps.TRACK], [5200, 5000, 0, ramps.TRACK]]
# On a shared street the same rounded end can be continuous paving. Keep explicit crossings.
shared = way("living_street", [(0, -20), (0, 0)], 1)
assert not run(r=shared)
assert not run(r=way("living_street", [(0, 0), (0, -20)], 0))
marked = way("footway", [(-10, 0), (0, 0), (10, 0)])
marked["subclass"] = "crosswalk"
assert sorted(run(marked, shared)) == [[4800, 5000, -18000, ramps.WALK], [5200, 5000, 0, ramps.WALK]]
assert sorted(run(dict(path, geometry=path["geometry"].reverse()))) == sorted(run())
assert [q[3] for q in run(dict(path, **{"class": "footway"}))] == [ramps.WALK] * 2
assert not run(dict(path, subclass="sidewalk"))
assert not run(dict(path, subclass_rules=[dict(value=k, between=None) for k in ("sidewalk", "crosswalk")]))
assert not run(dict(path, connectors=[]))
assert not run(dict(path, road_flags=[dict(values=["is_bridge"], between=(.45, .55))]))
assert not run(dict(path, road_flags=[dict(values=["is_tunnel"], between=None)]))
assert not run(dict(path, road_flags=[dict(values=["is_under_construction"], between=None)]))
assert not run(dict(path, access_restrictions=[dict(access_type="denied", when=None, between=None)]))
assert not run(r=dict(street, road_flags=[dict(values=["is_bridge"], between=None)]))
assert not run(way("path", [(-10, 0), (0, 0)], 1))
assert not run(way("path", [(-10, 0), (0, 0), (4.5, 0)], 10/14.5))
assert not run(edge=kerb[:2])
assert not run(edge=kerb[::-1])  # the path is on the island between two carriageways
assert not run(way("path", [(-10, 0), (0, 0), (0, -10)]))
assert [q[3] for q in run(dict(path, access_restrictions=[dict(access_type="denied", when={"mode": ["bicycle"]}, between=None)]))] == [ramps.WALK] * 2
assert not run(post=[4.4, 0])

# Two crossings on one path. A closure at the second leaves the first alone.
two = way("path", [(-10, 0), (0, 0), (20, 0), (30, 0)])
two["connectors"] = [dict(connector_id="join", at=.25), dict(connector_id="other", at=.75)]
other = way("residential", [(20, -10), (20, 10)])
other["connectors"][0]["connector_id"] = "other"
tree = ramps.STRtree([LineString(kerb), LineString([(x + 20, y) for x, y in kerb])])
pairs = list(ramps.path_crossings([two, street, other], tree))
assert [[h.x for _, _, h in pair] for half, pair in pairs] == [[-4, 4], [16, 24]]
two["road_flags"] = [dict(values=["is_under_construction"], between=(.7, .8))]
assert list(ramps.path_crossings([two, street, other], tree)) == pairs[:1]
# An oblique way that just grazes both kerbs cannot use these ramps.
assert not run(way("path", [(-10, -18), (0, 0), (10, 18)]), edge=[(4, -20), (4, 20), (-4, 20), (-4, -20)])


# Two pieces of the same curb meet just before a cycle crossing. Both must
# count for the flat landing. A true end, a fork or a change of side stops it.
from shapely import Point, STRtree
left = LineString([(10, 20), (20, 20)])
right = LineString([(20, 20), (30, 20)])
def place(edge, posts=()):
    return ramps.landing(edge, Point(20.6, 20), ramps.TRACK, {"x": 0, "y": 0}, STRtree(posts), (0,))


assert place(right) is None
edge, = ramps.joined([right, left])
assert place(edge)[:2] == (20.6, 20)
assert place(edge, [Point(20.6, 19)]) is None
assert len(ramps.joined([right.reverse(), left])) == 2
assert len(ramps.joined([right, left, LineString([(20, 20), (20, 10)])])) == 3
assert len(ramps.joined([left, LineString([(20.02, 20), (30, 20)])])) == 2

# A signed bike route leaves the street on a service way. Use the first
# kerb only. A street passing above or ending nearby is no connection.
entry = way("service", [(0, 0), (10, 0), (30, 0)], 0)
entry["access_restrictions"] = [dict(access_type="designated", when={"mode": ["bicycle"]})]
assert run(entry) == [[5200, 5000, 0, ramps.TRACK]]
assert run(dict(entry, **{"class": "pedestrian"})) == run(entry)
assert not run(entry, post=[(5, 0)])
assert not run(dict(entry, access_restrictions=[]))
assert not run(dict(entry, connectors=[dict(at=0, connector_id="elsewhere")]))
assert not run(dict(entry, road_flags=[dict(values=["is_bridge"], between=None)]))
assert not run(dict(entry, access_restrictions=entry["access_restrictions"] + [dict(access_type="denied", when={"mode": ["bicycle"]})]))
assert not run(dict(entry, geometry=LineString([(0, 0), (4.8, 0)])))
assert not run(entry, shared)
alley = dict(entry, subclass="alley", width_rules=[dict(value=5.9)], road_surface=[dict(value="paving_stones")], access_restrictions=[])
assert run(alley) == [[5200, 5000, 0, ramps.DRIVE]]
assert not run(dict(alley, width_rules=[dict(value=3.)]))
assert not run(dict(alley, road_surface=[dict(value="unpaved")]))

# Across a shared flare the two mouths must fit side by side, and both
# landings still need their own clear approach.
def beside(x, y=20, h=-np.pi / 2, half=ramps.WALK):
    return ramps.beside_crossing(edge, Point(20.6, 20), place(edge), {"x": 0, "y": 0}, [(x, y, h, half)])


assert beside(22.6)
assert not beside(22.4)
assert not beside(22.6, y=20.8)
assert not beside(22.6, h=np.pi / 2)
assert not beside(24.2, half=ramps.DRIVE)

# A new bike landing must not push aside a walking crossing that already
# fits. Painted tracks are tried first, so joining before placement would
# let the bike take the only spot where there is room for the walker.
split = [(4, -10), (4, 0), (4, 0), (4, 10)]
paint = [(0, .6), (8, .6)]
walk = dict(marked, geometry=LineString([(0, 2.1), (8, 2.1)]))
assert run(walk, shared, split, paint=paint) == [[5200, 5105, 0, ramps.WALK]]
assert run(shared, shared, split, paint=paint) == [[5200, 5030, 0, ramps.TRACK]]
apart = dict(marked, geometry=LineString([(0, 3.1), (8, 3.1)]))
assert run(apart, shared, split, paint=paint) == [[5200, 5155, 0, ramps.WALK], [5200, 5030, 0, ramps.TRACK]]


# At Drake Street the edge of the shared track runs close to the railing.
# A whole run must stay together, even when a lamp beside it has to move.
def along_track(deck):
    kinds = np.array([16, 17, 18, 19, 20, 21, 27, 30, 8], np.uint8) | deck
    xy = np.column_stack([np.arange(2, 20, 2) * 50, np.full(len(kinds), 90)])
    tile = (dict(x=0, y=0), dict(oxy=xy.ravel(), ok=kinds))
    rows = [(LineString([(0, 0), (20, 0)]), 3.7, None, bool(deck))]
    with patch.object(bikes, "INDEX", {(0, 0): tile}, create=True):
        moved = bikes.aside(rows, STRtree([]))[(0, 0)]
    assert set(moved) == {8}, "only the lamp can move independently"


along_track(0)
along_track(bikes.footing.DECK)
