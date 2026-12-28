# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run with python tests/surveyed_roofs_test.py. Exercise step 04 without opening the city rasters."""
import ast, contextlib, datetime, io, json, math
from pathlib import Path
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import Polygon

root = Path(__file__).resolve().parents[1]
source = root / "pipeline/04_buildings.py"
tree = ast.parse(source.read_text())
functions = [n for n in tree.body if getattr(n, "name", "") in ("main_angle", "surveyed_height", "check_surveys", "build", "shape")]
exec(compile(ast.Module(functions, []), str(source), "exec"))
city = root / "cities/vancouver"
CFG = json.loads((city / "city.json").read_text())
facts = json.loads((city / "heights.json").read_text())
roofs = facts["surveyed_roofs"]
assert len(roofs) == len({r["id"] for r in roofs})
assert not {r["id"] for r in roofs} & {r["id"] for k in ("gone", "replacements", "list") for r in facts[k]}

# Old 90th percentile inside this footprint, 0.64 m. August 2025 median, 2.63 m. The fixture uses a uniform old surface.
sample = next(r for r in roofs if r["id"] == "8b418944-16d9-41a1-a8fe-6730d8ec1532")
p = Polygon(sample["outline"])
OX = OY = 0
X0, Y0 = [math.floor(t) - 12 for t in p.bounds[:2]]
X1, Y1 = X0 + 32, Y0 + 32
RES, SEA, AFLOAT, W, H = .5, .35, .5, 64, 64
ground = np.full((32, 32), 10.)
dsm = np.full((64, 64), 10.64)
LOW = {}
job = dict(p=p, tag=None, now=None, home=None, wood=False, lid=None, found=False, parts=[], floors=None, mapped=None)
def check(survey, **changes): return build({**job, "survey": survey, **changes})

assert check(None) == {"bare": True}
assert check(sample).get("top") == 2.6
assert check(sample, now="gone") == {"gone": True}
assert check(sample, p=affinity.translate(p, xoff=3)) == {"bare": True}  # neighbour
for change in [dict(edges=[0, 0, 0, .9]), dict(edges=[-.6, .6, 0, 0]), dict(edges=[0, None, 0, 0]),
               dict(quarters=[100, 100, 100, 45]), dict(coverage=79), dict(ground_difference=-.31),
               dict(ground=19), dict(returns=49, single=49), dict(single=80), dict(date="2016-08-26")]:
    assert check({**sample, **change}) == {"bare": True}, change
assert check(dict(sample, date="2024-09-01")).get("surveyed")
# A street that lies some centimetres lower lifts the old surface over the 2 m limit. The newer roof still counts.
for old in (1.99, 2.01, 2.3):
    dsm[:] = 10 + old
    assert check(sample).get("surveyed") and check(sample)["top"] == 2.6, old
dsm[:] = 10.64
for r in roofs: assert surveyed_height(Polygon(r["outline"]), r) == r["height"]

check_surveys({sample["id"]: sample}, [sample], [check(sample)])
for result in (None, check(sample, now="gone"), check(sample, p=affinity.translate(p, xoff=3))):
    with contextlib.redirect_stdout(io.StringIO()):
        try: check_surveys({sample["id"]: sample}, [sample], [result])
        except SystemExit as error: assert sample["id"] in str(error)
        else: raise AssertionError("unused survey accepted")
print("ok", len(roofs), "surveyed roofs, evidence thresholds, neighbour, poor fit and demolition")
