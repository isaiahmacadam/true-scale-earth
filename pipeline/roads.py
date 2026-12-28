# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""One smooth height profile for the whole street network.

The bare-ground scan cannot be trusted under a street: where a street runs on a structure it drops to the level
below, and next to walls and stairs it tips over. So every street gets a height every few metres that is solved for
together: close to what the scanner saw, gentle in its bends, equal where streets meet, and never steeper than a real
street. Two readings compete at each point, the bare ground and the lowest visible surface, and the one that fits the
rest of the street wins. An overpass or a tree above the road loses, a deck that carries the road wins."""
import numpy as np, scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import get_parts
from shapely.geometry import Point, box
from common import *

HALFW = dict(motorway=7, trunk=7.5, primary=6.5, secondary=6, tertiary=5.5, unclassified=4.6, residential=4.4, living_street=3.4, service=2.7)
STEP, MAX_GRADE = 4.0, .16
SAG = 1.6           # metres that a whole stretch of a deck may lie off the first guess, and still be believed
HEAD = 1.5          # metres that the bare ground drops below a street where a bridge has begun
CLEAR = 3           # metres: a street this far below a bridge runs through under it


def network(seg, measured=False):
    """Nodes every STEP metres and at every shared point; returns xy, chains of node ids, half width and kind."""
    area = box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)
    use = [(r, k, g) for r in seg if r["subtype"] == "road" and r["class"] in HALFW for k, q in split(r, measured) if k != "tunnel" for g in get_parts(q.intersection(area)) if g.geom_type == "LineString" and g.length > .5]
    key = lambda p: (round(p[0] * 10), round(p[1] * 10)); seen = {}
    for _, _, g in use:
        for p in g.coords: seen[key(p)] = seen.get(key(p), 0) + 1
    ids, xy, chains = {}, [], []
    def node(p, shared):
        if shared and key(p) in ids: return ids[key(p)]
        xy.append((p[0], p[1])); n = len(xy) - 1
        if shared: ids[key(p)] = n
        return n
    for r, kind, g in use:
        c = np.array([p[:2] for p in g.coords]); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c, axis=0).T))])
        fix = [0] + [i for i in range(1, len(c) - 1) if seen[key(c[i])] > 1] + [len(c) - 1]; ch, at = [], []
        for a, b in zip(fix, fix[1:]):
            n = max(1, int(round((s[b] - s[a]) / STEP)))
            for t in range(n): at.append(s[a] + (s[b] - s[a]) * t / n); p = g.interpolate(at[-1]); ch.append(node(c[a] if t == 0 else (p.x, p.y), t == 0))
        ch.append(node(c[-1], True)); at.append(s[-1]); chains.append(dict(n=ch, s=np.array(at), w=HALFW[r["class"]], kind=kind, cls=r["class"], g=g, seg=r))
    return np.array(xy), chains


def solve(seg, dtm, dsm, measured=False, log=print):
    xy, chains = network(seg, measured); n = len(xy); d = np.zeros((n, 2)); wide = np.zeros(n)
    for c in chains:
        p = xy[c["n"]]; t = np.gradient(p, axis=0); t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]; d[c["n"]] = t; wide[c["n"]] = np.maximum(wide[c["n"]], c["w"])
    # what the scanner saw across the roadway
    S = lambda a, x, y: a[np.clip(((y + OY - Y0) * 2).astype(int), 0, H - 1), np.clip(((x + OX - X0) * 2).astype(int), 0, W - 1)]
    o = np.linspace(-.6, .6, 9) * np.maximum(wide, 3)[:, None]; al = np.array([-1.2, 0, 1.2]); X = xy[:, :1, None] - d[:, 1:, None] * o[..., None] + d[:, :1, None] * al; Y = xy[:, 1:, None] + d[:, :1, None] * o[..., None] + d[:, 1:, None] * al
    lo, hi = S(dtm, X, Y).reshape(n, -1), S(dsm, X, Y).reshape(n, -1); z0, z1 = np.median(lo, 1), np.percentile(hi, 30, axis=1)
    rough = np.percentile(hi, 60, axis=1) - np.percentile(hi, 8, axis=1); w0 = np.where(np.percentile(lo, 85, axis=1) - np.percentile(lo, 15, axis=1) < .5, 1., .25); w1 = np.where(rough < .25, 1.6, np.where(rough < .6, .5, .04))
    # on a bridge only the visible surface counts, read near the middle, because the edges may look past the deck
    deck = np.zeros(n, bool)
    for c in chains:
        if c["kind"] == "bridge": deck[c["n"][1:-1]] = True
    mid = hi.reshape(n, len(o[0]), len(al))[:, 3:6].reshape(n, -1); m0 = np.median(mid, 1); r0 = np.percentile(mid, 80, axis=1) - np.percentile(mid, 20, axis=1)
    w0[deck] = 0; z1 = np.where(deck, m0, z1); w1 = np.where(deck, np.where(r0 < .3, 1.6, np.where(r0 < .8, .5, .04)), w1)
    # bending: within a street, and straight on through a junction
    I, J, V, middle, m = [], [], [], [], 0
    def bend(a, b, c, h0, h1, w):
        nonlocal m
        k = w / ((h0 + h1) / 2) * STEP; I.extend([m] * 3); J.extend([a, b, c]); V.extend([k / h0 * STEP, -k * (1 / h0 + 1 / h1) * STEP, k / h1 * STEP]); middle.append(b); m += 1
    links = {}; E = []                                    # every way out of a shared point, with the piece it belongs to
    for ci, c in enumerate(chains):
        q, s = c["n"], np.maximum(np.diff(c["s"]), .3); E += [(a, b, h) for a, b, h in zip(q, q[1:], s) if a != b]
        for i in range(1, len(q) - 1): bend(q[i - 1], q[i], q[i + 1], s[i - 1], s[i], 1)
        for i in range(len(q)):
            if i: links.setdefault(q[i], []).append((q[i - 1], s[i - 1], ci))
            if i < len(q) - 1: links.setdefault(q[i], []).append((q[i + 1], s[i], ci))
    for b, l in links.items():
        for i in range(len(l)):
            for j in range(i):
                if l[i][2] == l[j][2] or l[i][0] == l[j][0]: continue
                u, v = xy[l[i][0]] - xy[b], xy[l[j][0]] - xy[b]; co = u @ v / max(np.hypot(*u) * np.hypot(*v), 1e-6)
                if co < -.6: bend(l[i][0], b, l[j][0], l[i][1], l[j][1], min(1, (-co - .5) * 2.5))
    D = sp.csr_matrix((V, (I, J)), (m, n)); A, B, L = np.array([e[0] for e in E]), np.array([e[1] for e in E]), np.array([e[2] for e in E]); G = sp.csr_matrix((np.concatenate([-1 / L, 1 / L]), (np.tile(np.arange(len(E)), 2), np.concatenate([A, B]))), (len(E), n))
    # start stiff and trusting, then let each point pick the reading that fits its street
    z = np.where((w1 > 1) & (np.abs(z1 - z0) < 6), z1, z0); steep = np.zeros(len(E)); excess = np.zeros(len(E)); stiff = D.T @ D; both = np.abs(z1 - z0) < .4       # where bare ground and visible surface agree, that is the street
    fit = lambda r_, tol: np.where(both, 1 / np.sqrt(1 + (r_ / tol) ** 2), 1 / (1 + (r_ / tol) ** 2) ** 2)
    # A bridge often starts to climb within a few metres. A stiff street would cut that corner and then take the scan for a mistake. So a reading on
    # a deck is judged by its neighbours: a lamp or a truck stands out from them, where all are off together the deck really bends
    spans_ = [np.array(c["n"]) for c in chains if c["kind"] == "bridge" and len(c["n"]) > 4]; sure = deck & (r0 < .6)
    def together(r_):
        off = np.zeros(n)
        for q in spans_: off[q] = np.where(deck[q], ndi.median_filter(np.r_[r_[q[1]], r_[q[1:-1]], r_[q[-2]]], 7, mode="nearest"), 0)
        return np.clip(off, -SAG, SAG)
    supple = np.zeros(n, bool)
    for it in range(30):
        # 16 rounds with a supple street decide which reading is right; after that the choice stands and the street is made smooth
        big = 60. if it < 16 else 500.
        if it == 0: a0, a1 = np.where(deck, 0, w0 * both + .02), np.where(deck, w1, w1 * both + .02)
        elif it <= 16: tol = max(.25, 1.6 * .82 ** it); a0, a1 = w0 * fit(z - z0, tol), w1 * fit(z - z1 - together(z - z1), tol * np.where(deck, 2, 1))
        if it > 23:                                         # and there the finished street may bend as well
            if it < 27: supple |= sure & (a1 > .2) & (np.abs(z - z1) > .2)
            near = supple.copy()
            for _ in range(4): near[A] |= near[B]; near[B] |= near[A]
            K = sp.diags(np.where(near[middle], .12, 1.)) @ D; stiff = K.T @ K
        M = sp.diags(a0 + a1 + 1e-4) + big * stiff + G.T @ sp.diags(steep) @ G; z = splu(M.tocsc()).solve(a0 * z0 + a1 * z1 + 1e-4 * z + G.T @ (steep * excess))
        g = G @ z; over = np.abs(g) > MAX_GRADE; steep = np.where(over, 400., steep * .6); excess = np.clip(g, -MAX_GRADE, MAX_GRADE)
    log(f"street profile: {n} points, {sum(len(c['n']) for c in chains)} on {len(chains)} pieces; moved off the bare ground by over 1 m at {int((np.abs(z - z0) > 1).sum())}; steepest {np.abs(G @ z).max():.2f}")
    # where the street stands clear of the ground and the scanner saw it up there, it is on a structure
    lift = z - z0; seen = np.abs(z - z1) < .7; raised = {}
    for c in chains:
        if c["kind"] != "ground" or c["cls"] == "service": continue
        q = np.array(c["n"]); up = (lift[q] > 1.0) & seen[q]; ln = c["seg"]["geometry"]
        if up.sum() < 2: continue
        lab, k = ndi.label(ndi.binary_closing(np.pad(up, 3), iterations=2)[3:-3])
        for i in range(1, k + 1):
            a, b = np.flatnonzero(lab == i)[[0, -1]]
            if b - a < 2: continue
            while a > 0 and lift[q[a]] > .25: a -= 1
            while b < len(q) - 1 and lift[q[b]] > .25: b += 1
            t = [ln.project(Point(*xy[q[j]]), normalized=True) for j in (a, b)]; raised.setdefault(c["seg"]["id"], []).append([round(min(t), 6), round(max(t), 6)])
    log(f"stretches on a structure that the map does not mention: {sum(map(len, raised.values()))}"); return xy, z, chains, raised


def under(v, xy):
    from scipy.ndimage import map_coordinates
    return map_coordinates(v, [xy[:, 1] + OY - Y0 - .5, xy[:, 0] + OX - X0 - .5], order=1, mode="nearest")


def stretch(c, xy, a, b):
    ln = c["seg"]["geometry"]; t = [ln.project(Point(*xy[c["n"][j]]), normalized=True) for j in (a, b)]; return [round(min(t), 6), round(max(t), 6)]


def ramps(seg, xy, z, chains, log=print):
    """Ramps that dive into a tunnel or a parkade right beside a street. One ground surface cannot carry both, and the
    way down is not modelled yet, so these stretches count as tunnel and the street stays whole."""
    mouth = {(round(p[0] * 2), round(p[1] * 2)) for r in seg if r["subtype"] == "road" for k, g in split(r) if k == "tunnel" for p in (g.coords[0], g.coords[-1])}
    own = np.concatenate([np.full(len(c["n"]), i) for i, c in enumerate(chains)]); ids = np.concatenate([c["n"] for c in chains]); wide = np.concatenate([np.full(len(c["n"]), c["w"]) for c in chains]); ok = np.array([c["cls"] != "service" and c["kind"] == "ground" for c in chains])[own]
    tree = cKDTree(xy[ids[ok]]); uses = np.bincount(ids, minlength=len(xy)); out = {}
    for i, c in enumerate(chains):
        if c["kind"] == "bridge" or len(c["n"]) < 3: continue
        ends = [xy[c["n"][0]], xy[c["n"][-1]]]; dead = [(round(p[0] * 2), round(p[1] * 2)) in mouth or uses[n] < 2 for p, n in zip(ends, (c["n"][0], c["n"][-1]))]
        if not any(dead): continue
        low = [any(own[ok][k] != i and z[ids[ok][k]] - z[n] > .8 and np.hypot(*(xy[ids[ok][k]] - xy[n])) < c["w"] + wide[ok][k] + 1 for k in tree.query_ball_point(xy[n], 16)) for n in c["n"]]
        if sum(low) > 1: out.setdefault(c["seg"]["id"], []).append(stretch(c, xy, 0, len(c["n"]) - 1) + ["tunnel"])
    log("ramps left out beside a street:", sum(map(len, out.values()))); return out


def conflicts(v, xy, z, chains, log=print):
    """Stretches where the finished ground misses the street because another street lies below: they stand on a structure."""
    miss = z - under(v, xy); out = {}
    for c in chains:
        if c["kind"] != "ground" or c["cls"] == "service": continue
        q = np.array(c["n"]); lab, k = ndi.label(miss[q] > .3)
        for i in range(1, k + 1):
            a, b = np.flatnonzero(lab == i)[[0, -1]]
            while a > 0 and miss[q[a]] > .05: a -= 1
            while b < len(q) - 1 and miss[q[b]] > .05: b += 1
            if b > a: out.setdefault(c["seg"]["id"], []).append(stretch(c, xy, a, b))
    log("stretches lifted off a lower street:", sum(map(len, out.values())), "| worst miss %.2f m" % np.abs(miss[np.concatenate([c["n"] for c in chains if c["kind"] == "ground" and c["cls"] != "service"])]).max()); return out


def touch(v, xy, z, chains):
    """The parts of a bridge that are barely off the land become land, so a bridge begins without a step. Returns chains for flatten()."""
    out = []
    for c in chains:
        if c["kind"] != "bridge": continue
        q = np.array(c["n"]); lift = z[q] - under(v, xy[q])
        if lift.max() < 1.2: c["flat"] = True; out.append(dict(c, kind="ground", drop=np.zeros(len(q)))); continue
        for idx in (np.arange(len(q)), np.arange(len(q))[::-1]):
            n = 0
            while n < len(q) and -3 < lift[idx[n]] < 1.2: n += 1
            if n < 2: continue
            j = np.sort(idx[:n]); s = np.abs(c["s"][j] - c["s"][idx[0]]); out.append(dict(c, n=list(q[j]), s=c["s"][j] - c["s"][j[0]], kind="ground", drop=np.clip((s - 1) * .03, 0, .5), faint=True))
    return out


def heads(seg, xy, z, chains, dtm, dsm, log=print):
    """Where a bridge really begins. The map often starts it some metres too late, past the wall that carries its end. The scan
    shows that wall: the bare ground drops away while the surface goes on level. Without this the street's height is laid out as a
    hill beyond the wall. Walks back from every end of a bridge, metre by metre and over junctions, until the street lies on land."""
    S = lambda a, x, y: a[np.clip(((y + OY - Y0) * 2).astype(int), 0, H - 1), np.clip(((x + OX - X0) * 2).astype(int), 0, W - 1)]
    at = {}; out = {}; moved = []
    for i, c in enumerate(chains):
        if c["kind"] == "ground": at.setdefault(c["n"][0], []).append((i, 1)); at.setdefault(c["n"][-1], []).append((i, -1))
    todo = [(n, 60.) for c in chains if c["kind"] == "bridge" and not c.get("flat") for n in (c["n"][0], c["n"][-1])]; done = set()
    while todo:
        n, left = todo.pop()
        for i, way in at.get(n, []):
            if (i, way) in done: continue
            done.add((i, way)); c = chains[i]; g, L = c["g"], c["s"][-1]; m = np.minimum(np.arange(0, min(L, left) + 1), L); s = m if way > 0 else L - m
            p = np.array([g.interpolate(v).coords[0][:2] for v in s]); e = np.array([g.interpolate(min(v + .5, L)).coords[0][:2] for v in s]) - np.array([g.interpolate(max(v - .5, 0)).coords[0][:2] for v in s]); e /= np.maximum(np.hypot(*e.T), 1e-6)[:, None]
            o = np.linspace(-.6, .6, 9) * max(c["w"], 3); X, Y = p[:, :1] - e[:, 1:] * o, p[:, 1:] + e[:, :1] * o; h = np.interp(s, c["s"], z[c["n"]])
            gap = h - np.median(S(dtm, X, Y), 1); seen = np.abs(np.percentile(S(dsm, X, Y), 30, axis=1) - h) < .9
            up = ndi.binary_closing(np.pad((gap > .6) & seen, 5, mode="edge"), np.ones(5))[5:-5]; k = len(up) if up.all() else int(np.argmin(up))
            if k < 2 or gap[:k].max() < HEAD: continue
            k = min(k + 4, len(m)) - 1                  # the game's ground, in steps of 4 m, bends down that much before the wall
            whole = L - m[k] < 3; far = (L if way > 0 else 0) if whole else s[k]; ln = c["seg"]["geometry"]; t = [ln.project(g.interpolate(v), normalized=True) for v in (s[0], far)]
            out.setdefault(c["seg"]["id"], []).append([round(min(t), 6), round(max(t), 6)]); moved.append((round(p[0, 0]), round(p[0, 1]), int(m[k]), round(float(gap[:k].max()), 1)))
            if whole and left > L: todo.append((c["n"][-1] if way > 0 else c["n"][0], left - L))
    log("bridges that begin before the map says so:", len(moved), "[(east, north, metres, drop)]", moved); return out


ON_FOOT = ("cycleway", "footway", "path", "pedestrian")


def walkways(seg, v, dsm, log=print):
    """The same for the sidewalks and bike paths beside a street: they have no solved height, so the scanned surface itself is
    followed from the end of the mapped bridge, over trees and lamps, for as long as the land `v` lies clearly below it."""
    S = lambda a, x, y: a[np.clip(((y + OY - Y0) * 2).astype(int), 0, H - 1), np.clip(((x + OX - X0) * 2).astype(int), 0, W - 1)]
    key = lambda p: (round(p[0] * 2), round(p[1] * 2)); area = box(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY); land = []; at = {}; todo = []; out = {}; moved = []
    def heights(g, s, way):
        p, a, b = (np.array([g.interpolate(min(max(d + o, 0), g.length)).coords[0][:2] for d in s]) for o in (0, -.5, .5)); e = b - a; e /= np.maximum(np.hypot(*e.T), 1e-6)[:, None]; o = np.linspace(-.8, .8, 5)
        X, Y = p[:, :1] - e[:, 1:] * o, p[:, 1:] + e[:, :1] * o; return np.median(S(dsm, X, Y), 1), np.median(under(v, np.column_stack([X.ravel(), Y.ravel()])).reshape(X.shape), 1)
    for r in seg:
        if r["subtype"] != "road" or r["class"] not in ON_FOOT or not r["geometry"].intersects(area): continue
        for k, g in split(r):
            if g.geom_type != "LineString" or g.length < 1 or k == "tunnel" or not area.covers(g): continue
            if k == "ground": land.append((r, g)); at.setdefault(key(g.coords[0]), []).append((len(land) - 1, 1)); at.setdefault(key(g.coords[-1]), []).append((len(land) - 1, -1)); continue
            for end, inner in ((0, np.arange(0, min(g.length, 6))), (-1, g.length - np.arange(0, min(g.length, 6)))):
                up, low = heights(g, inner, 1); z = float(np.median(up))
                if z - low[0] > .6: todo.append((key(g.coords[end]), z, 80.))
    done = set(); tips = {key(g.coords[k]): g.coords[k][:2] for _, g in land for k in (0, -1)}
    while todo:
        n, z, left = todo.pop()
        for i, way in at.get(n, []):
            if (i, way) in done: continue
            done.add((i, way)); r, g = land[i]; L = g.length; m = np.minimum(np.arange(0, min(L, left) + 1), L); s = m if way > 0 else L - m; up, low = heights(g, s, way); was, last, high, top, flat = z, 0., -1, 0., 0
            for k, d in enumerate(m):
                if abs(up[k] - was) > .3 + .15 * (d - last):          # a tree, a lamp or a person: the walkway is hidden here
                    if d - last > 8: break
                    continue
                was, last = float(up[k]), d; drop = up[k] - low[k]; flat = 0 if drop > .6 else flat + 1
                if drop > .6: high, top = k, max(top, drop)
                elif flat > 2: break
            if high < 1 or top < HEAD: continue
            k = min(high + 4, len(m) - 1); whole = L - m[k] < 3; ln = r["geometry"]; t = [ln.project(g.interpolate(d), normalized=True) for d in (s[0], (L if way > 0 else 0) if whole else s[k])]
            if abs(t[0] - t[1]) < 1e-6: continue
            out.setdefault(r["id"], []).append([round(min(t), 6), round(max(t), 6)]); p = g.interpolate(s[0]); moved.append((round(p.x), round(p.y), int(m[k]), round(float(top), 1)))
            for e in tips:                                       # whatever branches off from it up there
                q = Point(tips[e]); d = g.project(q); j = int(np.argmin(np.abs(s - d)))
                if j <= high and q.distance(g) < .6 and up[j] - low[j] > .6 and left > m[j]: todo.append((e, float(up[j]), left - m[j]))
    log("possible walkway extensions beside the end of a bridge:", len(moved), "[(east, north, metres, drop)]", moved); return out


def supported_walkways(seg, found, cache=CACHE, log=print):
    """Check the bridge extensions against the original scan. Even the first height that walkways()
    follows can be a crown, and several crowns in a row can look like a gently sloping deck.
    Only the inferred ranges are candidates here, never the bridge marked on the map."""
    if not found: return {}
    lines = {r["id"]: r["geometry"] for r in seg if r["id"] in found}
    top, low = (np.load(cache / name, mmap_mode="r") for name in ("dsm.npy", "dtm.npy"))
    with np.load(cache / "echoes.npz") as e: every, many = e["every"], e["many"]

    def carried(g):
        s = np.linspace(0, g.length, int(np.ceil(g.length)) + 1)
        p = np.array([g.interpolate(d).coords[0][:2] for d in s])
        d = np.gradient(p, axis=0); d /= np.maximum(np.hypot(*d.T), 1e-6)[:, None]
        o = np.arange(-1, 1.1, RES)
        i = np.clip(((p[:, :1] - d[:, 1:] * o + OX - X0) / RES).astype(int), 0, W - 1)
        j = np.clip(((p[:, 1:] + d[:, :1] * o + OY - Y0) / RES).astype(int), 0, H - 1)
        h, land = top[j, i], low[j, i]
        # Step 02 counts split pulses only above 2.2 m. Don't hide a low floor visible between the branches.
        leaf = (h - land > 2.2) & (many[j // 2, i // 2] > .5 * every[j // 2, i // 2])
        if leaf.mean() <= .5: return True
        # Under trees, look for two successive cross sections of a solid floor above the land,
        # with at least three clear hits between them. Allow the same slope as in walkways().
        z = np.median(h, axis=1); level = np.abs(h - z[:, None]) < .15
        clear = (level & ~leaf).sum(1)
        seen = (level.sum(1) >= 3) & (clear > 0) & (z > np.median(land, axis=1) + .35)
        return (seen[1:] & seen[:-1] & (clear[1:] + clear[:-1] >= 3) & (np.abs(np.diff(z)) <= .3 + .15 * np.diff(s))).any()

    kept = {}
    for k, spans in found.items():
        good = [span for span in spans if carried(substring(lines[k], *span, normalized=True))]
        if good: kept[k] = good
    log("walkway extensions hidden by trees without a visible floor:", sum(map(len, found.values())) - sum(map(len, kept.values())))
    return kept


def past(gap, Z, xy, z, chains):
    """The land below a bridge and beside it that a street must not be carried on over: 1 m cells of `gap`, where the height of the streets `Z` lies far above
    the land, past the end of a street that leads on to that bridge. A street that runs through below the bridge is a street like any other: without this
    the bank beside it, which the scan cannot see under a bridge, took half of the roadway away. Between the two `Z` is a mixture, and that is no street."""
    from raster import burn
    b = [c for c in chains if c["kind"] == "bridge" and not c.get("flat")]
    if not b: return np.zeros(gap.shape, bool)
    def points(cs): return np.concatenate([np.column_stack([np.interp(s, c["s"], v) for v in (*xy[c["n"]].T, z[c["n"]])]) for c in cs for s in [np.arange(0, c["s"][-1] + .5, 1.)]] or [np.full((1, 3), 1e7)])
    top, way = points(b), points([c for c in chains if c["kind"] == "ground" and not c.get("faint")]); j, i = np.nonzero(gap & (burn([c["g"].buffer(c["w"] + 11, cap_style="flat") for c in b], 1.0) > 0)); p = np.column_stack([i + .5 + X0 - OX, j + .5 + Y0 - OY]); out = np.zeros(gap.shape, bool)
    if not len(j): return out
    k = cKDTree(way[:, :2]).query(p)[1]; over = cKDTree(top[:, :2]).query(way[k, :2])[1]      # the street next to each cell, and the bridge next to that place on the street
    out[j, i] = (top[over, 2] - way[k, 2] < CLEAR) | (np.abs(Z[j, i] - way[k, 2]) > .6); return out


def shoulders(v, xy, z, chains):
    """Where a street meets its bridge it is as wide as the bridge, with sidewalks that the street's own width leaves out. Often a cross street
    lies right there, lower down: the corner between them would sink to its level. So the land beside the last metres of the street counts as street
    as well, wherever the bare ground of the scan lies at the same height."""
    ends = {n for c in chains if c["kind"] == "bridge" and not c.get("flat") for n in (c["n"][0], c["n"][-1])}; out = []; h, w = v.shape
    for c in chains:
        if c["kind"] != "ground" or c["cls"] == "service" or c.get("faint") or c.get("flat") or len(c["n"]) < 2: continue
        q = xy[c["n"]]; L = c["s"][-1]
        for e, node in ((0, c["n"][0]), (L, c["n"][-1])):
            if node not in ends or L < 3: continue
            s = np.arange(0, min(10., L), 1.); s = s if e == 0 else L - s; x, y, t = (np.interp(s, c["s"], k) for k in (q[:, 0], q[:, 1], z[c["n"]])); d = np.array([x[-1] - x[0], y[-1] - y[0]]); d /= max(np.hypot(*d), 1e-6)
            for o in (4, 6, 8, 10):
                for a in (-o, o):
                    X, Y = x - d[1] * a, y + d[0] * a; j, i = (Y + OY - Y0).astype(int), (X + OX - X0).astype(int); ok = (j >= 0) & (j < h) & (i >= 0) & (i < w); land = np.full(len(X), np.nan); land[ok] = v[j[ok], i[ok]]; ok &= np.abs(np.nan_to_num(land, nan=99.) - t) < .6
                    out.append(np.column_stack([X, Y, np.clip(t, land - .2, land + .2), np.full(len(X), 1.), np.full(len(X), .6)])[ok])
    return out


def flatten(v, xy, z, chains):
    """Lay the profile into the 1 m ground: level across the street and its sidewalks, then easing into the land."""
    h, w = v.shape; num, den, far = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32), np.full((h, w), 1e3, np.float32); P = []
    for c in chains:
        if c["kind"] == "bridge": continue
        s = np.arange(0, c["s"][-1] + .5, 1.); s = np.minimum(s, c["s"][-1]); q = xy[c["n"]]
        P.append(np.column_stack([np.interp(s, c["s"], q[:, 0]), np.interp(s, c["s"], q[:, 1]), np.interp(s, c["s"], z[c["n"]] - c.get("drop", 0)), np.full(len(s), c["w"]), np.full(len(s), .04 if c.get("faint") else .25 if c["cls"] == "service" else 1.)]))
    P = np.concatenate(P + shoulders(v, xy, z, chains)); j, i = (P[:, 1] + OY - Y0).astype(int), (P[:, 0] + OX - X0).astype(int); ok = (j >= 0) & (j < h) & (i >= 0) & (i < w); P, j, i = P[ok], j[ok], i[ok]
    np.add.at(num, (j, i), P[:, 2] * P[:, 4]); np.add.at(den, (j, i), P[:, 4]); base = np.float32(P[:, 2].mean()); num -= base * den
    A, B = ndi.gaussian_filter(num, 2.6, truncate=6.5), ndi.gaussian_filter(den, 2.6, truncate=6.5); Z = base + A / np.maximum(B, 1e-12)
    for hw in np.unique(P[:, 3]):                           # distance to the kerb of the nearest street
        m = np.ones((h, w), bool); k = P[:, 3] == hw; m[j[k], i[k]] = False; walk = 1. if hw < 3 else 4.; far = np.minimum(far, ndi.distance_transform_edt(m).astype(np.float32) - hw - walk)
    t = np.clip(1 - far / 6, 0, 1); t = t * t * (3 - 2 * t); t[B < 1e-9] = 0
    t[past((Z - v > HEAD) & (t > 0), Z, xy, z, chains)] = 0           # a street ends at its bridge, it is not carried on below it as a hill
    return (v * (1 - t) + Z * t).astype(np.float32)
