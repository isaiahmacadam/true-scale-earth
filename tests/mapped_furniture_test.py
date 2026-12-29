# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run python3 tests/mapped_furniture_test.py. Exercise the infrastructure loop on a straight street."""
import ast, math, pathlib
import shapely
from shapely import Point, LineString, Polygon, STRtree, box

src = (pathlib.Path(__file__).resolve().parents[1] / "pipeline/06_nature_props.py").read_text()
body = ast.parse(src).body
first = next(i for i, n in enumerate(body) if ast.unparse(n).startswith("KIND = "))
last = next(i for i, n in enumerate(body) if isinstance(n, ast.For) and ast.unparse(n.iter) == "layer('infrastructure')")
loop = compile(ast.Module(body[first:last + 1], type_ignores=[]), "06_nature_props.py", "exec")
X0 = Y0 = OX = OY = 0
X1 = Y1 = 100
B = []
G = dict(streets=[dict(g=LineString([(0, 50), (100, 50)]), w=4, wl=4)], final=dict(road=box(0, 46, 100, 54)))


def place(kind, g):
    scope = dict(globals(), layer=lambda name: [{"class": kind, "geometry": g}])
    exec(loop, scope)
    return scope["P"]


post = lambda g: place("bollard", g)
dock = lambda g: place("bicycle_rental", g)
bend = LineString([(10, 30), (13, 30), (13, 37)])
assert [p[:3] for p in post(bend)] == [[7, 13, 32]], "one position halfway along the mapped row"
assert post(bend.reverse()) == post(bend)
assert post(LineString([(10, 50), (20, 50)]))[0][:3] == [7, 15, 50], "bollards may stand in a road"
assert dock(box(10, 40, 30, 42))[0][:3] == [5, 20, 41]
assert dock(box(10, 47, 30, 49)) == dock(Point(20, 48)), "keep the kerb correction"
hole = Polygon(box(10, 10, 30, 30).exterior, [box(12, 12, 28, 28).exterior])
assert hole.contains(Point(dock(hole)[0][1:3])), "the centre falls in a hole"
for g in (bend, hole):
    assert not place("post_box", g) and not place("bench", g)
for g in (LineString(), Point(), Polygon(), LineString([(10, 20), (10, 20)]), Polygon([(20, 20), (25, 25), (25, 20), (20, 25)])):
    assert not post(g) and not dock(g)
assert not post(LineString([(1, 20), (19, 20)])) and not dock(box(90, 20, 99, 22))
assert post(Point(13, 32)) == post(bend)
assert not post(Point(3, 30)) and not dock(Point(97, 40))
assert not dock(shapely.MultiLineString([bend])) and not post(shapely.MultiPolygon([hole]))
assert place("post_box", Point(15, 12))[0][:3] == [6, 15, 12]
print("mapped furniture OK")
