// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Is the metro on the right side of the ground? Compares what the game shows with the tunnels and bridges of the map
// (cities/<city>/rail-map.json, written by pipeline/12_rail.py) and with its own ground, bridges and buildings:
//   hidden    the map has track in the open here, and the game shows none
//   shown     the game shows track or a guideway, and the map has a tunnel
//   sunk      a track in the open lies below the ground
//   blocked   a street bridge or a building without an opening stands in the way of the trains
//   vanish    trains appear or disappear in the open: less than a car's length behind a tunnel mouth
// Where we follow another source than the map, "differs" in cities/<city>/rail.json says why.
// usage: node tools/check-rails.mjs [city]        lists the places
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { Terrain } from '../src/city/terrain.js'; import { Site } from '../src/world/site.js';

const STEP = 5, NEAR = 4, CAR = 16.5, TALL = 3.6;       // m between two looks, how far a track may lie beside the map's, a car's length and height
const SHORT = 60, EDGE = 25;                            // a passage below a building is no tunnel, and how exact the ends of tunnels on the map are
const inside = (ring, x, y) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if (ring[i][1] > y !== ring[j][1] > y && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) odd = !odd; return odd; };
const points = (line) => { const o = []; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } o.push(line.at(-1)); return o; };
const long = (line) => line.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
const triples = (p) => Array.from({ length: p.length / 3 }, (_, i) => p.slice(i * 3, i * 3 + 3));

// quick answer to "how far is the nearest of these points", up to `reach`
class Cloud {
  constructor(list, reach) { this.reach = reach; this.cells = new Map(); for (const p of list) { const k = this.key(p[0], p[1]); (this.cells.get(k) || this.cells.set(k, []).get(k)).push(p); } }
  key(x, y) { return `${Math.floor(x / this.reach)},${Math.floor(y / this.reach)}`; }
  far(x, y) { let d = Infinity; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const p of this.cells.get(this.key(x + i * this.reach, y + j * this.reach)) || []) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); return d; }
}

export async function checkRails(city = 'vancouver') {
  const root = new URL('../', import.meta.url), home = new URL(`cities/${city}/`, root), data = new URL(`public/data/${city}/`, root), out = []; if (!existsSync(new URL('rail-map.json', home))) return { spots: [], km: 0 };
  const read = (f) => JSON.parse(readFileSync(new URL(f, home))), open_ = (f) => { const b = gunzipSync(readFileSync(new URL(f, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const man = JSON.parse(readFileSync(new URL('city.json', data))), T = new Terrain(open_('terrain.bin'), man.extent), s = new Site(T); (await import(new URL('models/skytrain.js', home).href)).build(s);
  const { differs = [] } = read('rail.json'), { ways } = read('rail-map.json'), { tracks, idle } = read('models/skytrain.json'), more = existsSync(new URL('models/skytrain-new.json', home)) ? read('models/skytrain-new.json').idle : {}, mouths = s.mouths || [], spots = [];
  const say = (kind, [x, y], what) => { if (differs.some((d) => Math.hypot(d.at[0] - x, d.at[1] - y) < d.radius)) return; const near = spots.find((o) => o.kind === kind && o.what === what && Math.hypot(o.end[0] - x, o.end[1] - y) < STEP * 2.5); if (near) { near.end = [x, y]; near.m += STEP; } else spots.push({ kind, at: [x, y], end: [x, y], m: STEP, what }); };

  // the map: what lies below the ground, and what does not
  const ends = ways.filter((w) => w.kind === 'bridge').flatMap((w) => [w.p[0], w.p.at(-1)]), touches = (p) => ends.some((e) => Math.hypot(e[0] - p[0], e[1] - p[1]) < 3), through = (w) => w.kind === 'tunnel' && long(w.p) < SHORT && touches(w.p[0]) && touches(w.p.at(-1));
  const above = ways.filter((w) => w.kind !== 'tunnel' || through(w)), light = new Cloud(above.flatMap((w) => points(w.p)), EDGE), deep = new Cloud(ways.filter((w) => !above.includes(w)).flatMap((w) => points(w.p)), NEAR + STEP);
  const parts = [...Object.entries(tracks).flatMap(([n, t]) => t.parts.map((q) => ({ n, ...q, line: triples(q.p), runs: true }))), ...Object.entries({ ...idle, ...more }).map(([n, q]) => ({ n, ...q, line: triples(q.p) }))], laid = new Cloud(parts.flatMap((q) => q.line), NEAR + STEP);
  // the height that the track really got: it follows the guideway of the map where there is one
  for (const q of parts) for (const p of q.line) { let d = 1; for (const r of s.laid || []) { const e = Math.hypot(r[0] - p[0], r[1] - p[1]); if (e < d) { d = e; p[2] = r[2]; } } }
  // the last metres of a stretch lie behind a tunnel mouth, where nobody sees them
  const mouthOf = (q, end) => { const line = end ? [...q.line].reverse() : q.line; let far = 0; for (let i = 0; i < line.length && far < 45; i++) { if (mouths.some((m) => Math.hypot(m[0] - line[i][0], m[1] - line[i][1]) < 3.4)) return far; far += q.step; } return null; };
  for (const q of parts) { q.a = mouthOf(q, false); q.b = mouthOf(q, true); q.open = q.line.filter((_, i) => i * q.step >= (q.a ?? -1) + 1 && (q.line.length - 1 - i) * q.step >= (q.b ?? -1) + 1); }

  for (const w of above) if (long(w.p) > 50) for (const [x, y] of points(w.p)) if (laid.far(x, y) > NEAR && Math.min(...mouths.map((m) => Math.hypot(m[0] - x, m[1] - y))) > EDGE * 2) say('hidden', [x, y], w.kind === 'bridge' ? 'a guideway' : 'track on the land');
  for (const q of parts) for (const [x, y] of q.open) if (light.far(x, y) > EDGE) say('shown', [x, y], q.n);
  // every metre over the width of a train, right up to the mouth: a bank may cover just the last steps, or one side
  const sunk = (q, [x, y, z]) => { if (z < (s.land.at(x, y) ?? T.level(x, y)) - .15) say('sunk', [x, y], q.n); };
  const walk = (q, line, stop) => { for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l), u = (b[1] - a[1]) / l, v = -(b[0] - a[0]) / l; for (let k = 0; k <= n; k++) { const p = [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * k / n); if (stop && mouths.some((m) => Math.hypot(m[0] - p[0], m[1] - p[1]) < 1.6)) return; for (const e of [0, -1.2, 1.2]) sunk(q, [p[0] + u * e, p[1] + v * e, p[2]]); } } };
  for (const q of parts) if (q.open.length) { walk(q, q.open, false); if (q.a !== null) walk(q, q.line.slice(0, q.line.indexOf(q.open[0]) + 1).reverse(), true); if (q.b !== null) walk(q, q.line.slice(q.line.indexOf(q.open.at(-1))), true); }

  // the guideway of the map's own tiles, and the buildings
  const grid = man.grid || man.extent, houses = [], slab = [], roads = [];
  for (const [i, j] of man.tiles) {
    const d = open_(`tiles/${i}_${j}.bin`), X = grid[0] + i * man.tile, Y = grid[1] + j * man.tile; for (const [v, t, list] of [[d.rdeckv, d.rdecki, slab], [d.deckv, d.decki, roads]]) for (let k = 0; k < (t?.length || 0); k += 3) list.push([0, 1, 2].map((e) => [X + v[t[k + e] * 2] / 100, Y + v[t[k + e] * 2 + 1] / 100]));
    let q = 0, o = 0; for (let p = 0; p < d.pb.length; p++) for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([X + d.xy[o] / 50, Y + d.xy[o + 1] / 50]); if (!r) houses.push({ ring, lo: d.pz[p * 2] / 100 - 20, hi: d.pz[p * 2 + 1] / 100 - 20, x0: Math.min(...ring.map((c) => c[0])), x1: Math.max(...ring.map((c) => c[0])), y0: Math.min(...ring.map((c) => c[1])), y1: Math.max(...ring.map((c) => c[1])) }); }
  }
  for (const w of ways) if (!above.includes(w)) for (const [x, y] of points(w.p)) if (light.far(x, y) > EDGE && slab.some((t) => inside(t, x, y))) say('shown', [x, y], 'a guideway');
  for (const q of parts) {
    const at = ([x, y, z]) => houses.some((h) => x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1 && h.hi > z + .6 && h.lo < z + TALL && inside(h.ring, x, y)); let was = null;
    for (const p of q.open) { const [x, y, z] = p, d = T.deck(x, y); if (d !== null && d > z + .5 && d - 1.5 < z + TALL && [slab, roads].some((l) => l.some((t) => inside(t, x, y)))) say('blocked', p, `${q.n}: a bridge ${(d - z).toFixed(1)} m above the rail`); const now = at(p); if (was !== null && now !== was && !mouths.some((m) => Math.hypot(m[0] - x, m[1] - y) < STEP + 3)) say('blocked', p, `${q.n}: a building without an opening`); was = now; }
    if (!q.runs) continue; const edge = ([x, y]) => x < man.extent[0] + 8 || y < man.extent[1] + 8 || x > man.extent[2] - 8 || y > man.extent[3] - 8, turns = (p) => Object.values(tracks).some((t) => t.then && Math.hypot(t.parts.at(-1).p.at(-3) - p[0], t.parts.at(-1).p.at(-2) - p[1]) < 1);
    for (const [p, back] of [[q.line[0], q.a], [q.line.at(-1), q.b]]) if (!edge(p) && !turns(p) && !(back >= CAR - q.step / 2)) say('vanish', p, `${q.n}: ${back === null ? 'no tunnel mouth' : `only ${back.toFixed(0)} m behind the mouth`}`);
  }
  return { spots, mouths: mouths.length, km: parts.reduce((n, q) => n + q.open.length * q.step, 0) / 1000 };
}
export const sayRail = (o) => `${o.kind} at ${o.at.slice(0, 2).map((v) => v.toFixed(0)).join(', ')}, ${o.m} m: ${o.what}`;

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const { spots, km, mouths } = await checkRails(process.argv[2]); for (const o of spots) console.log(sayRail(o)); console.log(`${spots.length} places on the wrong side of the ground, on ${km.toFixed(1)} km of track in the open with ${mouths} tunnel mouths`); process.exitCode = spots.length ? 1 : 0; }
