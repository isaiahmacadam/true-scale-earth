# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Packs the bodies and movements of the people tighter, with the same content to the last number, which is checked. Corners, places and movements change little from one to the next,
so each is stored as the step from the one before, with its bytes sorted (fold in pipeline/container.py), where that is smaller. src/world/person-library.js reads both forms.
Run it after adding a person. Twice does as well as once.

  python tools/people/squeeze.py [folder, else public/characters]"""
import gzip, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import deflate, numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "pipeline")); import container

BONES, WIDE = 35, 245                                                  # joints, and numbers for one moment of a movement
INDEX, PLACES, UV, MOVES = 1, 2, 4, 8                                  # one bit each in the first number of the file


def lists(raw, motion):
    """-> header and the lists of a file in their order: [bit, step, numbers] or plain bytes"""
    head, n, count, looks = struct.unpack_from("<4H", raw); at, out, tight = 8, [], head >> 8; assert head & 255 == BONES
    def take(t, size, bit, step):
        nonlocal at; a = np.frombuffer(raw, t, size, at); at += a.nbytes
        if tight & bit:
            a = container.unfold(a.tobytes(), a.dtype, size)
            for i in range(step): a[i::step] = np.cumsum(a[i::step], dtype=a.dtype)
        out.append([bit, step, a])
    def rest(size): nonlocal at; out.append(raw[at:at + size]); at += size
    if motion:
        take("<i2", n * WIDE, MOVES, WIDE)
        while at < len(raw): frames = struct.unpack_from("<H", raw, at)[0]; rest(8); take("<i2", frames * WIDE, MOVES, WIDE)
    else:
        take("<u2", count, INDEX, 1); take("<i2", 3 * n, PLACES, 3); rest(8 * n)
        if not looks: take("<u2", 2 * n, UV, 2)
        rest(len(raw) - at)
    assert at == len(raw); return (n, count, looks), out


def write(head, parts, tight):
    def one(p):
        if isinstance(p, bytes): return p
        bit, step, a = p
        if not tight & bit: return a.tobytes()
        d = a.copy(); d[step:] -= a[:-step]; return container.fold(d)
    return bytes(deflate.gzip_compress(struct.pack("<4H", BONES | tight << 8, *head) + b"".join(map(one, parts)), 12))


def squeeze(f):
    """-> bytes before and after"""
    old = f.read_bytes(); raw = gzip.decompress(old) if old[:2] == b"\x1f\x8b" else old; motion = f.stem.endswith("-motion"); head, parts = lists(raw, motion)
    new = min((write(head, parts, t) for t in ((0, MOVES) if motion else range(8))), key=len)
    if len(new) >= len(old): return len(old), len(old)
    assert write(*lists(gzip.decompress(new), motion), 0) == write(head, parts, 0), f; f.write_bytes(new); return len(old), len(new)


if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / "public/characters"
    with ProcessPoolExecutor() as pool: a, b = (sum(q) for q in zip(*pool.map(squeeze, sorted(folder.glob("*.bin")))))
    print(f"{a / 1e6:.2f} MB -> {b / 1e6:.2f} MB")
