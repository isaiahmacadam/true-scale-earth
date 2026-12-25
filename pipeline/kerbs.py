# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Curbs that agree with what the city has measured: a street tree, a lamp or a parking meter stands behind the curb, never in a lane.

The map gives a street as a line in about its middle, and its width is worked out from the sidewalks and the lanes. That puts the curb up to 4 m too
far out on streets that are not even on both sides. The city's lists of trees, lamps and parking meters come from different people, and along
a street they agree with each other to about half a metre. So where a row of them stands inside the drawn roadway, the curb moves in front of the row,
and the curb across the street moves out by as much, up to its own row and its sidewalk: the width was measured between the sidewalks, only the
mapped line is not the middle. What is still missing the lanes give first and the parked cars last, see lanes.layout.

Measured: where the row stands. A rule: that the curb runs GAP in front of it."""
import math
import numpy as np, shapely
from scipy import ndimage as ndi
from shapely import STRtree

GAP = .7                 # metres from the curb to the middle of a trunk or a post
ENDS = 6                 # so close to a corner things stand at the curb of the other street, or on a bulge
FEW, SHARE = 3, .3       # a row has at least so many things, spread over this part of the street
WALK = 1.2                # metres from the curb to the middle of a sidewalk, at least
LANE = 2.8               # the narrowest lane, as in lanes.sides
FREE, SHIFT = .3, 1.8    # metres from the edge of a track for bikes to a trunk or a post, and how far the track moves at most
NEXT = 45                # a piece without a row of its own follows the next pieces of the same street within this distance


def beside(lines, points, reach=14):
    """For things near a street: which thing, which line, how far along it, and how many metres to its right (negative: to its left)."""
    g = np.array(lines, object); q = shapely.points(points); k, j = STRtree(g).query_nearest(q, max_distance=reach, all_matches=False); d, L = shapely.line_locate_point(g[j], q[k]), shapely.length(g[j])
    at = lambda s: shapely.get_coordinates(shapely.line_interpolate_point(g[j], s)); a, b, c = at(np.maximum(d - 1, 0)), at(np.minimum(d + 1, L)), at(d); h = np.arctan2(*(b - a).T[::-1]); off = np.asarray(points)[k] - c
    return k, j, d, off[:, 0] * np.sin(h) - off[:, 1] * np.cos(h)


def things():
    """Where the city's own lists have a tree, a lamp or a parking meter."""
    from open_data import city_layer
    trees = [r["g"] for r in city_layer("trees") if r["genus_name"] not in ("STUMP", "PLANTING", None)]; return shapely.get_coordinates(shapely.centroid(np.array(trees + [r["g"] for n in ("lamps", "parking_meters") for r in city_layer(n)], object))) if trees else np.zeros((0, 2))


def steps(lines, every=4):
    """Points along lines."""
    return np.concatenate([shapely.get_coordinates(shapely.line_interpolate_point(l, np.arange(every / 2, l.length, every))) for l in lines]) if len(lines) else np.zeros((0, 2))


def rows(streets, points, gap=GAP, reach=1.5):
    """For each street the curb that a row of things shows, on the left and on the right, None where there is no row. The curb runs `gap` in front of it; what stands further than `reach` behind the drawn one is no street tree."""
    out = [[None, None] for _ in streets]
    if not len(points): return out
    _, j, d, x = beside([r["g"] for r in streets], points); L = np.array([r["g"].length for r in streets])[j]; ends = np.minimum(ENDS, L / 6); ok = (d > ends) & (d < L - ends) & (np.abs(x) > 1.5); found = {}
    for i, at, off in zip(j[ok], d[ok], x[ok]): found.setdefault((int(i), int(off > 0)), []).append((abs(off), at))
    for (i, side), v in found.items():
        v = np.array(v); own = streets[i]["w" if side else "wl"]; v = v[v[:, 0] < own + gap + reach]      # what stands further back is behind the sidewalk
        if len(v) >= FEW and np.ptp(v[:, 1]) > SHARE * streets[i]["g"].length: out[i][side] = float(np.percentile(v[:, 0], 25)) - gap
    return out


def follow(streets, points, walk=()):
    """Moves the curbs of `streets` (after lanes.sides) in front of the rows of `points`, and the curb across the street as far out, up to its own row and the sidewalks `walk`.
    Changes w, wl and want, notes the width before in `was`, returns how many sides moved and by how much."""
    row = rows(streets, points); behind = rows(streets, steps(walk), WALK, 4); tree = STRtree([r["g"] for r in streets]); full = [list(q) for q in row]; gain = []
    way = lambda r: math.atan2(r["g"].coords[-1][1] - r["g"].coords[0][1], r["g"].coords[-1][0] - r["g"].coords[0][0])
    for i, r in enumerate(streets):                     # short pieces between two crosswalks have no row of their own
        if not r["name"]: continue
        for side in (0, 1):
            if row[i][side] is not None: continue
            near = []
            for j in tree.query(r["g"], "dwithin", NEXT):
                o = streets[j]; turn = math.cos(way(r) - way(o))
                if j == i or o["name"] != r["name"] or o["ow"] != r["ow"] or abs(turn) < .9 or r["ow"] and turn < 0: continue
                s = side if turn > 0 else 1 - side; q = row[j][s]
                if q is not None and q < o["w" if s else "wl"]: near.append((r["g"].distance(o["g"]), q))
            if near: full[i][side] = min(near)[1]
    for r, edge, back in zip(streets, full, behind):
        if r["link"]: continue
        own = [r["wl"], r["w"]]; n = r["nf"] + r["nb"] + r["nc"]; need = max(n * LANE, 3) + .4; room = [min(o, e) if e is not None else o for o, e in zip(own, edge)]
        if room == own: continue
        new = list(room)
        for s in (0, 1):                                  # the width was measured between the sidewalks, only its middle was not: the other curb moves out as far as this one moved in
            if new[s] < own[s] and new[1 - s] == own[1 - s] and not (r.get("track") or r.get("next", (None, None))[1 - s]): new[1 - s] = max(own[1 - s], min([own[1 - s] + own[s] - new[s]] + ([e[1 - s] for e in (edge, back) if e[1 - s] is not None] or [own[1 - s]])))
        lack = need - sum(new)
        if lack > 0:                                      # the mapped line is not the middle: the side with room gives it
            for s in (0, 1):
                give = max(0., min(lack, (edge[s] if edge[s] is not None else own[s] + 1) - new[s])); new[s] += give; lack -= give
            if lack > 0: new = [min(max(o, v), v + lack * max(o - v, 0) / max(sum(max(p - q, 0) for p, q in zip(own, new)), 1e-6)) for o, v in zip(own, new)]
        r["was"] = sum(own)
        for s in (0, 1): r["want"][s] = max(0., min(r["want"][s], new[s] - n * LANE / 2 - .2)) if new[s] < own[s] else r["want"][s]
        gain += [o - v for o, v in zip(own, new) if o - v > .1]; r["wl"], r["w"] = round(new[0], 2), round(new[1], 2)
    print("curbs moved in front of the city's trees, lamps and meters:", len(gain), "sides, by", np.percentile(gain, [50, 90, 100]).round(2).tolist() if gain else 0, "m"); return gain


def strips(gap, points, walk):
    """The pieces of `gap`, the narrow room between roadways that would be paved as one with them, that are no roadway: things of the city stand
    in them, or a sidewalk runs along them. Pacific Boulevard has two rows of trees and a walk between its halves."""
    bits = [p for p in shapely.get_parts(gap) if p.geom_type == "Polygon" and p.area > 20]
    if not bits: return shapely.Polygon()
    n = np.bincount(STRtree(bits).query(shapely.points(points), "within")[1], minlength=len(bits)) if len(points) else np.zeros(len(bits)); lines = STRtree(walk); keep = []
    for p, k in zip(bits, n):
        if k >= FEW or sum(p.intersection(walk[i]).length for i in lines.query(p, "intersects")) > 12: keep.append(p.buffer(-.4).buffer(.4))
    return shapely.union_all(keep)


def clear(tracks, points, streets=()):
    """Moves the lines of `tracks` for bikes (rows with g, the line, and w, half the width) sideways, away from the city's trees, lamps and meters that
    would stand in them. The place of the thing was measured, the line was drawn by eye. The ends stay, and a row on each side leaves the track in the middle.
    It moves towards one of the `streets` only as far as the lanes there leave room, or the road would cover it. Returns how many moved."""
    if not len(points) or not tracks: return 0
    import lanes
    near = STRtree([r["g"] for r in streets])
    k, j, d, x = beside([r["g"] for r in tracks], points, reach=4); moved = 0
    for i in np.unique(j):
        r = tracks[i]; g, need = r["g"], r["w"] + FREE; L = g.length; at, off = d[j == i], x[j == i]; ok = (at > 1) & (at < L - 1) & (np.abs(off) < need + SHIFT); at, off = at[ok], off[ok]
        if not len(at) or not (np.abs(off) < need).any(): continue
        s = np.arange(0, L + 1, 2.); s[-1] = min(s[-1], L); s = np.append(s, L) if s[-1] < L - .01 else s; low, high = np.full(len(s), -np.inf), np.full(len(s), np.inf)
        side = np.where(np.abs(off) < .4, np.sign(np.median(off)) or 1, np.sign(off))      # right in the middle: with the others of its row
        for a, o, q in zip(at, off, side):                # the thing keeps its side, 3 m before and behind it
            w = np.abs(s - a) <= 3
            if q > 0: high[w] = np.minimum(high[w], o - need)
            else: low[w] = np.maximum(low[w], o + need)
        both = low > high; go = np.where(both, (np.where(both, low, 0) + np.where(both, high, 0)) / 2, np.clip(0., low, np.maximum(high, low)))
        far = np.concatenate([[0.], s[go != 0], [L]]); go = np.interp(s, far, np.concatenate([[0.], go[go != 0], [0.]]))      # from one thing to the next without swinging back
        go = np.clip(np.convolve(np.pad(go, 2, mode="edge"), np.ones(5) / 5, "valid"), -SHIFT, SHIFT) * np.clip(np.minimum(s, L - s) / 6, 0, 1)
        p, q = (shapely.get_coordinates(shapely.line_interpolate_point(g, v)) for v in (np.maximum(s - .5, 0), np.minimum(s + .5, L))); h = np.arctan2(*(q - p).T[::-1]); c = shapely.get_coordinates(shapely.line_interpolate_point(g, s))
        part = np.ones(len(go))
        for m in np.flatnonzero(go) if len(streets) else ():
            here, there = shapely.Point(c[m]), shapely.Point(c[m, 0] + math.sin(h[m]) * go[m], c[m, 1] - math.cos(h[m]) * go[m]); o = streets[near.nearest(here)]; before, after = here.distance(o["g"]), there.distance(o["g"])
            if after < before < 13: lanes.count(o); least = max((o["nf"] + o["nb"] + o["nc"]) * LANE, 3) / 2 + .2 + lanes.TRACK; part[m] = np.clip((before - least) / (before - after), 0, 1)
        go = go * np.convolve(ndi.minimum_filter1d(np.pad(part, 2, mode="edge"), 7, mode="nearest"), np.ones(5) / 5, "valid")
        r["g"] = shapely.LineString(np.column_stack([c[:, 0] + np.sin(h) * go, c[:, 1] - np.cos(h) * go])).simplify(.04); moved += 1
    print("tracks for bikes moved out of the city's rows of trees and lamps:", moved); return moved
