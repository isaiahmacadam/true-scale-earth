// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Do the columns below bridges stand where a real one could? Each has to lie wholly below its deck, and not in a street, on a bike path,
// on a railway or in a house. They once stood in a grid of 33 m that knew nothing of the bridge: of 185, 78 stuck out beside their deck,
// 29 stood in a street and 11 in a house. pipeline/posts.py places them now, and this looks at the finished map.
// usage: node tools/check-columns.mjs [city]        lists every column in the wrong place and exits with an error if there is one
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { HIGH, thick, supports, SHAFT } from '../src/city/columns.js';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';

const WAYS = new Set([0, 6]);       // streets and bike paths
const ROUND = Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6) * .95, Math.sin(k * Math.PI / 6) * .95]).concat([[0, 0]]);

// Every triangle or outline near one of the columns, by what it is
function near(tiles, at) {
  const kept = at.map(() => ({ deck: [], way: [], house: [], rail: [] })), B = 32, grid = new Map(), k = (x, y) => Math.floor(x / B) * 1e5 + Math.floor(y / B); at.forEach(([x, y], n) => { for (const a of [-3, 3]) for (const b of [-3, 3]) { const q = k(x + a, y + b); if (!grid.has(q)) grid.set(q, new Set()); grid.get(q).add(n); } });
  const put = (kind, p) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); for (let i = Math.floor(x0 / B); i <= Math.floor(x1 / B); i++) for (let j = Math.floor(y0 / B); j <= Math.floor(y1 / B); j++) for (const n of grid.get(i * 1e5 + j) || []) { const [x, y] = at[n]; if (x > x0 - 3 && x < x1 + 3 && y > y0 - 3 && y < y1 + 3 && !kept[n][kind].includes(p)) kept[n][kind].push(p); } };
  for (const d of tiles) {
    const { x, y } = d.meta, tri = (kind, v, t, v0 = 0, i0 = 0, n = t.length) => { for (let q = i0; q < i0 + n; q += 3) put(kind, [0, 1, 2].map((e) => [v[v0 + t[q + e] * 2] / 100 + x, v[v0 + t[q + e] * 2 + 1] / 100 + y])); };
    tri('deck', d.deckv, d.decki); tri('deck', d.rdeckv, d.rdecki);
    for (const [mat, nv, ni, v, i, kind, want] of [[d.tmat, d.tnv, d.tni, d.tv, d.ti, 'deck', (m) => m & 128], [d.gmat, d.gnv, d.gni, d.gv, d.gi, 'way', (m) => WAYS.has(m)]]) for (let q = 0, v0 = 0, i0 = 0; q < (mat?.length || 0); v0 += nv[q] * 2, i0 += ni[q], q++) if (want(mat[q])) tri(kind, v, i, v0, i0, ni[q]);
    d.cells.forEach((m, n) => { if (WAYS.has(m)) { const a = x + n % 50 * 8, b = y + Math.floor(n / 50) * 8; put('way', [[a, b], [a + 8, b], [a + 8, b + 8], [a, b + 8]]); } });
    const runs = (n, v, kind, least) => { let o = 0; for (const c of n || []) { if (c >= least) put(kind, Array.from({ length: c }, (_, q) => [v[(o + q) * 2] / 100 + x, v[(o + q) * 2 + 1] / 100 + y])); o += c; } }; runs(d.rn, d.xy, 'house', 3); runs(d.railn, d.rail, 'rail', 2);
  }
  return kept;
}
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const off = (p, x, y) => Math.min(...p.slice(1).map((b, i) => { const a = p[i], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))); return Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t); }));

// What is wrong with columns [x, y, radius]: [[what, x, y]]
export function wrong(tiles, at) {
  return near(tiles, at).flatMap((q, n) => {
    const [x, y, r = 1.1] = at[n], hit = (l) => ROUND.filter(([a, b]) => l.some((p) => inside(p, x + a * r, y + b * r))).length, bad = [];
    if (hit(q.deck) < ROUND.length - 1) bad.push('beside its deck'); if (hit(q.way) > 1) bad.push('in a street or on a bike path'); if (hit(q.house) > 1) bad.push('in a house'); if (q.rail.some((p) => off(p, x, y) < r + .8)) bad.push('on a railway');
    return bad.map((what) => [what, x, y]);
  });
}

// Drive at four faces of every drawn shaft. Isolate each one, even the
// ones over water: neither another wall nor a bank may stop the test bike.
export function rideColumns(man, T, meta) {
  const { x: ox, y: oy } = meta, [x0, y0] = man.grid || man.extent, n = man.tile;
  const id = Math.floor((ox - x0) / n) + '_' + Math.floor((oy - y0) / n);
  const beside = (x, y) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].some(([a, b]) => man.ownDecks?.some((p) => inside(p, x + a, y + b)));
  const drawn = [], bad = [], sides = supports(meta, T, beside, (ring, _, high) => drawn.push({ ring, high }));
  if (drawn.length * SHAFT !== (sides?.length || 0)) throw new Error(id + ': bridge columns and their walls disagree');
  for (const [i, { ring, high }] of drawn.entries()) {
    const city = new Solid(man), tile = { id }, z = Math.min(high - .5, T.ground(ox + ring[0][0], oy + ring[0][1]) + .15);
    city.tiles.set(id, tile); city.decks = null;
    city.wait(tile, { walls: [], rails: [], roofs: [], columns: sides.subarray(i * SHAFT, (i + 1) * SHAFT) });
    for (const k of [0, 2, 5, 7]) for (const speed of [6, 100]) {
      const [ax, ay] = ring[k], [bx, by] = ring[k + 1], x = ox + (ax + bx) / 2, y = oy + (ay + by) / 2;
      const a = Math.atan2(by - ay, bx - ax) - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
      const r = new Rider(city, { surface: () => z }), v = speed / 3.6;
      Object.assign(r, { x: x - c * 1.5, y: y - s * 1.5, z, floor: z, base: z, on: true, a, v });
      for (let step = 0; step < Math.ceil(120 / v); step++) r.roll(1 / 120);
      const gap = (x - r.x) * c + (y - r.y) * s;
      if (Math.abs(gap - .96) > .002 || r.z !== z || Math.abs(r.v) > .01) bad.push(['wrong stop at ' + speed + ' km/h', x, y]);
    }
  }
  return { drawn: drawn.length, bad };
}

export function checkColumns(city = 'vancouver') {
  const data = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', data))), T = landOf(raw('terrain.bin'), man, data);
  const tiles = man.tiles.map(([a, b]) => raw(`tiles/${a}_${b}.bin`)), at = tiles.flatMap(({ meta: m }) => (m.posts || []).flatMap(([x, y, u, v, from, to, ...c]) => c.map((o) => [m.x + x + u * o, m.y + y + v * o, thick(from, to)]))).filter(([x, y]) => { const z = T.deck(x, y); return z !== null && z - T.ground(x, y) >= HIGH; });
  const rides = tiles.map(({ meta }) => rideColumns(man, T, meta));
  return { columns: at.length, drawn: rides.reduce((n, r) => n + r.drawn, 0), wrong: wrong(tiles, at).concat(rides.flatMap((r) => r.bad)) };
}
export const sayColumn = ([what, x, y]) => `a column ${what} at ${x.toFixed(1)}, ${y.toFixed(1)}`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const r = checkColumns(process.argv[2]); for (const q of r.wrong) console.log(sayColumn(q)); console.log(`${r.columns} columns below bridges, ${r.drawn * 8} approaches, ${r.wrong.length} in a wrong place`); process.exitCode = r.wrong.length || !r.columns ? 1 : 0; }
