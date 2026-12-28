# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Trees on a roof garden or a plaza above a garage that stand there as blocks with windows. The rule that tells them from rooms is leaves() in
pipeline/pieces.py, the signs come from the scan. It also lists what step 04 took off as trees, the ones that look most like a roof first: large, and at
one height. Look at those in a photo from above. A roof among them means that the rule is wrong there.

usage: CITY=<city> python pipeline/check_treetops.py [most]      after step 04, stops with an error if there are more than `most`"""
import importlib, sys
import shapely
from shapely.geometry import Polygon
from common import *
from pieces import leaves


def main():
    step = importlib.import_module("04_buildings"); out = []; count = 0
    for m in json.loads((CACHE / "buildings.json").read_text()):
        if m["src"] != "lidar" or m["gable"]: continue
        parts = [(Polygon(q["o"], q["i"]).buffer(0), *q["z"]) for q in m["prisms"]]
        while True:                                          # crowns lie in layers: whatever stands on one that goes is gone too
            bare = [q for q in parts if q[1] > m["base"] + 1 and not any(o is not q and o[1] >= q[2] - .1 and o[0].intersection(q[0]).area > 4 for o in parts)]; count += len(bare)
            off = [q for q in bare if leaves(q[0], step.heights_in, step.holes_in, q[1] - m["front"], q[2] - q[1], step.steps_in)]
            if not off: break
            parts = [q for q in parts if not any(q is o for o in off)]; out += [(round(q[0].area), round(q[0].centroid.x), round(q[0].centroid.y), m["id"][:8], m["name"]) for q in off]
    out.sort(key=lambda q: -q[0]); print(f"{len(out)} treetops drawn as rooms, on {len({q[3] for q in out})} buildings, {sum(q[0] for q in out)} m2")
    f = CACHE / "treetops.json"; off = json.loads(f.read_text()) if f.exists() else []; off.sort(key=lambda q: -q["even"] * min(q["area"], 60) ** .25)
    print(f"{len(off)} parts of {len({q['id'] for q in off})} buildings were taken off as trees, {sum(q['area'] for q in off):.0f} m2. The most roof-like:")
    for q in off[:20]: c = Polygon(q["o"]).centroid; print(f"  {q['area']:.0f} m2 at {c.x:.0f}, {c.y:.0f}, {q['z'][0]:.1f} to {q['z'][1]:.1f} m: {q['even']:.0%} at one height, {q['echoes']:.0%} with several echoes, steps of {q['steps']:.2f} m, {q['id'][:8]} {q['name'] or ''}")
    print("Still standing:")
    for q in out[:40]: print("  %d m2 at %d, %d: %s %s" % q)
    return len(out)


if __name__ == "__main__":
    n = main()
    if len(sys.argv) > 1 and n > int(sys.argv[1]): sys.exit(f"at most {sys.argv[1]}")
