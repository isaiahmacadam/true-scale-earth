// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A boat to take at every dock that people can walk onto. Walks every floating dock of the city from the nearest street, finds the places at
// its edge where a boat has room and a way out to open water, and spreads boats over them: one at least, and more on a long marina.
// usage: node tools/find-berths.mjs [--write]     without --write it only says which docks have none, and ends with an error if any does
import { readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { points, readBoats } from '../src/world/fleet.js'; import { Ferries } from '../src/life/ferries.js'; import { plan } from '../cities/vancouver/models/false-creek-ferries.js'; import { room, settle, shut } from '../src/play/boating.js'; import { Rider } from '../src/play/rider.js'; import { VEHICLES } from '../src/play/vehicles.js'; import { around, man } from '../tests/world.js';

const { abs, cos, floor, hypot, max, min, round, sin } = Math, FILE = new URL('../cities/vancouver/boats.json', import.meta.url);
const CELL = .6, WATER = 3, STEP = .5;                    // m: the grids for walking and for water, and the highest step
const EACH = 90, WALK = 900;                              // m: nobody on a dock is further than this from a boat, and how far from a street a dock still counts
const PAST = 8;                                           // m past the ramp: the first boat of a dock lies early on it, so that people on the shore see it
const LEFT = 1.2;                                         // m from the edge of the dock to the middle of the boat

// Does a boat with its side at x, y on the edge of a dock lie below something to walk on, a pier on piles or a gangway? There nobody can stand up on board, and getting out would lead up through the planks
export const covered = (t, sea, x, y, a) => [-2.6, -1.3, 0, 1.3, 2.6].some((p) => [.5, 1.2, 2.1].some((o) => t.surface(x + cos(a) * p + sin(a) * o, y + sin(a) * p - cos(a) * o, sea + 5) > sea + .9));

export async function survey() {
  const raw = gunzipSync(readFileSync(new URL('../public/data/vancouver/marinas.bin', import.meta.url))), d = parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)); Object.assign(man, readBoats(d)); const f = points(d.fxy), piles = [], lots = new Map(), S = man.tile, sea = man.seaLevel, key = (x, y) => `${floor((x - man.grid[0]) / S)},${floor((y - man.grid[1]) / S)}`;
  for (let i = 0; i < d.fk.length; i++) { const x = f[i * 2] / 50, y = f[i * 2 + 1] / 50; if (d.fk[i] === 0) piles.push([x, y]); for (const u of [-120, 0, 120]) for (const v of [-120, 0, 120]) lots.set(key(x + u, y + v), 1); }
  const W = await around((x, y) => lots.has(key(x + S / 2, y + S / 2)), man.models), { T, city, sky, streets } = W; sky.man = man; const r = { t: T, city, sky }, up = (x, y, z) => T.surface(x, y, z + .6), id = (x, y) => floor(x / CELL) * 65536 + floor(y / CELL) + 32768, mid = (k) => { const j = ((k % 65536) + 65536) % 65536; return [((k - j) / 65536 + .5) * CELL, (j - 32768 + .5) * CELL]; };
  const edges = []; for (const t of city.tiles.values()) for (let i = 0, e = t.docks || []; i < e.length; i += 4) if (T.ground(e[i], e[i + 1]) < sea + .5) edges.push([...e.subarray(i, i + 4)]);
  const road = new Set(); for (const s of streets.list) if (!s.deck) for (let i = 0; i + 3 < s.p.length; i += 2) { const [ax, ay, bx, by] = s.p.slice(i, i + 4), L = hypot(bx - ax, by - ay); if (lots.has(key(ax, ay)) || lots.has(key(bx, by))) for (let k = 0; k <= L; k += .5) road.add(id(ax + (bx - ax) * k / (L || 1), ay + (by - ay) * k / (L || 1))); }
  const cross = (ax, ay, bx, by, z) => city.wallsNear(ax, ay).some((w) => { if (w.top < z + .35 || w.bot > z + 1.6) return false; const s = (px, py, qx, qy, x, y) => (qx - px) * (y - py) - (qy - py) * (x - px); return s(ax, ay, bx, by, w.ax, w.ay) * s(ax, ay, bx, by, w.bx, w.by) < 0 && s(w.ax, w.ay, w.bx, w.by, ax, ay) * s(w.ax, w.ay, w.bx, w.by, bx, by) < 0; });
  const around4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], next = (k, z, seen) => { const [x, y] = mid(k), out = []; for (const [p, q] of around4) { const n = k + p * 65536 + q; if (seen.has(n)) continue; const X = x + p * CELL, Y = y + q * CELL, h = up(X, Y, z); if (h < sea + .2 || abs(h - z) > STEP || cross(x, y, X, Y, max(z, h))) continue; out.push([n, h]); } return out; };
  // from a dock to the nearest street, and from there over the whole dock again: how far every place on it is
  const home = new Map(), docks = []; for (const [x, y, a] of edges) {
    const px = x - sin(a) * .6, py = y + cos(a) * .6, k0 = id(px, py), z0 = up(px, py, sea + .6); if (home.has(k0) || abs(z0 - sea - .6) > .3) continue; const seen = new Map([[k0, [z0, null]]]), queue = [k0]; let exit = null, met = null;
    for (let h = 0; h < queue.length && exit === null && !met; h++) { const k = queue[h], z = seen.get(k)[0]; if (road.has(k) && z > sea + .9) { exit = k; break; } for (const [n, u] of next(k, z, seen)) { if (home.has(n) && abs(u - sea - .6) < .3) { met = home.get(n); break; } seen.set(n, [u, k]); queue.push(n); } }
    const dock = met || { exit: null, far: new Map(), edges: [] }; if (!met) docks.push(dock); if (!met && exit !== null) { dock.exit = mid(exit); const way = [[exit, 0]], far = new Map([[exit, 0]]); const z = new Map([[exit, seen.get(exit)[0]]]), path = new Set(); for (let k = exit; k !== null; k = seen.get(k)[1]) path.add(k); for (let h = 0; h < way.length; h++) { const [k, w] = way[h]; if (w > WALK) break; for (const [n, u] of next(k, z.get(k), far)) if (path.has(n) || u < sea + .95) { far.set(n, w + CELL); z.set(n, u); way.push([n, w + CELL]); } } for (const [k, w] of far) if (abs(z.get(k) - sea - .6) < .3) { dock.far.set(k, w); home.set(k, dock); } } else if (!met) for (const [k, [u]] of seen) if (abs(u - sea - .6) < .3) { dock.far.set(k, Infinity); home.set(k, dock); }
  }
  for (const e of edges) { const [x, y, a, L] = e, d = home.get(id(x - sin(a) * .6, y + cos(a) * .6)); d?.edges.push(e); }
  // water that leads out: the largest piece where a boat fits, on a coarse grid
  const boats = []; for (let i = 0; i < man.boats.length; i += 6) boats.push(man.boats.slice(i, i + 5)); const B = new Map(), cell = (x, y) => `${floor(x / 30)},${floor(y / 30)}`; for (const b of boats) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const k = cell(b[0] + u * 30, b[1] + v * 30); B.get(k)?.push(b) || B.set(k, [b]); }
  const taken = (x, y, m) => (B.get(cell(x, y)) || []).some(([X, Y, a, l, w]) => { const c = cos(a), s = sin(a); return abs(c * (x - X) + s * (y - Y)) < l / 2 + m && abs(c * (y - Y) - s * (x - X)) < w / 2 + m; }), wet = new Map(), wid = (x, y) => floor(x / WATER) * 65536 + floor(y / WATER) + 32768, wmid = (k) => { const j = ((k % 65536) + 65536) % 65536; return [((k - j) / 65536 + .5) * WATER, (j - 32768 + .5) * WATER]; };
  const open = (k) => { let v = wet.get(k); if (v === undefined) { const [x, y] = wmid(k); v = lots.has(key(x, y)) && !taken(x, y, 1.4) && [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].every(([p, q]) => !shut(r, x + p, y + q)); wet.set(k, v); } return v; };
  const sail = new Map(), size = []; const piece = (x, y) => { const k0 = wid(x, y); if (!open(k0)) return 0; if (sail.has(k0)) return size[sail.get(k0)]; const n = size.length, st = [k0]; sail.set(k0, n); let c = 0; while (st.length) { const k = st.pop(); c++; for (const [p, q] of around4) { const m = k + p * 65536 + q; if (!sail.has(m) && open(m)) { sail.set(m, n); st.push(m); } } } size.push(c); return c; };
  const tracks = new Ferries(plan, sea).boats.flatMap((b) => b.legs.flatMap((l) => l.p)), OPEN = 3000;       // so many cells of 9 m² are more than any marina basin
  for (const dock of docks) {
    dock.spots = []; dock.long = dock.edges.reduce((s, e) => s + e[3], 0); if (!dock.exit) continue;
    for (const e of dock.edges) for (let [x, y, , L] = e, k = -L / 2 + 2.6; k <= L / 2 - 2.6 + .01; k += 1.5) {
      const a = +(((e[2] % 6.2832) + 6.2832) % 6.2832).toFixed(2), c = cos(a), s = sin(a), X = +(x + cos(e[2]) * k + s * .05).toFixed(1), Y = +(y + sin(e[2]) * k - c * .05).toFixed(1), bx = X + s * LEFT, by = Y - c * LEFT, at = (p, o) => [bx + c * p + s * o, by + s * p - c * o], walk = dock.far.get(id(X - s * .9, Y + c * .9)); if (walk === undefined || covered(T, sea, X, Y, a) || !room(r, bx, by, a) || [[-3.8, 0], [4.2, 0], [0, 2.4], [3, 2.2], [-3, 2.2]].some(([p, o]) => { const q = at(p, o); return shut(r, ...q) || taken(...q, 1); })) continue;
      if (piles.some(([u, v]) => { const p = c * (u - bx) + s * (v - by), o = s * (u - bx) - c * (v - by); return abs(p) < 3.3 && o < 3 && o > -1.05; }) || tracks.some((p) => hypot(p[0] - bx, p[1] - by) < 9)) continue; const free = [[7, 0], [9, 1], [6, 4], [0, 5], [-6, 3]].filter(([p, o]) => piece(...at(p, o)) > OPEN).length; if (free < 2) continue;
      dock.spots.push({ x: X, y: Y, a, walk: round(walk), free });
    }
  }
  return { docks, r, hood: (x, y) => man.neighbourhoods.reduce((a, b) => (hypot(b[1] - x, b[2] - y) < hypot(a[1] - x, a[2] - y) ? b : a))[0] };
}

// Somebody at the helm gets out from there: ahead or back first, then on, straight, in a bow or hard around. One of these ways leads 25 m away
const PLANS = [1, -1].flatMap((go) => [3, 6, 10].flatMap((s) => [0, 1, -1].flatMap((turn) => [0, 1].map((sharp) => [[s, { go }], [12, { go: 1, turn, sharp }]]))));
// ahead: the first press on W must already do it, for two and a half seconds without touching anything
export function wayOut({ t, city, sky }, { x, y, a }, ahead = false) {
  const r = new Rider(city, t), u = x + sin(a) * LEFT, v = y - cos(a) * LEFT; r.sky = sky; r.limit = 45; r.walk = false; r.spec = VEHICLES.motorboat; let far = 0;
  if (ahead) { settle(r, u, v, a); for (let k = 0; k < 75; k++) { r.update(1 / 30, { go: 1, turn: 0, sharp: 0, fast: false }); far = max(far, r.v); } if (r.v < far - .1 || hypot(r.x - u, r.y - v) < 4) return 0; far = 0; }
  for (const plan of ahead ? PLANS.slice(0, PLANS.length / 2) : PLANS) { settle(r, u, v, a); for (const [s, keys] of plan) for (let k = 0; k < s * 30 && far < 25; k++) { r.update(1 / 30, { go: 0, turn: 0, sharp: 0, fast: false, ...keys }); far = max(far, hypot(r.x - u, r.y - v)); } if (far >= 25) break; } return far;
}

// The places: named ones first if they are still good, then on every dock whatever is furthest from a boat, until nobody has far to go
export function spread(docks, r, old = []) {
  const good = (pick, l, ahead) => { const k = ahead ? 'ahead' : 'out'; l = [...l]; for (;;) { const s = pick(l); if (!s || (s[k] ??= wayOut(r, s, ahead) >= 25)) return s; l.splice(l.indexOf(s), 1); } }, best = (pick, l) => good(pick, l, true) || good(pick, l);
  const picked = [], gap = (p, q) => hypot(p.x - q.x, p.y - q.y), far = (p, l) => l.reduce((m, q) => min(m, gap(p, q)), Infinity), put = (dock, s, more) => { dock.boats.push(s); picked.push({ ...s, ...more }); }; for (const d of docks) d.boats = [];
  for (const [x, y, , name, marked] of old) if (name) for (const [, dock] of docks.map((d) => [far({ x, y }, d.spots), d]).filter(([d]) => d < 90).sort((a, b) => a[0] - b[0])) { const s = best((l) => l.reduce((a, b) => (!a || gap(b, { x, y }) < gap(a, { x, y }) ? b : a), null), dock.spots.filter((s) => gap(s, { x, y }) < 90)); if (s) { put(dock, s, { name, marked }); break; } }      // once, on the dock closest to where it was
  for (const dock of docks) {
    const { spots, boats } = dock, add = (s) => put(dock, s); if (!spots.length) continue;
    const cost = (s) => max(s.walk, near + PAST) + (s.free < 3 ? 20 : 0), near = min(...dock.far.values()), first = () => { const l = spots.filter((s) => far(s, picked) > 25); const pick = (l) => l.reduce((a, b) => (!a || cost(b) < cost(a) ? b : a), null), all = l.length ? l : spots, f = good(pick, all); return f && (good(pick, all.filter((s) => cost(s) < cost(f) + 40), true) || f); }; const f = first(); if (!f) continue; if (!boats.some((b) => cost(b) < cost(f) + 15)) add(f);
    for (const ahead of [true, false]) for (;;) { const s = good((l) => { let b = null, m = EACH; for (const s of l) { const d = far(s, boats); if (d > m && far(s, picked) > 25) { m = d; b = s; } } return b; }, spots, ahead); if (!s) break; add(s); }
  } return picked;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { docks, r } = await survey(), file = JSON.parse(readFileSync(FILE)); if (process.argv.includes('--write')) { file.berths = spread(docks, r, file.berths).map((s) => [s.x, s.y, s.a, ...(s.name ? [s.name] : []), ...(s.marked ? [1] : [])]); writeFileSync(FILE, `{\n  "_help": ${JSON.stringify(file._help)},\n  "berths": [\n${file.berths.map((b) => '    ' + JSON.stringify(b).replaceAll(',', ', ')).join(',\n')}\n  ]\n}\n`); }
  const foot = docks.filter((d) => d.exit && d.long > 12), bare = foot.filter((d) => d.spots.length && !file.berths.some(([x, y]) => d.edges.some(([X, Y, a, L]) => { const u = cos(a) * (x - X) + sin(a) * (y - Y), v = cos(a) * (y - Y) - sin(a) * (x - X); return abs(u) < L / 2 + 1 && abs(v) < 1; }))), full = foot.filter((d) => !d.spots.length), at = (d) => d.edges[0].slice(0, 2).map(round).join(', ');
  for (const d of bare) console.log(`WRONG no boat to take at the dock at ${at(d)}, ${round(d.long)} m of edge`); for (const d of full) console.log(`no room for a boat at the dock at ${at(d)}, ${round(d.long)} m of edge`);
  console.log(`${docks.length} docks, ${foot.length} of them reached on foot, ${file.berths.length} boats to take, ${bare.length || 'no'} dock without one`); process.exitCode = bare.length ? 1 : 0;
}
