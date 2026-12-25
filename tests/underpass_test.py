# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python tests/underpass_test.py. A path that leads through below a street's bridge stays open from end to end: the map calls it a tunnel, the scan sees
no floor there, and the hollow in front of it looks like the ramp of a parkade. A real tunnel stays closed."""
import os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
import common, edges

N = 160; area = dict(H=N * 2, W=N * 2, X0=0, Y0=0, X1=N, Y1=N, OX=0, OY=0); common._raised = {}
for k, v in area.items(): setattr(edges, k, v)
edges.burn = lambda polys, res: np.array(shapely.contains_xy(shapely.union_all(polys), *np.meshgrid(np.arange(N) + .5, np.arange(N) + .5)), bool) if len(polys) else np.zeros((N, N), bool)
def way(i, cls, line, **flags): return dict(id=i, subtype="road", subclass=None, geometry=shapely.LineString(line), level_rules=[dict(value=-1, between=flags["is_tunnel"])] if "is_tunnel" in flags else None, road_flags=[dict(values=[k], between=v) for k, v in flags.items()] or None, rail_flags=None, **{"class": cls})

# a street on a bank 5 m high runs north, its bridge reaches from y 60 to 100, and a path crosses below it at y 80
street, path, deep = way("street", "secondary", [(80, 5), (80, 155)], is_bridge=[55 / 150, 95 / 150]), way("path", "cycleway", [(20, 80), (140, 80)], is_tunnel=[48 / 120, 72 / 120]), way("deep", "footway", [(20, 20), (140, 20)], is_tunnel=[40 / 120, 80 / 120])
seg = [street, path, deep]; common.underpasses(seg)
assert common.tunnels(path) == [] and [k for k, _ in common.split(path)] == ["ground"], "the path below the bridge is ground like the path in front of it"
assert len(common.tunnels(deep)) == 1 and "tunnel" in [k for k, _ in common.split(deep)], "a tunnel below a street without a bridge stays a tunnel"

y, x = (np.mgrid[:N * 2, :N * 2] + .5) / 2; bank = (np.abs(x - 80) < 12).astype(np.float32) * 5; cut = np.abs(y - 80) < 8; dsm = 2 + bank; dtm = np.where(cut & (np.abs(x - 80) >= 12), 2, 2 + bank).astype(np.float32)      # the scan sees the bridge, not what lies below it
floors, led, along = edges.passages(seg, dtm, dsm); assert len(floors) == 1 and len(led) == 1 and not along, "one passage, and none where the street stands on solid ground"
f = floors[0]; assert f[0, 0] < 69.5 and f[-1, 0] > 90.5 and np.abs(f[:, 2] - 2).max() < .1, "its floor reaches from one side of the bridge to the other, as high as the ground in front of it"
assert common.closed(seg, floors[0]) == [] and common.closed(seg, []) == ["path"], "without a way down in the scan it stays a tunnel"
below = way("below", "residential", [(20, 84), (140, 84)]); common.underpasses([*seg, below]); assert [len(q) for q in edges.passages([*seg, below], dtm, dsm)] == [0, 0, 1], "beside a street that runs through as well, the street decides the height"
high = dsm.copy(); high[:, x[0] < 66] = 30; f2 = edges.passages(seg, dtm, high)[0][0]; assert f2[0, 0] > 60 and f2[0, 3] == 0 and f2[-1, 3] == 1, "treetops in front of it are no bridge, and no edge of one either"
land = dtm[::2, ::2]; open_ = edges.floored(land, floors); assert np.abs(open_[80, 20:140] - 2).max() < .1, "somebody who walks through meets no earth"; assert open_[80, 80] < 2.1 < 6.9 < open_[90, 80], "and beside it the bank stands"
assert edges.floored(land, []) is land

# the ramp down to it is no hole to be filled, but the same hollow without a path is
g = np.full((N, N), 6., np.float32); g[72:88, 40:120] = 2; hard = np.ones((N, N), bool); sea = ~hard
kept, _ = edges.hollows(g, hard, seg, sea, led=led); filled, _ = edges.hollows(g, hard, [deep], sea)
assert np.abs(kept[80, 45:115] - 2).max() < .1, "the way down to an underpass was filled with earth"; assert filled[80, 80] > 5.5, "a hollow that nobody can leave is filled"

# a street that comes down from the bridge does not lift the path beside its end
before = np.full((N, N), 2., np.float32); after = before + 1.5; low = edges.let_by(after, before, led); assert low[80, 80] < 2.1 and low[120, 80] == 3.5 and edges.let_by(after, before, []) is after
print("underpasses ok")
