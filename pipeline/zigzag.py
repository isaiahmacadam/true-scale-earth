# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""A ramp that is folded up like a ruler, and the stairs that cut across its bends. The runs lie closer together than the cells of the
height map can tell apart, so the ramp is worked out as plates of its own: every run climbs evenly, neighbours meet half way between
them, each stands on the ground with a wall, and a railing runs wherever one could step off. The stairs get a landing at every bend
that they touch, at the height of the ramp there. src/world/stairs.js draws all of it."""
import math
import numpy as np, shapely, shapely.ops
from shapely import LineString, Point

RISE, TREAD, BEND = .165, .3, 2.                               # m; a bend belongs to the stairs when it lies this close to their line
WEDGE = 1.8                                                     # m: narrower than twice this between two runs, and the concrete goes on
STEP = .25                                                      # m: a railing where the ground beside falls away by more than this


def _along(line, z0, z1):
    """The height at any place beside a line that climbs evenly from one end to the other."""
    return lambda x, y: z0 + (z1 - z0) * line.project(Point(x, y)) / line.length


def bends(ramp, stairs):
    """The corners of a ramp that lie on the stairs: [(metres along the stairs, metres along the ramp)…]."""
    c = [Point(p) for p in ramp.simplify(.3).coords]; return sorted((stairs.project(p), ramp.project(p)) for p in c if stairs.distance(p) < BEND)


def _landings(ramp, z, stairs, a, b, wide):
    """The stairs cut into short flights and landings: ([(line, from, to)…], [(outline, height)…]). `a` and `b` are the heights of their two ends."""
    L = stairs.length; stops = [(0., a)]
    for at, d in bends(ramp, stairs):
        p = ramp.interpolate(d); h = z(p.x, p.y)
        if 1.5 < at - stops[-1][0] and at < L - 1.5 and (h - stops[-1][1]) * (b - a) > 0: stops.append((at, h))
    stops.append((L, b)); flights, flat, done = [], [], 0.
    for (s, h), (t, k) in zip(stops[:-1], stops[1:]):
        n = max(1, round(abs(k - h) / RISE)); run = min(n * TREAD, t - s - .4); at = min(max(s + min(1., (t - s - run) / 2), done), t - run)      # the steps begin right behind the bend
        if s == 0: at = min(.2, t - run)                        # the lowest flight begins on the sidewalk
        if at - done > .05: flat.append((shapely.ops.substring(stairs, done, at).buffer(wide / 2, cap_style="flat"), h))
        flights.append((shapely.ops.substring(stairs, at, at + run), h, k)); done = at + run
    if L - done > .05: flat.append((shapely.ops.substring(stairs, done, L).buffer(wide / 2, cap_style="flat"), b))
    return flights, flat


def _runs(ramp, wide, free):
    """The ground of a ramp cut into one outline for each run, side by side without gaps."""
    c = shapely.get_coordinates(ramp.simplify(.12)); legs = [LineString(q) for q in zip(c[:-1], c[1:])]; n = [max(2, int(l.length / .1)) for l in legs]
    seeds = np.vstack([shapely.get_coordinates(shapely.line_interpolate_point(l, (np.arange(k) + .5) / k * l.length)) for l, k in zip(legs, n)]); whose = np.repeat(np.arange(len(legs)), n)
    seeds = seeds + np.random.default_rng(1).uniform(-.004, .004, seeds.shape)      # points in perfect rows confuse the library: its cells overlapped
    cells = shapely.get_parts(shapely.voronoi_polygons(shapely.multipoints(seeds), extend_to=ramp.buffer(9))); own = np.zeros(len(cells), int); a, b = shapely.STRtree(cells).query(shapely.points(seeds), "within"); own[b] = whose[a]; room = ramp.buffer(wide / 2, cap_style="flat", join_style="mitre", mitre_limit=1.5)
    room = shapely.union_all([p for p in shapely.get_parts(room.buffer(WEDGE, join_style="mitre").buffer(-WEDGE, join_style="mitre").difference(free)) if p.area > 3])      # no open wedges between two runs, and nothing on the far side of the stairs
    parts = [shapely.union_all(cells[own == k], grid_size=.001).intersection(room) for k in range(len(legs))]; keep = [k for k, p in enumerate(parts) if p.area > .02]
    even = shapely.coverage_simplify([parts[k] for k in keep], .06); return [(p, legs[k]) for k, g in zip(keep, even) for p in shapely.get_parts(g) if p.geom_type == "Polygon" and p.area > .05]


def build(ramp, z0, z1, wide=2., stairs=None, land=None):
    """`stairs`: (line, from, to, width) of stairs beside it. `land(x, y)`: the ground. Returns dict(plates: [[(x, y, z)…]…], rails: the same, flights: [(line, from, to)…])."""
    z = _along(ramp, z0, z1); flights, flat = _landings(ramp, z, *stairs) if stairs else ([], []); half = stairs[3] / 2 if stairs else 0
    free = stairs[0].buffer(half, cap_style="flat", join_style="mitre", mitre_limit=2) if stairs else Point(0, 0).buffer(0)
    runs = _runs(ramp, wide, free); tops = [(g, lambda x, y, l=l: _near(ramp, l, z0, z1, x, y)) for g, l in runs]
    tops += [(shapely.make_valid(g), lambda x, y, h=h: h) for g, h in flat]; count = len(tops); tops += [(l.buffer(half, cap_style="flat"), _along(l, a, b)) for l, a, b in flights]
    plates = [[(round(x, 2), round(y, 2), round(float(f(x, y)), 2)) for x, y in shapely.get_coordinates(p.exterior)[:-1]] for g, f in tops[:count] for p in shapely.get_parts(g) if p.geom_type == "Polygon"]
    mouths = [Point(l.coords[k]) for l in (ramp, *([stairs[0]] if stairs else [])) for k in (0, -1)]; reach = max(wide / 2, half) + .15; rails = []
    for i, (g, f) in enumerate(tops):
        for p in shapely.get_parts(g):
            if p.geom_type != "Polygon": continue
            ring = shapely.orient_polygons(p).exterior; c = shapely.get_coordinates(ring.segmentize(.3)); run = []
            for a, b in zip(c[:-1], c[1:]):
                l = max(math.dist(a, b), 1e-6); m = (a + b) / 2; out = np.array([b[1] - a[1], a[0] - b[0]]) / l; q = Point(m + out * .12); h = f(*m)
                beside = [e(q.x, q.y) for j, (o, e) in enumerate(tops) if j != i and o.distance(q) < .02]; low = max(beside) if beside else land(q.x, q.y) if land else -99
                if h - low > STEP and not any(q.distance(k) < reach for k in mouths): run += ([] if run else [a - out * .07]) + [b - out * .07]
                elif run: rails.append((run, f)); run = []
            if run: rails.append((run, f))
    rails = [(LineString(r).simplify(.05), f) for r, f in rails if LineString(r).length > .5]
    return dict(plates=plates, rails=[[(round(x, 2), round(y, 2), round(float(f(x, y)), 2)) for x, y in r.coords] for r, f in rails], flights=flights)


def _near(ramp, leg, z0, z1, x, y):
    """The height on one run of the ramp, not on the run beside it."""
    d = ramp.project(Point(leg.coords[0])); e = ramp.project(Point(leg.coords[-1])); return z0 + (z1 - z0) * (d + (e - d) * leg.project(Point(x, y)) / leg.length) / ramp.length
