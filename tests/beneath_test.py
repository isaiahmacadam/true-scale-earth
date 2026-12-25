# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Run: python tests/beneath_test.py. A sidewalk beside a house stays level, however deep the lane behind the house lies. It does not slope away in front of
a bridge that the scan leaves out of the ground, and a low street beside the wall of a high one is not filled with earth."""
import os, sys
from pathlib import Path
os.environ.setdefault("CITY", "vancouver"); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "pipeline"))
import numpy as np, shapely
from scipy.ndimage import gaussian_filter
import beneath, check_sunk, edges
from edges import push_pull

N = 128; y, x = np.mgrid[:N, :N] + .5

# a street at 16 m, a house 50 m deep, and a lane at 4 m behind it
high, house = x < 40, (x >= 40) & (x < 90); g = np.where(high, 16, 4).astype(np.float32); known = ~house
fill = push_pull(np.where(known, g, 0).astype(np.float32), known.astype(np.float32)); old = gaussian_filter(fill, 1.6); new = gaussian_filter(beneath.land(fill, house, known), 1.6)
assert 16 - old[64, 39] > .1, "without it the slope under the house pulls the sidewalk down, or this test shows nothing"
assert np.abs(new[64, :40] - 16).max() < .02 and np.abs(new[64, 90:] - 4).max() < .02, "the sidewalk and the lane both stay level up to the wall"
assert np.abs(new[64, 40:46] - 16).max() < .05 and np.abs(new[64, 84:90] - 4).max() < .05, "and so does the land for some metres behind it"
assert (np.diff(new[64]) < .01).all() and np.abs(np.diff(new[64])).max() < 1.5, "in between it is one slope, without a cliff"
assert beneath.land(fill, np.zeros_like(house), known) is fill and (beneath.land(fill, house, known)[known] == fill[known]).all(), "ground that was seen keeps its height"

through = np.abs(y - 64) < 3; kept = beneath.land(fill, house, known, through); assert np.abs(kept[64] - fill[64]).max() < .01 and np.abs(kept[100] - beneath.land(fill, house, known)[100]).max() < .01, "tracks through a station keep their slope, and the rest of the house does not follow them"

# a level street that goes over into a bridge: the scan sees its surface, the bare ground slopes away
bare = np.where(x < 60, 10, np.maximum(10 - (x - 60) * .5, 3)).astype(np.float32); seen = np.full((N, N), 10, np.float32); two = lambda a: np.repeat(np.repeat(a, 2, 0), 2, 1)
free = np.abs(y - 64) < 20; out = beneath.rim(bare, two(seen), free)
assert out[64, 61] == 10 and out[64, 65] == 10, "the street goes on level where the bridge begins"; assert out[64, 80] == bare[64, 80], "but only for some metres"
assert (out[~free] == bare[~free]).all(), "and only along streets"; rough = seen + np.random.default_rng(1).uniform(0, 3, seen.shape).astype(np.float32) * (x > 60)
assert np.abs(beneath.rim(bare, two(rough), free) - bare)[64, 62:].max() < .01, "shrubs and cars are no pavement"
step = np.where(x < 60, 10, 11.5).astype(np.float32); assert (beneath.rim(bare, two(step), free) == bare).all(), "what lies on a step is something else"

# a street 12 m below its surroundings that goes on to plenty of ordinary ground, and a hole that goes nowhere
g = np.full((N, N), 16., np.float32); g[60:70, 20:] = 4; g[20:30, 20:30] = 4; plain = (g == 16) | (x > 60) & (g == 4); real = beneath.reached(g, plain, np.ones((N, N), bool))
assert real[65, 25], "the low street is ground up to its end"; assert not real[25, 25], "and a hole stays a hole"

# the same low street, between the wall of a high street and a house, is no trench; the ramp of a parkade is one
lane = (y > 60) & (y < 72); v = np.where(lane | (x > 100), 4, 16).astype(np.float32); up = np.where(lane & (x <= 100), 12, 0).astype(np.float32); trench = up > 1; no = np.zeros((N, N), bool)
assert edges.open_ended(trench, up, v, no)[66, 50], "a street that goes on at the bottom of its wall was filled with earth"; assert not edges.open_ended(trench, up, v, no, lane).any(), "but not when a plaza on pillars lies over it"
v = np.where(lane, 16 - np.clip(100 - x, 0, 40) * .1, 16).astype(np.float32); up = 16 - v; assert not edges.open_ended(up > 1, up, v, no).any(), "a ramp that comes out at the top goes nowhere at the bottom"

# only a floor counts as one, not the rim of a bridge deck that the scan caught
over = np.zeros((N, N), bool); over[10:20, 10:20] = True; over[40, 40:60] = True; wide = edges.broad(over); assert wide[10:20, 10:20].all() and wide.sum() == 100

# back yards that lie low, 100 m wide, are a low quarter of the town and no hole, also where the level land under a row of houses divides them into two small ones. A light well is a hole
M = 256; Y, X = np.mgrid[:M, :M]; street = [dict(subtype="road", id="a", road_flags=None, rail_flags=None, level_rules=None, geometry=shapely.LineString([(-900, -900), (-800, -900)]))]; street[0]["class"] = "residential"; dry = np.zeros((M, M), bool)
edges.burn = lambda shapes, res: dry
low = (X > 80) & (X < 180) & (Y > 80) & (Y < 180); row = low & (Y > 124) & (Y < 136); quarter = np.where(low & ~row, 12, 15).astype(np.float32); after, _ = edges.hollows(quarter, ~dry, street, dry, house=row); assert after[100, 130] < 12.1, "a low quarter was filled with earth"
after, _ = edges.hollows(np.where(low & (Y < 124), 12, 15).astype(np.float32), ~dry, street, dry, house=dry); assert after[100, 130] > 14.9, "a hole was left open"

# the check finds a sidewalk that sinks, and nothing where it is level
scan = np.where(high, 16, 4).astype(np.float32) + 0; scan[house] = 40; no = np.zeros((N, N), bool)
bad = np.where(high, 16 - np.clip(x - 34, 0, 6) * .2, scan).astype(np.float32); miss = check_sunk.sunk(bad, scan, scan, house, no)
assert miss[64, 36:39].min() > .4 and (miss[:, :34] == 0).all(), "a sidewalk that sinks towards the wall is found"; assert not check_sunk.sunk(np.where(house, 0, scan), scan, scan, house, no).any()
assert len(check_sunk.places(miss, 0, 0)) == 1
print("land beside and beneath houses ok")
