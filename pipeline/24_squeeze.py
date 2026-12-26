#!/usr/bin/env python3
# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Packs the files of a city again, tighter, with the same content to the last value, which is checked. For every list of numbers it tries the forms that src/city/format.js can read,
as they are, as steps from an earlier value (the one before, the same corner of the shape before, the dot below in a grid), and folded (see container.py), and keeps the smallest. Then
a thorough search for repeats (libdeflate, level 12). So no other step has to know how its numbers pack best. Vancouver: a fifth less than plain gzip. The very last step, after
23_trails. Twice does as well as once.

  python pipeline/24_squeeze.py [city folder, else the one that common.py names]"""
import gzip, json, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import deflate, numpy as np
import container

NEAR = (1, 2, 3, 4, 6)                                                  # how many values belong together: one, x and y, a triangle, a box, a record
WIDTHS = ("w", "dw", "rw", "n")                                       # names in `meta` for the length of a row of a grid
SMALL = 64                                                            # bytes; a shorter list isn't worth a second look
WORTH = 200                                                           # a form that has to be undone value by value must save one byte for every so many: large grids are mostly empty, and undoing them costs a phone more than it saves


def forms(a, meta):
    """every way to store a list: [type, step], bytes"""
    t = a.dtype.name; yield [t], a.tobytes()
    if a.dtype.kind == "f" or a.nbytes < SMALL: return
    if a.itemsize > 1: yield [t + "~"], container.fold(a)
    for s in sorted({*NEAR, *(meta[k] for k in WIDTHS if type(meta.get(k)) is int and 1 < meta[k] < a.size and a.size % meta[k] == 0)}):
        if s >= a.size: continue
        d = a.copy(); d[s:] -= a[:-s]
        yield [t, s], d.tobytes()
        if a.itemsize > 1: yield [t + "~", s], container.fold(d)


def tight(old):
    """-> the bytes of a file, packed as small as this step can"""
    meta, arrays = container.unpack(old); head, blob = {"meta": meta, "arrays": {}}, bytearray(); size = lambda b: len(deflate.deflate_compress(b, 6))
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); (t, *step), b = min(forms(a, meta), key=lambda q: size(q[1]) + (q[0] != [a.dtype.name]) * a.size / WORTH); blob += b"\0" * (-len(blob) % 4); head["arrays"][k] = [t, len(blob), int(a.size), *step]; blob += b
    h = json.dumps(head, separators=(",", ":"), ensure_ascii=False).encode(); h += b" " * (-(len(h) + 4) % 4); return bytes(deflate.gzip_compress(struct.pack("<I", len(h)) + h + bytes(blob), 12))


def squeeze(f):
    """-> bytes before and after. A file that would not get smaller stays as it is."""
    old = f.read_bytes(); new = tight(old)
    if len(new) >= len(old): return len(old), len(old)
    (m, a), (n, b) = container.unpack(old), container.unpack(new); assert m == n and list(a) == list(b) and all(a[k].dtype == b[k].dtype and a[k].tobytes() == b[k].tobytes() for k in a), f
    f.write_bytes(new); return len(old), len(new)


if __name__ == "__main__":
    if len(sys.argv) > 1: out = Path(sys.argv[1])
    else: from common import OUT as out
    files = sorted(out.rglob("*.bin"), key=lambda f: -f.stat().st_size)
    with ProcessPoolExecutor() as pool: a, b = (sum(q) for q in zip(*pool.map(squeeze, files)))
    print(f"{a / 1e6:.2f} MB -> {b / 1e6:.2f} MB")
