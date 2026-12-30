# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run python tests/quay_tracks_test.py. The grid can mistake a bike path for the bank behind it."""
import pathlib, sys
from types import SimpleNamespace
from unittest.mock import patch
import numpy as np
from shapely import LineString, Polygon, box
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
import promenade as p


def quay(track=True, drop=False, high=False, wall=False, gap=False, street=False):
    line = LineString([(0, 0), (100, 0)])
    paving = SimpleNamespace(quays=[(line, 7, 1, Polygon(), "a")], hole=Polygon(), road=Polygon(), b=Polygon(), walls=[])
    if street: paving.road = box(15, 3, 85, 4)
    if wall:
        paving.held = {"a": np.full(100, 7.)}
        paving.walls = [LineString([(0, 7), (100, 7)])]
    empty = Polygon()
    data = dict(paving=paving, road_deck=empty, rail_deck=empty,
                final={"bike": box(10, 8, 90, 11) if track else empty, "path": empty})
    dtm = np.zeros((2, 2))

    def scan(a, x, y):
        if gap and a is not dtm: return np.full_like(x, np.nan)
        return 3 + .02 * y + np.where(y >= 7, -1.5 if drop else 1. if high else 0., 0.)

    def read(x, y):
        return 3 + .02 * y + np.where((x > 30) & (x < 70) & (y > 6), .9, 0.)

    with (patch.object(p, "reader", return_value=read), patch.object(p.shore, "node", scan),
          patch.object(p.shore, "strips", return_value=[]), patch.object(p.np, "load", return_value=np.zeros_like(dtm))):
        _, c, z, f, side = p.quays(data, [], dtm)[1]
    i = np.argmin(abs(c[:, 0] - 50))
    return c[i, 1] + 2.6, z[i], f[i], side[i]


width, height, weight, _ = quay()
assert width >= 10.5 and weight == 1, "the measured cycleway is part of the quay"
assert 3.1 < height < 3.26, "keep the small rise across the paving"
for options in (dict(track=False), dict(drop=True), dict(high=True), dict(wall=True), dict(gap=True), dict(street=True)):
    assert quay(**options)[0] < 8, "do not extend a quay past a wall, a drop or the end of paving"


# The water-side ends can meet while the paths behind them are still metres apart.
def join(rise=.2, dry=True, blocked=False, folded=False):
    a = (np.array([0., 0.]), 3., 1., np.array([1. if folded else -1., 0.]))
    b = (np.array([4., 0.]), 3. + rise, 1., np.array([5., 0.]))
    road = box(1, -1, 2, 1) if blocked else Polygon()
    with patch.object(p.shore, "node", lambda _, x, y: 3. + rise * x / 4 if dry else x * 0):
        return p.quay_join(a, b, road, Polygon(), None)


bridge = join()
assert bridge is not None and np.allclose(bridge[2], [3., 3.2]), "carry the measured rise across the gap"
assert join(rise=1.) is None and join(dry=False) is None and join(blocked=True) is None
assert join(folded=True) is None, "the connector cannot double back along the same path"

# A cycle lane can swing behind the quay at a bend. It needs a run of
# corroborating samples. A single projection far inland must not fold the path.
def around_bend(a, b):
    e = np.column_stack((np.arange(41.), np.zeros(41)))
    n = np.tile([0., 1.], (41, 1))
    m = np.zeros(41, bool)
    with (patch.object(p.shore, 'node', lambda _, x, y: 3 + .025 * y), patch.object(p.np, 'load', return_value=None)):
        return p.track_width({'bike': box(a, 13, b, 17)}, e, n, np.full(41, 3.), np.full(41, 10.), m, Polygon(), Polygon(), None)


assert np.all(around_bend(19.5, 20.5) == 10.)
assert np.all(around_bend(15.5, 23.5) == 10.), "a short crossing is not a lane along the quay"
widths = around_bend(6, 34)
assert widths[20] == 16.5 and widths[0] == 10.
assert np.max(np.abs(np.diff(widths))) <= p.STEP / 2

# A paved exit can climb while the quay stays level. The scan shows a
# continuous ascent, beyond what the profile behind the quay can represent.
with (patch.object(p.shore, "node", lambda _, x, y: 3. + y * .04), patch.object(p.np, "load", return_value=None)):
    e = np.column_stack((np.arange(30.), np.zeros(30)))
    width = p.track_width({"bike": box(0, 13, 30, 17)}, e, np.tile([0., 1.], (30, 1)),
                          np.full(30, 3.), np.full(30, 11.), np.zeros(30, bool), Polygon(), Polygon(), None)
    assert np.all(width == 11.), "the level quay cannot spread uphill over the exit"
assert np.max(np.abs(np.diff(widths))) <= 1.
