# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/seawall_shore_test.py. Where the land ends beside the seawall, its steps down to the shore, and no boulder on a way."""
import json, sys, pathlib, tempfile; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
from types import SimpleNamespace
import numpy as np, shapely
import flights, promenade, seams, shore
from shapely.geometry import LineString, Point, Polygon, box

# the shore beside the seawall: what the map calls land is checked against its own wall, the rocks and the scan
land = box(0, 0, 100, 40).union(box(48, -30, 51, 1)); sea = box(-10, -50, 110, 41).difference(land); heap = box(44, -32, 55, .5)
strip = shore.spits(sea, heap); assert 70 < strip.area < 100 and strip.bounds[3] < 4, f"{strip.area:.0f} m2 of lawn between the boulders of a groyne"
assert shore.spits(sea, heap, [LineString([(49.5, 5), (49.5, -30)])]).is_empty, "a groyne that one walks on stays"
assert shore.spits(box(-10, -50, 110, 0), box(40, -9, 60, 4)).is_empty, "the land behind a heap of rock isn't a strip"
mapped = LineString([(0, 6), (100, 6)]); sea = box(-10, -50, 110, 0).union(box(-10, -1, 20, 8)).difference(box(-10, 6, 110, 9)); read = lambda low: lambda x, y: np.where(np.asarray(y) > 6, 4., low)
assert abs(shore.outside(sea, [mapped], read(2.)).area - 80 * 6) < 20, "the beach in front of the wall is still land"

# A second wall needs its own evidence and land behind it. The same stroke doubled back across water is no wall.
outer = LineString([(30, 0), (70, 0)]); front = box(20, -5, 80, 5); empty = Polygon()
def sides(water, known):
    return list(promenade.sides([(outer, 0)], water, empty, front, known))
assert not list(promenade.sides([(outer, 0)], front, empty, box(30, .12, 70, 1), empty)), "a return stroke in an opening stays"
assert sides(sea, outer.buffer(.45)) == [(outer, 3)], "a separate mapped retaining wall is lost"
assert sides(sea, empty) == [(shapely.reverse(outer), 2)], "the bank should slope toward the sea"
assert not sides(front, outer.buffer(.45)), "an edge with water on both sides still stands"
assert list(promenade.sides([(outer, 0)], front, empty, empty, empty)) == [(outer, 0)], "changed an edge away from the seawall"

# The fitted granite has ended but the mapped wall continues behind a beach. The old shoreline
# runs out and back on the sand, with less land between the two strokes than half a cap.
back = LineString([(0, 8), (100, 8)])
beach = box(0, -20, 100, 8).difference(box(20, -.1, 80, 0))
sand = box(20, -.1, 80, 0)
assert not list(promenade.sides([(outer, 0)], beach, empty, empty, back.buffer(.45), sand)), "a false face at the foot of the beach"
for water, known, patch in [(sea, back, sand), (beach, outer, sand), (beach, back, empty)]:
    assert list(promenade.sides([(outer, 0)], water, empty, empty, known.buffer(.45), patch)) == [(outer, 0)], "lost a solid bank, a mapped wall or an edge away from sand"

# A narrow piece of high sand can be attached at one end. Its long edge comes from the
# eight-metre cut, a metre grid of beach already runs below it.
tip = Polygon([(30, 0), (70, 0), (70, -5)])
water = box(0, -20, 100, 8).difference(tip.union(box(70, -5, 100, 8)))
assert shapely.union_all(list(promenade.sand_spits(water, back, tip))).equals(tip)
# A turn at one end of the cut can bring the next length of wall closer to the sand.
turn = LineString([(23.5, 0), (23.5, 8), (100, 8)])
assert shapely.union_all(list(promenade.sand_spits(water, turn, tip))).equals(tip)
# Another wall is nearer than the one that made the cut on its last four metres.
# The thin strip still ends at x=40. Stopping at x=36 leaves high sand with a vertical end.
corner = LineString([(0, 8), (42, 8), (42, 0)])
tail = Polygon([(30, 0), (36, 0), (40, 0), (40, -.2)])
bay = box(0, -20, 100, 8).difference(tail.union(box(40, -5, 100, 8)))
assert shapely.union_all(list(promenade.sand_spits(bay, corner, tail))).equals(tail), "the cut stopped at a nearer wall"
assert not list(promenade.sand_spits(bay, LineString([(42, 8), (42, 0)]), tail)), "no wall across the cut"
bank = Polygon([(30, 0), (36, 0), (40, 0), (40, -3)])
assert not list(promenade.sand_spits(bay.difference(bank), corner, bank)), "cut into a wide bank near a second wall"
assert not list(promenade.sand_spits(water, back, empty)), "removed a bank without sand"
assert not list(promenade.sand_spits(water, mapped, tip)), "removed a bank away from the cut"
assert not list(promenade.sand_spits(box(0, 0, 100, 8), back, box(0, -25, 100, 0))), "cut into a wide beach"
assert shore.outside(sea, [mapped], read(3.8)).is_empty and shore.outside(sea, [mapped], read(np.nan)).is_empty, "level ground in front of a wall, or ground that the scan doesn't see, stays as the map draws it"

# Sand across the cut and its return to the wall. Leave room under the path, but no step in the beach.
def sand_join():
    tip = box(10, 6, 20, 16); beach = tip.union(box(10, 16, 40, 40)); sea = box(0, 0, 40, 40).difference(beach)
    wall = LineString([(28, 16), (28, 0)]); path = box(27, 17, 30, 19)
    high = np.full((11, 11), 2200, np.uint16); h = np.full((41, 41), shore.SAND | 300, np.uint16)
    h[16:] |= shore.UNDER; h[15, 16] = 0; h[16, 13] = 300; h[16, 14] = shore.SAND | 200
    final = dict(sand=beach, path=path, road=empty, sidewalk=empty, bike=empty, plaza=empty)
    g = dict(sea=sea, final=final, paving=SimpleNamespace(b=empty), pier=empty, road_deck=empty)
    layer, scan = promenade.layer, shore.scan
    try:
        promenade.layer = lambda name: [{"class": "wall", "geometry": wall}]
        shore.scan = lambda x, y, bare=False: np.full(len(x), 2.)
        promenade.offshore(g, [(np.array(wall.coords),)], np.zeros_like(h, bool), h, (0, 0), high, {})
    finally:
        promenade.layer, shore.scan = layer, scan
    assert (h[15:18, 16] == shore.SAND | 315).all(), "a step or bare stone between two pieces of beach"
    assert h[16, 24] == shore.SAND | 315, "the step continues along the return to the wall"
    assert 300 < (h[14, 16] & 1023) < 315 and h[13, 16] == shore.SAND | 300, "the bank runs too far into the beach"
    assert h[17, 28] == shore.SAND | shore.UNDER | 300 and h[16, 13] == 300 and h[16, 14] == shore.SAND | 200
    # A wall profile takes precedence over the grid. It is encoded in twentieths of a metre.
    ways = dict(wayn=np.array([2]), wayk=np.array([0]), way0=np.array([560, 0]), wayd=np.array([0, 0, 0, 640]),
                wayz=np.array([2210, 2210]), wayf=np.array([63, 63]))
    promenade.sand_end(tip, sea, beach, wall, [], h, (0, 0), high, ways)
    assert h[16, 27] == shore.SAND | 325 and h[16, 16] == shore.SAND | 315
    before = h.copy()
    promenade.sand_end(tip, sea, tip, wall, [], h, (0, 0), high + 10, {})
    assert np.array_equal(h, before), "sand ends on one side of the cut"

    # At a walk use the finished shore, after two passes that can fill missing sand.
    import above_sea
    h[:] = shore.SAND | shore.UNDER | 310
    h[16, 28] = 310
    h[18, 28] = shore.SAND | 180
    cap = LineString([(28, 15), (28, 17)])
    beyond = LineString([(28, 18), (28, 24)])
    saved = shore.SPEC
    try:
        shore.SPEC = dict(sandJoins=[[[28, 12], [28, 20]]])
        promenade.sand_walk(h, (0, 0), dict(w=11, h=11), dict(ways, ground=above_sea.packed(high)))
        assert (h[15, 27:30] == shore.SAND | shore.LEVEL | 324).all(), "15 cm step at the walk"
        assert h[15, 30] == shore.SAND | shore.UNDER | 310 and h[16, 28] == 310 and h[18, 28] == shore.SAND | 180
        walls = promenade.behind([cap, beyond], [(np.array([(0., 1.), (0., 7.)]),)])
        assert len(walls) == 2 and walls[0] == beyond, "lost a wall end or left an isolated cap in open sand"
    finally:
        shore.SPEC = saved

sand_join()

# Where the cut crosses dry sand, both sides of its turn need the walk height.
# Use the Vancouver joins and a flat bank, so a missing arm shows up as a step.
def beach_turns():
    import above_sea
    saved = shore.SPEC
    try:
        shore.SPEC = json.loads((pathlib.Path(__file__).resolve().parents[1] / "cities/vancouver/seawall.json").read_text())
        ground = above_sea.packed(np.full((21, 21), 2200, np.uint16))
        for name, x, y, posts in [
            ("Third Beach", -2640, 1932, [(-2601, 1974), (-2598, 1973), (-2599, 1968)]),
            ("south tip", -2604, 2280, [(-2563, 2322), (-2563, 2323)]),
            ("pool exit", -2196, 1124, [(-2157, 1163), (-2155, 1161)]),
        ]:
            h = np.full((81, 81), shore.SAND | shore.UNDER | 280, np.uint16)
            promenade.sand_walk(h, (x, y), dict(w=21, h=21), dict(ground=ground))
            for i, j in posts:
                assert h[j - y, i - x] == shore.SAND | shore.LEVEL | 314, (name, i, j)
            if name == "Third Beach":
                assert h[1973 - y, -2596 - x] == shore.SAND | shore.UNDER | 280, "sand rose under the path"
    finally:
        shore.SPEC = saved

beach_turns()

# a level crossing through a lower beach stays, however long the beach is, and so does nothing else of the land there
cross = lambda x, y: np.where((np.asarray(y) > 6) | (np.abs(np.asarray(x) - 50) < 10), 4., 2.); wide = box(-10, -50, 110, 0); front = shore.outside(wide, [mapped], cross)
assert front.intersection(box(42, 0, 58, 6)).is_empty and abs(front.area - 80 * 6) < 40, f"{front.area:.0f} m2 of beach on both sides of a crossing"

# which flights are built is decided once: neither one indoors nor one below a roof opens the wall, and a flight that is mapped twice counts once, whichever comes first
row = lambda *c, inside=False: dict(id=f"{c} {inside}", geometry=LineString(c), subtype="road", width_rules=None, level_rules=None, road_flags=[dict(values=["is_indoor"], between=None)] if inside else None, **{"class": "steps"})
for pair in ([row((50, 8), (50, 1), inside=True), row((50, 8), (50, 1))], [row((50, 8), (50, 1)), row((50, 8), (50, 1), inside=True)], [row((50, 8), (50, 1)), row((50, 8), (50, 1))]):
    assert sum(why is None for _, why in flights.sort_out(pair)) == 1, [why for _, why in flights.sort_out(pair)]
one = [row((50, 8), (50, 1))]; assert [w for _, w in flights.sort_out(one, houses=[box(45, 0, 55, 9)]) + flights.sort_out(one, models=[box(45, 0, 49.5, 9)]) + flights.sort_out(one, inside=lambda p: False)] == ["houses", "models", "edge"]

# steps from the seawall down to the beach begin at the edge of the path, go as deep as the scan says, and the shore lies below them
sea = box(-10, -50, 110, 0); path = box(-10, 6, 110, 10); height = lambda x, y: np.clip(1.8 + .5 * np.asarray(y, float), 1.8, 3.8); near = box(-10, 0, 110, 15)
one, = shore.descents([row((50, 8), (50, 1)), row((20, 30), (20, 25)), row((70, 7), (70, 5.5))], sea, near, path, height, height)
l, wide, top, foot, _, own = one; assert abs(l.length - 5) < .01 and l.coords[-1] == (50, 1) and abs(top - 3.8) < .01 and abs(foot - 2.3) < .01, "one flight, from the path to the beach"
assert own.intersects(sea) and abs(own.intersection(LineString([(0, .5), (100, .5)])).length - 2) < .1, "the opening is as wide as the steps and reaches the beach"
assert not shore.descents([row((50, 8), (50, 1))], sea, near, path, lambda x, y: np.full(np.shape(x), 3.), lambda x, y: np.full(np.shape(x), 3.)), "steps on level ground aren't an opening"
# which ones are built, of how many steps: the same cases as in stairs.test.js, so that the wall never opens for steps that the game doesn't build
flat = lambda z: lambda x, y: np.full(np.shape(x), z); beach = box(-10, -50, 110, 3.9); cases = json.loads((pathlib.Path(__file__).parent / "steps-down.json").read_text())["cases"]
def built(c, **more):
    line = LineString(c["line"]); got = shore.descents([dict(row((0, 0), (1, 1)), geometry=line, width_rules=[dict(value=c["wide"])])], beach, near, box(-10, c["line"][0][1], 110, 20), flat(c["top"]), flat(c["foot"]), **more); return got[0] if got else None
for c in cases:
    got = built(c); assert bool(got) == (c["steps"] > 0), c["what"]
    if got: assert shore.steps_down(got[0].length, *got[2:4]) == c["steps"] and abs(got[0].length - c.get("long", LineString(c["line"]).length)) < .01, f"{c['what']}: {got[0].length:.2f} m"
# a flight that runs on over the beach needs room there: no rock, no second path and no water. One that is long enough stays as the map has it
short, whole = cases[1], cases[0]; rock, over, on = box(50.8, 1.5, 52, 2.2), LineString([(40, 1.6), (60, 1.6)]), LineString([(50, 3), (50, -9)])
assert built(short, ways=[on]) and not built(short, things=[rock]) and not built(short, ways=[over]) and built(whole, things=[rock], ways=[over]), "a flight runs on over a rock or a path"
# A paved continuation runs from the mapped foot towards the beach. The stair may
# borrow its first metre, but must leave the way beyond the last riser intact.
landing, = shore.descents([row((50, 5), (50, 3))], sea, near, box(-10, 5, 110, 20), flat(4), flat(2.2), ways=[on])
assert landing[5].contains(Point(50, 2.1)) and not landing[5].contains(Point(50, 1.9)), "the stair cut took the onward path"
assert not built(dict(short, top=1.95, foot=.15)) and not built(short, ways=[LineString([(40, 1.2), (60, 1.2)])]), "a flight runs on into the water"
# steps that end on a path which goes by are steps between two paths: the wall stays closed, whether the lower one is mapped in one piece or in two
low = [[(40, 3), (60, 3)], [(40, 2), (50, 3.1), (60, 4)]]
for w in low: assert not built(short, ways=[LineString(w)]) and not built(whole, ways=[LineString([(x, y - 3 + whole["line"][1][1]) for x, y in w])]), "a flight between two paths opens the wall"
assert not built(whole, ways=[LineString([(x, whole["line"][1][1]), whole["line"][1]]) for x in (40, 60)]) and built(whole, ways=[LineString([(40, whole["line"][1][1]), whole["line"][1]])]), "a lower path in two pieces, or one that ends at the steps"
assert built(whole, ways=[LineString([(40, whole["line"][0][1]), (60, whole["line"][0][1])])]), "the path at their head closes the wall"
# a path that begins at their foot may only go straight on: one that turns across them, or comes back over them, keeps the wall closed
turns, back, aside = LineString([(50, 3), (50, 2.5), (60, 2.5)]), LineString([(50, 3), (56, 3), (56, 1.5), (45, 1.5)]), LineString([(50, 3), (58, 3)])
for y in (2.9, 2.5, 2.1, 2., 1.9, 1.5): assert not built(short, ways=[LineString([(50, 3), (50, y), (60, y)])]), f"a flight that ends at 2 lies on a path that turns at {y}"
for w in ([(50, 3), (50, -3), (50, 2.4)], [(50, 3), (50, -3), (55, -3), (55, 1.5), (45, 1.5)]): assert not built(short, ways=[LineString(w)]), "a flight runs on over a path that comes back"
assert built(short, ways=[LineString([(50, 3), (50, .7), (60, .7)])]) and built(short, ways=[LineString([(50, 3), (50, 1.8), (56, -4.2)])]), "a path that turns away after the foot keeps the wall closed"
assert not built(short, ways=[turns]) and not built(short, ways=[back]) and not built(short, ways=[aside]) and built(short, ways=[LineString([(50, -9), (50.1, 3.1)])]), "a flight runs on across a path that begins at its foot"
# what 21_stairs.py writes down is what was checked: whole decimetres and centimetres
for c in cases:
    if got := built(dict(c, top=c["top"] + .0049, foot=c["foot"] - .0049, line=[[a + .049, b - .049] for a, b in c["line"]])): assert all(abs(v * k - round(v * k)) < 1e-6 for v, k in [*((v, 10) for p in got[0].coords for v in p), (got[1], 10), (got[2], 100), (got[3], 100)]) and shore.steps_down(got[0].length, *got[2:4]), c["what"]

# a face of stones that slopes down from the path: no wall at its edge, no step between the two, and beside it all stays as it was. Land north of y = 20, 4 m high, rock at .5 in front of it
g = np.full((40, 40), 4.); land_ = np.zeros((40, 40), bool); land_[20:] = True; fill = ~land_; low = np.where(land_, 0., .5); on_ = np.zeros((40, 40), bool); on_[15:25, 10:30] = True
f_, z, lean = shore.batter(fill.copy(), low.copy(), land_, on_, g); down_ = z[19:9:-1, 20]
assert down_[0] == 4 and (np.diff(down_) >= -3.01).all() and (np.diff(down_) <= 0).all() and down_[-1] == .5 and (z[:20, :8] == .5).all() and lean[21, 20] and lean[18, 20] and not lean[18, 2], f"the slope of stones: {down_.round(1)}"
assert shore.batter(fill, low, land_, on_ & False, g)[1] is low, "a shore without such a face changes"
with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t); old = {k: getattr(shore, k) for k in ("CACHE", "OPEN", "X0", "Y0")}; import edges; was = edges.slopes; code = np.where(np.arange(201) < 100, 250, 0)[:, None].repeat(201, 1).astype(np.uint16); np.save(t / "fore.npy", code); np.save(t / "ground.npy", np.full((200, 200), 5.))
    try:
        shore.CACHE, shore.OPEN, shore.X0, shore.Y0 = t, t / "none.npy", shore.OX - 50, shore.OY - 100; edges.slopes = lambda: box(0, 0, 0, 0); shore.SPEC["sloped"] = [dict(outline=[[30, -5], [60, -5], [60, 5], [30, 5]])]; slants_ = []; left = shore.flush([LineString([(0, 0), (90, 0)])], slants_)
    finally: [setattr(shore, k, v) for k, v in old.items()]; edges.slopes = was; del shore.SPEC["sloped"]
assert [tuple(round(v) for v in (l.coords[0][0], l.coords[-1][0])) for l in left] == [(0, 30), (60, 90)], f"the wall at the edge of the land: {left}"
assert [tuple(round(v) for v in (*l.coords[0], *l.coords[-1])) for l in slants_] == [(60, 0, 30, 0)], f"the stones below the paving, with the water on the left: {slants_}"      # here it lies in the south

# the stones at Brockton Point begin 2.3 m outside the wall behind the walk, first west of the lighthouse, though the map draws the shore up to 4 m further out. The profile, the mean of two scans: metres outside that edge, height
face_, east_ = [q for q in json.loads((pathlib.Path(__file__).resolve().parents[1] / "cities/vancouver/seawall.json").read_text())["sloped"] if "crest" in q]; shore.SPEC["sloped"] = [face_]; edge_, whole_, taken = LineString(face_["crest"]), Polygon(face_["outline"]), shore.crests(); profile = np.array([(0, 3.99), (.5, 3.45), (1, 2.89), (1.5, 2.36), (2, 1.81), (2.5, 1.24), (3, .85), (3.5, .56), (4, .45)])
face = np.array([(231.67, 1756.04), (232.57, 1758.94), (233.58, 1761.81), (234.71, 1764.63), (235.94, 1767.41), (237.28, 1770.14), (238.74, 1772.8), (240.36, 1775.38), (242.07, 1777.89), (243.89, 1780.32), (245.83, 1782.67), (247.84, 1784.94), (249.96, 1787.13), (252.19, 1789.19), (254.5, 1791.16), (256.89, 1793.04), (259.37, 1794.79), (261.92, 1796.46), (264.52, 1798.03), (267.21, 1799.44), (269.95, 1800.76), (272.75, 1801.93), (275.66, 1802.83), (278.63, 1803.47), (281.64, 1803.9)])      # the wall behind the walk
out_ = [LineString(face).distance(Point(p)) for p in face_["crest"] if 233 < p[0] < 281]; assert len(out_) > 12 and 2.2 < min(out_) and max(out_) < 2.4, f"the walk at Brockton Point is {min(out_):.2f} to {max(out_):.2f} m wide"
assert taken.geom_type == "Polygon" and 200 < taken.area < 350 and taken.contains(Point(258.3, 1801.7)) and not taken.contains(Point(261.2, 1796.5)), f"what the slope takes from the land: {taken.wkt[:200]}"
# the path is paved up to that edge, and its rail stands on the paving
lower_ = LineString(face).parallel_offset(1, "left"); paved_ = shore.ledge(lower_.buffer(.9)); rim_ = [edge_.interpolate(v) for v in np.arange(5, 55, 2.)]
assert min(paved_.distance(p) for p in rim_) == 0 and all(paved_.buffer(.01).contains(p) for p in shapely.get_parts(shapely.points(shapely.get_coordinates(edge_.parallel_offset(.18, "right").intersection(box(236, 1760, 278, 1810)))))), "lawn between the path and the stones"
assert paved_.intersection(taken).area < .01 and 110 < paved_.area < 180 and shore.ledge(Point(0, 0).buffer(3)).is_empty, f"{paved_.area:.0f} m2 of paving"
# in the west it ends at the corner of the lookout: the edge that the map draws along the lookout keeps its wall, and the slope begins right beside that
assert not any(whole_.contains(Point(p)) for p in ((229.27, 1765.71), (230.23, 1766.75), (231.5, 1766.94), face_["crest"][0])) and whole_.distance(Point(231.5, 1766.94)) < .5 and whole_.contains(Point(233.4, 1768)), "the lookout stands open"
nx, ny = np.meshgrid(np.arange(200, 311), np.arange(1740, 1831)); off_ = lambda x, y: shapely.distance(edge_, shapely.points(x, y)) * np.where(shapely.contains_xy(edge_.buffer(40, single_sided=True), x, y), 1, -1); high = lambda d: np.interp(d, *profile.T)
# on the pipeline's own squares: the sea is drawn in whole metres, and the land covers every corner it touches
import raster; small = dict(X0=shore.OX + 200, Y0=shore.OY + 1740, X1=shore.OX + 310, Y1=shore.OY + 1830); was = [(m, k, getattr(m, k)) for m, names in ((raster, small), (shore, ("X0", "Y0", "W", "H", "land"))) for k in names]; walk_ = Polygon()
try:
    for k, v in small.items(): setattr(raster, k, v)
    shore.X0, shore.Y0, shore.W, shore.H, shore.land = small["X0"], small["Y0"], 220, 180, lambda seg: walk_; far_ = off_(nx, ny); in_ = shapely.contains_xy(whole_, nx, ny); assert np.array_equal(in_ & (far_ > 0), shapely.contains_xy(taken, nx, ny)), "the slope takes land behind the edge of the path, or leaves some in front of it"
    cells = shore.burn([edge_.buffer(60, single_sided=True).union(taken)], 1.0) > 0; past_ = shore.past_crest(None); land_ = shore.covered(cells, past_); assert not land_[in_ & (far_ > 0)].any() and shore.covered(cells)[in_ & (far_ > 0)].sum() > 20, "the land reaches past the crest"
    scan_ = high(off_(nx + 1., ny - .2)); scan_ = np.where(scan_ < 3.4, scan_, 3.4)      # measured: the scan has everything 1 m further west and .2 m further north than the map. Of its heights foreshore() takes none above 3.4 m
    f_, z, lean = shore.batter(~land_, shore.shifted(scan_), land_, shapely.intersects_xy(whole_, nx, ny), np.full(nx.shape, 4.05), past_)
    flat_, deep_ = (shore.walked(np.full(nx.shape, v)) for v in (4.6, 3.5)); on_ = lambda a, x, y: a[(nx == x) & (ny == y)][0]; assert abs(on_(flat_, 260, 1797) - 3.92) < .01 and abs(on_(deep_, 260, 1797) - 3.92) < .01 and flat_[0, 0] == 4.6 and flat_.max() == 4.6, "the walk above the stones has the height of the bank behind it"
    assert abs(on_(flat_, 233, 1763) - 3.92) < .01 and on_(deep_, 233, 1763) == 3.5, "past the end of the slope a stone may come up through the walk, or the land there is lifted"
    walk_ = Point(260, 1800).buffer(2); left_ = {*zip(*(v.tolist() for v in shore.past_crest(None)[:2]))}; assert (60, 60) in {*zip(*(v.tolist() for v in past_[:2]))} - left_ and (63, 64) in left_, "a walk loses the ground it stands on"
    shore.X0 += 5000; assert all(len(v) == 0 for v in shore.past_crest(None)) and shore.shifted(scan_) is not scan_ and np.array_equal(shore.shifted(scan_), scan_), "a part of the city without this place changes"
finally: [setattr(m, k, v) for m, k, v in was]; del shore.SPEC["sloped"]
on_ = in_ & (nx > 236) & (nx < 279) & (far_ > 0); miss = np.abs(z - high(far_)); assert on_.sum() > 100, on_.sum()
for a in np.arange(0, 3, .5): band = on_ & (far_ >= a) & (far_ < a + .5); assert band.sum() > 15 and miss[band].max() < .5 and np.median(miss[band]) < .25, f"the slope at Brockton Point, {a} to {a + .5} m past its crest: {np.median(miss[band]):.2f} m off, at most {miss[band].max():.2f}"
assert shore.crests().is_empty and shore.shifted(scan_) is scan_, "a city without such a face changes"

# round the lighthouse and along the east side the same slope goes on: one edge from the west to the steps to the shore, 2.3 m outside the wall there too
wall_ = np.array([(321.95, 1731.9), (322.64, 1734.92), (323.14, 1737.93), (323.59, 1740.94), (323.96, 1743.97), (324.08, 1747.02), (324.02, 1750.07), (323.94, 1753.11), (323.82, 1756.16), (323.45, 1759.19), (322.93, 1762.19), (322.32, 1765.18), (321.58, 1768.14), (320.7, 1771.06), (319.64, 1773.92), (318.42, 1776.71), (317.16, 1779.49), (315.86, 1782.25), (314.39, 1784.92), (312.78, 1787.51), (311.05, 1790.02), (309.13, 1792.39), (306.97, 1794.55), (304.72, 1796.6), (302.27, 1798.41)])
turn_, round_ = LineString(east_["crest"]), Polygon(east_["outline"]); wide_ = [LineString(wall_).distance(Point(p)) for p in east_["crest"] if p[0] > 305 and p[1] > 1742]; assert len(wide_) > 15 and 2.2 < min(wide_) and max(wide_) < 2.4, f"the walk east of the lighthouse is {min(wide_):.2f} to {max(wide_):.2f} m wide"
assert whole_.intersection(round_).area == 0 and edge_.intersection(whole_.boundary).distance(turn_.intersection(whole_.boundary)) < .01 and edge_.intersection(whole_.boundary).distance(Point(287.8, 1812.2)) < .1, "the two parts of the edge don't meet"
assert not any(round_.contains(Point(p)) for p in ((327.2, 1737.6), (327, 1739.6), (328, 1739.7), (326.3, 1741.9))) and round_.distance(Point(326.3, 1741.9)) < .2, "the steps to the shore lose their wall, or the slope ends before them"
shore.SPEC["sloped"] = [face_, east_]; taken = shore.crests(); assert taken.geom_type == "Polygon" and taken.contains(Point(328, 1755)) and taken.contains(Point(287.8, 1813.5)) and not any(taken.contains(Point(p)) for p in ((325.5, 1755), (294.9, 1811.2), (287.5, 1811.5))), "what the slope takes from the land in the east"
paved_ = shore.ledge(LineString(wall_).buffer(2)); assert all(paved_.distance(turn_.interpolate(v)) < .01 for v in range(32, 90, 2)) and paved_.intersection(taken).area < .01, "lawn between the path and the stones in the east"
# the walk has one height from side to side, the measured one, also below the lighthouse, where the scan is a guess
nx, ny = np.meshgrid(np.arange(280, 335), np.arange(1740, 1820)); side_ = lambda x, y: shapely.distance(turn_, shapely.points(x, y)) * np.where(shapely.contains_xy(turn_.buffer(40, single_sided=True), x, y), 1, -1)
was = shore.X0, shore.Y0; shore.X0, shore.Y0 = shore.OX + 280, shore.OY + 1740
try: flat_ = shore.walked(np.full(nx.shape, 5.)); rows_ = shore.strips()
finally: shore.X0, shore.Y0 = was; del shore.SPEC["sloped"]
near_ = shapely.contains_xy(round_, nx, ny) & (side_(nx, ny) < -.05) & (side_(nx, ny) > -2); assert near_.sum() > 120 and np.abs(flat_[near_] - 3.92).max() < .01 and flat_[ny == 1742].max() == 5, f"the walk above the stones: {flat_[near_].min():.2f} to {flat_[near_].max():.2f}"
# and the game gets it as two lines along the middle of the walk. Where they meet both count fully, and past the two open ends less and less
assert [r[0] for r in rows_] == [3, 3] and all(np.allclose(r[2], 3.92) for r in rows_) and shore.strips() == [], "the walk has another height in the game"
for (_, c, _, f, s), q, on in zip(rows_, (face_, east_), ([5, 0], [0, 8])): l = LineString(q["crest"]); c1 = c[(1 if on[0] else 0):(-1 if on[1] else None)]; assert abs(shapely.distance(l, shapely.points(c1)) - 1.15).max() < .03 and (f[(1 if on[0] else 0):(-1 if on[1] else None)] == 1).all() and not s.any(), "the line along the walk leaves its middle"
(west_, wf_), (south_, sf_) = (rows_[0][1], rows_[0][3]), (rows_[1][1], rows_[1][3]); assert wf_[0] == 0 and sf_[-1] == 0 and wf_[-1] == sf_[0] == 1 and abs(np.hypot(*(west_[1] - west_[0])) - 5) < .01 and abs(np.hypot(*(south_[-1] - south_[-2])) - 8) < .01 and LineString(west_).distance(LineString(south_)) < .1, "the walk ends with a step, or has a gap below the lighthouse"
assert LineString(south_).distance(Point(327.4, 1731.2)) > 1.2 + 2.3, "the foot of the ramp in the south is lifted"

# 05_ground.py asks beside() to keep a street off the path next to it
line_ = LineString([(0, 0), (60, 0)]); was = shore.ways; shore.ways = lambda seg: (line_, Polygon())
try: road_ = shore.beside(box(0, 1, 60, 8), [dict(g=LineString([(0, 5), (60, 5)]))], [])
finally: shore.ways = was
assert road_.bounds == (0, 1.9, 60, 8), f"the street beside the path: {road_.bounds}"

# and one whose foot stands right at the edge of a bank reaches the beach beside that bank, wherever its end is rounded to
bank_ = lambda e: lambda x, y: np.where(np.asarray(x) > e, 3.1, 2.3)
for e in (49.9, 50., 50.1, 50.5): got, = shore.descents([row((50, 8), (50, 3))], beach, near, box(-10, 8, 110, 20), flat(3.3), bank_(e)); assert got[3] == 2.3, f"a bank from {e} on beside the foot: {got[3]}"

# their foot is the ground: not the log or the stone that lay there, nor the water of that day
cell = lambda v, t=float: np.full((40, 40), v, t)
real = shore.node; shore.node = lambda a, x, y: a[(np.asarray(y) * 2).astype(int), (np.asarray(x) * 2).astype(int)]; at = np.array([10.]), np.array([10.]); foot = lambda raw, wet: float(shore.ground_of(cell(raw), cell(2.), cell(wet, bool), *at, bare=True)[0])
assert foot(2.7, False) == 2 and foot(.35, True) == 2 and foot(1.6, False) == 1.6 and foot(np.nan, False) == 2, [foot(2.7, False), foot(.35, True), foot(1.6, False)]; shore.node = real

z = np.full((40, 40), 5.); q = shore.OX - shore.X0, shore.OY - shore.Y0; o = LineString([(20 - q[0], 25 - q[1]), (20 - q[0], 18 - q[1])]); z = shore.below_steps(z, [(o, 2., 4., 2., None, None)])
assert z[25, 20] < 4 and z[22, 20] < 3.2 and z[18, 20] <= 2 and z[22, 23] == 5, "the shore comes up through the steps"
print("the seawall opens for its steps, and for nothing else")

# the granite itself. A straight shore of 100 m, 4 m high with its foot at 1.5 m, the path so and so far behind it, and the walls that the map draws
def granite(path, walls, back, z=4., land=None, top=False, raw=False, building=None, **options):
    with tempfile.TemporaryDirectory() as t:
        t = pathlib.Path(t); np.save(t / "fore.npy", np.full((200, 200), 250, np.uint16)); np.save(t / "dtm.npy", np.zeros(1)); old = {k: getattr(promenade, k) for k in ("CACHE", "X0", "Y0", "ways", "layer", "reader")}; was = shore._down
        try:
            promenade.CACHE = t; promenade.X0, promenade.Y0 = promenade.OX - 50, promenade.OY - 100; line = LineString([(path[0], back), (path[1], back)]); promenade.ways = lambda: (line, line); promenade.reader = lambda a=None: lambda x, y: np.full(np.shape(x), 4.); shore._down = []
            promenade.layer = lambda n: [{"class": "wall", "geometry": LineString([(a, 0), (b, 0)])} for a, b in walls]; c = np.column_stack([np.arange(path[0], path[1] + .1), np.full(round(path[1] - path[0]) + 1, back)])
            data = dict(shore=[LineString([(0, 0), (100, 0)])] if land is None else [LineString(land.exterior.coords)], sea=box(-20, -50, 120, 0) if land is None else box(-20, -50, 120, 60).difference(land))
            if building is not None: data["paving"] = SimpleNamespace(b=building)
            runs = promenade.wall(data, [(0, c, np.full(len(c), z))], **options)
        finally: [setattr(promenade, k, v) for k, v in old.items()]; shore._down = was
        if raw: return runs
        if top: return np.concatenate([r[3] for r in runs])
        return sorted((round(min(r[0][:, 0])), round(max(r[0][:, 0]))) for r in runs)
assert granite((0, 100), [], 4) == [(0, 100)], "no wall right beside the path"
assert granite((0, 100), [(0, 100)], 12) == [(0, 100)], "the mapped wall stops where the path swings away"
assert granite((42, 57), [], 8.5) == [], f"a wall that nobody has mapped or seen: {granite((42, 57), [], 8.5)}"
two = granite((0, 100), [(0, 40), (60, 100)], 8.5); assert len(two) == 2 and 38 <= two[0][1] <= 43 and 57 <= two[1][0] <= 62, f"the opening between two mapped walls: {two}"
shore.SPEC["sloped"] = [dict(outline=[[30, -5], [60, -5], [60, 5], [30, 5]])]; two = granite((0, 100), [(0, 100)], 4); del shore.SPEC["sloped"]
assert len(two) == 2 and 28 <= two[0][1] <= 31 and 59 <= two[1][0] <= 62, f"a path held by a slope of stones has no granite: {two}"
# the map draws one wall, and the path goes off inland, 40 m from the water: the wall goes on to its end. One that comes nowhere near the path is somebody else's
def bend(far):
    was = promenade.ways; one = LineString([(0, 4), (40, 4), (60, 40), (100, 40)]) if far else LineString([(0, 40), (100, 40)]); real = promenade.wall
    def wall(G, rows, gates=()): promenade.ways = lambda: (one, one); c = shapely.get_coordinates(shapely.line_interpolate_point(one, np.arange(0, one.length, 1.))); return real(G, [(0, c, np.full(len(c), 4.))])
    promenade.wall = wall
    try: return granite((0, 100), [(0, 100)], 4)
    finally: promenade.wall = real; promenade.ways = was
assert bend(True) == [(0, 100)], f"the mapped wall ends where the path goes inland: {bend(True)}"
assert bend(False) == [], "a wall that comes nowhere near the path"
# its top lies as high as the ground behind it: the path's height where the path is near enough to hold that ground, and the ground's own 10 m below a path on a slope
assert np.abs(granite((0, 100), [], 6, z=5., top=True) - 5).max() < .02, "the wall beside the path lies as high as the path"
assert np.abs(granite((0, 100), [(0, 100)], 10, z=6., top=True) - 4).max() < .02, "the wall 10 m below a path stands above the ground behind it"
# a strip of land half a metre wide, with water on both sides, carries no wall, let alone two
assert granite((0, 100), [(0, 100)], 6, land=box(0, 0, 100, .5)) == [], "two walls back to back on a strip of land"
# An isolated run after 05 without the banks from 06 must stop before trying to use the plain grid.
with tempfile.TemporaryDirectory() as t:
    cache = promenade.CACHE; promenade.CACHE = pathlib.Path(t)
    try:
        try: promenade.reader()
        except FileNotFoundError as e: assert "crag.npy" in str(e) and "06_nature_props" in str(e)
        else: raise AssertionError("a missing bank was ignored")
    finally: promenade.CACHE = cache

# The grid alone puts these slabs 70 cm below their paving. Check the top that stops a rider, including the end
# of each slab where the paving rises. The ground is sampled along the inside edge, not a metre up the bank.
def finished(p): return 4.7 + np.clip((p[:, 0] - 40) * .12, 0, 1) + (p[:, 1] > .5) * 2
run, = granite((0, 100), [], 4, levels=finished, raw=True)
q, path, foot, cap = run; ground = finished(q + [0, .24])
assert np.all(cap[:-1] + .4 >= np.maximum(ground[:-1], ground[1:]) + .35) and np.max(cap[:-1] - ground[:-1]) < .2, "a slab sinks below paving or rises far above it"
assert np.all(path > foot) and np.max(np.abs(np.diff(cap))) <= .2, "a step at the climb"

# A square straddling the wall must carry the walker above the rock. A square wholly at sea stays wet.
fore = np.full((6, 102), 150, np.uint16); wet = np.ones((5, 101), bool); fore[3, 50] |= shore.UNDER
promenade.footing(fore, wet, [run], (0, -2), box(49, -3, 53, 3))
assert not wet[2, 37] and not wet[2, 50] and (fore[3, 37] & shore.UNDER) and wet[2, 51] and not (fore[3, 51] & shore.UNDER), "a fall behind the wall or a dry patch at sea"
assert (fore & 1023 == 150).all() and wet[:2].all(), "the wall moved the rocks or the water below it"

# At a flight down to sand, a triangle can climb to the paving before it reaches the granite.
# Carry the low beach to the wall, keeping the higher bank, the stair cut and the rock as they are.
hidden = shore.SAND | shore.UNDER
beach = np.full((7, 17), 400 | hidden, np.uint16); beach[:3] = 280 | shore.SAND
beach[3, 4] = 400 | shore.UNDER; beach[3, 5] = 305 | hidden
expected = beach.copy(); expected[3, 3] = expected[3, 6] = 280 | hidden
walls = [(np.array([[x, 0], [y, 0]]),) for x, y in ((0, 6), (10, 16))]
read = shore.scan
try:
    shore.scan = lambda x, y, bare=False: np.where((x < 8) & bare, 1.6, 2.1)
    promenade.sand_at_steps(beach, walls, (0, -3), [[0, 1.8, 3, 3., 1.64, 8., 0., 8., -2.]])
finally: shore.scan = read
assert np.array_equal(beach, expected), "the sand climbs the granite, or a bank away from the low side of the steps moved"

# A block pointing into the wall crosses it with its end. A parallel one and a rail stay.
props = np.array([[20, 5., 1.25, 0], [20, 5., 1.25, np.pi / 2], [16, 5., 0., 0]])
assert np.array_equal(promenade.clear_blocks(props, [run]), props[1:]), "rough blocks through the granite, or an unrelated piece lost"

# A narrow point of land with a path across its neck. The wall must turn once, not end twice half a metre apart.
point = Polygon([(0, 0), (49.6, 0), (49.6, -2.6), (50.4, -2.6), (50.4, 0), (100, 0), (100, 30), (0, 30)])
neck = granite((10, 90), [(5, 95)], 4, land=point, raw=True)
assert len(neck) == 1 and np.ptp(neck[0][0][:, 0]) > 89 and neck[0][0][:, 1].min() > -2, "a break in the granite, or a second wall on a narrow spur"

# At a building on the shore both ends stop just outside its plinth, even halfway between metre samples.
plinth = box(43.5, -1, 53.5, 4); pieces = granite((0, 100), [], 4, building=plinth, raw=True)
assert len(pieces) == 2 and all(.35 < LineString(q).distance(plinth) < .5 for q, *_ in pieces), "the granite enters a building or stops short"
print("granite where a wall is known, and an end where it ends")

# no boulder on a path, as large and turned as the game draws it, whichever step has put it there
full = np.full((50, 50), 2); full[0, 0] = 3; tile = (400, 0, full, {5: (np.array([[2000, 2000], [2400, 2000], [2400, 3000], [2000, 3000]], np.uint16), np.array([[0, 1, 2], [0, 2, 3]])), 2: (np.array([[3000, 0], [4000, 0], [4000, 4000]], np.uint16), np.array([[0, 1, 2]]))})
P = [(37, 404, 4), (37, 419.9, 25), (37, 430, 25), (44, 424.3, 25), (44, 424.5, 25), (8, 422, 25)]; near_ = [(k, 408 + d / 50, 4.5) for k in (34, 35, 36, 37) for d in range(10, 130)]; P += near_; saved = {}
class c: tiles = [(0, 0)]; out = pathlib.Path("."); T = 400
d = dict(oxy=np.array([[round((x - 400) * 50), round(y * 50)] for _, x, y in P]).ravel(), ok=np.array([k for k, *_ in P], np.uint8), oa=np.array([round(9000 * (i % 7)) for i in range(len(P))], np.uint16)); assert seams.off_ways(c, lambda p: (dict(x=400, y=0), d), lambda p, m, new: saved.update(new), [tile]) > 3
left = {(int(k), *q) for k, q in zip(saved["ok"], saved["oxy"].reshape(-1, 2).tolist())}; has = lambda i: (P[i][0], round((P[i][1] - 400) * 50), round(P[i][2] * 50)) in left
assert [has(i) for i in range(6)] == [False, False, True, False, True, True], "a stone lies on a way, or one beside it is gone"
for i in range(6, len(P)):
    k, x, y = P[i]; reach = float(seams.seen(k, x, y, 9000 * (i % 7) / 65535 * 2 * np.pi).bounds[0]) - 408; assert has(i) == (reach > 0) or abs(reach) < .01, f"kind {k} at {x}: {reach:.2f} m from the path, {'there' if has(i) else 'gone'}"
assert shore.trodden([Point(422, 25), Point(425.4, 25), Point(404, 4)], [tile]) == {0, 2}, "a plant on a path stays"
assert shore.trodden([Point(400, 4), Point(404, 0), Point(399.9, 4)], [tile]) == {0, 1}, "a plant on the border of two tiles"
print("no boulder and no plant on a way")

# The path turns square at a planting bed. The fitted granite must follow
# that return without moving its end or tracing kinks on dry ground.
corner = LineString([(-201.8, 1462.88), (-199.01, 1462.23), (-199.5, 1460.1)])
course = np.array([[-204.14, 1463.42], [-201.72, 1462.83], [-200.02, 1462.01], [-199.53, 1460.83], [-199.57, 1460.09]])
original = course.copy()
promenade.returns(course, corner, Polygon())
assert np.array_equal(course, original)
promenade.returns(course, corner, Polygon(corner.coords))
original[2] = corner.coords[1]
assert np.array_equal(course, original), "a pocket of water remains behind a rounded return"

# A short segment before a long one still leaves the latter on the steep
# bank by the end slab. Both need intermediate heights in the game.
rest, fitted = promenade.behind([LineString([(-5, 0), (-2.9, 0), (-.3, 0), (3, 0)])], [(np.array([[0., 0.], [3., 0.]]),)], 0)
assert np.allclose([rest.length, fitted.length], [5, 3])
assert np.diff(np.asarray(rest.coords)[:, 0]).max() <= .251, "wall spans a sharp rise in the bank"
