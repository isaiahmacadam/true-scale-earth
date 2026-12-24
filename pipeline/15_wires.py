# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Streets with trolley bus wires over them: wires.json, a small file of its own in local metres.

Which streets have wires is a fact from OpenStreetMap (trolley_wire=yes, in the tags that osm_tags.py fetched). Over which
lane they hang, and how high, is a guess made in src/world/wires.js. Needs ground.pkl, step 05."""
import json, pickle
import numpy as np, shapely
from shapely.ops import linemerge
from common import *

if __name__ == "__main__":
    G = pickle.load(open(CACHE / "ground.pkl", "rb")); src = json.loads((CACHE / "way_tags.json").read_text())["_source"]
    wired = [r["g"] for r in G["streets"] + G["decks"] if (r.get("tags") or {}).get("trolley_wire") in ("yes", "both", "forward", "backward")]
    lines = linemerge([shapely.LineString(np.round([p[:2] for p in g.coords], 1)) for g in wired]); lines = [q.simplify(.4) for q in getattr(lines, "geoms", [lines])]
    out = OUT / "wires.json"; out.write_text(json.dumps(dict(source=src, unit=.1, lines=[np.round(np.asarray(q.coords) * 10).astype(int).reshape(-1).tolist() for q in lines]), separators=(",", ":")))
    print(len(wired), "streets with wires,", round(sum(q.length for q in lines) / 1000, 1), "km,", out.stat().st_size, "bytes")
