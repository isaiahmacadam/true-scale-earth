# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Real paving and what stands at the edge of it: quays with their railings, brick sidewalks, stone streets.

The map says where a path or a road is, not what it is made of. cities/<city>/paving.json adds that for the places somebody
has looked at. This cuts those areas out of the plain surfaces and gives them their own, and lists the railings, stone
blocks, lamps and bollards that belong there. Everywhere else stays as it was."""
import json, math
import numpy as np, shapely
from shapely import STRtree, Point, LineString, Polygon, box
from shapely.ops import substring
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from common import *
from steady import on_grid

# surface name -> number in the tile data; the same order is used in src/city/tile.worker.js and src/core/materials.js
SURFACE = dict(seawalk=18, band=19, brickwalk=20, pebble=21, brick=22, fan=23, slab=24, boards=25, setts=26, blockroad=27, brickroad=28, stripe=29, crossbrick=30)
# things that stand on the ground -> number in the tile data, see KINDS in src/world/props.js
PROP = dict(rail_black=16, rail_white=17, rail_grey=18, rail_cable=19, blocks=20, low_wall=21, lantern=22, globe=23, disc=24, boxlamp=25, gastown=26, chain=27, post=28, bench_iron=29, coping=30, log_short=31, log=32, rock_small=34, rock=35, riprap=37, red_lamp=38, light_tubes=40, bench_steel=43, tall_grass=44, hook=45, light_post=46)
PANEL = {16: 2., 17: 2., 18: 2., 19: 2., 20: 2., 21: 2., 27: 2.2, 30: 2.}      # metres that one piece covers
RAILS, FENCE, SNUG, NEXT = (16, 17, 18, 19), 2.5, 1.2, 150.      # the railings among them, how near to one of ours a fence of the map has to run to be the same one, and to our edge to go on along it: further off, our edge is not where the quay ends, and the railing would stand on the walk
LONG = {**{k: .9 for k in PANEL}, 0: .75, 29: .8, 43: .8}      # half the length of railings, walls and benches

STONY = dict(footway=1.4, path=1.4, cycleway=1.7)      # m: half the width of a path of paving stones, a little more than its strip in step 05, so that no edge of asphalt stays
STUB = 24.              # m2: an end of a footpath between paving that is too short to be one
TIP = 9.        # m2: what is left of a strip beyond the end of its line, or at a bend, is no path of its own
TWIN = 5.5      # m: so far apart the lines of two ways can lie that share one strip of paving
ROUND, SLIM, BEND = 1.6, 1.3, 1.2      # m: how round the inland edge of a walk is, and half the width of a leftover strip that joins it; radius of the railing at a corner


def unpainted(marks, bare):
    """Pavers replace paint at ground level. A stop, stripe across a walk or arrow is indivisible."""
    import lanes
    clear = bare.buffer(.08)
    shapely.prepare(clear)
    widths = {lanes.BAR: .3, lanes.CROSS: .1, lanes.STOP: .225}
    for k, c in marks:
        if k & 16:
            yield k, c
            continue
        g = LineString(c)
        if k in (lanes.WHITE, lanes.YELLOW, lanes.DASH, lanes.YDASH):
            if clear.intersects(g): yield from lanes.clip_strokes(k, g, clear)
            else: yield k, c
        elif not shapely.dwithin(bare, g, widths.get(k, 1.2) + .025):
            yield k, c


def ends(p):
    """The middle of a thing, and its two ends if it is long: a way that is clear of the middle of a railing may still graze its end."""
    r = LONG.get(p[0], 0); return [(p[1] - math.sin(p[3]) * k, p[2] + math.cos(p[3]) * k) for k in ((-r, 0, r) if r else (0,))]
WALKS = ("path", "paved", "sidewalk", "plaza", "grass", "gravel", "sand", "forest")
ALL = shapely.get_parts
FILE = ROOT / "cities" / CITY / "paving.json"; SPEC = json.loads(FILE.read_text()) if FILE.exists() else {}
def on_map(s, box=(X0 - OX, Y0 - OY, X1 - OX, Y1 - OY)):
    """Whether a listed place lies on this map: a small part of the city keeps the whole list."""
    at = [s[k] for k in ("from", "to", "at") if k in s] or s.get("outline", []); return all(box[0] < x < box[2] and box[1] < y < box[3] for x, y in at)
SPEC = {k: [s for s in v if on_map(s)] if isinstance(v, list) else v for k, v in SPEC.items()}
def polys(g): keep = [p for p in ALL(g) if p.geom_type == "Polygon" and p.area > .003]; return shapely.multipolygons(keep) if keep else Polygon()
lines_of = lambda g: [l for l in ALL(g) if l.geom_type == "LineString" and l.length > .05]


SOFT = ("grass", "forest", "gravel", "sand", "turf")


def on_paving(tiled, lay=()):
    """Where a mapped footpath only leads across ground that is paved anyway, such as a square or a quay, there is no path to see:
    a strip of asphalt with a round end in the middle of the paving is a line of the map, not a thing. A path stays a path as long
    as something soft grows within a good step of it. `lay`: what the places in paving.json put down, lawns and gravel among it."""
    edge, wide = 2.2, .95; soft = [p for g in [*(t[k] for t in tiled for k in SOFT if k in t), *(a for k, a, takes in lay if k in SOFT and "paved" in takes)] for p in ALL(g) if p.geom_type == "Polygon"]; tree = STRtree(soft); hard = [p for t in tiled if "paved" in t for p in ALL(t["paved"]) if p.geom_type == "Polygon" and p.area > 1]; floor = STRtree(hard); out = []
    for t in tiled:
        for p in ALL(t["path"]) if "path" in t else ():
            if p.geom_type != "Polygon" or p.area < .5: continue
            near = p.buffer(edge); green = [soft[i].intersection(near) for i in tree.query(near, "intersects")]; bare = p.difference(shapely.union_all(green).buffer(edge)) if green else p
            on = [q for q in ALL(bare.buffer(-wide).buffer(wide + .05).intersection(p)) if q.area > 2 and len(floor.query(q.buffer(.1), "intersects"))]; out += on
            if on: out += [q for q in ALL(p.difference(shapely.union_all(on))) if .01 < q.area < STUB]      # what is left is an end that leads nowhere
    return on_grid(out, .01) if out else Polygon()


def twin(l, g):
    """The part of the way `g` that runs along beside `l`, no further off than TWIN, or None. A way that branches off or crosses is none."""
    a, b = sorted((g.project(Point(l.coords[0])), g.project(Point(l.coords[-1]))))
    if b - a < 4 or b - a < .5 * min(l.length, g.length): return None
    run = substring(g, a, b); d = np.array([l.distance(run.interpolate(t, normalized=True)) for t in np.linspace(.05, .95, 13)]); near = d < TWIN
    if near.mean() < .6: return None
    k = np.flatnonzero(near); return substring(run, max(0, (k[0] - .5) / 13), min(1, (k[-1] + 1.5) / 13), normalized=True)


def car_parks(alleys):
    """The ground of a car park: asphalt, as far as the rows of bays along its aisles reach. The map often has only the aisles."""
    a = [r["g"] for r in alleys if r.get("sub") == "parking_aisle"]; return shapely.union_all([g.buffer(8.6, quad_segs=3) for g in a]).buffer(6, quad_segs=2).buffer(-6, quad_segs=2) if a else Polygon()


def by_quays(sea, reach=26):
    """The land behind the quays that paving.json describes."""
    return shapely.union_all([sea.intersection(LineString([q["from"], q["to"]]).buffer(140)).buffer(reach) for q in SPEC.get("quays", [])])


def along(ring, a, b):
    """The shorter way along a closed line from the point nearest a to the point nearest b."""
    s, t, L = ring.project(Point(a)), ring.project(Point(b)), ring.length
    def cut(s, t): return shapely.ops.substring(ring, s, t) if s <= t else LineString([*shapely.ops.substring(ring, s, L).coords, *list(shapely.ops.substring(ring, 0, t).coords)[1:]])
    f, r = cut(s, t), cut(t, s); return f if f.length <= r.length else r.reverse()


KNEES = 1.75     # metres from the edge of the quay to the middle of a bench


def frame(line, d, e=1.):
    p, q = line.interpolate(max(0, d - e)), line.interpolate(min(line.length, d + e)); o = line.interpolate(d); L = math.hypot(q.x - p.x, q.y - p.y) or 1
    return o.x, o.y, (q.x - p.x) / L, (q.y - p.y) / L


class Paving:
    def __init__(self, sea, dry, hole, buildings, streets, bikes, road, cross, path, plaza):
        self.lay = []; self.last = []; self.crumbs = []; self.props = []; self.lines = []; self.quays = []; self.fans = []; self.nomarks = []; self.no_lanes = []; self.areas = []; self.ways = []; self.dry = dry.difference(hole.buffer(.02)) if not hole.is_empty else dry
        self.b = buildings; self.hole = hole; self.streets, self.bikes, self.road, self.cross = streets, bikes, road, cross; self.sea = sea; self.path, self.plaza = path, plaza; shapely.prepare(self.sea)
        rings = [LineString(r) for p in ALL(sea) if p.geom_type == "Polygon" for r in [p.exterior, *p.interiors]]
        for q in SPEC.get("quays", []): self.quay(q, min(rings, key=lambda r: r.distance(Point(q["from"])) + r.distance(Point(q["to"]))))
        self.lay += self.last + self.crumbs
        for s in SPEC.get("squares", []): self.near(Point(s["at"]).buffer(s["radius"]), self.square, s)
        for c in SPEC.get("chains", []):
            for l in map(LineString, c["lines"]): self.chain([l.interpolate(t, normalized=True) for t in np.linspace(0, 1, max(1, round(l.length / PANEL[PROP["chain"]])) + 1)])
        for s in SPEC.get("streets", []): self.near(self.corridor(s), self.street, s)
        self.level = self.bare = Polygon()
        for s in SPEC.get("commons", []): self.near(Polygon(s["outline"]), self.common, s)

    def near(self, area, lay, s):
        """Pave with only the ground, buildings and roads around the place in hand: the same result, minutes sooner."""
        whole = self.dry, self.b, self.road; self.dry, self.b, self.road = self.round_(area); lay(s); self.dry, self.b, self.road = whole

    def put(self, name, area, takes): self.lay.append((name, area, takes))

    def stones(self, seg, bikes=(), paths=()):
        """Footpaths and pathways that the map calls paved with stones, piece by piece: a path often changes halfway. The map doesn't say which stones,
        so they are plain concrete ones, the kind that lies in most of these places. A path that only crosses a square is left out before this.
        `bikes`, `paths`: the ways with their measured outlines (widths.py), so that the stones reach from edge to edge. Two ways side by side
        are often one strip in truth, and the map only says of one of them what it is made of: the other gets the same where the scan's echo is the same."""
        import plazas
        rows = [r for r in [*bikes, *paths] if r["g"].geom_type == "LineString"]; tree = STRtree([r["g"] for r in rows]); f = CACHE / "shine.npz"; shine = np.load(f)["shine"] if f.exists() else None; laid = []; shared = 0
        def strip(r, l): return (r["area"] if "area" in r else r["g"].buffer(r["w"])).intersection(l.buffer(r.get("half", r["w"]) + .1, cap_style="flat", quad_segs=3))
        for r in seg:
            if r["class"] not in STONY or r.get("subclass") in ("sidewalk", "crosswalk", "cycle_crossing"): continue
            for s in r["road_surface"] or []:
                if s["value"] != "paving_stones": continue
                a, b = s["between"] or (0, 1); l = substring(r["geometry"], a or 0, 1 if b is None else b, normalized=True)
                if l.length <= .5: continue
                got = [l.buffer(STONY[r["class"]], cap_style="flat", quad_segs=3)]; own = None; same = []
                for k in tree.query(l, "dwithin", TWIN):
                    q = rows[k]; mid = l.interpolate(.5, normalized=True)
                    if q["g"].distance(l.interpolate(.25, normalized=True)) < .5 and q["g"].distance(mid) < .5: got.append(strip(q, l)); continue          # this way itself
                    run = twin(l, q["g"]); wide = q.get("half", q["w"])
                    if run is None or shine is None: continue
                    if own is None: own = plazas.echo(shine, l.buffer(1., cap_style="flat"))
                    if abs(plazas.echo(shine, run.buffer(1., cap_style="flat")) / own - 1) < plazas.SAME: got.append(strip(q, run)); shared += run.length; same += [q] if "area" in q else []
                own_ = shapely.union_all(got); laid.append(own_.buffer(.4, quad_segs=2).buffer(-.4, quad_segs=2) if len(got) > 1 else own_)
                for q in {id(q): q for q in same}.values(): laid += [p for p in ALL(q["area"].difference(own_.buffer(.05))) if .01 < p.area < TIP and p.distance(own_) < .1]      # the round end of a strip, beyond the last point of its line
        area = shapely.union_all(laid, grid_size=.01) if laid else Polygon(); self.put("seawalk", area, ("path", "bike")); print("paths of paving stones", len(laid), "pieces", round(area.area), "m2, with", round(shared), "m of ways beside them that are the same strip", flush=True)

    def decks(self, q, shore):
        """A shore of boulders with timber decks reaching out to the water, and the walk some way behind them."""
        reach = q["reach"]; near = shore.buffer(reach).intersection(self.dry); wood = polys(self.plaza.intersection(near)); walk = polys(self.path.intersection(shore.buffer(reach + 8))); kind = PROP[q["edge"]]; x, y, ux, uy = frame(shore, shore.length / 2); land = 1 if not self.sea.contains(Point(x - uy * 1.5, y + ux * 1.5)) else -1
        self.put("boards", wood, ("plaza",)); self.put(q["surface"], walk, ("path",)); self.areas.append(near); self.ways.append((near, shore.simplify(5)))
        for l in lines_of(shapely.line_merge(shore.simplify(.6).offset_curve(.32 * land).intersection(wood.buffer(.8)))):
            n = max(1, round(l.length / PANEL[kind])); c = [l.interpolate(k / n, normalized=True) for k in range(n + 1)]
            if l.length < 1.5: continue
            for a, b in zip(c, c[1:]): self.props.append((kind, (a.x + b.x) / 2, (a.y + b.y) / 2, math.atan2(b.y - a.y, b.x - a.x) - land * math.pi / 2))
        self.lights = getattr(self, "lights", []) + [(shore.buffer(reach + 10).difference(self.b), PROP[q["lamp"]], None, None, land, None)]; self.quays.append((shore, 0, land, Polygon(), q["name"]))

    def quay(self, q, ring):
        w = q["walk"]; shore = along(ring, q["from"], q["to"]).simplify(.4)
        if q.get("reach"): return self.decks(q, shore)
        smooth = shore.simplify(1.2); deep = shore.buffer(w + 14).intersection(self.dry)
        x, y, ux, uy = frame(smooth, smooth.length / 2); land = 1 if not self.sea.contains(Point(x - uy * 1.5, y + ux * 1.5)) else -1      # which side of the line the land is on
        walk = shore.buffer(w, join_style="mitre", cap_style="flat").intersection(self.dry); bikes = shapely.union_all([r["g"].intersection(deep) for r in self.bikes]); taken = Polygon()
        self.areas.append(shore.buffer(w)); self.ways.append((shore.buffer(w + 4), shore.simplify(5)))
        if q.get("bike") and not bikes.is_empty: taken = bikes.buffer(q["bike"] / 2).intersection(self.dry); self.put("bike", taken, WALKS)
        # its inland edge is one even curve, whatever the corners of the quay do, and no slivers of other paving stay between it and the path beside it
        walk = self.dry.intersection(shapely.union_all([walk.buffer(ROUND).buffer(-2 * ROUND).buffer(ROUND), shore.buffer(2)]).intersection(shore.buffer(w + 3, cap_style="flat"))) if w > 2 * ROUND else walk
        thin = lambda g, r: (g := polys(g)).difference(g.buffer(-r).buffer(r + .1)); rest = thin(shore.buffer(w + 5, cap_style="flat").intersection(self.dry).difference(shapely.union_all([walk, taken, self.road, self.b])), SLIM)
        rest = shapely.union_all([p for p in ALL(rest) if p.distance(walk) < .1 and p.area > .02] or [Polygon()]); crumbs = thin(self.path.intersection(shore.buffer(w + 5)).difference(shapely.union_all([walk, taken, rest])), .9)
        left = self.path.intersection(shore.buffer(w + 5)).difference(shapely.union_all([walk, taken, rest, crumbs])); crumbs = shapely.union_all([crumbs, *[p for p in ALL(left) if p.area < 9 and shore.buffer(w + 4.9).contains(p)]])      # ends of a footpath that lead nowhere
        inner = walk.difference(taken.buffer(.05)); far = walk.buffer(-.4).union(shore.buffer(1)); self.put("band", rest, ("paved", "sidewalk", "plaza", "path")); self.crumbs.append(("paved", crumbs, ("path",)))
        strips = [walk.difference(far).difference(shore.buffer(w * .6))] if q.get("bands") or q.get("kerb") or q["surface"] == "seawalk" else []
        if q.get("bands"):
            for d in np.arange(q["bands"] / 2, smooth.length - 1, q["bands"]):
                x, y, ux, uy = frame(smooth, d); nx, ny = -uy * land, ux * land; (_, _, ax, ay), (_, _, bx, by) = frame(smooth, max(0, d - w * .7)), frame(smooth, min(smooth.length, d + w * .7))
                if ax * bx + ay * by < .8: continue           # round a sharp corner the strips would cross each other
                for o in (-.42, .12): strips.append(Polygon([(x + ux * (o + k) + nx * r, y + uy * (o + k) + ny * r) for k, r in ((0, -1), (.3, -1), (.3, w), (0, w))]))
        if q.get("rim"): strips.append(walk.intersection(shore.buffer(q["rim"])))
        self.put("band", shapely.union_all(strips, grid_size=.01).intersection(inner), (*WALKS, "bike")) if strips else None
        self.put(q["surface"], inner, WALKS); self.last.append((q["surface"], shore.buffer(w - .3).intersection(self.dry), ("path", "paved", "grass")))      # crumbs in the seam to the next quay
        if q.get("strip"): self.put(q["strip"], deep.difference(walk).difference(taken.buffer(.05)), ("paved", "path"))
        # the edge: pieces one after another along the wall. It keeps to the quay everywhere, passes by small teeth of the map's outline and is round where the wall has a corner
        self.edge(shore, PROP[q["edge"]], land, q.get("stones"))
        self.lights = getattr(self, "lights", []) + [(shore.buffer(w + 7).difference(self.b), PROP[q["lamp"]], lines_of(smooth.offset_curve((w + .7) * land)), q.get("lamps_every"), land, taken)]
        self.quays.append((shore, w, land, taken, q["name"]))
        if q.get("beds"):                                  # lawn right up to the edge, also where the mapped path wanders beside the walk
            rim = shore.buffer(w + 3.5, cap_style="flat"); loose = self.path.intersection(rim).intersection(self.dry).difference(shapely.union_all([walk, self.path.intersection(rim.boundary).buffer(4.5)])); self.put("grass", loose, ("path",)); self.put("grass", shore.buffer(w + 6).intersection(deep).difference(taken), ("paved",))
            self.beds(smooth, w, land, shapely.union_all([walk, taken, bikes.buffer(1.7), self.path.intersection(deep).difference(loose)]))
        if q.get("bench"): self.seats = getattr(self, "seats", []) + [(shore.buffer(w + 8), PROP[q["bench"]], smooth, land)]

    def edge(self, shore, kind, land, stones=False):
        """What stands along a piece of the water's edge, one piece of PANEL metres after another. land: 1 where the land is on the left of the line, -1 on the right."""
        step = PANEL[kind]; bed = self.dry.intersection(shore.buffer(12)); even = bed.buffer(-.32 - BEND, quad_segs=6).buffer(BEND, quad_segs=6); edge = even.boundary.intersection(shore.buffer(1.75, cap_style="flat"))
        for l in lines_of(shapely.line_merge(edge) if edge.geom_type != "LineString" else edge):
            if l.length < 1.2: continue
            l = l.simplify(.1); n = max(1, math.ceil(l.length / step - .04)); c = [l.interpolate(k / n, normalized=True) for k in range(n + 1)]; c = c if (c[-1].x - c[0].x) * (shore.coords[-1][0] - shore.coords[0][0]) + (c[-1].y - c[0].y) * (shore.coords[-1][1] - shore.coords[0][1]) >= 0 else c[::-1]
            for a, b in zip(c, c[1:]):
                x, y = (a.x + b.x) / 2, (a.y + b.y) / 2
                if not self.hole.is_empty and self.hole.distance(Point(x, y)) < 1.2: continue
                self.props.append((kind, x, y, math.atan2(b.y - a.y, b.x - a.x) - land * math.pi / 2)); L = max(math.hypot(b.x - a.x, b.y - a.y), .1)
                if stones: self.props.append((PROP["blocks"], x - (b.y - a.y) / L * land * .4, y + (b.x - a.x) / L * land * .4, self.props[-1][3]))

    def fenced(self, fences, piers=(), level=None):
        """A quay in paving.json ends where a walk changes, its railing doesn't: where the map draws one fence along the water, and we have a railing on a part of it,
        that railing goes on along the whole of it. That it looks the same all along is an estimate. A fence without any railing of ours comes after those and looks like the next
        railing along the water, which is an estimate too. If none is within NEXT metres it stays out: nobody knows which one it is."""
        rails = [(p[0], Point(p[1], p[2])) for p in self.props if p[0] in RAILS]; added = []
        if not rails: return
        rings = [LineString(r) for p in ALL(self.sea) if p.geom_type == "Polygon" for r in [p.exterior, *p.interiors]]; first = STRtree([p for _, p in rails])
        # A raised pier already has a railing along its open edge (src/world/wharf.js).
        # Don't infer another on the quay below. Keep level walks and cargo piers.
        decks = STRtree([shapely.make_valid(Polygon(q)) for _, q in piers])
        def above(p):
            _, x, y, heading = p; c, s = math.cos(heading), math.sin(heading)
            for j in decks.query(Point(x, y), "dwithin", .25):
                g = decks.geometries[j]
                if g.area > 1700 or piers[j][0] - level(x, y) < .7: continue
                if g.contains(Point(x - .5 * c, y - .5 * s)) and not g.contains(Point(x + .5 * c, y + .5 * s)) and self.sea.contains(Point(x + 1.2 * c, y + 1.2 * s)): return True
            return False
        own = [[rails[i][0] for i in first.query(f, "dwithin", FENCE)] for f in fences]
        known = None
        for f, own in sorted(zip(fences, own), key=lambda q: not q[1]):
            if not own:
                known = known or rails + added      # as it stands when the first of them comes: one estimate never leads to the next
                far, kind = min((p.distance(f), k) for k, p in known)
                if far > NEXT: continue
                own = [kind]
            kind = max(set(own), key=own.count); beside = [rails[i] for i in first.query(f, "dwithin", 2 * FENCE)] + [(k, p) for k, p in added if p.dwithin(f, 2 * FENCE)]      # new pieces take up room, but say nothing about the next fence
            done = shapely.union_all([p.buffer(PANEL[k] / 2 + .1) for k, p in beside])
            for r in rings:
                if not r.dwithin(f, SNUG): continue
                for l in lines_of(shapely.line_merge(r.intersection(f.buffer(SNUG, cap_style="flat")).difference(done.buffer(.5)))):
                    if l.length < PANEL[kind]: continue
                    l = l.simplify(.4); x, y, ux, uy = frame(l, l.length / 2); n = len(self.props)
                    self.edge(l, kind, 1 if not self.sea.contains(Point(x - uy * 1.5, y + ux * 1.5)) else -1)
                    if piers: self.props[n:] = [p for p in self.props[n:] if not above(p)]
                    added.extend((p[0], Point(p[1], p[2])) for p in self.props[n:])
        print("railings that go on along a mapped fence:", len(added), "pieces", flush=True)

    def beds(self, line, w, land, paved):
        """Planting beside a walk: every few metres a drift of tall grass with a boulder or two, wherever there is room beside the paving."""
        R = np.random.default_rng(3); full = shapely.union_all([g.intersection(line.buffer(w + 12)) for g in (self.b, self.road, self.hole)] + [paved]).buffer(.75); shapely.prepare(full); d = 4.
        while d < line.length - 3:
            for _ in range(R.integers(9, 16)):
                x, y, ux, uy = frame(line, min(line.length, max(0, d + R.normal() * 1.9))); r = w + 1.1 + R.random() * 3.2; at = Point(x - uy * land * r, y + ux * land * r)
                if self.dry.contains(at) and not full.contains(at): self.props.append((PROP["rock_small" if R.random() < .2 else "tall_grass"], at.x, at.y, R.random() * 6.28))
            d += 5 + R.random() * 8

    def shores(self, alley):
        rings = [LineString(r) for p in ALL(self.sea) if p.geom_type == "Polygon" for r in [p.exterior, *p.interiors]]
        for s in SPEC.get("shores", []): self.shore(s, rings, alley)
        for s in SPEC.get("grounds", []):                     # land that nobody has mapped, where paving would be wrong
            area = Polygon(s["outline"]).intersection(self.dry); ways = shapely.union_all([r["g"].intersection(area.buffer(5)) for r in self.bikes] + [self.path.intersection(area.buffer(5))])
            if s.get("verge"): self.put("grass", area.intersection(ways.buffer(s["verge"] + 1.7)), ("paved",))
            self.put(s["surface"], area, ("paved",))

    def shore(self, s, rings, alley):
        """A shore without a quay: a slope of boulders at the water, rough grass above it, and only then what the map knows. Without this,
        ground that nobody has mapped would be paved right into the sea."""
        ring = min(rings, key=lambda r: r.distance(Point(s["from"])) + r.distance(Point(s["to"]))); l = along(ring, s["from"], s["to"]).simplify(.3); r = s["rocks"]; near = l.buffer(s["grass"] + 4); free = self.dry.intersection(near)
        bed = l.buffer(r, cap_style="flat").intersection(free); self.put("gravel", bed, ("paved", "sand", "plaza", "grass")); self.put("grass", l.buffer(s["grass"], cap_style="flat").intersection(free), ("paved", "sand"))
        keep = shapely.union_all([bed, l.buffer(1.6, cap_style="flat").difference(free)]).difference(shapely.union_all([g.intersection(near).buffer(.9) for g in (self.b, self.road, self.path, self.hole, alley)] + [b["g"].buffer(b["w"] + .9) for b in self.bikes if b["g"].intersects(near)])); shapely.prepare(keep)
        # big ones at the water, smaller ones above, and single ones where the grass begins
        x0, y0, x1, y1 = keep.bounds; X, Y = np.meshgrid(np.arange(x0, x1, 1.45), np.arange(y0, y1, 1.45)); R = np.random.default_rng(7).random((3, *X.shape)); X, Y = X + (R[0] - .5) * .9, Y + (R[1] - .5) * .9; on = shapely.contains_xy(keep, X, Y); here = list(zip(X[on], Y[on], R[2][on] * 6.28))
        away = shapely.distance(l, shapely.points([q[:2] for q in here])) if here else []; here = [(*q, d) for q, d, t in zip(here, away, R[1][on]) if d < r - 1 or t < .6]
        self.props += [(PROP["riprap" if d < r * .45 else "rock_small"], float(x), float(y), float(a)) for x, y, a, d in here]; print(f"{s['name']}: {l.length:.0f} m of boulders, {len(here)} of them", flush=True)
        if s.get("lamp"):         # along the bike path, on its landward edge or whichever side is free
            wide = l.buffer(s["grass"] + 30); rows = [q for b in self.bikes if b["g"].intersects(wide) for side in (1, -1) for q in lines_of(b["g"].intersection(wide).simplify(.2).offset_curve((b["w"] + .8) * side)) if q.length > 8]
            self.lights = getattr(self, "lights", []) + [(wide.difference(self.b), PROP[s["lamp"]], rows, s["lamps_every"], 1, None)]

    def natural(self, free, sand):
        """A shore without a wall: gravel instead of the sand of a bathing beach, with stones and tufts of tall grass."""
        for area in shapely.get_parts(polys(free.intersection(self.dry))):
            bed = sand.intersection(area); self.put("gravel", bed, ("sand",))
            if bed.is_empty: continue
            R = np.random.default_rng(23); x0, y0, x1, y1 = bed.bounds; X, Y = np.meshgrid(np.arange(x0, x1, 1.7), np.arange(y0, y1, 1.7)); X, Y = X + R.random(X.shape) * 1.5, Y + R.random(X.shape) * 1.5; no = shapely.union_all([g.intersection(area).buffer(.9) for g in (self.path, self.road, self.b, self.hole)]); on = shapely.contains_xy(bed.difference(no), X, Y); by = shapely.distance(self.sea, shapely.points(X[on], Y[on]))
            for x, y, d, r, t in zip(X[on], Y[on], by, R.random(on.sum()), R.random(on.sum()) * 6.28):
                kind = "rock" if r < .035 else "rock_small" if r < .16 else "tall_grass" if d > 2.5 and r > .72 else None      # grass keeps off the tide
                if kind: self.props.append((PROP[kind], float(x), float(y), float(t)))

    def reeds(self, still):
        """Tall grass, stones and old logs on both banks of a brook or a pond that paving.json names under `reeds`, but not where a path comes to the water."""
        for s in SPEC.get("reeds", []):
            R = np.random.default_rng(11); near = Point(s["at"]).buffer(s["radius"]); no = shapely.union_all([g.intersection(near).buffer(.8) for g in (self.path, self.road, self.b, self.hole)] + [b["g"].buffer(b["w"] + .8) for b in self.bikes if b["g"].intersects(near)]); shapely.prepare(no); n = len(self.props)
            for l in lines_of(shapely.line_merge(still.boundary.intersection(near))):
                for d in np.arange(.4, l.length, .75):
                    if R.random() > s["share"]: continue
                    p, q = l.interpolate(d), l.interpolate(d + .2); a = math.atan2(q.y - p.y, q.x - p.x); o = R.normal(0, .4); x, y = p.x - math.sin(a) * o, p.y + math.cos(a) * o
                    if no.contains(Point(x, y)): continue
                    k = R.random(); kind, long = ("log_short", 3.2) if k < .018 else ("log", 4.8) if k < .028 else ("rock_small" if k < .14 else "tall_grass", 0); a = a + R.normal(0, .15) if long else R.random() * 6.28; u = long / 2 + .4
                    if long and no.intersects(LineString([(x - math.cos(a) * u, y - math.sin(a) * u), (x + math.cos(a) * u, y + math.sin(a) * u)])): continue      # old logs lie along the bank, and never across a path
                    self.props.append((PROP[kind], x, y, a))
            print(f"{s['name']}: {len(self.props) - n} reeds and stones", flush=True)

    def links(self, paths):
        """Where people cross it, a bike path is often mapped as a short shared way with paving stones between its two ends. It goes on
        there as a band of stones, straight at both ends, and not as two round ends of asphalt with nothing between them."""
        ends = STRtree([Point(c) for r in self.bikes for l in lines_of(r["g"]) for c in (l.coords[0], l.coords[-1])]); n = 0
        for r in paths:
            g = r["g"]
            if r["cls"] != "path" or g.geom_type != "LineString" or g.length > 120 or not all(len(ends.query(Point(c), "dwithin", .6)) for c in (g.coords[0], g.coords[-1])): continue
            n += 1
            if g.length < 25: self.lay.insert(0, ("seawalk", g.buffer(1.5, cap_style="flat", quad_segs=5).intersection(self.dry), ("bike", "path", "paved", "sidewalk", "plaza", "grass")))
            else:              # a whole square that everybody shares: only the ends of the asphalt are straight
                for c in (g.coords[0], g.coords[-1]):
                    for b in self.bikes:
                        for l in lines_of(b["g"]):
                            for e, o in ((0, 1), (-1, -2)):
                                if math.dist(l.coords[e], c) < .6: k = 3 / max(math.dist(l.coords[e], l.coords[o]), .01); q = l.coords[e]; self.lay.insert(0, ("paved", LineString([q, (q[0] + (q[0] - l.coords[o][0]) * k, q[1] + (q[1] - l.coords[o][1]) * k)]).buffer(2, cap_style="flat").intersection(self.dry), ("bike", "path")))
        print("shared stretches between two bike paths", n, flush=True)

    def corridor(self, s):
        near = shapely.union_all([r["g"] for r in self.streets if r["name"] == s["street"]]); l = shapely.line_merge(near) if near.geom_type != "LineString" else near
        best = min(lines_of(l), key=lambda k: k.distance(Point(s["from"])) + k.distance(Point(s["to"]))); a, b = best.project(Point(s["from"])), best.project(Point(s["to"])); return shapely.ops.substring(best, min(a, b), max(a, b))

    def cover(self, s, area, line=None):
        walk = area.intersection(self.dry).difference(self.road)
        if s.get("curb"): self.put("slab", self.road.buffer(.5).difference(self.road).intersection(walk), WALKS)
        if s.get("fans") and line is not None:
            stop = STRtree(ALL(self.b)); R = 2.55
            for d in np.arange(s["fans"] / 2, line.length, s["fans"]):
                x, y, ux, uy = frame(line, d, 3)
                for e in (1, -1):
                    nx, ny = -uy * e, ux * e; ray = LineString([(x + nx * 4, y + ny * 4), (x + nx * 18, y + ny * 18)]); hit = [ALL(self.b)[k] for k in stop.query(ray, "intersects")]
                    if not hit: continue
                    r = min(ray.intersection(h).distance(Point(x, y)) for h in hit); c = (round(x + nx * r, 1), round(y + ny * r, 1)); fan = Point(c).buffer(R, quad_segs=10).intersection(walk)
                    if r < 7.5 or fan.area < 5 or any(math.hypot(c[0] - f[0], c[1] - f[1]) < 5.2 for f in self.fans): continue
                    self.fans.append(c); self.put("fan", fan.difference(self.road.buffer(.5)), WALKS)
        if s.get("walk"): self.put(s["walk"], walk, (*(s.get("takes") or (k for k in WALKS if k not in ("grass", "forest"))), *(("bike",) if s.get("bike") else ())))
        if s.get("crossings") == "granite" or s.get("road") == "brickroad":
            for c in self.cross:
                c = c.intersection(self.road)
                for l in lines_of(c):
                    if l.length < 4 or l.length > 24 or not area.contains(l.interpolate(.5, normalized=True)): continue
                    l = LineString([l.coords[0], l.coords[-1]]); bed = l.buffer(2.6, cap_style="flat").intersection(self.road); self.nomarks.append(l.buffer(2.9))
                    if s.get("crossings") == "granite": self.put("stripe", shapely.union_all([l.offset_curve(o).buffer(.345, cap_style="flat") for o in (-2.1, -.7, .7, 2.1)]).intersection(bed), ("road",)); self.put("crossbrick", bed, ("road",))
        if s.get("road"):
            self.put(s["road"], area.intersection(self.road), ("road",))
            # Stone setts can carry marked pedestrian crossings, including those on Hamilton Street.
            (self.no_lanes if s["road"] == "setts" else self.nomarks).append(area.buffer(-.5))
        self.areas.append(area)
        if s.get("lamp"): self.lights = getattr(self, "lights", []) + [(area, PROP[s["lamp"]], None, None, 1, None)]

    def common(self, s):
        """A place without kerbs, where everybody shares the lanes: the whole ground lies at the height of the roadway. `lanes` is the
        paving of its streets and walks, `yards` that of all the rest, `decks` are timber wharves that stay a step higher. `no_lawn`: where the map has strips of
        grass that are paved in reality."""
        area = polys(Polygon(s["outline"]).intersection(self.dry)); mid = [r["g"].intersection(area) for r in self.streets if r["g"].intersects(area)]; plain = ("road", "alley", "sidewalk", "path", "plaza", "paved", "gravel")
        wood = polys(shapely.union_all([Polygon(q) for q in s.get("decks", [])]).intersection(area)); self.put("boards", wood, plain); area = polys(area.difference(wood))
        lanes = polys(shapely.union_all([shapely.union_all(mid).buffer(s.get("width", 11)), self.path.buffer(.3), self.plaza.buffer(.3)]).intersection(area)); self.put(s["lanes"], lanes, plain); self.put(s["yards"], area, plain[1:]); bare = polys(shapely.union_all([Polygon(q) for q in s.get("no_lawn", [])]).intersection(area)); self.put(s["lanes"], bare, ("grass", "turf", "forest")); self.bare = polys(self.bare.union(bare)); self.level = polys(self.level.union(area)); self.nomarks.append(area); self.areas.append(area)

    def street(self, s):
        l = self.corridor(s); want = Point(s["from"]).distance(Point(s["to"]))
        if l.length < .8 * want: print(f"PAVING {s['name']}: the street has a gap, only {l.length:.0f} of {want:.0f} m are paved; give each piece its own line in paving.json", flush=True)
        wide = l.buffer(13, cap_style="flat").union(l.buffer(18, cap_style="flat").intersection(self.b.buffer(5)))        # right up to the building fronts
        self.cover(s, wide.difference(self.b.buffer(-.1)), l); self.ways.append((l.buffer(13, cap_style="flat"), l.simplify(2)))
        if s.get("chain"):
            for k in lines_of(shapely.line_merge(self.road.buffer(.62).boundary.intersection(l.buffer(9, cap_style="flat")))):
                stops = shapely.union_all([c.buffer(2.8) for c in self.cross if c.distance(k) < 5] or [Polygon()])
                for part in lines_of(k.difference(stops)):
                    for end in (0, 1):                 # four chains from each corner
                        n = min(4, int(part.length / 2 / 2.2)); at = lambda i: part.interpolate(i * 2.2 if not end else part.length - i * 2.2)
                        self.chain([at(i) for i in range(n + 1)])

    def chain(self, stops):
        for a, b in zip(stops, stops[1:]): self.props.append((PROP["chain"], (a.x + b.x) / 2, (a.y + b.y) / 2, math.atan2(b.y - a.y, b.x - a.x) + math.pi / 2))
        if len(stops) > 1: self.props.append((PROP["post"], stops[-1].x + .001, stops[-1].y, 0.))      # the chain ends here

    def square(self, s): self.cover(s, Point(s["at"]).buffer(s["radius"]).difference(self.b.buffer(-.1)))

    def pieces(self, where):
        """What of each surface lies in a tile. The city's surfaces are rounded once: doing that again for each tile took minutes."""
        if len(getattr(self, "rounded", [])) != len(self.lay): self.rounded = [(n, STRtree(shapely.get_parts(shapely.set_precision(polys(g), .01))), takes) for n, g, takes in self.lay]
        for name, tree, takes in self.rounded:
            hit = np.sort(tree.query(where, predicate="intersects"))
            if len(hit): yield name, shapely.multipolygons(tree.geometries[hit]), takes

    def cut(self, tile, where):
        """Swap the surfaces of one tile. Earlier entries win over later ones."""
        done = Polygon()
        for name, area, takes in self.pieces(where):
            area = polys(polys(area.intersection(where, grid_size=.01)).difference(done, grid_size=.01)); got = [polys(tile[k].intersection(area, grid_size=.01)) for k in takes if k in tile and k != name]
            got = polys(shapely.union_all(got, grid_size=.01))
            if got.is_empty: continue
            for k in takes:
                if k in tile and k != name: tile[k] = polys(tile[k].difference(got, grid_size=.01))
            tile[name] = polys(tile[name].union(got, grid_size=.01)) if name in tile else got; done = polys(done.union(got, grid_size=.01))
        return tile

    def round_(self, area):
        """Ground, buildings and roads near an area, cut out once: asking the whole city each time takes minutes."""
        k = tuple(round(v) for v in area.bounds); self.cuts = getattr(self, "cuts", {})
        if k not in self.cuts: q = box(*area.bounds).buffer(30, join_style="mitre"); self.cuts[k] = [g.intersection(q) for g in (self.dry, self.b, self.road)]; [shapely.prepare(g) for g in self.cuts[k]]
        return self.cuts[k]

    riding = Polygon()                                   # all bike paths, whichever walk they belong to: step 05 sets it

    ROW = 3.5                                            # metres from the water's edge: a row of trees further in than this leaves room to walk and ride in front of it

    def aside(self, x, y, keep=.9, tree=False):
        """Where a lamp, bench or tree that stands in the way of walkers goes: the inland edge of the walk, or the water's edge.
        A tree of a row that belongs on the walk stays where it is."""
        p = Point(x, y)
        for shore, w, land, bike, _ in self.quays:
            a, b, c, e = shore.bounds
            if not (a - w < x < c + w and b - w < y < e + w): continue
            dry, b, road = self.round_(shore)
            if (d := shore.distance(p)) >= w + .3 or d < keep or not dry.contains(p): continue
            q = shore.interpolate(shore.project(p)); u, v = (x - q.x) / d, (y - q.y) / d
            if tree and d >= self.ROW:                   # the bike path often runs right behind the row, and the map draws it a metre off: the tree moves no further than that
                for r in sorted((d, *np.arange(self.ROW, w + .3, .25)), key=lambda r: abs(r - d)):
                    n = Point(q.x + u * r, q.y + v * r)
                    if abs(r - d) < 1.8 and (bike.is_empty or bike.distance(n) > .7) and self.riding.distance(n) > .7: return n.x, n.y
            for r in (w + .7, .75):
                n = Point(q.x + u * r, q.y + v * r)
                if dry.contains(n) and b.distance(n) > .8 and road.distance(n) > .5 and (bike.is_empty or bike.distance(n) > .4) and self.riding.distance(n) > .4 and all(s.distance(n) >= k + .3 or s.distance(n) < .8 for s, k, *_ in self.quays): return n.x, n.y
            return None
        return x, y

    def trace(self, props, trees=()):
        """The middle of each walk as a line you can follow, found on a 1 m grid: for the riding test and for later routes.
        Comes last, when everything stands where it stays."""
        fixed = [q for p in props if p[0] != 7 for q in ends(p)]
        for shore, w, land, _, name in self.quays:
            # The path can swing 13 m beyond the strip. Look one more grid cell out for trunks.
            solid = [*fixed, *(trees[shapely.dwithin(shore, shapely.points(trees), w + 14)] if len(trees) else ())]; dry, bld, _ = self.round_(shore); x0, y0, x1, y1 = [round(v) for v in shore.buffer(w + 18).bounds]; X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); walk = polys(shapely.union_all([shore.buffer(w).buffer(-1.5), self.path.intersection(shore.buffer(w + 13)).buffer(-.7)])).intersection(dry); ok = dry.difference(bld.buffer(.9)).buffer(-1.6)
            free = shapely.contains_xy(ok, X, Y); mid = shapely.contains_xy(walk, X, Y) & free; tight = np.zeros(X.shape, bool)
            for a, b in solid:
                if x0 < a < x1 and y0 < b < y1: far = np.hypot(X - a, Y - b); free &= far > 1.3; tight |= far < 2.2
            cost = np.where(mid, 1., 4.) + tight * 3.; n = X.size; H, W_ = X.shape; idx = np.arange(n).reshape(H, W_); I, J, C = [], [], []
            for dy, dx, k in ((0, 1, 1), (1, 0, 1), (1, 1, 1.414), (1, -1, 1.414)):
                a = (slice(0, H - dy), slice(max(0, -dx), W_ - max(0, dx))); b = (slice(dy, H), slice(max(0, dx), W_ - max(0, -dx))); f = free[a] & free[b]; I.append(idx[a][f]); J.append(idx[b][f]); C.append(((cost[a] + cost[b]) / 2 * k)[f])
            g = csr_matrix((np.concatenate(C), (np.concatenate(I), np.concatenate(J))), (n, n)); cells = np.flatnonzero(free.ravel()); near = lambda c: cells[np.argmin(np.hypot(X.ravel()[cells] - c[0], Y.ravel()[cells] - c[1]))]
            s, t = near(shore.coords[0]), near(shore.coords[-1]); dist, prev = dijkstra(g, directed=False, indices=s, return_predecessors=True)
            if not np.isfinite(dist[t]): print("no way through:", name); continue
            path = [t]
            while path[-1] != s: path.append(prev[path[-1]])
            l = LineString([(X.flat[k], Y.flat[k]) for k in path[::-1]]); things = shapely.MultiPoint([(a, b) for a, b in solid if x0 < a < x1 and y0 < b < y1]); l = next((q for q in map(l.simplify, (.6, .3, .1)) if things.is_empty or things.distance(q) > 1.15), l); self.lines.append(dict(name=name, width=w or 3, line=[[round(x, 1), round(y, 1)] for x, y in l.coords]))

    def furnish(self, P):
        """Give lamps and benches near a paved place the shape they have there, and add what the lists leave out."""
        out = [list(p) for p in P]
        for area, kind, rows, every, land, bike in getattr(self, "lights", []):
            shapely.prepare(area); have = []; dry, bld, road = self.round_(area)
            for p in out:
                if p[0] in (8, 11) and area.contains(Point(p[1], p[2])):
                    p[0] = kind; have.append((p[1], p[2]))
                    if kind == PROP["hook"] and rows: l = min(rows, key=lambda l: l.distance(Point(p[1], p[2]))); _, _, ux, uy = frame(l, l.project(Point(p[1], p[2]))); p[3] = math.atan2(-ux * land, uy * land)      # its arm reaches over the walk
            for l in rows or []:
                for d in np.arange((every or 1e9) / 2, l.length, every or 1e9):
                    x, y, ux, uy = frame(l, d)
                    if any(math.hypot(x - a, y - b) < every * .62 for a, b in have) or not dry.contains(Point(x, y)) or bld.distance(Point(x, y)) < 1 or road.distance(Point(x, y)) < .6: continue
                    if bike is not None and not bike.is_empty and bike.distance(Point(x, y)) < .5: continue
                    have.append((x, y)); out.append([kind, x, y, math.atan2(-ux * land, uy * land)])
        for area, kind, line, land in getattr(self, "seats", []):
            for p in out:
                if p[0] == 0 and area.contains(Point(p[1], p[2])):
                    x, y, ux, uy = frame(line, line.project(Point(p[1], p[2]))); p[0] = kind; p[3] = math.atan2(-ux * land, uy * land); d = math.hypot(p[1] - x, p[2] - y)
                    if d < KNEES: p[1], p[2] = x - uy * land * KNEES, y + ux * land * KNEES      # room for the knees between the bench and what stands at the edge
        edge = shapely.union_all([a for a in self.areas]) if self.areas else Polygon(); shapely.prepare(edge)
        out = [p for p in out if not (p[0] == 7 and edge.contains(Point(p[1], p[2])) and any(math.hypot(p[1] - q[1], p[2] - q[2]) < 2 for q in self.props if q[0] in (27, 28)))]
        kept = []
        for p in out:
            if p[0] in (4, 7, 9, 10): kept.append(p); continue                # racks, bollards, poles and signals stay where they are listed
            if (n := self.aside(p[1], p[2], KNEES + .1 if p[0] in (0, 29, 43) else .9)) is not None: p[1], p[2] = n; kept.append(p)
        return self.clear_of_railings(kept) + [list(p) for p in self.props]

    def clear_of_railings(self, P, room=.55):
        """No lamp or hydrant grows out of a railing: it stands beside it, on the side away from the water."""
        line = [LineString(q) for p in self.props if p[0] in PANEL and p[0] != 27 for q in [ends(p)] if len(q) > 1]; tree = STRtree(line); n = 0
        for p in P:
            if p[0] in PANEL or p[0] == 28: continue
            at = Point(p[1], p[2]); i, d = tree.query_nearest(at, max_distance=room, return_distance=True, all_matches=False)
            if not len(i): continue
            (ax, ay), *_, (bx, by) = line[i[0]].coords; l = math.hypot(bx - ax, by - ay); nx, ny = (ay - by) / l, (bx - ax) / l; foot = line[i[0]].interpolate(line[i[0]].project(at))
            spots = [Point(foot.x + nx * s * room, foot.y + ny * s * room) for s in (1, -1)]; spots = [q for q in spots if self.dry.contains(q)]
            if spots: q = max(spots, key=lambda q: self.sea.distance(q)); p[1], p[2] = q.x, q.y; n += 1
        print("moved out of a railing", n); return P

    def angles(self, X, Y):
        """The way paving is laid at each point, in radians; not a number where the nearest street decides."""
        out = np.full(X.shape, np.nan); pts = shapely.points(X.ravel(), Y.ravel())
        for area, line in self.ways:
            c = shapely.get_coordinates(line); runs = shapely.linestrings(np.stack([c[:-1], c[1:]], 1)); a = np.arctan2(c[1:, 1] - c[:-1, 1], c[1:, 0] - c[:-1, 0])
            for k in np.flatnonzero(shapely.intersects(area.buffer(6), pts)): out.flat[k] = a[np.argmin(shapely.distance(runs, pts[k]))]
        return out
