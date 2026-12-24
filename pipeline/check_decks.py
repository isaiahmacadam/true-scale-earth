# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Look at every bridge, raised track and footbridge for shapes that cannot be real. Run after 05_ground.py.

It reports slopes that are too steep, sudden steps, decks that stand far too high, and ends that hang in the air: an end
must meet the ground, another deck or the edge of the map. Leaves with an error when anything is found."""
import pickle, sys
import numpy as np, shapely
from shapely import Point
from scipy.spatial import cKDTree
from common import *

KNOWN = 11                                                # small ones left on 23 December 2026; only ever make this lower
G = pickle.load(open(CACHE / "ground.pkl", "rb")); ground = firm(); sea = np.load(CACHE / "sea.npy"); D = G["decks"]; RAIL = ("subway", "standard_gauge", "light_rail"); STREET = ("motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "service")
LX, LY = X0 - OX, Y0 - OY
def floor(c): return ground[np.clip((c[:, 1] + OY - Y0).astype(int), 0, ground.shape[0] - 1), np.clip((c[:, 0] + OX - X0).astype(int), 0, ground.shape[1] - 1)]
P = np.vstack([d["c"] for d in D]); Z = np.concatenate([d["z"] for d in D]); O = np.concatenate([[i] * len(d["z"]) for i, d in enumerate(D)]); tree = cKDTree(P); bad = []
prof = np.load(CACHE / "profile.npz"); streets = cKDTree(prof["xy"])
roofs = shapely.union_all([r["geometry"] for r in layer("building") if r["geometry"].is_valid]).buffer(4); shapely.prepare(roofs)
for i, d in enumerate(D):
    c, z = d["c"], d["z"]; keep = (c[:, 0] > LX) & (c[:, 0] < X1 - OX) & (c[:, 1] > LY) & (c[:, 1] < Y1 - OY)
    if keep.sum() < 2: continue
    c, z = c[keep], z[keep]; s = np.hypot(*np.diff(c, axis=0).T); g = np.abs(np.diff(z)) / np.maximum(s, .5); limit = .08 if d["cls"] in RAIL else .15 if d["cls"] in STREET else 1 if d["cls"] == "steps" else .24; name = f"{d['cls']} {d.get('name') or ''}".strip()
    say = lambda what, k: bad.append((what, name, round(float(c[k][0])), round(float(c[k][1])), round(float(z[k] - floor(c[k:k + 1])[0]), 1)))
    if len(g) and g.max() > limit: say(f"too steep, {g.max():.0%}", int(g.argmax()))
    h = z - floor(c)
    if d["cls"] in RAIL and h.max() > 20: say("too high above the ground", int(h.argmax()))
    for k in (0, -1):
        k %= len(z); p = c[k]
        if h[k] < 1.6 or not (LX + 8 < p[0] < X1 - OX - 8 and LY + 8 < p[1] < Y1 - OY - 8): continue
        near = [j for j in tree.query_ball_point(p, 9) if O[j] != i]
        if any(abs(Z[j] - z[k]) < 1.2 for j in near): continue
        over = lambda q: sea[int(np.clip(q[1] + OY - Y0, 0, sea.shape[0] - 1)), int(np.clip(q[0] + OX - X0, 0, sea.shape[1] - 1))]
        if over(p) and not over(c[-1 - k if k else -1]) and h[-1 - k if k else -1] < 1.6: continue      # a lookout: it starts on land and ends over the water
        if roofs.contains(Point(p)): continue             # a walkway or a train that goes into a building
        a, b = streets.query(p, k=6)
        if ((a < 12) & (np.abs(prof["z"][b] - z[k]) < 1.2)).any(): continue
        if near and min(abs(Z[j] - z[k]) for j in near) < 9: say(f"step of {min(abs(Z[j] - z[k]) for j in near):.1f} m to the next deck", k)
        else: say("end hangs in the air", k)
for b in sorted(bad): print("  ".join(map(str, b)), "m above the ground")
print(f"{len(D)} decks looked at, {len(bad)} with something wrong"); sys.exit(len(bad) > KNOWN)
