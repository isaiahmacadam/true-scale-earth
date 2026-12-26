# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The container of the city files, both ways: uint32 header length, JSON header, then 4-byte aligned little-endian arrays,
gzipped. src/city/format.js reads the same. See docs/DATA_FORMAT.md."""
import gzip, json, struct
import numpy as np

# Arrays of a tile that pack far smaller as steps, and the number of values that belong together: 2 for x and y, 3 for a triangle.
STEPS = dict(gv=2, gi=1, dedge=2, deckv=2, decki=3, tv=2, ti=3)


def pack(meta, arrays, steps=None):
    head, blob = {"meta": meta or {}, "arrays": {}}, bytearray()
    for k, a in arrays.items():
        a = np.ascontiguousarray(a).reshape(-1); a = a.astype(a.dtype.newbyteorder("<")); n = (steps or {}).get(k, 0); blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [a.dtype.name, len(blob), int(a.size)] + [n] * (n > 0)
        if n: b = a.copy(); b[n:] -= a[:-n]; a = b                      # wraps around, and so does the way back
        blob += a.tobytes()
    h = json.dumps(head, separators=(",", ":"), ensure_ascii=False).encode(); h += b" " * (-(len(h) + 4) % 4)
    return gzip.compress(struct.pack("<I", len(h)) + h + bytes(blob), 9, mtime=0)


def fold(a):
    """The bytes of an array of whole numbers as they pack smallest: the sign goes into the lowest bit, so that a small step down is a small number too, and then come
    the first bytes of all values, all second bytes and so on, for most of them are 0 but the first. Marked by ~ behind the type."""
    w = a.dtype.itemsize; s = a.view(f"<i{w}"); return ((s << 1) ^ (s >> (8 * w - 1))).view(np.uint8).reshape(-1, w).T.tobytes()


def unfold(b, t, c):
    u = np.frombuffer(b, np.uint8, c * t.itemsize).reshape(t.itemsize, c).T.copy().view(f"<u{t.itemsize}").reshape(-1); return ((u >> 1) ^ (0 - (u & 1)).astype(u.dtype)).view(t)


def unpack(raw):
    """-> metadata and arrays"""
    raw = gzip.decompress(raw); n = struct.unpack("<I", raw[:4])[0]; head = json.loads(raw[4:4 + n]); out = {}
    for k, (t, o, c, *step) in head["arrays"].items():
        at, kind = 4 + n + o, np.dtype(t.rstrip("~")).newbyteorder("<"); a = unfold(raw[at:at + c * kind.itemsize], kind, c) if t.endswith("~") else np.frombuffer(raw, kind, c, at)
        if step:
            s = step[0]; b = a.copy()
            for i in range(s): b[i::s] = np.cumsum(a[i::s], dtype=a.dtype)
            a = b
        out[k] = a
    return head["meta"], out
