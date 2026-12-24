# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Takes corners out of the ground that nobody can see. A rounded edge between two kinds of ground can have a corner every
two centimetres; each costs triangles and download. A corner is drawn into a neighbour when no edge moves by more than
WIDE or ROUGH and no triangle turns over. All triangles that share the corner move together, so no gap can open."""
import numpy as np

WIDE, ROUGH = 4, 12      # cm that an edge between two kinds of ground may move, and one that was only read from the scan: where a lawn nobody mapped ends on old paving
SCANNED = {2, 8, 9, 10, 11}      # grass, gravel, forest floor, turf and paving, see MAT in 05_ground.py


def thin(tris, cell=800, keep=(0,), wide=WIDE, rough=ROUGH):
    """`tris` = {material: (corners in cm, triangles)} of one tile. Corners on the grid of cells and beside a material in `keep` (a street has its curb there) stay."""
    if not tris: return tris
    P, inv = np.unique(np.vstack([np.asarray(v, np.int64).reshape(-1, 2) for v, _ in tris.values()]), axis=0, return_inverse=True); inv = inv.reshape(-1); F, M, n = [], [], 0
    for m, (v, i) in tris.items(): F.append(inv[np.asarray(i, np.int64).reshape(-1, 3) + n]); M.append(np.full(len(F[-1]), m)); n += len(np.asarray(v).reshape(-1, 2))
    F, M = np.vstack(F), np.concatenate(M); fixed = (P % cell == 0).any(1); fixed[np.unique(F[np.isin(M, keep)])] = True
    xy, tri, mat = P.tolist(), F.tolist(), M.tolist(); at = [[] for _ in xy]
    for k, t in enumerate(tri):
        for c in t: at[c].append(k)
    area = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

    def rim(v):
        """The neighbours of a corner where the kind of ground changes, or None where the ground ends."""
        seen = {}
        for k in at[v]:
            for c in tri[k]:
                if c != v: seen.setdefault(c, []).append(mat[k])
        if any(len(s) != 2 for s in seen.values()): return None, None
        return seen, [c for c, s in seen.items() if s[0] != s[1]]

    work = [v for v in range(len(xy)) if not fixed[v] and at[v]]
    while work:
        again = set()
        for v in work:
            if not at[v]: continue
            seen, edge = rim(v)
            if seen is None or len(edge) not in (0, 2): continue
            if edge:                                    # on a border it may only move along that border
                a, b = xy[edge[0]], xy[edge[1]]; long = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** .5
                if long < 1 or abs(area(a, b, xy[v])) / long > (rough if {mat[k] for k in at[v]} <= SCANNED else wide): continue
            for to in sorted(edge or seen, key=lambda c: (xy[c][0] - xy[v][0]) ** 2 + (xy[c][1] - xy[v][1]) ** 2):
                new = [(k, [to if c == v else c for c in tri[k]]) for k in at[v] if to not in tri[k]]
                if len({c for k in at[to] for c in tri[k]} & set(seen)) != 3 or any(area(*(xy[c] for c in t)) <= 0 for _, t in new): continue      # two shared corners and `to` itself
                for k in at[v]:
                    if to in tri[k]:
                        for c in tri[k]:
                            if c != v: at[c].remove(k)
                        tri[k] = None
                for k, t in new: tri[k] = t; at[to].append(k)
                at[v] = []; again.update(c for c in seen if not fixed[c]); break
        work = sorted(again)
    out = {}
    for m in tris:
        t = np.array([t for t, k in zip(tri, mat) if t is not None and k == m], np.int64).reshape(-1, 3)
        if len(t): out[m] = ordered(P[t.reshape(-1)])
    return out


def ordered(c):
    """Corners numbered in the order in which the triangles use them: near triangles then have near numbers, which packs to half the size."""
    u, first, inv = np.unique(c, axis=0, return_index=True, return_inverse=True); o = np.argsort(first); r = np.empty(len(o), np.int64); r[o] = np.arange(len(o))
    return u[o].astype(np.uint16), r[inv.reshape(-1)].reshape(-1, 3).astype(np.uint16 if len(u) < 65536 else np.uint32)
