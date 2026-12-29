// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seawall round Stanley Park close to: one row of long granite slabs on top, a wall of fitted blocks below them down to the
// rock, brown weed up to the line of the tide, and the line or the low kerb between riders and walkers. Where it stands and how
// high comes from seawall.bin (pipeline/20_seawall.py). Further off than FAR the ground's own plain wall takes over. Fetched after the start.
// Source: own design, after photos of the wall from 2006 to 2024. The size of a slab and of the blocks is judged from them.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { ahead, priority, range } from './approach.js';

const FAR = 520, NEAR = 90, PIECE = 44;                // metres: how far it is drawn, how far it throws a shadow; slabs in one shape
export const KERB = .15, TALL = .40, IN = .24, OUT = .34;      // m: paving over the bare ground; a slab over the paving, and how far it reaches in over the path and out over the water
const FACE = OUT - .06, LEAN = .11, ROUND = .03, GAP = .007;   // m: the blocks stand a little back from the slabs and lean inwards on the way up; worn edge; half a joint
const LINE = .055, STEP = .09, WIDE = .075;                    // half the width of the painted line, height and half the width of the kerb
const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

const DRAW = /* glsl */`
  float kind_ = floor(vS.z + .5), eye_ = length(vW - cameraPosition), px_ = max(max(length(dFdx(vS.xy)), length(dFdy(vS.xy))), 1e-4), fine_ = 1. - smoothstep(.004, .03, px_), rise_ = 0.; vec2 side_ = vec2(0.), q_ = vS.xy; vec3 c_;
  if (kind_ < .5) {      // a slab: pale grey granite, sawn roughly, with grains, stains and lichen
    float own_ = vS.w; vec2 s_ = abs(N.y) > .6 ? vW.xz : vec2(q_.x, vW.y); c_ = mix(vec3(.330, .322, .305), vec3(.415, .405, .385), own_) * mix(vec3(1.05, 1., .93), vec3(.95, 1., 1.05), fract(own_ * 7.3));
    float g1_ = vnoise(s_ * 95.), g2_ = vnoise(s_ * 160. + 7.), wide_ = fbm(s_ * 1.7 + own_ * 40.); c_ *= 1. + ((g1_ - .5) * .30 + (g2_ - .5) * .34) * fine_; c_ *= mix(.72, 1.10, smoothstep(.25, .7, wide_));
    float moss_ = smoothstep(.56, .74, fbm(s_ * 3.1 + 11.) * .8 + vnoise(s_ * 17.) * .2); c_ = mix(c_, vec3(.115, .118, .098), moss_ * .55); c_ = mix(c_, vec3(.42, .43, .34), smoothstep(.72, .80, vnoise(s_ * 6.3 + 90.)) * .35 * fine_);
    float cut_ = vnoise(vec2(q_.x * 26., vW.y * 5.)); if (abs(N.y) < .6) c_ *= mix(1., .80 + .35 * cut_, fine_); rise_ = (vnoise(s_ * 13.) * .006 + g1_ * .0008 + (abs(N.y) < .6 ? cut_ * .003 : 0.)) * fine_ + fbm(s_ * 2.3) * .012; rough_ = .86; occ *= abs(N.y) < .6 ? smoothstep(-.06, .22, vH) * .45 + .55 : 1.;
  } else if (kind_ < 1.5) {      // the wall: blocks of mixed sizes in uneven rows, pale mortar, weed below
    // hewn by hand: no edge is quite straight. The face of each block bulges a little and leans its own way, the mortar lies deeper, in its shade
    vec2 h_ = q_ + ((vec2(vnoise(q_ * 5.), vnoise(q_ * 5. + 40.)) - .5) * .030 + (vec2(vnoise(q_ * 23. + 9.), vnoise(q_ * 23. + 70.)) - .5) * .016) * (1. - smoothstep(.01, .05, px_));
    vec4 b_ = ashlar_(h_); float edge_ = b_.x, id_ = b_.y, aa_ = max(px_, .004), joint_ = 1. - smoothstep(.009 - aa_, .009 + aa_, edge_), h1_ = h11(id_ * 91.7), h2_ = h11(id_ * 37.3 + 5.), calm_ = smoothstep(.02, .15, px_);
    c_ = mix(vec3(.235, .240, .245), vec3(.475, .468, .445), h1_ * .75 + .12); c_ *= h2_ > .84 ? vec3(1.08, .98, .86) : h2_ < .16 ? vec3(.80, .85, .92) : vec3(1.); c_ = mix(c_, vec3(.365, .362, .350), calm_ * .30); vec2 s_ = q_ + id_ * 13.;
    float g1_ = vnoise(s_ * 80.), g2_ = vnoise(s_ * 33.), lump_ = fbm(s_ * 5.); c_ *= 1. + ((g1_ - .5) * .34 + (g2_ - .5) * .30) * fine_; c_ *= mix(.78, 1.14, lump_);
    c_ *= mix(1., .80, smoothstep(.030, .008, edge_) * (1. - joint_) * (1. - calm_)); c_ = mix(c_, vec3(.27, .265, .245) * mix(.55, 1., vnoise(q_ * 9.)), joint_ * mix(.85, .30, calm_));
    float run_ = smoothstep(.50, .78, vnoise(vec2(q_.x * 2.1, q_.y * .22)) * .7 + vnoise(vec2(q_.x * 9., q_.y * .6)) * .3); c_ *= mix(1., .62, run_);      // water runs down from the joints of the slabs
    float own1_ = h11(id_ * 17.9) - .5, own2_ = h11(id_ * 23.1) - .5; side_ = b_.zw * smoothstep(.030, .006, edge_) * .34 * (1. - calm_) + vec2(own1_, own2_) * .20 * (1. - calm_ * .5);
    side_ += ((vec2(vnoise(s_ * 7. + 30.), vnoise(s_ * 7. + 60.)) - .5) * .40 + (vec2(vnoise(s_ * 31. + 9.), vnoise(s_ * 31. + 90.)) - .5) * .26) * (1. - smoothstep(.015, .08, px_)); rough_ = .93;
    float tide_ = q_.y + (fbm(vec2(q_.x * .9, 3.)) - .5) * .5 + (vnoise(q_ * vec2(7., 5.)) - .5) * .30, damp_ = smoothstep(2.05, 1.45, tide_), weed_ = smoothstep(1.34, 1.20, tide_); c_ = mix(c_, c_ * vec3(.50, .49, .45), damp_ * .85);
    // rockweed: tufts as big as a fist that hang over each other, ochre at their tips and nearly black between them; barnacles where it is thin, further down
    if (weed_ > 0.) {
      vec2 w0_ = q_ * vec2(13., 9.) + (vec2(vnoise(q_ * 9.), vnoise(q_ * 9. + 30.)) - .5) * 2.2 + (vec2(vnoise(q_ * 34.), vnoise(q_ * 34. + 30.)) - .5) * 1.3, g_ = floor(w0_), to_ = vec2(0.); float d_ = 9., k_ = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o_ = g_ + vec2(i, j), t_ = o_ + .15 + h22(o_ + 3.) * .7 - w0_; t_.y *= t_.y > 0. ? .62 : 1.25; float l_ = length(t_); if (l_ < d_) { d_ = l_; to_ = t_; k_ = h21(o_ + 9.); } }
      float hair_ = vnoise(vec2(q_.x * 95. + vnoise(q_ * 11.) * 14., q_.y * 40. + vnoise(q_ * 13. + 5.) * 9.)), far_ = smoothstep(.02, .10, px_), tuft_ = mix(smoothstep(.95, .25, d_ + (hair_ - .5) * .55), .5, far_);
      vec3 w_ = mix(vec3(.028, .020, .008), mix(vec3(.150, .092, .022), vec3(.235, .150, .036), k_), tuft_ * (.35 + 1.0 * mix(hair_, .5, far_))); w_ = mix(w_, w_ * vec3(.45, .92, .45) + vec3(0., .018, 0.), smoothstep(.62, .8, vnoise(q_ * vec2(.7, 1.6) + 40.)) * .7);
      float full_ = weed_ * smoothstep(.36, .40, vnoise(q_ * 2.7) * .45 + ((1. - d_) * .35 + (hair_ - .5) * .30) * (1. - far_) + weed_ * .22 + far_ * .15) * smoothstep(-.35, .55, q_.y + fbm(q_ * 1.3 + 8.) - .3); c_ = mix(c_, mix(c_, vec3(.40, .39, .355), .7), (weed_ - full_) * smoothstep(.52, .70, vnoise(q_ * 38.) * .6 + vnoise(q_ * 7. + 3.) * .4) * fine_);
      c_ = mix(c_, w_, full_); side_ = mix(side_, (-to_ * .55 + vec2(hair_ - .5, vnoise(q_ * 60.) - .5) * .7) * (1. - far_), full_); rough_ = mix(rough_, .62, full_); }
    occ *= mix(1., .72, smoothstep(-.35, 0., vH));      // below the edge of the slabs
  } else if (kind_ < 2.5) { float w_ = vnoise(vW.xz * 5.) * .5 + vnoise(vW.xz * 31.) * .5; if (w_ < .27 * fine_ + .05) discard; c_ = vec3(.60, .60, .57) * mix(.62, 1.05, w_); rough_ = .75; }      // worn paint
  else { float g_ = vnoise(vW.xz * 60. + vW.y * 40.); c_ = vec3(.335, .33, .315) * (.85 + .3 * g_ * fine_) * mix(.75, 1.1, fbm(vW.xz * 1.3)); if (fract(q_.x / 2.4) * 2.4 < max(.012, px_)) c_ *= .45; rise_ = g_ * .003 * fine_; rough_ = .9; }
  { vec3 dx_ = dFdx(vW), dy_ = dFdy(vW), r1_ = cross(dy_, N), r2_ = cross(N, dx_); float dt_ = dot(dx_, r1_); bump_ = normalize(abs(dt_) * N - clamp(sign(dt_) * (dFdx(rise_) * r1_ + dFdy(rise_) * r2_), -abs(dt_) * 1.6, abs(dt_) * 1.6));
    // the round edges of the blocks: along the wall, in the direction in which u grows, and up
    vec3 al_ = normalize(vec3(-N.z, 0., N.x) + 1e-5); al_ *= dot(al_, dx_) * dFdx(q_.x) + dot(al_, dy_) * dFdy(q_.x) < 0. ? -1. : 1.; bump_ = normalize(bump_ + (al_ * side_.x + vec3(0., side_.y, 0.))); }
  float wet_ = uWet * (kind_ < 1.5 ? .5 + .5 * abs(N.y) : 1.); c_ *= mix(1., .50, wet_); rough_ = mix(rough_, .34, wet_); diffuseColor.rgb = c_; float o_ = ambient(skyOpen(vW)); occ *= o_; occS = occ * .8;`;

const ROWS = /* glsl */`varying vec4 vS; varying float vH; vec3 bump_;
// the block under a point of the wall: how far its nearest joint is, and a number of its own
float seam_(float i, float r){ return (i + (h21(vec2(i, r)) - .5) * .62) * .42; }
vec4 ashlar_(vec2 q){
  float R = .30, y = q.y / R + .12 * sin(q.x * .37) + .06 * sin(q.x * 1.1 + 2.), r = floor(y), v = (y - r) * R, x = q.x + h11(r + 31.) * 17., i = floor(x / .42); if (x < seam_(i, r)) i -= 1.; else if (x > seam_(i + 1., r)) i += 1.;
  float a = seam_(i, r), b = seam_(i + 1., r), k = h21(vec2(i + 3., r * 1.7 + 9.)), id = h21(vec2(i, r) * 1.31 + 4.); vec2 lo = vec2(a, 0.), hi = vec2(b, R), p = vec2(x, v);
  if (k < .42) { float m = R * mix(.38, .62, h11(id * 53.)); if (p.y < m) { hi.y = m; id += .37; } else lo.y = m; if (k < .2) { float n = mix(a, b, mix(.35, .65, h11(id * 71.))); if (p.x < n) { hi.x = n; id += .11; } else lo.x = n; } }
  vec2 e = min(p - lo, hi - p), c = max(.05 - e, 0.), way = step(p - lo, hi - p) * 2. - 1.; float l_ = length(c); return vec4(min(min(e.x, e.y), .05 - l_), id, way * (l_ > 0. ? c / l_ : vec2(e.x < e.y, e.x >= e.y)));      // z, w: the direction of the nearest edge
}`;

export const seawallMaterial = () => patch(new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), { key: 'seawall', vPars: 'attribute vec4 stone; attribute float over; varying vec4 vS; varying float vH;', vMain: 'vS = stone; vH = over;', fPars: ROWS, fColor: DRAW, fNormal: 'normal = normalize((viewMatrix * vec4(bump_, 0.)).xyz);' });

// numbers of the file, back in metres
function runs(n, at, d, ...rows) {
  const out = [], m = d.length / 2; for (let r = 0, o = 0; r < n.length; o += n[r], r++) { let x = at[r * 2], y = at[r * 2 + 1]; const p = []; for (let i = o; i < o + n[r]; i++) { x += d[i]; y += d[m + i]; p.push([x / 100, y / 100, ...rows.map((a) => a[i] / 100)]); } out.push(p); } return out;
}

export const runsOf = (d) => ({ walls: runs(d.n, d.at, d.d, d.path, d.foot, d.cap), lines: runs(d.ln, d.lat, d.ld, d.lz).map((points, i) => ({ points, kind: d.lk[i] })) });

// what stops a rider at the slabs: from corner to corner, the top (each has the height of its first corner, and lies flush where a pier begins), and the bottom just below the path (six numbers each, see addWalls in solid.js)
export function stops(walls) {
  const out = []; for (const w of walls) for (let i = 1; i < w.length; i++) out.push(w[i - 1][0], w[i - 1][1], w[i][0], w[i][1], w[i - 1][4] + KERB + TALL, Math.min(w[i - 1][2], w[i][2]) - .5); return new Float32Array(out);
}

class Shape {
  constructor(x, y) { Object.assign(this, { x, y, pos: [], nor: [], stone: [], over: [], idx: [] }); }
  corner([x, y, z], n, u, kind, own, over) { this.pos.push(x - this.x, z, this.y - y); this.nor.push(n[0], n[2], -n[1]); this.stone.push(u, z, kind, own); this.over.push(over); return this.pos.length / 3 - 1; }
  // four corners, counter-clockwise as seen from outside; u along the wall at each of them, `path` the paving there
  quad(p, u, kind, own, path) { const [a, b, c, d] = p, e = [0, 1, 2].map((k) => c[k] - a[k]), f = [0, 1, 2].map((k) => d[k] - b[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-6) return; const i = p.map((q, k) => this.corner(q, n.map((v) => v / l), u[k], kind, own, q[2] - path)); this.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
  build() { const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor.flatMap((v, i) => (i % 3 === 2 ? [Math.round(v * 127), 0] : [Math.round(v * 127)]))), 4, true)); g.setAttribute('stone', f(this.stone, 4)); g.setAttribute('over', f(this.over, 1)); g.setIndex(this.idx); g.computeBoundingSphere(); return g; }
}

// The slabs from joint `from` to joint `to` of one run, and the wall below them. The water is on the right of the run
export function wallShape(run, from, to, along, terrain) {
  const s = new Shape(run[from][0], run[from][1]), N = run.length, side = (i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const slab = (j) => { const a = run[j], own = rnd(j * 3.1 + a[0]), path = (a[2] + run[j + 1][2]) / 2 + KERB, top = a[4] + KERB + TALL + (own - .5) * .02; return { own, path, top, under: Math.min(path, top - .26) }; };
  for (let j = from; j < to; j++) {
    const a = run[j], b = run[j + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], na = side(j), nb = side(j + 1), { own, path, top, under } = slab(j), u0 = along[j], u1 = along[j + 1], foot = Math.min(a[2], b[2]) + KERB - .08, w0 = IN + (rnd(j + a[1]) - .5) * .02, w1 = OUT + (rnd(j * 2.3 + a[1]) - .5) * .025;
    // A lawn or bare ground has no kerb lift. Carry the inside of the slab down that much
    // further unless there are already blocks below it.
    let base = foot - KERB;
    const deep = (e, p, n, z) => { const o = FACE + (under - z) * LEAN; return [p[0] + n[0] * o, p[1] + n[1] * o, z]; }, za = Math.min(a[3], under) - .5, zb = Math.min(b[3], under) - .5; s.quad([deep(0, a, na, za), deep(1, b, nb, zb), deep(1, b, nb, under + .03), deep(0, a, na, under + .03)], [u0, u1, u1, u0], 1, own, path);
    // Where a lower path runs behind the cap its underside is exposed. Carry the inner face down to the same footing as the blocks outside.
    if (terrain) {
      const x = a[0] - na[0] * IN, y = a[1] - na[1] * IN, u = b[0] - nb[0] * IN, v = b[1] - nb[1] * IN;
      for (let k = 0; k <= 4; k++) if (terrain.level(x + (u - x) * k / 4, y + (v - y) * k / 4) + KERB < foot) {
        s.quad([[u, v, zb], [x, y, za], [x, y, foot], [u, v, foot]], [u1, u0, u0, u1], 1, own, path);
        base = foot; break;
      }
    }
    const at = (e, o, z) => { const p = e ? b : a, n = e ? nb : na, g = e ? -GAP : GAP; return [p[0] + n[0] * o + t[0] * g, p[1] + n[1] * o + t[1] * g, z]; }, rows = [[-w0, base], [-w0, top - ROUND], [-w0 + ROUND, top], [w1 - ROUND, top], [w1, top - ROUND], [w1, under], [FACE - .04, under]];
    for (let k = 0; k + 1 < rows.length; k++) s.quad([at(1, ...rows[k]), at(0, ...rows[k]), at(0, ...rows[k + 1]), at(1, ...rows[k + 1])], [u1, u0, u0, u1], 0, own, path);
    for (const e of [0, 1]) { const p = rows.slice(0, 6).map((r) => at(e, ...r)), u = e ? u1 : u0; for (let k = 1; k + 1 < p.length; k++) { const q = [p[0], p[k], p[k + 1], p[k + 1]]; s.quad(e ? q : q.reverse(), [u, u, u, u], 0, own, path); } }
    // The blocks lean from the underside of each slab. At a step the higher face reaches further out,
    // all the way to the foot. Close that side towards the lower slab, even across a mesh boundary.
    for (const [i, p, n, z, u] of [[j - 1, a, na, za, u0], [j + 1, b, nb, zb, u1]]) {
      const end = i < 0 || i + 1 === N;
      if (!end && slab(i).under >= under) continue;
      const back = [p[0] - n[0] * IN, p[1] - n[1] * IN], panel = [[...back, z], deep(0, p, n, z), deep(0, p, n, under + .03), [...back, under + .03]], v = u + 1.2;
      const flip = end ? p === a : p === b;      // keep the existing run ends facing inwards
      s.quad(flip ? panel.reverse() : panel, [u, v, v, u], 1, own, path);
    }
  }
  return s.build();
}

// painted line (kind 0) or kerb (kind 1), a ribbon without breaks at its bends
export function lineShape(run, kind, from, to, along) {
  const s = new Shape(run[from][0], run[from][1]), N = run.length, n = (i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, rows = kind ? [[WIDE, -.03], [WIDE, STEP - .02], [WIDE - .02, STEP], [-WIDE + .02, STEP], [-WIDE, STEP - .02], [-WIDE, -.03]] : [[LINE, .018], [-LINE, .018]];
  for (let j = from; j < to; j++) { const a = run[j], b = run[j + 1], na = n(j), nb = n(j + 1), at = (p, q, [o, z]) => [p[0] + q[0] * o, p[1] + q[1] * o, p[2] + KERB + z]; for (let k = 0; k + 1 < rows.length; k++) s.quad([at(a, na, rows[k + 1]), at(b, nb, rows[k + 1]), at(b, nb, rows[k]), at(a, na, rows[k])], [along[j], along[j + 1], along[j + 1], along[j]], 2 + kind, 0, a[2] + KERB); }
  return s.build();
}

export class Seawall {
  constructor(scene, d, { city, terrain } = {}) {
    this.scene = scene; this.mat = seawallMaterial(); this.pieces = []; this.at = [1e9, 1e9]; const far = (run) => { const s = [0]; for (let i = 1; i < run.length; i++) s.push(s[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1])); return s; };
    const { walls, lines } = runsOf(d);
    const add = (run, make) => { const s = far(run); for (let a = 0; a + 1 < run.length; a += PIECE) { const b = Math.min(run.length - 1, a + PIECE), p = run.slice(a, b + 1), x = p.reduce((v, q) => v + q[0], 0) / p.length, y = p.reduce((v, q) => v + q[1], 0) / p.length; this.pieces.push({ x, y, r: Math.max(...p.map((q) => Math.hypot(q[0] - x, q[1] - y))), make: () => make(run, a, b, s, terrain), mesh: null, from: [p[0][0], p[0][1]] }); } };
    for (const w of walls) add(w, wallShape); for (const l of lines) add(l.points, (run, a, b, s) => lineShape(run, l.kind, a, b, s));
    // low enough to jump, too high to ride over: like the railings
    this.city = city; city?.addWalls(stops(walls), 'seawall', 2);
  }
  update(x, y, up = 0, reach = 1) {
    if (Math.hypot(x - this.at[0], y - this.at[1], up - (this.up || 0)) < 9 && reach === this.reach) return;
    this.at = [x, y]; this.up = up; this.reach = reach;
    // The wall follows sea level. Keep the same allowance for height on both sides of the distance test.
    const rise = up * .8, far = range(this.city, FAR * Math.min(1, reach), rise), [px, py] = ahead(this.city, x, y), next = [];
    for (const p of this.pieces) {
      const d = Math.max(0, Math.hypot(p.x - x, p.y - y) - p.r);
      if (Math.hypot(d, rise) >= far) {
        if (p.mesh) { this.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh = null; }
      } else if (p.mesh) p.mesh.castShadow = d < NEAR;
      else next.push({ p, d, score: priority(d, Math.max(0, Math.hypot(p.x - px, p.y - py) - p.r), p.r) });
    }
    if (!this.rush && next.length > 3) { next.sort((a, b) => a.score - b.score); next.length = 3; this.at[0] = 1e9; }
    for (const { p, d } of next) {
      p.mesh = new THREE.Mesh(p.make(), this.mat); p.mesh.position.set(p.from[0], 0, -p.from[1]); p.mesh.receiveShadow = true; p.mesh.castShadow = d < NEAR;
      p.mesh.matrixAutoUpdate = false; p.mesh.updateMatrix(); this.scene.add(p.mesh);
    }
  }
}
