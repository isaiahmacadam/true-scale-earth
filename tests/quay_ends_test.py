# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run python tests/quay_ends_test.py. A section boundary is not necessarily the end of the walk."""
import pathlib, sys
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np
from shapely import LineString, Polygon, box
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import promenade as p


def profiles(join=True, road=Polygon(), hole=Polygon(), deck=False, high=False, drop=False, rise=.1):
    edges = [([(0, 0), (50, 0)], 1, "a")]
    if join: edges.append(([(100, 0), (50, 0)], -1, "b"))
    quays = [(LineString(c), 6, land, Polygon(), name) for c, land, name in edges]
    paving = SimpleNamespace(quays=quays, hole=hole, road=road, b=Polygon(), walls=[])
    walks = [dict(name=name, line=[(x, 14) for x, y in c]) for c, land, name in edges]
    dtm = np.zeros((2, 2))
    def scan(a, x, y):
        if a is dtm: return np.where((x > 45) & deck, 1., 3.)
        return np.where((x > 47) & drop, 1., 9. if high else 3.)
    def read(x, y): return np.where(x > 50, 3. + rise, 3.)
    with (patch.object(p, "reader", return_value=read), patch.object(p.shore, "node", scan),
          patch.object(p.shore, "strips", return_value=[]),      # the real city's walks above a slope of stones have no place here
          patch.object(p.np, "load", return_value=np.zeros_like(dtm))):
        return p.quays(dict(paving=paving, road_deck=Polygon(), rail_deck=Polygon()), walks, dtm)


rows = profiles()
assert len(rows) == 6
for i in (0, 2, 4, 5):
    assert rows[i][3][-1] == 1, "walk and route keep their weight at the join"
    assert rows[i][3][0] == 0, "ordinary ends fade into the land"
    assert abs(rows[i][2][-1] - 3.05) < .001, "the two sections share one height"
for blocked in (profiles(road=box(46, 0, 54, 15)), profiles(hole=box(46, 0, 54, 15))):
    assert all(r[3][-1] == 0 for r in blocked)
for i in (0, 2):
    assert profiles(False, deck=True)[i][3][-1] == 1
    assert profiles(False, deck=True, high=True)[i][3][-1] == 0, "a canopy is not evidence for a deck"

assert all(r[3][-1] == 0 for r in profiles(rise=.6)), "different levels must not join"
assert all(r[3][-1] == 0 for r in profiles(False, deck=True, drop=True)), "the surface falls with the bank"
# Profile.at also uses the lateral water reach beyond the last point of a line.
walk = profiles(False, deck=True)[0]
assert walk[4][-2] != 0 and walk[4][-1] == 0, "the wide water side stops at the free end"
assert rows[0][4][-1] != 0, "a shared end keeps the wide water side"
