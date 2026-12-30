// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Flowers in the lawns of the parks: daisies, dandelions and white clover, which come up by themselves in colonies, and the daffodils
// that gardeners set in the grass; and, because they lie on the same blades, the leaves and petals that the trees let fall (litter.js). What blooms on which day of the year: lawnFlowers in turf.js and `out` here. Where daffodils
// stand: cities/<city>/flowers.json, with a source for each place or the word guess.
// Source: own design, after how these plants look. Sizes: common field guides, by heart. How many there are is a guess.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { foot } from '../city/foot.js';
import { U, patch } from '../core/shared.js';
import { layers } from './grime.js';
import { SHORE, SURF } from './shore.js';
import { Kit, kitMaterial } from './kit.js';
import { Levels } from './scatter.js';
import { slim } from './slim.js';
import { NONE, TURF, TURF_AT } from './turf.js';

const rnd = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const chance = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };

export function flowerMaterial(far, EACH = 64) {
  const few = EACH > 64 ? ` * ${(84 / EACH).toFixed(3)}` : '';
  return patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, alphaToCoverage: true }), {
    key: 'lawnflowers' + EACH, uniforms: { ...SHORE, ...TURF_AT, uFar: far }, vBegin: true, shadowAt: 'vW + vec3(0., .6, 0.)',
    vPars: `attribute vec4 of, cell; attribute vec2 lie; uniform sampler2D uLitter; uniform vec4 uLitterAt; uniform float uFar; flat varying vec3 vKind, vHue; varying vec2 vAt;\n${SURF}\n${TURF}`,
    vMain: `float turn_ = cell.w; vec2 o_ = mat2(cos(turn_), sin(turn_), -sin(turn_), cos(turn_)) * position.xz; vec3 root_ = vec3(cell.x + o_.x, cell.z + dot(o_, lie), -cell.y - o_.y); vec2 p_ = vec2(root_.x, -root_.z); vec3 to_ = cameraPosition - root_; float dist_ = length(to_);
      // most places have none: the dice say so for many of them, however many flowers may come up here
      float which_ = h21(floor(p_ * 53.)), s_ = 0., kind_ = 0.; if (dist_ > uFar || !(which_ < uBloom.x * .80${few} || which_ > 1. - uBloom.y * .16${few} || which_ > .84 - uBloom.z * .36${few} && which_ < .84 || mod(uLitterAt.w, 2.) > .5)) ${NONE}
      vec3 path_ = paths(p_); vec4 g_ = turf(p_, path_), sea_ = beachAt(p_); vec3 many_ = colonies(p_, g_);
      // vKind and vHue are the same at all four corners of a flower: they come only from the middle of it and its dice, see tests/corner.test.js
      // the first part of the dice goes to daisies, then come dandelions and clover
      if (which_ < many_.x * .80${few}) kind_ = 1.; else if (which_ > 1. - many_.y * .16${few}) kind_ = 2.; else if (which_ > .84 - many_.z * .36${few} && which_ < .84) kind_ = 3.;
      vHue = vec3(1.); if (kind_ < .5 && mod(uLitterAt.w, 2.) > .5) { vec2 at_ = (p_ - uLitterAt.xy) * uLitterAt.z + .5; float dice_ = fract(which_ * 71.3); if (max(abs(at_.x - .5), abs(at_.y - .5)) < .48) {
        vec4 l_ = textureLod(uLitter, vec2(at_.x, at_.y / ${layers}), 0.), f_ = textureLod(uLitter, vec2(at_.x, (at_.y + 1.) / ${layers}), 0.); if (dice_ < l_.a * .85) { kind_ = 4.; vHue = l_.rgb / max(l_.a, .05); } else if (dice_ > 1. - f_.a * .9) { kind_ = 5.; vHue = f_.rgb / max(f_.a, .05); } } }
      ${EACH > 64 ? `if (float(gl_VertexID / 4) > ${EACH}. * pow(9. / max(dist_, 9.), 1.3)) kind_ = 0.;` : ''}      // far away fewer of them, each a little larger
      if (kind_ < .5) ${NONE}
      s_ = (kind_ > 4.5 ? .0095 : kind_ > 3.5 ? .042 : kind_ < 1.5 ? .0105 : kind_ < 2.5 ? .0155 : .0095) * (.70 + .5 * of.w) * (1. - smoothstep(uFar * .75, uFar, dist_)) * step(path_.x, -.08) * (sea_.w > -3. ? step(sea_.w, -1.5) : 1.);
      s_ = s_ > 0. ? max(s_, min(dist_ * .00052, ${EACH > 64 ? '.028' : '.013'})) : 0.; float up_ = kind_ > 3.5 ? ${few ? '.050 + .036' : '.030 + .026'} * of.z : (kind_ < 1.5 ? .050 : kind_ < 2.5 ? .062 : .056) * (.8 + .5 * of.z);
      // it looks up at the light, and a little towards you, or you would only see its edge
      vec3 n_ = normalize(vec3(cos(of.z * 6.283) * .35, 1., sin(of.z * 6.283) * .35) + to_ / dist_ * (kind_ > 3.5 ? .12 : .75)), a_ = normalize(cross(n_, vec3(.3, .1, 1.))), b_ = cross(n_, a_); vAt = of.xy * 2. - 1.; vKind = vec3(kind_, of.z, dist_);
      transformed = s_ > 0. ? root_ + vec3(0., up_, 0.) + (a_ * vAt.x + b_ * vAt.y) * s_ : vec3(0., -1e4, 0.); objectNormal = normalize(n_ + vec3(0., 1., 0.));`,
    fPars: 'flat varying vec3 vKind, vHue; varying vec2 vAt;',
    fColor: `float r_ = length(vAt), t_ = atan(vAt.y, vAt.x), px_ = max(fwidth(r_), .001), near_ = 1. - smoothstep(.10, .45, px_); vec3 col;
      if (vKind.x < 1.5) { float ray_ = abs(sin(t_ * 8.5 + vKind.y * 6.)), end_ = mix(.92, mix(.66, 1., sqrt(ray_)), near_); diffuseColor.a = clamp((end_ - r_) / px_ + .5, 0., 1.); col = mix(vec3(.80, .79, .75) * mix(1., .72 + .28 * ray_, near_), vec3(.74, .47, .03), 1. - smoothstep(.30, .36 + px_, r_)); col = mix(col, vec3(.78, .55, .60), step(.75, vKind.y) * smoothstep(.75, 1., r_) * .5 * near_); }      // some have pink tips
      else if (vKind.x < 2.5) { float ray_ = abs(sin(t_ * 14. + r_ * 9.)); diffuseColor.a = clamp((mix(.95, .86 + .14 * ray_, near_) - r_) / px_ + .5, 0., 1.); col = mix(vec3(.72, .42, .012), vec3(.84, .58, .03), r_ * .7 + ray_ * .3 * near_); }
      else if (vKind.x > 3.5) {      // a leaf with five points or a plain one, still bright or already brown; or one petal
        float a_ = vKind.y * 40., k_ = vKind.x > 4.5 ? .62 : fract(vKind.y * 17.) < .5 ? .55 + .42 * pow(abs(cos(t_ * 2.5 + 1.57)), 1.6) : .98; vec2 q_ = vec2(vAt.x, vAt.y * (k_ > .97 ? 2. : 1.)); float l_ = length(q_); diffuseColor.a = clamp((k_ - l_) / px_ + .5, 0., 1.);
        col = vHue; if (vKind.x < 4.5) { col = mix(col * mix(vec3(.80, .62, .60), vec3(1.15, 1.2, 1.1), fract(vKind.y * 7.3)), vec3(.16, .085, .035), smoothstep(.60, .95, fract(a_)) * .8) * mix(1., .78, step(abs(vAt.y), .05) * near_); } else col *= .92; }
      else { float ray_ = abs(sin(t_ * 7.)) * abs(sin(r_ * 11.)); diffuseColor.a = clamp((.95 - r_) / px_ + .5, 0., 1.); col = mix(vec3(.66, .62, .55), vec3(.42, .40, .27), smoothstep(.8, .1, ray_ + (1. - r_) * .3) * near_); }
      if (diffuseColor.a < .08) discard; diffuseColor.rgb = col; rough_ = .8; gloss = .2; occ = ambient(skyOpen(vW)); occS = occ * .25;`,
    fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN * (vWN.y < 0. ? -1. : 1.)), 0.)).xyz);',
  });
}
// The small ones: one flat piece each, cut into its flower by the shader. They stand on the same square metres as the blades of lawn.js.
export class LawnFlowers {
  constructor(scene, rings, far, EACH = 64) {      // EACH: places for a flower or a fallen leaf on a square metre. With more of them there are as many flowers as before, and more leaves, which lie higher on the longer grass
    const r = rnd(77), at = new Float32Array(EACH * 12), of = new Uint8Array(EACH * 16), idx = new Uint16Array(EACH * 6);
    for (let i = 0; i < EACH; i++) { const x = r() - .5, y = r() - .5, a = r(), h = r(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], k) => { at.set([x, u + v * 4, y], (i * 4 + k) * 3); of.set([u * 127 + 128, v * 127 + 128, a * 255, h * 255], (i * 4 + k) * 4); }); idx.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6); }
    const mat = flowerMaterial(far, EACH);
    const pos = new THREE.BufferAttribute(at, 3), un = new THREE.BufferAttribute(new Int8Array(EACH * 12).map((_, i) => i % 3 === 1 ? 127 : 0), 3, true), o = new THREE.BufferAttribute(of, 4, true), index = new THREE.BufferAttribute(idx, 1);
    this.rings = rings.map((ring) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', un); g.setAttribute('of', o); g.setAttribute('cell', ring.cell); g.setAttribute('lie', ring.lie); g.setIndex(index); if (EACH > 64 && ring.from) g.setDrawRange(0, Math.ceil(EACH * Math.min(1, (9 / ring.from) ** 1.3)) * 6); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; scene.add(m); return { ring, g, m }; });
  }
  update() { const { x, y, z } = TURF_AT.uBloom.value, on = x + y + z > .01 || U.uLitterAt.value.w % 2 > .5; for (const { ring, g, m } of this.rings) { g.instanceCount = ring.n; m.visible = on && ring.m.visible; } }
}

// Daffodils: a clump of six from one bulb and its offspring, with six petals round a trumpet that looks to the side and a little down
const GREEN = { c: '#55803f', r: .7 }, STALK = { c: '#6a9148', r: .7 }, PETAL = { c: '#ffffff', r: .75, paint: 1 }, CUP = { c: '#e8a01c', r: .75 };
function clump(near, heads = true) {
  const k = new Kit(), r = rnd(31), tri = (list, s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); k.add(g, s); };
  for (let i = 0; i < 17; i++) {      // leaves like straps that bend over at their tips
    const a = i * 2.4 + r(), d = .02 + r() * .09, c = Math.cos(a), s = Math.sin(a), h = .22 + r() * .13, out = .05 + r() * .12, w = .0065 + r() * .003, p = (t, e) => [c * (d + out * t * t) - s * w * e * (1 - t * t * .7), h * (t - (i % 4 ? .10 : .42) * t * t), s * (d + out * t * t) + c * w * e * (1 - t * t * .7)], n = near ? 3 : 1;
    for (let j = 0; j < n; j++) { const [A, B, C, D] = [p(j / n, -1), p(j / n, 1), p((j + 1) / n, -1), p((j + 1) / n, 1)]; tri([...A, ...B, ...C, ...B, ...D, ...C], GREEN); }
  }
  if (heads) for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r() * .7, d = .02 + r() * .11, h = .30 + r() * .09, foot_ = [Math.cos(a) * d, 0, Math.sin(a) * d], top = [Math.cos(a) * (d + .03), h, Math.sin(a) * (d + .03)], b = r() * 6.283, down = -.16 - r() * .2, f = new THREE.Vector3(Math.cos(b), down, Math.sin(b)).normalize(), u = new THREE.Vector3(0, 1, 0).cross(f).normalize(), v = f.clone().cross(u);
    const at = (x, y, z) => [0, 1, 2].map((q) => top[q] + u.getComponent(q) * x + v.getComponent(q) * y + f.getComponent(q) * (z + .018)); k.rod(foot_, [top[0], top[1] - .004, top[2]], .0026, STALK, 3, true); k.rod([top[0], top[1] - .004, top[2]], at(0, 0, -.002), .0032, STALK, 3, true);
    for (let j = 0; j < 6; j++) { const t = j * Math.PI / 3 + i, R = .040 * (j % 2 ? .94 : 1.04), z = j % 2 ? .002 : 0, q = (l, e, y) => at(Math.cos(t + e) * l, Math.sin(t + e) * l, y + z), m = [q(.006, 0, 0), q(R * .60, .40, .004), q(R, 0, -.002), q(R * .60, -.40, .004), q(R * .62, 0, .001)]; tri(near ? [m[0], m[1], m[4], m[1], m[2], m[4], m[2], m[3], m[4], m[3], m[0], m[4]].flat() : [m[0], m[1], m[2], m[0], m[2], m[3]].flat(), PETAL); }
    const n = near ? 9 : 4, l = []; for (let j = 0; j < n; j++) { const e = (g) => g / n * 6.283, A = at(Math.cos(e(j)) * .009, Math.sin(e(j)) * .009, .001), B = at(Math.cos(e(j + 1)) * .009, Math.sin(e(j + 1)) * .009, .001), R = (g) => .0135 + (near && g % 2 ? .0022 : 0), C = at(Math.cos(e(j)) * R(j), Math.sin(e(j)) * R(j), .030), D = at(Math.cos(e(j + 1)) * R(j + 1), Math.sin(e(j + 1)) * R(j + 1), .030); l.push(...A, ...B, ...D, ...A, ...D, ...C); } tri(l, CUP);
  }
  return k.build();
}
const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
// how far daffodils are out on a day: leaves show in the middle of January, the first flowers open in the last week of it (seen on
// 29 January 2021 at English Bay, see flowers.json), the last ones fade at the end of April, and the leaves in early June
export const out = (day) => ({ leaves: ramp(day, 12, 34) * (1 - ramp(day, 138, 160)), flowers: ramp(day, 26, 50) * (1 - ramp(day, 104, 122)) });
const TONE = [[.86, .66, .02, 1], [.88, .63, .02, 1], [.90, .70, .05, 1], [.86, .66, .02, 1], [.86, .82, .58, 1]];      // most are yellow, every fifth clump is cream with an orange cup

export class Daffodils {
  constructor(scene, city, terrain, { daffodils }) {
    this.city = city; this.terrain = terrain; this.at = [1e9, 1e9, 0, 0]; const mat = kitMaterial({ key: 'daffodil', slim: true, std: { side: THREE.DoubleSide } }), pool = (heads, cap) => new Levels(scene, slim(clump(true, heads)), mat, cap, [[0, 0], [11, () => slim(clump(false, heads))]]);
    this.full = pool(true, 700); this.bare = pool(false, 500); this.spots = [];      // [x, y, turn, size, dice]
    for (const { line, wide, clumps } of daffodils) { let long = 0; const L = line.slice(1).map((b, i) => { const l = Math.hypot(b[0] - line[i][0], b[1] - line[i][1]); long += l; return l; });
      for (let n = 0; n < clumps; n++) {      // in loose groups, not evenly
        const g = Math.floor(n / 9), t0 = chance(g, clumps, line[0][0]), s = (t0 + (chance(n, g, 1) - .5) * 2.6 / Math.max(long, 1)) * long, k = [chance(g, clumps, 2), chance(n, g, 3), chance(n, g, 4), chance(n, g, 5)]; let i = 0, left = Math.min(Math.max(s, 0), long); while (i < L.length - 1 && left > L[i]) left -= L[i++];
        const [a, b] = [line[i], line[i + 1]], ux = (b[0] - a[0]) / (L[i] || 1), uy = (b[1] - a[1]) / (L[i] || 1), e = ((k[0] - .5) * .75 + (k[1] - .5) * .5) * wide; this.spots.push([a[0] + ux * left - uy * e, a[1] + uy * left + ux * e, k[2] * 6.283, .82 + k[3] * .36, k[1]]);
      } }
  }
  update(x, y, up, day, reach = 1) {
    const { at, city, terrain: T, full, bare } = this; if (Math.hypot(x - at[0], y - at[1], up - at[2]) < 2 && this.floors === city.floors && day === at[3]) return; this.at = [x, y, up, day]; this.floors = city.floors; const { leaves, flowers } = out(day), R = 90 * Math.min(1, .4 + .6 * reach); full.begin(); bare.begin();
    if (leaves > .02) for (const [u, v, a, s, dice] of this.spots) { const d = Math.hypot(u - x, v - y); if (d > R) continue; if (![[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([e, f]) => { const m = foot(city.tiles, city.man, u + e, v + f); return m === 2 || m === 10; })) continue;
      const z = T.ground(u, v) + .14, g = Math.min(1, (R - d) / 12 + .1) * leaves, open = dice * .98 < flowers; (open ? full : bare).put(d, u, v, z, a, s, s * g, s, TONE[Math.floor(dice * 97) % 5], 0, d < 25); }
    full.end(); bare.end();
  }
}
