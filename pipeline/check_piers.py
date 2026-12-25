# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Piers on piles whose edges don't lie where the laser scan has them, and piers without a way to the land.

usage: python pipeline/check_piers.py        after pipeline/gangways.py, needs steps 01 to 05 and dsm_raw.npy; changes nothing, takes a few seconds"""
import json
import numpy as np, shapely
import common, planks
from common import *


def main(off=1.2, apart=.6):
    d = ROOT / "cities" / CITY / "models"; piers = [(shapely.make_valid(shapely.Polygon(p)), z) for z, p in json.loads((d / "wharves.json").read_text())["wharves"]]
    G = np.load(CACHE / "ground.pkl", allow_pickle=True); land = shapely.union_all([shapely.make_valid(g) for g in G["final"].values()], grid_size=.01); wrong = 0
    ways = [shapely.LineString([w[:2], w[2:4]]) for w in json.loads((d / "gangways.json").read_text())["ways"]]; mine = common.built()
    for (g, z), (q, _) in zip(piers, planks.surveyed(piers, land)):
        x, y = (round(v) for v in g.centroid.coords[0]); wide = shapely.get_parts(q.symmetric_difference(g).difference(mine)); far = sum(p.buffer(-off / 2).buffer(off / 2).area for p in wide)
        if far > 6: wrong += 1; print(f"{x}, {y}: {far:.0f} m2 between its edge and the one in the scan")
    left = [g for g, _ in piers]; on = [g for g in left if g.distance(land) < apart or g.distance(mine) < apart or any(g.distance(w) < apart for w in ways)]; left = [g for g in left if g not in on]
    while more := [g for g in left if any(g.distance(o) < apart for o in on)]: on += more; left = [g for g in left if g not in more]
    for g in left: print("no way to the land:", *(round(v) for v in g.centroid.coords[0]), f"{g.area:.0f} m2, {g.distance(land):.1f} m from it")
    print(len(piers), "piers,", wrong, "with a wrong edge,", len(left), "without a way to the land")


if __name__ == "__main__": main()
