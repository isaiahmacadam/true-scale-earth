# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Tells the traffic where the stop lines are painted.

The network only knew where the roads of a junction meet, and let everybody stop a fixed distance before that. The painted line lies where the
crossing and the curb ask for it, so cars and bikes stood up to 7 m past it. This looks up, for both directions of every street, the last
line that is painted across its outer lane, and writes into network.bin how far before the end of the street it lies.

It changes network.bin of a finished map and nothing else. Step 23 does it. Seconds: python pipeline/stoplines.py [--look]"""
import json
import sys
from collections import defaultdict
import numpy as np

STOP, DECK = 6, 16                          # the kind of paint, as in lanes.py. 16 more: on a bridge
UNIT, FAR = .2, 50                          # m: the step in which it is written, and how far from the end of a street a line still counts. 0: none
BESIDE = .6                                 # m that a line may end short of the middle of the lane
CELL = 20


def lines(d, x0, y0):
    """The stop lines of a tile whose corner lies at x0, y0 -> rows of x, y, x, y"""
    n = d["markn"].astype(int); at = np.concatenate([[0], np.cumsum(n)[:-1]]) if len(n) else n; p = d["mark"].reshape(-1, 2) / 50 + [x0, y0]; k = np.isin(d["markk"], (STOP, STOP + DECK)) & (n > 1)
    return np.hstack([p[at[k]], p[at[k] + n[k] - 1]])


def before(p, right, grid):
    """How many metres before the end of the way p the last line lies across the lane that runs `right` metres to its right. None without one"""
    rest = 0.; corner = None
    for a, b in zip(p[-2::-1], p[:0:-1]):
        l = np.hypot(*(b - a))
        if l < .01: continue
        u = (b - a) / l; side = np.array([u[1], -u[0]]); o = a + side * right; best = None
        c = {(int(i), int(j)) for t in np.arange(0, l + CELL / 2, CELL / 2) for i, j in [np.floor((o + u * min(t, l)) / CELL)]}
        for m in {m for i, j in c for s in (-1, 0, 1) for t in (-1, 0, 1) for m in grid.get((i + s, j + t), ())}:
            q = np.array(m).reshape(2, 2) - o; s, e = q @ u, q @ side; w = abs(e[1] - e[0])
            if not w or w < 2 * abs(s[1] - s[0]) or min(e) > BESIDE or max(e) < -BESIDE: continue       # it runs along, or lies across the other lanes
            t = s[0] + (s[1] - s[0]) * np.clip(-e[0] / (e[1] - e[0]), 0, 1)
            # Across an outside bend the two offset ends leave a gap. Paint across that join belongs
            # to the corner: both ends have the same distance along the street's centre line.
            if t > l and corner is not None:
                d = corner - o; far = d @ u; across = d @ side
                if far > l and s[0] + (s[1] - s[0]) * np.clip((across - e[0]) / (e[1] - e[0]), 0, 1) <= far: t = l
            if -.01 <= t <= l + .01 and (best is None or t > best): best = t
        if best is not None: return rest + l - best
        rest += l; corner = o
        if rest > FAR: return None
    return None


def find(net, unit, marks):
    """-> for every street two numbers, there and back: steps of UNIT from its end to its stop line, 0 for none"""
    grid = defaultdict(list); pts = net["pts"].reshape(-1, 2) * unit; rec = net["rec"].reshape(-1, 12).astype(int); out = np.zeros((len(rec), 2), np.uint8); o = 0
    for m in marks: grid[tuple(np.floor((m[:2] + m[2:]) / 2 / CELL).astype(int))].append(tuple(m))
    for i, (_, _, _, _, there, off, back, off_back, lw, _, flags, n) in enumerate(rec):
        p = pts[o:o + n]; o += n
        for k, (q, many, first) in enumerate(((p, there, off), (p[::-1], back, off_back))):
            if not many or k and flags & 1: continue
            d = before(q, (first + (many - 1) * lw) / 100, grid)
            if d is not None and d < FAR: out[i, k] = max(1, round(d / UNIT))
    return out


def main(look=False):
    import container
    from common import OUT
    man = json.loads((OUT / "city.json").read_text()); T, (x, y) = man["tile"], man["grid"]; f = OUT / "network.bin"; meta, net = container.unpack(f.read_bytes())
    marks = np.vstack([np.zeros((0, 4))] + [lines(container.unpack((OUT / f"tiles/{i}_{j}.bin").read_bytes())[1], x + i * T, y + j * T) for i, j, *_ in man["tiles"]]); stop = find(net, meta["unit"], marks)
    print(f"stop lines: {len(marks)} painted, {(stop > 0).sum()} ends of streets know theirs")
    if not look: f.write_bytes(container.pack({**meta, "stop": UNIT}, {**net, "stop": stop.reshape(-1)}))


if __name__ == "__main__": main("--look" in sys.argv)
