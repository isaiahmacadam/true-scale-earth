# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Paved ways from the doors of larger buildings over their lawn to the sidewalk, drives from their garages, and paving before shops -> `path` in the tiles.

The map says "grass" for the whole ground of an apartment house, and nobody has drawn the last few metres to its door. That there is a way is certain, its
line and width are guesses: straight ahead from the door, as wide as it needs. Nobody walks over grass to a shop window: the ground before a shop is paved over its whole width. Runs after step 19, which places the doors, may run again, and takes about ten seconds."""
import collections
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Polygon
from tiles import *

WIDE = dict(lobby=3., hotel=4.5, home=1.8, garage=0, backdoor=1.2)      # metres; 0: as wide as the door
SOFT = (2, 9, 10)                                        # grass, forest floor and turf, see MAT in 05_ground.py
DEEP, STRIP = 8, 2.4                                     # metres: up to here all the ground before a shop is paved, in strips this wide; where the lawn is deeper, a way leads over it
FAR, GAP = 26, .8                                        # metres: no way is longer, and a strip of paving narrower than this is only a border


def lawns(tiles, kinds=SOFT):
    """All ground that is soft, or of other kinds, as triangles in city metres."""
    out = []
    for m, a in tiles.values():
        j, i = np.divmod(np.flatnonzero(np.isin(a["cells"], kinds)), 50); x, y = i * 8. + m["x"], j * 8. + m["y"]      # squares of 8 m that are of these kinds all over
        out.append(np.stack([np.column_stack(c) for c in ((x, y), (x + 8, y), (x + 8, y + 8))], 1)); out.append(np.stack([np.column_stack(c) for c in ((x, y), (x + 8, y + 8), (x, y + 8))], 1))
        v0 = t0 = 0
        for mat, nv, ni in zip(a["gmat"], a["gnv"].astype(int), a["gni"].astype(int)):
            if mat in kinds and ni: v = a["gv"][v0 * 2:(v0 + nv) * 2].reshape(-1, 2) / 100 + [m["x"], m["y"]]; out.append(v[a["gi"][t0:t0 + ni].astype(int).reshape(-1, 3)])
            v0 += nv; t0 += ni
    return shapely.polygons(np.concatenate(out))


def ahead(a, o, soft, tree):
    """How far the lawn reaches from a door at a, straight ahead: 0 where there is none before it, None where it has no end nearby."""
    ray = LineString([a, a + o * (FAR + 2)]); cuts = sorted((min(d), max(d)) for i in tree.query(ray, "intersects") for q in [shapely.get_coordinates(shapely.intersection(ray, soft[i]))] if len(q) > 1 for d in [(q - a) @ o]); end = .6
    if not cuts or cuts[0][0] > .6: return 0
    for lo, hi in cuts:
        if lo > end + GAP: break
        end = max(end, hi)
    return end if .9 < end < FAR else 0 if end <= .9 else None


def main():
    tiles = {(i, j): read(f"tiles/{i}_{j}.bin") for i, j, *_ in json.loads((OUT / "city.json").read_text())["tiles"]}; kinds = read("shops.bin")[0]["types"]; SHOPS, FURNITURE = kinds.index("lobby"), kinds.index("home"); soft = lawns(tiles); tree = STRtree(soft); count = collections.Counter(); out = collections.defaultdict(list)
    solid = [Polygon(r[0]).buffer(-.05) for b in buildings() for r, z0, z1 in b["parts"] if z0 < b["front"] + 1.5]; stand = STRtree(solid)
    for f in sorted((OUT / "shops").glob("*.bin")):
        m, a = read(f"shops/{f.name}")
        for r, w in zip(a["rec"].reshape(-1, 8), a["wall"].reshape(-1, 4) * m["step"]):
            kind = kinds[r[0]] if r[0] < len(kinds) else ""
            if not kind: continue
            p, q = w[:2], w[2:]; L = float(np.hypot(*(q - p))); d = (q - p) / L; o = np.array([d[1], -d[0]]); mid = (p + q) / 2; key = tuple(int(v) for v in f.stem.split("_")); x, y = tiles[key][0]["x"], tiles[key][0]["y"]
            def pave(a, b, wide, name): out[key].append([round((v - w) * 50) for v, w in zip((*a, *b), (x, y, x, y))] + [round(wide * 50)]); count[name] += 1; count["metres"] += float(np.hypot(*(b - a)))
            if r[0] < SHOPS and kind not in WIDE or r[0] == FURNITURE:
                n = max(1, round(L / STRIP)); at = [p + (q - p) * (i + .5) / n for i in range(n)]; reach = [ahead(c, o, soft, tree) for c in at]; lawn = [v is None or v > DEEP for v in reach]
                for c, v, l in zip(at, reach, lawn):
                    if v or l: pave(c - o * .05, c + o * (2 if l else v + .1), L / n + .02, "strips before shops")
                for c, v in zip(at, reach):              # the map's lawn often ends at the wall or a hand before it: no green line below the window and none in the doorway
                    if v == 0 and len(tree.query(Polygon([c + d * L / n * k + o * e for k, e in ((-.48, -.1), (.48, -.1), (.48, .42), (-.48, .42))]), "intersects")): pave(c - o * .15, c + o * .7, L / n + .02, "borders at shops")
                if not all(lawn): continue
            far = ahead(mid, o, soft, tree)
            if far is None: count["too far"] += 1; continue
            if not far: count["paved already"] += 1; continue
            if len(stand.query(LineString([mid + o * .3, mid + o * far]), "intersects")): count["a building in the way"] += 1; continue
            pave(mid - o * .05, mid + o * (far + .1), min(WIDE.get(kind, 2.4) or L, L + 1), kind)
    for k, (m, a) in tiles.items():
        a = {q: v for q, v in a.items() if q != "path"}
        if out[k]: a["path"] = np.array(out[k], np.int16).reshape(-1)
        write(f"tiles/{k[0]}_{k[1]}.bin", a, m)
    print("ways over lawns:", {k: round(v) for k, v in count.items()})


if __name__ == "__main__": main()
