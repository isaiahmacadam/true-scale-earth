// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds thin strips that stick out of the ground and hold nothing. The side of a step between two pieces of ground is one upright face without
// a back, and the higher ground reaches its upper edge. Where such a face runs on past the end of the step, it stands in the open like a board.
// A real curb, wall or rail has a body: its own top reaches the edge, so it needs no exception here. Looks at the faces that the map draws
// and at those of the hand-made models, as the game draws them, a point every STEP metres along each upper edge.
// usage: node tools/check-stubs.mjs [city]        SHOW=30 lists more, TILES=2_5,2_6 only these, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js';

const STEP = .05, ASIDE = [.02, .05], HIGH = [.03, .6], LONG = .15, PLACE = 3, CELL = 1;      // m: between two looks, how far beside the face the ground is looked for, from which height on and up to which one it counts, how long it has to be, and finds that lie closer than this are one place
const key = (x, y) => Math.floor(x / CELL) * 65536 + Math.floor(y / CELL), mm = (v) => Math.round(v * 500);

// triangles: nine numbers each, x, y and height of three corners. -> every upright face with an upper edge that no other face shares: { a, b: its ends, low: its lowest corner }
export function upright(t) {
  const edges = new Map(), out = [];
  for (let k = 0; k < t.length; k += 9) {
    const ux = t[k + 3] - t[k], uy = t[k + 4] - t[k + 1], uz = t[k + 5] - t[k + 2], vx = t[k + 6] - t[k], vy = t[k + 7] - t[k + 1], vz = t[k + 8] - t[k + 2], w = ux * vy - uy * vx, l = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, w); if (l < 1e-6 || Math.abs(w) / l > .1) continue;
    for (let e = 0; e < 3; e++) { const [a, b, c] = [e, (e + 1) % 3, (e + 2) % 3].map((q) => [t[k + q * 3], t[k + q * 3 + 1], t[k + q * 3 + 2]]), id = [a, b].map((p) => p.map(mm).join()).sort().join('|'), o = edges.get(id); if (o) o.n++; else edges.set(id, { a, b, c, n: 1 }); }
  }
  for (const { a, b, c, n } of edges.values()) {
    const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y); if (n > 1 || L < .02 || Math.abs(b[2] - a[2]) > L) continue;
    const along = ((c[0] - a[0]) * x + (c[1] - a[1]) * y) / L / L; if (c[2] < a[2] + (b[2] - a[2]) * along - .005) out.push({ a, b, low: c[2] });      // the face hangs below this edge
  }
  return out;
}

// what lies level enough to stand on, found by its place
export class Floor {
  constructor() { this.cells = new Map(); this.lists = []; }
  // level: surfaces to stand on, or else upright faces
  add(t, wanted = null, level = true) {
    const list = this.lists.push(t) - 1; for (let k = 0; k < t.length; k += 9) {
      const w = (t[k + 3] - t[k]) * (t[k + 7] - t[k + 1]) - (t[k + 6] - t[k]) * (t[k + 4] - t[k + 1]); if (level ? Math.abs(w) < 1e-7 : Math.abs(w) > .1 * Math.hypot(t[k + 3] - t[k], t[k + 4] - t[k + 1], t[k + 5] - t[k + 2]) * Math.hypot(t[k + 6] - t[k], t[k + 7] - t[k + 1], t[k + 8] - t[k + 2])) continue;
      const i0 = Math.floor(Math.min(t[k], t[k + 3], t[k + 6]) / CELL), i1 = Math.floor(Math.max(t[k], t[k + 3], t[k + 6]) / CELL), j0 = Math.floor(Math.min(t[k + 1], t[k + 4], t[k + 7]) / CELL), j1 = Math.floor(Math.max(t[k + 1], t[k + 4], t[k + 7]) / CELL);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = i * 65536 + j; if (wanted && !wanted.has(c)) continue; const l = this.cells.get(c); if (l) l.push(list, k); else this.cells.set(c, [list, k]); }
    }
  }
  // whether a face crosses the way from p to q
  crossed(p, q) {
    const l = this.cells.get(key(p[0], p[1])) || [], d = [q[0] - p[0], q[1] - p[1]]; for (let i = 0; i < l.length; i += 2) {
      const t = this.lists[l[i]], k = l[i + 1], ex = t[k + 3] - t[k], ey = t[k + 4] - t[k + 1], ez = t[k + 5] - t[k + 2], fx = t[k + 6] - t[k], fy = t[k + 7] - t[k + 1], fz = t[k + 8] - t[k + 2], a = d[1] * fz, b = -d[0] * fz, c = d[0] * fy - d[1] * fx, w = ex * a + ey * b + ez * c; if (Math.abs(w) < 1e-9) continue;
      const x = p[0] - t[k], y = p[1] - t[k + 1], z = p[2] - t[k + 2], u = (x * a + y * b + z * c) / w; if (u < 0 || u > 1) continue; const g = y * ez - z * ey, h = z * ex - x * ez, m = x * ey - y * ex, v = (d[0] * g + d[1] * h) / w, r = (fx * g + fy * h + fz * m) / w; if (v >= 0 && u + v <= 1 && r >= 0 && r <= 1) return true;
    } return false;
  }
  // the highest surface here that lies no higher than `most`, or null
  at(x, y, most) {
    let best = null; const l = this.cells.get(key(x, y)) || []; for (let q = 0; q < l.length; q += 2) {
      const t = this.lists[l[q]], k = l[q + 1], bx = t[k + 3] - t[k], by = t[k + 4] - t[k + 1], cx = t[k + 6] - t[k], cy = t[k + 7] - t[k + 1], px = x - t[k], py = y - t[k + 1], w = bx * cy - cx * by, u = (px * cy - cx * py) / w, v = (bx * py - px * by) / w; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const z = t[k + 2] + (t[k + 5] - t[k + 2]) * u + (t[k + 8] - t[k + 2]) * v; if (z <= most && (best === null || z > best)) best = z;
    } return best;
  }
}

// How far the upper edge at this point stands above the ground on both sides of it, or 0 where something reaches it.
// ground: what one walks on. all: that and every other level surface, such as the top of a curb or a step. faces: whatever stands upright, glass too: a wall that goes on above this edge
export function standsFree({ ground, all, faces }, x, y, z, nx, ny, low) {
  let up = -Infinity; for (const s of [1, -1]) {
    let side = -Infinity, foot = false; for (const r of ASIDE) { const X = x + nx * r * s, Y = y + ny * r * s, h = all.at(X, Y, z + 2.5), g = ground.at(X, Y, z + 2.5); if (h !== null && h > side) side = h; if (g !== null && g > z - HIGH[1] - .1) foot = true; }
    if (!foot) return 0; if (side > up) up = side;
  }
  const d = z - up; if (d < HIGH[0] || d > HIGH[1] || low > up + .02) return 0; const at = (s) => [x + nx * .08 * s, y + ny * .08 * s, z + .04]; return faces.crossed(at(1), at(-1)) || faces.crossed(at(-1), at(1)) ? 0 : d;
}

export function stubs(faces, floor, name) {
  const out = []; for (const { a, b, low } of faces) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / STEP)), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, [x, y, z] = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t), d = standsFree(floor, x, y, z, nx, ny, low); if (d) out.push({ x, y, z, d, long: L / n, name }); }
  }
  return out;
}

// what sticks out in one tile. sets: [name, triangles, its ground, its glass] of the map and of each model that stands there
export function strips(sets) {
  const faces = sets.map(([name, t]) => [name, upright(t)]), wanted = new Set(), floor = { ground: new Floor(), all: new Floor(), faces: new Floor() };
  for (const [, l] of faces) for (const { a, b } of l) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5); for (let q = 0; q <= n; q++) for (const u of [-.1, .1]) for (const v of [-.1, .1]) wanted.add(key(a[0] + (b[0] - a[0]) * q / n + u, a[1] + (b[1] - a[1]) * q / n + v)); }
  for (const [, t, g, glass] of sets) { floor.all.add(t, wanted); floor.ground.add(g, wanted); for (const l of [t, glass]) floor.faces.add(l, wanted, false); } return faces.flatMap(([name, l]) => stubs(l, floor, name));
}

const NONE = new Float32Array(0);
const triangles = (pos, idx, x0 = 0, y0 = 0) => { const n = idx ? idx.length : pos.length / 3, t = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const v = (idx ? idx[k] : k) * 3; t[k * 3] = pos[v] + x0; t[k * 3 + 1] = y0 - pos[v + 2]; t[k * 3 + 2] = pos[v + 1]; } return t; };

// A thread of its own. The first one builds the models and says what stands in which tile, all of them look at the tiles they are given
async function thread({ city, models }) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), S = man.tile, [X0, Y0] = man.grid || man.extent;
  if (models) {
    const T = landOf(terr, man, base), built = new Map(), at = (t, k) => `${Math.floor((t[k] - X0) / S)}_${Math.floor((t[k + 1] - Y0) / S)}`;
    for (const name of man.models) {
      const s = new Site(T), own = new Map(); try { (await import(`../cities/${city}/models/${name}.js`)).build(s); } catch { continue; }      // one that fails vanishes from the game too: check-landmarks names it
      if (s.tiles.length) T.addLand(s.tiles);
      const put = (t, which) => { const own = new Map(); for (let k = 0; k < t.length; k += 9) for (const id of new Set([at(t, k), at(t, k + 3), at(t, k + 6)])) { const l = own.get(id); if (l) l.push(k); else own.set(id, [k]); } for (const [id, l] of own) { const part = new Float32Array(l.length * 9); l.forEach((k, i) => part.set(t.subarray(k, k + 9), i * 9)); const e = built.get(id) || []; built.set(id, e); let o = e.find((q) => q[0] === name && !q[which].length); if (!o) e.push(o = [name, NONE, NONE, NONE]); o[which] = part; } };
      for (const [kit, which] of [[s.kit, 1], [s.lace, 1], [s.glass, 3], [s.thin, 3]]) if (kit.parts.length) { const g = kit.build(); put(triangles(g.attributes.position.array, g.index?.array), which); }
      if (s.tiles.length) put(Float32Array.from(s.tiles.flatMap(([a, b, c]) => [...a, ...b, ...c])), 2);
    }
    parentPort.postMessage({ built });
  }
  let got = null; globalThis.postMessage = (o) => { if (o.ground || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  parentPort.on('message', async ({ id, sets }) => {
    if (!id) return process.exit(0); await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, body: false, fineGrass: false } }); if (got.error) throw new Error(got.error); const land = triangles(got.ground.pos, got.ground.idx, got.x, got.y);
    parentPort.postMessage({ id, found: strips([['the map', land, land, NONE], ...sets]) });
  });
  parentPort.postMessage({ ready: true });
}

// -> every place, the longest first. The tiles far from the middle go first: few models stand there. One that was looked at before its models were known is looked at again
export async function checkStubs(city = 'vancouver', of = Math.min(6, Math.ceil(cpus().length / 2)), only = process.env.TILES?.split(',')) {
  const man = JSON.parse(readFileSync(new URL(`../public/data/${city}/city.json`, import.meta.url))), [x0, y0] = man.grid || man.extent, away = ([i, j]) => Math.hypot(x0 + (i + .5) * man.tile, y0 + (j + .5) * man.tile), todo = man.tiles.toSorted((a, b) => away(b) - away(a)).map(([i, j]) => `${i}_${j}`).filter((id) => !only || only.includes(id));
  const got = new Map(), idle = []; let built = null, busy = 0; if (only) of = Math.min(of, only.length + 1);
  await new Promise((ok, no) => {
    const threads = Array.from({ length: of }, (_, k) => new Worker(new URL(import.meta.url), { workerData: { stubs: true, city, models: !k } }));
    const next = () => {
      while (idle.length && todo.length && (built || !only)) { const id = todo.shift(), w = idle.pop(); busy++; w.knew = !!built; w.postMessage({ id, sets: built?.get(id) || [] }); }
      if (built && !todo.length && !busy) { for (const w of threads) w.postMessage({}); ok(); }
    };
    for (const w of threads) { w.on('error', no); w.on('message', (o) => {
      if (o.built) { built = o.built; for (const id of got.keys()) if (built.has(id)) { got.delete(id); todo.push(id); } } else { if (o.id) { busy--; if (built?.has(o.id) && !w.knew) todo.push(o.id); else got.set(o.id, o.found); } idle.push(w); } next(); }); }
  });
  const all = []; for (const f of [...got.values()].flat()) { const o = all.find((q) => q.name === f.name && Math.hypot(q.x - f.x, q.y - f.y) < PLACE); if (o) { o.long += f.long; if (f.d > o.d) o.d = f.d; } else all.push({ ...f }); }
  return all.filter((o) => o.long >= LONG).sort((a, b) => b.long * b.d - a.long * a.d);
}
export const sayStub = (o) => `${o.name} at ${o.x.toFixed(1)}, ${o.y.toFixed(1)} (z ${o.z.toFixed(1)}): ${o.long.toFixed(2)} m, up to ${(o.d * 100).toFixed(0)} cm high`;

if (!isMainThread && workerData?.stubs) await thread(workerData);
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const l = await checkStubs(process.argv[2]), show = +process.env.SHOW || 20; if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(l));
  for (const o of l.slice(0, show)) console.log(`WRONG ${sayStub(o)}`); console.log(`${l.length || 'no'} strips that stick out of the ground`); process.exitCode = l.length ? 1 : 0;
}
