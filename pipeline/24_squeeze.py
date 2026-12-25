#!/usr/bin/env python3
# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Packs the files of a city again, tighter: the same gzip that every browser reads, but the search for repeats is thorough (libdeflate, level 12). The content stays the same to the last byte,
which is checked, and nothing has to change in the game. Vancouver: a tenth less to download before you can ride. The very last step, after 23_trails. Twice does as well as once.

  python pipeline/24_squeeze.py [city folder, else the one that common.py names]"""
import gzip, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import deflate


def squeeze(f):
    """-> bytes before and after. A file that would not get smaller stays as it is."""
    old = f.read_bytes(); raw = gzip.decompress(old); new = bytes(deflate.gzip_compress(raw, 12))
    if len(new) >= len(old): return len(old), len(old)
    assert gzip.decompress(new) == raw, f; f.write_bytes(new); return len(old), len(new)


if __name__ == "__main__":
    if len(sys.argv) > 1: out = Path(sys.argv[1])
    else: from common import OUT as out
    with ProcessPoolExecutor(2) as pool: a, b = (sum(q) for q in zip(*pool.map(squeeze, sorted(out.rglob("*.bin")))))
    print(f"{a / 1e6:.2f} MB -> {b / 1e6:.2f} MB")
