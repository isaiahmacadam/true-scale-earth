# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where the columns below bridges stand: in rows across the deck, one row after another along it.

The game once set one column every 33 m in a grid that knew nothing of the bridge. So they stood beside narrow ramps, in the middle of streets and in houses. Here every row lies
square to its deck and centred below it, keeps clear of the streets, tracks and houses below, and the next one follows 28 m on, or a little less or more where a street has to pass.

python pipeline/posts.py [city] writes them into the tiles of a finished map. 09_pack.py does the same for a new one."""
import json, math, sys
from pathlib import Path
import numpy as np, shapely
import container

STEP, SHORT, LONG = 28., 18., 40.     # metres from row to row: as a rule, at least, at most
WAYS, WALKS = (0, 6), (1, 3, 5)       # streets and bike paths, never. Sidewalks, paths, alleys and what stands there, only where nothing else is free. The numbers of MAT in 05_ground.py
ROOM = 4.5                            # so far the deck lies above the ground, at least
R, FREE = 1.1, .7                     # half as wide as a column, and what stays free beside it


def spots(deck, every=3.):
    """Middle, direction across and width of a deck, all along its edges: [x, y, across x, across y, width]."""
    out = []
    for g in shapely.get_parts(deck):
        if g.geom_type != "Polygon" or g.area < 60: continue
        g = g.simplify(.3); shapely.prepare(g); edge = g.boundary; n = max(8, int(g.exterior.length / every)); s = np.arange(n) * g.exterior.length / n
        p = shapely.get_coordinates(shapely.line_interpolate_point(g.exterior, s)); q = shapely.get_coordinates(shapely.line_interpolate_point(g.exterior, (s + 3) % g.exterior.length)) - shapely.get_coordinates(shapely.line_interpolate_point(g.exterior, (s - 3) % g.exterior.length))
        q /= np.maximum(np.hypot(*q.T), 1e-6)[:, None]; ccw = 1 if g.exterior.is_ccw else -1; inn = np.stack([-q[:, 1], q[:, 0]], 1) * ccw
        def chord(c, u):      # through c along u: from where to where it stays on the deck
            l = shapely.linestrings(np.stack([c - u * 60, c + u * 60], 1)); cut = shapely.intersection(l, g); lo, hi = np.full(len(c), np.nan), np.full(len(c), np.nan); parts, own = shapely.get_parts(cut, return_index=True); xy = shapely.get_coordinates(parts, return_index=True)
            t = np.einsum("ij,ij->i", xy[0] - c[own[xy[1]]], u[own[xy[1]]]); a = np.full(len(parts), np.inf); b = -a; np.minimum.at(a, xy[1], t); np.maximum.at(b, xy[1], t); ok = (a <= .05) & (b >= -.05); lo[own[ok]], hi[own[ok]] = a[ok], b[ok]; return lo, hi
        c = p + inn * .6; lo, hi = chord(c, inn); c = c + inn * ((lo + hi) / 2)[:, None]; keep = np.isfinite(lo); c, inn = c[keep], inn[keep]
        if not len(c): continue
        best = np.full(len(c), np.inf); u0 = inn.copy(); at = c.copy()      # the shortest way across runs square to the deck
        for k in np.radians(np.arange(-24, 25, 4)):
            u = np.stack([u0[:, 0] * math.cos(k) - u0[:, 1] * math.sin(k), u0[:, 0] * math.sin(k) + u0[:, 1] * math.cos(k)], 1); lo, hi = chord(c, u); w = hi - lo; m = np.nan_to_num(w, nan=np.inf) < best - .05; best[m] = w[m]; inn[m] = u[m]; at[m] = (c + u * ((lo + hi) / 2)[:, None])[m]
        m = np.isfinite(best) & (best > 1.6) & (best < 60); out.append(np.column_stack([at, inn, best])[m])
    return np.concatenate(out) if out else np.zeros((0, 5))


def columns(w):
    """How far from the middle the columns of a deck w metres wide stand."""
    if w < 13: return [0.]
    if w < 30: return [-w * .29, w * .29]
    n = math.ceil(w / 11); return [(i - (n - 1) / 2) * w / n for i in range(n)]


def rows(deck, taken, walks=(), skip=None, high=None):
    """Rows of columns below `deck`: [x, y, across x, across y, from, to, *columns], the last ones in metres across from the middle.

    `taken`: streets, tracks and houses below. `walks`: sidewalks, paths, trees, benches, where a column stands only if there is no other place. `skip`: where a model brings its own. high(x, y): where the deck lies high enough above the ground."""
    S = spots(deck)
    if not len(S): return []
    pts = shapely.points(S[:, 0], S[:, 1]); ok = np.ones(len(S), bool)
    if skip is not None: shapely.prepare(skip); ok &= ~shapely.contains(skip, pts)
    if high is not None: ok &= high(S[:, 0], S[:, 1])
    S = S[ok]
    if not len(S): return []
    # free ground on each line across, every half metre: a table with one line for each place
    side = np.arange(-60, 61) / 2; X = S[:, None, :2] + side[None, :, None] * S[:, None, 2:4]
    free = np.abs(side)[None] <= np.maximum(S[:, 4:] / 2 - R - .3, 0); at = shapely.points(X)
    def shut(table, things):
        n = np.flatnonzero(table); table = table.copy()
        if len(things): table.reshape(-1)[n[shapely.STRtree(things).query(at.reshape(-1)[n], predicate="dwithin", distance=R + FREE)[0]]] = False
        return table
    whole = deck.buffer(-R - .1); shapely.prepare(whole); free &= shapely.contains(whole, at) | (S[:, 4:] < 2 * R + 1)      # wholly below the deck, also where its edge is ragged. Slim ones stand below a narrow one
    free = shut(free, taken); best = shut(free, walks)
    def stand(a):         # the columns of a row, moved a little where the ground is taken, or fewer of them. -> how bad, places
        out, cost = [], 0
        for o in columns(S[a, 4]):
            for table, more in ((best, 0), (free, 5)):
                q = side[table[a]]; q = q[np.abs(q - o) < 4.1]
                for p in out: q = q[np.abs(q - p) > 3.4]
                if len(q): c = q[np.argmin(np.abs(q - o))]; out.append(float(c)); cost += abs(c - o) + more; break
            else: cost += 9
        return (cost, sorted(out)) if out else (99, [])
    how = [stand(a) for a in range(len(S))]; can = np.array([len(h[1]) > 0 for h in how]); cost = np.array([h[0] for h in how]); out = []; left = np.ones(len(S), bool); near_ = np.zeros(len(S))
    def far(a):      # distance along the same deck: what lies far across is another deck
        d = S[:, :2] - S[a, :2]; return np.hypot(*d.T), np.abs(d @ S[a, 2:4]) - S[a, 4] / 2
    while (left & can).any():
        k = np.flatnonzero(left & can); a = k[np.argmin(cost[k] + near_[k] * .05)]      # the next stretch begins near those that are there
        front = [a]
        while front:
            a = front.pop()
            if not left[a]: continue
            out.append(a); d, side = far(a); near_ = np.where(near_ > 0, np.minimum(near_, d), d); left &= ~((d < SHORT) & (side < 3)); near = np.flatnonzero(left & can & (d >= SHORT) & (d <= LONG)); turn = (S[near, :2] - S[a, :2]) @ np.array([-S[a, 3], S[a, 2]])
            for e in (1, -1):      # one on in either direction
                q = near[(turn * e > 0) & (side[near] < 12)]
                if len(q): b = q[np.argmin(np.abs(d[q] - STEP) + cost[q])]; front.append(b)
    # none too close to the one before
    keep = []
    for a in out:
        if all(np.hypot(*(S[a, :2] - S[b, :2])) > SHORT - 1 or abs((S[a, :2] - S[b, :2]) @ S[b, 2:4]) > (S[a, 4] + S[b, 4]) / 2 for b in keep): keep.append(a)
    return [[*(round(float(v), 2) for v in S[a, :2]), *(round(float(v), 3) for v in S[a, 2:4]), round(float(-S[a, 4] / 2 + .7), 2), round(float(S[a, 4] / 2 - .7), 2), *how[a][1]] for a in keep]


def polygons(V, I): return [q for q in shapely.polygons(V[I]) if q.area > 1e-3]


def look(tiles):
    """What the tiles draw: street decks, rail decks, and what no column may stand on."""
    decks, rails, taken, walks = [], [], [], []
    for t, B in tiles:
        at = [t["x"], t["y"]]; xy = lambda k: B[k].reshape(-1, 2) / 100 + at; tri = lambda k: B[k].astype(int).reshape(-1, 3)
        if len(B["decki"]): decks += polygons(xy("deckv"), tri("decki"))
        if len(B["rdecki"]): rails += polygons(xy("rdeckv"), tri("rdecki"))
        side = np.arange(50) * 8; c = B["cells"].reshape(50, 50); 
        for want, into in ((WAYS, taken), (WALKS, walks)): into += [shapely.box(*(at + side[[i, j]]), *(at + side[[i, j]] + 8)) for j, i in np.argwhere(np.isin(c, want))]      # squares of one surface
        walks += [*shapely.points(xy("txy")), *shapely.points(xy("oxy"))]                            # trees, benches, lamps
        taken += [shapely.Point(x + at[0], y + at[1]).buffer(1.5) for x, y, _ in t.get("below", [])]
        for of, want, into in (("t", lambda m: m & 128, decks), ("g", lambda m: m in WAYS, taken), ("g", lambda m: m in WALKS, walks)):      # raised walks that are bridges; what people and cars use below
            V, I, v, i = xy(of + "v"), B[of + "i"].astype(int), 0, 0
            for m, n, k in zip(B[of + "mat"].tolist(), B[of + "nv"].tolist(), B[of + "ni"].tolist()):
                if want(m): into += polygons(V, I[i:i + k].reshape(-1, 3) + v)
                v += n; i += k
        k = 0; X = xy("xy")
        for n in B["rn"].tolist():
            if n > 2: taken.append(shapely.Polygon(X[k:k + n]).buffer(0))
            k += n
        k = 0; X = xy("rail")
        for n in B["railn"].tolist():
            if n > 1: taken.append(shapely.LineString(X[k:k + n]).buffer(1.8))
            k += n
    whole = lambda l: shapely.union_all(l, grid_size=.01).buffer(.06).buffer(-.06) if l else shapely.Polygon()
    return whole(decks), whole(rails), taken, walks, decks, rails


def heights(m, d, extent):
    """high(x, y, room): where a deck lies at least so far above the ground, from the heights in terrain.bin."""
    w, h, n = m["w"], m["h"], m["w"] * m["h"]; e = d["ground"][:n].astype(np.int64) | d["ground"][n:2 * n].astype(np.int64) << 8; e = (e >> 1) ^ -(e & 1); land = (np.cumsum(np.cumsum(e.reshape(h, w), axis=0), axis=1) & 65535) / 100 - 20
    dw, dh = m["dw"], m["dh"]; e = d["deck"].astype(np.int64).ravel(); on = e > 0; e = np.where(on, (e - 1 >> 1) ^ -(e - 1 & 1), 0); z = np.zeros(dw * dh, np.int64)
    for k in np.flatnonzero(on).tolist(): z[k] = e[k] + (z[k - 1] or (z[k - dw] if k >= dw else 0))
    z = np.where(on, z / 100 - 20, -99).reshape(dh, dw); x0, y0 = extent[:2]
    def high(x, y, room=ROOM):
        c, k = m["cell"], m["dcell"]; f = lambda v, o, c, n: np.clip(((np.asarray(v) - o) / c).astype(int), 0, n - 1); return z[f(y, y0, k, dh), f(x, x0, k, dw)] - land[f(y, y0, c, h), f(x, x0, c, w)] > room
    return high


def main(out, city):
    man = json.loads((out / "city.json").read_text()); T = man["tile"]; files = sorted((out / "tiles").glob("*.bin")); tiles = [container.unpack(f.read_bytes()) for f in files]
    models = json.loads((Path(__file__).parent.parent / "cities" / city / "landmarks.json").read_text()).get("_models", {}); decks, rails, taken, walks, streets, tracks = look(tiles); m, d = container.unpack((out / "terrain.bin").read_bytes()); high = heights(m, d, man["extent"]); print("decks", round(decks.area), "m2, of the railway", round(rails.area))
    own = shapely.union_all([shapely.Polygon(q).buffer(5) for q in man.get("ownDecks", [])] + [shapely.Point(x, y).buffer(r) for x, y, r in models.get("no_columns", [])])
    found = rows(decks, taken + tracks, walks, own, high) + rows(rails, taken + streets, walks, own, high); n = 0; near = shapely.union_all([decks, rails]).buffer(6); shapely.prepare(near)
    for f, (t, B) in zip(files, tiles):
        x, y = t["x"], t["y"]; here = [[round(r[0] - x, 2), round(r[1] - y, 2), *r[2:]] for r in found if x <= r[0] < x + T and y <= r[1] < y + T]
        if "held" not in t and (t.get("posts") == here or not near.intersects(shapely.box(x, y, x + T, y + T))): continue      # a tile without a bridge stays as it is
        t["posts"] = here; t.pop("held", None); f.write_bytes(container.pack(t, B, container.STEPS)); n += 1
    print("columns below bridges:", sum(len(r) - 6 for r in found), "in", len(found), "rows,", n, "tiles written"); return found


if __name__ == "__main__":
    city = sys.argv[1] if len(sys.argv) > 1 else "vancouver"; main(Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / "public" / "data" / city, city)
