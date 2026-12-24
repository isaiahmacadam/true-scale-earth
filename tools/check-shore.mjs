// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Three things that were wrong once, looked for in the whole city: a gap between the land and its shore through which one sees the water, a
// boulder that stands in a wall, and a path that leans sideways with the hill.
// The first two are closed by pipeline/seams.py, the third by pipeline/camber.py, both called by pipeline/18_beaches.py.
// usage: node tools/check-shore.mjs [city] [folder of the data]
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs';

const T = 400, F = 2, N = T * F, SAND_BITS = 1023, KERB = .15;                       // m, squares to a metre
export const DROP = .4, HIGH = 2.6, WALL = 2, GRANITE = 9.5;                                        // m that the shore may lie below the edge of the land, m above the water from where only a wall helps, half metres to the nearest wall, m to the seawall path
export const LEAN = .08, PATHS = new Set([3, 6]), FOREST = 9;                                  // rise to the side for each metre. Built paths have about .02; .08 is steeper than a ramp for a wheelchair may be. A trail with forest beside it follows the hill
export const LIMIT = { open: 10, stones: 0, leaning: .03 };                           // m of open edge, boulders in a wall, share of all paths
const STONES = { 34: .575, 35: 1, 36: 1.55, 37: .925 }, CLEAR = .75, wide = (x, y) => .72 + .62 * Math.abs(Math.sin(x * 12.9 + y * 7.7));      // half the width of a boulder, how much of it keeps off a wall, and the size that scatter.js gives it

// the squares of a triangle, in half metres
function fill(m, v, v0, a, b, c, kind) {
  const X = [a, b, c].map((i) => v[v0 + i * 2] / 100 * F - .5), Y = [a, b, c].map((i) => v[v0 + i * 2 + 1] / 100 * F - .5), w = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(w) < 1e-9) return;
  for (let j = Math.max(0, Math.ceil(Math.min(...Y))); j <= Math.min(N - 1, Math.max(...Y)); j++) for (let i = Math.max(0, Math.ceil(Math.min(...X))); i <= Math.min(N - 1, Math.max(...X)); i++) {
    const p = ((X[1] - i) * (Y[2] - j) - (X[2] - i) * (Y[1] - j)) / w, q = ((X[2] - i) * (Y[0] - j) - (X[0] - i) * (Y[2] - j)) / w; if (p >= -1e-6 && q >= -1e-6 && p + q <= 1 + 1e-6) m[j * N + i] = kind; }
}
export function surfaces(d) {
  const m = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) m[j * N + i] = d.cells[(j >> 4) * 50 + (i >> 4)];
  for (let k = 0, v0 = 0, i0 = 0; k < d.gmat.length; v0 += d.gnv[k] * 2, i0 += d.gni[k++]) for (let q = i0; q < i0 + d.gni[k]; q += 3) fill(m, d.gv, v0, d.gi[q], d.gi[q + 1], d.gi[q + 2], d.gmat[k]); return m;
}
// [ax, ay, bx, by] of every piece of a wall by the water, in metres of the tile
const walls = (d) => { const o = []; for (const name of ['shore', 'dedge']) for (let k = 0, a = 0; k < d[name + 'n'].length; a += d[name + 'n'][k++] * 2) for (let q = a; q < a + d[name + 'n'][k] * 2 - 2; q += 2) o.push([0, 1, 2, 3].map((i) => d[name][q + i] / 50)); return o; };
const off = ([ax, ay, bx, by], x, y) => { const u = bx - ax, v = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))); return Math.hypot(x - ax - u * t, y - ay - v * t); };

// level: the height of the land at a place of the tile. granite: is the seawall's own wall there, which comes from seawall.bin?
export function shoreOf(d, level, granite = () => false) {
  const m = surfaces(d), W = walls(d), wall = new Uint8Array(N * N), out = { open: [], stones: [], lean: [], paths: 0 }; for (const [ax, ay, bx, by] of W) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4) + 1; for (let k = 0; k <= n; k++) { const i = (ax + (bx - ax) * k / n) * F | 0, j = (ay + (by - ay) * k / n) * F | 0; if (i >= 0 && j >= 0 && i < N && j < N) wall[j * N + i] = 1; } }
  for (let i = 0; i < d.ok.length; i++) { const r = STONES[d.ok[i] & 63]; if (!r) continue; const x = d.oxy[i * 2] / 50, y = d.oxy[i * 2 + 1] / 50, s = CLEAR * r * wide(x + d.meta.x, y + d.meta.y); if (W.some((w) => off(w, x, y) < s)) out.stones.push([x, y]); }
  if (d.fore?.length) {
    const S = T + 1, z = new Float32Array(S * S); for (let j = 0, k = 0; j < S; j++) for (let i = 0, a = 0; i < S; i++, k++) { a = (a + d.fore[k]) & 65535; z[k] = a ? (a & SAND_BITS) / 100 - 1 : NaN; }
    const strip = (i, j) => { const a = i >> 1, b = j >> 1, u = (i & 1) / 2 + .25, v = (j & 1) / 2 + .25, k = b * S + a; return (z[k] * (1 - u) + z[k + 1] * u) * (1 - v) + (z[k + S] * (1 - u) + z[k + S + 1] * u) * v; };
    for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) {
      if (m[j * N + i] === 255) continue; let low = 9; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m[(j + b) * N + i + a] === 255) { const h = strip(i + a, j + b); if (h < low) low = h; } if (low > 8) continue;
      const g = level((i + .5) / F, (j + .5) / F) + KERB; if (g - low <= DROP || g >= HIGH) continue; let near = false; for (let b = -WALL; b <= WALL && !near; b++) for (let a = -WALL; a <= WALL; a++) if (wall[(j + b) * N + i + a]) { near = true; break; } if (!near && !granite((i + .5) / F, (j + .5) / F)) out.open.push([(i + .5) / F, (j + .5) / F, g - low]); } }
  // which way a path runs comes from its own squares within 3 m
  for (let j = 8; j < N - 8; j += 2) for (let i = 8; i < N - 8; i += 2) {
    if (!PATHS.has(m[j * N + i])) continue; let xx = 0, yy = 0, xy = 0; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) if (PATHS.has(m[(j + b) * N + i + a])) { xx += a * a; yy += b * b; xy += a * b; }
    if (Math.hypot(xx - yy, 2 * xy) < .35 * (xx + yy)) continue; const t = .5 * Math.atan2(2 * xy, xx - yy), u = -Math.sin(t) * .8, v = Math.cos(t) * .8, wood = (q) => m[Math.min(N - 1, Math.max(0, Math.round(j + v * q))) * N + Math.min(N - 1, Math.max(0, Math.round(i + u * q)))] === FOREST; if (wood(8) || wood(-8)) continue; const x = (i + .5) / F, y = (j + .5) / F, rise = Math.abs(level(x + u, y + v) - level(x - u, y - v)) / 1.6; out.paths++; if (rise > LEAN) out.lean.push([x, y, rise]); }
  return out;
}

export function checkShore(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), L = landOf(raw('terrain.bin'), man, base), all = { open: [], stones: [], lean: [], paths: 0 }, P = L.path, own = P ? P.x.reduce((o, x, i) => (P.kind[i] < 2 && P.f[i] & 63 && o.push([x, P.y[i]]), o), []) : [];
  for (const [i, j] of man.tiles) { const d = raw(`tiles/${i}_${j}.bin`), { x, y } = d.meta, o = shoreOf(d, (a, b) => L.level(x + a, y + b), (a, b) => own.some(([u, v]) => Math.abs(u - x - a) < GRANITE && Math.abs(v - y - b) < GRANITE)); all.paths += o.paths; for (const k of ['open', 'stones', 'lean']) for (const q of o[k]) all[k].push([q[0] + x, q[1] + y, q[2]]); }
  return all;
}
const places = (l) => { const seen = []; for (const q of [...l].sort((a, b) => (b[2] || 0) - (a[2] || 0))) if (seen.length < 4 && seen.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 40)) seen.push(q); return seen.length ? `, for example at ${seen.map((q) => `${Math.round(q[0])},${Math.round(q[1])}`).join(' ')}` : ''; };
export const sayShore = (r) => [
  [r.open.length / F <= LIMIT.open, `open edges between the land and its shore: ${r.open.length / F} m, limit ${LIMIT.open}${places(r.open)}`], [r.stones.length <= LIMIT.stones, `boulders that stand in a wall by the water: ${r.stones.length}, limit ${LIMIT.stones}${places(r.stones)}`],
  [r.lean.length <= LIMIT.leaning * r.paths, `paths that lean sideways by more than ${LEAN * 100} in 100: ${(r.lean.length / Math.max(r.paths, 1) * 100).toFixed(1)}%, limit ${LIMIT.leaning * 100}%${places(r.lean)}`]];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const l = sayShore(checkShore(process.argv[2], process.argv[3] ? pathToFileURL(process.argv[3].replace(/\/?$/, '/')) : undefined)); for (const [ok, line] of l) console.log(`${ok ? 'ok   ' : 'WRONG'} ${line}`); process.exitCode = l.every(([ok]) => ok) ? 0 : 1; }
