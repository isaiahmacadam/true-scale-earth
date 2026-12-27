// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Cuts the shape of a very large hand-made model into a few pieces next to each other. A piece has less than 65,536 corners, so that they are
// counted in 2 bytes instead of 4, and is short enough for places in 8 bytes instead of 12 (see pack in slim.js). What lies behind
// the viewer is then not drawn either, and small parts are left out of the far pieces only.
import * as THREE from 'three';
import { whole } from '../core/bits.js';
import { REACH, bounds } from './slim.js';

const MOST = 65535, PIECES = 12, MANY = 2 ** 21;      // corners a piece can have; more pieces cost more to draw than they save; more triangles than any model has

const BIT = 6000;                     // triangles, or three times as many corners, before there may be a pause: a model can be put together while somebody rides, see bits.js
export const split = (g) => whole(splitting(g));
export function* splitting(g) {
  const p = g.attributes.position, index = g.index.array, P = p.array; if (p.count <= MOST) return [g]; if (!g.boundingBox) yield* bounds(g); const size = g.boundingBox.getSize(new THREE.Vector3()), long = Math.max(size.x, size.y, size.z);
  // Walk along the longest side and put every triangle into the first piece that has room for it and stays short enough with it.
  const n = index.length / 3, a = [size.x, size.y, size.z].indexOf(long), at = new Float32Array(n), done = [], bits = new Uint32Array(at.buffer), line = new Float64Array(n), lo = [0, 0, 0], hi = [0, 0, 0]; for (let t = 0; t < n; t++) at[t] = P[index[t * 3] * 3 + a] + P[index[t * 3 + 1] * 3 + a] + P[index[t * 3 + 2] * 3 + a]; yield;
  // Sorted as plain numbers, ten times faster than by comparing: where along the side as a whole number that grows with it (the bits of a float, turned round below zero), then which triangle
  for (let t = 0; t < n; t++) { const b = at[t] === 0 ? 0 : bits[t]; line[t] = (b >>> 31 ? 0xffffffff - b : b + 0x80000000) * MANY + t; } yield; line.sort(); yield; let seen = 0;
  for (const s of line) {
    if (++seen % BIT === 0) yield; const t = s % MANY, u = index[t * 3], v = index[t * 3 + 1], w = index[t * 3 + 2]; for (let k = 0; k < 3; k++) { const x = P[u * 3 + k], y = P[v * 3 + k], z = P[w * 3 + k]; lo[k] = Math.min(x, y, z); hi[k] = Math.max(x, y, z); if (hi[k] - lo[k] > REACH) return [g]; }      // a single triangle longer than that: leave the shape as it is
    let one = done.find((d) => { if (d.corners + 3 > MOST) return false; for (let k = 0; k < 3; k++) if (Math.max(hi[k], d.hi[k]) - Math.min(lo[k], d.lo[k]) > REACH) return false; return true; });
    if (!one) done.push(one = { list: [], corners: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], has: new Uint8Array(p.count) });
    for (const c of [u, v, w]) if (!one.has[c]) { one.has[c] = 1; one.corners++; } one.list.push(t * 3); for (let k = 0; k < 3; k++) { one.lo[k] = Math.min(one.lo[k], lo[k]); one.hi[k] = Math.max(one.hi[k], hi[k]); }
  }
  if (done.length > PIECES) return [g];      // one model spread over the whole city, such as the outdoor stairs
  // Every piece rounds its places to the same steps, or a hair of light would show where two of them meet.
  const same = long <= REACH, half = same ? long / 2 : REACH / 2 + 1, step = half / 32767, middle = g.boundingBox.getCenter(new THREE.Vector3()).toArray(), steps = g.userData.steps || [];
  const parts = []; for (const { list: found, corners, lo, hi } of done) {
    yield; const list = Uint32Array.from(found).sort();      // back in the order of their size
    const to = new Int32Array(p.count).fill(-1), out = new THREE.BufferGeometry(), idx = new Uint16Array(list.length * 3), from = new Uint32Array(corners); let n = 0, q = 0;
    for (const t of list) for (let k = 0; k < 3; k++) { const c = index[t + k]; if (to[c] < 0) { from[n] = c; to[c] = n++; } idx[q++] = to[c]; } yield;
    for (const [name, a] of Object.entries(g.attributes)) { const w = a.itemSize, A = new a.array.constructor(corners * w); for (let i = 0; i < corners; i++) for (let k = 0; k < w; k++) A[i * w + k] = a.array[from[i] * w + k]; out.setAttribute(name, new THREE.BufferAttribute(A, w, a.normalized)); yield; }
    out.setIndex(new THREE.BufferAttribute(idx, 1)); yield* bounds(out); let i = 0; const mine = []; for (const [size, end] of steps) { const was = i; while (i < list.length && list[i] < end) i++; if (i > was) mine.push([size, i * 3]); }      // the triangles are still in the order of their size
    const rods = []; let r = 0; const old = g.userData.rods || []; list.forEach((t, i) => { while (r < old.length && old[r][1] <= t) r++; if (r < old.length && old[r][0] <= t) if (rods.at(-1)?.[1] === i * 3) rods.at(-1)[1] += 3; else rods.push([i * 3, i * 3 + 3]); });
    const o = same ? middle : lo.map((v, a) => middle[a] + Math.round(((v + hi[a]) / 2 - middle[a]) / step) * step); out.userData = { ...g.userData, steps: mine, rods, frame: { o, half } }; parts.push(out);
  }
  return parts;
}
