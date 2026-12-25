// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks straight down on the whole city, four points to the metre, for what somebody on foot sees at their feet:
//   hole    nothing is drawn and there is no water either, so that the sea or the sky shows through
//   buried  grass, soil or rock lies over paving
//   step    two pieces of ground meet at different heights and no curb, wall or riser stands between them
// usage: node tools/check-paving.mjs [city]        SHOW=30 lists more of each kind, KIND=step only one kind, TILES=3_7,4_8 only these, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Walled, hulls, indoors, outlines } from './indoors.mjs';

const CELL = .25, SOFT = new Set([2, 4, 8, 9, 10, 21, 31, 32]), CURB = new Set([12, 16]), SHORE = new Set([13, 15, 17, 31, 32]), NONE = 255;      // m between the points; materials: see M in src/city/tile.worker.js. Rails stand out of their bed as curbs do. Beside the stone or the planks of a shore lies the sea
export const LIMIT = { hole: .2, buried: .4, lies: .02, step: .06, high: 1.5, long: .75 };             // m2 of a hole; m2 of soil over paving and by how much, m; m of height, up to that of a bridge, which is open below, and how many metres of it
const NAMES = 'road sidewalk grass path sand alley bike plaza gravel forest turf paved curb granite concrete planks metal deck seawalk band brickwalk pebble brick fan slab boards setts blockroad brickroad stripe crossbrick shorerock shoresand'.split(' ');

// the triangles of one tile as a picture from above: what lies on top at each point, the highest paving, and how high the faces of walls and curbs reach
export function above({ pos, nor, mat, idx }, n = 1600) {
  const map = (v) => new Float32Array(n * n).fill(v), top = map(-99), what = new Uint8Array(n * n).fill(NONE), dx = map(0), dy = map(0), hard = map(-99), stone = new Uint8Array(n * n).fill(NONE), low = map(99), high = map(-99);
  for (let q = 0; q < idx.length; q += 3) {
    const [a, b, c] = [idx[q], idx[q + 1], idx[q + 2]], m = mat[a * 4], ax = pos[a * 3], ay = -pos[a * 3 + 2], az = pos[a * 3 + 1], bx = pos[b * 3] - ax, by = -pos[b * 3 + 2] - ay, bz = pos[b * 3 + 1] - az, cx = pos[c * 3] - ax, cy = -pos[c * 3 + 2] - ay, cz = pos[c * 3 + 1] - az, w = bx * cy - cx * by;
    const l = Math.hypot(by * cz - bz * cy, bz * cx - bx * cz, w); if (l < 1e-9) continue;
    if (Math.abs(w) / l < .17) {                                                              // a face that stands
      const lo = az + Math.min(0, bz, cz), hi = az + Math.max(0, bz, cz);
      for (const [px, py, ex, ey] of [[0, 0, bx, by], [0, 0, cx, cy], [bx, by, cx - bx, cy - by]]) for (let k = Math.ceil(Math.hypot(ex, ey) / .12), i = 0; i <= k; i++) { const u = (ax + px + ex * i / (k || 1)) / CELL | 0, v = (ay + py + ey * i / (k || 1)) / CELL | 0; if (u < 0 || v < 0 || u >= n || v >= n) continue; const s = v * n + u; if (lo < low[s]) low[s] = lo; if (hi > high[s]) high[s] = hi; }
      continue;
    }
    if (Math.abs(w) < 1e-7) continue; const gx = (bz * cy - cz * by) / w, gy = (cz * bx - bz * cx) / w, soft = SOFT.has(m);
    for (let v = Math.max(0, Math.ceil((ay + Math.min(0, by, cy)) / CELL - .5)); v < n && (v + .5) * CELL <= ay + Math.max(0, by, cy); v++) for (let u = Math.max(0, Math.ceil((ax + Math.min(0, bx, cx)) / CELL - .5)); u < n && (u + .5) * CELL <= ax + Math.max(0, bx, cx); u++) {
      const x = (u + .5) * CELL - ax, y = (v + .5) * CELL - ay, e = (x * cy - cx * y) / w, f = (bx * y - x * by) / w; if (e < -1e-6 || f < -1e-6 || e + f > 1 + 1e-6) continue; const s = v * n + u, z = az + gx * x + gy * y;
      if (z > top[s]) { top[s] = z; what[s] = m; dx[s] = gx; dy[s] = gy; } if (!soft && !CURB.has(m) && z > hard[s]) { hard[s] = z; stone[s] = m; }
    }
  }
  return { n, top, what, dx, dy, hard, stone, low, high };
}

// where two points beside each other lie at different heights, beyond what their own slopes explain, and nothing stands between them
export function stepAt({ n, top, what, dx, dy, low, high }, s, q) {
  if (what[s] === NONE || what[q] === NONE || CURB.has(what[s]) || CURB.has(what[q])) return 0; const g = q === s + 1 ? dx : dy, a = top[s] + g[s] * CELL / 2, b = top[q] - g[q] * CELL / 2, d = Math.abs(a - b);
  if (d < LIMIT.step || d > LIMIT.high || Math.abs(top[s] - top[q]) < LIMIT.step) return 0; const lo = Math.min(a, b), hi = Math.max(a, b), u = s % n, v = s / n | 0; let from = 99, to = -99;
  for (let j = Math.max(0, v - 2); j <= Math.min(n - 1, v + 2); j++) for (let i = Math.max(0, u - 2); i <= Math.min(n - 1, u + 2); i++) { const k = j * n + i; if (low[k] < from) from = low[k]; if (high[k] > to) to = high[k]; }
  return Math.min(to, hi) - Math.max(from, lo) > d * .6 ? 0 : d;
}

async function look({ city, part, of, only }) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), found = [], closed = [];
  for (const name of man.models) { const s = new Walled(T); try { (await import(`../cities/${city}/models/${name}.js`)).build(s); } catch { continue; } if (s.tiles.length) T.addLand(s.tiles); closed.push(...hulls(s, (x, y) => T.level(x, y))); }      // one that fails vanishes from the game too: check-landmarks names it
  let got = null; globalThis.postMessage = (o) => { if (o.ground || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  const shores = [...man.water, ...man.lakes.map((l) => l.p)];
  for (const [k, [i, j]] of man.tiles.entries()) {
    const id = `${i}_${j}`; if (k % of !== part || (only && !only.includes(id))) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); const d = got; if (d.error) throw new Error(d.error);
    const pic = above(d.ground), { n, top, what, hard, stone } = pic, kind = new Uint8Array(n * n), size = new Float32Array(n * n), wet = new Uint8Array(n * n), housed = indoors([...outlines(raw(`tiles/${id}.bin`), (x, y) => T.level(d.x + x, d.y + y)), ...closed.map((l) => [l.map(([x, y]) => [x - d.x, y - d.y])]).filter(([l]) => l.some(([x, y]) => x > 0 && y > 0 && x < n * CELL && y < n * CELL))], n, CELL);
    for (const lake of shores) {                                                              // water, row by row
      const rows = new Map(); for (let a = 0, b = lake.length - 2; a < lake.length; b = a, a += 2) {
        const y0 = (Math.min(lake[a + 1], lake[b + 1]) - d.y) / CELL - .5, y1 = (Math.max(lake[a + 1], lake[b + 1]) - d.y) / CELL - .5;
        for (let v = Math.max(0, Math.ceil(y0)); v < n && v < y1; v++) { const x = ((lake[b] - lake[a]) * (d.y + (v + .5) * CELL - lake[a + 1]) / (lake[b + 1] - lake[a + 1]) + lake[a] - d.x) / CELL - .5, l = rows.get(v); l ? l.push(x) : rows.set(v, [x]); }
      }
      for (const [v, xs] of rows) { xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) wet.fill(1, v * n + Math.min(n, Math.max(0, Math.ceil(xs[q]))), v * n + Math.min(n, Math.max(0, Math.floor(xs[q + 1]) + 1))); }
    }
    for (let s = 0; s < n * n; s++) {
      if (housed[s]) continue; if (what[s] === NONE) { if (!wet[s]) kind[s] = 1; continue; } if (SOFT.has(what[s]) && hard[s] > -99 && top[s] - hard[s] > LIMIT.lies && top[s] - hard[s] < 1.2) { kind[s] = 2; size[s] = top[s] - hard[s]; continue; }
      const h = Math.max(s % n < n - 1 ? stepAt(pic, s, s + 1) : 0, s < n * n - n ? stepAt(pic, s, s + n) : 0); if (h) { kind[s] = 3; size[s] = h; }
    }
    const seen = new Uint8Array(n * n), next = [];
    for (let s = 0; s < n * n; s++) {
      if (!kind[s] || seen[s]) continue; const K = kind[s], beside = {}, tall = []; let c = 0, sx = 0, sy = 0, made = 0, floor = 0, u0 = n, u1 = 0, v0 = n, v1 = 0; next.push(s); seen[s] = 1;
      while (next.length) {
        const q = next.pop(), u = q % n, v = q / n | 0; c++; sx += u; sy += v; tall.push(size[q]); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); if (c % 4 === 1 && T.land?.at(d.x + (u + .5) * CELL, d.y + (v + .5) * CELL) != null) made++;
        for (let b = Math.max(0, v - 1); b <= Math.min(n - 1, v + 1); b++) for (let a = Math.max(0, u - 1); a <= Math.min(n - 1, u + 1); a++) { const r = b * n + a; if (kind[r] === K) { if (!seen[r]) { seen[r] = 1; next.push(r); } } if (what[r] !== NONE && (K !== 2 || r === q)) { beside[what[r]] = (beside[what[r]] || 0) + 1; if (!SOFT.has(what[r])) floor++; } }
        if (K === 2) { const m = stone[q]; beside[m] = (beside[m] || 0) + 1; }
      }
      if (made > c / 8 || (K === 3 && !floor) || (K === 1 && Object.keys(beside).some((m) => SHORE.has(+m)))) continue; const m2 = c * CELL * CELL, long = Math.max(u1 - u0, v1 - v0) * CELL + CELL; tall.sort((a, b) => a - b); if (K === 1 ? m2 < LIMIT.hole : K === 2 ? m2 < LIMIT.buried : long < LIMIT.long) continue;      // a hand-made place brings its own ground
      const names = Object.entries(beside).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([m]) => NAMES[m]).join(', ');
      found.push({ kind: ['hole', 'buried', 'step'][K - 1], x: +(d.x + (sx / c + .5) * CELL).toFixed(1), y: +(d.y + (sy / c + .5) * CELL).toFixed(1), size: +(K === 3 ? long : m2).toFixed(2), high: +tall[tall.length >> 1].toFixed(2), what: K === 1 ? `${m2.toFixed(1)} m² of nothing beside ${names || 'nothing'}` : K === 2 ? `${m2.toFixed(1)} m², ${names}, ${(tall[tall.length >> 1] * 100).toFixed(0)} cm` : `${long.toFixed(1)} m long, ${(tall[tall.length >> 1] * 100).toFixed(0)} cm high, ${names}` });
    }
  }
  return found;
}

// -> { found }: everything in the whole city, worst first
export async function checkPaving(city = 'vancouver', of = Math.min(4, cpus().length), only = process.env.TILES?.split(',')) {
  const parts = await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { paving: true, city, part, of, only } }); w.once('message', ok); w.once('error', no); })));
  return { found: parts.flat().sort((a, b) => b.size - a.size) };
}

if (!isMainThread && workerData?.paving) parentPort.postMessage(await look(workerData));
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { found } = await checkPaving(process.argv[2]), kinds = process.env.KIND ? [process.env.KIND] : ['hole', 'buried', 'step']; if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(found));
  for (const k of kinds) { const l = found.filter((f) => f.kind === k); console.log(`${k}: ${l.length}`); for (const f of l.slice(0, +process.env.SHOW || 12)) console.log(`   ${f.x}, ${f.y}: ${f.what}`); }
}
