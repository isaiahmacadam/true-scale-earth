// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does a piece of a hand-made model hang in the air, far from everything else? The glass of a corner shop once stood over the next street,
// because its place was worked out twice. A piece has to stand on the ground, or touch something that does: its own model, another
// model or a building of the map. What flies or may stay is named in cities/<city>/hanging.json, with the reason.
// usage: node tools/check-hanging.mjs [city] [model...]        lists every loose piece and exits with an error if there is any
import * as THREE from 'three'; import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { availableParallelism } from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { buildingParts } from './check-floating.mjs';

const S = .5, LOW = 1.2, SEA = 1.5, NEAR = 1, LEAST = 1.5;        // metres: cells of the search grid; this close to the ground or the water stands on it; this close to a building touches it; smaller pieces don't count
const N = 65536, H = 2048, cell = (v) => Math.floor(v / S), key = (i, j, k) => ((i + N / 2) * N + j + N / 2) * H + k + 64, x = (q) => Math.floor(q / H / N) - N / 2, y = (q) => Math.floor(q / H) % N - N / 2, z = (q) => q % H - 64;

// every triangle of a finished model, in metres east, north and up
export function triangles(group) {
  const out = [], v = new THREE.Vector3(), M = new THREE.Matrix4(); group.updateMatrixWorld(true);
  group.traverse((o) => { const a = o.isMesh && o.geometry?.attributes.position; if (!a) return; const ix = o.geometry.index, n = ix ? ix.count : a.count;
    for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) { if (o.isInstancedMesh) { o.getMatrixAt(c, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); for (let k = 0; k < n; k++) { v.fromBufferAttribute(a, ix ? ix.getX(k) : k).applyMatrix4(M); out.push(v.x, -v.z, v.y); } } });
  return Float32Array.from(out);
}
// the cells that the surfaces in t pass through; `box` leaves out what lies beyond it
export function cells(t, add, box) {
  for (let n = 0; n < t.length; n += 9) {
    if (box && [0, 1, 2].some((k) => Math.min(t[n + k], t[n + 3 + k], t[n + 6 + k]) > box[3 + k] || Math.max(t[n + k], t[n + 3 + k], t[n + 6 + k]) < box[k])) continue;
    const side = (a, b) => Math.hypot(t[n + a] - t[n + b], t[n + a + 1] - t[n + b + 1], t[n + a + 2] - t[n + b + 2]), m = Math.min(400, Math.ceil(Math.max(side(0, 3), side(3, 6), side(6, 0)) / S * 1.2) || 1);
    for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const p = u / m, q = w / m, r = 1 - p - q; add(cell(t[n] * r + t[n + 3] * p + t[n + 6] * q), cell(t[n + 1] * r + t[n + 4] * p + t[n + 7] * q), cell(t[n + 2] * r + t[n + 5] * p + t[n + 8] * q)); }
  }
}
// the pieces of `all` (cells) that `held` cells don't reach, each as a list of cells
export function loose(all, held) {
  const left = new Set(all), spread = (from) => { const got = [], next = from; for (const q of from) left.delete(q); while (next.length) { const q = next.pop(); got.push(q); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const r = q + (i * N + j) * H + k; if (left.delete(r)) next.push(r); } } return got; };
  spread([...held]); const out = []; for (const q of all) if (left.has(q)) out.push(spread([q])); return out;
}

const open = (city) => { const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', data))); return { root, raw, man, T: landOf(raw('terrain.bin'), man, data) }; };
// one model: its triangles, the cells of the ground it lays itself, and what in it touches neither the ground nor the rest of it
async function look({ root, T }, city, name, all) {
  const s = new Site(T), held = new Set(), seen = new Set(), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], pieces = []; (await import(new URL(`cities/${city}/models/${name}.js`, root).href)).build(s); whole(s); for (const [a, b, c] of s.tiles) cells([...a, ...b, ...c], (i, j, k) => held.add(key(i, j, k)));
  const t = triangles(s.finish()), ground = Float64Array.from(held); for (let n = 0; n < t.length; n++) { box[n % 3] = Math.min(box[n % 3], t[n]); box[n % 3 + 3] = Math.max(box[n % 3 + 3], t[n]); }
  if (all) return { name, t, box, ground, pieces };
  for (const q of held) seen.add(q); cells(t, (i, j, k) => { const q = key(i, j, k); if (seen.has(q)) return; seen.add(q); const X = (i + .5) * S, Y = (j + .5) * S, Z = k * S; if (Z < SEA || Z < Math.max(T.ground(X, Y), T.deck?.(X, Y) ?? -99) + LOW) held.add(q); });
  for (const c of loose(seen, held)) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const q of c) [x(q), y(q), z(q)].forEach((v, k) => { b[k] = Math.min(b[k], v * S); b[k + 3] = Math.max(b[k + 3], v * S + S); }); if (Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= LEAST) pieces.push({ name, cells: new Set(c), box: b }); }
  return { name, t, box, ground, pieces };
}

export async function checkHanging(city = 'vancouver', only = []) {
  const { root, raw, man, T } = open(city), file = new URL(`cities/${city}/hanging.json`, root), may = existsSync(file) ? JSON.parse(readFileSync(file)).models : {}, todo = (man.models || []).map((name) => [name, !!may[name]?.all || only.length > 0 && !only.includes(name)]), made = [];
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: { hanging: city } }), next = () => { const m = todo.shift(); if (m) w.postMessage(m); else w.terminate().then(done); }; w.on('error', fail); w.on('message', (m) => { if (m.name) made.push(m); next(); }); })));
  const pieces = made.flatMap((m) => m.pieces);
  // what touches a building of the map, another model, or a piece that does
  const at = new Map(); for (const p of pieces) for (const q of p.cells) { const k = `${Math.round(x(q) * S)},${Math.round(y(q) * S)}`, l = at.get(k); if (l) l.add(p); else at.set(k, new Set([p])); }
  for (const b of buildingParts(man, raw)) for (const [X, Y] of b.cells) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of at.get(`${X + i},${Y + j}`) || []) if (!p.held && p.box[2] < b.z1 + NEAR && p.box[5] > b.z0 - NEAR) for (const q of p.cells) if (Math.abs(x(q) * S - X) < 2 && Math.abs(y(q) * S - Y) < 2 && z(q) * S < b.z1 + NEAR && z(q) * S > b.z0 - NEAR) { p.held = true; break; }
  for (let again = true; again;) { again = false; for (const p of pieces) if (!p.held) {
    const b = p.box.map((v, k) => v + (k < 3 ? -S : S)), touches = (i, j, k) => { if (p.held) return; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) if (p.cells.has(key(i + u, j + v, k + w))) { p.held = true; return; } };
    for (const m of made) if (m.name !== p.name && !p.held && !m.box.some((v, k) => k < 3 ? v > b[k + 3] : v < b[k - 3])) { const free = pieces.filter((o) => o.name === m.name && !o.held); cells(m.t, (i, j, k) => { const q = key(i, j, k); if (!free.some((o) => o.cells.has(q))) touches(i, j, k); }, b); for (const q of m.ground) touches(x(q), y(q), z(q)); }
    again ||= !!p.held;
  } }
  const places = pieces.filter((p) => !p.held && !(may[p.name]?.places || []).some(([X, Y, r]) => Math.hypot((p.box[0] + p.box[3]) / 2 - X, (p.box[1] + p.box[4]) / 2 - Y) < r)).map(({ name, box: b }) => { const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2]; return { name, at: c, from: b[2], size: [b[3] - b[0], b[4] - b[1], b[5] - b[2]], gap: b[2] - Math.max(T.ground(...c), 0) }; });
  return { models: made.length, places };
}
export const sayHanging = (o) => `${o.name}: a piece of ${o.size.map((v) => v.toFixed(1)).join(' x ')} m at ${o.at.map((v) => v.toFixed(1)).join(', ')} hangs ${o.gap.toFixed(1)} m above the ground`;

if (!isMainThread && workerData?.hanging) { const c = open(workerData.hanging); parentPort.on('message', async ([name, all]) => { const m = await look(c, workerData.hanging, name, all); parentPort.postMessage(m, [m.t.buffer, m.ground.buffer]); }); parentPort.postMessage({}); }
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const { models, places } = await checkHanging(process.argv[2], process.argv.slice(3)); console.log(`${models} models looked at, ${places.length} loose pieces.`); for (const o of places.sort((a, b) => Math.max(...b.size) - Math.max(...a.size))) console.log(sayHanging(o)); process.exitCode = places.length ? 1 : 0;
}
