# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Outdoor stairs. The map knows them as lines, the ground of the game makes slopes of them. This lists the flights that nothing else draws.

usage: python pipeline/21_stairs.py        writes cities/<city>/models/outdoor-stairs.json, which src/world/stairs.js builds step by step

Facts: where a flight begins and ends (OpenStreetMap, through Overture) and, when the game runs, the height of the ground along it (laser scan).
The width comes from the scan where the ground beside the line climbs along with it, from the map, or from `wide` in
cities/<city>/stairs.json. Guesses: the width in parks and wherever the scan saw too little, and the material. Left out: stairs inside, below or on top of
buildings, and those where a hand-made model has its own. Needs steps 01 and 02 and tools/built.mjs."""
import json
import numpy as np, shapely
from shapely import LineString, Point, Polygon, STRtree
from common import *
import flights, shore

CONCRETE, STONE, WOOD = range(3)                                # as KINDS in src/world/stairs.js
SOFT = ("park", "forest", "wood", "garden", "nature_reserve", "beach", "dog_park")


def measure(ln, raw, others):
    """How far the steps reach to the left and to the right, from the laser scan: as long as the ground beside the line climbs along with it.
    Railings and people may stand in between, and a flight beside it gets its half. 10 m to one side means that it is an open slope. None where the scan saw too little of the flight."""
    n = int(ln.length / .5); d = [ln.interpolate(ln.length * (k + .5) / n) for k in range(n)] if n > 2 else []
    if not d: return None
    a, b = np.array(ln.coords[0][:2]), np.array(ln.coords[-1][:2]); w = (b - a) / max(np.hypot(*(b - a)), .1); left = np.array([-w[1], w[0]])
    def row(u):
        c = np.array([[p.x, p.y] for p in d]) + left * u; i, j = ((c[:, 1] + OY - Y0) / RES).astype(int), ((c[:, 0] + OX - X0) / RES).astype(int); ok = (i >= 0) & (i < H) & (j >= 0) & (j < W); z = np.full(len(d), np.nan); z[ok] = raw[i[ok], j[ok]]; z[z < .1] = np.nan; return z
    mid = np.array([row(u) for u in (-.5, 0, .5)]); seen = ~np.isnan(mid); z = np.where(seen.any(0), np.nanmin(np.where(seen, mid, 99), axis=0), np.nan)
    if np.isnan(z).mean() > .4 or np.nanmax(z) - np.nanmin(z) < .5: return None
    def reach(way):
        far, miss = .5, 0
        for k in range(2, 21):
            v = row(way * k * RES) - z; v = v[~np.isnan(v)]; same = len(v) and (np.abs(v) < .2).mean() > .55
            if same: far, miss = k * RES, 0
            elif (miss := miss + 1) > 2: break
        return far
    room = [10., 10.]
    for o in others:                                            # `others` run beside this one, not on from its end
        c = np.array(o.interpolate(.5, normalized=True).coords[0]) - a; along, side = c @ w, c @ left
        if o is not ln and 0 < along < ln.length and .6 < abs(side) < 20: q = int(side < 0); room[q] = min(room[q], abs(side) / 2)
    return tuple(min(reach(k), q) for k, q in zip((1, -1), room))


def raised(rows):
    """A flight supported by a walkway returned to grade in 09 has no raised slab left."""
    import pickle, brims
    ground = CACHE / "ground.pkl"
    if not rows or not ground.exists(): return rows
    with ground.open("rb") as f: lost = brims.unlanded(pickle.load(f))
    if lost.is_empty: return rows
    # Flight ends are rounded to the nearest decimetre. One end may lie just off the slab.
    margin = lost.buffer(.1)
    return [r for r in rows if r[0] or not (margin.covers(Point(r[3:5])) and margin.covers(Point(r[-2:])))]


def main():
    own = ROOT / "cities" / CITY / "stairs.json"; own = json.loads(own.read_text()) if own.exists() else {}
    soft = STRtree([r["geometry"] for r in layer("land_use") if r["class"] in SOFT and r["geometry"].geom_type.endswith("Polygon")])
    raw = CACHE / "dsm_raw.npy"; raw = np.load(raw, mmap_mode="r") if raw.exists() else None; found = 0
    out, down, left = [], [], dict.fromkeys(flights.LEFT, 0); seg = layer("segment"); shoreward = {q[4]["id"]: q for q in shore.down()}
    steps = [r["geometry"] for r in seg if r["class"] == "steps"]; near = STRtree(steps)
    for r, why in flights.of_the_map(seg):
        if why: left[why] += 1; continue
        ln = r["geometry"]; m = ln.interpolate(.5, normalized=True)
        stuff = (r["road_surface"] or [{}])[0].get("value"); green = len(soft.query(m, "within")) > 0; kind = STONE if stuff == "paving_stones" else WOOD if stuff in ("unpaved", "dirt", "gravel") else CONCRETE
        wide = (r["width_rules"] or [{}])[0].get("value") or (1.8 if green else 2.4)
        if not green and not r["width_rules"] and raw is not None and (m_ := measure(ln, raw, [steps[k] for k in near.query(ln.buffer(20))])) and max(m_) < 10: l_, r_ = m_; wide = max(1.8, l_ + r_); ln = ln.offset_curve((l_ - r_) / 2) if abs(l_ - r_) > .4 else ln; found += 1
        if r["id"] in shoreward: l_, wide, *z = shoreward[r["id"]][:4]; down.append([kind, wide, 3, *z] + [v for p in l_.coords for v in p[:2]]); continue      # rounded already, see descents() in shore.py
        for w in own.get("wide", []):
            if m.distance(Point(w["at"])) < 6: wide = w.get("width", wide); kind = w.get("kind", kind); ln = LineString(w["line"]) if "line" in w else ln
        out.append([kind, round(wide, 1)] + [round(v, 1) for p in ln.simplify(.15).coords for v in p[:2]])
    out.sort(key=lambda f: (round(f[2] / 60), f[3])); f = ROOT / "cities" / CITY / "models" / "outdoor-stairs.json"
    up = CACHE / "flights.json"; up = [[CONCRETE, 2.4] + r for r in raised(json.loads(up.read_text()))] if up.exists() else []; up += down      # from a walkway in the air: step 05 found their two heights, and draws the slab below the steps unless they begin below a deck
    ramps = CACHE / "ramps.json"; ramps = json.loads(ramps.read_text()) if ramps.exists() else []      # folded ramps, worked out in zigzag.py
    f.write_text('{"source":"lines from OpenStreetMap through Overture, heights from the federal laser scan, widths mostly guessed","flights":\n[' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in out) + '],\n"up":\n[' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in up) + '],\n"ramps":\n[' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in ramps) + "]}\n"); print(f"{len(out)} flights, {len(up) - len(down)} up to a walkway, {len(down)} down to the shore, {len(ramps)} folded ramps, {f.stat().st_size / 1e3:.0f} KB. Width measured for {found}. Left out: {left}")


if __name__ == "__main__": main()
