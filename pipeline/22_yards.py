# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The ground round apartment blocks: beds with shrubs at the foot of the walls, low hedges along the sidewalk, open lawns -> yards.bin.

Step 16 does this for houses. In front of a block of flats stands no garden fence but a strip of lawn, a row of shrubs under the windows and
often a clipped hedge that reaches to the knee. That it is so is well known from photos of the West End and Kitsilano; which block has what is
a guess made by rules from the place, the same in every build. Facts are the lawns, the lots and the doors. Runs after 22_paths, so that every
way to a door stays open, reads nothing of its own, and takes about 20 seconds. src/world/gardens.js draws it together with gardens.bin."""
import collections, importlib
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from open_data import city_layer
from styles import STYLES
from tiles import *

garden = importlib.import_module("16_gardens"); lawns = importlib.import_module("22_paths").lawns; dice = garden.dice
FLATS = {STYLES[k] for k in ("condo", "slab", "stucco", "brick", "stone")}; HOME = 4      # the flag of a building where people live, see docs/DATA_FORMAT.md
LEAST, AREA, REACH = 7, 180, 22                         # metres high and square metres: smaller ones are houses, which step 16 looks after; metres from a wall to the middle of its street
HARD = (0, 1, 7, 27, 28)                                # streets, sidewalks and paths, see tests/cover.js
DEEP, FOOT = 2.2, .8                                    # metres: a narrower strip of lawn gets no hedge at its other side; how far the shrubs stand from the wall


class Yards:
    def __init__(self):
        self.lines, self.things, self.poles, self.count = [], [], [], collections.Counter()
        tiles = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; self.soft = lawns(tiles); self.lawn = STRtree(self.soft); hard = shapely.buffer(lawns(tiles, HARD), .25)      # some sidewalks and paths lie on top of a lawn
        ways = [LineString([(a + m["x"], b + m["y"]), (c + m["x"], d + m["y"])]).buffer(w / 2 + .45, cap_style="square") for m, t in tiles.values() if "path" in t for a, b, c, d, w in t["path"].reshape(-1, 5) / 50]
        self.all = [b for b in buildings()]; homes = read("homes.bin")[1] if (OUT / "homes.bin").exists() else None; self.known = {tuple(k) for k in homes["key"].reshape(-1, 3)[homes["style"] != STYLES["brick"]].tolist()} if homes else set()
        for b in self.all: b["solid"] = shapely.union_all([Polygon(r[0]).buffer(0) for r, z0, _ in b["parts"] if z0 < b["front"] + 1.5])
        m, a = read("gardens.bin"); done, first = [], 0; x0, y0 = (CFG.get("grid", CFG["extent"])[k] - o for k, o in enumerate((OX, OY)))      # what the houses' gardens have already
        for i, j, last, *_ in a["tiles"].reshape(-1, 5): done += [LineString([(p, q), (p + u + .01, q + v)]).buffer(1) for p, q, u, v in zip(a["lx"][first:last] * m["unit"] + x0 + i * 400, a["ly"][first:last] * m["unit"] + y0 + j * 400, a["lu"][first:last] * m["unit"], a["lv"][first:last] * m["unit"])]; first = last
        self.shut = STRtree(kept := ways + done + list(hard) + [b["solid"].buffer(.3) for b in self.all if not b["solid"].is_empty]); self.kept = kept
        self.roads = [LineString(s["line"]) for s in streets() if len(s["line"]) > 1 and s["cls"] not in ("alley", "service")]; self.road = STRtree(self.roads); lots = [r["g"] for r in city_layer("parcels")]; self.lots, self.lot = lots, STRtree(lots)

    def free(self, x, y):
        """Whether lawn lies here and nothing stands on it, for many places at once."""
        p = shapely.points(x, y); ok = np.zeros(len(p), bool); ok[self.lawn.query(p, "intersects")[0]] = True; ok[self.shut.query(p, "intersects")[0]] = False; return ok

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

    def run(self):
        for b in self.all:
            top = max(z for *_, z in b["parts"]) - b["front"]
            if b["style"] in FLATS and top > LEAST and b["solid"].area > AREA and (b["flags"] & HOME or tuple(int(round(v)) for v in (*np.asarray(b["parts"][0][0][0][0]) * 50, b["seed"])) in self.known): self.block(b); self.count["blocks"] += 1
        return self


if __name__ == "__main__":
    y = Yards().run(); print({k: round(v) for k, v in y.count.items()}); garden.write(y, name="yards.bin", source="Lots and lawns: City of Vancouver open data and OpenStreetMap. Hedges and shrubs are guesses made by rules.")
