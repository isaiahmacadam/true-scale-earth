# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Two bridges side by side at different heights are two floors: the slit between them, and what it must leave alone. Run: python tests/two_floors_test.py"""
import os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
import spans
from common import H, OX, OY, W, X0, Y0

x0, y0 = X0 - OX, Y0 - OY; at = lambda deck, x, y: deck[int(y - y0), int(x - x0)]
road = shapely.box(100, 100, 200, 120); lines = [shapely.LineString([(100, 105), (200, 105)]), shapely.LineString([(100, 115), (200, 115)])]
deck = np.full((H // 2, W // 2), np.nan, np.float32); Y, X = np.mgrid[:H // 2, :W // 2]; X = X + x0 + .5; Y = Y + y0 + .5; near = (abs(X - 150) < 60) & (abs(Y - 110) < 20)

# one bridge 2 m above the other, and a border that runs askew across the grid
side = Y > 110 + (X - 150) * .04; z = np.where(near, np.where(side, 12, 10), deck).astype(np.float32); out, new, rifts, _ = spans.apart(road, lines, z)
parts = shapely.get_parts(out); assert len(parts) == 2, "each bridge gets its own floor"
assert 90 < road.area - out.area < 130, "the slit is narrow"
for p in parts:
    c = shapely.get_coordinates(p.segmentize(1)); c = c[(c[:, 0] > 102) & (c[:, 0] < 198) & (c[:, 1] > 101) & (c[:, 1] < 119)]; assert np.ptp([at(new, *q) for q in c]) < .1, "every edge along the slit has the height of its own bridge"

# between two straight bridges the slit is straight too, whatever way they lie on the grid
for slope in (.12, .37, .8):
    askew = shapely.Polygon([(100, 110 - 50 * slope - 12), (200, 110 + 50 * slope - 12), (200, 110 + 50 * slope + 12), (100, 110 - 50 * slope + 12)]); z = np.where((abs(X - 150) < 60) & (abs(Y - 110) < 70), np.where(Y > 110 + (X - 150) * slope, 12, 10), deck).astype(np.float32)
    cuts = spans.apart(askew, [], z)[2]; c = np.vstack([shapely.get_coordinates(q.segmentize(1)) for q in cuts]); c = c[abs(c[:, 0] - 150) < 48]
    assert np.abs((c[:, 1] - 110 - (c[:, 0] - 150) * slope) / np.hypot(1, slope)).max() < .35, "a straight slit"

# a ramp that leaves at the same height is one floor until the heights part
fall = np.where(near, np.where(Y > 110, 12, 12 - np.clip((X - 150) / 10, 0, 3)), deck).astype(np.float32); out, _, rifts, _ = spans.apart(road, lines, fall)
assert len(shapely.get_parts(out)) == 1 and len(rifts) == 1 and 150 < rifts[0].bounds[0] < 160, "the slit begins where the heights part"

# a way whose line was drawn a little askew grazes the jump: still two floors without a gap
out, _, rifts, _ = spans.apart(road, [*lines, shapely.LineString([(100, 107), (200, 113)])], np.where(near, np.where(Y > 110, 12, 10), deck).astype(np.float32)); assert len(shapely.get_parts(out)) == 2

# a jump across the way is a fault that has to stay visible, and an even deck stays whole
out, _, rifts, _ = spans.apart(road, lines, np.where(near, np.where(X > 150, 12, 10), deck).astype(np.float32)); assert not rifts, "no slit across a road"
out, _, rifts, _ = spans.apart(road, lines, np.where(near, 10, deck).astype(np.float32)); assert out.equals(road) and not rifts

# where the scan sees no gap the two share one wall, where it does the gap is as wide as it really is
two = np.where(near, np.where(Y > 110, 12, 10), deck).astype(np.float32); land = np.zeros_like(deck); raw = np.repeat(np.repeat(np.nan_to_num(two, nan=0), 2, 0), 2, 1)
out, _, rifts, shared = spans.apart(road, lines, two, wide=lambda l: spans.gap(l, two, land, raw)); assert len(shared) == 1 and road.area - out.area < 40, "one wall for both"
hole = raw.copy(); hole[np.repeat(np.repeat(abs(Y - 110) < 1, 2, 0), 2, 1)] = 0
out, _, rifts, shared = spans.apart(road, lines, two, wide=lambda l: spans.gap(l, two, land, hole)); assert rifts and not shared and 150 < road.area - out.area < 260, "a gap of two metres stays one"

# ways that come down side by side end on one straight cut, and meet the ground there without a lip
pair = [(shapely.LineString([(110, 105), (190, 105)]), 4., 4.), (shapely.LineString([(112, 111.5), (188, 111.5)]), 1.2, 1.2)]; low = np.where(X > 194, 10., np.where(X > 184, 9.6, 8.)).astype(np.float32)
past = spans.reaches(pair, lambda p: p[:, 0] < 194); assert abs(190 + past[0][1] - 188 - past[1][1]) < .02 and 193 < 190 + past[0][1] < 196, "one cut"
z = np.where(near, 10.3, deck).astype(np.float32); spans.land(pair, past, z, low, [(10.3, 10.3)] * 2); cut = 190 + past[0][1]; edge = [at(z, cut - .4, y) - 10 for y in np.arange(101.5, 109)]; assert max(map(abs, edge)) < .06, "no lip"
assert abs(at(z, 150, 105) - 10.3) < .01 and max(abs(np.diff([at(z, x, 105) for x in np.arange(180, cut)]))) < .08, "it comes down gently"
# metres past the end that lie on the ground already stay there, though the way itself ends higher
flat = np.where(near, np.where(X > 190, 10., 11.1), deck).astype(np.float32); spans.land(pair[:1], [[0, 4]], flat, np.full_like(flat, 10.), [(11.1, 11.1)]); assert abs(at(flat, 193, 105) - 10) < .05, "not lifted off the ground"
# a neighbour's height in the metres past the end leaves no sill across the lanes
sill = np.where(near, np.where(X > 190, 10.7, 10.1), deck).astype(np.float32); spans.land(pair[:1], [[0, 4]], sill, np.full_like(sill, 10.), [(10.1, 10.1)]); assert max(abs(np.diff([at(sill, x, 105) for x in np.arange(180, 194)]))) < .08, "no sill"
# beside the end of one street the next one goes on, high above the ground: no dent in it
on_ = np.where(near, 10.1, deck).astype(np.float32); kept = on_.copy(); spans.land(pair[:1], [[0, 4]], on_, np.where(Y > 105, 9.2, 10.).astype(np.float32), [(10.1, 10.1)], floor=shapely.box(100, 105, 230, 110)); assert abs(at(on_, 193, 107) - 10.1) < .01 and abs(at(on_, 193, 103) - 10) < .06, "only what ends comes down"
# where one of the two bridges has ended, the slit ends too: further on it would notch the wall of the other
half = shapely.union_all([shapely.box(100, 100, 150, 110), shapely.box(100, 110, 200, 120)]); assert spans.between(shapely.LineString([(100, 110), (156, 110)]), half).bounds[2] < 151
# wherever a street drives on to a deck, the last metres even out what is left of a sill, and a street far below changes nothing
bent = np.where(near, 10.3, deck).astype(np.float32); street = shapely.box(195, 103, 230, 107); even = spans.sills(road, [street], bent, np.full_like(bent, 10.)); assert abs(at(even, 199, 105) - 10) < .05 and abs(at(even, 180, 105) - 10.3) < .01
assert max(abs(np.diff([at(even, x, 105) for x in np.arange(180, 200)]))) < .06 and np.array_equal(spans.sills(road, [street], bent, np.full_like(bent, 8.)), bent, equal_nan=True)
# the ground as it is drawn bends down before the wall below a bridge: a street's line that runs on over the deck must not pull the deck into that dip
dip = np.where(X > 192, 10., np.where(X > 186, 9.5, 8.)).astype(np.float32); flat = np.where(near, 10., deck).astype(np.float32); even = spans.sills(road, [street], flat, dip, np.full_like(dip, 10.), [shapely.LineString([(170, 105), (230, 105)])]); assert min(at(even, x, 105) for x in range(150, 200)) > 9.95
# a street that runs along a bridge keeps its lane at the end of the bridge too, the one that goes on from it is not cut away
T, F = True, False; assert spans.alongside(np.array([T, T, T, F]), np.array([F, F, T, T])).tolist() == [T, T, T, F] and not spans.alongside(np.array([F, F, T, T]), np.array([F, F, T, T])).any()
# the end of a sidewalk below a tree, beside a raised street: its height is unknown. In the open, or with no such street, the ground is known
assert spans.hidden(np.full(9, 81.), 59.4, [62.2, 55.]) and not spans.hidden(np.full(9, 59.5), 59.4, [62.2]) and not spans.hidden(np.full(9, 81.), 59.4, [59.6]) and not spans.hidden(np.full(9, 81.), 59.4, [])
# between the branches the scan sees the street, a railing or a lamp as well, but hardly ever the foot of the wall: still hidden. Beside an open bank it sees that ground
assert spans.hidden(np.array([24.] * 5 + [17.6] * 4), 15.3, [17.6]) and not spans.hidden(np.array([24.] * 5 + [15.4] * 4), 15.3, [17.6]) and not spans.hidden(np.full(9, 17.6), 15.3, [17.6]), "a sidewalk whose end lies below the edge of a tree"
print("two floors ok")
