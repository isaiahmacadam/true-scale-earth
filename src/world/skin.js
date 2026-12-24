// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hand-made landmarks as something solid, exactly as they are drawn. Whoever rides or walks is stopped by the simple walls that
// a model gives itself with solid(); whoever flies like a gull gets to every ledge, sail, canopy and cable, and feels the shape itself.
// The drawing's own points live on the graphics chip, so a model is built a second time, only when a gull comes near: one at a time,
// well before it gets there, and forgotten when it is far behind.
import * as THREE from 'three';
import { Site } from './site.js';

const breath = () => new Promise((r) => setTimeout(r));

const { floor, min, max, abs, hypot } = Math, CELL = 4, SMALL = .3;           // m: the boxes the triangles are kept in; pieces smaller than this are left out
const NEAR = 320, FAR = 900, REST = .7;                                      // m from which a model is built and beyond which it is dropped; s between two of them
const key = (a, b, c) => (a + 4096) * 67108864 + (b + 4096) * 8192 + c + 4096;

// the triangles of one model in boxes: east, north, up
export class Skin {
  constructor(site) {
    this.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; const t = [], B = this.box;
    for (const kit of [site.kit, site.glass, site.thin, site.lace]) for (const g of kit.parts) {
      const p = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : p.length / 3;
      for (let i = 0; i < n; i += 3) { const at = t.length; let long = 0; for (let q = 0; q < 3; q++) { const k = (ix ? ix[i + q] : i + q) * 3; t.push(p[k], -p[k + 2], p[k + 1]); } for (let q = 0; q < 3; q++) { const a = at + q * 3, b = at + (q + 1) % 3 * 3; long = max(long, hypot(t[a] - t[b], t[a + 1] - t[b + 1], t[a + 2] - t[b + 2])); } if (long < SMALL) t.length = at; }
    }
    this.t = Float32Array.from(t); const cells = new Map(), T = this.t, h = CELL * .87;
    for (let i = 0; i < T.length; i += 9) {
      const lo = [0, 0, 0], hi = [0, 0, 0]; for (let q = 0; q < 3; q++) { const a = min(T[i + q], T[i + q + 3], T[i + q + 6]), b = max(T[i + q], T[i + q + 3], T[i + q + 6]); B[q] = min(B[q], a); B[q + 3] = max(B[q + 3], b); lo[q] = floor(a / CELL); hi[q] = floor(b / CELL); }
      const [nx, ny, nz] = this.normal(i), d = nx * T[i] + ny * T[i + 1] + nz * T[i + 2];
      for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { if (abs(nx * (a + .5) * CELL + ny * (b + .5) * CELL + nz * (c + .5) * CELL - d) > h) continue; const k = key(a, b, c), l = cells.get(k); if (l) l.push(i); else cells.set(k, [i]); }
    }
    this.cells = cells;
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
  constructor({ places, load, terrain, gone = () => false }) { Object.assign(this, { places, load, terrain, gone }); this.on = new Map(); this.busy = false; this.wait = 0; }
  far(name, x, y) { const p = this.places[name]; return hypot(p[0] - x, p[1] - y) - p[2]; }
  update(x, y, dt) {
    if ((this.wait -= dt) > 0 || this.busy) return; this.wait = REST; for (const n of this.on.keys()) if (this.far(n, x, y) > FAR) this.on.delete(n);
    let next = null, best = NEAR; for (const n in this.places) if (!this.on.has(n)) { const d = this.far(n, x, y); if (d < best) { best = d; next = n; } } if (!next) return;
    this.busy = true; return Promise.resolve(this.load(next)).then(async ({ build }) => { const s = new Site(this.terrain); build(s); for (const make of s.later || []) { await breath(); make(s); } await breath(); this.on.set(next, new Skin(s)); }).catch((e) => { console.error('skin', next, e); this.on.set(next, null); }).finally(() => { this.busy = false; });
  }
  // whether every model right here is known: then the simple walls it gives itself no longer count
  known(x, y) { for (const n in this.places) if (!this.on.get(n) && this.far(n, x, y) < 25) return false; return true; }
  push(o, r) { let hit = false; for (const [n, s] of this.on) if (s && !this.gone(n) && s.push(o, r)) hit = true; return hit; }
  top(x, y, z, deep) { let best = -Infinity; for (const [n, s] of this.on) if (s && !this.gone(n)) best = max(best, s.top(x, y, z, deep)); return best; }
}
