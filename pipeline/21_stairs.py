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


def main():
    own = ROOT / "cities" / CITY / "stairs.json"; own = json.loads(own.read_text()) if own.exists() else {}
    man = json.loads((OUT / "city.json").read_text()); full = {(t[0], t[1]) for t in man["tiles"] if t[2] + t[3]}; gx, gy = man["grid"]; size = man["tile"]
    walks = CACHE / "hand.json"; built_ = [p for p in (Polygon([q[:2] for q in t]) for t in json.loads(walks.read_text())) if p.area > .01] if walks.exists() else []; mine = STRtree(built_)
    if not built_: print("hand.json is missing: run node tools/built.mjs first")
    houses = [r["geometry"] for r in layer("building")]; inside = STRtree(houses)
    soft = STRtree([r["geometry"] for r in layer("land_use") if r["class"] in SOFT and r["geometry"].geom_type.endswith("Polygon")])
    raw = CACHE / "dsm_raw.npy"; raw = np.load(raw, mmap_mode="r") if raw.exists() else None; found = 0
    out, seen, left = [], set(), dict(twice=0, air=0, houses=0, models=0, edge=0)
    air = [g for r in layer("segment") if r["subtype"] == "road" and r["class"] != "steps" for k, g in split(r) if k == "bridge"]; above = STRtree(air)
    flights = [r["geometry"] for r in layer("segment") if r["class"] == "steps"]; near = STRtree(flights)
    for r in layer("segment"):
        if r["subtype"] != "road" or r["class"] != "steps": continue
        ln = r["geometry"]; key = tuple(sorted((tuple(np.round(ln.coords[0], 0)), tuple(np.round(ln.coords[-1], 0)))))
        if key in seen: left["twice"] += 1; continue
        seen.add(key); m = ln.interpolate(.5, normalized=True)
        if (int((m.x - gx) // size), int((m.y - gy) // size)) not in full: left["edge"] += 1; continue
        if any(k != "ground" for k, _ in split(r)) or flagged(r, "is_indoor") or any(v["value"] for v in r["level_rules"] or []) or len(above.query(ln.boundary.buffer(1), "intersects")): left["air"] += 1; continue
        if len(inside.query(m, "within")): left["houses"] += 1; continue
        if len(mine.query(ln.buffer(.8), "intersects")): left["models"] += 1; continue
        stuff = (r["road_surface"] or [{}])[0].get("value"); green = len(soft.query(m, "within")) > 0; kind = STONE if stuff == "paving_stones" else WOOD if stuff in ("unpaved", "dirt", "gravel") else CONCRETE
        wide = (r["width_rules"] or [{}])[0].get("value") or (1.8 if green else 2.4)
        if not green and not r["width_rules"] and raw is not None and (m_ := measure(ln, raw, [flights[k] for k in near.query(ln.buffer(20))])) and max(m_) < 10: l_, r_ = m_; wide = max(1.8, l_ + r_); ln = ln.offset_curve((l_ - r_) / 2) if abs(l_ - r_) > .4 else ln; found += 1
        for w in own.get("wide", []):
            if m.distance(Point(w["at"])) < 6: wide = w.get("width", wide); kind = w.get("kind", kind); ln = LineString(w["line"]) if "line" in w else ln
        out.append([kind, round(wide, 1)] + [round(v, 1) for p in ln.simplify(.15).coords for v in p[:2]])
    out.sort(key=lambda f: (round(f[2] / 60), f[3])); f = ROOT / "cities" / CITY / "models" / "outdoor-stairs.json"
    up = CACHE / "flights.json"; up = [[CONCRETE, 2.4] + r for r in json.loads(up.read_text())] if up.exists() else []      # from a walkway in the air: step 05 found their two heights, and draws the slab below the steps unless they begin below a deck
    ramps = CACHE / "ramps.json"; ramps = json.loads(ramps.read_text()) if ramps.exists() else []      # folded ramps, worked out in zigzag.py
    f.write_text('{"source":"lines from OpenStreetMap through Overture, heights from the federal laser scan, widths mostly guessed","flights":\n[' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in out) + '],\n"up":\n[' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in up) + '],\n"ramps":\n[' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in ramps) + "]}\n"); print(f"{len(out)} flights and {len(up)} up to a walkway, {len(ramps)} folded ramps, {f.stat().st_size / 1e3:.0f} KB. Width measured for {found}. Left out: {left}")


if __name__ == "__main__": main()
