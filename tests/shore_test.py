# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/shore_test.py. A slope of rock below a quay wall goes under the water before it ends, and nothing changes elsewhere."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np
import shore
from shore import bare, even, notches, runout, slopes

SEA = .35; n = 40; x = np.arange(n); land = np.zeros((n, n), bool); land[:, :10] = True
z = np.where((x > 9) & (x < 16 + np.arange(n)[:, None] % 3), 2.2 - .25 * (x - 9), 0).astype(np.float32); have = np.broadcast_to((x > 9), (n, n)) & (z > 0)      # its outer edge is ragged, and dry
on = slopes(have, z, land, np.zeros_like(land)); assert on.sum() > 100, "the slope is not found"
near = np.zeros_like(land); near[:, 8:26] = True; full, new = runout(have, z, land, near)
edge = full & ~np.pad(full, 1)[1:-1, 2:]; assert (z[have & ~np.pad(have, 1)[1:-1, 2:]] > SEA).any() and (new[edge] < SEA).all(), "the slope ends in the air"
assert np.array_equal(new[have], z[have]) and not full[land].any(), "what the scan saw has moved"
assert np.array_equal(runout(have, z, land, np.zeros_like(land))[0], have), "it also grew away from the slopes"

# a tree, a pole or a boat on a breakwater is no rock: its top was drawn as a spike of stone 5 m high
dtm = np.full((30, 30), .8, np.float32); raw = dtm + .6; raw[10:14, 10:14] = 5.4; raw[9, 9:15] = 1.9; raw[25, 25] = np.nan; heap = np.ones_like(dtm, bool); heap[:, 20:] = False
new = bare(raw, dtm, heap); assert np.nanmax(new) < 1.5 and np.allclose(new[2:6, 2:18], 1.4), "the tree is gone, the stones stay"
raw[3, 25] = 5; assert bare(raw, dtm, heap)[3, 25] == 5 and np.isnan(bare(raw, dtm, heap)[25, 25]), "nothing changes beside the heap"

# single places at the foot of a wall: no hole where a height is missing, no spike and no pit, while a ledge stays
land = np.zeros((20, 20), bool); land[:, 12:] = True; fill = np.zeros_like(land); fill[:, 3:12] = True; fill[8:10, 11] = False; fill[12, 7] = False; z = np.where(fill, 2., -1.).astype(np.float32); fill, z = notches(fill, z, land); assert fill[:, 3:12].all() and not fill[:, :3].any() and np.allclose(z[8:10, 11], 2) and z[12, 7] == 2
land = np.zeros((40, 40), bool); land[:, 30:] = True; fill = np.zeros_like(land); fill[:, 3:30] = True; fill[8:11, 12:15] = False; fill[20:23, 27:30] = False; fill[30:36, 10:16] = False; fill[5:7, 3] = False; z = np.where(fill, 2., -1.).astype(np.float32); new, z = notches(fill, z, land); assert new[8:11, 12:15].all() and new[20:23, 27:30].all() and np.allclose(z[new], 2) and not new[31:35, 11:15].any() and not new[:, :3].any(), "a small hole between the rocks, or between them and the land, is no open water. A larger basin is"
land = np.zeros((20, 20), bool); land[:, 12:] = True; fill = np.zeros_like(land); fill[:, 3:12] = True; z = np.where(fill, 2., -1.).astype(np.float32); z[4, 6] = 5; z[14, 6] = -.8; z[:, 3:5] = 3.4; new = even(z, fill); assert new[4, 6] == 2 and new[14, 6] == 2 and np.allclose(new[:, 3:5], 3.4) and np.array_equal(new[~fill], z[~fill]), "single spikes and pits"
print("shore ok")

# a beach that ends high above the water still runs into it, and doesn't break off in the air
for high in (.6, 1.2, 1.8, 2.4):
    land = np.zeros((60, 60), bool); land[:20] = True; code = np.zeros((60, 60), np.uint16); code[20:28] = round((high + 1) * 100) + shore.SAND
    z = (shore.shelve(code, land) & 1023) / 100 - 1; edge = z[20:, 30]; end = edge[edge > -.99][-1]; assert end < SEA, f"sand at {high} m ends {end:.2f} m high"
print("beaches of every height run into the water")

# a model takes the map's wall away only where it lies on the land and reaches the water. Rock that it lays into the water leaves the wall alone
import shapely
from shapely.geometry import LineString, box
edge, wet = LineString([(0, 0), (100, 0)]), box(-10, -50, 110, 0)
assert abs(shore.kept(edge, box(30, -4, 60, -.0), wet).length - 100) < .1, "rock in the water took the wall behind it away"
left = shore.kept(edge, box(30, -4, 60, 8), wet); assert 100 - 30 - 1 < left.length < 100 - 30, f"{left.length:.1f} m of wall are left beside a model of 30 m"
assert abs(shore.kept(edge, box(30, 3, 60, 8), wet).length - 100) < .1, "a model 3 m from the water took the wall away"
print("walls end where a model begins")

# A sea wall backed by a broad quay keeps its land. A spur of rock at the same quay gets its scan heights.
spur = box(20, -30, 24, 0)
sea = wet.difference(spur)
assert shore.offshore(sea, spur, []).equals(spur)
assert shore.offshore(sea, spur, [LineString([(22, 3), (22, -26)])]).is_empty
assert shore.offshore(wet, box(20, 0, 24, 30), []).is_empty
assert shore.offshore(wet, spur, []).is_empty
assert shore.offshore(sea, spur, [LineString([(25.5, 0), (25.5, -30)])]).is_empty, "a way passes within two metres"
wide = box(0, -15, 30, 0)
assert shore.offshore(wet.difference(wide), wide, []).is_empty, "a wide quay with only three sides in the water"
print("only the untravelled spur goes to the rock grid")

# The low terrain mask includes lagoons. Only the ocean has a second shore at low tide.
lagoon = box(10, 4, 20, 11).difference(box(15, 7, 17, 9))
inland = [{"class": "lagoon", "geometry": lagoon}]
assert shore.tidal(inland).is_empty
assert shore.tidal(inland + [{"class": "ocean", "geometry": wet}]).equals(wet)
print("the lagoon and its island have no marine shore")

# A line that a cut leaves in the sea took its whole boundary away, and the boats had no shore to keep off.
torn = shapely.GeometryCollection([wet, LineString([(0, 5), (4, 5)])]); assert torn.boundary is None
assert shore.sheet(torn).equals(wet) and shore.sheet(torn).boundary.length == wet.length and shore.sheet(wet) is wet
print("the sea is a sheet of water without loose lines")
