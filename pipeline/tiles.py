# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Reads the finished city files back, for steps that only add to them. The format is described in docs/DATA_FORMAT.md."""
import container
import numpy as np
from common import *


def read(path):
    return container.unpack((OUT / path).read_bytes())


def write(path, arrays, meta=None):
    (OUT / path).write_bytes(container.pack(meta, arrays, container.STEPS if path.startswith("tiles/") else None)); return (OUT / path).stat().st_size


def halls(a):
    """The parts of a tile with a roof by pipeline/halls.py -> {part: how far its ridge is above its eaves}"""
    h, k, out = a.get("hall", []), 0, {}
    while k < len(h): out[int(h[k])] = float(h[k + 2]); k += 4 + int(h[k + 3]) * 2
    return out


def buildings():
    """Every mapped building as the game draws it: its style, the height of its front door and its parts with outlines in city metres."""
    out = []
    for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]:
        m, a = read(f"tiles/{i}_{j}.bin"); bs = [dict(tile=(i, j), n=n, style=int(a["bstyle"][n]), flags=int(a["bflag"][n]), front=a["bz"][n * 4] / 100 - 20, base=a["bz"][n * 4 + 1] / 100 - 20, floor=a["bz"][n * 4 + 2] / 100, seed=int(a["bz"][n * 4 + 3]), rgb=[int(v) for v in a["brgb"][n * 6:n * 6 + 3]], parts=[]) for n in range(len(a["bstyle"]))]; q = o = 0
        for p, b in enumerate(a["pb"]):
            rings = []
            for _ in range(a["pr"][p]): k = int(a["rn"][q]); rings.append(a["xy"][o:o + 2 * k].reshape(-1, 2) / 50 + [m["x"], m["y"]]); o += 2 * k; q += 1
            bs[b]["parts"].append((rings, a["pz"][p * 2] / 100 - 20, a["pz"][p * 2 + 1] / 100 - 20))
        out += bs
    return out


def streets():
    m, a = read("streets.bin"); out, o = [], 0
    for r in a["rec"].reshape(-1, 6): n = int(r[5]); out.append(dict(name=m["names"][r[0]], cls=m["classes"][r[1]], w=r[2] / 50, line=a["pts"][o:o + 2 * n].reshape(-1, 2) * m["unit"])); o += 2 * n
    return out
