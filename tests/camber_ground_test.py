# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/camber_ground_test.py. Keep a measured bank beneath a path and add its kerb only once."""
import pathlib, sys
import numpy as np
from shapely import LineString

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import camber

empty = {k: np.array([], dtype=int) for k in ("wayn", "wayk", "wayd", "way0", "wayz", "wayf")}
line = np.array([[5., 5.], [9., 5.]])
rows = [(line, np.array([3.15, 4.15]), np.ones(2), 1)]
d = camber.pack(empty, rows, 0, 0)
assert list(d["wayz"]) == [2300, 2400], "the path put the kerb in the ground profile, then the game adds it again"

# A bank (high bit), a bare face, a missing corner, a wet cell. The slopes are stored as row differences.
corners = np.array([[2300, 2320, 2400, 0], [2340, 2360, 2400, 0], [2300, 2300, 2400, 0], [0, 0, 0, 0]])
corners[:, 0] |= 32768
steps = np.diff(corners, axis=1, prepend=0).astype(np.uint16).ravel()
ground = np.full((3, 3), 5.15, np.float32); ground[1, 0] = -1.2
camber.banks(ground, steps, -1.15)
assert np.allclose(ground, [[3.45, 3.85, 5.15], [-1.2, 3.8, 5.15], [5.15] * 3]), ground

# Along a hillside, a broad rise on a level trail must not return through a kind 2 profile.
y, x = np.mgrid[:64, :64]
broad = (3.15 + (y - 32) * .1 + .8 * np.exp(-((x - 32) / 6) ** 2)).astype(np.float32)
mat = np.full((128, 128), 2, np.uint8); mat[61:69] = 3
trail = LineString([(8.5, 32.5), (56.5, 32.5)])


def crest(terrain):
    parts, _, _ = camber.pieces([trail], terrain, mat, 0, 0, [])
    assert len(parts) == 1
    z = camber.pack(empty, parts, 0, 0)["wayz"].astype(int)
    return z[len(z) // 2] - max(z[0], z[-1])


assert crest(broad) > 25
fine = np.broadcast_to(2300 + (np.arange(65)[:, None] - 32) * 10, (65, 65))
camber.banks(broad, np.diff(fine, axis=1, prepend=0).astype(np.int16), -1.15)
assert crest(broad) == 0

# The bridge note is bare ground. lay measures a finished walk but stores ground again.
from unittest.mock import patch
import common
opening = dict(ends=[[24.5, 32.5], [40.5, 32.5]], floor=2.35)
way = dict(id="passage", geometry=trail, subtype="road", subclass=None, passage=opening, road_flags=[], level_rules=[], **{"class": "footway"})
data = {}
with patch.object(common, "layer", return_value=[way]), patch.object(camber.stairbanks, "find", return_value=[]), \
     patch.object(camber, "surfaces", return_value=(mat, broad)):
    land = camber.lay(pathlib.Path("."), dict(extent=[0, 0, 64, 64], seaLevel=.35), lambda p: ({}, {}),
                      np.full_like(broad, 3.), lambda p, m, d: data.update(d))
assert data["wayz"][len(data["wayz"]) // 2] == 2235 and opening["floor"] == 2.35
assert np.isclose(land[32, 32], 2.50)

# An almost faded path directly overhead cannot pull the ground away from its neighbour.
grid = np.full((12, 12), 8.35, np.float32)
beside = (np.array([[4.5, 2.5], [8.5, 2.5]]), np.full(2, 8.10), np.ones(2), 3)
hint = (beside[0] + [0, 5], np.full(2, 8.34), np.full(2, .01), 2)
alone = camber.drawn(grid, [beside], 0, 0)
both = camber.drawn(grid, [beside, hint], 0, 0)
assert alone[7, 4] < 8.30 and abs(both[7, 4] - alone[7, 4]) < .001


# A widening quay doubles back at the fading tip. There is a straight run of
# paving in both scans. Leave a real corner, a wall and a masked return alone.
def folded(reverse=False):
    edge = np.array([[i, 2] for i in range(12)])
    inland = np.array([[0, 6], [1, 7], [2, 9], [2, 8], [3, 7], [5, 6], *[[i, 6] for i in range(6, 12)]])
    f = np.array([0, 21, 42] + [63] * 9)
    if reverse: edge, inland, f = edge[::-1], inland[::-1], f[::-1]
    points = np.array([edge, inland]) * 20
    return dict(wayn=np.array([12, 12], np.uint16), wayk=np.array([1, 0]), way0=points[:, 0].ravel(),
                wayd=np.diff(points, axis=1, prepend=points[:, :1]).reshape(-1, 2).T.ravel().astype(np.int16),
                wayz=np.full(24, 2300, np.uint16), wayf=np.r_[np.full(12, 128), f])


for reverse in (False, True):
    d = folded(reverse)
    bare = np.full((24, 24), 3.)
    top = bare.copy()
    old = d["wayd"].copy()
    new = camber.unfolded(d, bare, top, .5)
    assert np.array_equal(new["wayd"].reshape(2, -1)[:, :12], old.reshape(2, -1)[:, :12])
    assert np.all(new["wayd"].reshape(2, -1)[1, 12:] == 0)
    assert np.array_equal(new["wayz"], d["wayz"]) and np.array_equal(old, d["wayd"])
    assert np.array_equal(camber.unfolded(new, bare, top, .5)["wayd"], new["wayd"])
    for z in (np.nan, 3.18):
        top[12, 5] = z
        assert np.array_equal(camber.unfolded(d, bare, top, .5)["wayd"], old)
    assert np.array_equal(camber.unfolded(d, bare + .2, bare, .5)["wayd"], old)
    d["wayf"][12:] |= 192
    assert np.array_equal(camber.unfolded(d, bare, bare, .5)["wayd"], old)

# If the water line also turns back, the corner belongs to the quay.
d = folded()
d["wayd"][3] = -20
assert np.array_equal(camber.unfolded(d, bare, bare, .5)["wayd"], d["wayd"])
