# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python3 tests/parapets_test.py. A raised edge needs returns around most of a flat roof."""
import sys, pathlib; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parents[1] / "pipeline")]
import numpy as np, shapely
from shapely.geometry import box
from parapets import UNKNOWN, measure, packed, rise

origin, cell = (-6, -4), .5
x, y = np.meshgrid(np.arange(48) / 2 - 5.75, np.arange(48) / 2 - 3.75)
g = box(-5, -3, 15, 17)
edge = shapely.contains_xy(g, x, y) & ~shapely.contains_xy(g.buffer(-.75), x, y)
scan = np.where(edge, 12.55, 12.)
height = lambda z, seen=g: rise(g, seen, 12., z, origin, cell)
assert height(scan) == 11 and height(np.where(edge, 12.81, 12.)) == 16
assert height(np.where(x + y < 12, scan, 12.)) == 0, "exactly half the stretches had a rim"
assert height(np.where(x + y < 12, scan, np.nan)) == UNKNOWN, "missing returns made a majority"
assert height(scan, g.intersection(box(7, -3, 15, 17))) == UNKNOWN, "a tower hid most of this rim"
assert height(np.where(edge, 14., 12.)) == UNKNOWN and height(np.where(edge, 12.1, 12.)) == 0
assert height(np.full_like(scan, np.nan)) == UNKNOWN
with_hole = g.difference(box(-2, 0, 12, 14))
assert rise(with_hole, with_hole, 12, scan, origin, cell) == 11, "the outer edge of a court was lost"
assert rise(with_hole, with_hole, 12, np.where(x < 11, scan, 12.), origin, cell) == 0
def building(poly=g, src="lidar", gable=None, top=12.):
    return dict(src=src, front=1., gable=gable, prisms=[dict(o=list(poly.exterior.coords), i=[], z=[0., top])])
out = [building(), building(src="map"), building(gable=[0, 3]), building(top=7.)]
assert measure(out, scan, origin, cell) == 1 and out[0]["prisms"][0]["edge"] == 11
assert measure([building(), building(top=25.)], scan, origin, cell) == 0, "a covered roof got an edge"
assert all(b["prisms"][0]["edge"] == UNKNOWN for b in out[1:])
assert height(np.full_like(scan, 13.05)) == 0 and height(scan + 1.05) == 11
assert height(scan + 4) == UNKNOWN and height(np.where(edge, scan, np.nan)) == UNKNOWN
assert height(np.where(edge, 12.15, 12.)) == 0 and height(np.where(edge, 12.35, 12.)) == 7
assert height(np.where(edge, 13.75, 12.)) == UNKNOWN
for h in (10.4, 13.6, 13.7, 14.4):
    assert height(np.where(edge, h, 12.).astype(np.float32)) == UNKNOWN
assert height(np.where(edge, 13.59, 12.)) == 32
assert height(np.where(edge & (x < 0), 0., scan)) == 11, "a short stretch of street hid a real rim"
# Move the surveyed roof 1 m inside the mapped outline. The street is outside a real 90 cm rim.
actual = g.buffer(-1)
street = np.where(shapely.contains_xy(actual, x, y), np.where(shapely.contains_xy(actual.buffer(-.75), x, y), 12., 12.9), 0.)
assert rise(actual, actual, 12., street, origin, cell) == 18 and height(street) == UNKNOWN
assert height(np.where(shapely.contains_xy(g.buffer(-.75), x, y), 12., np.nan)) == UNKNOWN
# One cell per stretch cannot establish a rim. A band more than 75 cm inside is not at the edge.
few = np.where(edge, np.nan, 12.)
few[edge & (((abs(x - 5) > 9.5) & (y % 4 == 3.25)) | ((abs(y - 7) > 9.5) & (x % 4 == 1.25)))] = 12.6
assert height(few) == UNKNOWN
inset = shapely.contains_xy(g.buffer(-.75), x, y) & ~shapely.contains_xy(g.buffer(-1.5), x, y)
assert height(np.where(inset, 12.8, 12.)) == 0
offset = box(-4.75, -2.75, 15.25, 17.25)
band = shapely.contains_xy(offset, x, y) & ~shapely.contains_xy(offset.buffer(-.75), x, y)
assert rise(offset, offset, 12, np.where(band, 12.8, 12.), origin, cell) == 16
# A court counts in the denominator. Just the outer half of this roof does not establish a rim.
court = g.difference(box(-4, -2, 14, 16))
assert rise(court, court, 12, scan, origin, cell) == UNKNOWN
low = building(top=7.); assert measure([low], scan - 5, origin, cell) == 0
def record(tops, gable=None, hall=None, wings=()):
    return dict(gable=gable, hall=hall, wings=wings, prisms=[([], [], 0, h) for h in tops], edges=[(12, 11)] * len(tops))
bs = [record([12, 12, 9]), record([12], gable=[0, 2]), record([12, 12], hall=[1]), record([12, 12], wings=[(0, [1])])]
pb = [0, 0, 0, 1, 2, 2, 3, 3]; pe = packed(bs, pb)
assert len(pe) == len(pb) and pe.dtype == np.uint8 and pe.tolist() == [11, 11, 255, 0, 11, 0, 0, 11]
assert packed([], []).size == 0
print("parapets ok")
