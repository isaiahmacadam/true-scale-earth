# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The ground round apartment blocks: beds with shrubs at the foot of the walls, low hedges along the sidewalk, open lawns -> yards.bin.

Step 16 does this for houses. In front of a block of flats stands no garden fence but a strip of lawn, a row of shrubs under the windows and
often a clipped hedge that reaches to the knee. That it is so is well known from photos of the West End and Kitsilano; which block has what is
a guess made by rules from the place, the same in every build. Facts are the lawns, the lots and the doors. Runs after 22_paths, so that every
way to a door stays open, reads nothing of its own but the scan, and takes about 30 seconds. src/world/gardens.js draws it together with gardens.bin.

In parks the shrubs are measured: thickets() plants them where the laser scan sees something from the knee to 3 m high on open ground. What kind of
shrub it is remains a guess, and what grows below the crown of a tree the scan does not show."""
import collections, importlib
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from open_data import city_layer
from raster import burn
from scipy import ndimage as ndi
from styles import STYLES
from tiles import *

garden = importlib.import_module("16_gardens"); lawns = importlib.import_module("22_paths").lawns; dice = garden.dice
FLATS = {STYLES[k] for k in ("condo", "slab", "stucco", "brick", "stone")}; HOME = 4      # the flag of a building where people live, see docs/DATA_FORMAT.md
TALL = 4.6                                              # metres: so high the scan may see something in a mapped thicket and it is still shrubs, which the game draws up to 3.2 m
LEAST, AREA, REACH = 7, 180, 22                         # metres high and square metres: smaller ones are houses, which step 16 looks after; metres from a wall to the middle of its street
HARD = (0, 1, 3, 5, 6, 7, 11, *range(18, 31))           # streets, sidewalks, paths, lanes, bike paths, the seawall and every other paving, by the numbers in src/city/tile.worker.js. Many of them lie on top of a lawn
DEEP, FOOT = 2.2, .8                                    # metres: a narrower strip of lawn gets no hedge at its other side; how far the shrubs stand from the wall
SPREAD, LOWEST = .72, .5                                # half the width at which src/world/gardens.js draws a shrub in a park, over its height; a shrub without room for this many metres of height is left out


def fit(x, y, tall, room):
    """Shrubs in parks beside paving, steps or water: each moves up to 1.6 m to where it has room and is no larger than that room, so that none leans over a path or stands
    in a pond. room(x, y): metres to the nearest thing that is not lawn, 0 on it. Returns places and heights, height 0: no room at all."""
    x, y, tall = np.array(x, float), np.array(y, float), np.array(tall, float); have = room(x, y); k = np.flatnonzero(have < tall * SPREAD)
    if len(k):
        turn = np.arange(8) * np.pi / 4; step = np.array([(0, 0)] + [(d * np.cos(a), d * np.sin(a)) for d in (.8, 1.6) for a in turn]); X, Y = x[k, None] + step[:, 0], y[k, None] + step[:, 1]
        R = room(X.ravel(), Y.ravel()).reshape(X.shape); good = np.minimum(R, tall[k, None] * SPREAD) - .1 * np.hypot(*step.T); b = good.argmax(1); n = np.arange(len(k)); x[k], y[k], have[k] = X[n, b], Y[n, b], R[n, b]      # no farther than it needs to
    tall = np.minimum(tall, have / SPREAD); return x, y, np.where(tall < LOWEST, 0, tall)


def below():
    """Where a bridge lies above the ground, once per metre: the scan sees its roadway over the banks as it sees a shrub, and nothing grows there without light and rain."""
    return np.isfinite(np.load(CACHE / "deck1.npy")) if (CACHE / "deck1.npy").exists() else np.zeros((H // 2, W // 2), bool)


class Yards:
    def __init__(self):
        self.lines, self.things, self.poles, self.count = [], [], [], collections.Counter()
        tiles = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; self.soft = lawns(tiles); self.lawn = STRtree(self.soft); hard = shapely.buffer(lawns(tiles, HARD), .25)      # some sidewalks and paths lie on top of a lawn
        ways = [LineString([(a + m["x"], b + m["y"]), (c + m["x"], d + m["y"])]).buffer(w / 2 + .45, cap_style="square") for m, t in tiles.values() if "path" in t for a, b, c, d, w in t["path"].reshape(-1, 5) / 50]
        self.all = [b for b in buildings()]; homes = read("homes.bin")[1]; self.known = {tuple(k) for k in homes["key"].reshape(-1, 3)[homes["style"] != STYLES["brick"]].tolist()}
        for b in self.all: b["solid"] = shapely.union_all([Polygon(r[0]).buffer(0) for r, z0, _ in b["parts"] if z0 < b["front"] + 1.5])
        m, a = read("gardens.bin"); done, first = [], 0; x0, y0 = CFG["grid"][0] - OX, CFG["grid"][1] - OY      # what the houses' gardens have already
        for i, j, last, *_ in a["tiles"].reshape(-1, 5): done += [LineString([(p, q), (p + u + .01, q + v)]).buffer(1) for p, q, u, v in zip(a["lx"][first:last] * m["unit"] + x0 + i * 400, a["ly"][first:last] * m["unit"] + y0 + j * 400, a["lu"][first:last] * m["unit"], a["lv"][first:last] * m["unit"])]; first = last
        self.shut = STRtree(kept := ways + done + list(hard) + [b["solid"].buffer(.3) for b in self.all if not b["solid"].is_empty]); self.kept = kept
        self.roads = [LineString(s["line"]) for s in streets() if len(s["line"]) > 1 and s["cls"] not in ("alley", "service")]; self.road = STRtree(self.roads); lots = [r["g"] for r in city_layer("parcels")]; self.lots, self.lot = lots, STRtree(lots)

    def free(self, x, y):
        """Whether lawn lies here and nothing stands on it, for many places at once."""
        p = shapely.points(x, y); ok = np.zeros(len(p), bool); ok[self.lawn.query(p, "intersects")[0]] = True; ok[self.shut.query(p, "intersects")[0]] = False; return ok

    def room(self, x, y):
        """Metres from each place to the nearest paving, wall, water, bridge or ground of a landmark model, up to 5, and 0 where no lawn is."""
        if not hasattr(self, "wet"): own = shapely.get_parts(built()); self.stop = STRtree([*self.kept, *own[~shapely.is_empty(own)]]); self.wet = ndi.distance_transform_edt(~(np.load(CACHE / "sea.npy") | below()))
        d, p = np.full(len(x), 5.), shapely.points(x, y); (i, _), far = self.stop.query_nearest(p, max_distance=5, all_matches=False, return_distance=True); d[i] = far; on = np.zeros(len(x), bool); on[self.lawn.query(p, "intersects")[0]] = True
        a, b = (np.clip(np.floor(v).astype(int), 0, n - 1) for v, n in ((y - (Y0 - OY), self.wet.shape[0]), (x - (X0 - OX), self.wet.shape[1]))); return np.where(on, np.minimum(d, np.maximum(0, self.wet[a, b] - .5)), 0)

    def street(self, x, y, n):
        """Metres from a wall or an edge to the middle of the street that it looks at, or None."""
        k = self.road.query_nearest(Point(x, y), max_distance=REACH, all_matches=False)
        if not len(k): return None
        l = self.roads[k[0]]; q = l.interpolate(l.project(Point(x, y))); d = np.array([q.x - x, q.y - y]); return float(np.hypot(*d)) if d @ n > .75 * np.hypot(*d) else None

    def row(self, a, u, s, put):
        """Calls put(from, to) for every stretch of free ground along a line, s: metres along it."""
        ok = self.free(a[0] + u[0] * s, a[1] + u[1] * s); cut = np.flatnonzero(np.diff(np.concatenate([[0], ok.astype(int), [0]])))
        for p, q in zip(cut[::2], cut[1::2] - 1):
            if s[q] - s[p] > 1.4: put(s[p], s[q])

    def plant(self, x, y, kind, size): self.things.append((x, y, kind, size, dice(x, y, 9))); self.count["plants"] += 1

    def bed(self, a, u, n, L, seed):
        """Shrubs in a strip of earth at the foot of a wall."""
        mood, o = dice(*seed, 3), a + n * FOOT
        def put(p, q):
            self.lines.append((*(o + u * p), *(o + u * q), garden.BED, 1.3)); self.count["metres of beds"] += q - p; s = p + .4
            while s < q - .2:
                x, y = o + u * s + n * (.15 * dice(s, *seed)); k = dice(x, y, 5); s += (.8 if mood > .7 else 1.) + .7 * dice(x, y, 6)
                self.plant(x, y, garden.BALL if mood > .7 else garden.BLOOM if k < .3 else garden.GRASSES if k > .94 else garden.BUSH, (.6 if mood > .7 else .65) + (.2 if mood > .7 else .65) * dice(x, y, 7))
        self.row(o, u, np.arange(.4, L - .3, .3), put)

    def block(self, b):
        g = shapely.simplify(max(shapely.get_parts(b["solid"]), key=lambda q: q.area), .3); r = np.asarray(shapely.orient_polygons(g).exterior.coords); seed = tuple(round(float(v)) for v in r[0])
        for a, c in zip(r, r[1:]):
            L = float(np.hypot(*(c - a)))
            if L < 2.4: continue
            u = (c - a) / L; n = np.array([u[1], -u[0]]); m = (a + c) / 2; at = self.street(*m, n)
            if dice(*np.round(m), 1) < (.85 if at else .4): self.bed(a, u, n, L, seed)
        for k in self.lot.query(g.representative_point(), "intersects")[:1]: self.edge(self.lots[k], seed)

    def edge(self, lot, seed):
        """Along the sidewalk: a low clipped hedge, a loose row of shrubs, or nothing at all."""
        style, high = dice(*seed), .55 + .4 * dice(*seed, 1); ring = np.asarray(shapely.orient_polygons(max(shapely.get_parts(shapely.simplify(lot, .3)), key=lambda q: q.area)).exterior.coords)
        if style > .62: return
        for a, c in zip(ring, ring[1:]):
            L = float(np.hypot(*(c - a)))
            if L < 4: continue
            u = (c - a) / L; n = np.array([u[1], -u[0]]); s = np.arange(.6, L - .5, .3)
            if self.street(*(a + c) / 2, n) is None: continue
            inset = next((d for d in (.6, 1., 1.5, 2.1) if self.free(*(a - n * d + u * s[:, None]).T).mean() > .5), None)
            if inset is None or not self.free(*(a - n * (inset + DEEP) + u * s[:, None]).T).mean() > .3: continue
            o = a - n * inset
            def put(p, q):
                if style < .45: self.lines.append((*(o + u * p), *(o + u * q), garden.HEDGE, high)); self.count["metres of hedge"] += q - p; return
                for t in np.arange(p + .3, q, 1.25): x, y = o + u * t; self.plant(x, y, garden.BLOOM if style < .53 else garden.BUSH, .6 + .4 * dice(x, y, 7)) if dice(x, y, 2) < .85 else None
            self.row(o, u, s, put)

    def thickets(self, low=.5, high=3.2, least=6):
        """Shrubs in parks, from the scan: every patch of at least `least` square metres, each shrub as high as the scan there. `high`: what is taller is a tree."""
        if not (CACHE / "dsm.npy").exists(): return print("no laser scan here: parks get no measured shrubs")
        mean = lambda name, how: getattr(np.load(CACHE / name, mmap_mode="r").reshape(H // 2, 2, W // 2, 2), how)(axis=(1, 3)); up = mean("dsm.npy", "max") - mean("dtm.npy", "mean")
        park = burn([shapely.make_valid(r["geometry"]) for r in layer("land_use") if r["class"] in ("park", "garden", "recreation_ground") and "Polygon" in r["geometry"].geom_type], 1.0) > 0
        # where the map has a thicket, what is a little taller is one too: there only a real crown keeps the shrubs away
        wild = burn([shapely.make_valid(r["geometry"]) for r in layer("land") if r["class"] == "scrub" and "Polygon" in r["geometry"].geom_type], 1.0) > 0
        crown = ndi.binary_dilation(up > high, iterations=2); m = ndi.binary_opening((up > low) & ~below() & np.where(wild, up <= TALL, (up <= high) & park & ~crown), np.ones((2, 2))); lab, n = ndi.label(m); size = np.bincount(lab.ravel()); size[0] = 0; m &= (size >= least)[lab]
        j, i = np.nonzero(m); x, y = i + .5 + X0 - OX, j + .5 + Y0 - OY; ok = self.free(x, y); j, i, x, y = j[ok], i[ok], x[ok], y[ok]; tall = np.clip(ndi.median_filter(up, 3)[j, i], low, np.where(wild[j, i], high, 2.5)); taken = np.zeros(m.shape, bool); found = []
        for k in np.argsort(-tall, kind="stable"):          # the tallest first, and each one keeps the room that it fills
            if taken[j[k], i[k]]: continue
            r = .3 + .62 * tall[k]; a, b = max(0, int(j[k] - r)), max(0, int(i[k] - r)); J, I = np.ogrid[a:int(j[k] + r) + 2, b:int(i[k] + r) + 2]; part = taken[a:int(j[k] + r) + 2, b:int(i[k] + r) + 2]; part |= ((J - j[k]) ** 2 + (I - i[k]) ** 2 <= r * r)[:part.shape[0], :part.shape[1]]
            found.append((x[k] + .6 * (dice(x[k], y[k], 11) - .5), y[k] + .6 * (dice(x[k], y[k], 12) - .5), tall[k], wild[j[k], i[k]]))
        if not found: return
        x, y, tall, wild = np.array(found, float).T; X, Y, high = fit(x, y, tall, self.room); self.count["shrubs in parks moved off the edge"] = int(((X != x) | (Y != y)).sum()); self.count["shrubs in parks without room"] = int((high == 0).sum())
        for u, v, h, w in zip(X, Y, high, wild):
            if h: self.plant(float(u), float(v), garden.THICKET + (not w and dice(u, v, 5) < .2), float(h)); self.count["shrubs in parks"] += 1

    def run(self):
        self.thickets()
        for b in self.all:
            top = max(z for *_, z in b["parts"]) - b["front"]
            if b["style"] in FLATS and top > LEAST and b["solid"].area > AREA and (b["flags"] & HOME or tuple(int(round(v)) for v in (*np.asarray(b["parts"][0][0][0][0]) * 50, b["seed"])) in self.known): self.block(b); self.count["blocks"] += 1
        return self


if __name__ == "__main__":
    y = Yards().run(); print({k: round(v) for k, v in y.count.items()}); garden.write(y, name="yards.bin", source="Lots and lawns: City of Vancouver open data and OpenStreetMap. Shrubs in parks: laser scan of 2016, Natural Resources Canada. Hedges and other shrubs are guesses made by rules.")
