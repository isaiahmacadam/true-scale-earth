// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Do the columns below bridges stand where a real one could? Each has to lie wholly below its deck, and not in a street, on a bike path,
// on a railway or in a house. They once stood in a grid of 33 m that knew nothing of the bridge: of 185, 78 stuck out beside their deck,
// 29 stood in a street and 11 in a house. pipeline/posts.py places them now, and this looks at the finished map.
// usage: node tools/check-columns.mjs [city]        lists every column in the wrong place and exits with an error if there is one
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { HIGH, thick } from '../src/city/columns.js';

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

export function checkColumns(city = 'vancouver') {
  const data = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', data))), T = landOf(raw('terrain.bin'), man, data);
  const tiles = man.tiles.map(([a, b]) => raw(`tiles/${a}_${b}.bin`)), at = tiles.flatMap(({ meta: m }) => (m.posts || []).flatMap(([x, y, u, v, from, to, ...c]) => c.map((o) => [m.x + x + u * o, m.y + y + v * o, thick(from, to)]))).filter(([x, y]) => { const z = T.deck(x, y); return z !== null && z - T.ground(x, y) >= HIGH; });
  return { columns: at.length, wrong: wrong(tiles, at) };
}
export const sayColumn = ([what, x, y]) => `a column ${what} at ${x.toFixed(1)}, ${y.toFixed(1)}`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const r = checkColumns(process.argv[2]); for (const q of r.wrong) console.log(sayColumn(q)); console.log(`${r.columns} columns below bridges, ${r.wrong.length} in a wrong place`); process.exitCode = r.wrong.length || !r.columns ? 1 : 0; }
