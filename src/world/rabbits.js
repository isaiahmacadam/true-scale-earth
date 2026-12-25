// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rabbits: one shape, 38 cm from nose to tail in metres, sitting and looking along +x, its feet at 0. Hopping, grazing, sitting up and washing are
// worked out on the graphics card from four numbers. A second shape with far fewer corners stands in from a few metres away and on phones.
// 3D made with: Claude Opus 5.6. Own design from the lengths and colours in cities/vancouver/wildlife.json.
import * as THREE from 'three';
import { COATS, Rabbits as Life } from '../life/rabbits.js';
import { bodyMaterial } from './diver.js';
import { Kit } from './kit.js';
import { NOISE, SIDES, TURN, flip, ring, solid, zone } from './animals.js';
import { Pool } from './scatter.js';
import { U } from '../core/shared.js';
const { cos, sin, PI, hypot, max, min } = Math;

// zones: 0 body, 1 head, 2 eye, 3 back of the ear, 4 nose, 5 front leg, 6 hind foot, 7 haunch, 8 tail, 9 inside of the ear
const BODY = [[-.158, .074, .016, .018], [-.146, .078, .038, .042], [-.115, .086, .060, .066], [-.070, .096, .072, .082], [-.020, .099, .073, .084], [.030, .097, .065, .076], [.070, .098, .054, .065], [.103, .108, .044, .054], [.128, .121, .034, .042], [.140, .130, .022, .028]];
const HEAD = [[.098, .150, .016, .018], [.106, .152, .030, .032], [.124, .155, .0405, .042], [.146, .154, .0435, .0445], [.168, .148, .0385, .0395], [.187, .142, .0305, .0315], [.203, .138, .0225, .0240], [.213, .136, .0135, .0150], [.217, .135, .005, .006]];
const EAR = [[0, .0080, .004], [.012, .0135, .006], [.032, .0180, .0065], [.054, .0175, .0055], [.070, .0125, .004], [.077, .0072, .002], [.080, .0015, .0005]];          // along it: half its width, how hollow it is
const some = (l, n, fine) => (fine ? l : n.map((i) => l[i]));

export function shape(fine) {
  const k = new Kit(), n = fine ? 16 : 7, loft = (l, m, z) => k.loft(l.map(([x, y, w, h, c = 0]) => ring(x, y, w, h, m).map(([X, Y, Z]) => [X, Y, Z + c])), z, solid);
  loft(some(BODY, [0, 2, 4, 6, 9], fine), n, zone(0)); loft(some(HEAD, [0, 2, 4, 6, 8], fine), fine ? 14 : 6, zone(1));
  loft(some([[-.186, .098, .006, .007], [-.180, .099, .018, .020], [-.166, .099, .0245, .027], [-.150, .096, .022, .024], [-.138, .093, .010, .010]], [0, 2, 4], fine), fine ? 9 : 5, zone(8));
  if (fine) k.ball(.0052, zone(4, .4), .2155, .1395, 0, 7);
  for (const s of SIDES) {
    k.ball(.0108, zone(2, .05), .1655, .1590, s * (fine ? .0318 : .0312), fine ? 12 : 5);
    loft(some([[-.142, .060, .008, .012], [-.130, .064, .021, .036], [-.100, .070, .031, .055], [-.066, .071, .033, .060], [-.032, .064, .027, .046], [-.008, .054, .010, .022]], [0, 2, 3, 5], fine).map((r) => [...r, s * .046]), fine ? 12 : 5, zone(7));
    loft(some([[-.112, .016, .010, .012], [-.098, .015, .0155, .015], [-.060, .013, .0165, .013], [-.022, .011, .0165, .011], [-.002, .009, .010, .008]], [0, 2, 4], fine).map((r) => [...r, s * .054]), fine ? 8 : 4, zone(6));
    const leg = [[.078, .104, .017, .024], [.086, .072, .0135, .017], [.091, .040, .0095, .011], [.094, .016, .0095, .011], [.100, .004, .0105, .016], [.101, .000, .009, .014]];          // from the shoulder down to the paw
    k.loft(some(leg, [0, 2, 5], fine).map(([x, y, w, l]) => Array.from({ length: fine ? 8 : 4 }, (_, j) => { const t = j / (fine ? 8 : 4) * PI * 2; return [x + cos(t) * l, y, s * .026 + sin(t) * w]; })), zone(5), solid);
    // an ear is a hollow leaf that looks forward and a little outward: the back of it, and in front of that the pale inside
    const lean = -.16, out = s * .24, turn = s * .62, m = fine ? 6 : 2, leaf = (at, small) => some(EAR, [0, 2, 4, 6], fine).map(([l, w, d]) => Array.from({ length: m + 1 }, (_, j) => { const u = (j / m * 2 - 1), a = u * w * small, b = at - d * (1 - u * u) * .9, y = l * .985 + .001, X = b * cos(turn) - a * sin(turn) * .9, Z = a * cos(turn) + b * sin(turn); return [.114 + X + lean * y, .186 + y, s * .0165 + Z + out * y]; }));
    k.loft(leaf(0, 1), zone(3), {}); k.loft(leaf(.0012, .86), zone(9), {});
  }
  for (const g of k.parts) if (Math.round(g.attributes.color.array[0]) % 6 === 3) both(g); if (fine) fur(k); return k.build();
}
// a leaf without thickness is seen from its two sides: its back looks backward and its inside forward, whichever way it was put together
function both(g) { const x = g.index.array, y = new x.constructor(x.length * 2), front = g.attributes.color.array[0] > 5, N = g.attributes.normal.array; y.set(x); for (let i = 0; i < x.length; i += 3) { y[x.length + i] = x[i]; y[x.length + i + 1] = x[i + 2]; y[x.length + i + 2] = x[i + 1]; } let m = 0; for (let i = 0; i < N.length; i += 3) m += N[i]; if (m > 0 !== front) for (let i = 0; i < N.length; i++) N[i] = -N[i]; g.setIndex(new THREE.BufferAttribute(y, 1)); }
// Soft edges: some hundred hairs, two triangles each, that lie along the coat and stand out a little where the body curves away. They take
// the light and the colour of the place they grow from, so on the body nobody sees them, only along its outline
function fur(k) {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, HAIRS = { 0: [230, .013, .30], 1: [90, .008, .28], 7: [60, .012, .34], 8: [80, .013, .9] }, V = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
  for (const g of [...k.parts]) {
    const z = Math.round(g.attributes.color.array[0]), how = HAIRS[z]; if (!how) continue; const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, sum = [], [many, long, stand] = how; let all = 0;
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [V(P, I[i]), V(P, I[i + 1]), V(P, I[i + 2])], u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]); all += hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]); sum.push(all); }
    const pos = [], nor = []; for (let h = 0; h < many; h++) {
      const f = rnd() * all, t = sum.findIndex((v) => v >= f) * 3; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const mix = (A) => [0, 1, 2].map((q) => A[I[t] * 3 + q] * (1 - u - v) + A[I[t + 1] * 3 + q] * u + A[I[t + 2] * 3 + q] * v), p = mix(P), m = mix(N), ml = hypot(...m) || 1; for (let q = 0; q < 3; q++) m[q] /= ml;
      if (z === 1 && p[0] > .180) continue; const d = [m[0] * stand - 1 + rnd() * .3, m[1] * stand - .25 + (rnd() - .5) * .3, m[2] * stand + (rnd() - .5) * .3], on = Math.min(0, d[0] * m[0] + d[1] * m[1] + d[2] * m[2] - stand); for (let q = 0; q < 3; q++) d[q] -= on * m[q]; const dl = hypot(...d) / (long * (.7 + rnd() * .6)), s = [d[1] * m[2] - d[2] * m[1], d[2] * m[0] - d[0] * m[2], d[0] * m[1] - d[1] * m[0]], sl = hypot(...s) / .0021 || 1, low = p.map((c, q) => c - m[q] * .0015), A = low.map((c, q) => c + s[q] / sl), B = low.map((c, q) => c - s[q] / sl), C = p.map((c, q) => c + d[q] / dl);
      pos.push(...A, ...B, ...C, ...B, ...A, ...C); for (let q = 0; q < 6; q++) nor.push(...m);
    }
    const hair = new THREE.BufferGeometry(); hair.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hair.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); k.take(hair, zone(z));
  }
}

// tone: its coat, and as a fraction how far the ears lie back; pose, -1 grazing to 1 upright, and 4 for each tenth of washing; turn of the head;
// how far it hops in tenths, and as a fraction where in the hop it is: from 0 to a half it is in the air
export const RABBIT = {
  key: 'rabbit', pars: `uniform float uTime; ${TURN} void swing_(inout vec3 p, inout vec3 n, vec2 c, float a){ mat2 m = turn_(a); p.xy = c + m * (p.xy - c); n.xy = m * n.xy; }`,
  move: `int zn_ = int(color.r + .5); float side_ = sign(position.z), coat_ = floor(tone.x + .02), ear_ = clamp((tone.x - coat_) / .9, 0., 1.), wash_ = floor((tone.y + 2.) / 4.), pose_ = tone.y - wash_ * 4.; wash_ /= 10.; float up_ = max(max(pose_, 0.), wash_ * .62), low_ = max(-pose_, 0.) * (1. - wash_), a_ = floor(tone.w) / 10., ph_ = fract(tone.w) * 6.28318, cs_ = cos(ph_), in_ = max(sin(ph_), 0.), own_ = coat_ * 2.1 + instanceMatrix[3].x;
    bool head_ = zn_ >= 1 && zn_ <= 4 || zn_ == 9;
    if (head_) {
      if (zn_ == 3 || zn_ == 9) { float flick_ = pow(max(sin(uTime * 1.3 + own_ * 7. + side_), 0.), 60.) * .35; swing_(transformed, objectNormal, vec2(.114, .184), ear_ * 1.30 + flick_ * (1. - ear_)); transformed.z -= side_ * ear_ * .006; }
      float tip_ = smoothstep(.188, .214, position.x); transformed.y += tip_ * .0011 * sin(uTime * 24. + own_) * step(.2, fract(uTime * .23 + own_)) + low_ * .0022 * sin(uTime * 11. + own_);
      mat2 m_ = turn_(tone.z * (1. - .5 * low_)); transformed.xz = vec2(.118, 0.) + m_ * (transformed.xz - vec2(.118, 0.)); objectNormal.xz = m_ * objectNormal.xz;
      swing_(transformed, objectNormal, vec2(.112, .122), -.98 * low_ - .86 * up_ + wash_ * (-.28 + .13 * sin(uTime * 7. + own_)) - a_ * .10 * cs_); transformed.xy += low_ * vec2(.012, -.036);
    }
    if (zn_ == 0) { float f_ = smoothstep(.02, .13, position.x); transformed.y -= low_ * .030 * f_; }
    if (zn_ == 5) { float beat_ = sin(uTime * 14. + own_ + side_ * .5); transformed.y -= low_ * .012 * smoothstep(.0, .1, position.y); if (position.y < .056) swing_(transformed, objectNormal, vec2(.088, .056), up_ * (1. - wash_) * -1.25 + wash_ * (.75 + .18 * beat_)); swing_(transformed, objectNormal, vec2(.080, .098), a_ * 1.05 * cos(ph_ - .8) + up_ * .16 + wash_ * (.55 + .20 * beat_)); transformed.x += up_ * .012; transformed.z *= 1. - wash_ * .35; }
    if (zn_ == 6 || zn_ == 7) { float g_ = zn_ == 6 ? 1. : .45; swing_(transformed, objectNormal, vec2(-.074, .078), -a_ * 1.30 * g_ * cs_); if (zn_ == 6) transformed.x -= a_ * .045 * max(cs_, 0.); }
    if (zn_ == 8) { transformed.y += a_ * .014; } if (zn_ != 6 && zn_ != 7) swing_(transformed, objectNormal, vec2(-.095, .047), up_ * .98);
    float long_ = a_ * .17 * (in_ - .35); transformed.x *= 1. + long_; if (zn_ != 6) transformed.y *= 1. - long_ * .45;
    swing_(transformed, objectNormal, vec2(0., .085), a_ * .26 * cs_); transformed.y += a_ * .105 * in_; if (a_ > 0.) transformed.y = max(transformed.y, .001);`,
  skin: `${NOISE} vec4 skin(vec3 o, float zone, vec4 t){ int zn = int(zone + .5), coat = int(t.x + .02); float z = abs(o.z), hair = bump_(vec2(o.x * 95., atan(o.z, o.y - .09) * 46.)), fine = vnoise(vec2(o.x * 330., (o.y + z * 1.7) * 900.)), soft = bump_(vec2(o.x * 26. + 3., (o.y + z) * 26.));
    if (zn == 2) return vec4(vec3(.008, .005, .004), .04); vec3 back = coat == 0 ? vec3(.158, .112, .071) : coat == 1 ? vec3(.0135, .0125, .0125) : coat == 2 ? vec3(.400, .262, .142) : coat == 3 ? vec3(.62, .60, .565) : coat == 4 ? vec3(.090, .047, .026) : vec3(.0145, .0135, .0135), dark = coat == 0 ? vec3(.040, .029, .021) : back * .55, under = coat == 0 ? vec3(.46, .415, .345) : coat == 2 ? vec3(.60, .51, .39) : coat == 5 || coat == 3 ? vec3(.66, .64, .61) : back * 1.5;
    float tick = coat == 0 ? .62 : .30; vec3 c = mix(back, dark, smoothstep(.42, .75, hair) * tick); c *= .84 + .32 * fine; c = mix(c, c * 1.22, smoothstep(.45, .75, soft) * .5); float low = 0.;
    if (zn == 0) { low = smoothstep(.060, .030, o.y); if (coat == 0) c = mix(c, vec3(.225, .115, .052), smoothstep(.075, .105, o.x) * smoothstep(.115, .145, o.y) * .8); if (coat == 5) c = mix(c, vec3(.66, .64, .61), smoothstep(.004, .012, o.x + .006 * hair)); }
    if (zn == 1) { low = smoothstep(.128, .116, o.y) * step(.12, o.x); float e = length(vec2((o.x - .166) * .82, o.y - .1595)); float ring = smoothstep(.0190, .0125, e) * step(.02, z); if (coat != 1) c = mix(c, coat == 0 ? vec3(.32, .25, .175) : under, ring * .55); if (coat == 0 || coat == 2) c = mix(c, under, smoothstep(.196, .208, o.x) * .45); if (coat == 5) { float blaze = smoothstep(.013, .009, z - max(o.x - .165, 0.) * .85); c = mix(c, vec3(.66, .64, .61), max(blaze, smoothstep(.190, .197, o.x))); } if (coat == 3) c = mix(c, vec3(.075, .070, .068), smoothstep(.0205, .0150, e) * step(.02, z) * .85 + smoothstep(.206, .212, o.x) * .6); }
    if (zn == 1 && o.x > .196) c *= 1. - .55 * smoothstep(.0016, .0006, z) * step(o.y, .1345) - .45 * smoothstep(.0014, .0004, abs(o.y - .1265 - z * .12)) * step(z, .013);      // the cleft below the nose, and the mouth
    if (zn == 3) { c = mix(c, dark, .25 + smoothstep(.246, .268, o.y) * .55); if (coat == 3) c = vec3(.085, .080, .078) * (.8 + .4 * fine); }
    if (zn == 9) { c = mix(vec3(.43, .275, .220) * (.85 + .3 * fine), back, coat == 1 || coat == 5 || coat == 4 ? .62 : .18); c *= .72 + .5 * smoothstep(.19, .25, o.y); }
    if (zn == 4) return vec4(coat == 1 || coat == 5 ? vec3(.030, .020, .020) : vec3(.33, .135, .115), .42);
    if (zn == 5) { low = smoothstep(.030, .012, o.y) * .5; if (coat == 5) c = vec3(.64, .62, .59); } if (zn == 6) { low = .35 + .4 * smoothstep(.010, .004, o.y); if (coat == 5) c = vec3(.62, .60, .57); } if (zn == 7) { low = smoothstep(.036, .014, o.y); c *= .93 + .12 * smoothstep(.05, .11, o.y); }
    if (zn == 8) { c = mix(vec3(.70, .68, .65), c, smoothstep(.098, .112, o.y + .3 * (o.x + .165))); if (coat == 1) c = mix(back, c, .12); low = 0.; } c = mix(c, under, low * .85);
    return vec4(c, .92); }`,
};

// The shadow of the sun begins some 10 cm above the ground everywhere in the city, and it is thrown by the far side of a thing. That swallows all of so low
// an animal. So it throws its shadow from a little nearer to the sun: the outline stays the same, and the shadow begins at its feet. For the thin
// ears and the head it is less, or they would shade themselves
export const rabbitShade = () => {
  const m = new THREE.MeshDepthMaterial(); m.customProgramCacheKey = () => 'rabbitShade'; m.onBeforeCompile = (q) => {
    q.uniforms.uTime = U.uTime; q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 color; attribute vec4 tone; ${RABBIT.pars}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvec3 objectNormal = normal; { ${RABBIT.move} }`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nint z_ = int(color.r + .5); mvPosition.z += z_ >= 1 && z_ <= 4 || z_ == 9 ? .08 : .16 + .10 * (1. - smoothstep(.03, .13, transformed.y)); gl_Position = projectionMatrix * mvPosition;');
  }; return m;
};
// The soft dark place in the grass below it, where hardly any sky gets to. Without it a rabbit seems to float wherever the sun doesn't reach. It lies among
// the blades, so that their tips stand out of it, and is drawn before the rabbits, so that it never darkens their paws. tone: how dark it is
const DEPTH = .06, SINK = .014;      // m above the ground, and how far its paws press down the grass
export const footing = () => new THREE.ShaderMaterial({
  depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'attribute vec4 tone; varying vec3 vP; void main(){ vP = vec3(position.xz * 2., tone.x); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec3 vP; void main(){ float a = max(0., 1. - dot(vP.xy, vP.xy)); gl_FragColor = vec4(0., 0., 0., a * sqrt(a) * vP.z); }',
});

const NEAR = 10, SHADOW = 24, FAR = 85, SHADE = 40, SIDE = -.05;          // m from the eye: the finer shape, shadows, and from where on a rabbit is smaller than two dots
export class Rabbits {
  constructor(scene, waters, place) { this.life = new Life(waters, place); const m = bodyMaterial(RABBIT); this.near = new Pool(scene, shape(true), m, 6); this.far = new Pool(scene, shape(false), m, 30); const shade = rabbitShade(); for (const p of [this.near, this.far]) { p.m.customDepthMaterial = shade; p.m.renderOrder = 2; }
    this.under = new Pool(scene, new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), footing(), 30, { cast: false }); this.under.m.receiveShadow = false; this.under.m.renderOrder = 1; }
  // eye: where the camera is, and fx, fy the direction it looks in; q: how far to draw on this device, 1 is everything
  update(dt, me, eye, when, q = 1) {
    const L = this.life, small = q < .6; L.max = small ? 6 : 9; if (dt) L.update(dt, me, when); this.near.begin(); this.far.begin(); this.under.begin(); let fine = small ? 0 : 6;
    for (const h of L.homes) for (const b of h.list) {
      const x = b.x - eye.x, y = b.y - eye.y, d = hypot(x, y, b.z - eye.z); if (d > FAR * (.4 + .6 * q) || (d > 6 && eye.fx !== undefined && x * eye.fx + y * eye.fy < d * SIDE)) continue; const k = b.size, young = b.young ? 1.08 : 1;
      (d < NEAR && fine-- > 0 ? this.near : this.far).put(b.x, b.y, b.z + b.up - SINK * k, b.a, k / young, k * young, k * young, [b.coat % COATS + .9 * Math.min(1, b.ear), b.pose + 4 * Math.round(b.groom * 10), -b.yaw, Math.floor(b.hop * 10 + .5) + (b.step % 1) * .999], b.tilt, d < SHADOW * (small ? .5 : 1)); this.dark(b, d, k);
    }
    this.near.end(); this.far.end(); this.under.end();
  }
  // wide and faint while it is in the air, and nothing far away, where nobody could see it. Upright it stands on its hind feet alone
  dark(b, d, k) {
    if (d > SHADE) return; const air = b.up + max(0, sin(b.step % 1 * PI * 2)) * .105 * b.hop * k, up = max(0, b.pose), back = -.055 * up * k, wide = 1 + air * 2.2;
    this.under.put(b.x + cos(b.a) * back, b.y + sin(b.a) * back, b.z + DEPTH, b.a, (.50 - .17 * up) * k * wide, 1, .32 * k * wide, [.86 * max(.25, 1 - air * 3.5) * min(1, (SHADE - d) / 8), 0, 0, 0], 0, false);
  }
}
