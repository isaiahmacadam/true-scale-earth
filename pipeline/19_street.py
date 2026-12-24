# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Doors at the sidewalk besides shops: lobbies, entrances of homes and hotels, back doors and garage doors -> added to shops/<tile>.bin.

Office blocks first get the look of their decade: where the map records neither material nor colour, step 09 guesses from size and place alone,
and a block of 1910 could stand there as concrete of the seventies. The year comes from the property tax records of its lot; which of the looks
of that time a building gets is still a guess. Then every larger building gets the doors that its kind usually has: a guess. The main door stands on the street of the building's address and
carries its number, both from the city's list of addresses; the others are where they usually are. What somebody knows better
stands in cities/<city>/street/<area>.json and wins, see docs/STREET-LEVEL.md. Runs after step 11 and leaves its shops where they are;
running it again replaces only its own doors. --near east,north,metres lists the buildings there and writes nothing. It stops when an entry of an area names no building, or one that another entry has too."""
import collections, re, sys
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from houses import words
from open_data import DIR, city_layer
from styles import PALETTE, QUIET
from tiles import *

# must match ENTRIES in src/city/entries.js; metres of wall each one takes, and the least it can live with
KINDS = dict(lobby=(7, 4.2), hotel=(10, 6), home=(3.4, 2.6), backdoor=(2.6, 2.6), garage=(5.6, 3.6))
CONDO, GLASS, SLAB, BRICK, STUCCO, HOUSE, RIBBON, SHED, STONE = range(9)
KINDS_OF = dict(condo=CONDO, glass=GLASS, slab=SLAB, brick=BRICK, stucco=STUCCO, ribbon=RIBBON, shed=SHED, stone=STONE)
WORDS = {"at", "seen", "guessed", "note", "look", "sides"}
FIELDS, SHOP_KINDS = 8, 31


def usual(style, high, area, shops, homes):
    """What a building of this kind usually has -> at its street, at its back. Doors are (kind, place along the front from 0 to 1)."""
    if style in (CONDO, SLAB, STUCCO) and high > 22: return ["lobby"], ["garage", "backdoor"]
    if style in (CONDO, SLAB, STUCCO) and high > 8 and area > 220: return ["home"], ["garage"] if area > 500 else ["backdoor"]
    if style in (GLASS, RIBBON, STONE) and high > 11: return ["lobby"], ["garage", "backdoor"]
    if style == BRICK and high > 22 and not homes: return ["lobby"], ["garage", "backdoor"]
    if style == BRICK and high > 8: return ["home"], ["backdoor"]
    if style == SHED and area > 150: return ["garage", "backdoor"], []
    return [], ["backdoor"] if shops and area > 120 else []


def look(e):
    """`look` of an entry, checked: kind of building, colour of the wall, height of a floor."""
    l = e.get("look", {}); return all(k in ("kind", "wall", "floor") for k in l) and l.get("kind", "brick") in KINDS_OF and bool(re.fullmatch("#[0-9a-f]{6}", l.get("wall", "#000000"))) and 2.4 <= l.get("floor", 3) <= 8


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
        if "kind" in l: a["style"][i] = KINDS_OF[l["kind"]]
        if "wall" in l: a["rgb"][i * 3:i * 3 + 3] = [int(l["wall"][n:n + 2], 16) for n in (1, 3, 5)]
        if "floor" in l: a["fh"][i] = round(l["floor"] * 25)
    write("homes.bin", a, m)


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
            if not look(e): wrong.append(f"{at}: `look` may say kind ({', '.join(KINDS_OF)}), wall (#rrggbb) and floor (2.4 to 8 m)")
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


def main():
    near = [float(v) for v in sys.argv[sys.argv.index("--near") + 1].split(",")] if "--near" in sys.argv else None; B = buildings(); ways = [(s["name"], LineString(s["line"]), s["w"]) for s in streets() if len(s["line"]) > 1]; wtree = STRtree([w[1] for w in ways]); solid, owner = [], []
    for k, b in enumerate(B):
        b["solid"] = [Polygon(r[0]).buffer(0) for r, z0, z1 in b["parts"] if z0 < b["front"] + 1.5]; solid += b["solid"]; owner += [k] * len(b["solid"])
    told_apart(B); aged = 0 if near else decades(B); homes = addresses(B); tree = STRtree(solid); given, wrong = entries(); known = {}
    for at, e in given:
        hit = {owner[i] for i in tree.query(Point(e["at"]), "intersects")}
        if len(hit) != 1: wrong.append(f"{at}: {'no building' if not hit else 'more than one building'} there. One with a model of its own is not in the list"); continue
        k = hit.pop()
        if k in known: wrong.append(f"{at}: this building is listed twice")
        known[k] = (at, e)
    if wrong: sys.exit("step 19 stopped, nothing was written:\n" + "\n".join(wrong))
    # the shops of step 11, by building, and what else is in their files
    files = {}
    for f in sorted((OUT / "shops").glob("*.bin")):
        m, a = read(f"shops/{f.name}"); rec, wall = a["rec"].reshape(-1, FIELDS), a["wall"].reshape(-1, 4); own = rec[:, 0] < SHOP_KINDS; files[f.stem] = (m, rec[own], wall[own])
    at = {(b["tile"], b["n"]): k for k, b in enumerate(B)}; taken = collections.defaultdict(list)
    for m, rec, wall in files.values():
        for r, w in zip(rec, wall): taken[at.get(((int(r[5]), int(r[6])), int(r[7])))].append(w.reshape(2, 2) * m["step"])
    out, lost, count, say = collections.defaultdict(list), [], collections.Counter(), []
    for k, b in enumerate(B):
        if not b["solid"] or b["style"] == HOUSE and k not in known: continue
        if known.get(k): b["style"] = KINDS_OF.get(known[k][1].get("look", {}).get("kind"), b["style"])
        high = max(z1 for _, _, z1 in b["parts"]) - b["front"]; area = sum(p.area for p in b["solid"]); front, back = usual(b["style"], high, area, len(taken[k]) or b["flags"] & 1, b["flags"] & 4); told = known.get(k)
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
            t = max(l, key=lambda w: w[2])[1]; l = sorted((w for w in l if w[1] @ t > .5), key=lambda w: w[0] @ t); lo, hi = l[0][0] @ t, max((w[0] + w[1] * w[2]) @ t for w in l); aim = lo + (hi - lo) * place; want, least = KINDS[kind]; best = None
            for a, d, L, o, walk in l:
                used = sorted((min(L - .25, max(0, min((p - a) @ d for p in q) - .3)), min(L, max((p - a) @ d for p in q) + .3)) for q in taken[k] if all(abs((p - a) @ o) < .3 for p in q)); u = .25
                for x, y in used + [(L - .25, L)]:
                    if x - u >= least:
                        W = min(want, x - u); mid = min(max((aim - a @ t) / (d @ t), u + W / 2), x - W / 2); off = abs((a + d * mid) @ t - aim) + (want - W) * 2
                        if best is None or off < best[0]: best = (off, a + d * (mid - W / 2), a + d * (mid + W / 2), walk)
                    u = max(u, y)
            if not best: lost.append((told[0], side, kind)) if told else None; continue
            p = np.round(np.array([best[1], best[2]]) * 100).astype(np.int32); taken[k].append(p * .01); count[kind] += 1; has.append([side or "back", kind, round(((best[1] + best[2]) / 2 @ t - lo) / (hi - lo), 2)]); i, j = b["tile"]; no = given_no[0] if given_no else min(homes[k].get(words(side), [0])) if side and kind != "backdoor" and kind != "garage" else 0; count["with a number"] += no > 0
            out[f"{i}_{j}"].append(([SHOP_KINDS + list(KINDS).index(kind), 0, 0, int(min(255, max(0, round(best[3] * 10)))), no, i, j, b["n"]], p.reshape(-1)))
        if near and sides:
            c = max(b["solid"], key=lambda p: p.area).representative_point(); far = float(np.hypot(c.x - near[0], c.y - near[1]))
            if far < near[2]: say.append((far, f"at [{c.x:.0f}, {c.y:.0f}]  {next(n for n, v in KINDS_OF.items() if v == b['style'])}, wall #{bytes(b['rgb']).hex()}, {high:.0f} m high, floors of {b['floor']:.1f} m, {area:.0f} m2 {'  ' + told[0] if told else ''}",
                "   address: " + (", ".join(f"{min(n)}{'-' + str(max(n)) if len(set(n)) > 1 else ''} {s}" for s, n in homes[k].items()) or "none"), "   sides: " + ", ".join(f"{s or 'back'} {sum(w[2] for w in l):.0f} m" for s, l in sides.items()), f"   shops: {len(taken[k]) - len(has)}, doors: " + (", ".join(f"{d[1]} on {d[0]} at {d[2]}" for d in has) or "none")))
    if near:                                            # only say what stands there, write nothing
        for r in sorted(say, key=lambda r: r[0]): print("\n".join(r[1:]))
        return
    repaint(B, known); size = 0
    for id_ in sorted(set(files) | set(out)):
        m, rec, wall = files.get(id_, (dict(names=[""], step=.01), np.zeros((0, FIELDS), np.int16), np.zeros((0, 4), np.int32))); names = list(m["names"]); none = names.index("") if "" in names else len(names); names += [""] * (none == len(names)); own = out.get(id_, [])
        for r, _ in own: r[1] = r[2] = none
        size += write(f"shops/{id_}.bin", dict(wall=np.concatenate([wall, np.array([w for _, w in own], np.int32).reshape(-1, 4)]).astype(np.int32).reshape(-1), rec=np.concatenate([rec, np.array([r for r, _ in own], np.int16).reshape(-1, FIELDS)]).astype(np.int16).reshape(-1)), {**m, "names": names})      # and keeps what step 11 says about them, such as the signs of well-known places
    m, _ = read("shops.bin"); write("shops.bin", {}, dict(types=m["types"][:SHOP_KINDS] + list(KINDS), tiles=sorted(set(files) | set(out))))
    print(aged, "office blocks got the look of their decade;", sum(count[k] for k in KINDS), "doors besides shops", dict(count), size >> 10, "KB in", len(set(files) | set(out)), "tiles;", len(known), "buildings that somebody described"); [print("  no room for", *x) for x in lost]


if __name__ == "__main__": main()
