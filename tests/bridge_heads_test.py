# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/bridge_heads_test.py. A bridge begins at the wall that the scan shows, also where the map starts it too late, and
the street before it is not laid out past that wall as a hill. The sidewalk beside it stays up just as far. A street below a bridge is level from side to side."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
import common, raster, roads

N = 160; WALL, MAPPED = 60, 75; area = dict(H=N * 2, W=N * 2, X0=0, Y0=0, X1=N, Y1=N, OX=0, OY=0); quiet = lambda *a: None; common._raised = {}
for k, v in area.items(): setattr(roads, k, v)
raster.burn, burn = lambda polys, res: np.array(shapely.contains_xy(shapely.union_all(polys), *np.meshgrid(np.arange(N) + .5, np.arange(N) + .5)), float), raster.burn
def way(i, cls, y): return dict(id=i, subtype="road", subclass=None, geometry=shapely.LineString([(5, y), (155, y)]), level_rules=None, road_flags=[dict(values=["is_bridge"], between=[(MAPPED - 5) / 150, 1])], rail_flags=None, **{"class": cls})
seg = [way("street", "primary", 80), way("walk", "footway", 72)]; x = (np.arange(N * 2) + .5) / 2
dsm = np.full((N * 2, N * 2), 20., np.float32); dtm = np.where(x < WALL, 20., 12.).astype(np.float32) * np.ones((N * 2, 1), np.float32); land = dtm[::2, ::2]      # the street at 20 m, and 8 m lower land past the wall
xy, z, chains, raised = roads.solve(seg, dtm, dsm, log=quiet); found = roads.heads(seg, xy, z, chains, dtm, dsm, log=quiet); start = 5 + found["street"][0][0] * 150
assert WALL - 7 < start <= WALL, f"the bridge begins at {start} m, the wall stands at {WALL}"
common._raised = found; xy, z, chains, _ = roads.solve(seg, dtm, dsm, measured=True, log=quiet); g = roads.flatten(land, xy, z, chains)
assert g[80, WALL + 6] < 13 and g[80, WALL - 12] > 19.5, f"the street goes on past its wall as a hill: {g[80, WALL + 6]:.1f} m"
walk = roads.walkways(seg, land, dsm, log=quiet); assert WALL - 9 < 5 + walk["walk"][0][0] * 150 <= WALL + 1, "the sidewalk comes down before the street does"
common._raised = {}; flat = np.full_like(dtm, 20.); xy, z, chains, _ = roads.solve(seg, flat, dsm, log=quiet); assert not roads.heads(seg, xy, z, chains, flat, dsm, log=quiet), "a bridge begins earlier though the land is level with it"
# an overpass that starts to climb within a few metres follows the scan. A stiff street cut that corner, then took the scan for a mistake and lay 1.6 m too low
rise = lambda x: 20 + np.clip(x - 70, 0, 50) * .1; up = (rise(x) * np.ones((N * 2, 1))).astype(np.float32); up[150:170, 200:204] += 4          # and a truck stood on it
common._raised = {}; low = np.where(x < 75, 20., 14.).astype(np.float32) * np.ones((N * 2, 1), np.float32); xy, z, chains, _ = roads.solve(seg[:1], low, up, log=quiet); off = z - rise(xy[:, 0]); on = (xy[:, 0] > 78) & (xy[:, 0] < 150)
assert np.abs(off[on]).max() < .35, f"off the scan by {np.abs(off[on]).max():.2f} m"
# a street that runs through below a bridge, along the top of a bank that the scan cannot see there, keeps its whole width
under = dict(way("under", "residential", 80), road_flags=None); over = dict(way("over", "primary", 81), road_flags=[dict(values=["is_bridge"], between=[0, 1])]); y = (np.arange(N * 2) + .5)[:, None] / 2; bank = (np.clip(10 - np.maximum(y - 80, 0), 4, 10) * np.ones((1, N * 2))).astype(np.float32)
common._raised = {}; xy, chains = roads.network([under, over], measured=True); z = np.zeros(len(xy)); [z.__setitem__(c["n"], 30. if c["kind"] == "bridge" else 10.) for c in chains]; g = roads.flatten(bank[::2, ::2], xy, z, chains); side = [g[80 + o, 40:120] for o in (-4, 0, 3)]
assert np.ptp([s.mean() for s in side]) < .1 and np.ptp(g[76:84, 40:120], axis=0).max() < .15, f"the street below the bridge bends down to one side: {[round(float(s.mean()), 1) for s in side]}"
print("bridge heads ok")
