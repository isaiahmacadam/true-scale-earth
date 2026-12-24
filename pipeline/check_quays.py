# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Compare the seawall sections of paving.json with the laser scan: where the edge is, and how high the walk lies.

Run after 05_ground.py. The scan shows the ground dropping to the water; its distance from the mapped shoreline is the
position error. Floating docks and moored boats hide the edge in places, so only samples with a clear drop count."""
import pickle, json
import numpy as np, shapely
from common import *

G = pickle.load(open(CACHE / "ground.pkl", "rb")); dsm = np.load(CACHE / "dsm.npy"); ground = np.load(CACHE / "ground.npy"); wet = np.load(CACHE / "sea.npy")
def at(a, x, y): k = W / a.shape[1] * RES; return a[np.clip(((np.asarray(y) + OY - Y0) / k).astype(int), 0, a.shape[0] - 1), np.clip(((np.asarray(x) + OX - X0) / k).astype(int), 0, a.shape[1] - 1)]
rows = []
for shore, w, land, bike, name in G["paving"].quays:
    off, high, n = [], [], 0; line = shore.simplify(1.2)
    for d in np.arange(4, line.length - 4, 5.):
        a, b, p = line.interpolate(d - 2), line.interpolate(d + 2), line.interpolate(d); L = np.hypot(b.x - a.x, b.y - a.y) or 1; u, v = -(b.y - a.y) / L * land, (b.x - a.x) / L * land; n += 1
        t = np.arange(-7, 7.01, .5); z = at(dsm, p.x + u * t, p.y + v * t); walk = np.median(z[(t >= 1.5) & (t <= 4)]); high.append(walk)
        low = z < walk - 1.2                              # from the land outwards, the first place that lies clearly lower
        k = [i for i in range(len(t) - 1, -1, -1) if t[i] <= 4 and low[i] and low[max(0, i - 1)]]
        if k and k[0] < len(t) - 7: off.append(t[k[0]] + .5)
    o = np.array(off); r = dict(name=name, metres=round(shore.length), samples=n, clear=len(o), offset=round(float(np.median(o)), 1) if len(o) else None, within_1m=round(float((np.abs(o) <= 1.01).mean()), 2) if len(o) else None, height=round(float(np.median(high)), 1)); rows.append(r)
    print(f"{name:34} {r['metres']:4} m  clear edge at {len(o)} of {n}  usual offset {r['offset']} m  within 1 m {r['within_1m']}  walk {r['height']} m above the datum")
