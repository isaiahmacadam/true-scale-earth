# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Covered moorings: rows of narrow roofs on posts over the water, with a boat under each. On the map such a row is one large outline,
which used to become a closed grey box. The laser scan shows every single roof: its ridge, its eaves, how wide and how long it is.
This tool writes them into cities/<city>/boathouses.json, for the model `boathouses` and for the boats of step 14.

usage: python pipeline/boathouses.py [city]     by hand, when the scan or the outlines in that file change ("of": first letters of the
map ids, which landmarks.json has to name too, so that no box is drawn; "drawn": outlines traced in the scan where the map is off)"""
import json, math
import numpy as np, scipy.ndimage as ndi, shapely
from common import *

R = .5                  # metres between two points of the scan
UP = 1.9                # metres above the water: roofs lie higher, docks lower


def upright(m, z):
    """The direction across the ridges: that in which the height changes most."""
    gy, gx = np.gradient(ndi.gaussian_filter(z, .8)); k = ndi.binary_erosion(m, iterations=3); k = k if k.sum() > 30 else m; x, y = gx[k], gy[k]; q = np.hypot(x, y) < .8; x, y = x[q], y[q]
    return .5 * math.atan2(2 * (x * y).sum(), (x * x - y * y).sum())


def bays(m, z):
    """One patch of roofs, u along the row, v along each roof. -> [(u from, u to, v from, v to, eaves, ridge)]. Where a dock parts it, it is two rows."""
    runs = []
    for c in m.T: e = np.flatnonzero(np.diff(np.r_[0, c.astype(np.int8), 0])); runs.append([(p, q) for p, q in zip(e[::2], e[1::2]) if (q - p) * R > 3.5])
    n = ndi.median_filter(np.array([len(r) for r in runs]), 7); e = [0, *(np.flatnonzero(np.diff(n)) + 1), len(n)]
    return [b for p, q in zip(e, e[1:]) if (q - p) * R > 2.4 for r in range(n[p]) for b in strip([c[r] if len(c) == n[p] else None for c in runs[p:q]], z, p)]


def strip(runs, z, a):
    """One row: runs has from and to for every half metre along it."""
    out, lo, hi = [], *[np.array([np.nan if r is None else r[k] for r in runs], float) for k in (0, 1)]; p = np.full(len(runs), np.nan)
    if np.isfinite(lo).sum() < 5: return out
    for i, r in enumerate(runs):
        if r and r[1] - r[0] > 5: p[i] = np.median(z[r[0] + 2:r[1] - 2, a + i])
    fill = lambda q: np.interp(np.arange(len(q)), np.flatnonzero(np.isfinite(q)), q[np.isfinite(q)]); lo, hi, p = ndi.median_filter(fill(lo), 5), ndi.median_filter(fill(hi), 5), fill(p); s = ndi.gaussian_filter1d(p, .7)
    # an eaves between two roofs is a valley, or the place where the row steps up or back
    cut = {0, len(p)}; jump = np.abs(np.diff(lo)) + np.abs(np.diff(hi)) > 3
    for i in range(1, len(s) - 1):
        r = int(1.4 / R); w = s[max(0, i - r):i + r + 1]
        if s[i] <= w.min() + 1e-6 and min(s[max(0, i - 8):i + 1].max(), s[i:i + 9].max()) - s[i] > .1: cut.add(i)
    for i in np.flatnonzero(jump): cut.add(int(i) + 1)
    c = [0]
    for i in sorted(cut)[1:]:                            # two cuts in one place are one
        if (i - c[-1]) * R < 2.6:
            if i == len(p) and len(c) > 1: c[-1] = i
            continue
        c.append(i)
    if c[-1] != len(p): c[-1] = len(p)
    for i, j in zip(c, c[1:]):
        w = p[i:j]; k = slice(i + max(1, (j - i) // 4), max(j - (j - i) // 4, i + 2)); ridge = float(np.max(s[i:j])); eaves = float(min(np.mean(w[:2]), np.mean(w[-2:]))); out.append((float(a + i) * R, float(a + j) * R, float(np.median(lo[k])) * R, float(np.median(hi[k])) * R, min(eaves, ridge - .25), ridge))
    return out


def rows(outline, scan, more=1.5):
    b = outline.buffer(12).bounds; i0, j0, i1, j1 = [int((q + o) / R) for q, o in zip(b, (OX - X0, OY - Y0, OX - X0, OY - Y0))]; z = np.asarray(scan[j0:j1, i0:i1], np.float32); gap, (j, i) = ndi.distance_transform_edt(np.isnan(z), return_indices=True); full = np.where(gap < 1.2, z[j, i], 0)      # open water gives no answer at all
    low = z[z < 1.4]; water = float(np.percentile(low, 20)) if len(low) else 0.; full = ndi.median_filter(full - water, 3); X, Y = np.meshgrid(np.arange(i0, i1) * R + R / 2 + X0 - OX, np.arange(j0, j1) * R + R / 2 + Y0 - OY)
    m = (full > UP) & (full < 13) & shapely.contains_xy(outline.buffer(more), X, Y); t = upright(m, full); c, n = math.cos(t), math.sin(t); cx, cy = outline.centroid.x, outline.centroid.y
    # the same picture, turned so that the row lies along u
    h = int(math.hypot(b[2] - b[0], b[3] - b[1]) / 2 / R) + 2; U, V = np.meshgrid(np.arange(-h, h) * R, np.arange(-h, h) * R); x, y = cx + U * c - V * n, cy + U * n + V * c; at = [(y - (j0 * R + Y0 - OY)) / R - .5, (x - (i0 * R + X0 - OX)) / R - .5]
    q = ndi.map_coordinates(full, at, order=1, cval=0); k = ndi.binary_opening(ndi.map_coordinates(m.astype(np.float32), at, order=1) > .5, np.ones((3, 3))); k = ndi.binary_opening(k, np.ones((5, 1)))      # a dock between two rows
    lab, count = ndi.label(k); out = []
    for r in range(1, count + 1):
        if (lab == r).sum() * R * R < 25: continue
        for u0, u1, v0, v1, e, g in bays(lab == r, q):
            u, v = (u0 + u1) / 2 - h * R, (v0 + v1) / 2 - h * R
            if v1 - v0 > 3.5: out.append([round(cx + u * c - v * n, 2), round(cy + u * n + v * c, 2), round(u1 - u0, 2), round(v1 - v0, 2), round(max(e, 1.9), 2), round(g, 2)])
    return t % math.pi, out


if __name__ == "__main__":
    file = ROOT / "cities" / CITY / "boathouses.json"; L = json.loads(file.read_text()); scan = np.load(CACHE / "dsm_raw.npy", mmap_mode="r"); land = {r["id"][:8]: r["geometry"] for r in layer("building") if r["id"][:8] in L["of"]}; out = []
    for i in L["of"]: t, b = rows(land[i], scan); out.append(dict(of=i, a=round(t, 4), b=b)); print(i, "direction", round(math.degrees(t)), "roofs", len(b), "widths", [q[2] for q in b][:14], "long", sorted({round(q[3]) for q in b}))
    for n, line in enumerate(L.get("drawn", [])): t, b = rows(shapely.Polygon(line), scan, 0); out.append(dict(of=n, a=round(t, 4), b=b)); print("drawn", n, "direction", round(math.degrees(t)), "roofs", len(b), "widths", [q[2] for q in b][:14], "long", sorted({round(q[3]) for q in b}))
    lines = lambda name, items: f' "{name}": [\n' + ",\n".join("  " + json.dumps(r, separators=(",", ":")) for r in items) + "\n ]"
    file.write_text('{\n "_help": ' + json.dumps(L["_help"], ensure_ascii=False) + ',\n "of": ' + json.dumps(L["of"]) + ",\n" + ",\n".join([lines("drawn", L.get("drawn", [])), lines("rows", out)]) + "\n}\n"); print("roofs", sum(len(r["b"]) for r in out))
