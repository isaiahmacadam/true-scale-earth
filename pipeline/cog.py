# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Reads a window of a very large height map on a web server without downloading the rest of it. The file is a "cloud optimized"
GeoTIFF: squares of 512 by 512 heights, the same map again at half the size, a quarter and so on, and a list of where each square lies.
Maps of one byte a dot in squares of another size, like the land cover of ESA WorldCover, work too."""
import io, struct, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image


class Cog:
    def __init__(self, url):
        self.url = url; self.levels = []; head = self.read(0, 16); big = head[2] == 43; at = struct.unpack_from("<Q", head, 8)[0] if big else struct.unpack_from("<I", head, 4)[0]
        # files above 4 GB have wider numbers in their lists
        N, F, E, V = ("<Q", "<HHQ", 20, 12) if big else ("<H", "<HHI", 12, 8); A = "<Q" if big else "<I"; w = struct.calcsize(N)
        while at:
            n = struct.unpack(N, self.read(at, w))[0]; b = self.read(at + w, n * E + struct.calcsize(A)); t = {}
            for i in range(n):
                tag, kind, count = struct.unpack_from(F, b, i * E); size = {3: 2, 4: 4, 16: 8}.get(kind)
                if size: t[tag] = struct.unpack_from({2: "<H", 4: "<I", 8: "<Q"}[size], b, i * E + V)[0], count, size
            if t.get(254, (0,))[0] in (0, 1) and 322 in t and t[259][0] in (5, 8): self.levels.append(t)
            at = struct.unpack_from(A, b, n * E)[0]
        self.wide = self.levels[0][256][0]; self.side = self.levels[0][322][0]; self.bytes = self.levels[0][258][0] == 8

    def read(self, at, n):
        for turn in range(5):
            try:
                b = urllib.request.urlopen(urllib.request.Request(self.url, headers={"Range": f"bytes={at}-{at + n - 1}"}), timeout=60).read()
                if len(b) == n: return b
            except OSError:
                if turn == 4: raise
        raise OSError(f"{self.url}: {n} bytes at {at} did not arrive")

    def window(self, level, x0, y0, x1, y1):
        """Heights of level (0 is the full map, 1 half its size ...) from column x0 to x1 and row y0 to y1. Where nothing was measured: nan."""
        t = self.levels[level]; SIDE = self.side
        if min(x0, y0) < 0 or x1 > t[256][0] or y1 > t[257][0]: raise ValueError(f"{self.url}: the window {x0, y0, x1, y1} lies outside the map, which has {t[256][0]} by {t[257][0]} heights: is heights_corner right?")
        across = -(-t[256][0] // SIDE); out = np.full((y1 - y0, x1 - x0), np.nan, np.float32); cells = [(i, j) for j in range(y0 // SIDE, (y1 - 1) // SIDE + 1) for i in range(x0 // SIDE, (x1 - 1) // SIDE + 1)]

        def number(tag, k, n):
            at, _, size = t[tag]; return struct.unpack(f"<{n}{'IQ'[size == 8]}", self.read(at + k * size, n * size))
        rows = {}
        for j in sorted({j for _, j in cells}):
            i0, n = x0 // SIDE, (x1 - 1) // SIDE + 1 - x0 // SIDE; rows[j] = i0, number(324, j * across + i0, n), number(325, j * across + i0, n)

        def get(c):
            i, j = c; i0, at, size = rows[j]; at, size = at[i - i0], size[i - i0]
            if not size: return c, None
            tags = [(256, 3, 1, SIDE), (257, 3, 1, SIDE), (258, 3, 1, 8 if self.bytes else 32), (259, 3, 1, t[259][0]), (262, 3, 1, 1), (273, 4, 1, 8), (277, 3, 1, 1), (278, 3, 1, SIDE), (279, 4, 1, size), (317, 3, 1, t.get(317, (1,))[0]), (339, 3, 1, 1 if self.bytes else 3)]
            data = self.read(at, size); data += b"\0" * (len(data) % 2); head = b"II*\0" + struct.pack("<I", 8 + len(data)) + data + struct.pack("<H", len(tags)) + b"".join(struct.pack("<HHII", *q) for q in tags) + b"\0" * 4
            return c, np.asarray(Image.open(io.BytesIO(head)), np.float32)
        with ThreadPoolExecutor(12) as pool:
            for (i, j), a in pool.map(get, cells):
                if a is None: continue
                X, Y = i * SIDE, j * SIDE; u0, u1, v0, v1 = max(x0, X), min(x1, X + SIDE), max(y0, Y), min(y1, Y + SIDE); out[v0 - y0:v1 - y0, u0 - x0:u1 - x0] = a[v0 - Y:v1 - Y, u0 - X:u1 - X]
        out[(out < -1000) | (out > 9000)] = np.nan; return out
