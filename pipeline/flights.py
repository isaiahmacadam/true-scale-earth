# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Which flights of steps the map has are built outdoors, and why the others are not. shore.py opens the seawall for some of them and 21_stairs.py
lists them all, so both ask here: an opening without its steps would be a hole in the wall."""
import json
import numpy as np
from shapely import Polygon, STRtree
from common import *

LEFT = ("twice", "air", "houses", "models", "edge")


def sort_out(rows, houses=(), models=(), bridges=(), inside=lambda p: True):
    """[(row, None or one of LEFT)] for the steps in `rows`. A flight that is drawn twice counts once, and one that is left out for another reason doesn't take the place of its twin.
    houses, models, bridges: outlines and lines. inside(point): whether the map has a tile there."""
    houses, models, bridges = (STRtree(list(q)) for q in (houses, models, bridges)); seen = set(); out = []
    for r in rows:
        if r["subtype"] != "road" or r["class"] != "steps": continue
        l = r["geometry"]; key = tuple(sorted(tuple(np.round(l.coords[k][:2], 0)) for k in (0, -1))); m = l.interpolate(.5, normalized=True)
        why = ("twice" if key in seen else "edge" if not inside(m) else
               "air" if any(k != "ground" for k, _ in split(r)) or flagged(r, "is_indoor") or any(v["value"] for v in r["level_rules"] or []) or len(bridges.query(l.boundary.buffer(1), "intersects")) else
               "houses" if len(houses.query(m, "within")) else "models" if len(models.query(l.buffer(.8), "intersects")) else None)
        if why is None: seen.add(key)
        out.append((r, why))
    return out


def models():
    """What hand-made models lay to walk on, seen from above. tools/built.mjs writes it."""
    f = CACHE / "hand.json"; return [p for p in (Polygon([q[:2] for q in t]) for t in json.loads(f.read_text())) if p.area > .01] if f.exists() else []


def of_the_map(seg):
    """The same for the whole city, from its own files."""
    f = OUT / "city.json"; inside = lambda p: True
    if f.exists(): man = json.loads(f.read_text()); full = {(t[0], t[1]) for t in man["tiles"] if t[2] + t[3]}; (gx, gy), size = man["grid"], man["tile"]; inside = lambda p: (int((p.x - gx) // size), int((p.y - gy) // size)) in full
    made = models()
    if not made: print("hand.json is missing: run node tools/built.mjs first")
    return sort_out(seg, [r["geometry"] for r in layer("building")], made, [g for r in seg if r["subtype"] == "road" and r["class"] != "steps" for k, g in split(r) if k == "bridge"], inside)
