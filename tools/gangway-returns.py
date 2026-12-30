# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""Measure both sides of every Vancouver gangway. Use the public/data/vancouver
directories before and after fitting the panels. --write updates the model's anchors.
Without it, report the gaps as CSV and fail on missing or stale joins. A blank
means no panel on that side within six metres of the first gangway post."""
import argparse, csv, json, sys
from pathlib import Path
import numpy as np, shapely
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "pipeline"))
import container


def panels(base):
    lines, black, posts = [], [], []
    for file in sorted((base / "tiles").glob("*.bin")):
        m, d = container.unpack(file.read_bytes())
        rails = np.flatnonzero(np.isin(d["ok"] & 63, [16, 17, 18, 19]))
        spans, last = dict(m.get("spans", [])), set(m.get("last", []))
        for j, i in enumerate(rails):
            kind = int(d["ok"][i])
            a = d["oa"][i] / 65535 * 2 * np.pi
            normal = np.array([np.cos(a), np.sin(a)])
            offset = [.015, 0, -.1, -.02][(kind & 63) - 16]   # handrail in scatter.js
            centre = [m["x"], m["y"]] + d["oxy"].reshape(-1, 2)[i] / 50 + offset * normal
            arm = normal[::-1] * [1, -1] * (spans.get(j, 200) / 200)
            lines.append([centre - arm, centre + arm])
            black.append(kind == 16)
            posts.extend([True, j in last])
    if not lines: raise ValueError(f"No quay railings in {base}")
    return np.array(lines), np.array(black), np.array(posts)


def water(base):
    # The same one-metre shore mask as Land.ground. Look within one body width
    # outside the opening too, where a turn past the post can reach the water.
    origin = json.loads((base / "city.json").read_text())["extent"][:2]
    m, d = container.unpack((base / "terrain.bin").read_bytes())
    wet = np.unpackbits(d["water"]).reshape(m["rh"], m["rw"])

    def exposed(post, tip, v):
        strip = np.linspace(post, tip, 41)[:, None] + np.linspace(0, .68, 15)[:, None] * v
        x, y = np.floor((strip - origin) / m["rcell"]).astype(int).T
        return wet[y, x].any()

    return exposed


def measure(ways, old, fitted, exposed):
    before, _, _ = old
    after, black, posts = fitted
    original, panels = shapely.linestrings(before), shapely.linestrings(after)
    ends = after.reshape(-1, 2)
    free = cKDTree(ends).query(ends, k=2)[0][:, 1] > .15
    for i, w in enumerate(ways):
        head = np.array(w[:2]); u = np.subtract(w[2:4], head); u /= np.linalg.norm(u)
        for side, v in (("left", u[::-1] * [-1, 1]), ("right", u[::-1] * [1, -1])):
            post = head + v * ((w[5] if len(w) > 5 else 1.5) / 2 + .03)

            def gap(lines, segments):
                land = ((lines - head) @ u).min(axis=1) <= .04
                same = ((lines - head) @ v).mean(axis=1) > 0
                candidates = segments[land & same]
                point = shapely.Point(post)
                d = shapely.distance(candidates, point)
                if not len(d) or d.min() > 6: return None, None
                line = shapely.shortest_line(point, candidates[d.argmin()])
                return round(d.min(), 4), np.array(line.coords[-1])

            was, _ = gap(before, original)
            now, tip = gap(after, panels)
            join = None
            # A wider opening can uncover water even if the old rail never
            # crossed the approach. A return needs a free post within one span.
            # A diagonal panel can change sides when cut. Keep a missing
            # counterpart blank for review, never label that shore as dry.
            risk = exposed(post, tip, v) if was is not None and now is not None and now > was else None
            if risk:
                j = np.linalg.norm(ends - tip, axis=1).argmin()
                if (np.linalg.norm(ends[j] - tip) > .001 or not free[j] or not posts[j] or not black[j // 2]
                        or now > 2 or (tip - head) @ u >= 0 or (tip - head) @ v <= 0 or (tip - ends[j ^ 1]) @ u <= 0):
                    raise ValueError(f"No matching marina post at {w[:2]} on the {side}")
                dx, dy = after[j // 2, 1] - after[j // 2, 0]
                join = [*w[:2], *np.round(tip, 3), round(float(np.arctan2(dx, -dy)), 5)]
            yield [i, side, *w[:2], was, now, risk], join


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("fitted", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    here = ROOT / "cities/vancouver/models"
    ways = json.loads((here / "gangways.json").read_text())["ways"]
    path = here / "gangway-returns.json"
    rows = list(measure(ways, panels(args.original), panels(args.fitted), water(args.fitted)))
    joins = [j for _, j in rows if j]
    if args.write:
        note = "Written by tools/gangway-returns.py. Quay end of a gangway and end of the fitted marina rail, in metres, then the outward angle in radians. Source: the gangways in gangways.json (federal laser scan, the last few a guess) and the quays of the map (OpenStreetMap). The join is estimated."
        path.write_text(json.dumps(dict(_help=note, joins=joins), indent=2) + "\n")
    known = json.loads(path.read_text())["joins"]
    out = csv.writer(sys.stdout)
    out.writerow(["way", "side", "x", "y", "original_m", "fitted_m", "water_near_return", "with_return_m"])
    for row, join in rows:
        out.writerow([*row, 0 if join in known else row[5]])
        if join and join not in known:
            i, side, x, y = row[:4]
            u, v = ways[i][2:4]
            outward = np.array([y - v, u - x]) * (1 if side == "left" else -1)
            same = [p for p in known if p[:2] == [x, y] and np.subtract(p[2:4], [x, y]) @ outward > 0]
            message = f"has {len(same)} model connections"
            if len(same) == 1:
                _, _, tx, ty, angle = same[0]
                distance = np.hypot(tx - join[2], ty - join[3])
                message = f"is off by {distance * 1000:.1f} mm and {abs(angle - join[4]):.5f} rad"
            print(f"Gangway {i} {side} at {x}, {y} {message}", file=sys.stderr)
    if known != joins: sys.exit("Model connections differ from the ends of the cut panels")
