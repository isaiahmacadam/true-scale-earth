// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks at the whole city as a drone does, from eight sides and at two angles, two points to the metre, for what nobody on foot gets to see:
//   floor   a look through a window ends on the water or on nothing below the roof: the room behind it has no floor or no back wall
//   gap     where the map has land one looks past its surface and sees the water below it, beside a wall, a stair or a hand-made place.
//           A narrow creek below a street bridge is reported too, though nothing is wrong there
// usage: node tools/check-from-above.mjs [city]        SHOW=30 lists more, KIND=floor only one kind, TILES=3_7,4_8 only these, NEAR=x,y,r only there, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as THREE from 'three'; import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js';
import { Seawall } from '../src/world/seawall.js'; import { Ponds, LIFT } from '../src/world/ponds.js'; import { banksOf, bankShape } from '../src/world/banks.js'; import '../src/world/worn.js'; import '../src/world/market.js';

const CELL = .5, NO = -99, TILTS = [25, 48], SIDES = 8;      // m between the points; degrees that a look goes down
export const LIMIT = { floor: 1.5, gap: 1.5, land: 1.2, below: .75, near: 8, rim: 45, looks: 3 };      // m2 of each kind that somebody notices; m above the sea from which on it is land; how far a look must run below the ground, m; m within which finds are one place; m from the edge of the map; from so many sides one sees a real hole

// The looks of one direction arrive on the plane of the sea, each at its own point of a square of n by n points: whatever a look passes on its way
// lies on that point once it is slid along the look down to the plane, and what lies highest is met first.
export class Look {
  constructor(n, az, tilt, sea) { const c = tilt === null ? 0 : 1 / Math.tan(tilt); this.n = n; this.sx = Math.cos(az) * c; this.sy = Math.sin(az) * c; this.sea = sea; const map = () => new Float32Array(n * n).fill(NO); this.solid = map(); this.behind = map(); this.pane = map(); this.whose = new Int16Array(n * n).fill(-1); }
  // t: corners x, y, z of triangles; ox, oy: the corner of the square; one: these are only drawn from the front
  add(t, ox, oy, into, one = false, id = -1) {
    const { n, sx, sy, sea, behind, whose } = this, W = n * CELL;
    for (let k = 0; k < t.length; k += 9) {
      const az = t[k + 2], bz = t[k + 5], cz = t[k + 8], ax = t[k] - ox + (az - sea) * sx, bx = t[k + 3] - ox + (bz - sea) * sx, cx = t[k + 6] - ox + (cz - sea) * sx; if (ax < 0 && bx < 0 && cx < 0 || ax > W && bx > W && cx > W) continue;
      const ay = t[k + 1] - oy + (az - sea) * sy, by = t[k + 4] - oy + (bz - sea) * sy, cy = t[k + 7] - oy + (cz - sea) * sy; if (ay < 0 && by < 0 && cy < 0 || ay > W && by > W && cy > W) continue;
      const ux = bx - ax, uy = by - ay, vx = cx - ax, vy = cy - ay, w = ux * vy - vx * uy; if (Math.abs(w) < 1e-6) continue; const map = one && w < 0 ? behind : into, gx = ((bz - az) * vy - (cz - az) * uy) / w, gy = ((cz - az) * ux - (bz - az) * vx) / w;
      const v1 = Math.min(n - 1, Math.floor(Math.max(ay, by, cy) / CELL - .5)); for (let v = Math.max(0, Math.ceil(Math.min(ay, by, cy) / CELL - .5)); v <= v1; v++) {
        const y = (v + .5) * CELL; let from = 1e9, to = -1e9; const cut = (px, py, qx, qy) => { if (py > y === qy > y) return; const x = px + (qx - px) * (y - py) / (qy - py); if (x < from) from = x; if (x > to) to = x; }; cut(ax, ay, bx, by); cut(bx, by, cx, cy); cut(cx, cy, ax, ay);
        const u1 = Math.min(n - 1, Math.floor(to / CELL - .5 + 1e-3)); for (let u = Math.max(0, Math.ceil(from / CELL - .5 - 1e-3)), s = v * n + u; u <= u1; u++, s++) { const z = az + gx * ((u + .5) * CELL - ax) + gy * (y - ay); if (z > map[s]) { map[s] = z; if (id >= 0 && map === this.pane) whose[s] = id; } }
      }
    }
    return this;
  }
}

const inside = (poly, x, y) => { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > y !== poly[j][1] > y && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) odd = !odd; return odd; };
const shared = (l) => { const a = new Float32Array(new SharedArrayBuffer(l.reduce((s, t) => s + t.length, 0) * 4)); let o = 0; for (const t of l) { a.set(t, o); o += t.length; } return a; };

// the triangles of one drawn thing of a model, in metres east, north and up
function corners(o) {
  const a = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : a.count, c = o.isInstancedMesh ? o.count : 1, out = new Float32Array(n * c * 3), v = new THREE.Vector3(), M = new THREE.Matrix4(); let q = 0;
  for (let i = 0; i < c; i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); for (let k = 0; k < n; k++) { v.fromBufferAttribute(a, ix ? ix.getX(k) : k).applyMatrix4(M); out[q++] = v.x; out[q++] = -v.z; out[q++] = v.y; } } return out;
}
// What is put together only near by goes on a site of its own, as in the game: twice the same edge has no wall
async function model(city, name, T) {
  const s = new Site(T), solid = [], panes = []; try { (await import(`../cities/${city}/models/${name}.js`)).build(s); const late = new Site(T); for (const make of s.later || []) make(late); s.later = null; for (const g of [s.finish(), late.finish()]) { g.updateMatrixWorld(true); g.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes.position || o.name === 'shadow' || o.visible === false) return; const m = [o.material].flat()[0]; if (!m.transparent) solid.push(corners(o)); else if (m.isMeshStandardMaterial) panes.push(corners(o)); }); } } catch (e) { return { name, failed: String(e.message) }; }
  const box = [1e9, 1e9, -1e9, -1e9]; for (const t of [...solid, ...panes]) for (let k = 0; k < t.length; k += 3) { box[0] = Math.min(box[0], t[k]); box[1] = Math.min(box[1], t[k + 1]); box[2] = Math.max(box[2], t[k]); box[3] = Math.max(box[3], t[k + 1]); }
  return { name, solid: shared(solid), panes: shared(panes), box, cut: s.cut.map((p) => p.map(([x, y]) => [x, y])) };
}
const loose = ({ pos, idx }, ox, oy) => { const t = new Float32Array(idx.length * 3); for (let k = 0; k < idx.length; k++) { const i = idx[k] * 3; t[k * 3] = pos[i] + ox; t[k * 3 + 1] = -pos[i + 2] + oy; t[k * 3 + 2] = pos[i + 1]; } return t; };

// what the game draws beside the tiles and the models: stone walls and edges, banks and the water of ponds. In squares of 400 m, like models without a name
function beside(raw, man, T) {
  const all = [], put = (m) => { m.updateMatrixWorld(true); all.push(corners(m)); }, scene = { add: put };
  for (const p of new Seawall(scene, raw('seawall.bin')).pieces) { const m = new THREE.Mesh(p.make()); m.position.set(p.from[0], 0, -p.from[1]); put(m); }
  const ponds = new Ponds(scene, man, { terrain: T }); for (const w of ponds.list) ponds.make(w);
  const flat = ({ pos, idx }) => { const t = new Float32Array(idx.length * 3); idx.forEach((i, k) => { t[k * 3] = pos[i * 3]; t[k * 3 + 1] = -pos[i * 3 + 2]; t[k * 3 + 2] = pos[i * 3 + 1]; }); all.push(t); };
  for (const w of banksOf(man)) flat(bankShape([{ w, from: 0, to: w.q.length - 1 }], ponds.land, [0, 0]));
  for (const { z, p } of man.lakes || []) { const q = []; for (let i = 0; i < p.length; i += 2) q.push(new THREE.Vector2(p[i], p[i + 1])); if (THREE.ShapeUtils.isClockWise(q)) q.reverse(); flat({ pos: q.flatMap((c) => [c.x, z + LIFT, -c.y]), idx: THREE.ShapeUtils.triangulateShape(q, []).flat() }); }
  const cells = new Map(); for (const t of all) for (let k = 0; k < t.length; k += 9) { const id = `${Math.floor(t[k] / 400)}_${Math.floor(t[k + 1] / 400)}`; if (!cells.has(id)) cells.set(id, []); const c = cells.get(id); for (let i = 0; i < 9; i++) c.push(t[k + i]); }
  return [...cells.values()].map((c) => { const box = [1e9, 1e9, -1e9, -1e9]; for (let k = 0; k < c.length; k += 3) { box[0] = Math.min(box[0], c[k]); box[1] = Math.min(box[1], c[k + 1]); box[2] = Math.max(box[2], c[k]); box[3] = Math.max(box[3], c[k + 1]); } return { name: null, solid: shared([c]), panes: shared([]), box, cut: [] }; });
}

// the finds of one look: spots of `kind` (one number for each point) that hang together. at(s): where each of them lies in the city
function spots(kind, n, sin, at) {
  const out = [], next = []; for (let s = 0; s < n * n; s++) {
    if (!kind[s]) continue; const K = kind[s]; let c = 0, x = 0, y = 0, z = 0; const ids = {}; next.push(s); kind[s] = 0;
    while (next.length) { const q = next.pop(), p = at(q, K), u = q % n, v = q / n | 0; c++; x += p[0]; y += p[1]; z += p[2]; if (p[3] >= 0) ids[p[3]] = (ids[p[3]] || 0) + 1; for (const [a, b] of [[u - 1, v], [u + 1, v], [u, v - 1], [u, v + 1]]) if (a >= 0 && b >= 0 && a < n && b < n && kind[b * n + a] === K) { kind[b * n + a] = 0; next.push(b * n + a); } }
    const kindOf = ['floor', 'gap'][K - 1], size = c * CELL * CELL * sin; if (size >= LIMIT[kindOf]) out.push({ kind: kindOf, size, x: x / c, y: y / c, z: z / c, id: +(Object.entries(ids).sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1) });
  }
  return out;
}

async function start({ city }) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), sea = man.seaLevel, n = man.tile / CELL;
  let got = null, up = null; const kept = new Map(), all = new Set(man.tiles.map(([i, j]) => `${i}_${j}`));
  const tile = async (id) => {
    if (kept.has(id)) return kept.get(id); if (!all.has(id)) return null; if (!up) { globalThis.postMessage = (o) => { if (o.ground || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await (up = globalThis.onmessage)({ data: { init: { terrain: terr, extent: man.extent, sea } } }); }
    await up({ data: { id, url: new URL(`tiles/${id}.bin`, base).href } }); if (got.error) throw new Error(got.error); const d = got, t = { x: d.x, y: d.y, ground: loose(d.ground, d.x, d.y), build: loose(d.build, d.x, d.y), under: d.under?.idx?.length ? loose(d.under, d.x, d.y) : new Float32Array(0) }; kept.set(id, t); if (kept.size > 40) kept.delete(kept.keys().next().value); return t;
  };
  const rings = (l) => (l || []).map((p) => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([p[i], p[i + 1]]); return r; }), waters = rings(man.water), isles = rings(man.land), wet = (x, y) => waters.some((p) => inside(p, x, y)) && !isles.some((p) => inside(p, x, y));      // there the map has water: below a bridge
  const look = async ([i, j], models) => {
    const id = `${i}_${j}`, me = await tile(id), ox = me.x, oy = me.y, W = man.tile, builds = [], grounds = [], out = []; for (let a = i - 1; a < i + 2; a++) for (let b = j - 1; b < j + 2; b++) { const t = await tile(`${a}_${b}`); if (t) { builds.push(t.build); grounds.push(t.ground, t.under); } }
    // the land as the map has it, as a sheet of squares of 2 m
    const S = 2, m = W / S, H = new Float32Array((m + 1) ** 2); let high = 0; for (let b = 0; b <= m; b++) for (let a = 0; a <= m; a++) high = Math.max(high, H[b * (m + 1) + a] = (T.level ?? T.ground).call(T, ox + a * S, oy + b * S)); const land = new Float32Array(m * m * 18); let q = 0; for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { land[q++] = ox + (a + u) * S; land[q++] = oy + (b + v) * S; land[q++] = H[(b + v) * (m + 1) + a + u]; }
    const far = 400, here = models.map((o, k) => ({ ...o, k })).filter((o) => o.solid && o.box[0] < ox + W + far && o.box[2] > ox - far && o.box[1] < oy + W + far && o.box[3] > oy - far);
    const top = new Look(n, 0, null, sea); for (const o of here) top.add(o.solid, ox, oy, top.solid); for (const t of builds) top.add(t, ox, oy, top.solid); const roofed = (x, y, z) => { const u = Math.floor((x - ox) / CELL), v = Math.floor((y - oy) / CELL); return u < 0 || v < 0 || u >= n || v >= n ? null : top.solid[v * n + u] > z; };
    // Where a look that ends on the sea at x, y went below the ground that is drawn: it comes up from there, back towards the eye. Whoever ends up below the land must have passed a wall that is missing
    const bare = new Look(n, 0, null, sea); for (const o of here) bare.add(o.solid, ox, oy, bare.solid); bare.add(me.ground, ox, oy, bare.solid); const under = (x, y, l) => { let long = 0, best = 0; for (let z = sea + .1; z < 60; z += .15) { const X = x - (z - sea) * l.sx, Y = y - (z - sea) * l.sy, u = Math.floor((X - ox) / CELL), v = Math.floor((Y - oy) / CELL); if (u < 0 || v < 0 || u >= n || v >= n) return 0; const g = bare.solid[v * n + u]; if (g > z + .3 && g > sea + LIMIT.land && T.ground(X, Y) > z + .3) { long += .15 * Math.hypot(l.sx, l.sy, 1); if (long > LIMIT.below) best = z; } else { if (best) return best; long = 0; } } return best; };
    for (const deg of TILTS) for (let side = 0; side < SIDES; side++) {
      const tilt = deg * Math.PI / 180, l = new Look(n, (side + .3) / SIDES * 2 * Math.PI, tilt, sea), lie = new Float32Array(n * n).fill(NO), kind = new Uint8Array(n * n); for (const t of grounds) l.add(t, ox, oy, l.solid, true);
      for (const t of builds) l.add(t, ox, oy, l.solid, true); for (const o of here) { l.add(o.solid, ox, oy, l.solid); l.add(o.panes, ox, oy, l.pane, false, o.k); } l.add(land, ox, oy, lie);
      const at = (s, K) => { const z = K === 1 ? l.pane[s] : lie[s], u = (s % n + .5) * CELL, v = ((s / n | 0) + .5) * CELL; return [ox + u - (z - sea) * l.sx, oy + v - (z - sea) * l.sy, z, K === 1 ? l.whose[s] : -1]; };
      // what ends on the sea
      for (let s = 0; s < n * n; s++) {
        const z = l.solid[s], through = z < sea + .05; if (!through) continue;
        if (l.pane[s] > sea + 1) { const p = at(s, 1), k = 1.5 * Math.cos(tilt), a = roofed(p[0] + l.sx * Math.tan(tilt) * k, p[1] + l.sy * Math.tan(tilt) * k, p[2] + .3), b = roofed(ox + (s % n + .5) * CELL, oy + ((s / n | 0) + .5) * CELL, 3); if (a !== false && b) { kind[s] = 1; continue; } }
        if (lie[s] > LIMIT.land && l.pane[s] === NO) { const x = ox + (s % n + .5) * CELL, y = oy + ((s / n | 0) + .5) * CELL, p = bare.solid[s] > sea + LIMIT.land && T.ground(x, y) > sea + LIMIT.land && under(x, y, l); if (p && !wet(x, y)) { kind[s] = 2; lie[s] = p; } }
      }
      for (const f of spots(kind, n, Math.sin(tilt), at)) out.push({ ...f, side, deg });
    }
    for (const f of out) f.name = f.id >= 0 ? models[f.id].name : here.find((o) => o.cut.some((p) => inside(p, f.x, f.y)))?.name ?? here.find((o) => o.name && o.box[2] - o.box[0] < 400 && o.box[3] - o.box[1] < 400 && f.x > o.box[0] - 3 && f.y > o.box[1] - 3 && f.x < o.box[2] + 3 && f.y < o.box[3] + 3)?.name ?? 'the map'; return out;
  };
  let models = null; parentPort.on('message', async (m) => { try { if (m.beside) parentPort.postMessage({ beside: beside(raw, man, T) }); else if (m.model) parentPort.postMessage({ model: await model(city, m.model, T) }); else { models = m.models || models; if (m.tile) parentPort.postMessage({ found: await look(m.tile, models) }); } } catch (e) { parentPort.postMessage({ error: e.stack }); } }); parentPort.postMessage({ ready: man });
}

// finds of all looks that lie close together are one place: how many looks see it, and how much of it the best of them sees, m2
export function places(found) {
  const out = []; for (const f of found.sort((a, b) => b.size - a.size)) { const o = out.find((p) => p.kind === f.kind && Math.hypot(p.x - f.x, p.y - f.y) < LIMIT.near); if (o) o.looks++; else out.push({ ...f, looks: 1 }); } return out;
}
export async function fromAbove(city = 'vancouver', only = process.env.TILES?.split(','), of = Math.min(4, cpus().length)) {
  const found = [], models = [], failed = []; let man, left; const crew = await Promise.all(Array.from({ length: of }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { aloft: true, city } }); w.once('message', (m) => { man = m.ready; ok(w); }); w.once('error', no); })));
  const round = (take, put) => Promise.all(crew.map((w) => new Promise((ok, no) => { const next = () => { const m = take(); if (m) w.postMessage(m); else { w.off('message', heard); ok(); } }, heard = (m) => { if (m.error) return no(new Error(m.error)); put(m); next(); }; w.on('message', heard); w.once('error', no); next(); })));
  left = [{ beside: true }, ...man.models.map((model) => ({ model }))]; await round(() => left.shift(), ({ model: m, beside: l }) => l ? models.push(...l) : (m.failed ? failed : models).push(m)); models.sort((a, b) => (a.name || '') < (b.name || '') ? -1 : 1); for (const w of crew) w.postMessage({ models });
  left = man.tiles.map(([i, j]) => [i, j]).filter((t) => !only || only.includes(t.join('_'))).sort((a, b) => a[0] - b[0] || a[1] - b[1]); await round(() => left.length ? { tile: left.shift() } : null, (m) => found.push(...m.found)); for (const w of crew) w.terminate();
  const [ax, ay, bx, by] = man.extent, on = (f) => f.x > ax + LIMIT.rim && f.y > ay + LIMIT.rim && f.x < bx - LIMIT.rim && f.y < by - LIMIT.rim;      // the map ends there, and so does its land
  return { found: places(found.filter(on)).filter((f) => f.looks >= LIMIT.looks).sort((a, b) => b.size * b.looks - a.size * a.looks), failed, models: models.filter((m) => m.name).length };
}
export const sayAloft = (f) => `${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)} up: ${f.size.toFixed(1)} m² in ${f.looks} looks, ${f.name}`;

if (!isMainThread && workerData?.aloft) await start(workerData);
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  let { found, failed, models } = await fromAbove(process.argv[2]); if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(found)); const near = process.env.NEAR?.split(',').map(Number); if (near) found = found.filter((f) => Math.hypot(f.x - near[0], f.y - near[1]) < near[2]);
  console.log(`${models} models${failed.length ? `, failed: ${failed.map((f) => `${f.name} (${f.failed})`).join(', ')}` : ''}`); for (const k of process.env.KIND ? [process.env.KIND] : ['floor', 'gap']) { const l = found.filter((f) => f.kind === k); console.log(`${k}: ${l.length}`); for (const f of l.slice(0, +process.env.SHOW || 15)) console.log(`   ${sayAloft(f)}`); }
}
