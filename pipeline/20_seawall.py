# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The granite wall along the seawall path and the line between riders and walkers, for src/world/seawall.js. The path itself and the
rock beside it are part of the ground (09_pack.py). Run after 18_beaches, with the rock from 06 and the packed terrain and tiles."""
import importlib, pickle, subprocess
import numpy as np
from common import *
import planks, promenade, shore


def levels(points):
    data = json.dumps(points.tolist())
    result = subprocess.run(["node", str(ROOT / "tools/seawall-levels.mjs"), str(OUT)], input=data, stdout=subprocess.PIPE, check=True, text=True)
    return np.array(json.loads(result.stdout), float)


if __name__ == "__main__":
    write = importlib.import_module("tiles").write; G = pickle.load(open(CACHE / "ground.pkl", "rb")); rows = promenade.profile(sea=G["sea"], roads=G["final"]["road"]); runs, line = promenade.wall(G, rows, planks.gates(), levels), promenade.divider(rows)
    cm = lambda v: np.round(np.asarray(v) * 100).astype(np.int32); step = lambda c: np.diff(cm(c), axis=0, prepend=cm(c)[:1]).astype(np.int16)
    join = lambda l, t, n=None: np.concatenate(l).astype(t) if l else np.zeros(0 if n is None else (0, n), t)
    write("seawall.bin", dict(n=np.array([len(r[0]) for r in runs], np.uint16), at=join([cm(r[0][0]) for r in runs], np.int32), d=join([step(r[0]) for r in runs], np.int16, 2).T, path=join([cm(r[1]) for r in runs], np.int16), foot=join([cm(r[2]) for r in runs], np.int16), cap=join([cm(r[3]) for r in runs], np.int16),
        ln=np.array([len(r[0]) for r in line], np.uint16), lk=np.array([r[2] for r in line], np.uint8), lat=join([cm(r[0][0]) for r in line], np.int32), ld=join([step(r[0]) for r in line], np.int16, 2).T, lz=join([cm(r[1]) for r in line], np.int16)), dict(source="federal laser scan of August 2018, OpenStreetMap"))
