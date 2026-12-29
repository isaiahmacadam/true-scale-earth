# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Two unequal approaches to a straight one-way bridge, as on Stanley Park Drive."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "pipeline"))
from shapely import LineString, Polygon, box
import decking, lanes


def piece(a, b, left, width, deck=False):
    return dict(g=LineString([(a, 0), (b, 0)]), name="Drive", cls="tertiary", ow=True, link=False,
                deck=deck, told=True, nf=2, nb=0, nc=0, tf=None, tb=None, wl=3 if deck else 5.6, w=5.5 if deck else 4.96,
                lay=dict(x0=left, cl=left, cr=left, lw=width, x1=left + 2 * width))


before, span, after = piece(-5.85, 0, -3.63, 3.31), piece(0, 33, -2.2, 3., True), piece(33, 110, -4.75, 3.45)
lanes.straighten([before, span, after])
marks = decking.painted(lanes.paint([span], [], [], []), box(0, -5.5, 33, 3), Polygon())
for kind in (lanes.YELLOW, lanes.DASH, lanes.WHITE):
    line, = [LineString(p) for k, p in marks if k == kind + 16]
    assert line.length > 32, (kind, line)
    assert line.bounds[3] - line.bounds[1] < .01, line
for r, end in [(before, -1), (after, 0)]:
    assert abs(lanes.moved(r, r["g"].coords)[end][1] - r["lay"]["x0"] + span["lay"]["x0"]) < .01
    dash, = [LineString(p) for k, p in lanes.paint([r], [], [], []) if k == lanes.DASH]
    assert abs(dash.coords[end][1] + .8) < .01, dash
    assert abs(dash.coords[end][0] - r["g"].coords[end][0]) < .01, dash
    assert abs(dash.coords[-1 - end][1] + r["lay"]["x0"] + r["lay"]["lw"]) < .01, dash
assert lanes.moved(span, span["g"].coords) == list(span["g"].coords)
# An approach too narrow for the entire shift must still share it.
after["w"] = 4
lanes.straighten([span, after])
assert max(after["shift"][1]) == -min(span["shift"][1]) == 1.275

# The tile boundary at 400 bisects the first dash or lies in the following gap.
for start, kind in [(398.5, 17), (394., 21)]:
    points = [(start, 10), (start + 2.4, 10), (start + 17, 10)]
    strokes = list(lanes.tile_marks([(kind, points)], lambda x, y: (x // 400, y // 400)))
    assert [k for k, _ in strokes] == [kind, kind]
    assert [(g.bounds[0], g.bounds[2]) for _, g in strokes] == [(start, start + 3), (start + 9, start + 12)]
    halves = [q.intersection(b) for _, q in strokes for b in (box(0, 0, 400, 400), box(400, 0, 800, 400))]
    assert [q.length for q in halves if q.length] == ([1.5, 1.5, 3] if kind == 17 else [3, 3])
