// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Courts, fields and playgrounds: painted lines, nets, hoops, goals, backstops, fences and play equipment. Where they lie and what is
// played there comes from parks.json (pipeline/18_parks.py). Everything of one place is joined into two shapes, so a park costs two
// orders to the graphics chip. Fetched after the start, together with the building sites, which are made of the same parts (sites.js). 3D made with: Claude Opus 5.6.
import { ahead, distance, height, LEAD, priority, range } from './approach.js';
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { Kit, kitMaterial } from './kit.js';
import { packing, slimming } from './slim.js'; import { little, soon, whole } from '../core/bits.js'; import { fileOf } from '../city/format.js';

export const KINDS = ['play', 'courts', 'basketball', 'soccer', 'hockey', 'rugby', 'ball', 'cricket', 'bowls'];
const NEAR = 260, FAR = 380, CELL = 3;                 // metres: from where on a place is built, from where on it is given back, and the size of a piece that follows the ground
// what a piece of the flat shape shows; the shader below draws it
export const S = { plain: 0, tennis: 1, pickleball: 2, full: 3, half: 4, soccer: 5, rugby: 6, hockey: 7, ball: 8, cricket: 9, net: 10, chain: 11, sand: 12, bowls: 13, goal: 14 };
export const chance = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const steel = { c: '#8e9599', r: .45, m: .5 }, black = { c: '#1d2022', r: .6 }, white = { c: '#e9e9e4', r: .45 }, orange = { c: '#d2581f', r: .5 }, timber = { c: '#7a5b3c', r: .9 };

// the part of a shape inside a square
function clip(poly, x0, y0, x1, y1) {
  for (const [i, v, s] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const out = []; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], p = (a[i] - v) * s, q = (b[i] - v) * s; if (p >= 0) out.push(a); if (p >= 0 !== q >= 0) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } poly = out; if (poly.length < 3) return []; }
  return poly;
}

// Flat pieces that lie on the ground, and upright ones: every corner knows its place on the court, the size of the court, a colour and what is drawn there
export class Sheet {
  constructor(ground, x, y, z) { Object.assign(this, { ground, x, y, z, pos: [], nor: [], at: [], tone: [], idx: [] }); }
  corner(x, y, z, n, u, v, L, W, c, k) {
    this.pos.push(x - this.x, z - this.z, this.y - y);
    this.nor.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0);
    this.at.push(Math.round(u * 200), Math.round(v * 200), Math.round(L * 200), Math.round(W * 200));
    this.tone.push(Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255), k);
    return this.pos.length / 3 - 1;
  }
  // a shape in measures of the court (along, across), laid over the ground in squares
  lay(o, poly, c, k, { L = o.l, W = o.w, up = .02 } = {}) {
    const C = Math.cos(o.a), Q = Math.sin(o.a), X = poly.map((p) => p[0]), Y = poly.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), nx = Math.ceil((x1 - x0) / CELL), ny = Math.ceil((y1 - y0) / CELL), dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, known = new Map();
    const put = (u, v) => { const key = `${Math.round(u * 200)},${Math.round(v * 200)}`; let i = known.get(key); if (i === undefined) { const x = o.x + C * u - Q * v, y = o.y + Q * u + C * v; known.set(key, i = this.corner(x, y, this.ground(x, y) + up, [0, 1, 0], u, v, L, W, c, k)); } return i; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = clip(poly, x0 + i * dx, y0 + j * dy, x0 + (i + 1) * dx, y0 + (j + 1) * dy).map(([u, v]) => put(u, v)); for (let q = 2; q < p.length; q++) this.idx.push(p[0], p[q - 1], p[q]); }
  }
  // A rectangle fills every cell. Walk its grid directly, without clipping and finding the same corners four times.
  rect(o, a, b, c, k, { L = o.l, W = o.w, up = .02 } = {}) {
    const nx = Math.ceil(2 * a / CELL), ny = Math.ceil(2 * b / CELL), C = Math.cos(o.a), Q = Math.sin(o.a);
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = 2 * a * i / nx - a, v = 2 * b * j / ny - b, x = o.x + C * u - Q * v, y = o.y + Q * u + C * v;
      const p = this.corner(x, y, this.ground(x, y) + up, [0, 1, 0], u, v, L, W, c, k);
      if (i && j) this.idx.push(p - nx - 2, p - nx - 1, p, p - nx - 2, p, p - 1);
    }
  }
  // an upright piece from one place to another, that high, in steps that follow the ground
  wall(a, b, h, c, k, low = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / CELL)), N = [(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L]; let was = null;
    for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = this.ground(x, y), p = this.corner(x, y, z + low, N, L * t, low, L, h, c, k), q = this.corner(x, y, z + h, N, L * t, h, L, h, c, k); if (was) this.idx.push(was[0], p, q, was[0], q, was[1]); was = [p, q]; }
  }
  // four corners [x, y, height above z] of a flat, slanted piece
  panel(z, p, c, k) { const d = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), w = d(p[0], p[1]), h = d(p[1], p[2]), i = p.map(([x, y, e], q) => this.corner(x, y, z + e, [0, 1, 0], q === 1 || q === 2 ? w : 0, q > 1 ? h : 0, w, h, c, k)); this.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
  build() {
    // Court markings to the same 5 mm grid as lay(), even on phones without half floats.
    const g = new THREE.BufferGeometry(), Grid = this.at.some(v => Math.abs(v) > 32767) ? THREE.Float32BufferAttribute : THREE.Int16BufferAttribute;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(this.nor, 4, true));
    g.setAttribute('court', new Grid(this.at, 4)); g.setAttribute('tone', new THREE.Uint8BufferAttribute(this.tone, 4)); g.setIndex(this.idx); return g;
  }
}

const DRAW = /* glsl */`
  float k_ = floor(vK.a + .5), px_ = max(fwidth(vC.x), fwidth(vC.y)), a_ = 1., g_ = 1.; vec2 p_ = vC.xy, s_ = abs(vC.xy), h_ = vC.zw * .5; rough_ = .85; diffuseColor.rgb = vK.rgb;
  if (k_ < .5) { g_ = .9 + .2 * fbm(vW.xz * .9) - .10 * smoothstep(.5, .8, vnoise(vW.xz * .23)); rough_ = mix(.82, .3, uWet); g_ *= mix(1., .7, uWet); }
  else if (k_ < 9.5 && k_ != 8. && k_ != 9.) {
    float l_ = 0.;
    if (k_ == 1.) { l_ = max(edge_(s_ - h_, .05, px_), max(line_(s_.y - h_.y * .75, .05, px_) * step(s_.x, h_.x), max(line_(s_.x - 6.4, .05, px_) * step(s_.y, h_.y * .75), max(line_(p_.y, .05, px_) * step(s_.x, 6.4), line_(p_.y, .05, px_) * step(h_.x - .2, s_.x) * step(s_.x, h_.x))))); }
    else if (k_ == 2.) { l_ = max(edge_(s_ - h_, .05, px_), max(line_(s_.x - 2.13, .05, px_) * step(s_.y, h_.y), line_(p_.y, .05, px_) * step(2.13, s_.x) * step(s_.x, h_.x))); }
    else if (k_ < 5.) { vec2 b_ = h_ - .5; float e_ = k_ == 3. ? b_.x - s_.x : p_.x + b_.x, r_ = min(6.75, b_.y - .35), in_ = step(s_.x, b_.x) * step(s_.y, b_.y); vec2 o_ = vec2(e_ - 1.4, p_.y);
      l_ = max(edge_(s_ - b_, .06, px_), in_ * max(max(line_(s_.y - 2.45, .06, px_) * step(e_, 5.8), line_(e_ - 5.8, .06, px_) * step(s_.y, 2.45)), max(line_(length(vec2(e_ - 5.8, p_.y)) - 1.8, .06, px_) * step(5.8, e_), max(line_(length(o_) - r_, .06, px_) * step(1.4, e_), line_(s_.y - r_, .06, px_) * step(e_, 1.4)))));
      if (k_ == 3.) l_ = max(l_, in_ * max(line_(p_.x, .06, px_), line_(length(p_) - 1.8, .06, px_))); }
    else { vec2 b_ = h_ - 1.5; float w_ = .11, e_ = b_.x - s_.x, in_ = step(s_.x, b_.x) * step(s_.y, b_.y), f_ = min(1., b_.y / 32.); l_ = max(edge_(s_ - b_, w_, px_), in_ * line_(p_.x, w_, px_));
      if (k_ == 5.) { vec2 m_ = vec2(16.5, 20.15) * f_, q_ = vec2(5.5, 9.16) * f_; float c_ = 9.15 * f_; l_ = max(l_, in_ * max(line_(length(p_) - c_, w_, px_), max(edge_(vec2(e_ - m_.x, s_.y - m_.y), w_, px_), max(edge_(vec2(e_ - q_.x, s_.y - q_.y), w_, px_), line_(length(vec2(e_ - 11. * f_, p_.y)) - c_, w_, px_) * step(m_.x, e_))))); }
      else if (k_ == 6.) l_ = max(l_, in_ * max(line_(e_ - 22. * b_.x / 50., w_, px_), line_(s_.x - 10. * b_.x / 50., w_, px_) * step(.5, fract(p_.y / 10.))));
      else l_ = max(l_, in_ * max(line_(e_ - 22.9 * b_.x / 45.7, w_, px_), line_(length(vec2(e_, max(0., s_.y - 1.83))) - 14.63 * b_.x / 45.7, w_, px_)));
      l_ *= .62 + .5 * vnoise(vW.xz * 1.7); }
    a_ = clamp(l_, 0., 1.) * (.78 + .22 * vnoise(vW.xz * 9.)); }
  else if (k_ == 8.) { float r_ = length(p_), t_ = 18.3, n_ = (vnoise(vW.xz * 1.3) - .5) * .9; vec2 d_ = vec2(p_.x + p_.y, p_.x - p_.y) * .70711; float in_ = min(min(d_.x, d_.y) + 1.6, t_ * 1.05 - length(p_ - vec2(12.2, 0.))); float dirt_ = smoothstep(-.35, .35, max(in_, 3.6 - r_) + n_ * .5);
    float l_ = max(line_(d_.x, .09, px_) * step(0., d_.y), line_(d_.y, .09, px_) * step(0., d_.x)) * step(1., r_) * step(r_, vC.z * .92) * (.55 + .5 * vnoise(vW.xz * 2.)); vec2 q_ = abs(vec2(d_.x - t_, d_.y)), w_ = abs(vec2(d_.x, d_.y - t_)), z_ = abs(d_ - t_), y_ = abs(d_); float b_ = 1. - step(.2, min(min(max(q_.x, q_.y), max(w_.x, w_.y)), min(max(z_.x, z_.y), max(y_.x, y_.y))));
    g_ = .85 + .3 * fbm(vW.xz * 1.6); l_ = max(l_, b_); diffuseColor.rgb = mix(diffuseColor.rgb * g_, vec3(.55, .54, .51), l_); g_ = mix(1., .72, uWet); a_ = max(dirt_, l_); }
  else if (k_ == 9.) { g_ = .9 + .2 * fbm(vW.xz * 1.8); vec2 e_ = h_ - s_; float l_ = max(line_(s_.x - 10.06, .05, px_) * step(s_.y, 1.32), line_(s_.x - 8.84, .05, px_)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.75), l_ * .8); a_ = smoothstep(0., .4, min(e_.x, e_.y)); }
  else if (k_ == 10. || k_ == 14.) { float m_ = k_ == 10. ? 20. : 8.; vec2 q_ = abs(fract(p_ * m_) - .5); float w_ = max(fwidth(p_.x), fwidth(p_.y)) * m_; a_ = mix(1. - smoothstep(.0, .12 + w_ * .5, min(.5 - q_.x, .5 - q_.y)), k_ == 10. ? .34 : .16, smoothstep(.2, .8, w_)); if (k_ == 10.) { float t_ = step(vC.w - .07, p_.y); a_ = max(a_, t_); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78), t_); } }
  else if (k_ == 11.) { vec2 q_ = vec2(p_.x + p_.y, p_.x - p_.y) * 14.; float w_ = max(fwidth(q_.x), fwidth(q_.y)); q_ = abs(fract(q_) - .5); a_ = mix(1. - smoothstep(.03, .07 + w_ * .5, min(.5 - q_.x, .5 - q_.y)), .20, smoothstep(.15, .6, w_)) * .9; }
  else if (k_ == 12.) { g_ = .82 + .24 * fbm(vW.xz * 1.4) + .22 * (vnoise(vW.xz * 21.) - .5) * (1. - smoothstep(.02, .1, px_)); g_ *= mix(1., .68, uWet); rough_ = .95; }
  else { float b_ = step(.5, fract(p_.y / 9.)); g_ = (.94 + .1 * b_) * (.95 + .1 * vnoise(vW.xz * 13.)); vec2 e_ = h_ - s_; float d_ = 1. - smoothstep(.28, .34, min(e_.x, e_.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .1, .08), d_); }
  diffuseColor.rgb *= g_; diffuseColor.a = a_; if (a_ < .02) discard; gloss = .3; occ = ambient(skyOpen(vW)); occS = occ * .4;`;

const PARS = 'varying vec4 vC, vK; float line_(float d, float w, float px){ return (1. - smoothstep(w * .5, w * .5 + px, abs(d))) * min(1., .25 + w / max(px, 1e-4)); } float edge_(vec2 d, float w, float px){ return line_(max(d.x, d.y), w, px); }';
export function flat() {
  return patch(new THREE.MeshStandardMaterial({ roughness: .85, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -24 }), { key: 'park', shadowAt: 'vW + vec3(0., 1.2, 0.)', vPars: 'attribute vec4 court, tone; varying vec4 vC, vK;', vMain: 'vC = court / 200.; vK = vec4(tone.rgb / 255., tone.a);', fPars: PARS, fColor: DRAW });
}

// --- what stands there, each in its own measures: x forward, z to the right, on a kit that is turned afterwards ----------------------
// Kit pieces are placed by `on`: along and across from a middle, height above the ground there.
export class Stand {
  constructor(k, ground, c) { Object.assign(this, { k, ground, c, solid: [] }); }
  from(x, y, a) { const C = Math.cos(a), Q = Math.sin(a), z = this.ground(x, y); return { a, at: (u, v) => [x + C * u - Q * v, y + Q * u + C * v], z }; }
  p(f, u, v, h) { const [x, y] = f.at(u, v); return [x - this.c[0], f.z + h - this.c[2], this.c[1] - y]; }
  rod(f, a, b, r, s, n = 6) { this.k.rod(this.p(f, ...a), this.p(f, ...b), r, s, n); }
  box(f, w, h, d, s, u, v, e, tilt = 0) { this.k.box(w, h, d, s, ...this.p(f, u, v, e), 0, f.a, tilt); }
  block(f, u, v, w, d, top) { const q = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => f.at(u + a / 2, v + b / 2)); q.forEach((p, i) => this.solid.push(...p, ...q[(i + 1) % 4], f.z + top)); }
  fence(a, b, high, every = 3) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / every)); let was = null; for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = this.ground(x, y) - this.c[2], P = (h) => [x - this.c[0], z + h, this.c[1] - y]; this.k.rod(P(-.1), P(high), .03, steel, 5); if (was) for (const h of [.06, high]) this.k.rod(was(h), P(h), .021, steel, 4); was = P; } this.solid.push(...a, ...b, Math.max(this.ground(...a), this.ground(...b)) + high); }

  hoop(f, u, s) {          // the pole stands behind the line, the ring hangs over the court
    this.rod(f, [u, 0, -.1], [u, 0, 2.9], .07, steel, 8); this.rod(f, [u, 0, 2.85], [u - s * 1.15, 0, 3.15], .045, steel); this.box(f, .04, 1.05, 1.8, white, u - s * 1.2, 0, 3.42); this.box(f, .045, .45, .6, { c: '#b8402a', r: .5 }, u - s * 1.2, 0, 3.27); this.box(f, .048, .39, .54, white, u - s * 1.2, 0, 3.27);
    for (let i = 0; i < 10; i++) { const [t, w] = [i, i + 1].map((j) => j / 10 * Math.PI * 2), c = u - s * 1.62; this.rod(f, [c + Math.cos(t) * .23, Math.sin(t) * .23, 3.05], [c + Math.cos(w) * .23, Math.sin(w) * .23, 3.05], .011, orange, 4); } this.block(f, u, 0, .18, .18, 3);
  }
  goal(f, u, s, sheet, wide = 7.32, high = 2.44) {
    const w = wide / 2, d = s * 1.9; for (const v of [-w, w]) { this.rod(f, [u, v, -.05], [u, v, high], .055, white, 8); this.rod(f, [u, v, high], [u + d * .45, v, high], .025, white, 5); this.rod(f, [u + d * .45, v, high], [u + d, v, .03], .025, white, 5); this.block(f, u, v, .14, .14, high); } this.rod(f, [u, -w, high], [u, w, high], .055, white, 8); this.rod(f, [u + d, -w, .03], [u + d, w, .03], .025, white, 5);
    const q = (a, b, h) => [...f.at(a, b), h], c = [.62, .62, .6]; sheet.panel(f.z, [q(u, -w, high), q(u, w, high), q(u + d * .45, w, high), q(u + d * .45, -w, high)], c, S.goal); sheet.panel(f.z, [q(u + d * .45, -w, high), q(u + d * .45, w, high), q(u + d, w, 0), q(u + d, -w, 0)], c, S.goal); for (const v of [-w, w]) sheet.panel(f.z, [q(u, v, 0), q(u + d, v, 0), q(u + d * .45, v, high), q(u, v, high)], c, S.goal);
  }
  posts(f, u) { for (const v of [-2.8, 2.8]) { this.rod(f, [u, v, -.1], [u, v, 9], .06, white, 8); this.block(f, u, v, .16, .16, 3); } this.rod(f, [u, -2.8, 3], [u, 2.8, 3], .05, white, 8); }

  // play equipment, each with the room it needs around it
  tower(f, c) {
    const post = { c: '#5b6266', r: .5, m: .3 }, one = { c: c[0], r: .45 }, two = { c: c[1], r: .45 }, floor = { c: '#4a4f52', r: .8 };
    for (const [u, h] of [[-.7, 1.2], [2.0, 1.55]]) { for (const [a, b] of [[-.6, -.6], [.6, -.6], [.6, .6], [-.6, .6]]) this.rod(f, [u + a, b, -.1], [u + a, b, h + 1.9], .055, post, 8); this.box(f, 1.3, .08, 1.3, floor, u, 0, h); for (const b of [-.62, .62]) this.box(f, 1.1, .62, .035, u < 0 ? two : one, u, b, h + .42); }
    for (const s of [-1, 1]) this.box(f, 1.0, .05, 1.75, one, -.7 + s * .4, 0, 3.32, -s * .62); this.box(f, 1.6, .07, .62, floor, .65, 0, 1.36, .22); for (const b of [-.34, .34]) this.rod(f, [-.1, b, 2.05], [1.4, b, 2.35], .022, post);
    // the slide: a trough of short pieces that runs out at the bottom
    const T = [[2.6, 1.55], [3.0, 1.45], [3.7, .95], [4.4, .48], [4.9, .30], [5.35, .28]]; for (let i = 1; i < T.length; i++) { const [a, b] = [T[i - 1], T[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) + .03, t = Math.atan2(b[1] - a[1], b[0] - a[0]); this.box(f, L, .035, .5, two, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, t); for (const v of [-.26, .26]) this.box(f, L, .17, .035, two, (a[0] + b[0]) / 2, v, (a[1] + b[1]) / 2 + .07, t); }
    for (const v of [-.32, .32]) this.rod(f, [-2.05, v, 0], [-1.32, v, 1.95], .026, post); for (let i = 1; i < 5; i++) this.rod(f, [-2.05 + .73 * i * .3 / 1.95, -.32, i * .3], [-2.05 + .73 * i * .3 / 1.95, .32, i * .3], .02, post); this.block(f, -.7, 0, 1.3, 1.3, 2.4); this.block(f, 2, 0, 1.3, 1.3, 2.6);
  }
  swings(f, c) { const s = { c: c[0], r: .45 }; for (const v of [-2, 2]) for (const u of [-1.05, 1.05]) this.rod(f, [u, v * 1.06, -.05], [0, v, 2.35], .045, s, 7); this.rod(f, [0, -2.05, 2.35], [0, 2.05, 2.35], .05, s, 8); for (const v of [-1, 1]) { for (const e of [-.22, .22]) this.rod(f, [0, v + e, 2.33], [.04, v + e, .5], .009, steel, 4); this.box(f, .17, .035, .46, black, .04, v, .48); } for (const v of [-2, 2]) this.block(f, 0, v, 1.6, .16, 2.2); }
  dome(f, c) { const s = { c: c[1], r: .4 }, R = 1.75, ring = (e, n, o) => Array.from({ length: n }, (_, i) => { const t = (i + o) / n * Math.PI * 2; return [Math.cos(t) * R * Math.cos(e), Math.sin(t) * R * Math.cos(e), Math.sin(e) * R]; }), A = [ring(0, 10, 0), ring(.5, 10, .5), ring(1.0, 5, .25), [[0, 0, R]]]; for (let i = 0; i < 10; i++) { this.rod(f, A[0][i], A[1][i], .021, s, 5); this.rod(f, A[0][(i + 1) % 10], A[1][i], .021, s, 5); this.rod(f, A[1][i], A[1][(i + 1) % 10], .021, s, 5); this.rod(f, A[1][i], A[2][Math.floor(i / 2) % 5], .021, s, 5); } for (let i = 0; i < 5; i++) { this.rod(f, A[2][i], A[2][(i + 1) % 5], .021, s, 5); this.rod(f, A[2][i], A[3][0], .021, s, 5); } this.block(f, 0, 0, 2.2, 2.2, 1.6); }
  seesaw(f, c) { this.rod(f, [0, 0, 0], [0, 0, .5], .07, steel, 8); this.box(f, 2.9, .07, .2, { c: c[0], r: .5 }, 0, 0, .54, .13); for (const s of [-1, 1]) { this.box(f, .32, .05, .3, black, s * 1.3, 0, .6 + s * .17); this.rod(f, [s * 1.02, -.17, .8 + s * .13], [s * 1.02, .17, .8 + s * .13], .016, steel); this.rod(f, [s * 1.02, 0, .55 + s * .13], [s * 1.02, 0, .8 + s * .13], .016, steel); } }
  rider(f, c) { const s = { c: c[2], r: .45 }; for (let i = 0; i < 12; i++) { const [t, w] = [i, i + 1].map((j) => j / 4 * Math.PI * 2); this.rod(f, [Math.cos(t) * .08, Math.sin(t) * .08, i * .032], [Math.cos(w) * .08, Math.sin(w) * .08, (i + 1) * .032], .012, black, 4); } this.box(f, .72, .3, .06, s, 0, 0, .58); this.box(f, .26, .3, .06, s, .34, 0, .84, .3); this.box(f, .3, .04, .24, black, -.1, 0, .75); this.rod(f, [.24, -.17, .88], [.24, .17, .88], .014, steel); }
  spinner(f, c) { this.k.cyl(1.05, 1.05, .07, 20, { c: c[1], r: .5 }, ...this.p(f, 0, 0, .2)); this.rod(f, [0, 0, 0], [0, 0, .95], .05, steel, 8); for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2, a = [Math.cos(t) * .95, Math.sin(t) * .95]; this.rod(f, [...a, .2], [...a, .9], .02, steel, 5); this.rod(f, [...a, .9], [0, 0, .93], .02, steel, 5); } this.block(f, 0, 0, 1.3, 1.3, .9); }
  bench(f) { for (const v of [-.72, .72]) { this.box(f, .53, .42, .07, black, -.04, v, .21); this.box(f, .04, .42, .07, black, -.28, v, .63); } for (let i = 0; i < 3; i++) this.box(f, .12, .04, 1.8, timber, -.15 + i * .15, 0, .44); for (const h of [.62, .78]) this.box(f, .04, .12, 1.8, timber, -.24, 0, h); }
}

const PAINT = [['#c9402e', '#2f6fb0', '#e0a92b'], ['#2f7f4f', '#e0a92b', '#c9402e'], ['#2f6fb0', '#d9762b', '#3f9a5a'], ['#5c4a8a', '#3f9a8a', '#e0a92b']];      // own mixes of the usual bright colours
const ACRYLIC = [[[.030, .072, .042], [.018, .040, .082]], [[.030, .072, .042], [.022, .056, .034]], [[.050, .072, .058], [.030, .072, .042]]], TAR = [.052, .053, .056], CHALK = [.55, .55, .53];

// where on a playground there is room: places by how far they are from the rim and from what already stands there. taken: x, y, radius
// of what a landmark model has put there itself, `_models.play` in landmarks.json
export function places(poly, want, taken = []) {
  const X = poly.map((p) => p[0]), Y = poly.map((p) => p[1]), off = (x, y) => { let d = 1e9, inside = false; for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside; } return inside ? d : -d; };
  const spots = [], got = []; for (let i = 0; i < taken.length; i += 3) got.push({ x: taken[i], y: taken[i + 1], r: taken[i + 2] }); const n = got.length; for (let y = Math.min(...Y); y < Math.max(...Y); y += .8) for (let x = Math.min(...X); x < Math.max(...X); x += .8) { const d = off(x, y); if (d > .9) spots.push([x, y, d]); }
  for (const [name, r] of want) { let best = null; for (const s of spots) { if (s[2] < r) continue; let free = 1e9; for (const g of got) free = Math.min(free, Math.hypot(g.x - s[0], g.y - s[1]) - g.r); if (free < r) continue; const v = Math.min(s[2], 6) - Math.min(free, 12) * .4 + chance(s[0], s[1], r) * .8; if (!best || v > best.v) best = { v, x: s[0], y: s[1], r, name }; } if (best) got.push(best); }
  return got.slice(n);
}

// A playground or a building site takes a phone longer to make than one picture may last. So whatever makes one says `yield` where it can stop for a while.
// Bit: makes a few milliseconds of it at a time (see core/bits.js), and says when it is done
export class Bit { constructor(work) { this.work = work; } go(all, now) { return little(this.work, all, now); } }

// one place of parks.json as its flat shape, what stands on it, and the walls to run into
export const place = (o, ground) => whole(placing(o, ground));
export function* placing(o, ground) {
  const poly = o.o && Array.from({ length: o.o.length / 2 }, (_, i) => [o.o[i * 2], o.o[i * 2 + 1]]), first = o.k === 'courts' ? { x: o.c[0][1], y: o.c[0][2] } : poly ? { x: poly.reduce((s, p) => s + p[0], 0) / poly.length, y: poly.reduce((s, p) => s + p[1], 0) / poly.length } : o;
  const { x, y } = first, z = ground(x, y), sheet = new Sheet(ground, x, y, z), kit = new Kit(), st = new Stand(kit, ground, [x, y, z]), luck = chance(x, y);
  if (o.k === 'courts') {
    const [out, court] = ACRYLIC[Math.floor(luck * ACRYLIC.length)], list = o.c.map(([k, x, y, a, l, w]) => ({ k, x, y, a, l, w })), side = (c) => c.k === 't' ? [3.6, 1.9] : [1.6, .8];
    if (o.f.length) { const q = [0, 2, 4, 6].map((i) => [o.f[i], o.f[i + 1]]), a = Math.atan2(q[1][1] - q[0][1], q[1][0] - q[0][0]), m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], L = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), W = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]); sheet.rect({ x: m[0], y: m[1], a, l: L, w: W }, L / 2, W / 2, out, S.plain); } else for (const c of list) { const [e, s] = side(c); sheet.rect(c, c.l / 2 + e, c.w / 2 + s, out, S.plain); }
    yield; for (const c of list) sheet.rect(c, c.l / 2, c.w / 2, court, S.plain, { up: .025 }); for (const c of list) sheet.rect(c, c.l / 2 + .1, c.w / 2 + .1, CHALK, c.k === 't' ? S.tennis : S.pickleball, { up: .03 });
    yield; for (const c of list) { const f = st.from(c.x, c.y, c.a), w = c.w / 2 + (c.k === 't' ? .91 : .3), h = c.k === 't' ? 1.0 : .9; for (const v of [-w, w]) st.rod(f, [0, v, -.05], [0, v, h + .06], .045, black, 7); sheet.wall(f.at(0, -w), f.at(0, w), h, [.03, .03, .032], S.net, .06); st.solid.push(...f.at(0, -w), ...f.at(0, w), f.z + h); }
    if (o.f.length) for (let i = 0; i < 4; i++) { yield; const a = [o.f[i * 2], o.f[i * 2 + 1]], j = (i + 1) % 4, b = [o.f[j * 2], o.f[j * 2 + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (s) => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L], gate = i % 2 ? L * .3 : 0; for (const [s, e] of gate ? [[0, gate - .8], [gate + .8, L]] : [[0, L]]) { st.fence(q(s), q(e), 3); sheet.wall(q(s), q(e), 3, [.24, .25, .26], S.chain, .04); } }
  } else if (o.k === 'basketball') {
    const full = o.l > 19 && o.w < o.l * .85, f = st.from(o.x, o.y, o.a); sheet.rect(o, o.l / 2 + .6, o.w / 2 + .6, luck < .7 ? TAR : ACRYLIC[1][1], S.plain); sheet.rect(o, o.l / 2, o.w / 2, luck < .3 ? [.45, .34, .05] : CHALK, full ? S.full : S.half, { up: .03 }); for (const s of full ? [-1, 1] : [-1]) st.hoop(f, s * (o.l / 2 + .15), s);
  } else if (['soccer', 'hockey', 'rugby'].includes(o.k)) {
    const f = st.from(o.x, o.y, o.a); if (o.s === 'turf') sheet.rect(o, o.l / 2 + 1.5, o.w / 2 + 1.5, [.028, .082, .024], S.bowls, { L: o.l + 3, W: o.w + 3 }); sheet.rect(o, o.l / 2, o.w / 2, CHALK, S[o.k], { up: .05 });
    for (const s of [-1, 1]) { const e = s * (o.l / 2 - 1.5), g = st.from(...f.at(e, 0), o.a); o.k === 'rugby' ? st.posts(g, 0) : o.k === 'hockey' ? st.goal(g, 0, s, sheet, 3.66, 2.14) : o.w > 40 ? st.goal(g, 0, s, sheet) : st.goal(g, 0, s, sheet, Math.min(5, o.w * .25), 2); }
  } else if (o.k === 'ball') {
    const R = Math.min(o.l, 95); sheet.lay(o, [[-4.5, -4.5], [4, -4.5], [R * .72, -R * .71], [R * .72, -13], [32.5, -13], [32.5, 13], [R * .72, 13], [R * .72, R * .71], [4, 4.5], [-4.5, 4.5]], [.15, .10, .064], S.ball, { L: R, up: .05 });
    const f = st.from(o.x, o.y, o.a), P = [[-1.5, -7.5], [-5.5, -3], [-5.5, 3], [-1.5, 7.5]].map((p) => f.at(...p)); if (!o.n) { for (let i = 1; i < 4; i++) { const h = i === 2 ? 5.5 : 4; st.fence(P[i - 1], P[i], h, 2.5); sheet.wall(P[i - 1], P[i], h, [.24, .25, .26], S.chain, .04); } for (const s of [-1, 1]) st.bench(st.from(...f.at(4, s * 10), o.a - s * Math.PI / 2)); }
  } else if (o.k === 'cricket') sheet.rect(o, 11.5, 1.6, [.2, .17, .10], S.cricket, { L: 23, W: 3.2 });
  else if (o.k === 'bowls') sheet.rect(o, o.l / 2, o.w / 2, [.04, .10, .025], S.bowls);
  else if (o.k === 'play') {
    const X = poly.map((p) => p[0] - x), Y = poly.map((p) => p[1] - y), area = Math.abs(X.reduce((s, v, i) => { const j = (i + 1) % X.length; return s + v * Y[j] - X[j] * Y[i]; }, 0)) / 2, sand = o.s === 'sand', rubber = !sand && luck > .6, own = X.map((v, i) => [v, Y[i]]);
    sheet.lay({ x, y, a: 0 }, own, sand ? [.27, .215, .14] : rubber ? [[.022, .045, .078], [.085, .034, .024], [.026, .052, .032]][Math.floor(luck * 30) % 3] : [.29, .195, .118], S.sand, { L: 1, W: 1 });
    // a rim of timber around it, and things as long as there is room
    for (let i = 0; i < poly.length; i++) { yield; const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3); for (let j = 0; j < n; j++) { const m = (j + .5) / n, f = st.from(a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, Math.atan2(b[1] - a[1], b[0] - a[0])); st.box(f, L / n + .02, .2, .14, sand || rubber ? { c: '#a5a39c', r: .85 } : timber, 0, 0, .04); } }
    const want = [['tower', 4.3], ['swings', 2.9], ['dome', 2.3], ['spinner', 1.7], ['rider', 1], ['seesaw', 1.9], ['rider', 1]]; if (area > 420) want.push(['tower', 4.3], ['swings', 2.9], ['rider', 1], ['spinner', 1.7]); if (area > 900) want.push(['swings', 2.9], ['seesaw', 1.9], ['dome', 2.3]); const c = PAINT[Math.floor(luck * 997) % PAINT.length];
    for (const g of places(poly, want.map((w) => w[0] === 'tower' && area < 130 ? ['rider', 1] : w), o.t)) { yield; st[g.name](st.from(g.x, g.y, Math.floor(chance(g.x, g.y, 2) * 8) * Math.PI / 4), c); }
  }
  yield; const flat = sheet.build(); yield; return { x, y, z, sheet: flat, kit: kit.parts.length ? yield* kit.building() : null, solid: st.solid };
}

// The outline is in world metres. Courts can have one shared fence or a separate surround on each court.
export function bounds(o) {
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
  const add = (x, y) => { left = Math.min(left, x); bottom = Math.min(bottom, y); right = Math.max(right, x); top = Math.max(top, y); };
  const rect = (x, y, a, l, w) => {
    const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), dx = (l * c + w * s) / 2, dy = (l * s + w * c) / 2;
    add(x - dx, y - dy); add(x + dx, y + dy);
  };
  const poly = o.o || o.f;
  if (poly?.length) for (let i = 0; i < poly.length; i += 2) add(poly[i], poly[i + 1]);
  else if (o.c) for (const [, x, y, a, l, w] of o.c) rect(x, y, a, l + 8, w + 4);
  else if (o.k === 'cricket') rect(o.x, o.y, o.a, 23, 3.2);
  else if (o.k === 'ball') { const r = Math.min(o.l, 95) * .72; rect(o.x + Math.cos(o.a) * r / 2, o.y + Math.sin(o.a) * r / 2, o.a, r + 10, r * 2); }
  else rect(o.x, o.y, o.a, o.l, o.w);
  return { x: (left + right) / 2, y: (bottom + top) / 2, rx: (right - left) / 2, ry: (top - bottom) / 2 };
}

export class Parks {
  constructor(scene, { city, terrain, low = false }) { this.own = [scene, { city, terrain, low }]; Object.assign(this, { scene, city, terrain, low, list: [], at: [1e9, 1e9], rush: false, reach: 1 }); this.ground = (x, y) => terrain.ground(x, y) + .15; this.flat = flat(); this.solid = kitMaterial({ key: 'small', slim: true }); }
  take(d) { this.list = d.fields.map(o => ({ o, ...bounds(o), made: null })); return this; }
  async load(url) { const r = await fetch(fileOf(url)); if (r.ok) this.take(await r.json()); else if (r.status !== 404) throw new Error(`${url}: ${r.status}`); return this; }
  // a city with a list of building permits has building sites too, in a file beside this one
  async more(url) { const r = await fetch(fileOf(url)).catch(() => null); if (r?.ok) { const { Sites } = await import('./sites.js'); this.sites = new Sites(...this.own).take(await r.json()); } return this; }
  update(x, y, up = 0, reach = 1) {
    if (this.sites) { this.sites.rush = this.rush; this.sites.update(x, y, up, reach); }
    // Somebody is nearly there: its walls and nets can't wait, whatever else is in line (`soon`, bits.js). That is always far inside of what is kept.
    for (const [i, p] of this.list.entries()) if (!p.made && Math.abs(p.x - x) < p.rx + soon.m && Math.abs(p.y - y) < p.ry + soon.m && up - (p.z ??= this.ground(p.x, p.y)) < 40 + soon.m) {
      if (this.working === p) { this.job.go(true); this.job = this.working = null; } else whole(this.make(p, i));
    }
    // How far it reaches now. Another graphics setting changes that while a job is still running.
    const q = Math.min(1.2, reach), high = height(this.terrain, x, y, up);
    // Braking removes the forecast, never the margin for keeping what it prepared.
    const near = range(this.city, NEAR * q, high), keep = Math.max(FAR * q, near + (this.city.high ? LEAD + 8 : 0));
    // Finish a small job across pictures, but never finish the previous neighbourhood after a jump.
    if (this.job) {
      if (distance(this.working, x, y, up) >= keep) this.job.work.return();
      else if (!this.job.go(this.rush)) return;
      this.job = this.working = null; this.at = [1e9, 1e9];
    }
    if (Math.hypot(x - this.at[0], y - this.at[1], up - (this.up || 0)) < 8 && reach === this.reach) return;
    this.at = [x, y]; this.up = up; this.reach = reach;
    const [px, py] = ahead(this.city, x, y);
    let next, score = Infinity, index;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      if (!p.made && (Math.abs(p.x - x) > keep + p.rx || Math.abs(p.y - y) > keep + p.ry)) continue;
      p.z = this.ground(p.x, p.y);
      const d = distance(p, x, y, up);
      if (p.made) {
        if (d > keep) this.drop(p);
        else if (p.made.kit) p.made.kit.castShadow = !this.low && d < 90;
      } else {
        const then = Math.min(d, distance(p, px, py, up));
        if ((this.city.high ? then : d) >= near) continue;
        if (this.rush) whole(this.make(p, i));
        else { const rank = priority(d, then, p.rx + p.ry); if (rank < score) { score = rank; next = p; index = i; } }
      }
    }
    if (next) {
      const job = new Bit(this.make(next, index));
      if (!job.go(false)) { this.job = job; this.working = next; }
      this.at = [1e9, 1e9];
    }
  }
  *make(p, i) {
    const g = yield* (p.placing || placing)(p.o, this.ground); yield;
    const flat = yield* packing(new THREE.Mesh(g.sheet, this.flat));
    const kit = g.kit && (yield* packing(new THREE.Mesh(yield* slimming(g.kit), this.solid)));
    const add = m => {
      m.position.x += g.x; m.position.y += g.z; m.position.z -= g.y;
      m.receiveShadow = true; m.updateMatrixWorld(); m.matrixAutoUpdate = false; this.scene.add(m); return m;
    };
    p.made = { flat: add(flat), kit: kit && add(kit), id: `p${i}` }; p.made.flat.renderOrder = 1; p.made.keys = this.city.addWalls(Float32Array.from(g.solid), p.made.id, 0);
  }
  drop(p) { for (const m of [p.made.flat, p.made.kit]) if (m) { this.scene.remove(m); m.geometry.dispose(); } this.city.dropWalls(p.made.keys, p.made.id); p.made = null; }
}
