# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Doors at the sidewalk besides shops: lobbies, entrances of homes and hotels, back doors and garage doors -> added to shops/<tile>.bin.

Office blocks first get the look of their decade: where the map records neither material nor colour, step 09 guesses from size and place alone,
and a block of 1910 could stand there as concrete of the seventies. The year comes from the property tax records of its lot; which of the looks
of that time a building gets is still a guess. Then every larger building gets the doors that its kind usually has: a guess. The main door stands on the street of the building's address and
carries its number, both from the city's list of addresses; the others are where they usually are. What somebody knows better
stands in cities/<city>/street/<area>.json and wins, see docs/STREET-LEVEL.md. Runs after step 11 and leaves its shops where they are;
running it again replaces only its own doors. --near east,north,metres lists the buildings there and writes nothing. It stops when an entry of an area names no building, or one that another entry has too."""
import collections, json, re, sys
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from houses import words
from modelled import without
from open_data import DIR, city_layer
from styles import PALETTE, PIERS, QUIET
from tiles import *

# must match ENTRIES in src/city/entries.js; metres of wall each one takes, and the least it can live with
KINDS = dict(lobby=(7, 4.2), hotel=(10, 6), home=(3.4, 2.6), backdoor=(2.6, 2.6), garage=(5.6, 3.6))
CONDO, GLASS, SLAB, BRICK, STUCCO, HOUSE, RIBBON, SHED, STONE = range(9)
KINDS_OF = dict(condo=CONDO, glass=GLASS, slab=SLAB, brick=BRICK, stucco=STUCCO, ribbon=RIBBON, shed=SHED, stone=STONE, piers=CONDO)      # piers: an apartment house with piers from the street to the roof between bays of glass
WORDS = {"at", "seen", "guessed", "note", "look", "sides", "above"}
FIELDS, SHOP_KINDS = 8, 31
DEEP = 2                         # m that the ground at a door may lie below the foot of the wall: further down, on a bluff behind the building, the door would hang in the air or be missing


def usual(style, high, area, shops, homes, address):
    """What a building of this kind usually has -> at its street, at its back. Doors are (kind, place along the front from 0 to 1)."""
    if style in (CONDO, SLAB, STUCCO) and high > 22: return ["lobby"], ["garage", "backdoor"]
    if style in (CONDO, SLAB, STUCCO) and high > 8 and area > 220: return ["home"], ["garage"] if area > 500 else ["backdoor"]
    if style in (GLASS, RIBBON, STONE) and high > 11: return ["lobby"], ["garage", "backdoor"]
    if style == BRICK and high > 22 and not homes: return ["lobby"], ["garage", "backdoor"]
    if style == BRICK and high > 8: return ["home"], ["backdoor"]
    if address and not shops and high > 5.5 and area > 160 and (style in (CONDO, STUCCO) or style == BRICK and homes): return ["home"], ["backdoor"]      # two or three low storeys are home to somebody too
    if style == SHED and area > 150: return ["garage", "backdoor"], []
    return [], ["backdoor"] if shops and area > 120 else []


def look(l):
    """`look` of an entry, or of what stands `above` it, checked: kind of building, colour of the wall, height of a floor."""
    return all(k in ("kind", "wall", "floor") for k in l) and l.get("kind", "brick") in KINDS_OF and bool(re.fullmatch("#[0-9a-f]{6}", l.get("wall", "#000000"))) and 2.4 <= l.get("floor", 3) <= 8


def decades(B):
    """Offices and other working buildings by the year on their lot: brick and stone until 1945, bands of concrete and glass until 1979, then more and more glass."""
    f = DIR / "taxes.parquet"
    if not f.exists(): return 0
    import pyarrow.parquet as pq
    tax = collections.defaultdict(list)
    for r in pq.read_table(f).to_pylist(): tax[r["land_coordinate"]].append(r)
    lots = [r for r in city_layer("parcels") if r["tax_coord"] in tax]; tree = STRtree([r["g"] for r in lots]); on = collections.defaultdict(list)
    for k, b in enumerate(B):
        if b["solid"]: b["high"] = max(z1 for *_, z1 in b["parts"]) - b["front"]; [on[lots[i]["tax_coord"]].append(k) for i in tree.query(max(b["solid"], key=lambda p: p.area).representative_point(), "intersects")]
    new = collections.defaultdict(dict)
    for lot, ks in on.items():
        rows = tax[lot]; years = sorted({int(r["year_built"]) for r in rows if r["year_built"]}); ks = sorted(set(ks))
        if not years or years[-1] - years[0] > 10 and len([k for k in ks if B[k]["high"] > 8]) > 1: continue        # several buildings of different ages: whose year is it?
        if any(r["zoning_classification"] in ("Historical Area", "Residential", "Limited Agriculture") for r in rows) or sum(r["legal_type"] == "STRATA" for r in rows) > 20: continue
        y = years[len(years) // 2]
        for k in ks:
            b = B[k]; known = b["flags"] >> 3 & 3; high = b["high"]
            if b["own"] or b["flags"] & 4 or known in (1, 3) or b["style"] == HOUSE or high < 7 or b["style"] == SHED and high < 13: continue
            n = b["seed"] * 7 % 10; s = (STONE if n < (5 if high > 30 else 2) else BRICK) if y < 1946 else (SLAB if n < 3 else RIBBON) if y < 1980 else (RIBBON if n < (4 if high > 40 else 7) else GLASS) if y < 2000 else (RIBBON if n < 2 else GLASS)
            if s == b["style"]: continue
            word = {STONE: "stone", BRICK: "brick", SLAB: "slab", RIBBON: "ribbon", GLASS: "glassoffice"}[s]; c = (PALETTE if s in (BRICK, STONE) else QUIET)[word]; h = c[b["seed"] % len(c)]
            b["style"] = s; b["floor"] = 3.8 if s == STONE else 3.7 if s == BRICK else 3.75
            if known != 2: b["rgb"] = [int(h[i:i + 2], 16) for i in (1, 3, 5)]
            new[b["tile"]][b["n"]] = b
    for (i, j), l in new.items():
        m, a = read(f"tiles/{i}_{j}.bin"); a = {k: v.copy() for k, v in a.items()}
        for n, b in l.items(): a["bstyle"][n] = b["style"]; a["brgb"][n * 6:n * 6 + 3] = b["rgb"]; a["bz"][n * 4 + 2] = round(b["floor"] * 100)
        write(f"tiles/{i}_{j}.bin", a, m)
    # a concrete slab on a lot without homes is an office or a hospital: 64 in its flags, and the game gives it no balconies
    plain = collections.defaultdict(list)
    for lot, ks in on.items():
        if any("Residential" in (r["zoning_classification"] or "") for r in tax[lot]) or sum(r["legal_type"] == "STRATA" for r in tax[lot]) > 20: continue
        for k in ks:
            if B[k]["style"] == SLAB and not B[k]["own"] and not B[k]["flags"] & 4: plain[B[k]["tile"]].append(B[k]["n"])
    for (i, j), l in plain.items(): m, a = read(f"tiles/{i}_{j}.bin"); a = dict(a, bflag=a["bflag"].copy()); a["bflag"][l] |= 64; write(f"tiles/{i}_{j}.bin", a, m)
    print(sum(map(len, plain.values())), "slabs without balconies")
    return sum(len(l) for l in new.values())


def name(b): x, y = b["parts"][0][0][0][0]; return round(x * 50), round(y * 50), b["seed"]      # as homes.bin names a building: a corner and a number


def told_apart(B):
    """The look that step 13 found for homes and warehouses wins over the one in the tile, as in the game."""
    for b in B: b["own"] = False
    if not (OUT / "homes.bin").exists(): return
    _, a = read("homes.bin"); at = {tuple(k): i for i, k in enumerate(a["key"].reshape(-1, 3).tolist())}
    for b in B:
        i = at.get(name(b)) if b["parts"] else None
        if i is not None: b.update(own=True, style=int(a["style"][i]), rgb=a["rgb"][i * 3:i * 3 + 3].tolist(), floor=a["fh"][i] / 25)


def repaint(B, known):
    """What an area says about the walls goes into homes.bin, the list of buildings whose look is known better than the map tells."""
    rows = {k: e["look"] for k, (_, e) in known.items() if e.get("look")}
    if not rows or not (OUT / "homes.bin").exists(): return
    m, a = read("homes.bin"); a = {k: v.copy() for k, v in a.items()}; at = {tuple(k): i for i, k in enumerate(a["key"].reshape(-1, 3).tolist())}
    for k, l in rows.items():
        b = B[k]; key = name(b); i = at.get(key)
        if i is None:
            i = len(at); at[key] = i
            for n, v in dict(key=key, style=[b["style"]], era=[0], year=[0], rgb=b["rgb"], front=[0], fh=[round(b["floor"] * 25)], seen=[0]).items(): a[n] = np.concatenate([a[n], np.array(v, a[n].dtype)])
        if "kind" in l:
            a["style"][i] = KINDS_OF[l["kind"]]; a["trim"] = np.concatenate([a["trim"], np.zeros(len(a["style"]) - len(a["trim"]), a["trim"].dtype)]); a["trim"][i] = PIERS if l["kind"] == "piers" else a["trim"][i]
        if "wall" in l: a["rgb"][i * 3:i * 3 + 3] = [int(l["wall"][n:n + 2], 16) for n in (1, 3, 5)]
        if "floor" in l: a["fh"][i] = round(l["floor"] * 25)
    write("homes.bin", a, m)


def over(top, foot):
    """Whether one building stands on the other."""
    f = shapely.union_all([Polygon(r[0]).buffer(0) for r, *_ in foot["parts"]]); return sum(Polygon(r[0]).buffer(0).intersection(f).area for r, *_ in top["parts"]) > .6 * sum(Polygon(r[0]).buffer(0).area for r, *_ in top["parts"]) > 0


def split(B, known):
    """An old front with a new tower over it is one building on the map: the parts that begin at `above` become a building of their own, with their own look."""
    for k, (at, e) in list(known.items()):
        if "above" not in e: continue
        b = B[k]; lift = e["above"]["from"] - 3; i, j = b["tile"]; m, a = read(f"tiles/{i}_{j}.bin"); own = np.nonzero(a["pb"] == b["n"])[0]; up = [p for p, (_, z0, _) in zip(own, b["parts"]) if z0 - b["front"] >= lift]
        if up and len(up) < len(own):
            n = len(a["bstyle"]); a = {q: v.copy() for q, v in a.items()}; a["pb"][up] = n
            for q, w in (("bstyle", 1), ("bflag", 1), ("brgb", 6), ("bz", 4), ("btrim", 1)):
                if q in a: a[q] = np.concatenate([a[q], a[q][b["n"] * w:(b["n"] + 1) * w]])
            write(f"tiles/{i}_{j}.bin", a, m); B.append(dict(b, n=n, solid=[], parts=[q for q in b["parts"] if q[1] - b["front"] >= lift])); b["parts"] = [q for q in b["parts"] if q[1] - b["front"] < lift]; top = len(B) - 1
        else: top = next((q for q, o in enumerate(B) if o["tile"] == b["tile"] and o["n"] != b["n"] and o["parts"] and all(z0 - b["front"] >= lift for _, z0, _ in o["parts"]) and over(o, b)), None)      # split already
        if top is None: raise SystemExit(f"{at}: no part of it begins {e['above']['from']} m over the sidewalk")
        known[top] = (at, {"look": {q: v for q, v in e["above"].items() if q != "from"}, "sides": {}})


DOOR, SHOP = 5, 2.8                                       # metres that shops leave for the main door of a tower, and the least a shop keeps then
PLACE = dict(lobby=.5, hotel=.5, home=.5, backdoor=.14, garage=.8)


def entries():
    """The files of the areas, checked: every building once, by a point inside it, with a word on how we know."""
    out, wrong = [], []
    for f in sorted((ROOT / "cities" / CITY / "street").glob("*.json")):
        for k, e in enumerate(json.loads(f.read_text())["buildings"]):
            at = f"{f.name}, building {k + 1} at {e.get('at')}"
            if not (isinstance(e.get("at"), list) and len(e["at"]) == 2): wrong.append(f"{at}: `at` has to be [east, north]"); continue
            if ("seen" in e) == ("guessed" in e): wrong.append(f"{at}: say either `seen` (a link and a date) or `guessed` (why)")
            if set(e) - WORDS: wrong.append(f"{at}: unknown words {sorted(set(e) - WORDS)}")
            up = dict(e.get("above", dict(**{"from": 9}))); high = up.pop("from", 0)
            if not look(up) or not isinstance(high, (int, float)) or high < 6: wrong.append(f"{at}: `above` needs `from`, metres over the sidewalk, and may say kind, wall and floor")
            if not look(e.get("look", {})): wrong.append(f"{at}: `look` may say kind ({', '.join(KINDS_OF)}), wall (#rrggbb) and floor (2.4 to 8 m)")
            for street, doors in e.get("sides", {}).items():
                for d in doors:
                    if not 2 <= len(d) <= 3 or d[0] not in KINDS or not 0 <= d[1] <= 1: wrong.append(f"{at}, {street}: {d} is not [kind, place from 0 to 1] or [kind, place, house number], kinds are {', '.join(KINDS)}")
            out.append((at, e))
    return out, wrong


def addresses(B):
    """The city's addresses of every building -> {building: {street as both maps write it: numbers}}. They hang on the parcel; the nearest building of a parcel takes one."""
    lots = [r["g"] for r in city_layer("parcels")]; out = collections.defaultdict(lambda: collections.defaultdict(list)); rows = [r for r in city_layer("addresses") if r["std_street"] and str(r["civic_number"]).isdigit() and int(r["civic_number"]) < 32000]
    if not lots or not rows: return out
    mid = [shapely.union_all(b["solid"]).representative_point() if b["solid"] else Point(1e7, 1e7) for b in B]; tree, home = STRtree(mid), STRtree(lots)
    for r in rows:
        lot = home.query(r["g"], "within"); near = tree.query(lots[lot[0]], "contains") if len(lot) else tree.query(r["g"], "dwithin", distance=14)
        if not len(near): continue
        big = max(sum(p.area for p in B[k]["solid"]) for k in near); k = min((k for k in near if sum(p.area for p in B[k]["solid"]) > big * .3), key=lambda k: min(p.distance(r["g"]) for p in B[k]["solid"])); out[int(k)][words(r["std_street"])].append(int(r["civic_number"]))
    return out


def docks():
    """Raised loading docks that are the sidewalk today, from cities/<id>/docks.json. -> a function that says how high a dock is at a wall [x, y, x, y], or None where there is none"""
    f = ROOT / "cities" / CITY / "docks.json"; D = []
    for d in json.loads(f.read_text())["docks"] if f.exists() else []:
        a, b = map(np.array, d["line"]); t = (b - a) / np.hypot(*(b - a)); o = np.array([t[1], -t[0]]); D.append((a, t, o, *(np.array(d[k], float).T for k in ("edge", "wall", "top"))))
    def at(w):
        p, q = np.reshape(w, (2, 2)); m = (p + q) / 2
        for a, t, o, edge, wall, top in D:
            s, c = (m - a) @ t, (m - a) @ o; along = abs((q - p) @ t) / np.hypot(*(q - p))
            if edge[0][0] - .5 <= s <= edge[0][-1] + .5 and np.interp(s, *edge) + 1 < c < np.interp(s, *wall) + 1 and along > .8: return round(float(np.interp(s, top[0], top[2])), 2)
    return at


def make_room(walls, shops, still, door, doors):
    """A tower's main door comes before the shops: where they fill the whole front, those on one wall move together and leave `door` metres between two of them, the
    pair nearest the middle, or at one end of a single shop. `shops` are pieces of wall in centimetres and change in place. `still`: walls that must
    stay. `doors`: those that have a place already. A wall with one of them stays as it is, else shops would move over it."""
    best = None
    for a, d, L, o, _ in walls:
        if any(all(abs((p - a) @ o) < .3 and -.3 < (p - a) @ d < L + .3 for p in q) for q in doors): continue
        on = sorted((((w[:2] * .01 - a) @ d, (w[2:] * .01 - a) @ d, k) for k, (w, _) in enumerate(shops) if all(abs((q * .01 - a) @ o) < .15 and -.15 < (q * .01 - a) @ d < L + .15 for q in (w[:2], w[2:]))), key=lambda r: min(r[:2]))
        if not on or any(abs((shops[k][0][:2] + shops[k][0][2:]) * .005 - h).max() < 1 for *_, k in on for h in still): continue
        ends = [sorted(r[:2]) for r in on]; wide = np.array([y - x for x, y in ends]); gaps = [ends[0][0], *(y[0] - x[1] for x, y in zip(ends, ends[1:])), L - ends[-1][1]]
        # not at an end where a shop has windows round the corner
        mine = {k for *_, k in on}; turns = [any(abs(w[n:n + 2] * .01 - q).max() < .3 for k, (w, _) in enumerate(shops) if k not in mine for n in (0, 2)) for q in (a, a + d * L)]
        for j, gap in enumerate(gaps):
            end = j in (0, len(on)); need = door + (.55 if end else .6) - gap
            if end and (len(on) > 1 or turns[j > 0]) or need <= 0: continue
            f = 1 - need / max(.1, (wide - SHOP).sum())
            if f < .15: continue
            off = abs(ends[0][0] + wide[:j].sum() - L / 2) - 20 * f
            if best is None or off < best[0]: best = (off, a, d, on, SHOP + (wide - SHOP) * f, gaps, j, gap + need)
    if not best: return False
    _, a, d, on, wide, gaps, j, room = best; u = 0
    for i, (x, y, k) in enumerate(on):
        u += room if i == j else gaps[i]; l, r = u, u + wide[i]; u = r
        if x > y: l, r = r, l
        shops[k][0][:] = np.round(np.concatenate([a + d * l, a + d * r]) * 100)
    return True


def terrace_walls():
    """The walls between two levels of the street, and the open edges, of the finished tiles: no door stands behind one. -> tree of lines"""
    out = []
    for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]:
        m, a = read(f"tiles/{i}_{j}.bin"); xy, o = a["dedge"].reshape(-1, 2) / 50 + [m["x"], m["y"]], 0
        for n in a["dedgen"].astype(int): out += [LineString(xy[o:o + n])] if n > 1 else []; o += n
    return STRtree(out)


def behind(tree, a, d, L, o, far=1.6):
    """The stretches of the house wall from a along d, L metres long, that have such a wall less than `far` metres before them. o: out of the house"""
    zone = Polygon([a + o * .1, a + d * L + o * .1, a + d * L + o * far, a + o * far]); out = []
    for i in tree.query(zone, "intersects"):
        for g in shapely.get_parts(tree.geometries[i].intersection(zone)):
            u = (shapely.get_coordinates(g) - a) @ d; out.append((float(u.min()) - .3, float(u.max()) + .3))
    return out


def main():
    near = [float(v) for v in sys.argv[sys.argv.index("--near") + 1].split(",")] if "--near" in sys.argv else None; B = buildings(); ways = [(s["name"], LineString(s["line"]), s["w"]) for s in streets() if len(s["line"]) > 1]; wtree = STRtree([w[1] for w in ways]); solid, owner = [], []
    for k, b in enumerate(B):
        b["solid"] = [Polygon(r[0]).buffer(0) for r, z0, z1 in b["parts"] if z0 < b["front"] + 1.5]; solid += b["solid"]; owner += [k] * len(b["solid"])
    told_apart(B); aged = 0 if near else decades(B); homes = addresses(B); tree = STRtree(solid); given, wrong = entries(); known = {}
    for at, e in given:
        hit = {owner[i] for i in tree.query(Point(e["at"]), "intersects")}
        if not hit and not without([e])[0]: print(f"{at}: has a hand-made model now, its line does nothing"); continue
        if len(hit) != 1: wrong.append(f"{at}: {'no building' if not hit else 'more than one building'} there"); continue
        k = hit.pop()
        if k in known: wrong.append(f"{at}: this building is listed twice")
        known[k] = (at, e)
    if wrong: sys.exit("step 19 stopped, nothing was written:\n" + "\n".join(wrong))
    if not near: split(B, known)
    # the shops of step 11, by building, and what else is in their files
    files = {}; edges = terrace_walls()
    for f in sorted((OUT / "shops").glob("*.bin")):
        m, a = read(f"shops/{f.name}"); rec, wall = a["rec"].reshape(-1, FIELDS), a["wall"].reshape(-1, 4); own = rec[:, 0] < SHOP_KINDS; files[f.stem] = (m, rec[own], wall[own])
    at = {(b["tile"], b["n"]): k for k, b in enumerate(B)}; taken, shops = collections.defaultdict(list), collections.defaultdict(list)
    for m, rec, wall in files.values():
        for r, w in zip(rec, wall): k = at.get(((int(r[5]), int(r[6])), int(r[7]))); taken[k].append(w.reshape(2, 2) * m["step"]); shops[k].append((w, r))
    f = ROOT / "cities" / CITY / "rooms.json"; halls = [np.array(r["at"]) for r in json.loads(f.read_text())["rooms"]] if f.exists() else []      # a room you can walk into stays where it is
    G4 = drawn(name="ground4_low.npy"); land = lambda p: float(G4[int(np.clip(p[1] + OY - Y0, 0, G4.shape[0] - 1)), int(np.clip(p[0] + OX - X0, 0, G4.shape[1] - 1))]); steep = 0      # as the game draws it
    out, lost, count, say = collections.defaultdict(list), [], collections.Counter(), []
    for k, b in enumerate(B):
        if not b["solid"] or b["style"] == HOUSE and k not in known: continue
        if known.get(k): b["style"] = KINDS_OF.get(known[k][1].get("look", {}).get("kind"), b["style"])
        high = max(z1 for _, _, z1 in b["parts"]) - b["front"]; area = sum(p.area for p in b["solid"]); front, back = usual(b["style"], high, area, len(taken[k]) or b["flags"] & 1, b["flags"] & 4, k in homes); told = known.get(k)
        if not told and not front and not back and not near or b["style"] == HOUSE and not told: continue
        # its walls: which street each one looks at, and how much room is before it
        sides = collections.defaultdict(list)
        for rings, z0, z1 in b["parts"]:
            if z0 >= b["front"] + 1.5 or z1 - b["front"] < 2.4: continue          # the game raises a low part until a door fits
            r = rings[0]; n = len(r)
            for i in range(n):
                a, c = r[i], r[(i + 1) % n]; L = float(np.hypot(*(c - a)))
                if L < 2.7: continue
                d = (c - a) / L; o = np.array([d[1], -d[0]]); m = (a + c) / 2; best = None
                for j in wtree.query(LineString([m, m + o * 32]), "intersects"):
                    q = LineString([m, m + o * 32]).intersection(ways[j][1]); D = Point(m).distance(q)
                    if best is None or D < best[0]: best = (D, j)
                free = min([Point(m).distance(solid[j].intersection(s)) for s in [LineString([m + o * .3, m + o * (best[0] if best else 14)])] for j in tree.query(s, "intersects")] or [99])
                if best and free > best[0] - ways[best[1]][2] / 2 - 1: sides[ways[best[1]][0] or "street"].append((a, d, L, o, best[0] - ways[best[1]][2] / 2))
                elif free > 4.2: sides[None].append((a, d, L, o, min(free, 6) / 2))
        plan, has = [], []
        if told and "sides" in told[1]: plan = [(None if s == "back" else s, kind, place, *no) for s, l in told[1]["sides"].items() for kind, place, *no in l]
        else:
            named = {s: sum(w[2] for w in l) for s, l in sides.items() if s}; main_ = max(named, key=lambda s: (words(s) in homes[k], named[s])) if named else None
            if main_: plan += [(main_, kind, PLACE[kind]) for kind in front]
            if None in sides: plan += [(None, kind, PLACE[kind]) for kind in back]
        for side, kind, place, *given_no in plan:
            l = sides.get(side)
            if not l: lost.append((told[0], side, kind)) if told else None; continue
            # the walls of one side from left to right, seen from the street; the longest direction says which way that is
            t = max(l, key=lambda w: w[2])[1]; l = sorted((w for w in l if w[1] @ t > .5), key=lambda w: w[0] @ t); lo, hi = l[0][0] @ t, max((w[0] + w[1] * w[2]) @ t for w in l); aim = lo + (hi - lo) * place; want, least = KINDS[kind]
            for again in (0, 1):
                best = None
                for a, d, L, o, walk in l:
                    used = sorted((min(L - .25, max(0, min((p - a) @ d for p in q) - .3)), min(L, max((p - a) @ d for p in q) + .3)) for q in taken[k] if all(abs((p - a) @ o) < .3 for p in q)); u = .25
                    if not told: used = sorted(used + behind(edges, a, d, L, o))
                    for x, y in used + [(L - .25, L)]:
                        if x - u >= least:
                            W = min(want, x - u); mid = min(max((aim - a @ t) / (d @ t), u + W / 2), x - W / 2); off = abs((a + d * mid) @ t - aim) + (want - W) * 2
                            if b["base"] - land(a + d * mid + o * .6) > DEEP: u = max(u, y); steep += 1; continue
                            if best is None or off < best[0]: best = (off, a + d * (mid - W / 2), a + d * (mid + W / 2), walk)
                        u = max(u, y)
                if best or again or kind not in ("lobby", "hotel", "home") or not side or not told and (high <= 22 or kind == "home") or not make_room(l, shops[k], halls, want if kind == "home" else DOOR, taken[k][len(shops[k]):]): break
                for n, (w, _) in enumerate(shops[k]): taken[k][n] = w.reshape(2, 2) * .01
                count["shops moved together for a main door"] += 1
            if not best: lost.append((told[0], side, kind)) if told else None; continue
            p = np.round(np.array([best[1], best[2]]) * 100).astype(np.int32); taken[k].append(p * .01); count[kind] += 1; has.append([side or "back", kind, round(((best[1] + best[2]) / 2 @ t - lo) / (hi - lo), 2)]); i, j = b["tile"]; no = given_no[0] if given_no else min(homes[k].get(words(side), [0])) if side and kind != "backdoor" and kind != "garage" else 0; count["with a number"] += no > 0
            out[f"{i}_{j}"].append(([SHOP_KINDS + list(KINDS).index(kind), 0, 0, int(min(255, max(0, round(best[3] * 10)))), no, i, j, b["n"]], p.reshape(-1)))
        if near and sides:
            c = max(b["solid"], key=lambda p: p.area).representative_point(); far = float(np.hypot(c.x - near[0], c.y - near[1]))
            if far < near[2]: say.append((far, f"at [{c.x:.0f}, {c.y:.0f}]  {next((n for n, v in KINDS_OF.items() if v == b['style']), 'house')}, wall #{bytes(b['rgb']).hex()}, {high:.0f} m high, floors of {b['floor']:.1f} m, {area:.0f} m2 {'  ' + told[0] if told else ''}",
                "   address: " + (", ".join(f"{min(n)}{'-' + str(max(n)) if len(set(n)) > 1 else ''} {s}" for s, n in homes[k].items()) or "none"), "   sides: " + ", ".join(f"{s or 'back'} {sum(w[2] for w in l):.0f} m" for s, l in sides.items()), f"   shops: {len(taken[k]) - len(has)}, doors: " + (", ".join(f"{d[1]} on {d[0]} at {d[2]}" for d in has) or "none")))
    if near:                                            # only say what stands there, write nothing
        for r in sorted(say, key=lambda r: r[0]): print("\n".join(r[1:]))
        return
    repaint(B, known); size = raised = 0; dock = docks()
    for id_ in sorted(set(files) | set(out)):
        m, rec, wall = files.get(id_, (dict(names=[""], step=.01), np.zeros((0, FIELDS), np.int16), np.zeros((0, 4), np.int32))); names = list(m["names"]); none = names.index("") if "" in names else len(names); names += [""] * (none == len(names)); own = out.get(id_, [])
        for r, _ in own: r[1] = r[2] = none
        wall = np.concatenate([wall, np.array([w for _, w in own], np.int32).reshape(-1, 4)]); floors = {k: z for k, w in enumerate(wall) if (z := dock(w * .01)) is not None}; raised += len(floors)
        size += write(f"shops/{id_}.bin", dict(wall=wall.astype(np.int32).reshape(-1), rec=np.concatenate([rec, np.array([r for r, _ in own], np.int16).reshape(-1, FIELDS)]).astype(np.int16).reshape(-1)), {**{q: v for q, v in m.items() if q != "floors"}, "names": names, "step": .01, **({"floors": floors} if floors else {})})
    m, _ = read("shops.bin"); write("shops.bin", {}, dict(types=m["types"][:SHOP_KINDS] + list(KINDS), tiles=sorted(set(files) | set(out))))
    print(aged, "office blocks got the look of their decade;", sum(count[k] for k in KINDS), "doors besides shops", dict(count), raised, "fronts on loading docks;", steep, "places above a bluff left out;", size >> 10, "KB in", len(set(files) | set(out)), "tiles;", len(known), "buildings that somebody described"); [print("  no room for", *x) for x in lost]


if __name__ == "__main__": main()
