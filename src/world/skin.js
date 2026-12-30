// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hand-made landmarks as something solid, exactly as they are drawn. Whoever rides or walks is stopped by the simple walls that
// a model gives itself with solid(); whoever flies like a gull gets to every ledge, sail, canopy and cable, and feels the shape itself.
// The drawing's own points live on the graphics chip, so a model is built a second time, only when a gull comes near: one at a time,
// well before it gets there, and forgotten when it is far behind.
import * as THREE from 'three';
import { Site } from './site.js';
import { Kit } from './kit.js';

const breath = () => new Promise((r) => setTimeout(r)), calmly = async (work) => { for (let done = false; !done;) { const t = performance.now(); while (!done && performance.now() - t < SPELL) done = work.next().done; await breath(); } };

const { floor, min, max, abs, hypot } = Math, CELL = 6, SMALL = .3;           // m: the boxes the triangles are kept in; pieces smaller than this are left out, but not those of statues
const NEAR = 100, FAR = 220, REST = .7, SPELL = 3;                                      // m from which a model is built and beyond which it is dropped; s between two of them; ms of work at a time
const key = (a, b, c) => (a + 4096) * 67108864 + (b + 4096) * 8192 + c + 4096;

// A model is built from the same few calls everywhere, so it can be built without its looks: no colours, no shading, nothing for the graphics
// chip, only triangles, one after another in `t`, x y z as three.js has them. That takes a fraction of the time and the memory
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1), O = new THREE.Vector3(), V = [0, 1, 2].map(() => new THREE.Vector3()), C = Array.from({ length: 8 }, () => new THREE.Vector3());
const SIDES = [[4, 5, 7, 6], [1, 0, 2, 3], [5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4]];      // the corners of a box, counted by x, y and z: its six sides, seen from outside
class Bare extends Kit {
  constructor(t) { super(); this.t = t; this.parts = [{ userData: {} }]; }      // one part that stands for all, for those who write a note on the last one
  tri(a, b, c, all) { if (all || max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) >= SMALL) this.t.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }
  add(...all) { return this.take(...all); }
  take(geo, s, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const p = geo.attributes.position, ix = geo.index, n = (ix || p).count; M.compose(O.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) V[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(M); this.tri(...V, geo.userData.soft); } return this;
  }
  box(w, h, d, s, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    M.compose(O.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); C.forEach((c, i) => c.set(i & 1 ? w / 2 : -w / 2, i & 2 ? h / 2 : -h / 2, i & 4 ? d / 2 : -d / 2).applyMatrix4(M)); for (const [a, b, c, e] of SIDES) { this.tri(C[a], C[b], C[c]); this.tri(C[a], C[c], C[e]); } return this;
  }
}
export class Shell extends Site {
  constructor(terrain) { super(terrain); this.bare = true; this.t = []; for (const k of ['kit', 'glass', 'thin', 'lace']) this[k] = new Bare(this.t); }
  raw(pos, style) { if (style) this.upright?.(pos); if (style) for (let i = 0; i < pos.length; i += 9) { for (let k = 0; k < 3; k++) V[k].fromArray(pos, i + k * 3); this.kit.tri(...V); } return this; }
}

// the triangles of one model in boxes: east, north, up
export class Skin {
  // all at once, for tools and tests. In the game Skins fills it a little at a time
  constructor(shell, wait) { this.cells = new Map(); this.lines = shell.lines || []; const work = this.fill(shell.t); if (wait) this.work = work; else while (!work.next().done); }
  * fill(from) {
    let n_ = 0; this.t = new Float32Array(from.length); for (let i = 0; i < from.length; i += 3) { if (++n_ % 4096 === 0) yield; this.t[i] = from[i]; this.t[i + 1] = -from[i + 2]; this.t[i + 2] = from[i + 1]; } const B = this.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], cells = this.cells, T = this.t, h = CELL * .87;
    for (let i = 0; i < T.length; i += 9) {
      if (++n_ % 256 === 0) yield; const lo = [0, 0, 0], hi = [0, 0, 0]; for (let q = 0; q < 3; q++) { const a = min(T[i + q], T[i + q + 3], T[i + q + 6]), b = max(T[i + q], T[i + q + 3], T[i + q + 6]); B[q] = min(B[q], a); B[q + 3] = max(B[q + 3], b); lo[q] = floor(a / CELL); hi[q] = floor(b / CELL); }
      const [nx, ny, nz] = this.normal(i), d = nx * T[i] + ny * T[i + 1] + nz * T[i + 2];
      for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { if (abs(nx * (a + .5) * CELL + ny * (b + .5) * CELL + nz * (c + .5) * CELL - d) > h) continue; const k = key(a, b, c), l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); }
    }
  }
  normal(i) { const T = this.t, ax = T[i + 3] - T[i], ay = T[i + 4] - T[i + 1], az = T[i + 5] - T[i + 2], bx = T[i + 6] - T[i], by = T[i + 7] - T[i + 1], bz = T[i + 8] - T[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
  over(x, y, r) { const b = this.box; return x > b[0] - r && x < b[3] + r && y > b[1] - r && y < b[4] + r; }

  // Moves the middle of a ball, o = [x, y, z], out of every surface that is nearer than r. What it could stand on is left out: that is top()
  push(o, r) {
    if (!this.over(o[0], o[1], r) || o[2] < this.box[2] - r || o[2] > this.box[5] + r) return false; let hit = false; const T = this.t, c = [0, 0, 0], done = new Set();
    for (let a = floor((o[0] - r) / CELL); a <= floor((o[0] + r) / CELL); a++) for (let b = floor((o[1] - r) / CELL); b <= floor((o[1] + r) / CELL); b++) for (let e = floor((o[2] - r) / CELL); e <= floor((o[2] + r) / CELL); e++) for (const i of this.cells.get(key(a, b, e)) || []) {
      if (done.has(i)) continue; done.add(i); closest(T, i, o, c); const x = o[0] - c[0], y = o[1] - c[1], z = o[2] - c[2], d = hypot(x, y, z); if (d >= r || d < 1e-6 || z > 0 && abs(this.normal(i)[2]) > .7) continue; const k = (r - d) / d; o[0] += x * k; o[1] += y * k; o[2] += z * k; hit = true;
    }
    return hit;
  }
  // the highest place to stand on at a point that is no higher than z, not more than `deep` below it, or -Infinity
  top(x, y, z, deep = 12) {
    if (!this.over(x, y, 0)) return -Infinity; let best = -Infinity; const T = this.t, a = floor(x / CELL), b = floor(y / CELL);
    for (let c = floor(min(z, this.box[5]) / CELL), e = floor((z - deep) / CELL); c >= e && best < (c + 1) * CELL; c--) for (const i of this.cells.get(key(a, b, c)) || []) {
      const ux = T[i + 3] - T[i], uy = T[i + 4] - T[i + 1], vx = T[i + 6] - T[i], vy = T[i + 7] - T[i + 1], w = ux * vy - vx * uy; if (abs(w) < 1e-6) continue; const px = x - T[i], py = y - T[i + 1], u = (px * vy - vx * py) / w, v = (ux * py - px * uy) / w; if (u < 0 || v < 0 || u + v > 1) continue;
      const h = T[i + 2] + (T[i + 5] - T[i + 2]) * u + (T[i + 8] - T[i + 2]) * v; if (h <= z && h > best && abs(this.normal(i)[2]) > .5) best = h;
    }
    return best;
  }
}

// the point of a triangle that is nearest to p (after Christer Ericson, Real-Time Collision Detection, 5.1.5)
function closest(T, i, p, o) {
  const ax = T[i], ay = T[i + 1], az = T[i + 2], ux = T[i + 3] - ax, uy = T[i + 4] - ay, uz = T[i + 5] - az, vx = T[i + 6] - ax, vy = T[i + 7] - ay, vz = T[i + 8] - az, at = (u, v) => { o[0] = ax + ux * u + vx * v; o[1] = ay + uy * u + vy * v; o[2] = az + uz * u + vz * v; };
  let x = p[0] - ax, y = p[1] - ay, z = p[2] - az; const d1 = ux * x + uy * y + uz * z, d2 = vx * x + vy * y + vz * z; if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz, d3 = d1 - uu, d4 = d2 - uv; if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const d5 = d1 - uv, d6 = d2 - vv; if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return at(1 - w, w); }
  const n = 1 / (va + vb + vc); at(vb * n, vc * n);
}

// how far each model reaches: { name: [x, y, radius] }, from what is drawn of it. models: { name: its group in the scene }
export function reaches(models) {
  const out = {}, c = new THREE.Vector3(), all = new THREE.Box3(), one = new THREE.Box3();
  for (const name in models) {
    all.makeEmpty(); models[name].updateMatrixWorld(true); models[name].traverse((o) => { const s = o.geometry?.boundingSphere; if (s && s.radius < 1e4) all.union(one.setFromCenterAndSize(c.copy(s.center).applyMatrix4(o.matrixWorld), new THREE.Vector3().setScalar(s.radius * 2 * o.matrixWorld.getMaxScaleOnAxis()))); for (const g of o.userData.simple?.groups || []) all.union(one.setFromCenterAndSize(c.set(g.at[0], g.at[2], -g.at[1]), new THREE.Vector3().setScalar(g.r * 2))); });
    if (all.isEmpty()) continue; all.getCenter(c); out[name] = [c.x, -c.z, hypot(all.max.x - all.min.x, all.max.z - all.min.z) / 2];
  }
  return out;
}

export class Skins {
  // places: { name: [x, y, radius] } of what stands in the city. load(name): the model's file. gone(name): whether it is away right now
  constructor({ places, load, terrain, gone = () => false }) { Object.assign(this, { places, load, terrain, gone }); this.on = new Map(); this.busy = false; this.wait = 0; this.shelves = null; }
  far(name, x, y) { const p = this.places[name]; return hypot(p[0] - x, p[1] - y) - p[2]; }
  update(x, y, z, dt) {
    this.shelves?.update(x, y, z);
    if ((this.wait -= dt) > 0 || this.busy) return; this.wait = REST; for (const n of this.on.keys()) if (this.far(n, x, y) > FAR) this.on.delete(n);
    let next = null, best = NEAR; for (const n in this.places) if (!this.on.has(n)) { const d = this.far(n, x, y); if (d < best) { best = d; next = n; } } if (!next) return;
    this.busy = true; return Promise.resolve(this.load(next)).then(async ({ build }) => { const s = new Shell(this.terrain); build(s); await breath(); for (const make of s.later || []) await calmly(make(s)); const skin = new Skin(s, true); await calmly(skin.work); skin.work = null; this.on.set(next, skin); }).catch((e) => { console.error('skin', next, e); this.on.set(next, null); }).finally(() => { this.busy = false; });
  }
  // whether every model right here is known: then the simple walls it gives itself no longer count
  known(x, y) { for (const n in this.places) if (!this.on.get(n) && this.far(n, x, y) < 25) return false; return true; }
  push(o, r) { let hit = !!this.shelves?.push(o, r); for (const [n, s] of this.on) if (s && !this.gone(n) && s.push(o, r)) hit = true; return hit; }
  top(x, y, z, deep) { let best = this.shelves?.top(x, y, z) ?? -Infinity; for (const [n, s] of this.on) if (s && !this.gone(n)) best = max(best, s.top(x, y, z, deep)); return best; }
  // what one can sit on that is too thin to stand on: arms of cranes, railings of balconies. The nearest point of each within `reach`
  perches(x, y, z, reach) {
    const out = [], add = (a, b) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], t = min(1, max(0, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))), p = { x: a[0] + u * t, y: a[1] + v * t, z: a[2] + w * t }; if (hypot(p.x - x, p.y - y) < reach && abs(p.z - z) < 8) out.push(p); };
    for (const l of this.shelves?.lines() || []) add(...l); for (const [n, s] of this.on) if (s?.lines.length && !this.gone(n) && s.over(x, y, reach)) for (const l of s.lines) add(...l); return out;
  }
}
