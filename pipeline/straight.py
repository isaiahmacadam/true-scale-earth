# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Straight edges for things that were built straight but come out ragged from a scan, such as floating docks."""
import math
import numpy as np, shapely
from shapely import affinity
from shapely.geometry import Polygon


def bearing(p):
    """The direction, 0 to 90 degrees, that most of the outline follows or crosses at a right angle, and how clearly it does, 0 to 1."""
    e = np.concatenate([np.diff(np.asarray(r.coords), axis=0) for r in (p.exterior, *p.interiors)]); l = np.hypot(*e.T); z = (l ** 2 * np.exp(4j * np.arctan2(e[:, 1], e[:, 0]))).sum() / (l ** 2).sum()
    return math.degrees(np.angle(z)) / 4, abs(z)


def ring(c, step):
    """One closed outline with only level and upright edges. Runs of points become one edge at their middle, steps shorter than `step` go."""
    c = np.asarray(c)[:-1]; d = np.roll(c, -1, 0) - c; edges = []                    # [is it level, where it lies across its direction, its length]
    for a, v in zip(c, d):
        for level, long, at in ((True, abs(v[0]), a[1] + v[1] / 2), (False, abs(v[1]), a[0] + v[0] / 2)):
            if long < .35 * max(abs(v)): continue                                    # a slanted edge counts for both directions
            edges.append([level, at, long])
    def join(e):
        out = []
        for level, at, l in e:
            if out and out[-1][0] == level: q = out[-1]; q[1] = (q[1] * q[2] + at * l) / (q[2] + l); q[2] += l
            else: out.append([level, at, l])
        if len(out) > 1 and out[0][0] == out[-1][0]: q = out.pop(); f = out[0]; f[1] = (q[1] * q[2] + f[1] * f[2]) / (q[2] + f[2]); f[2] += q[2]
        return out
    edges = join(edges)
    while len(edges) > 4:
        n = len(edges); true = [abs(edges[(i + 1) % n][1] - edges[i - 1][1]) for i in range(n)]; i = int(np.argmin(true))      # how long each edge is between its neighbours
        if true[i] >= step: break
        edges.pop(i); edges = join(edges)
    n = len(edges)
    if n < 4 or n % 2: return None
    return [((edges[i][1], edges[i - 1][1]) if edges[i - 1][0] else (edges[i - 1][1], edges[i][1])) for i in range(n)]


def turned(p, deg, step):
    """The outline with right angles in one direction, and how much of the area both have in common, 0 to 1."""
    q = affinity.rotate(p, -deg, origin=(0, 0)); shell = ring(q.exterior.coords, step)
    if not shell: return 0, None
    holes = [h for h in (ring(r.coords, step) for r in q.interiors if Polygon(r).area > 8) if h]; g = Polygon(shell, holes).buffer(0)
    if g.is_empty: return 0, None
    g = max(shapely.get_parts(g), key=lambda k: k.area); return g.intersection(q).area / g.union(q).area, affinity.rotate(g, deg, origin=(0, 0))


def stairs(p):
    """How much of the outline goes down like a staircase, left, right, left, right, 0 to 1. Fingers of a dock turn the same way twice."""
    c = np.asarray(p.exterior.coords)[:-1]; d = np.roll(c, -1, 0) - c; e = np.roll(d, -1, 0); left = d[:, 0] * e[:, 1] - d[:, 1] * e[:, 0] > 0; swaps = left != np.roll(left, -1)
    if swaps.all(): return 1.
    run = steps = 0
    for s in [*np.roll(swaps, -int(np.argmin(swaps)) - 1), False]:
        if s: run += 1; continue
        steps += run + 1 if run >= 4 else 0; run = 0
    return steps / len(c)


def square(p, step=1.1, like=.8, least=.72, bent=.6):
    """The outline with right angles, or a smoother one where that would not look like it: curved docks, and docks that bend.
    It has to share `like` of the area. If the direction of its edges is unclear, all are tried, and `least` is enough.
    A curve or a bend forced into right angles becomes a staircase, so an outline with more than `bent` of its corners in stairs is not used,
    unless it is so small that it has few corners."""
    both, g = turned(p, bearing(p.simplify(1.))[0], step)
    if both < like: both, g = max((turned(p, deg, step) for deg in range(0, 90, 5)), key=lambda t: t[0]); like = least
    if both >= like and (len(g.exterior.coords) < 20 or stairs(g) <= bent): return g
    g = p.buffer(.9).buffer(-1.7).buffer(.8); g = max(shapely.get_parts(g), key=lambda k: k.area) if not g.is_empty else p
    return (g if g.area > .75 * p.area else p).simplify(.7)
