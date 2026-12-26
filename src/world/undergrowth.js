// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What grows under the trees: sword ferns, low evergreen bushes, tall thickets of salmonberry, grass and small herbs, and old mossy logs. They
// stand only on forest floor and only near the eye, thickest in the light along a trail; where each one stands follows from its place alone, so it is there again when you come back.
// Source: own design, after the plants of a coastal rain forest. How many there are is a guess.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';
import { Kit } from './kit.js';
import { Pool } from './scatter.js';

const SIDES = [[.6, 0], [-.6, 0], [0, .6], [0, -.6]];      // room for the leaves, so that none lies on a path
const CELL = 1.7, REACH = 46, rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

// Blades: strips that arch outward from the middle. uv.x runs along a blade, uv.y across it from -1 to 1; kind 0 is a fern's frond, cut into leaflets by the shader, 1 an oval leaf.
export function blades(list) {
  const pos = [], nor = [], uv = [], idx = [], kind = [];
  for (const { a, len, wide, rise, sag, segs, k, from = [0, 0, 0] } of list) {
    const c = Math.cos(a), s = Math.sin(a), b = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, out = len * (t - .18 * t * t), up = from[1] + rise * t - sag * t * t, slope = (rise - 2 * sag * t) / len;
      for (const e of [-1, 1]) { pos.push(from[0] + c * out - s * e * wide, up - (k ? 0 : .12 * wide), from[2] + s * out + c * e * wide); const n = new THREE.Vector3(-c * slope - s * e * .35, 1, -s * slope + c * e * .35).normalize(); nor.push(n.x, n.y, n.z); uv.push(t, e); kind.push(k); }
      if (i) idx.push(b + i * 2 - 2, b + i * 2 - 1, b + i * 2, b + i * 2, b + i * 2 - 1, b + i * 2 + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('leaf', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx); return g;
}
// a sword fern, a metre high when its size is 1
function fern() { const r = rnd(11), l = []; for (let i = 0; i < 13; i++) { const high = i % 3 === 0; l.push({ a: i * 2.39996 + r() * .4, len: (high ? .62 : .98) * (.8 + r() * .35), wide: .085 + r() * .03, rise: (high ? 1.5 : 1.05) * (.85 + r() * .3), sag: (high ? .72 : .86) * (.85 + r() * .3), segs: 4, k: 0 }); } return blades(l); }
// a bush of leathery oval leaves, set left and right along stems that lean out from one root
function bush() {
  const r = rnd(23), l = [];
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996 + r() * .3, d = .12 + .5 * Math.sqrt((i + .5) / 17) * (.85 + r() * .3), h = (.92 - d * d * 1.35) * (.8 + r() * .35), n = 8; l.push({ a, len: d / .82, wide: .007, rise: h * 1.25, sag: h * .25, segs: 3, k: 1 });
    for (let j = 0; j < n; j++) { const t = .3 + .7 * j / (n - 1), out = d / .82 * (t - .18 * t * t); l.push({ a: a + (j === n - 1 ? 0 : (j % 2 ? 1 : -1) * (.75 + r() * .5)), len: .15 + r() * .07, wide: .044 + r() * .014, rise: .05 + r() * .08, sag: .05 + r() * .08, segs: 2, k: 1, from: [Math.cos(a) * out, h * 1.25 * t - h * .25 * t * t, Math.sin(a) * out] }); }
  }
  return blades(l);
}
// salmonberry and huckleberry: thin canes that arch out of one root, with small leaves in loose layers, two metres high when its size is 1
export function thicket() {
  const r = rnd(41), l = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996 + r() * .5, out = .35 + r() * .75, high = 1.05 + r() * 1.05, sag = .35 + r() * .75, n = 13; l.push({ a, len: out / .82, wide: .007, rise: high + sag, sag, segs: 4, k: 1 });
    for (let j = 0; j < n; j++) {      // two small leaves and a larger one at every joint, each hanging its own way
      const t = .20 + .80 * j / (n - 1), d = out / .82 * (t - .18 * t * t), from = [Math.cos(a) * d, (high + sag) * t - sag * t * t, Math.sin(a) * d], side = a + (j % 2 ? 1 : -1) * (.5 + r() * 1.3), size = (1.15 - .55 * t) * (.8 + r() * .5), up = r() * .16 - .05;
      l.push({ a: side, len: .19 * size, wide: .058 * size, rise: up, sag: .06 + r() * .12, segs: 2, k: 1.02, from }); for (const e of [-1, 1]) l.push({ a: side + e * (1 + r() * .4), len: .11 * size, wide: .038 * size, rise: up * .6, sag: .03 + r() * .08, segs: 1, k: 1.02, from });
    }
  }
  return blades(l);
}
// a tuft of grass with a few broad leaves near the ground, a third of a metre high when its size is 1
export function tuft() { const r = rnd(57), l = []; for (let i = 0; i < 15; i++) l.push({ a: i * 2.39996 + r() * .6, len: .12 + r() * .26, wide: .011 + r() * .006, rise: .30 + r() * .30, sag: .10 + r() * .25, segs: 2, k: 1, from: [(r() - .5) * .3, 0, (r() - .5) * .3] }); for (let i = 0; i < 7; i++) l.push({ a: i * 2.39996 + r(), len: .12 + r() * .07, wide: .045 + r() * .02, rise: .09 + r() * .09, sag: .07, segs: 1, k: 1.02, from: [(r() - .5) * .42, .03 + r() * .06, (r() - .5) * .42] }); return blades(l); }
// a fallen trunk, a metre thick and one metre long when its size is 1
function log() { const k = new Kit(), bark = { c: '#4b3c2d', r: .97 }; k.cyl(.5, .44, 1, 10, bark, 0, 0, 0, 0, 0, Math.PI / 2); return k.build(); }

// Leaves near the eye, which move in the wind. far: { value: metres } from where on there are none. place: where a corner of a leaf goes, grow_ says how much of it is there.
// Towards the end of their range they sink into the ground instead of popping up
const SINK = 'vH = position.y; transformed *= grow_; transformed.x += sin(uTime * 1.6 + ip_.x + uv.x * 2.) * .012 * uv.x * (1. + uRain * 2.);';
export function leafMaterial(far, { place = SINK, vPars = '', ...more } = {}) {
  return patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7, alphaToCoverage: true }), {
    key: 'undergrowth', uniforms: { uFar: far }, shadowAt: 'vW + vec3(0., 7., 0.)', vPars: `attribute vec4 tone; attribute float leaf; uniform float ${more.vBegin ? '' : 'uTime, uRain, '}uFar; varying vec2 vB; varying vec3 vT; varying float vK, vH;${vPars}`,
    vMain: 'vB = uv; vK = leaf; vT = tone.rgb; vec3 ip_ = instanceMatrix[3].xyz; float grow_ = 1. - smoothstep(uFar * .72, uFar, distance(ip_, cameraPosition)); ' + place,
    fPars: 'varying vec2 vB; varying vec3 vT; varying float vK, vH;',
    fColor: `float t_ = vB.x, e_ = abs(vB.y), px_ = fwidth(t_ * 21.), rib_ = smoothstep(.12, .03, e_), shade_ = 1.;
      // a frond: some thirty pairs of narrow leaflets that lean forward, taper to a point and almost touch, and further off the plain outline
      if (vK < .5) { float w_ = (1. - smoothstep(.45, 1., t_) * .94) * smoothstep(0., .14, t_), q_ = e_ / max(w_, .01), f_ = t_ * 30. - q_ * .9, lobe_ = abs(fract(f_) - .5) * 2., half_ = .97 * sqrt(max(0., 1. - q_ * q_ * q_)), far_ = smoothstep(.35, .8, px_ * 1.43); float in_ = e_ < .07 ? 1. : clamp((mix(half_, 1.1, far_) - lobe_) / max(px_ * 2.9, .001) + .5, 0., 1.) * clamp((1. - q_) / max(fwidth(q_), .001) + .5, 0., 1.); if (in_ < .1) discard; diffuseColor.a = in_; shade_ = mix(mix(.55, 1.12, smoothstep(1., .2, lobe_ / max(half_, .05))) * mix(.82, 1.12, fract(floor(f_) * .618)), .85, far_); }
      else if (e_ > sqrt(max(0., 1. - (2. * t_ - 1.) * (2. * t_ - 1.)))) discard;
      diffuseColor.rgb = vT * mix(.62, 1.12, smoothstep(.0, .8, t_)) * mix(1., 1.3, rib_) * shade_; rough_ = mix(.72, .4, uWet); gloss = .35; occ = mix(.35, 1., smoothstep(.0, .7, vH)) * ambient(skyOpen(vW)); occS = occ * .4;`,
    fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN * (vWN.y < 0. ? -1. : 1.)), 0.)).xyz);', ...more,
  });
}

// bark with moss on its upper side
export const mossy = () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { key: 'mossylog', shadowAt: 'vW + vec3(0., 7., 0.)', vPars: 'attribute vec4 kit;', fColor: 'float moss_ = smoothstep(.1, .75, N.y + fbm(vW.xz * 2.7 + vW.y) - .35); vec3 bk_ = texture(uSurf, vec3(vW.x * .9 + vW.z * .9, vW.y * .5, 14.)).rgb; diffuseColor.rgb *= mix(vec3(dot(bk_, vec3(.4))), bk_, .35) * 4.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .085, .018) * (.7 + .8 * vnoise(vW.xz * 23.)), moss_ * .9); occ = ambient(skyOpen(vW)) * .8; occS = .2;' });

// whether a fallen trunk lies on forest floor along its whole length, and does not reach out over a path
export function clear(city, x, y, a, l) { const c = Math.cos(a), s = Math.sin(a); for (let t = -l / 2 - .5; t < l / 2 + 1; t += .7) for (const o of [-.7, .7]) if (!city.wood(x + c * t - s * o, y + s * t + c * o)) return false; return true; }

export class Undergrowth {
  constructor(scene, city, terrain) {
    this.city = city; this.terrain = terrain; this.at = [1e9, 1e9]; this.floors = -1; this.beds = []; this.reach = this.more = 1; this.far = { value: REACH }; this.beside = null;      // beside(x, y): metres inside a trail, see trails.js
    const leaf = leafMaterial(this.far);
    const wood = this.wood = mossy();
    this.leaf = leaf; this.pools = [new Pool(scene, fern(), leaf, 2400, { cast: false }), new Pool(scene, bush(), leaf, 900, { cast: false }), new Pool(scene, log(), wood, 60, { cast: false }), new Pool(scene, thicket(), leaf, 620, { cast: false }), new Pool(scene, tuft(), leaf, 1500, { cast: false })];
  }
  // shrubs that a model planted in its beds, see shrub() in site.js
  // the light along a trail lets more grow there: herbs and grass at its very edge, ferns behind them, then thickets as high as your head
  verge(i, j, x, y, R, patch_) {
    const { city, terrain: T, beside, pools: [ferns, , , thickets, tufts] } = this;
    for (let k = 0; k < 5; k++) {
      const px = (i + chance(i, j, 20 + k)) * CELL, py = (j + chance(i, j, 30 + k)) * CELL, off = -beside(px, py), c = chance(i, j, 40 + k), hue = chance(i, j, 50 + k); if (off < .05 || off > 3.9 || Math.hypot(px - x, py - y) > R || T.land?.at(px, py) != null || !city.wood(px, py)) continue;
      const z = T.ground(px, py) + city.step(px, py) - .03, turn = hue * 97;
      if (off < 1.1) { if (c < .8) { const big = .55 + hue * .75; tufts.put(px, py, z, turn, big, big * (.6 + off * .5), big, hue > .5 ? [.060, .100, .022, 1] : [.040, .078, .020, 1], 0, false); } }
      else if (off > 1.5 && c < .12 + .34 * patch_ && beside(px, py) < -1.5) { const big = .62 + hue * .5; thickets.put(px, py, z, turn, big * 1.1, big, big * 1.1, [.034 + hue * .026, .074 + hue * .034, .014 + hue * .008, 1], 0, false); }
      else if (c > .52) { const big = .5 + hue * .55; ferns.put(px, py, z, turn, big * 1.15, big, big * 1.15, [.036 + hue * .03, .088 + hue * .035, .018 + hue * .008, 1], 0, false); }
    }
  }
  add(list) { this.beds.push(...list); if (list.length) this.floors = -1; }
  update(x, y, up = 0) {
    if (Math.hypot(x - this.at[0], y - this.at[1], up - this.up) < 4 && this.floors === this.city.floors) return; this.at = [x, y]; this.up = up; this.floors = this.city.floors;
    const R = REACH * Math.min(1, this.reach) * this.more, { city, terrain: T, pools: [ferns, bushes, logs, thickets, tufts], beside } = this; this.far.value = R; for (const p of this.pools) p.begin();
    if (up - T.ground(x, y) < R) for (let j = Math.floor((y - R) / CELL), j1 = (y + R) / CELL; j < j1; j++) for (let i = Math.floor((x - R) / CELL), i1 = (x + R) / CELL; i < i1; i++) {
      const a = chance(i, j, 0), patch_ = .5 + .5 * Math.sin(i * .19 + Math.sin(j * .13) * 2) * Math.cos(j * .17 + i * .05), off = beside ? -beside((i + .5) * CELL, (j + .5) * CELL) : 4; if (off < 3.9) this.verge(i, j, x, y, R, patch_); if (a > .6 + .35 * patch_) continue;      // in drifts, with open places between them
      const px = (i + .15 + chance(i, j, 1) * .7) * CELL, py = (j + .15 + chance(i, j, 2) * .7) * CELL, d = Math.hypot(px - x, py - y); if (d > R + 3 || !SIDES.every(([a, b]) => city.wood(px + a, py + b)) || T.land?.at(px, py) != null || off < 3.9 && beside(px, py) > -.45) continue;      // nothing grows on the paving that a model lays
      // nothing grows out of bare rock: on a bank steeper than 1 in 1 only a few hold on, low and close to it, and none on a cliff
      const at = T.ground(px, py), fall = Math.max(Math.abs(T.ground(px + .7, py) - T.ground(px - .7, py)), Math.abs(T.ground(px, py + .7) - T.ground(px, py - .7))) / 1.4; if (fall > 1.5 || fall > .8 && chance(i, j, 6) > .35) continue;
      const z = at + city.step(px, py) - Math.min(.3, fall * .22), turn = a * 97, big = (.55 + chance(i, j, 3) * .75) * (fall > .8 ? .7 : 1), hue = chance(i, j, 4);
      if (a < .004 && fall < .5 && clear(city, px, py, turn, 3 + big * 3)) { const c = Math.cos(turn), s = Math.sin(turn), l = 3 + big * 3, w = .35 + big * .45, tilt = Math.atan2(T.ground(px + c * l / 2, py + s * l / 2) - T.ground(px - c * l / 2, py - s * l / 2), l); logs.put(px, py, z + w * .3, turn, l, w, w, [1, 1, 1, 1], tilt, false); continue; }
      const low = hue > .72 && patch_ < .6; (low ? bushes : ferns).put(px, py, z - .04, turn, big * 1.15, big, big * 1.15, low ? [.028 + hue * .012, .062 + hue * .02, .02, 1] : [.034 + hue * .03, .085 + hue * .035, .018 + hue * .008, 1], 0, false);
    }
    for (const [px, py, z, r, h, tone] of this.beds) if (Math.hypot(px - x, py - y, z - up) < R) { const hue = chance(px, py, 4); bushes.put(px, py, z, hue * 97, r * 1.3, h * 1.3, r * 1.3, tone || [.03 + hue * .022, .068 + hue * .03, .02, 1], 0, false); }
    for (const p of this.pools) p.end();
  }
}
