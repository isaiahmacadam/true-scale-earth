# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The two bridges on the combined footway must stay separate, including after its corners are rounded."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import shapely
import common, camber
common._raised = {}      # not what an earlier build of the city found out

points = [(-1104.4601, 2467.2334), (-1099.1606, 2463.3217), (-1092.4813, 2458.6405), (-1066.7725, 2473.4023),
          (-1057.7680, 2480.3455), (-1051.4262, 2486.1039), (-1049.3041, 2489.8466)]
line = shapely.LineString(points)
way = dict(id="6feca6f6-2684-455f-905f-774c6de72241", geometry=line, subtype="road",
           connectors=[dict(at=.937307974)], road_flags=[dict(values=["is_bridge"], between=[.095987074, .214842085])],
           level_rules=[dict(value=1, between=[.095987074, .214842085])], road_surface=[dict(value="gravel", between=[.214842085, 1])])
fix = json.loads((common.ROOT / "cities/vancouver/walks.json").read_text())["alignments"]
stale = dict(way, geometry=shapely.LineString([*points[:3], *points[4:]]))
other = dict(way, id="another")
common.align_paths([other, stale, way], fix)
assert stale["geometry"].coords[3] == points[4] and other["geometry"] == line
path = way["geometry"]
assert path.coords[0] == points[0] and path.coords[-1] == points[-1]
assert path.interpolate(way["connectors"][0]["at"], normalized=True).distance(shapely.Point(points[-2])) < .002
a, b = common.flagged(way, "is_bridge")[0]
assert way["level_rules"][0]["between"] == [a, b] and way["road_surface"][0]["between"] == [b, 1]
bridge = common.substring(path, a, b, normalized=True)
assert bridge.hausdorff_distance(shapely.LineString(points[1:3])) < .002
for g in (path, camber.round_off(common.substring(path, b, 1, normalized=True))):
    for v in range(-11, 5):
        p = shapely.Point(-1070 + 5.4 + .842 * v, 2493 - 8.42 + .54 * v)
        assert g.distance(p) < .25, (v, g.distance(p))

# Even if foliage hides both edges, the low path and its ceiling must run right through the bank.
import edges, numpy as np
opening = way["passage"]
assert "passage" not in other and "passage" not in stale
way.update({"class": "footway", "subclass": None})
road = {"class": "tertiary", "subtype": "road", "geometry": shapely.LineString([(-1060.34, 2474.29), (-1078.06, 2502.07)]),
        "road_flags": [dict(values=["is_bridge"], between=[0, 1])], "level_rules": [], "id": "drive"}
floors, led, _ = edges.passages([way, road], np.zeros((1, 1)), np.zeros((1, 1)))
floor, = floors
assert len(led) == 1 and led[0].length > 40
assert np.max(np.abs((floor[:, 0] + 1070) * .54 - (floor[:, 1] - 2493) * .842 - 10)) < .02
v = (floor[:, 0] + 1070) * .842 + (floor[:, 1] - 2493) * .54
assert v.min() < -8.9 and v.max() > 3.1 and np.max(np.diff(v[::4])) <= 2.01
assert (floor[:, 2] == 2.35).all()

# The 4 m grid blends the walls into the floor. The more detailed walking surface wins inside, then blends back.
c = floor[:, :2]
row = (c, np.full(len(c), 3.2), np.zeros(len(c)), 1)
beside = (c + [0, 6], row[1].copy(), row[2].copy(), 1)
camber.through([row, beside], [opening])
assert np.max(row[1][1:-1]) < 2.36 and np.min(row[2][1:-1]) > .99
assert np.min(beside[1]) == 3.2 and np.max(beside[2]) == 0

# The next pass sees these two extensions learned at the footbridge. The scan saw crowns
# at 27.63 m above a path around 3.20 m. Even a level canopy is no bridge.
import tempfile, roads
from unittest.mock import patch
learned = {way["id"]: [[.205192, .567028], [0., .091675]]}
with tempfile.TemporaryDirectory() as tmp, patch.multiple(roads, X0=-1110, Y0=2450, OX=0, OY=0, W=140, H=100):
    cache = pathlib.Path(tmp)
    top = np.full((100, 140), 27.63, np.float32)
    np.save(cache / "dtm.npy", np.full_like(top, 3.20))
    np.save(cache / "dsm.npy", top)
    pulses = np.full((50, 70), 10, np.uint16)
    np.savez(cache / "echoes.npz", every=pulses, many=pulses - 2)
    common._raised = roads.supported_walkways([way], learned, cache)
    floors, led, _ = edges.passages([way, road], np.zeros((1, 1)), np.zeros((1, 1)))
    assert len(led) == 1 and led[0].length > 40
    assert len(floors) == 1 and (floors[0][:, 2] == 2.35).all()
    assert common.levels(way) == common.levels(way, measured=False)

    # A low continuation visible through the branches on one side only. The other bank stays on land.
    top[:, 40:52] = 5.0
    np.save(cache / "dsm.npy", top)
    assert roads.supported_walkways([way], learned, cache) == {way["id"]: [learned[way["id"]][0]]}
    # A solid high deck also stays up.
    np.savez(cache / "echoes.npz", every=pulses, many=pulses // 10)
    assert roads.supported_walkways([way], learned, cache) == learned
