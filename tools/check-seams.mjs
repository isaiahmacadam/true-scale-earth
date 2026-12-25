// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Follows every free edge of the ground that hand-made models lay, a point every 25 cm, together with the mapped ground beside it, and looks down on their roofs:
//   gap    the ground goes on at the same height on the other side of a slit
//   over   the ground beside it stands higher and nothing closes the step
//   open   the ground beside it lies lower and nothing closes the step
//   thin   a floor without thickness: one looks in under its edge
//   foot   the wall below the edge stops short of the ground in front of it
//   roof   a narrow hole between two roofs, with nothing at all below it. The port is left out: cranes and ships are frames
// Only what somebody who stands nearby can see counts. Holes in the mapped ground itself are the subject of check-paving.mjs.
// usage: node tools/check-seams.mjs [city] [model...]        SHOW=30 lists more of each kind, TILES=7_6,6_6 only these, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js'; import { Mesh } from './check-openings.mjs';

const SLIT = .035, PASSAGE = 1.5;      // m: narrower slits are a joint, a pixel or less from where somebody stands. Openings higher than a passage are meant to be there: the lower deck of a pier
export function rimsOf(tiles, name) {
  const edges = new Map(), k3 = (p) => p.map((v) => Math.round(v * 50)).join(); for (const [a, b, c, under] of tiles) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = [k3(p), k3(q)].sort().join('|'), o = edges.get(k); if (o) o.n++; else edges.set(k, { p, q, n: 1, name }); } return [...edges.values()].filter((e) => e.n === 1);
}
// the highest surface right below a point, no deeper than `far`, or null
function below({ cells, t }, x, y, z, far) {
  let best = -Infinity; for (const k of cells.get(Math.floor(x / 2) * 65536 + Math.floor(y / 2)) || []) {
    const n = k * 9, ax = t[n] - x, ay = t[n + 1] - y, bx = t[n + 3] - x, by = t[n + 4] - y, cx = t[n + 6] - x, cy = t[n + 7] - y, u = bx * cy - cx * by, v = cx * ay - ax * cy, w = ax * by - bx * ay; if (!(u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0)) continue;
    const s = u + v + w; if (Math.abs(s) < 1e-9) continue; const h = (u * t[n + 2] + v * t[n + 5] + w * t[n + 8]) / s; if (h > best && h < z - .02) best = h;
  }
  return best >= z - far ? best : null;
}
// one point of a rim: what is wrong there, or null. Tried close to the edge first, for a slit, then a little further out
export const seamAt = (mesh, x, y, z, nx, ny) => seamFrom(mesh, x, y, z, nx, ny, .025) || seamFrom(mesh, x, y, z, nx, ny, .06);
function seamFrom(mesh, x, y, z, nx, ny, E) {
  const down = (X, Y, h, far) => below(mesh, X, Y, h, far);
  const top = down(x - nx * E, y - ny * E, z + .4, .9); if (top === null || Math.abs(top - z) > .1) return null;   // something else covers the rim itself
  const o = down(x + nx * E, y + ny * E, z + .45, 1.95), d = o === null ? 9 : z - o;
  if (Math.abs(d) < .07 || (d < 0 && E < .06)) return null;
  // a face between the two heights closes the step
  const lo = Math.max(Math.min(z, o ?? -9), z - .5), hi = d > 0 ? z : o, m = (lo + hi) / 2, X = d > 0 ? x + nx * .5 : x - nx * .5, Y = d > 0 ? y + ny * .5 : y - ny * .5, e = d > 0 ? -1 : 1;
  // a gap: the ground goes on at about the same height on the other side of it. A face counts only if it stands at the edge itself
  if (d > 0) for (let r = E + .015; r <= 1.2; r += r < .12 ? .015 : .06) { const q = down(x + nx * r, y + ny * r, z + .35, .7); if (q === null || Math.abs(q - z) >= .3 || down(x + nx * (r + .05), y + ny * (r + .05), z + .35, .7) === null) continue; const w = r, face = mesh.ray([x + nx * w * .9, y + ny * w * .9, m], [-nx + 1e-5, -ny + 1e-5, 0], w * .9 + .1) < Infinity; return face && d < 1.5 ? null : w < SLIT ? null : { kind: 'gap', d, wide: w }; }
  const shut = mesh.ray([X, Y, m], [nx * e + 1e-5, ny * e + 1e-5, 0], .75) < Infinity;
  // the rod of a railing lies higher too, but ground goes on
  if (d < 0) { const on = down(x + nx * (E + .2), y + ny * (E + .2), z + .5, 1.95); return shut || on === null || Math.abs(on - o) > .1 ? null : { kind: 'over', d: -d }; }
  // a floor has a thickness: right below a free edge stands a face, or one looks in under it
  if (d > .5 && mesh.ray([x + nx * .4, y + ny * .4, z - .06], [-nx + 1e-5, -ny + 1e-5, 0], .75) === Infinity) return { kind: 'thin', d };
  return shut || d > 1.5 ? null : { kind: 'open', d };
}
// a wall that stops above the ground in front of it: closed below the edge, and open further down. A deck on columns is open from the edge on
export function footAt(mesh, x, y, z, nx, ny) {
  const g = below(mesh, x + nx * .3, y + ny * .3, z - .1, 14); if (g === null || g > z - .6) return null; const closed = (h) => mesh.ray([x + nx * .3, y + ny * .3, h], [-nx + 1e-5, -ny + 1e-5, 0], .6) < Infinity;
  let shut = 0, n = 0, open = 0; for (let h = g + .05; h < z - .05; h += .1) { n++; if (closed(h)) shut++; else if (!shut) open = h - g + .05; }
  return open > .15 && open < PASSAGE && shut > n * .5 ? { kind: 'foot', d: open, low: g } : null;
}
// does somebody who stands nearby see the sea or the sky through it?
export function seen(mesh, x, y, z, nx, ny, o) {
  const down = (X, Y, h, far) => below(mesh, X, Y, h, far), thin = o.kind === 'thin';
  const out = o.kind === 'gap' ? o.wide / 2 : 0, to = [x + nx * out, y + ny * out, thin ? z - .1 : o.kind === 'over' ? z + o.d * .6 : o.kind === 'gap' ? z - .02 : z - o.d * .4];
  for (const side of thin ? [1] : [1, -1]) for (const far of thin ? [3, 6, 10] : [2, 4]) for (const turn of [-.7, 0, .7]) {
    const c = Math.cos(turn), q = Math.sin(turn), X = x + side * far * (nx * c - ny * q), Y = y + side * far * (ny * c + nx * q), f = down(X, Y, z + 1.3, thin ? 9 : 2.6); if (f === null || (o.kind !== 'open' && !thin && Math.abs(f - z) > .8)) continue;
    const e = [X, Y, f + 1.6], v = [0, 1, 2].map((k) => to[k] - e[k]), L = Math.hypot(...v); if (mesh.ray(e, v.map((a) => a / L), 45) === Infinity) return true; }
  return false;
}
// Narrow holes in the roofs of models, seen from above: nothing at all is drawn below a point, so the sea shows, and a roof lies on both sides of it.
const FRAMES = new Set(['port']);      // cranes and ships are frames that one looks through
// shapes: [number of the model, its triangles], and named tells the name for a number
export function roofGaps(shapes, ground, x0, y0, size, C = .5, named = () => 'roof') {
  const n = Math.round(size / C), top = new Float32Array(n * n).fill(-99), own = new Uint16Array(n * n), put = (t, model) => {
    const w = (t[3] - t[0]) * (t[7] - t[1]) - (t[6] - t[0]) * (t[4] - t[1]); if (Math.abs(w) < 1e-4) return; const u0 = Math.max(0, Math.ceil((Math.min(t[0], t[3], t[6]) - x0) / C - .5)), u1 = Math.min(n - 1, (Math.max(t[0], t[3], t[6]) - x0) / C - .5), v0 = Math.max(0, Math.ceil((Math.min(t[1], t[4], t[7]) - y0) / C - .5)), v1 = Math.min(n - 1, (Math.max(t[1], t[4], t[7]) - y0) / C - .5);
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { const x = x0 + (u + .5) * C - t[0], y = y0 + (v + .5) * C - t[1], a = (x * (t[7] - t[1]) - (t[6] - t[0]) * y) / w, b = ((t[3] - t[0]) * y - x * (t[4] - t[1])) / w; if (a < -.001 || b < -.001 || a + b > 1.001) continue; const z = t[2] + (t[5] - t[2]) * a + (t[8] - t[2]) * b; if (z > top[v * n + u]) { top[v * n + u] = z; own[v * n + u] = model; } } };
  for (const [k, l] of shapes) for (const t of l) put(t, k + 1); for (const t of ground) put(t, 0);
  // whose roof it is: the model of the nearest one
  const beside = (u, v) => { for (let k = 1; k <= 6 / C; k++) for (const [d, e] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const a = u + d * k, b = v + e * k; if (a >= 0 && b >= 0 && a < n && b < n && own[b * n + a]) return own[b * n + a]; } return 0; };
  const out = [], R = 6 / C, D = [[1, 0], [0, 1], [1, 1], [1, -1]]; for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { if (top[v * n + u] > -1) continue; const side = (d, e) => { for (let k = 1; k <= R; k++) { const a = u + d * k, b = v + e * k; if (a < 0 || b < 0 || a >= n || b >= n) return -99; const z = top[b * n + a]; if (z > -1) return own[b * n + a] ? z : -99; } return -99; };
    const hit = D.map(([d, e]) => Math.min(side(d, e), side(-d, -e))); if (hit.some((z) => z > 8) && hit.filter((z) => z > 8).length > 1) out.push({ kind: 'roof', x: x0 + (u + .5) * C, y: y0 + (v + .5) * C, z: Math.max(...hit), d: 9, long: C * C, name: named(beside(u, v) - 1) }); }
  return out;
}
async function look({ city, part, of, only, models }) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
  const man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), found = [], shapes = [], rims = [];
  for (const name of man.models) {
    const s = new Site(T); try { (await import(`../cities/${city}/models/${name}.js`)).build(s); } catch { continue; }      // one that fails vanishes from the game too: check-landmarks names it
    if (s.tiles.length) T.addLand(s.tiles); if (!models.length || models.includes(name)) rims.push(...rimsOf(s.tiles, name));
    for (const kit of [s.kit, s.lace, s.glass, s.thin]) if (kit.parts.length) shapes.push(Object.assign(triangles(kit.build()), { of: man.models.indexOf(name) }));
  }
  let got = null; globalThis.postMessage = (o) => { if (o.ground || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
  await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  // the mapped ground of one tile as the game draws it. The neighbours are needed too, for what lies at the border
  const kept = new Map(), ids = new Set(man.tiles.map(([i, j]) => `${i}_${j}`)), S = man.tile, ground = async (id) => {
    if (!kept.has(id)) { await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); if (got.error) throw new Error(got.error); kept.set(id, { x: got.x, y: got.y, land: triangles(null, got.ground, got.x, got.y) }); if (kept.size > 6) kept.delete(kept.keys().next().value); }
    return kept.get(id);
  };
  const [X0, Y0] = man.grid || man.extent, tiles = man.tiles.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  // each worker takes neighbours, and about as much edge to follow as the others
  const load = new Map(); for (const { p, q } of rims) { const k = `${Math.floor(((p[0] + q[0]) / 2 - X0) / S)}_${Math.floor(((p[1] + q[1]) / 2 - Y0) / S)}`; load.set(k, (load.get(k) || 0) + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const cost = tiles.map((t) => 60 + (load.get(`${t[0]}_${t[1]}`) || 0)), all = cost.reduce((a, b) => a + b, 0); let done = 0; const own = tiles.filter((_, k) => { const mid = (done + cost[k] / 2) / all; done += cost[k]; return Math.floor(mid * of) === part; });
  for (const [i, j] of own) {
    const id = `${i}_${j}`, x0 = X0 + i * S, y0 = Y0 + j * S; if (only && !only.includes(id)) continue; const around = (t, m) => t[0] > x0 - m && t[0] < x0 + S + m && t[1] > y0 - m && t[1] < y0 + S + m, by = shapes.map((l) => [l.of, some(l, (t) => around(t, 60))]).filter(([, l]) => l.length), near = by.flatMap(([, l]) => l); if (!near.length) continue;
    const { land } = await ground(id); if (!models.length) found.push(...roofGaps(by.filter(([k]) => !FRAMES.has(man.models[k])), some(land), x0, y0, S, .5, (k) => man.models[k]));
    const mine = rims.filter((r) => { const x = (r.p[0] + r.q[0]) / 2 - x0, y = (r.p[1] + r.q[1]) / 2 - y0; return x >= 0 && y >= 0 && x < S && y < S; }); if (!mine.length) continue;
    const want = new Set(); for (const { p, q } of mine) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let t = 0; t <= L; t += 2) for (let a = -12; a <= 12; a += 4) for (let b = -12; b <= 12; b += 4) want.add(Math.floor((p[0] + (q[0] - p[0]) * t / (L || 1) + a) / 4) * 65536 + Math.floor((p[1] + (q[1] - p[1]) * t / (L || 1) + b) / 4)); }
    const has = (t) => { const i0 = Math.floor(Math.min(t[0], t[3], t[6]) / 4), i1 = Math.floor(Math.max(t[0], t[3], t[6]) / 4), j0 = Math.floor(Math.min(t[1], t[4], t[7]) / 4), j1 = Math.floor(Math.max(t[1], t[4], t[7]) / 4); if ((i1 - i0) * (j1 - j0) > 400) return true; for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) if (want.has(a * 65536 + b)) return true; return false; };
    const mesh = new Mesh(), add = (l) => { for (const t of l) if (has(t)) mesh.add(t); }; add(some(land)); add(near);
    for (const di of [-1, 0, 1]) for (const dj of [-1, 0, 1]) { const beside = `${i + di}_${j + dj}`; if ((di || dj) && ids.has(beside) && mine.some(({ p }) => (!di || (di < 0 ? p[0] < x0 + 12 : p[0] > x0 + S - 12)) && (!dj || (dj < 0 ? p[1] < y0 + 12 : p[1] > y0 + S - 12)))) add(some((await ground(beside)).land, (t) => around(t, 16))); }
    for (const { p, q, name } of mine) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .05) continue; const m = Math.ceil(L / .25), nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L;
      for (let k = 0; k < m; k++) {
        const t = (k + .5) / m, [x, y, z] = [0, 1, 2].map((d) => p[d] + (q[d] - p[d]) * t); if (z < 1.5) continue;
        let o = seamAt(mesh, x, y, z, nx, ny); if (o && !seen(mesh, x, y, z, nx, ny, o)) o = null; o ??= footAt(mesh, x, y, z, nx, ny); if (o?.kind === 'foot' && Math.abs((T.surface(x + nx * .3, y + ny * .3, o.low + .4) ?? -9) - o.low) > .3) o = null;      // the edge of a roof above the ceiling of a room
        if (o) found.push({ ...o, x, y, z, long: L / m, name });
      }
    }
  }
  return found;
}

// triangles, nine numbers each, in the city's own places: of a built part, or of a tile's ground that lies at x0, y0
function triangles(geo, g, x0 = 0, y0 = 0) {
  const pos = g ? g.pos : geo.attributes.position.array, idx = g ? g.idx : geo.index?.array, n = idx ? idx.length : pos.length / 3, out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const v = (idx ? idx[k] : k) * 3; out[k * 3] = pos[v] + x0; out[k * 3 + 1] = -pos[v + 2] + y0; out[k * 3 + 2] = pos[v + 1]; }
  return out;
}
const some = (l, ok = () => true) => { const out = []; for (let k = 0; k < l.length; k += 9) { const t = l.subarray(k, k + 9); if (ok(t)) out.push(t); } return out; };

// -> every place in the whole city, the longest first: finds of one kind within six metres are one place
export async function checkSeams(city = 'vancouver', models = [], of = Math.min(4, cpus().length), only = process.env.TILES?.split(',')) {
  const parts = await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { seams: true, city, part, of, only, models } }); w.once('message', ok); w.once('error', no); }))), all = new Map();
  for (const f of parts.flat()) { const k = `${f.kind} ${f.name} ${Math.round(f.x / 6)},${Math.round(f.y / 6)}`, o = all.get(k); if (o) { o.long += f.long; o.d = Math.max(o.d, f.d); if (f.wide) o.wide = Math.max(o.wide, f.wide); } else all.set(k, { ...f }); }
  return [...all.values()].filter((o) => o.long > .6).sort((a, b) => b.long - a.long);
}

export const KINDS = ['gap', 'over', 'open', 'thin', 'foot', 'roof'], saySeam = (o) => `${o.kind.padEnd(4)} ${o.name} at ${o.x.toFixed(1)}, ${o.y.toFixed(1)} (z ${o.z.toFixed(1)}): ${o.long.toFixed(1)} ${o.kind === 'roof' ? 'm²' : `m, ${(o.d * 100).toFixed(0)} cm high`}${o.wide ? `, ${(o.wide * 100).toFixed(0)} cm wide` : ''}${o.low ? `, above the ground at ${o.low.toFixed(1)}` : ''}`;
export const countSeams = (l) => Object.fromEntries(KINDS.map((k) => [k, l.filter((o) => o.kind === k).length]));

if (!isMainThread && workerData?.seams) parentPort.postMessage(await look(workerData));
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const l = await checkSeams(process.argv[2], process.argv.slice(3)), show = +process.env.SHOW || 8; if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(l));
  for (const k of KINDS) for (const o of l.filter((o) => o.kind === k).slice(0, show)) console.log(saySeam(o)); console.log(Object.entries(countSeams(l)).map(([k, n]) => `${k}: ${n}`).join(', '));
}
