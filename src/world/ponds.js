// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What holds the water of ponds in where the land beside them is lower: an edge of granite, and the falls from one pool into the next.
// Where they stand and how high comes from `lakes` in city.json (pipeline/ponds.py). Fetched after the start.
// Source: own design. That the edges are there, and how high, shows the laser scan; that they are of granite is judged from the ponds of Coal Harbour.
// 3D made with: Claude Opus 5.6
import { ahead, distance, priority, range } from './approach.js';
import * as THREE from 'three';
import { patch } from '../core/shared.js'; import { Banks } from './banks.js'; import { seawallMaterial } from './seawall.js';

const FAR = 420, NEAR = 70;                                    // metres: how far they are drawn, how far they throw a shadow
export const LIFT = .22, IN = .06, OUT = .30;                  // m: the water stands this much above `z` (water.js); how far the stone reaches in over the water and out over the land
const ROUND = .025, SLAB = 1.6, DEEP = .5, LIP = .16, REACH = .34, FOAM = .75;      // m: worn edge, length of a slab, how far it goes on under the ground, the curve of the falling water, how far it lands from the edge, the foam below
const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

// [height, x, y, x, y, ...] -> height and corners
const run = (e) => { const p = []; for (let i = 1; i + 1 < e.length; i += 2) p.push([e[i], e[i + 1]]); return { h: e[0], p }; };
// what a city's ponds need: [{ z: height of the water, edges, falls }]
export const held = (man) => (man.lakes || []).filter((l) => l.edge || l.fall).map((l) => ({ z: l.z + LIFT, edges: (l.edge || []).map(run), falls: (l.fall || []).map(run) }));

// the way to the outside at each corner, long enough that the edge keeps its width round it. The water is on the left
function outward(p) {
  const ring = p.length > 3 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < .02, n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  return p.map((q, i) => { const a = i ? n(p[i - 1], q) : ring ? n(p.at(-2), q) : n(q, p[1]), b = i < p.length - 1 ? n(q, p[i + 1]) : ring ? n(q, p[1]) : a, x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y) || 1, k = 1 / Math.max(.45, (x * a[0] + y * a[1]) / l); return [x / l * k, y / l * k]; });
}

class Shape {
  constructor(o) { Object.assign(this, { o, pos: [], nor: [], stone: [], over: [], idx: [] }); }
  // four corners, counter-clockwise as seen from outside. s: what the material wants to know at each of them
  quad(p, s, over = .3) {
    const a = p[0], e = [0, 1, 2].map((k) => p[2][k] - a[k]), f = [0, 1, 2].map((k) => p[3][k] - p[1][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-6) return; const at = this.pos.length / 3;
    p.forEach((q, k) => { this.pos.push(q[0] - this.o[0], q[2], this.o[1] - q[1]); this.nor.push(n[0] / l, n[2] / l, -n[1] / l); this.stone.push(...s[k]); this.over.push(typeof over === 'number' ? over : over[k]); }); this.idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  build() { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor.flatMap((v, i) => (i % 3 === 2 ? [Math.round(v * 127), 0] : [Math.round(v * 127)]))), 4, true)); g.setAttribute('stone', f(this.stone, 4)); g.setAttribute('over', f(this.over, 1)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
}

// The stone edge along p, its top at h. land(x, y): the ground outside; z: the water
export function edgeShape(s, { h, p }, z, land) {
  const n = outward(p); let u = 0; const ring = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < .02;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / SLAB));
    for (let k = 0; k < m; k++) {
      const own = rnd(u * 1.7 + a[0]), at = (t, o, y) => { const q = [0, 1].map((c) => a[c] + (b[c] - a[c]) * t + (n[i - 1][c] * (1 - t) + n[i][c] * t) * o); return [q[0], q[1], y]; }, t0 = k / m, t1 = (k + 1) / m, foot = (t) => { const q = at(t, OUT + .25, 0); return Math.min(h - .1, land(q[0], q[1])) - DEEP; }, u0 = u + L * t0, u1 = u + L * t1;
      const rows = [[-IN, () => z - DEEP], [-IN, () => h - ROUND], [-IN + ROUND, () => h], [OUT - ROUND, () => h], [OUT, () => h - ROUND], [OUT, foot]];
      for (let r = 0; r + 1 < rows.length; r++) { const [o0, y0] = rows[r], [o1, y1] = rows[r + 1], q = [at(t0, o0, y0(t0)), at(t0, o1, y1(t0)), at(t1, o1, y1(t1)), at(t1, o0, y0(t1))]; s.quad(q, [u0, u0, u1, u1].map((v, c) => [v, q[c][2] + 9, 0, own]), r === 4 ? [.4, -.02, -.02, .4] : .3); }
      for (const [on, t] of [[i === 1 && !k, 0], [i === p.length - 1 && k === m - 1, 1]]) if (on && !ring) { const q = [at(t, -IN, Math.min(z - DEEP, foot(t))), at(t, OUT, Math.min(z - DEEP, foot(t))), at(t, OUT, h), at(t, -IN, h)]; if (t) q.reverse(); s.quad(q, q.map((c) => [c[0] + c[1], c[2] + 9, 0, own])); }
    }
    u += L;
  }
  return s;
}

// The water that runs from a pool at height z over its edge p into the one at height h: `stone` is metres along, metres down, height of the fall, 1 where it is foam on the lower pool
export function fallShape(s, { h, p }, z) {
  const n = outward(p), D = z - h, rows = [[-.02, z + .004, 0], [LIP * .55, z - .012, .1], [LIP, z - Math.min(.07, D * .3), .2], [REACH * .85, h + D * .35, .2 + D * .6], [REACH, h - .05, .25 + D]]; let u = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (e, o, y) => [(e ? b : a)[0] + n[i - (e ? 0 : 1)][0] * o, (e ? b : a)[1] + n[i - (e ? 0 : 1)][1] * o, y];
    const put = (A, B, foam) => { const q = [at(1, A[0], A[1]), at(1, B[0], B[1]), at(0, B[0], B[1]), at(0, A[0], A[1])]; s.quad(q.reverse(), [[u, A[2]], [u, B[2]], [u + L, B[2]], [u + L, A[2]]].map(([v, w]) => [v, w, D, foam])); };
    for (let r = 0; r + 1 < rows.length; r++) put(rows[r], rows[r + 1], 0); put([REACH - .06, h + .012, 0], [REACH + FOAM, h + .008, 1], 1); u += L;
  }
  return s;
}

// smooth and clear at the edge, in white strands further down
const FALL = /* glsl */`
  float far_ = smoothstep(.02, .14, max(fwidth(vS.x), .5 * fwidth(vS.y))), t_ = uTime; vec3 c_;
  if (vS.w > .5) { float w_ = vnoise(vec2(vS.x * 5., vS.y * 7. - t_ * 1.4)) * .6 + vnoise(vec2(vS.x * 17., vS.y * 15. - t_ * 2.3)) * .4; if (mix(w_, .5, far_ * .7) < .28 + vS.y * .62) discard; c_ = vec3(.62, .66, .66); rough_ = .7; }
  else {
    float down_ = vS.y, thin_ = vnoise(vec2(vS.x * 1.3, 4.)), a_ = vnoise(vec2(vS.x * 9. + down_ * .6, down_ * 2.2 - t_ * 3.1)), b_ = vnoise(vec2(vS.x * 31., down_ * 3.1 - t_ * 4.3)), s_ = mix(a_ * .55 + b_ * .45, .5, far_);
    float white_ = smoothstep(.12, .45, down_) * smoothstep(.34, .72, s_ + (thin_ - .5) * .35 + .10); c_ = mix(vec3(.150, .160, .155), vec3(.58, .62, .62), white_ * .8); rough_ = mix(.10, .55, white_); bump_ = normalize(N + vec3(N.z, 0., -N.x) * (a_ - .5) * .5 * (1. - far_)); }
  diffuseColor.rgb = c_; float o_ = ambient(skyOpen(vW)); occ *= o_; occS = occ;`;
let WATER; export const fallMaterial = () => WATER ||= patch(new THREE.MeshStandardMaterial({ roughness: 1 }), { key: 'pondfall', vPars: 'attribute vec4 stone; varying vec4 vS;', vMain: 'vS = stone;', fPars: 'varying vec4 vS;', fColor: 'vec3 bump_ = N;' + FALL, fNormal: 'normal = normalize((viewMatrix * vec4(bump_, 0.)).xyz);' });

// what stops a rider: the stone edges, low enough to jump (six numbers each, see addWalls in solid.js)
export function stops(ponds, land) {
  const out = []; for (const w of ponds) for (const { h, p } of w.edges) { const n = outward(p); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], q = [a[0] + n[i - 1][0] * OUT, a[1] + n[i - 1][1] * OUT, b[0] + n[i][0] * OUT, b[1] + n[i][1] * OUT]; out.push(...q, h, Math.min(land(q[0], q[1]), land(q[2], q[3])) - .5); } } return new Float32Array(out);
}

export class Ponds {
  constructor(scene, man, { city, terrain }) {
    this.scene = scene; this.at = [1e9, 1e9]; const land = (x, y) => terrain.ground(x, y); this.land = land; const all = held(man); this.stone = all.some((w) => w.edges.length) ? seawallMaterial() : null;
    this.city = city;
    this.list = all.map(w => {
      const c = [...w.edges, ...w.falls].flatMap(e => e.p), xs = c.map(p => p[0]), ys = c.map(p => p[1]);
      const left = Math.min(...xs), right = Math.max(...xs), top = Math.max(...ys), bottom = Math.min(...ys);
      return { ...w, x: (left + right) / 2, y: (top + bottom) / 2, rx: (right - left) / 2, ry: (top - bottom) / 2, meshes: null };
    });
    city?.addWalls(stops(all, land), 'ponds', 2); this.banks = city && new Banks(scene, man, { city, terrain });
  }
  make(w) {
    const put = (s, mat) => { const m = new THREE.Mesh(s.build(), mat); m.position.set(w.x, 0, -w.y); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.scene.add(m); return m; }, o = [w.x, w.y], out = [];
    if (w.edges.length) { const s = new Shape(o); for (const e of w.edges) edgeShape(s, e, w.z, this.land); out.push(put(s, this.stone)); }
    if (w.falls.length) { const s = new Shape(o); for (const e of w.falls) fallShape(s, e, w.z); out.push(put(s, fallMaterial())); } return out;
  }
  update(x, y, up = 0, reach = 1) {
    this.banks?.update(x, y, up, reach);
    if (!this.list.length || Math.hypot(x - this.at[0], y - this.at[1], up - (this.up || 0)) < 9 && reach === this.reach) return;
    this.at = [x, y]; this.up = up; this.reach = reach;
    const [px, py] = ahead(this.city, x, y), far = range(this.city, FAR * Math.min(1, reach), up - this.land(x, y));
    let next, score = Infinity;
    for (const w of this.list) {
      // Stone and falls take a single step. Use the forecast for their order, without holding a second ring of ponds.
      const d = distance(w, x, y, up);
      if (d >= far) {
        if (w.meshes) { for (const m of w.meshes) { this.scene.remove(m); m.geometry.dispose(); } w.meshes = null; }
        continue;
      }
      if (!w.meshes) {
        if (this.rush) w.meshes = this.make(w);
        else { const rank = priority(d, distance(w, px, py, up), w.rx + w.ry); if (rank < score) { next = w; score = rank; } }
      }
      if (w.meshes && w.edges.length) w.meshes[0].castShadow = d < NEAR;
    }
    if (next) { next.meshes = this.make(next); if (next.edges.length) next.meshes[0].castShadow = distance(next, x, y, up) < NEAR; this.at = [1e9, 1e9]; }
  }
}
export { Shape };
