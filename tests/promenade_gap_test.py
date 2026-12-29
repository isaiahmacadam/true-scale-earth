# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/promenade_gap_test.py. A short mapped crossing can split one level path into two profiles."""
import pathlib, sys
from unittest.mock import patch
import numpy as np
from shapely import LineString, Polygon, box

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import promenade as p

# Only the middle of the cycleway is marked as a bridge. It has ground at the same level underneath.
def profiles(water=Polygon(), street=Polygon(), ground=3., bridge=True, end=3.14, span=6):
    flags = [dict(values=["is_bridge"], between=[.5 - span / 120, .5 + span / 120])] if bridge else []
    way = dict(id="way", subtype="road", names=dict(primary="Seawall"), road_flags=flags, level_rules=None, **{"class": "cycleway"})
    way["geometry"] = LineString([(0, 0), (60, 0)])
    other = dict(way, geometry=LineString([(33, 0), (60, 0)]), id="other")
    if not bridge: way["geometry"] = LineString([(0, 0), (27, 0)])
    def level(c, read): return np.full(len(c), 2.86 if c[0, 0] < 20 else end)
    with (patch.dict(p.shore.SPEC, bike=["Seawall"], walk=[]), patch.object(p, "ways_", None), patch.object(p, "crossings_", []),
          patch.object(p, "layer", return_value=[way] if bridge else [way, other]), patch.object(p, "level_of", level),
          patch.object(p.shore, "node", lambda a, x, y: np.full_like(x, ground))):
        return p.profile(np.empty(0), water, street)


def step(rows):
    """Largest change of height in one centimetre on the centreline, using the closest piece of the ride."""
    x = np.arange(26, 34, .01)
    pieces = [(c[:, 0], z) for kind, c, z, f, side in rows if kind == 0]
    closest = np.argmin([np.abs(x - x.clip(a[0], a[-1])) for a, _ in pieces], 0)
    heights = np.array([np.interp(x, a, z) for a, z in pieces])
    return np.abs(np.diff(heights[closest, np.arange(len(x))])).max()


rows = profiles()
assert len(rows) == 3, "the nearest ride switches abruptly between two ends of the same dry crossing"
kind, line, z, weight, side = rows[-1]
assert kind == 0 and len(line) == 2 and np.allclose(z, [2.86, 3.14]) and np.all(weight == 1)
assert np.allclose(line[:, 0], sorted([r[1][k, 0] for r in rows[:2] for k in (0, -1) if 20 < r[1][k, 0] < 40]))
assert step(rows[:2]) > .27 and step(rows) < .001
assert len(profiles(bridge=False)) == 2, "two separate paths"
assert len(profiles(span=12)) == 2, "a long gap"
assert len(profiles(water=box(29, -1, 31, 1))) == 2, "open water"
assert len(profiles(street=box(29, -1, 31, 1))) == 2, "a road underneath"
assert len(profiles(street=box(29, 2, 31, 3))) == 2, "the street decides the height"
assert len(profiles(ground=1.)) == 2, "a raised bridge"
assert len(profiles(end=5.)) == 2, "two levels"

# At a fork or a turn the nearest end need not lead into the crossing.
crossing = [(LineString([(0, 0), (27, 0)]), LineString([(27, 0), (33, 0)]), LineString([(33, 0), (60, 0)]))]
turn = line[0] + np.array([[0., -3.], [0., 0.]])
with patch.object(p.shore, "node", lambda a, x, y: np.full_like(x, 3.)):
    assert not p.across(rows[:2] + [rows[0]], crossing, None, Polygon(), Polygon())
    assert not p.across([(0, turn, z, weight, side), rows[1]], crossing, None, Polygon(), Polygon())
    reverse = [(0, c[::-1], h[::-1], f[::-1], np.ones(len(c), int)) for _, c, h, f, _ in rows[:2]]
    assert np.all(p.across(reverse, crossing, None, Polygon(), Polygon())[0][4] == -1)

# The lower landing of a stair at a pier lies beside high ground. A raised grid must not become a wall across it.
pier = [(3.2, [(0, -3), (20, -3), (20, 3), (0, 3)])]
def entry(g, high=4.8, scan=3.2):
    return p.pier_entries([dict(g=g)], pier, lambda x, y: np.full_like(x, high), lambda x, y: np.full_like(x, scan))


walk = LineString([(-30, 0), (10, 0)])
for g in (walk, walk.reverse()):
    [(kind, c, z, f, side)] = entry(g)
    assert kind == 1 and abs(z[c[:, 0] == 0][0] - 3.2) < .01
    assert f[0] == f[-1] == 0 and f[c[:, 0] == 0][0] == 1
assert not entry(walk, scan=4.7) and not entry(walk, high=3.3)
assert not entry(LineString([(-30, 3.1), (10, 3.1)]))
