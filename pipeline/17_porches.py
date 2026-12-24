# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Front doors, porches, dormers and chimneys of houses -> porches.bin, which the game loads after the start.

Where the door is comes from step 04 (houses.py): the wall that looks at the street of the house's address. What the porch looks
like is a guess that fits the age. Run it after step 09; it only reads buildings.json and changes no tile."""
import math
import numpy as np, shapely
from common import *
from houses import HIP, age
from looks import look, trim
from tiles import write

LM = json.loads((ROOT / "cities" / CITY / "landmarks.json").read_text())


def frame(ring, gable):
    """The box around an outline along its ridge -> middle, half the length along the ridge, half the span across it."""
    a = gable[0] - HIP if gable[0] >= HIP - 1 else gable[0]; c, s = math.cos(a), math.sin(a); r = np.array(ring); p, t = r @ [c, s], r @ [-s, c]
    m, n = (p.min() + p.max()) / 2, (t.min() + t.max()) / 2; return (m * c - n * s, m * s + n * c), np.ptp(p) / 2, np.ptp(t) / 2, a


def gables(ring, mid, l, w, a):
    """Which ends of a gabled house have one flat wall under the whole gable, so that a window has room there: 1 the far end, 2 the near one."""
    p = shapely.Polygon(ring).buffer(0); c, s = math.cos(a), math.sin(a); at = lambda u, t: (mid[0] + c * u - s * t, mid[1] + s * u + c * t)
    q = .75 * w; return sum(bit for bit, e in ((1, 1), (2, -1)) if p.contains(shapely.Polygon([at(e * (l - .06), -q), at(e * (l - .06), q), at(e * (l - .5), q), at(e * (l - .5), -q)])))


if __name__ == "__main__":
    B = json.load(open(CACHE / "buildings.json")); x0, y0, x1, y1 = X0 - OX, Y0 - OY, X1 - OX, Y1 - OY
    H = [b for b in B if b.get("door") and not (LM.get(b["id"]) or LM.get(b["name"] or "") or {}).get("model") and x0 < b["c"][0] < x1 and y0 < b["c"][1] < y1]
    H.sort(key=lambda b: (b["door"]["at"][0] // 100, b["door"]["at"][1])); rows = []
    for b in H:
        d = b["door"]; g = b["gable"]; colour = look(b, *b["c"], {})[1]; m, l, w, a = frame(b["prisms"][0]["o"], g) if g else (b["c"], 0, 0, 0)
        rows.append(dict(at=[round(v * 50) for v in d["at"]], out=round(math.atan2(d["out"][1], d["out"][0]) % (2 * math.pi) / (2 * math.pi) * 65535), kind=d["kind"] + 4 * age(b["year"]) + 16 * (0 if not g else 2 if g[0] >= HIP - 1 else 1) + 64 * (gables(b["prisms"][0]["o"], m, l, w, a) if g else 0),
            size=[min(255, round(v * 10)) for v in (d["wide"], d["deep"], d["up"], d["wall"])], shift=round(d["shift"] * 20), front=round((b["front"] + 20) * 100), eave=round((b["prisms"][0]["z"][1] - b["front"]) * 100), seed=int(b["id"][:4], 16),
            rgb=[int(colour[i:i + 2], 16) for i in (1, 3, 5)], trim=trim(b, *b["c"], colour), mid=[round((m[i] - d["at"][i]) * 50) if g else 0 for i in (0, 1)], ridge=round(a % (2 * math.pi) / (2 * math.pi) * 65535), roof=[round(min(v * 10, 255)) for v in ((g[1] if g else 0), l, w)]))
    kinds = dict(at=np.int32, out=np.uint16, kind=np.uint8, size=np.uint8, shift=np.int8, front=np.uint16, eave=np.uint16, seed=np.uint16, rgb=np.uint8, trim=np.uint8, mid=np.int16, ridge=np.uint16, roof=np.uint8)
    at = np.array([r["at"] for r in rows]).reshape(-1, 2); at[1:] -= at[:-1].copy()              # from the door before it: packs to half the size
    for r, v in zip(rows, at.tolist()): r["at"] = v
    size = write("porches.bin", {k: np.array([r[k] for r in rows], t).reshape(-1) for k, t in kinds.items()}, {"guessed": ["kind", "size", "shift", "rgb", "trim"]})
    print(len(rows), "front doors,", size, "bytes")
