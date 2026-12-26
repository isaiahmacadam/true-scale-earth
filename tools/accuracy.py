# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""How true a city is, measured: every building and the ground against the official laser scan, every tree and street lamp against the city's own lists,
and for every building how we know its look. tools/accuracy-page.mjs makes the public report from it.

usage: python tools/accuracy.py <city> <file.json>

It measures what is in public/data now and downloads the scan and the lists from their official hosts each time, so the numbers can't grow old or be written
by hand. That is why the file isn't kept in the project: .github/workflows/publish.yml makes it for each new version. The parts of the city are in
cities/<city>/areas.json. Needs what check_shapes.py and check_lists.py need, and shapely. Takes about five minutes."""
import json, sys
from datetime import date
from pathlib import Path
import numpy as np, shapely

import check_lists, check_shapes
from check_shapes import ROOT, city, conf
import container                                 # from pipeline/, check_lists.py knows the way

# how close: 0 within 1 m of the scan, 1 within 2 m, 2 further off with a reason in exceptions.json, 3 further off, 4 too small to compare
WITHIN = (1.0, 2.0)
# how we know the look: 0 estimated from its neighbours, 1 kind and age are on the city's records, 2 seen on a photo or written down in a record or on the open map, 3 modelled by hand, one by one
ESTIMATED, DATED, SEEN, BY_HAND = range(4)
HOUSE, TALL = 5, 2.5                             # number of the style in pipeline/styles.py. m: what a hand-made model lays lower than this is ground, not a building


def closeness(apart, about, rules):
    """The number above for each building, from its metres above or below the scan."""
    out = np.full(len(apart), 4); known = np.isfinite(apart); d = np.abs(np.nan_to_num(apart)); out[known] = np.where(d <= WITHIN[0], 0, np.where(d <= WITHIN[1], 1, 3))[known]
    for b in np.flatnonzero(out == 3):
        x, y = about["list"][b]["at"] or (1e9, 1e9)
        if any(np.hypot(e["at"][0] - x, e["at"][1] - y) <= 3 and e["why"] != "unexplained" for e in rules): out[b] = 2
    return out


def looks():
    """How we know the look of every building in the tiles, in the order of surface.mjs."""
    base = ROOT / f"public/data/{city}"; dated, seen = set(), set()
    if (base / "homes.bin").exists():
        _, a = container.unpack((base / "homes.bin").read_bytes()); keys = [tuple(k) for k in a["key"].reshape(-1, 3).tolist()]
        dated = {k for k, y in zip(keys, a["year"]) if y}; seen = {k for k, s in zip(keys, a["seen"]) if s}
    written = [e["at"] for f in sorted((ROOT / f"cities/{city}/street").glob("*.json")) for e in json.loads(f.read_text())["buildings"] if "seen" in e]; out = []
    for i, j, *_ in json.loads((base / "city.json").read_text())["tiles"]:
        m, a = container.unpack((base / f"tiles/{i}_{j}.bin").read_bytes()); n = len(a["bstyle"]); first, solid = {}, [[] for _ in range(n)]; q = o = 0
        for b, rings in zip(a["pb"].tolist(), a["pr"].tolist()):
            ring = a["xy"][o:o + 2 * a["rn"][q]].reshape(-1, 2); first.setdefault(b, ring[0]); o += 2 * int(a["rn"][q:q + rings].sum()); q += rings
            if len(ring) > 2: solid[b].append(shapely.Polygon(ring / 50 + [m["x"], m["y"]]).buffer(0))
        here = [p for p in written if m["x"] - 60 < p[0] < m["x"] + 460 and m["y"] - 60 < p[1] < m["y"] + 460]
        for b in range(n):
            flag = int(a["bflag"][b]); key = (int(first[b][0]) + round(m["x"] * 50), int(first[b][1]) + round(m["y"] * 50), int(a["bz"][b * 4 + 3])) if b in first else None
            told = here and any(g.covers(shapely.Point(p)) for g in solid[b] for p in here)
            out.append(SEEN if flag >> 3 & 3 or key in seen or told else DATED if key in dated or a["bstyle"][b] == HOUSE and flag >> 6 else ESTIMATED)
    return out


def shapes_of(cells, w, x0, y0):
    """Outlines of cells of 1 m, for the map: what a hand-made model covers."""
    r, c = cells // w, cells % w; cut = np.flatnonzero((np.diff(cells) != 1) | (np.diff(r) != 0)) + 1; runs = zip(np.split(r, cut), np.split(c, cut))
    g = shapely.union_all([shapely.box(x0 + b[0], y0 + a[0], x0 + b[-1] + 1, y0 + a[0] + 1) for a, b in runs]).buffer(1).buffer(-1).simplify(.9)
    return [[round(float(v)) for p in q.exterior.coords[:-1] for v in p] for q in shapely.get_parts(g) if q.area > 25]


def parts(areas, points):
    """Which area each point lies in, or the nearest one."""
    polys = [shapely.Polygon(a["outline"]) for a in areas]; tree = shapely.STRtree(polys); return tree.nearest(shapely.points(points)) if len(points) else np.zeros(0, int)


def share(n, of): return round(float(n) / of, 4) if of else None


def main(file):
    areas = json.loads((ROOT / f"cities/{city}/areas.json").read_text())["areas"]; rules = [e for e in json.loads((ROOT / f"cities/{city}/exceptions.json").read_text())["list"] if e["rule"] == "scan"]
    about, apart, off, spot, (top, ground, owner) = check_shapes.compare(); w, (x0, y0) = about["w"], about["extent"][:2]; things = about["list"]
    shape = closeness(apart, about, rules); look = [ESTIMATED, *looks()]; tiles = len(look)
    # after the tiles come the hand-made models, and the buildings of the old streets, which are drawn one by one from what a photo or a written source says
    look = np.array(look + [BY_HAND if "rings" not in t else SEEN if t["seen"] else DATED if t["known"] else ESTIMATED for t in things[tiles:]])
    assert all(t is None or t["what"] == "building" for t in things[:tiles]) and all(t["what"] != "building" for t in things[tiles:]), "the lists of buildings don't fit together"

    # the ground that every building covers, so that a tower counts for more than a shed. A model counts with what stands up from the ground
    built = np.flatnonzero((owner > 0) & (top - ground > TALL)); built = built[np.argsort(owner[built], kind="stable")]; edge = np.searchsorted(owner[built], np.arange(len(things) + 1)); size = np.diff(np.append(edge, 0))[:len(things)]; size[-1] = len(built) - edge[-2]
    at = np.array([t["at"] if t and t["at"] else (np.nan, np.nan) for t in things], float); drawn = []
    for b in range(tiles, len(things)):
        if "rings" in things[b]: drawn.append([b, [[v for p in ring for v in p] for ring in things[b]["rings"]]]); continue
        cells = np.sort(built[edge[b]:edge[b] + size[b]])
        if len(cells) < 12: continue
        at[b] = np.mean(cells % w) + x0, np.mean(cells // w) + y0; drawn.append([b, shapes_of(cells, w, x0, y0)])
    there = np.isfinite(at[:, 0]); part = np.full(len(things), -1); part[there] = parts(areas, at[there]); cell_part = part[owner[built]]
    ground_part = parts(areas, np.column_stack([spot % w + x0, spot // w + y0])[::20]); near = off[::20]; lists = {}

    trees, posts = check_lists.drawn(city); sets = conf.get("open_data", {}).get("sets", {})
    for name in ("trees", "lamps"):
        if name not in sets: continue
        places, rows = check_lists.listed(conf, name, check_lists.columns(conf, name))
        if name == "trees": places = places[check_lists.standing(rows)]
        gone = check_lists.alone(places, trees[:, :2] if name == "trees" else check_lists.lamps(posts)); lists[name] = places, ~gone, parts(areas, places)

    def told(a=None):
        """The numbers of one area, or of the whole city."""
        mine = slice(None) if a is None else part == a; s = shape[mine]; n = int((s < 4).sum()); d = np.abs(apart[mine]); d = d[np.isfinite(d)]; c = look[owner[built]][... if a is None else cell_part == a]; g = near if a is None else near[ground_part == a]
        out = dict(buildings=n, within1=share((s == 0).sum(), n), within2=share((s < 2).sum(), n), middle=round(float(np.median(d)), 2) if n else None, explained=int((s == 2).sum()), open=int((s == 3).sum()), ground1=share((g <= 1).sum(), len(g)), ground=round(float(np.median(g)), 2) if len(g) else None,
                   looks=[share((c == k).sum(), len(c)) for k in range(4)], counted=[int(((look == k) & (size > 0) & (part >= 0))[mine].sum()) for k in range(4)])
        for name, (places, here, p) in lists.items(): k = here if a is None else here[p == a]; out[name] = dict(listed=len(k), there=share(k.sum(), len(k))) if len(k) else None
        return out

    source = next((s for s in json.loads((ROOT / f"cities/{city}/sources.json").read_text()) if "height" in s["what"].lower()), {})
    made = dict(city=city, name=conf["name"], date=date.today().isoformat(), scan={k: source.get(k) for k in ("name", "by", "url")}, extent=about["extent"], all=told(), areas=[{**a, "at": [round(v) for v in shapely.Polygon(a["outline"]).representative_point().coords[0]], **told(k)} for k, a in enumerate(areas)],
                shape="".join(map(str, shape)), look="".join(map(str, look)), tiles=tiles, models=drawn, dots={name: [[round(float(v)) for v in p] + [int(h)] for p, h in zip(places, here)] for name, (places, here, _) in lists.items()})
    Path(file).write_text(json.dumps(made, separators=(",", ":"), ensure_ascii=False)); a = made["all"]
    print(f"{a['buildings']} buildings, {a['within1']:.1%} within 1 m of the scan and {a['within2']:.1%} within 2 m, the middle one {a['middle']} m off. Ground: {a['ground1']:.1%} within 1 m")
    for name in lists: print(f"{name}: {a[name]['there']:.1%} of {a[name]['listed']} in the city's list stand there")
    print("looks, by the ground that buildings cover: " + ", ".join(f"{t} {s:.1%} ({n})" for t, s, n in zip(("estimated", "kind and age on record", "seen or on record", "by hand"), a["looks"], a["counted"])))
    for r in made["areas"]: print(f"  {r['name']:42}{r['buildings']:6}  {r['within1']:.0%}  {r['within2']:.0%}  trees {(r.get('trees') or {}).get('there')}  lamps {(r.get('lamps') or {}).get('there')}  looks {r['looks']}")


if __name__ == "__main__":
    if len(sys.argv) < 3: raise SystemExit("Which city, and where should the numbers go? For example: python tools/accuracy.py vancouver .cache/accuracy.json")
    main(sys.argv[2])
