# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Which way the slabs of sidewalks and plazas lie, for every square of 8 m -> `slab` and `slabp` in the tiles.

Along the nearest straight curb, on a bridge along the edge of its own sidewalk. Curbs that differ by a few degrees count as one direction, short pieces take that of a longer street close by,
and a right angle makes no difference to square slabs, so a whole district has one pattern. Where a curb bends slowly the slabs of the sidewalk lie
round the centre of the bend (`bend` in src/core/wear.js). In the end a patch takes the direction of the one beside it where it then lies only a
little askew to its curb, so that slabs meet at an odd angle as rarely as can be. All of this is a rule, not a record.
Runs on finished tiles, after step 09, may run again, and takes about half a minute."""
import collections, math
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point
from tiles import *

SIDEWALK, PAVED, Q = 1, 11, math.pi / 2
BEND = dict(least=16., most=400., length=10., turn=.09, off=.3)      # metres of a bend's radius and its length, how far it turns at least, and how far a curb may lie beside the circle
CARE = {SIDEWALK: .15, PAVED: .03}                         # what a square that lies .2 (11 degrees) askew to its curb counts, beside 1 for 8 m along which two directions meet
MOST = {SIDEWALK: .35, PAVED: .8}                          # no slab lies further askew than this for the sake of its neighbours: beside a curb it shows, on a plaza it doesn't


def off(a, b): return abs(math.remainder(a - b, Q))        # square slabs look the same after a right angle


def centre(p):
    """The centre of the circle on which the points of a curb lie, or None"""
    a, b = p[0], p[-1]; w, h = b - a; L = math.hypot(w, h)
    if L < BEND["length"]: return None
    e = ((p[:, 0] - a[0]) * h - (p[:, 1] - a[1]) * w) / L; x, y = p[np.argmax(np.abs(e))] - a
    if np.abs(e).max() < .02: return None
    k, c = 2 * (x * h - y * w), x * x + y * y; o = np.array([h * c - y * L * L, x * L * L - w * c]) / k; r = math.hypot(*o); o = o + a
    if not (BEND["least"] < r < BEND["most"] and L / r > BEND["turn"]): return None
    return o if np.abs(np.hypot(*(np.concatenate([p, (p[1:] + p[:-1]) / 2]) - o).T) - r).max() < BEND["off"] else None


def at(way, x, y): return way[0] if len(way) == 1 else math.atan2(y - way[1], x - way[0])      # a way is a direction or a centre


def seam(v, w, x, y): return 0. if v == w else min(1., max(0., off(at(v, x, y), at(w, x, y)) - .03) / .1)      # how crooked it looks where two directions meet, 0 to 1


def number(way):
    """What the game reads: a direction as 1 to 255 for half a turn, a centre in steps of 50 cm, 12 bits each way over three bytes, the last two never 0"""
    if len(way) == 1: return round(way[0] / math.pi * 255) % 255 or 255
    h, w = ((n if n & 255 else n + 1) for n in (round(v * 2) & 4095 for v in way)); return h >> 8 | w >> 8 << 4 | (h & 255) << 8 | (w & 255) << 16


def main():
    tiles = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; there = {SIDEWALK: set(), PAVED: set()}; kerbs, decks, low = [], [], set(); x0, y0 = next((m["x"] - i * 400, m["y"] - j * 400) for (i, j), (m, _) in tiles.items()); own = {}
    for (i, j), (m, a) in tiles.items():
        for mat, cells in there.items():
            k = [np.flatnonzero(a["cells"] == mat)]
            for kind, nv, ni, v, t in (("gmat", "gnv", "gni", "gv", "gi"), ("tmat", "tnv", "tni", "tv", "ti")):
                v0 = t0 = 0
                for g, n, c in zip(a[kind], a[nv].astype(int), a[ni].astype(int)):
                    if g & 127 == mat and c:
                        p = a[v][v0 * 2:(v0 + n) * 2].reshape(-1, 2) / 100.; q = p[a[t][t0:t0 + c].astype(int).reshape(-1, 3)].mean(1)
                        for e in (q, p) if kind == "tmat" else (q,): c_ = np.clip(e // 8, 0, 49).astype(int); k.append(c_[:, 1] * 50 + c_[:, 0])
                        if g == 128 | mat == 128 | SIDEWALK: decks.append(shapely.polygons(p[a[t][t0:t0 + c].astype(int).reshape(-1, 3)] + [m["x"], m["y"]]))
                    v0 += n; t0 += c
                if kind == "gmat" and mat == SIDEWALK: low |= {(i * 50 + int(q) % 50, j * 50 + int(q) // 50) for q in np.unique(np.concatenate(k))}      # the rest lies on bridges
            cells |= {(i * 50 + int(q) % 50, j * 50 + int(q) // 50) for q in np.unique(np.concatenate(k))}
        own.update({(i * 50 + q % 50, j * 50 + q // 50): int(v) for q, v in enumerate(a["cang"])}); o = 0
        for n in a["kerbn"].astype(int):
            if n > 1: kerbs.append(LineString(a["kerb"][o:o + 2 * n].reshape(-1, 2) / 50 + [m["x"], m["y"]]))
            o += 2 * n
    # the pieces of the curbs: bends with their centre, and what is straight for more than 5 m
    segs, ways, chord, deck, bends = [], [], {}, set(), 0; edges = shapely.boundary(shapely.union_all(np.concatenate(decks), grid_size=.02)) if decks else LineString()
    for high, g in [(high, g) for high, l in enumerate((shapely.union_all(kerbs, grid_size=.02), edges)) for g in shapely.get_parts(shapely.line_merge(l))]:
        p = np.asarray(g.coords)[:, :2]; i = 0; start = len(segs)
        while i < len(p) - 1:
            best = None
            for j in range(i + 2, len(p)):
                c = centre(p[i:j + 1])
                if c is not None: best = j, c
                elif j > (best[0] if best else i) + 5: break
            if best:
                bends += 1; way = tuple(round(float(v) * 2) / 2 for v in best[1])
                for k in range(i, best[0]): chord[len(segs)] = (math.atan2(*(p[best[0]] - p[i])[::-1]) % Q,); segs.append(LineString(p[k:k + 2])); ways.append(way)
                i = best[0]; continue
            if math.dist(p[i], p[i + 1]) > 5: segs.append(LineString(p[i:i + 2])); ways.append(None)
            i += 1
        if high: deck.update(range(start, len(segs)))
    # straight curbs that differ by a few degrees count as one direction, the longest first, among all within a few hundred metres
    line = np.array([np.ravel(s.coords) for s in segs]); mid, L = (line[:, :2] + line[:, 2:]) / 2, np.hypot(*(line[:, 2:] - line[:, :2]).T); turn = np.arctan2(line[:, 3] - line[:, 1], line[:, 2] - line[:, 0]) % Q; near = collections.defaultdict(list)
    for n in np.argsort(-L):
        if ways[n]: continue
        k = tuple((mid[n] // 400).astype(int)); w = next((w for w in near[k] if off(w["a"], turn[n]) < .1), None)
        if not w:
            same = [w for e in (-1, 0, 1) for f in (-1, 0, 1) for w in near.get((k[0] + e, k[1] + f), []) if off(w["a"], turn[n]) < .1]; w = min(same, key=lambda w: off(w["a"], turn[n])) if same else dict(a=float(turn[n]), L=0.); near[k].append(w)
        w["L"] += L[n]; ways[n] = w
    keep = [n for n, w in enumerate(ways) if type(w) is tuple or w["L"] > 60]; ways = [w if type(w) is tuple else (w["a"],) for w in (ways[n] for n in keep)]; flat = [chord.get(n, ways[k]) for k, n in enumerate(keep)]; segs = [segs[n] for n in keep]; sets = [[k for k, n in enumerate(keep) if (n in deck) == high] for high in (False, True)]; trees = [STRtree([segs[k] for k in l]) for l in sets]      # a plaza lies along the whole of a bend, never round it
    out, turned = {}, {}; spot = lambda k: (x0 + k[0] * 8 + 4, y0 + k[1] * 8 + 4)
    for mat, cells in there.items():
        how = flat if mat == PAVED else ways; order = sorted(cells); grid = {}
        for high, (some, tree) in enumerate(zip(sets, trees)):      # a sidewalk on a bridge follows its own edge, not the street below
            these = [k for k in order if (mat == SIDEWALK and k not in low) == high]
            if these and some:
                for n, s in zip(*tree.query_nearest(shapely.points([spot(k) for k in these]), max_distance=50, all_matches=False)): grid[these[n]] = how[some[s]]
        for k in order:
            if k not in grid:                                   # no street near: the direction of the ground there, or one of the district like it
                v = own[k] / 255 * math.pi; same = [w for w in near.get(((x0 + k[0] * 8) // 400, (y0 + k[1] * 8) // 400), []) if w["L"] > 60 and off(w["a"], v) < .2]; grid[k] = (min(same, key=lambda w: off(w["a"], v))["a"] if same else v,)
        first = dict(grid)                                      # what fits each square best
        for _ in range(8):
            seen, patches = set(), []
            for k in order:
                if k in seen: continue
                w, l, beside = grid[k], [k], set(); seen.add(k)
                for i, j in l:
                    for n in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
                        if n not in grid: continue
                        if grid[n] != w: beside.add(n)
                        elif n not in seen: seen.add(n); l.append(n)
                patches.append((l, beside))
            changed = 0; care = CARE[mat]
            for l, beside in sorted(patches, key=lambda e: len(e[0])):
                w = grid[l[0]]
                if any(grid[k] != w for k in l) or not beside: continue      # it has grown together with another in this round
                mine = set(l); edge = [(k, n) for k in l for n in ((k[0] - 1, k[1]), (k[0] + 1, k[1]), (k[0], k[1] - 1), (k[0], k[1] + 1)) if n in grid and n not in mine]
                def cost(v):
                    wrong = [off(at(first[k], *spot(k)), at(v, *spot(k))) for k in l]
                    return math.inf if max(wrong) > MOST[mat] else care * sum((e / .2) ** 2 for e in wrong) + sum(seam(v, grid[n], *spot(k)) for k, n in edge)
                now = cost(w); best = min(((cost(v), v) for v in {grid[n] for n in beside} - {w}), default=(math.inf, None))
                if best[0] < now - 1e-6:
                    for k in l: grid[k] = best[1]
                    changed += 1
            if not changed: break
        out[mat] = grid; turned[mat] = np.array([off(at(first[k], *spot(k)), at(grid[k], *spot(k))) for k in order])
    size = 0
    for (i, j), (m, a) in tiles.items():
        for name, mat, kind in (("slab", SIDEWALK, np.uint32), ("slabp", PAVED, np.uint8)):
            a[name] = np.zeros(2500, kind)
            for q in range(2500):
                w = out[mat].get((i * 50 + q % 50, j * 50 + q // 50))
                if w: a[name][q] = number(w)
        size += write(f"tiles/{i}_{j}.bin", a, m)
    print("slabs:", {name: len(out[mat]) for name, mat in (("squares of sidewalk", SIDEWALK), ("of plazas", PAVED))}, "| bends:", bends, "| squares that lie round one:", sum(len(w) == 2 for w in out[SIDEWALK].values()), "| turned by more than 6 and 12 degrees to match others:", *(f"{(t > d).mean():.1%}" for t in turned.values() for d in (.105, .21)), f"| tiles: {size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
