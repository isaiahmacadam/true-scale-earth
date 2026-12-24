# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Reads the finished city files back, for steps that only add to them. The format is described in docs/DATA_FORMAT.md."""
import gzip, json, struct
import numpy as np
from common import *


def read(path):
    raw = gzip.decompress((OUT / path).read_bytes()); n = struct.unpack("<I", raw[:4])[0]; head = json.loads(raw[4:4 + n])
    return head["meta"], {k: np.frombuffer(raw, np.dtype(t).newbyteorder("<"), c, 4 + n + o) for k, (t, o, c) in head["arrays"].items()}


def write(path, arrays, meta=None):
    head, blob = {"meta": meta or {}, "arrays": {}}, bytearray()
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); a = a.astype(a.dtype.newbyteorder("<")); blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [a.dtype.name, len(blob), int(a.size)]; blob += a.tobytes()
    h = json.dumps(head, separators=(",", ":"), ensure_ascii=False).encode(); h += b" " * (-(len(h) + 4) % 4)
    (OUT / path).write_bytes(gzip.compress(struct.pack("<I", len(h)) + h + bytes(blob), 9, mtime=0)); return (OUT / path).stat().st_size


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
