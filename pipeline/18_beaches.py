# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Where the beaches are, for the waves, the wet sand, the clear shallows and the grass along their edge (src/world/shore.js).

Runs last and reads only what 09_pack.py wrote, so it needs no raw data and takes two minutes. Before anything else it
lays the paths level across (camber.py) and closes the open edges between land and shore (seams.py). The water's edge comes from the
one-metre heights of the shore (`fore`) and the ground, never from the coarse ground alone: that breaks off at the map's
shoreline, metres before the sand ends. How the bottom falls away is in cities/<city>/beaches.json, with its source."""
import gzip, json, struct
import numpy as np
from scipy import ndimage as ndi
from common import CITY, OUT, ROOT
import camber, container, seams

CELL, SEAWARD, INLAND, EDGE = 4, 64, 16, 8                      # m: a cell of the map; how far it tells the distance to the water's edge, out and in; and to the lawn
LEAST, LONG = 700, 45                                           # m2 of dry sand and m of water's edge that make a beach
CRUMBS = 12                                                     # m: a crumb of lawn this near a beach is a mistake of the map
SAND_MAT, GREEN = 4, (2, 9, 10, 8)
SPEC = ROOT / "cities" / CITY / "beaches.json"; SPEC = json.loads(SPEC.read_text()) if SPEC.exists() else {"beaches": [], "slope": .07}
MAN = json.loads((OUT / "city.json").read_text()); SEA = MAN["seaLevel"]; E0, N0, E1, N1 = MAN["extent"]; NX, NY = E1 - E0, N1 - N0


def read(path):
    return container.unpack(path.read_bytes())


def ground():
    """The land as the game draws it, one height per metre (Terrain.ground in src/city/terrain.js), a kerb higher."""
    m, d = read(OUT / "terrain.bin"); w, h, n = m["w"], m["h"], m["w"] * m["h"]; e = d["ground"][:n].astype(np.int64) | d["ground"][n:2 * n].astype(np.int64) << 8; e = (e >> 1) ^ -(e & 1)
    q = np.cumsum(np.cumsum(e.reshape(h, w), axis=0), axis=1) & 65535; z = (q / 100 - 20).astype(np.float32); f = z; out = np.empty((NY, NX), np.float32)
    def line(k, m):
        f = np.clip((np.arange(k) + .5) / m, 1, k // m - .001); i = f.astype(int); u = (f - i).astype(np.float32); return i, (1 - u) ** 2 / 2, 1 - (1 - u) ** 2 / 2 - u * u / 2, u * u / 2
    j, a, b, c = line(NY, m["cell"]); rows = f[j - 1] * a[:, None] + f[j] * b[:, None] + f[np.minimum(j + 1, h - 1)] * c[:, None]; i, a, b, c = line(NX, m["cell"])
    out[:] = rows[:, i - 1] * a + rows[:, i] * b + rows[:, np.minimum(i + 1, w - 1)] * c
    bits = d["water"].reshape(m["rh"], -1)              # the heights run on a little past the shore; this says where the water begins
    out[np.unpackbits(bits, axis=1)[:NY, :NX] > 0] = SEA - 1.35; return out + .15


def surfaces():
    """What covers each square metre (255: nothing) and the shore's own heights, put together from the tiles."""
    mat, fore = np.full((NY, NX), 255, np.uint8), np.zeros((NY, NX), np.uint16); T = MAN["tile"]
    all_ = {(t[0], t[1]): read(OUT / f"tiles/{t[0]}_{t[1]}.bin")[1] for t in MAN["tiles"]}; sandy = {k for k, d in all_.items() if (d["fore"].size or (d["gmat"] == SAND_MAT).any() or (d["cells"] == SAND_MAT).any())}
    for (i, j), d in all_.items():
        if not any((i + a, j + b) in sandy for a in (-1, 0, 1) for b in (-1, 0, 1)): continue
        x0, y0 = MAN["grid"][0] + i * T - E0, MAN["grid"][1] + j * T - N0; at = (slice(y0, y0 + T), slice(x0, x0 + T))
        if d["fore"].size: fore[at] = (np.cumsum(d["fore"].reshape(T + 1, T + 1).astype(np.int32), axis=1) & 65535)[:T, :T]
        m = np.repeat(np.repeat(d["cells"].reshape(T // 8, T // 8), 8, 0), 8, 1).copy(); v0 = i0 = 0
        for kind, n, k in zip(d["gmat"], d["gnv"], d["gni"]):
            v = d["gv"][v0:v0 + n * 2].reshape(-1, 2) / 100; t = d["gi"][i0:i0 + k].reshape(-1, 3); v0 += n * 2; i0 += k
            if kind != SAND_MAT and kind not in GREEN and kind not in (3, 6, 7, 11): continue
            for q in v[t]:
                (ax, ay), (bx, by), (cx, cy) = q; w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); a0, b0 = np.maximum(np.floor(q.min(0)).astype(int), 0); a1, b1 = np.minimum(np.ceil(q.max(0)).astype(int), T)
                if abs(w) < 1e-6 or a1 <= a0 or b1 <= b0: continue
                X, Y = np.meshgrid(np.arange(a0, a1) + .5, np.arange(b0, b1) + .5); u = ((bx - X) * (cy - Y) - (cx - X) * (by - Y)) / w; s = ((cx - X) * (ay - Y) - (ax - X) * (cy - Y)) / w
                m[b0:b1, a0:a1][(u >= -1e-6) & (s >= -1e-6) & (u + s <= 1 + 1e-6)] = kind
        mat[at] = m
    return mat, fore


def wall(edge, out):
    """The line along the edge of a path, from marked square metres, as points 2 m apart. `out`: how near the water each place is."""
    p = np.argwhere(edge).astype(float); c = p - p.mean(0); u = np.linalg.eigh(c.T @ c)[1][:, 1]; t = np.round(c @ u / 2).astype(int); line = {}
    for k in np.unique(t): q = p[t == k]; o = out[tuple(q.astype(int).T)]; line[k] = q[o > o.max() - 1.5].mean(0) + .5
    ks = np.array(sorted(line)); v = np.array([line[k] for k in ks]); runs = np.split(np.arange(len(ks)), np.flatnonzero((np.diff(ks) > 2) | (np.hypot(*np.diff(v, axis=0).T) > 5)) + 1)
    return [np.column_stack([ndi.gaussian_filter1d(v[r, a], 2.5, mode="nearest") for a in (0, 1)]) for r in runs if len(r) > 4]


def main():
    low = camber.lay(OUT, MAN, read, ground(), seams.pack); seams.close_all(OUT, MAN, read, low, seams.pack); mat, fore = surfaces(); own = (fore > 0) & (fore & 2048 == 0); z = np.where(own, (fore & 1023) / 100 - 1, low); sand = (mat == SAND_MAT) | own & (fore & 1024 > 0)
    wet = (z < SEA) & (fore & 2048 == 0) & ((mat == 255) | own | (mat == SAND_MAT)); sea = np.zeros_like(wet); lab, _ = ndi.label(wet); size = np.bincount(lab.ravel()); size[0] = 0; sea = (size > 20000)[lab]      # the sea, not a pit in the ground
    shore = ~sea & ndi.binary_dilation(sea); high = sand & ~sea & (z < SEA + 6); lab, n = ndi.label(ndi.binary_closing(high, iterations=2) & ~sea, np.ones((3, 3)))
    area, edge = np.bincount(lab.ravel(), minlength=n + 1), np.bincount(lab[shore & high], minlength=n + 1); good = (area >= LEAST) & (edge >= LONG); good[0] = False; beach = good[lab] & high; print("\n".join(f"  {int(E0 + c[1])}, {int(N0 + c[0])}: {int(area[k])} m2 of dry sand, {int(edge[k])} m of edge" for k, c in zip(np.flatnonzero(good), ndi.center_of_mass(beach, lab, np.flatnonzero(good))))); print("beaches", int(good.sum()), "with", int((shore & beach).sum()), "m of water's edge")
    if not beach.any(): return      # a town without a sea
    (j0, i0), (j1, i1) = (f(np.argwhere(beach), 0) for f in (np.min, np.max)); cut = (slice(max(j0 - 120, 0), j1 + 120), slice(max(i0 - 120, 0), i1 + 120)); X0, Y0 = E0 + cut[1].start, N0 + cut[0].start; mat, own, z, sand, sea, shore, high, beach = (a[cut] for a in (mat, own, z, sand, sea, shore, high, beach))
    # a beach ends little by little where rock takes over
    a, b = shore.astype(np.float32), (shore & beach).astype(np.float32); much = ndi.gaussian_filter(b, 7) / np.maximum(ndi.gaussian_filter(a, 7), 1e-4); t = np.clip((much - .25) / .5, 0, 1); much = t * t * (3 - 2 * t)
    far, near = ndi.distance_transform_edt(~shore, return_indices=True); far = np.where(sea, far, -far); much = much[tuple(near)] * (far < SEAWARD + 8) * (far > -45)
    slope = np.full(z.shape, SPEC["slope"], np.float32)
    for s in SPEC["beaches"]:
        r, x, y = s["reach"], s["at"][0] - X0, s["at"][1] - Y0; w = (slice(max(y - r, 0), max(y + r, 0)), slice(max(x - r, 0), max(x + r, 0))); jj, ii = np.ogrid[w]; q = slope[w]; q[np.hypot(ii - x, jj - y)[:q.shape[0], :q.shape[1]] < r] = s["slope"]
    slope = ndi.uniform_filter(slope, 41); deep = np.maximum(far, 0) * slope[tuple(near)]
    # how far the sand reaches towards the lawn: positive on the sand
    green = np.isin(mat, GREEN) & ~own; lab, _ = ndi.label(green); green &= np.bincount(lab.ravel())[lab] > 60      # a crumb of lawn on the beach is a mistake of the map
    walls = []; path = np.isin(mat, (3, 6, 7)) & ~own
    for s in SPEC.get("walls", []):                       # sand reaches up to the wall there, whatever the map says about the last metres
        r, x, y = s["reach"], s["at"][0] - X0, s["at"][1] - Y0; jj, ii = np.ogrid[:z.shape[0], :z.shape[1]]; here = np.hypot(ii - x, jj - y) < r; sandy = mat == SAND_MAT; d, at = ndi.distance_transform_edt(~(path & here), return_indices=True)
        strip = green & here & (ndi.distance_transform_edt(~sandy) < 8) & (d < 12) & (far > far[tuple(at)]); green &= ~strip; walls += wall(path & here & ndi.binary_dilation(strip | sandy), far)
    # only beside a beach: a strip of grass along a street is no larger, and it stays grass
    crumb = np.isin(mat, GREEN) & ~own & ~green & (ndi.distance_transform_edt(~beach) < CRUMBS)
    keep = beach | ((mat == SAND_MAT) | crumb) & (z < SEA + 8); lawn = np.where(keep, ndi.distance_transform_edt(~green), -ndi.distance_transform_edt(~keep)).astype(np.float32)
    lawn = np.where(keep, lawn - .5, lawn + .5); lawn[sea] = EDGE      # no grass where the sand meets the water
    # sand and beach grass reach into the lawn that touches the sand, not across a path into the one behind it
    lab, _ = ndi.label(np.isin(mat, GREEN) & ~own); touch = np.unique(lab[ndi.binary_dilation(keep, iterations=2)]); lawn[~keep & (lab > 0) & ~np.isin(lab, touch) & (lawn > -4)] = -4
    use = np.argwhere(much > .02); (j0, i0), (j1, i1) = use.min(0) // CELL * CELL - 16, use.max(0) // CELL * CELL + 16; j0, i0 = max(j0, 0), max(i0, 0); w, h = (i1 - i0) // CELL + 1, (j1 - j0) // CELL + 1
    jj, ii = np.minimum(j0 + np.arange(h) * CELL, z.shape[0] - 1), np.minimum(i0 + np.arange(w) * CELL, z.shape[1] - 1); pick = lambda a: a[np.ix_(jj, ii)]
    q = lambda a, lo, hi: np.clip(np.round((pick(a) - lo) / (hi - lo) * 255), 0, 255).astype(np.uint8); on = pick(ndi.maximum_filter(much, 9)) > .01
    R, G, B, A = q(much, 0, 1), q(far, -INLAND, SEAWARD), q(deep, 0, 5), q(lawn, -EDGE, EDGE); G[~on] = 255; B[~on] = 255; A[pick(ndi.minimum_filter(np.abs(lawn), 9)) > EDGE] = 0; A[(A == 0) & (pick(keep))] = 255
    # points along the water's edge, every 6 m or so, for the sound of the waves
    p = np.argwhere(shore & (much > .3)); keep_ = {}; [keep_.setdefault((y // 6, x // 6), (x + X0, y + Y0, round(float(much[y, x]) * 100))) for y, x in p]; line = np.array(list(keep_.values()), np.int16).reshape(-1, 3)
    stone = np.array([q for w_ in walls for q in [*((w_[:, ::-1] + (X0, Y0)) * 5).round().tolist(), (-32768, 0)]], np.int16).reshape(-1, 2); print("walls", [len(w_) * 2 for w_ in walls], "m")
    head, blob = {"meta": {"w": int(w), "h": int(h), "cell": CELL, "x": int(i0 + X0), "y": int(j0 + Y0), "seaward": SEAWARD, "inland": INLAND, "edge": EDGE, "deep": 5}, "arrays": {}}, bytearray()
    for k, v in dict(beach=R, far=np.diff(G.astype(np.int16), axis=1, prepend=0).astype(np.uint8), deep=np.diff(B.astype(np.int16), axis=1, prepend=0).astype(np.uint8), lawn=np.diff(A.astype(np.int16), axis=1, prepend=0).astype(np.uint8), line=line, wall=stone).items():
        v = np.ascontiguousarray(v); blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [v.dtype.name, len(blob), int(v.size)]; blob += v.tobytes()
    s = json.dumps(head, separators=(",", ":")).encode(); s += b" " * (-(len(s) + 4) % 4); f = OUT / "beaches.bin"; f.write_bytes(gzip.compress(struct.pack("<I", len(s)) + s + bytes(blob), 9, mtime=0)); print("beaches.bin", w, "x", h, f.stat().st_size // 1024, "KB,", len(line), "points")


if __name__ == "__main__": main()
