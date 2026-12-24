#!/usr/bin/env python3
# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""No tree, lamp or bench inside a building or up through a raised road. The map and the city's lists don't know the hand-made models, and a mapped trunk is often a
metre or two off. tools/check-inside.mjs looks at every tile and every model as the game draws them; what stands in a wall or under a roof moves to
the nearest free ground, a crown that reaches through a wall or the barrier of a bridge is trimmed, a tree below a bridge stays lower than it, and what has no room is left out. Runs last, after step 22, and can run again."""
import json
import os
import subprocess

import numpy as np

from common import CACHE, CITY, ROOT
from tiles import read, write


def mend(a, fix):
    """One tile with its repairs: number of the tree or thing -> new place in metres from the corner of the tile (and width, and height if it has to be lower), or None."""
    a = {k: v.copy() for k, v in a.items()}
    for (xy, own), rows in ((("txy", ("th", "tr", "tk", "ts")), fix["trees"]), (("oxy", ("ok", "oa")), fix["things"])):
        p, stay = a[xy].reshape(-1, 2), np.ones(len(a[own[0]]), bool)
        for n, to in rows:
            if to is None: stay[n] = False; continue
            p[n] = np.round(np.array(to[:2]) * 50).astype(p.dtype)
            if len(to) > 2: a["tr"][n] = int(to[2] * 20)
            if len(to) > 3: a["th"][n] = int(to[3] * 10)
        a[xy] = p[stay].reshape(-1)
        for k in own: a[k] = a[k][stay]
    return a


if __name__ == "__main__":
    f = CACHE / "inside.json"; print(subprocess.run(["node", "--max-old-space-size=8000", str(ROOT / "tools/check-inside.mjs"), CITY], env={**os.environ, "MEND": str(f)}, check=True, capture_output=True, text=True).stdout.split("\n")[0])
    moved, gone = 0, 0
    for k, fix in json.loads(f.read_text()).items():
        m, a = read(f"tiles/{k}.bin"); write(f"tiles/{k}.bin", mend(a, fix), m); rows = fix["trees"] + fix["things"]; gone += sum(to is None for _, to in rows); moved += len(rows)
    print("trimmed or moved", moved - gone, "| no room, left out", gone)
