// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Gardens and lanes: hedges, fences, low walls, front walks, shrubs, and the poles, wires and bins behind the houses. Where the
// lots end is a fact, what stands on their edges is a guess (pipeline/16_gardens.py). Everything is drawn as copies of a few shapes,
// only near the viewer. Source: own design, after the older neighbourhoods of the west side.
// 3D made with: Claude Opus 5.6
import { ahead, height, priority, range, steady, waiting } from './approach.js';
import * as THREE from 'three';
import { U, patch } from '../core/shared.js';
import { load } from '../city/format.js';
import { Kit, kitMaterial } from './kit.js';
import { Pool } from './scatter.js';
import { blades, leafMaterial } from './undergrowth.js';
import { slim } from './slim.js'; import { Patches } from '../city/patches.js'; import { soon } from '../core/bits.js';
import { green } from './greenery.js';

export const SLAB = .03, UNDER = .15, TWIST = 4;      // m that a walk lies above the lawn, that it reaches down into the ground, and that .5 in the number of a slab stands for
export const KINDS = ['hedge', 'cedar', 'boards', 'pickets', 'stone', 'concrete', 'walk', 'bed'], THINGS = ['bush', 'bloom', 'ball', 'grasses', 'bin', 'flowers', 'thicket', 'flowering'];
// Half the width of each of them over its height, as update() draws it, and the slope that is drawn as bare rock: 50 degrees, between what a lawn and what a forest floor allow (`crag` in src/core/materials.js)
const HALF = [.625, .625, .625, .55, 0, .75, .69, .69], ROCK = 1.2, THICKET = 6, SINK = .06;
const FAR = 270, PLANTS = 130, LEAVES = 20, WIRES = 210, POLE = 10.4, PIECE = 4;      // metres: how far things are drawn, the length of a piece that follows the ground, and how high a pole is
const chance = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const WIDE = [.62, .8, .05, .05, .3, .2, 0, 0];
// colours: clipped laurel and box, cedar, weathered or stained boards, painted pickets, granite, concrete, sidewalk
const TONES = [[[.045, .085, .022], [.06, .11, .028], [.035, .07, .024]], [[.032, .062, .03], [.04, .075, .03]], [[.23, .19, .15], [.17, .115, .075], [.27, .25, .22], [.12, .085, .06]], [[.78, .78, .74], [.72, .70, .64], [.3, .33, .3]], [[.24, .235, .225], [.2, .19, .18]], [[.4, .39, .37], [.34, .335, .325]], [[.42, .41, .385], [.36, .35, .335]], [[.075, .05, .034], [.095, .062, .04]]];

// shrubs that nobody clips: salal, Oregon grape, red-osier dogwood, spirea, snowberry
const GROWN = [[.036, .074, .022], [.052, .088, .024], [.07, .11, .03], [.082, .112, .04], [.058, .098, .036]];

// a clipped hedge: 1 m long, high and wide, with round shoulders and enough points to look grown, in STEPS equal parts along its length
const STEPS = 6;
export function hedge() {
  const ring = [[.5, 0], [.52, .3], [.52, .62], [.47, .88], [.3, 1], [0, 1.03], [-.3, 1], [-.47, .88], [-.52, .62], [-.52, .3], [-.5, 0]], n = STEPS, pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (const [z, y] of ring) pos.push(i / n - .5, y, z);
  const w = ring.length; for (let i = 0; i < n; i++) for (let k = 0; k < w - 1; k++) { const a = i * w + k, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  // the ends have points of their own, so that they are lit and drawn as flat faces
  for (const e of [-.5, .5]) { const c = pos.length / 3; for (const [z, y] of ring) pos.push(e, y, z); pos.push(e, .5, 0); for (let k = 0; k < w; k++) e > 0 ? idx.push(c + w, c + (k + 1) % w, c + k) : idx.push(c + w, c + k, c + (k + 1) % w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// a round shrub that stands on the ground, a metre high and wide
export function shrub() { const g = new THREE.IcosahedronGeometry(.5, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.05, Math.max(0, p.getY(i) * 1.02 + .46), p.getZ(i) * 1.05); g.computeVertexNormals(); g.deleteAttribute('uv'); const s = new THREE.BufferGeometry(); s.setAttribute('position', p); s.setAttribute('normal', g.attributes.normal); s.setIndex([...Array(p.count).keys()]); return s; }
// Loose leaves that break the outline of a hedge or a shrub. Each is rooted on an edge between two corners of the plant that is drawn, on one of the hedge and on one of the shrub,
// so that it stays on it however that is stretched and bulges, and it is as long as a leaf on a plant of any size. `ra`, `rb` and `ha`, `hb`: the two corners, and how far from the first to the second
export function rooted(g, n, holds) {
  const p = g.attributes.position, at = (i) => [p.getX(i), p.getY(i), p.getZ(i)], edges = new Map(), a = [], b = []; let all = 0;
  for (let i = 0; i < g.index.count; i += 3) for (const [k, l] of [[0, 1], [1, 2], [2, 0]]) { const e = [at(g.index.getX(i + k)), at(g.index.getX(i + l))]; if (e.every(holds)) edges.set(e.map((c) => c.map((v) => v.toFixed(4)).join()).sort().join(' '), e); }
  const list = [...edges.values()].map(([c, d]) => [c, d, all += Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2])]);
  for (let i = 0; i < n; i++) { const t = ((i + .5) * .61803399 % 1) * all, k = list.findIndex((e) => e[2] > t), [c, d, end] = list[k]; for (let v = 0; v < 4; v++) { a.push(...c, (end - t) / (end - (list[k - 1]?.[2] || 0))); b.push(...d); } }
  return [new THREE.Float32BufferAttribute(a, 4), new THREE.Float32BufferAttribute(b, 3)];
}
function tuft() {
  const l = [], n = 64; for (let i = 0; i < n; i++) { const r = chance(i, 3); l.push({ a: chance(i, 7) * 6.283, len: .09 + r * .06, wide: .026 + r * .012, rise: .05 + .06 * chance(i, 5), sag: .03, segs: 1, k: 1, from: [0, -.01, 0] }); }
  const g = blades(l); [['ra', 'rb', shrub(), ([, y]) => y > .44], ['ha', 'hb', hedge(), ([, y]) => y > .55]].forEach(([a, b, on, holds]) => { const r = rooted(on, n, holds); g.setAttribute(a, r[0]); g.setAttribute(b, r[1]); });
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 1); return g;      // it reaches as far as the plant, not as far as one leaf
}
// long arching blades of ornamental grass
function grasses() { const l = []; for (let i = 0; i < 30; i++) { const r = chance(i, 9); l.push({ a: i * 2.39996, len: .32 + r * .3, wide: .016, rise: 1.5 + r * .7, sag: 1 + r * .5, segs: 4, k: 1 }); } return blades(l); }
const box = () => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); g.deleteAttribute('uv'); return g; };
// a piece of picket fence, 1.2 m long and a metre high: boards with pointed tops on two rails, and a post
function pickets() { const k = new Kit(), c = { c: '#ffffff', r: .7, paint: 1 }; k.box(1.2, .07, .03, c, 0, .28, .03).box(1.2, .07, .03, c, 0, .74, .03).box(.09, 1.02, .09, c, -.6, .51, .04); for (let i = 0; i < 8; i++) k.box(.075, .9 + (i % 2) * .04, .02, c, -.52 + i * .15, .5, 0); return k.build(); }
// a wooden pole of a lane, with a crossarm, insulators and sometimes a transformer
function pole(can) {
  const k = new Kit(), wood = { c: '#5d4c3c', r: .95 }, glass = { c: '#6d726e', r: .4 }, tin = { c: '#8b9296', r: .5, m: .3 }; k.cyl(.17, .12, POLE, 9, wood, 0, POLE / 2, 0).box(.1, .12, 2.3, wood, .14, POLE - .55, 0).box(.09, .1, 1.5, wood, .14, POLE - 2.1, 0);
  for (const z of [-1, -.38, .38, 1]) k.cyl(.035, .05, .16, 6, glass, .14, POLE - .41, z); for (const z of [-.6, .6]) k.cyl(.03, .04, .12, 6, glass, .14, POLE - 1.98, z); if (can) k.cyl(.27, .27, .8, 12, tin, .42, POLE - 3, 0).cyl(.05, .05, .2, 6, glass, .42, POLE - 2.5, .1); return k.build();
}

const LEAFY = /* glsl */`
  vec3 an_ = abs(N); vec2 q_ = (an_.y > .62 ? vW.xz : an_.x > an_.z ? vW.zy : vW.xy) * 15.; float px_ = max(fwidth(q_.x), fwidth(q_.y)), sharp_ = 1. - smoothstep(.35, 1.3, px_);
  vec2 c_ = floor(q_), f_ = fract(q_); float best_ = 9.; vec2 way_ = vec2(0.); float who_ = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o_ = vec2(i, j), h_ = h22(c_ + o_), d_ = o_ + h_ - f_; float a_ = h_.x * 6.28; d_ = vec2(d_.x * cos(a_) + d_.y * sin(a_), (d_.y * cos(a_) - d_.x * sin(a_)) * 1.9); float l_ = dot(d_, d_) + h_.y * .16; if (l_ < best_) { best_ = l_; way_ = h_ - .5; who_ = h_.y; } }
  float gap_ = smoothstep(.2, .75, best_), big_ = vnoise(vW.xz * 1.7 + vW.y * 1.3); diffuseColor.rgb = vT * mix(1., mix(1.45 - who_ * .7, .3, gap_), sharp_) * (.72 + .56 * big_); vLeaf_ = way_ * sharp_;
  if (vF.x + vF.y + vF.z > 0.) { float s_ = (vG > .5 ? smoothstep(.62, .7, vnoise(q_ * .62 + 9.)) : smoothstep(.45, .62, vnoise(q_ * .22 + 9.))) * smoothstep(.1, .5, N.y + .35); diffuseColor.rgb = mix(diffuseColor.rgb, vF * (.6 + .7 * who_) * mix(1., 1. - gap_ * .6, sharp_), s_); }
  if (vG > .5) diffuseColor.rgb *= mix(.45, 1.25, smoothstep(-1.4, 1.4, vD));      // darker in the hollows between its branches
  rough_ = mix(.78, .4, uWet); gloss = .4; occ = mix(.42, 1., smoothstep(0., .75, vH)) * ambient(skyOpen(vW)); occS = occ * .35;`;
// Where a point of a hedge or shrub really is. It bulges a little where its place says so, and a shrub that nobody clips (its fourth number ends in .75) bulges and hollows by the length of an arm,
// and its lowest branches lie on the ground instead of leaving it on a ball. The plant and the loose leaves on it both ask here. size_: metres, as long, high and wide as it is
const SWELL = /* glsl */`
  vec3 size_() { return vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); }
  vec3 swell_(vec3 p, float kind, out float by) {
    vec3 o_ = (instanceMatrix * vec4(p, 1.)).xyz, q_ = p; bool wild_ = fract(kind) > .7;
    by = wild_ ? (vnoise(o_.xz * .95 + o_.y * .8) + .55 * vnoise(o_.xz * 2.1 - o_.y * 1.7) - .85) * 4.6 : vnoise(o_.xz * 2.3 + o_.y * 1.9) + .5 * vnoise(o_.xz * 6.1 - o_.y * 4.) - .75;
    if (wild_) q_.xz *= mix(1., .9 / sqrt(max(.18, 1. - pow((.46 - p.y) / .52, 2.))), step(p.y, .3));
    return q_ + normalize(vec3(p.x * step(.25, fract(kind)), p.y - .45, p.z)) * by * .13 * smoothstep(0., .3, p.y) / size_();
  }`;
function leafy() {
  return patch(new THREE.MeshStandardMaterial({ roughness: .8 }), {
    key: 'gardenleaf', shadowAt: 'vW + vec3(0., 1.6, 0.)', vBegin: true, vPars: 'attribute vec4 tone; varying vec3 vT, vF; varying float vH, vG, vD;' + SWELL, fPars: 'varying vec3 vT, vF; varying float vH, vG, vD; vec2 vLeaf_ = vec2(0.);',
    // what blooms has its flower in the fourth number
    vMain: 'vH = position.y; vT = tone.rgb; float f_ = floor(tone.a); vF = f_ < 1. ? vec3(0.) : f_ < 2. ? vec3(.16, .2, .52) : f_ < 3. ? vec3(.45, .17, .36) : f_ < 4. ? vec3(.62, .6, .55) : f_ < 5. ? vec3(.5, .07, .13) : vec3(.7, .42, .03); vG = step(.7, fract(tone.a)); transformed = swell_(position, tone.a, vD);',
    fColor: LEAFY, fNormal: 'normal = normalize(normal + (viewMatrix * vec4(vLeaf_.x, abs(vLeaf_.y) * .6, vLeaf_.y, 0.)).xyz * .75);',
  });
}
// The loose leaves on them. The place and the fourth number are those of the plant. On a hedge its whole part says by how many of its steps the leaves move along, so that several lots of them share one piece
const loose = (far) => leafMaterial(far, {
  key: 'gardenloose', shadowAt: 'vW + vec3(0., 1.6, 0.)', vBegin: true, vPars: 'attribute vec4 ra, ha; attribute vec3 rb, hb;' + SWELL,
  place: /* glsl */`vec3 a_ = ra.xyz, b_ = rb, s_ = size_(); float e_ = ra.w, round_ = step(.25, fract(tone.a)), by_;
    if (round_ < .5) { float on_ = floor(tone.a) / ${STEPS}.; on_ -= step(.5, (ha.x + hb.x) * .5 + on_); a_ = ha.xyz + vec3(on_, 0., 0.); b_ = hb + vec3(on_, 0., 0.); e_ = ha.w; }
    vec3 foot_ = mix(b_, a_, e_), up_ = normalize(vec3(foot_.x * round_, foot_.y - .45, foot_.z) / s_), x_ = normalize(abs(up_.y) > .8 ? vec3(up_.y, -up_.x, 0.) : vec3(up_.z, 0., -up_.x)); mat3 lean_ = mat3(x_, up_, cross(x_, up_)); vH = foot_.y;
    vec3 leaf_ = lean_ * position * grow_; leaf_.x += sin(uTime * 1.6 + ip_.x + foot_.x * 9. + uv.x * 2.) * .012 * uv.x * (1. + uRain * 2.); objectNormal = lean_ * normal / s_;
    transformed = mix(swell_(b_, tone.a, by_), swell_(a_, tone.a, by_), e_) + leaf_ / s_;`,
  // the sun shines through a leaf: on the side of a plant that is turned away from it they are darker, never black
  fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN) * (vWN.y < 0. ? -1. : 1.) + vec3(0., 1.2, 0.), 0.)).xyz);',
});
// Boards, stone, concrete, sidewalk slabs and bins: one box with a drawn surface. The fourth number says which.
function solid() {
  return patch(new THREE.MeshStandardMaterial({ roughness: .9 }), {
    key: 'gardenbox', shadowAt: 'vW + vec3(0., 1.2, 0.)', vPars: 'attribute vec4 tone; varying vec4 vT; varying vec3 vB, vS, vU;', fPars: 'varying vec4 vT; varying vec3 vB, vS, vU;',
    vMain: 'vT = tone; vS = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vB = position * vS; vU = objectNormal; if (tone.a > 2.5 && tone.a < 3.5) transformed += (tone.a - 3.) * TWIST * position.x * position.z * vec3(instanceMatrix[0].y / dot(instanceMatrix[0], instanceMatrix[0]), instanceMatrix[1].y / dot(instanceMatrix[1], instanceMatrix[1]), 0.);'.replace('TWIST', TWIST.toFixed(1)),      // a slab's number also says how far it is twisted: how much more one end rises to the right than the other. It is twisted straight up, not along its own leaning axis, so its corners stay above the same spot
    fColor: `float k_ = floor(vT.a + .5), g_ = 1.; diffuseColor.rgb = vT.rgb; float px_ = fwidth(vB.x);
      if (k_ < 1.) { float b_ = vB.x / .145, i_ = floor(b_), e_ = abs(fract(b_) - .5) * 2.; float cap_ = step(vS.y - .07, vB.y); g_ = mix(1. - smoothstep(.86, .94, e_) * .72 * (1. - cap_), .9, smoothstep(.02, .09, px_)); diffuseColor.rgb *= (.8 + .4 * h11(i_ + floor(vW.x) * .0)) * (.82 + .36 * vnoise(vec2(vB.x * 34., vB.y * 2.2 + i_ * 9.))); diffuseColor.rgb *= mix(.62, 1., smoothstep(.0, .35, vB.y)); }
      else if (k_ < 2.) { vec2 q_ = vec2(vB.x + vB.z, vB.y) * vec2(2.6, 4.6); q_.x += h11(floor(q_.y)) * 7.; vec2 f_ = abs(fract(q_) - .5) * 2.; float w_ = max(f_.x, f_.y); g_ = 1. - smoothstep(.84, .97, w_) * .6 * (1. - smoothstep(.02, .08, px_)); diffuseColor.rgb *= .7 + .6 * h21(floor(q_)); diffuseColor.rgb *= .85 + .3 * vnoise(vW.xz * 23. + vW.y * 19.); }
      else if (k_ < 3.) { diffuseColor.rgb *= .84 + .3 * fbm(vW.xz * 2.1 + vW.y * 3.); diffuseColor.rgb *= mix(.78, 1., smoothstep(0., .25, vB.y)); }
      else if (k_ < 4.) { float j_ = abs(fract(vB.x / 1.35) - .5) * 2.; g_ = 1. - smoothstep(.965, .985, j_) * .45 * (1. - smoothstep(.02, .07, px_)); diffuseColor.rgb *= .86 + .28 * fbm(vW.xz * 1.9); }
      else { g_ = 1. - .5 * step(vS.y - .16, vB.y) * step(vB.y, vS.y - .13); rough_ = .45; }
      diffuseColor.rgb *= g_; if (k_ < 4.) rough_ = mix(.93, .42, uWet * step(.4, N.y)); diffuseColor.rgb *= mix(1., .68, uWet * (k_ < 4. ? 1. : 0.)); gloss = .5; occ = ambient(skyOpen(vW)); occS = occ * .5;`,
  });
}

export const surfaces = () => [leafy(), solid(), loose({ value: 1 })];

// how far a tile reaches: a long fence begins in it and ends up to 84 m outside
function reach({ lx, ly, lu, lv }, x, y, S, u, l, L) { let a = 0, b = 0, c = S / u, e = c; for (let i = l; i < L; i++) { const p = lx[i] + lu[i], q = ly[i] + lv[i]; if (p < a) a = p; else if (p > c) c = p; if (q < b) b = q; else if (q > e) e = q; } return [x + a * u, y + b * u, x + c * u, y + e * u]; }
// A bed and its plants can be in neighbouring tiles. Check what got a place in the pools this time,
// including on phones without individual blades of grass. A piece of soil is at most 1.35 m long.
const cell = (x, y) => Math.floor(x / 2) * 65536 + Math.floor(y / 2);
function planted(places, o) {
  const at = cell(o.x, o.y), c = Math.cos(o.a), s = Math.sin(o.a);
  // Count a plant whose crown overlaps the piece, allowing half a metre on either side.
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const list = places.get(at + i * 65536 + j); if (!list) continue;
    for (const p of list) {
      const x = p.x - o.x, y = p.y - o.y;
      if (Math.abs(c * x + s * y) <= o.l / 2 + .5 && Math.abs(c * y - s * x) <= o.h / 2 + .5 && Math.abs(p.z - o.z) < 1) return true;
    }
  }
  return false;
}
// The height of a slab at a part e of its length and r of its width, from both corners of each end: two triangles, as three.js cuts the top of a box
export const slab = (p, q, u, v, e, r) => e + r <= 1 ? p + (q - p) * r + (u - p) * e : v + (u - v) * (1 - r) + (q - v) * (1 - e);
// The slabs of a tile as they are drawn, for the feet. Only where somebody walks
function paving(lines) {
  const on = new Patches(); for (const o of lines) if (o.k === 6) {
    const c = Math.cos(o.a) * o.l / 2, s = Math.sin(o.a) * o.l / 2, C = Math.cos(o.a) * o.h / 2, S = Math.sin(o.a) * o.h / 2, t = Math.tan(o.tilt) * o.l / 2, at = (e, r) => [o.x + c * e + S * r, o.y + s * e - C * r, o.z + t * e + o.rise * r / 2 + o.twist * e * r / 4], B = at(-1, 1), D = at(1, -1); on.add(at(-1, -1), B, D, true); on.add(at(1, 1), D, B, true);
  } return on;
}
const tileDistance = ({ box: [a, b, c, e] }, x, y) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - e));

export class Gardens {
  constructor(scene, { city, terrain, man, low = false }) {
    this.city = city; this.terrain = terrain; this.man = man; this.at = [1e9, 1e9]; this.up = 0; this.reach = 1; this.rush = false; this.tiles = []; this.laid = new Set(); this.last = {}; terrain.paving = (x, y, z) => this.top(x, y, z); this.day = 196; const cast = !low, much = low ? .5 : 1, far = this.leafFar = { value: LEAVES };
    const leaf = leafMaterial(far), wood = kitMaterial({ key: 'prop', slim: true }), n = (k) => Math.round(k * much);
    this.pools = { hedge: new Pool(scene, hedge(), leafy(), n(2600), { cast }), shrub: new Pool(scene, shrub(), null, n(2600), { cast: false }), box: new Pool(scene, box(), solid(), n(7000), { cast }), pickets: new Pool(scene, slim(pickets()), wood, n(700), { cast: false }), tuft: new Pool(scene, tuft(), loose(far), n(900), { cast: false }), grasses: new Pool(scene, grasses(), leaf, 200, { cast: false }), pole: new Pool(scene, slim(pole(false)), wood, 220, { cast }), can: new Pool(scene, slim(pole(true)), wood, 80, { cast }) };
    if (low) for (const k of ['tuft', 'grasses', 'can']) { scene.remove(this.pools[k].m); delete this.pools[k]; }      // every kind is an order to the graphics chip
    this.pools.shrub.m.material = this.pools.hedge.m.material;
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNight: U.uNight }, vertexShader: 'varying float vD; void main(){ vec4 p = viewMatrix * vec4(position, 1.); vD = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: `uniform float uNight; varying float vD; void main(){ gl_FragColor = vec4(vec3(.03), clamp(12. / vD, .12, .8) * (1. - smoothstep(${WIRES * .6}., ${WIRES}., vD)));\n#include <colorspace_fragment>\n }` })); this.wire.frustumCulled = false; this.wire.renderOrder = 3; scene.add(this.wire);
  }
  // round the houses, and round blocks of flats (pipeline/22_yards.py), where a city has that file
  async load(url) { const [a, b] = await Promise.all([load(url), load(url.replace('gardens.', 'yards.')).catch(() => null)]); this.take(a); if (b) this.take(b, 'y'); await green(this); return this; }
  // the lists of the file, tile by tile
  take(d, name = 'g') {
    const [x0, y0] = this.man.grid || this.man.extent, S = this.man.tile, u = d.meta.unit; let l = 0, t = 0, p = 0; this.d = d;
    for (let i = 0; i < d.tiles.length; i += 5) { const [a, b, L, T, P] = d.tiles.subarray(i, i + 5), x = x0 + a * S, y = y0 + b * S; this.tiles.push({ d, id: `${name}${a}_${b}`, x, y, S, u, l: [l, L], t: [t, T], p: [p, P], made: null, box: reach(d, x, y, S, u, l, L) }); l = L; t = T; p = P; }
  }
  // what a city lists by hand (greenery.js), as one more tile: its plants have a width of their own
  own(list) { if (!list.length) return; const xs = list.map((o) => o.x), ys = list.map((o) => o.y), x = Math.min(...xs), y = Math.min(...ys); const S = Math.max(Math.max(...xs) - x, Math.max(...ys) - y); this.tiles.push({ list, id: `o${this.tiles.length}`, x, y, S, made: null, box: [x, y, x + S, y + S] }); this.at = [1e9, 1e9]; }
  height(x, y) { return this.terrain.ground(x, y) + .15; }
  // Where a plant stands. On a slope it must not hang in the air on the downhill side, so like a tree (`root` in src/city/tile.worker.js) it stands on the lowest ground below it,
  // but no more than seven tenths of it go into the hill. null: a shrub in a park that would grow out of bare rock
  stand(x, y, k, s) {
    const T = this.terrain, r = HALF[k] * s, z = T.ground(x, y); if (!r || !T.falls(x, y, r, SINK)) return z + .15; const a = T.level(x + r, y), b = T.level(x - r, y), c = T.level(x, y + r), d = T.level(x, y - r), low = Math.min(a, b, c, d);
    if (k >= THICKET && Math.hypot(a - b, c - d) > ROCK * 2 * r) return null; return (z - low > SINK ? Math.max(low, z - .7 * s) : z) + .15;
  }
  // how far the lawn is drawn above that at most in the square metres around, where the exact ground is there
  grown(x, y) {
    const { city: { tiles }, man, last } = this, S = man.tile, [x0, y0] = man.grid || man.extent, u = Math.floor(x - .5 - x0), v = Math.floor(y - .5 - y0); let most = 0; if (!tiles?.size) return 0;
    for (let k = 0; k < 4; k++) { const i = u + (k & 1), j = v + (k >> 1), a = Math.floor(i / S), b = Math.floor(j / S); if (last.a !== a || last.b !== b) { last.a = a; last.b = b; last.rise = tiles.get(`${a}_${b}`)?.rise; } if (last.rise) most = Math.max(most, last.rise[(j - b * S) * S + i - a * S]); } return most / 500;      // in steps of 2 mm, see underfoot() in city/seams.js
  }
  // The slabs of a walk, each as wide as the walk. Where two meet they share both corners, so a slab is twisted where the land is. It lies no lower than the lawn
  // at its corners, its sides and its middle: a yard 3 m wide that followed only its middle line had grass standing through it
  slabs(lines, ax, ay, a, L, n, w, tone) {
    const c = Math.cos(a), s = Math.sin(a), l = L / n, m = Math.max(2, Math.ceil(w / .7)), M = m + 1, H = new Float64Array((n * 2 + 1) * M), left = new Float64Array(n + 1), right = new Float64Array(n + 1), lift = new Float64Array(n + 2); let ends = 0; for (let k = 0; k < M; k++) ends += (k / m - .5) ** 2;
    // the height that is needed across the walk at every half slab, from left to right. The lawn is drawn a little above the land where its triangles cut a corner: there the slab needs more room
    for (let i = 0, q = 0; i <= n * 2; i++) for (let k = 0; k < M; k++) { const e = i * l / 2, r = (k / m - .5) * w, x = ax + c * e + s * r, y = ay + s * e - c * r; H[q++] = this.height(x, y) + Math.max(0, this.grown(x, y) + .01 - SLAB); }
    for (let j = 0; j <= n; j++) { let z = 0, lean = 0; for (let k = 0; k < M; k++) { const h = H[j * 2 * M + k]; z += h; lean += h * (k / m - .5); } z /= M; lean /= ends * 2; left[j] = z - lean; right[j] = z + lean; }
    for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < M; k++) lift[j + 1] = Math.max(lift[j + 1], H[(j * 2 + i) * M + k] - slab(left[j], right[j], left[j + 1], right[j + 1], i / 2, k / m));
    for (let j = 0; j < n; j++) {
      const up = Math.max(lift[j], lift[j + 1]), on = Math.max(lift[j + 1], lift[j + 2]), p = left[j] + up, q = right[j] + up, u = left[j + 1] + on, v = right[j + 1] + on, e = (j + .5) * l;
      lines.push({ x: ax + c * e, y: ay + s * e, z: (p + q + u + v) / 4 + SLAB, a, k: 6, h: w, l, tilt: Math.atan2((u + v - p - q) / 2, l), rise: (q - p + v - u) / 2, twist: v - u - q + p, deep: UNDER + Math.max(up, on), tone });
    }
  }
  // the top of a slab where somebody with their feet at height z would stand on it, or null
  top(x, y, z) { let best = null; for (const t of this.laid) { const [a, b, c, d] = t.box; if (!t.made || x < a - 3 || x > c + 3 || y < b - 3 || y > d + 3) continue; const h = (t.made.paving ||= paving(t.made.lines)).at(x, y, z); if (h !== null && (best === null || h > best)) best = h; } return best; }
  // What is known of the ground under a tile's things and right beside it: which tiles there have brought their rock, and which their exact ground. A yard can lie across a border
  known(t) {
    const [x0, y0] = this.man.grid || this.man.extent, S = this.man.tile, [a, b, c, d] = t.box.map((v, k) => Math.floor((v + (k > 1 ? 2 : -2) - (k & 1 ? y0 : x0)) / S)), { crags } = this.terrain, out = [];
    for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { if (crags?.tiles.size && crags.tiles.has(crags.key(x0 + (i + .5) * S, y0 + (j + .5) * S))) out.push(`${i}_${j}`); if (this.city.tiles?.get(`${i}_${j}`)?.rise) out.push(`${i}_${j}.`); } return out;
  }
  // Both come after the gardens now and then, and what stands there is placed again, so it never matters which came first. Until its turn it stays as it was, so nothing blinks:
  // at most one tile in each picture, and one that waits isn't made twice when more ground comes
  settle() { const n = (this.city.floors || 0) + (this.terrain.crags?.tiles.size || 0); if (n === this.seen) return; this.seen = n; for (const t of this.laid) if (!t.stale && this.known(t).some((k) => !t.made.known.includes(k))) t.stale = this.pending = true; }
  // the pieces of a tile, each at its height, and the walls to run into
  drop(t) { if (t.made) this.city.dropWalls(t.made.keys, t.id); t.made = null; t.stale = false; this.laid.delete(t); }
  make(t) {
    this.drop(t); this.laid.add(t); this.last = {};      // which exact ground was asked last
    if (t.list) { t.made = { lines: [], things: t.list.map((o) => ({ ...o, z: this.height(o.x, o.y), s: o.h, a: chance(o.x, o.y, 2) * 6.283, c: chance(o.x, o.y) })), poles: [], keys: [], known: this.known(t) }; return; }
    const d = t.d, u = t.u, lines = [], things = [], walls = [];
    for (let i = t.l[0]; i < t.l[1]; i++) {
      const ax = t.x + d.lx[i] * u, ay = t.y + d.ly[i] * u, bx = ax + d.lu[i] * u, by = ay + d.lv[i] * u, k = d.lk[i], h = d.lh[i] / 50, L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / (k > 5 ? 1.35 : PIECE))), a = Math.atan2(by - ay, bx - ax), c = chance(ax, ay), tone = TONES[k][Math.floor(c * TONES[k].length)]; if (L < .3) continue;
      if (k === 6) { this.slabs(lines, ax, ay, a, L, n, h, tone); continue; }
      const bed = k === 7 ? {} : null;
      let z = this.height(ax, ay); for (let j = 0; j < n; j++) { const e = (j + 1) / n, z1 = this.height(ax + (bx - ax) * e, ay + (by - ay) * e), m = (j + .5) / n, x = ax + (bx - ax) * m, y = ay + (by - ay) * m; lines.push({ x, y, z: (z + z1) / 2, a, k, h, l: L / n, tilt: Math.atan2(z1 - z, L / n), tone }); if (bed) lines.at(-1).bed = bed; if (k < 6) walls.push(ax + (bx - ax) * j / n, ay + (by - ay) * j / n, ax + (bx - ax) * e, ay + (by - ay) * e, Math.max(z, z1) + h); z = z1; }
    }
    for (let i = t.t[0]; i < t.t[1]; i++) { const x = t.x + d.tx[i] * u, y = t.y + d.ty[i] * u, k = d.tk[i], s = d.ts[i] / 100, z = this.stand(x, y, k, s); if (z !== null) things.push({ x, y, z, k, s, a: d.ta[i] / 255 * Math.PI * 2, c: chance(x, y) }); }
    const poles = []; for (let i = t.p[0]; i < t.p[1]; i++) { const x = t.x + d.px[i] * u, y = t.y + d.py[i] * u; poles.push({ x, y, z: this.height(x, y), a: d.pa[i] / 255 * Math.PI * 2, n: d.pn[i], can: chance(x, y, 4) < .3 }); }
    t.made = { lines, things, poles, known: this.known(t), keys: this.city.addWalls(Float32Array.from(walls), t.id, 0) };
  }
  update(x, y, up = 0, day = 196, reach = 1) {
    if (day !== this.day || reach !== this.reach) { this.day = day; this.reach = reach; this.at = [1e9, 1e9]; }
    if (this.d) this.settle(); const moved = Math.hypot(x - this.at[0], y - this.at[1], up - this.up);
    if (!this.d || moved < 5 && !this.pending && waiting(this, moved)) return;
    this.at = [x, y]; this.up = up; this.nextRange = 0; this.pending = false;
    const P = this.pools, q = Math.min(1.2, this.reach), R = FAR * q, over = height(this.terrain, x, y, up);
    const D = this.plantRange = steady(this, this.plantRange, range(this.city, PLANTS * q, over), moved);
    for (const k in P) P[k].begin(); const poles = [], beds = [], plants = [], near = [];
    if (over < R) {
      const [px, py] = ahead(this.city, x, y); let next, best = Infinity;
      for (const t of this.tiles) {
        const d = tileDistance(t, x, y);
        if (d > R + 60) { if (t.made && d > R + 300) this.drop(t); continue; }
        near.push(t);
        if (t.made && !t.stale) continue;
        if (this.rush || !t.made && d < soon.m) this.make(t);      // nobody rides through a fence, so where somebody is right now can't wait. One that only has to be placed again can
        else {
          const dz = up - this.height(Math.max(t.x, Math.min(x, t.x + t.S)), Math.max(t.y, Math.min(y, t.y + t.S)));
          const rank = priority(Math.hypot(d, dz), Math.hypot(tileDistance(t, px, py), dz));
          if (rank < best) { next = t; best = rank; }
        }
      }
      if (next) this.make(next);      // of those further off at most one in each picture
    }
    for (const t of near) {
      if (!t.made || t.stale) this.pending = true; if (!t.made) continue;
      for (const o of t.made.lines) {
        const d = Math.hypot(o.x - x, o.y - y, up - o.z);
        if (o.k === 7) { if (d < D) beds.push(o); continue; }
        if (d > (o.k === 6 ? R * .5 : R)) continue; const c = o.tone, s = Math.min(1, (R - d) / (R * .15)), close = d < 60;
        if (o.k < 2) { const at = [o.x, o.y, o.z - .06, o.a, o.l + .06, (o.h + .06) * s, WIDE[o.k]]; P.hedge.put(...at, [...c, 0], o.tilt, close); if (d < LEAVES * q + 4) for (let i = 0, n = Math.max(1, Math.round(o.l / .8)); i < n; i++) P.tuft?.put(...at, [c[0] * 1.3, c[1] * 1.3, c[2] * 1.3, i], o.tilt, false); }
        else if (o.k === 3 && d < 75 * q) for (let i = 0, n = Math.max(1, Math.round(o.l / 1.2)); i < n; i++) { const e = ((i + .5) / n - .5) * o.l; P.pickets.put(o.x + Math.cos(o.a) * e, o.y + Math.sin(o.a) * e, o.z + Math.tan(o.tilt) * e - .03, o.a, o.l / n / 1.2, o.h, 1, [...c, 1], 0, false); }
        else if (o.k === 6) { const h = o.deep + SLAB, e = Math.sin(o.tilt) * h; P.box.put(o.x + Math.cos(o.a) * e, o.y + Math.sin(o.a) * e, o.z - Math.cos(o.tilt) * h, o.a, o.l / Math.cos(o.tilt), h, o.h, [...c, 3 + o.twist / TWIST], o.tilt, false, o.rise); }      // it leans about the middle of its top, so that the corners there meet the next slab's
        else P.box.put(o.x, o.y, o.z - .08, o.a, o.l + .03, (o.h + .08) * s, WIDE[o.k], [...c, o.k === 4 ? 1 : o.k === 5 ? 2 : 0], o.tilt, close);
      }
      for (const o of t.made.things) {
        const d = Math.hypot(o.x - x, o.y - y, up - o.z); if (d > D) continue; const s = o.s * Math.min(1, (D - d) / (D * .2)), g = o.c;
        if (o.k === 4) { P.box.put(o.x, o.y, o.z, o.a, .7, 1.05, .58, [...(o.s < .005 ? [.03, .12, .05] : [.03, .032, .035]), 4], 0, d < 40); continue; }
        if (o.k === 3) { if (d < 50 * q && P.grasses?.put(o.x, o.y, o.z - .03, o.a, s * 1.1, s * 1.1, s * 1.1, [.2 + g * .1, .19 + g * .05, .08, 1], 0, false) && d < LEAVES * q) plants.push(o); continue; }
        if (o.k === 5) { const m = Math.floor(g * 6), warm = this.day > 75 && this.day < 300; if (P.shrub.put(o.x, o.y, o.z - .04, o.a, s * 1.5, s, s * 1.4, [.05 + g * .03, .1, .03, (warm && m < 5 ? 1 + m : 0) + .5], 0, false) && s > .1) plants.push(o); continue; }
        if (o.k > 5) {      // a shrub in a park that grows as it likes: broader than high, lumpy, in the green of its own kind
          const w = s * (1.2 + g * .35), c = GROWN[Math.floor(chance(o.x, o.y, 6) * GROWN.length)], f = o.k === 7 && this.day > 120 && this.day < 285 ? 1 + Math.floor(g * 3.99) : 0, size = [w, s, w * (.8 + chance(o.x, o.y, 7) * .25)]; if (P.shrub.put(o.x, o.y, o.z - .08, o.a, ...size, [...c, f + .75], 0, false) && s > .1) plants.push(o);
          if (d < LEAVES * q + 4) for (let i = 0, n = Math.min(2, Math.ceil(w * w * .9)); i < n; i++) P.tuft?.put(o.x, o.y, o.z - .08, o.a + i * Math.PI, ...size, [c[0] * 1.4, c[1] * 1.4, c[2] * 1.4, .75], 0, false);      // turned by half it is the same shape
          continue;
        }
        const tall = o.k === 2 && !o.w ? .85 : 1, wide = o.w ? o.w / o.h : 1.25, c = o.k === 2 ? [.045, .09, .02] : [.04 + g * .025, .078 + g * .035, .022 + g * .01], f = o.k === 1 && this.day > 120 && this.day < 285 ? 1 + Math.floor(g * 3.99) : 0;
        const at = [o.x, o.y, o.z - .05, o.a, s * wide, s * tall, s * wide * .96]; if (P.shrub.put(...at, [...c, f + .5], 0, false) && s > .1) plants.push(o); if (d < LEAVES * q + 4 && o.k < 2 && (!o.w || U.uLevel.value)) P.tuft?.put(...at, [c[0] * 1.4, c[1] * 1.4, c[2] * 1.4, .5], 0, false);
      }
      for (const o of t.made.poles) { const d = Math.hypot(o.x - x, o.y - y, up - o.z); if (d < R + 60) { poles.push(o); if (!(o.n & 1)) (o.can && P.can || P.pole).put(o.x, o.y, o.z - .2, o.a, 1, 1, 1, [1, 1, 1, 1], 0, d < 70); } }
    }
    if (beds.length) {
      const places = new Map();
      for (const p of plants) { const k = cell(p.x, p.y); if (!places.has(k)) places.set(k, []); places.get(k).push(p); }
      // The generator splits a bed to follow the slope. A gap between two bushes is still part of that bed.
      const growing = new Set();
      for (const o of beds) if (!growing.has(o.bed || o) && planted(places, o)) growing.add(o.bed || o);
      for (const o of beds) if (growing.has(o.bed || o)) P.box.put(o.x, o.y, o.z - .15, o.a, o.l + .02, .17, o.h, [...o.tone, 2], o.tilt, false);
    }
    for (const k in P) P[k].end(); this.leafFar.value = LEAVES * q; this.strings(poles, x, y);
  }
  // Wires from pole to pole of the same lane, sagging a little. A lane with an odd number at a pole: the pole itself was mapped, and
  // stands among the street furniture already.
  strings(poles, x, y) {
    const rows = new Map(), out = []; for (const p of poles) if (Math.hypot(p.x - x, p.y - y) < WIRES + 40) { const n = p.n >> 1; (rows.get(n) || rows.set(n, []).get(n)).push(p); }
    for (const row of rows.values()) { const c = Math.cos(row[0].a), s = Math.sin(row[0].a); row.sort((a, b) => a.x * c + a.y * s - b.x * c - b.y * s); for (let i = 1; i < row.length; i++) { const a = row[i - 1], b = row[i]; if (Math.hypot(a.x - b.x, a.y - b.y) > 60) continue;
      for (const [o, h] of [[-1, POLE - .5], [-.38, POLE - .5], [.38, POLE - .5], [1, POLE - .5], [-.6, POLE - 2.1], [.6, POLE - 2.1], [0, POLE - 3.4]]) { let last = null; const pa = [a.x + Math.sin(a.a) * o, a.y - Math.cos(a.a) * o, a.z + h], pb = [b.x + Math.sin(b.a) * o, b.y - Math.cos(b.a) * o, b.z + h]; for (let k = 0; k <= 5; k++) { const e = k / 5, now = [pa[0] + (pb[0] - pa[0]) * e, pa[2] + (pb[2] - pa[2]) * e - 4 * .5 * e * (1 - e), -(pa[1] + (pb[1] - pa[1]) * e)]; if (last) out.push(...last, ...now); last = now; } } } }
    this.wire.visible = out.length > 0; if (out.length) { const g = this.wire.geometry; if (!this.room || this.room < out.length) { this.room = Math.ceil(out.length * 1.4 / 3) * 3; g.dispose(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.room), 3)); } g.attributes.position.array.set(out); g.attributes.position.needsUpdate = true; g.setDrawRange(0, out.length / 3); }
  }
}
