# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python tests/roof_levels_test.py. Exercise step 04 with small synthetic scans, without the city's cache."""
import sys, pathlib, tempfile, importlib, io, contextlib, json
from unittest.mock import patch
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import box, Polygon
import common, parapets

with tempfile.TemporaryDirectory() as folder:
    common.CACHE = pathlib.Path(folder)
    np.save(common.CACHE / "dsm_raw.npy", np.zeros((400, 400)))
    np.save(common.CACHE / "ground.npy", np.zeros((200, 200)))
    np.savez(common.CACHE / "echoes.npz", every=np.ones((200, 200)), many=np.zeros((200, 200)))
    step = importlib.import_module("04_buildings")
step.X0 = step.Y0 = step.OX = step.OY = 0
step.X1 = step.Y1 = 200
step.W = step.H = 400
step.SEA = -5
x, y = np.meshgrid(np.arange(400) / 2 + .25, np.arange(400) / 2 + .25)
floor = box(50, 50, 110, 100)
job = dict(p=floor, tag=None, parts=[], now=None, least=0, mapped=0, height=None, found=False, wood=False, home=None,
           lid=None, floors=None, shape=None, year=0, others=Polygon())


def build(layers):
    step.dsm = np.zeros_like(x)
    for g, h in layers: step.dsm[shapely.contains_xy(g, x, y)] = h
    return step.build(job)["prisms"]


tower = box(70, 60, 95, 85)
base = [(floor, 22.), (tower, 90.)]
at = lambda a, b: max(hi for g, _, hi in parts if shapely.contains_xy(g, a, b))
parts = build([*base, (box(50, 50, 62, 75), 12.)])
assert at(55, 60) == 12 and at(80, 70) == 90 and at(100, 80) == 22
result = step.build(job)
assert len(result["cuts"]) == 1
small = dict(cuts=[(22., 18., box(52, 52, 55, 55))])
log = io.StringIO()
with contextlib.redirect_stdout(log):
    step.print_cuts([dict(id="a", c=[2, 4]), {}, dict(id="b", c=[80, 75])], [small, None, result])
assert log.getvalue().splitlines()[1:] == ["b 80 75 22.00 12.00 12.00 10.00", "a 2 4 22.00 18.00 12.00 4.00"]
parts = build([*base, (box(50, 50, 62, 75), 16.5), (box(52.5, 52.5, 62, 75), 12.)])
assert at(55, 60) == 22 and not step.build(job)["cuts"], "planting left a strip of wall above the terrace"
parts = build([(floor, 22.), (box(50, 50, 62, 75), 12.)])
assert at(55, 60) == 22, "the last level was treated as an intermediate terrace"
# A survey record is applied only to the building that carries it.
job["court"] = dict(id="sample", level=21.7, clear=list(box(65, 50, 75, 90).exterior.coords))
parts = build(base)
assert at(72, 70) == 21.7 and at(80, 70) == 90
assert step.build(job)["cuts"][0][:2] == (90, 21.7)
del job["court"]
parts = build(base)
assert at(72, 70) == 90 and at(55, 60) == 22
# The level histogram combines these towers. A 1 m step between them is not a parapet.
left, right = box(53, 55, 78, 95), box(85, 55, 105, 75)
parts = build([(floor, 12.), (left, 40.), (right, 41.)])
assert at(64, 70) == at(95, 65) == 40
prisms = [dict(o=list(g.exterior.coords), i=[list(h.coords) for h in g.interiors], z=[lo, hi]) for g, lo, hi in parts]
blocks = [dict(src="lidar", front=0., gable=None, prisms=prisms)]
parapets.measure(blocks, step.dsm, (0, 0), .5)
assert [p["edge"] for p in prisms if p["z"][1] == 40] == [0, 0]
for g, _, hi in parts:
    if hi == 40:
        rim = shapely.contains_xy(g, x, y) & ~shapely.contains_xy(g.buffer(-.75), x, y)
        step.dsm[rim] += .8
parapets.measure(blocks, step.dsm, (0, 0), .5)
assert [p["edge"] for p in prisms if p["z"][1] == 40] == [16, 16]

# A later flight shows two decks, less than a storey apart, in place of an upper floor.
outline = list(floor.exterior.coords)[:-1]
deck = dict(on=0, o=list(left.exterior.coords)[:-1], level=23.45, pe=19)
room = dict(on=1, o=list(box(55, 60, 60, 65).exterior.coords)[:-1], level=27., pe=0)
survey = dict(id="decks", source="test", date="2025-08-26", outline=outline, previous=32., level=22., pe=255, above=[deck, room])
old = dict(id="decks", src="lidar", front=2., gable=None, top=30., prisms=[dict(o=outline, i=[], z=[1., 32.])])
moved = [(outline[0][0] + .01, outline[0][1]), *outline[1:]]
for change in [dict(id="next"), dict(src="map"), dict(gable=[1, 2]), dict(prisms=[]),
               dict(prisms=[dict(o=moved, i=[], z=[1., 32.])]), dict(prisms=[dict(o=outline, i=[], z=[1., 32.01])])]:
    block = {**old, **change}
    try: step.surveyed_roof(block, survey)
    except ValueError as error: assert survey["id"] in str(error)
    else: raise AssertionError("a stale roof survey did not stop the build")
    assert block == {**old, **change}
for bad in [dict(source=""), dict(level=0.), dict(pe=256), dict(above=[room]), dict(above=[deck, deck]),
            dict(above=[dict(deck, level=22.5), room]),
            dict(above=[deck, {**room, "o": list(right.exterior.coords)[:-1]}])]:
    block = old.copy()
    try: step.surveyed_roof(block, {**survey, **bad})
    except ValueError: pass
    else: raise AssertionError("invalid roof survey accepted")
    assert block == old
block = old.copy()
step.surveyed_roof(block, survey)
roofs = {survey["id"]: survey}
with contextlib.redirect_stdout(io.StringIO()) as log:
    step.check_roof_steps(roofs, [block["id"]])
assert "1 of 1 used" in log.getvalue()
for used in [[], ["decks", "decks"]]:
    with contextlib.redirect_stdout(io.StringIO()) as log:
        try: step.check_roof_steps(roofs, used)
        except SystemExit as error:
            if not used: assert "decks" in str(error) and "0 of 1 used" in log.getvalue()
            else: assert "more than once" in str(error)
        else: raise AssertionError("a missing or repeated roof survey did not stop the build")
assert block["top"] == 25 and [q["z"] for q in block["prisms"]] == [[1., 22.], [22., 23.45], [23.45, 27.]]
assert parapets.measure([block], step.dsm, (0, 0), .5) == 1
assert parapets.measure([block], np.zeros_like(x), (0, 0), .5) == 1
assert [(q["edge"], q["edge_at"]) for q in block["prisms"]] == [(255, 22.), (19, 23.45), (0, 27.)]

# Packed outlines use 2 cm units relative to the tile. Check support again after that rounding.
for path in (common.ROOT / "cities").glob("*/heights.json"):
    records = json.loads(path.read_text()).get("roof_steps", [])
    assert len({q["id"] for q in records}) == len(records)
    for q in records:
        city = json.loads(path.with_name("city.json").read_text())
        grid = np.asarray((city.get("grid") or city["extent"])[:2]) - city["origin"]
        centre = np.asarray(Polygon(q["outline"]).centroid.coords[0])
        origin = grid + (centre - grid) // 400 * 400
        rings = [q["outline"], *(row["o"] for row in q["above"])]
        wire = [Polygon(np.round((np.asarray(ring) - origin) * 50)) for ring in rings]
        assert all(g.is_valid and not g.is_empty for g in wire), q["id"]
        for row, g in zip(q["above"], wire[1:]):
            assert wire[row["on"]].covers(g), q["id"]

# Fronts that are bent or stand at another angle keep it. Squared up, their corners moved by metres, and a spike was left where two floors met.
# First and last cell of every row of a real tower with three fronts, as the scan of 2016 shows it.
rows = """30-37 29-44 28-50 28-51 27-52 26-53 25-53 23-53 20-53 15-54 11-55 6-56 4-58 2-60 1-61 0-63 0-66 1-68 1-70 1-71 2-73 2-74
2-75 2-76 2-76 2-76 1-75 1-75 1-75 0-74 1-74 1-73 1-73 2-73 2-73 2-73 2-73 2-74 3-74 3-73 3-73 4-72 4-71 4-71
4-70 5-69 5-69 5-68 6-67 6-67 6-66 7-66 7-65 7-65 7-64 8-64 8-63 8-62 9-62 9-61 9-60 9-60 10-59 10-59 10-58 10-58
11-57 11-57 11-56 12-56 12-55 12-54 12-53 12-52 13-50 13-50 14-49 15-49 17-48 17-47 17-47 18-46 18-46 18-45 18-45 19-44 19-44 20-43
21-43 37-42 39-41 40-40"""
seen = np.zeros((92, 77), bool)
for row, span in zip(seen, rows.split()): first, last = map(int, span.split("-")); row[first:last + 1] = True
cells = shapely.union_all([box(b / 2, a / 2, b / 2 + .5, a / 2 + .5) for a, b in np.argwhere(seen)])
beside = lambda used: max(step.trace(seen, 0, 0, .5, used), key=lambda g: g.area).symmetric_difference(cells).area / cells.length
assert beside(None) > .35 and beside(set()) < .2, (beside(None), beside(set()))
bent = Polygon([(62, 55), (104, 55), (104, 91), (71.5, 91)])
# A wall round the machines of a tower with a room inside: the roof between them stays where the scan saw it.
wall = bent.difference(bent.buffer(-1, join_style="mitre"))
room = box(74, 64, 88, 76)
links = [box(67, 69, 75, 69.5), box(80, 53, 80.5, 65)]
parts = build([(floor, 22.), (bent, 90.), *((g, 95.5) for g in (*links, wall, room))])
assert sum(len(q[0].interiors) for q in parts) == 1, "the wall is closed"
yard = bent.buffer(-2.5).difference(shapely.union_all([room.buffer(1.5), *(g.buffer(1.5) for g in links)])).representative_point()
assert at(81, 70) == 95.5 and at(103.5, 73) == at(92, 55.5) == 95.5 and at(yard.x, yard.y) == 90
# A tower on more than seven steps keeps its top.
steps = [(floor.buffer(-2.4 * k, join_style="mitre"), 12. + 5 * k) for k in range(10)]
parts = build(steps)
assert at(80, 75) > 47, at(80, 75)
# Trees on a low roof come off, and the height that the walls are chosen by goes down with them.
crowns = box(60, 60, 90, 90); step.dsm = np.where(shapely.contains_xy(floor, x, y), 5., 0.)
on = shapely.contains_xy(crowns, x, y); step.dsm[on] = 11 + np.random.default_rng(4).uniform(-1.5, 1.5, on.sum()); inside = shapely.contains_xy(crowns, *np.meshgrid(np.arange(200) + .5, np.arange(200) + .5))
echo, step.echo = step.echo, [np.ones((200, 200)), np.where(inside, .9, 0.)]
result = step.build(job)
assert result["trees"], "the crowns stayed as rooms"
assert abs(result["top"] - 5) < .1 and result["top"] == max(q[2] for q in result["prisms"]) - result["front"], result["top"]

# An even 5 m roof visible beside the trees outweighs the three storeys on the map.
three = dict(job, tag="apartments", floors=3, osm_floors=3, least=9.15, mapped=9.15)
kept = step.build(three)
assert kept["src"] == "lidar" and kept["prisms"] == result["prisms"] and kept["top"] == result["top"]
assert "estimate" not in kept and kept["trees"] == result["trees"]

# With bare ground beside the trees and only a strip at 5 m, estimate the height from the three storeys.
solid = step.dsm.copy()
step.dsm[~on & (x < 100)] = 0.
raised = step.build(three)
assert raised["src"] == "map" and raised["estimate"] == "OpenStreetMap storeys"
assert raised["top"] == 9.15 and raised["prisms"] == [[*result["prisms"][0][:2], raised["front"] + 9.15]]
assert raised["trees"] == result["trees"]
for control in [dict(three, floors=2, osm_floors=2, least=6.1, mapped=6.1), dict(three, osm_floors=None, mapped=10.9)]:
    kept = step.build(control)
    assert kept["src"] == "lidar" and kept["prisms"] == result["prisms"] and "estimate" not in kept
step.dsm = solid
# A real room found after the treetops came off still counts towards the height.
with patch.object(step, "rooms", return_value=[[box(94, 70, 104, 80), 5., 8.]]):
    kept = step.build(three)
    assert kept["top"] == 8 and kept["src"] == "lidar" and len(kept["prisms"]) == 2
step.echo = echo
step.dsm[on] = 5.
assert step.build(three)["src"] == "lidar", "without removed crowns the measured roof should stay"
print("roof levels ok")
