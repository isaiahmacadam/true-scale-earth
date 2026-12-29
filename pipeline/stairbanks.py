# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where flights join two parallel paths, the paving between them need not be level.
05 keeps the stairs outside the mapped bike lane. 18 keeps both landings at their scanned heights."""
import numpy as np
import shapely as sh
from common import CACHE, split


def find(seg, read=None):
    """Groups of at least three nearby flights with a consistent rise, from the walk to the ride."""
    if read is None:
        from shore import node
        dtm = np.load(CACHE / "dtm.npy", mmap_mode="r")
        read = lambda x, y: node(dtm, x, y)
    walks, rides, steps, rules = [], [], [], []
    for r in seg:
        kind = r["class"]
        if r["subtype"] != "road" or r["subclass"] in ("sidewalk", "crosswalk") or kind not in ("steps", "footway", "path", "cycleway"): continue
        for level, g in split(r):
            if level != "ground" or g.geom_type != "LineString": continue
            if kind == "steps":
                if 4 < g.length < 10: steps.append(g)
            elif kind == "cycleway":
                if r.get("width_rules"): rides.append(g); rules.append(r)
            else: walks.append(g)
    a, b = sh.STRtree(walks), sh.STRtree(rides); pairs = {}
    for g in steps:
        for p, q in ((g.coords[0], g.coords[-1]), (g.coords[-1], g.coords[0])):
            u, v = a.query(sh.Point(p), "dwithin", .25), b.query(sh.Point(q), "dwithin", .25)
            if len(u) != 1 or len(v) != 1: continue
            i, j = u[0], v[0]; r = rules[j]; t = r["geometry"].project(sh.Point(q), normalized=True)
            widths = [w["value"] for w in r["width_rules"] if (w["between"] or [0, 1])[0] <= t <= (w["between"] or [0, 1])[1]]
            if len(widths) != 1 or not 1.5 <= widths[0] <= 4: continue
            pairs.setdefault((i, j), []).append((rides[j].project(sh.Point(q)), p, q, widths[0] / 2))
    out = []
    for rows in pairs.values():
        if len(rows) < 3: continue
        run = []
        for t, p, q, half in sorted(rows):
            d = np.subtract(q, p)
            if np.linalg.norm(d) < 4: continue
            normal = np.array([-d[1], d[0]]) / np.linalg.norm(d)
            samples = np.array([p, q])[:, None] + np.arange(-1.5, 1.51, .5)[:, None] * normal
            z = read(samples[..., 0], samples[..., 1])
            low, high = np.median(z, axis=1)
            if not .35 < high - low < 1.2 or np.ptp(z, axis=1).max() > .35: continue
            if run and (not 2 < t - last < 16 or np.dot(normal, previous) < .9 or max(abs(low - run[-1][2]), abs(high - run[-1][3])) > .25):
                if len(run) >= 3: out.append(run)
                run = []
            run.append((np.array(p), np.array(q), low, high, half)); last, previous = t, normal
        if len(run) >= 3: out.append(run)
    return out


def divide(bike, path, banks):
    """Only transfer existing bike paving on the stair side. Taper back into the old edge at both ends."""
    for run in banks:
        walk, edge = [], []
        for p, q, _, _, half in run:
            walk.append(p); edge.append(q + (p - q) * half / np.linalg.norm(p - q))
        for i, j in ((0, 1), (-1, -2)):
            d = edge[i] - edge[j]; d /= np.linalg.norm(d)
            edge[i] += d * 1.5
            walk[i] += d * 5
        strip = sh.Polygon(walk + edge[::-1])
        if strip.is_valid:
            path = path.union(bike.intersection(strip)); bike = bike.difference(strip)
    return bike, path


def anchor(c, z, lean, free, banks):
    """Keep the height on each landing, easing back into the grid over 12 m either end."""
    for run in banks:
        for side in (0, 1):
            points = np.array([row[side] for row in run])
            if np.any(c.max(0) < points.min(0) - 1) or np.any(c.min(0) > points.max(0) + 1): continue
            distance = np.linalg.norm(c[:, None] - points, axis=2); at = distance.argmin(0)
            if distance.min(0).max() > 1 or not free[at].all(): continue
            order = np.argsort(at); a, b = at.min(), at.max(); x = np.arange(len(c))
            target = np.interp(x, at[order], np.array([row[side + 2] for row in run])[order])
            fade = np.clip(1 - np.maximum(a - x, x - b) / 12, 0, 1)
            z += (target - z) * fade
            lean[a:b + 1] = np.maximum(lean[a:b + 1], .05)  # keep a profile even if the coarse grid is flat
