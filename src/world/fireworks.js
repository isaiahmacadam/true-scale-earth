// Fireworks over the water. Every star flies by the same few formulas: thrown out, slowed by the air, pulled down. The graphics
// card works them out from the age of the burst, so a frame costs one drawing call and nearly nothing on the processor.
// 3D made with: Claude Opus 5.6. Own design. Which shell goes up when is decided in life/special.js.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { KINDS, number, programme } from '../life/special.js';
import { Kit, kitMaterial } from './kit.js';

const MOST = 26, STARS = 150, STEPS = 4;                 // bursts at a time, stars in each, pieces of a star's tail
const SHINE = 3;                                         // how many bursts the water mirrors, the brightest first
// where the water shader finds them: place and size, and light
export const FIRE = { uFireAt: { value: Array.from({ length: SHINE }, () => new THREE.Vector4()) }, uFireCol: { value: Array.from({ length: SHINE }, () => new THREE.Vector3()) }, uFire: { value: 0 } };

const K = Object.values(KINDS), list = (key) => K.map((k) => k[key].toFixed(3)).join(', ');
const vertex = /* glsl */`
  uniform vec4 uA[${MOST}], uB[${MOST}], uC[${MOST}], uD[${MOST}]; uniform float uPx, uHaze, uCalm; varying vec3 vC; varying vec2 vP; varying float vSoft;
  const float DRAG[${K.length}] = float[](${list('drag')}), TAIL[${K.length}] = float[](${list('tail')}), LIFE[${K.length}] = float[](${list('life')}), CRACK[${K.length}] = float[](${list('crackle')}), GAIN[${K.length}] = float[](${list('gain')});
  float hash(float n){ return fract(sin(n) * 43758.5453); }
  // where a star is, t seconds after the burst: thrown with v, slowed by the air, falling
  vec3 fly(vec3 v, float k, float t){ float e = (1. - exp(-k * t)) / k; return v * e - vec3(0., 9.8 / k * (t - e), 0.); }
  void main(){
    int n = gl_InstanceID / ${STARS}, i = gl_InstanceID - n * ${STARS}; vec4 A = uA[n], B = uB[n], C = uC[n], D = uD[n]; int kind = int(D.x + .5);
    float t = A.w, seed = D.y * 91.7, rise = D.z, up = D.w, id = float(i), a = hash(id * 1.37 + seed), b = hash(id * 2.11 + seed + 3.), k = DRAG[kind], life = LIFE[kind] * (.8 + .2 * a);
    vec3 here, then; float light = 0., x = position.x, wide = .8; vec3 col = B.rgb; bool glow = false;
    if (t < rise) {                                      // on its way up: one faint spark with a tail
      if (i > 0) { gl_Position = vec4(0., 0., 2., 0.); return; }
      float s = t / rise, q = 1. - max(t - .5 * x, 0.) / rise; here = A.xyz - vec3(0., up * q * q, 0.); then = here - vec3(0., .1, 0.); light = .5 * (1. - x) * (1. - s * .7); col = vec3(1., .62, .28);
    } else {
      t -= rise; float sz = C.w;
      if (i == 0) { glow = true; here = then = A.xyz + vec3(t * 1.6, -t * .8, 0.); wide = sz * (.55 + .16 * t); light = mix(.34, .12, uCalm) * exp(-t * 5.) + .028 * exp(-t * .75); col = mix(B.rgb, vec3(1., .85, .7), .35); }      // the glow of the burst, then its smoke in the light of the others
      else {
        if (t > life) { gl_Position = vec4(0., 0., 2., 0.); return; }
        // evenly over a ball; a ring, a palm and a fan have their own order
        float y = 1. - 2. * (id + .5) / ${STARS}., h = id * 2.39996 + seed; vec3 d = vec3(sqrt(1. - y * y) * vec2(cos(h), sin(h)), y).xzy;
        if (kind == ${number('palm')}) { float m = mod(id, 14.); h = m * .4488 + seed; d = normalize(vec3(cos(h), .35 + .5 * hash(m + seed), sin(h))) * (1. - .055 * floor(id / 14.)); }
        if (kind == ${number('ring')}) { h = id / ${STARS}. * 6.2832; vec3 u = normalize(vec3(cos(seed), .5, sin(seed))), w = normalize(cross(u, vec3(.3, 1., .1))); d = (cos(h) * w + sin(h) * cross(u, w)); if (i % 4 == 0) d *= .45; }
        if (kind == ${number('fan')}) { h = (a - .5) * 1.1; d = vec3(sin(h), cos(h) * 1.25, (b - .5) * .3) * (.6 + .4 * b); }
        vec3 v = d * sz * k * (.93 + .14 * b); bool inner = i % 5 == 0 && (kind == ${number('round')} || kind == ${number('flower')}); if (inner) v *= .45;
        float tail = TAIL[kind] * (1. - .5 * exp(-t * 2.)); here = A.xyz + fly(v, k, max(t - tail * x, 0.)); then = A.xyz + fly(v, k, max(t - tail * x - .03, 0.));
        float s = t / life; light = (1.6 * exp(-t * 2.6) + 1.35) * GAIN[kind] * (1. - smoothstep(.45, 1., s)) * mix(1., (.16 + .3 * a) * smoothstep(0., .5, t), step(.01, x)) * (1. - x * .92);
        // some change colour on their way, and all turn to embers
        col = inner ? C.rgb : mix(B.rgb, C.rgb, smoothstep(.38, .5, s) * step(.5, D.y)); col = mix(col, vec3(1., .42, .12), smoothstep(.6, 1., s) * .6);
        float c = CRACK[kind] * (1. - uCalm) * smoothstep(.35, .6, s); light *= mix(1., 2.4 * step(.62, hash(floor(t * 14. + a * 9.) + id * 7.3)), c); if (x > 0.) light *= 1. - c * .7;
      }
    }
    // a star is a ribbon that faces the viewer, round in front and thin at the end; never thinner than a pixel or so, but fainter instead
    vec4 p = viewMatrix * vec4(here, 1.), q = viewMatrix * vec4(then, 1.); float far = max(-p.z, 1.), least = uPx * far * 1.8; light *= clamp(wide / least, .5, 1.); wide = max(wide, least);
    vec2 w = p.xy / far - q.xy / max(-q.z, 1.); w = dot(w, w) > 1e-14 ? normalize(w) : vec2(0., 1.); vSoft = glow ? 5. : 2.; vP = vec2(glow ? x * 2. - 1. : x == 0. ? 1. : 0., position.y);
    if (glow) p.xy += vP * wide; else p.xy += (vec2(-w.y, w.x) * position.y * (1. - .5 * x) + (x == 0. ? w : vec2(0.))) * wide;
    vC = col * light * exp(-far * uHaze * 1.2); gl_Position = projectionMatrix * p;
  }`;
const fragment = /* glsl */`varying vec3 vC; varying vec2 vP; varying float vSoft; void main(){ float d = dot(vP, vP); if (d > 1.) discard; vec3 c = vC * pow(1. - d, vSoft) * 1.45; float most = max(c.r, max(c.g, c.b)) + 1e-5; c = mix(c / most, vec3(1.), smoothstep(1.1, 2.6, most) * .75) * (1. - exp(-1.5 * most)); gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }`;

// a flat work barge with racks of mortar tubes; its size, 55 by 16 m, is our estimate
function barge() {
  const k = new Kit(), steel = { c: '#3b4146', r: .7 }, deck = { c: '#6d6a62', r: .9 }, tube = { c: '#20242a', r: .6 }, rack = { c: '#8a6b45', r: .85 };
  k.box(55, 2.2, 16, steel, 0, .5, 0).box(54.4, .12, 15.4, deck, 0, 1.64, 0); for (const z of [-7.9, 7.9]) k.box(54, .25, .2, { c: '#c9a227', r: .7 }, 0, 1.75, z);
  for (let i = 0; i < 9; i++) for (const z of [-4, 0, 4]) { const x = -21 + i * 5.2; k.box(3.6, .5, 1.1, rack, x, 1.95, z); for (let j = 0; j < 5; j++) k.cyl(.15, .15, 1.1, 6, tube, x - 1.4 + j * .7, 2.35, z); }
  k.box(5, 2.5, 2.4, { c: '#d8dad6', r: .6 }, 24, 2.95, -5); for (const x of [-27, 27]) k.cyl(.05, .05, 2.4, 5, steel, x, 2.8, 7).ball(.16, { c: '#ffd9a0', glow: 1 }, x, 4.05, 7, 6); return k.build();
}

const boom = { bus: 'city', level: -13, near: 170, reach: 6500, keep: 3, make: (k) => { const d = k.empty(1.9); k.add(d, k.shape(k.filter(k.noise(1.3), 'low', 300, .6), [[0, 0], [.012, 1], [.14, .45], [1.3, 0]]), 0, 1.7); k.add(d, k.shape(k.tone(.9, [[0, 70], [.25, 44], [.9, 34]], [1, .35, .1]), [[0, 0], [.014, 1], [.3, .4], [.9, 0]]), 0, .6); k.add(d, k.shape(k.filter(k.noise(1.4), 'low', 210, .6), [[0, 0], [.1, 1], [1.4, 0]]), .45, .45); return d; } };
const lift = { bus: 'city', level: -24, near: 90, reach: 2200, make: (k) => k.shape(k.filter(k.noise(.5), 'low', 210, .8), [[0, 0], [.012, 1], [.1, .4], [.5, 0]]) };
const crackle = { bus: 'city', level: -26, near: 110, reach: 2600, keep: 1, make: (k) => k.shape(k.grains(k.empty(1.6), 150, { f: [1600, 5200], len: [.0008, .003], noise: .8 }), [[0, 0], [.2, 1], [.9, .7], [1.6, 0]]) };

export class Fireworks {
  // sea: height of the water, where the barge floats
  constructor(scene, sea = 0) { this.scene = scene; this.sea = sea; this.on = false; this.list = []; this.next = 0; }
  // nothing is made before the first show
  make() {
    if (this.sparks) return; this.live = []; this.t = 0; const uni = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }); this.u = { uA: uni(MOST), uB: uni(MOST), uC: uni(MOST), uD: uni(MOST), uPx: { value: .001 }, uHaze: U.uHaze, uCalm: { value: 0 } };
    const g = this.g = new THREE.InstancedBufferGeometry(), p = [], idx = []; for (let i = 0; i <= STEPS; i++) p.push(i / STEPS, -1, 0, i / STEPS, 1, 0); for (let i = 0; i < STEPS; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.instanceCount = 0;
    this.sparks = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); this.sparks.frustumCulled = false; this.sparks.visible = false; this.sparks.renderOrder = 8;
    this.barge = new THREE.Mesh(barge(), kitMaterial()); this.scene.add(this.sparks, this.barge);
  }
  // Starts a show at a site { at: [x, y], along: heading of the barge }. calm: fewer and softer, see the setting "Steady camera".
  start(site, { seconds, colours, seed, wait = 3, calm = false } = {}) { this.make(); this.site = site; this.list = programme({ seconds, colours, seed, calm }); this.next = 0; this.t = -wait; this.on = true; this.calm = calm; this.u.uCalm.value = calm ? 1 : 0; this.moor(site); }
  // no more shells; those in the air burn out
  stop() { this.next = this.list.length; }
  moor(site) { this.make(); this.barge.position.set(site.at[0], this.sea, -site.at[1]); this.barge.rotation.y = site.along || 0; this.barge.visible = true; }

  leave() { if (this.barge) this.barge.visible = false; }

  // px: how many pixels a metre is at a distance of one metre
  update(dt, { sound, px }) {
    if (sound?.learn && !this.taught) { this.taught = true; sound.learn('firework-boom', boom); sound.learn('firework-lift', lift); sound.learn('firework-crackle', crackle); } if (!this.on) return;
    this.t += dt; const c = Math.cos(this.site.along || 0), s = Math.sin(this.site.along || 0), [X, Y] = this.site.at;
    for (; this.next < this.list.length && this.list[this.next].t <= this.t; this.next++) {
      const f = this.list[this.next]; if (this.live.length >= MOST) continue; const x = X + c * f.side, y = Y + s * f.side, drift = f.lean; this.live.push({ ...f, x: x + drift * c, y: y + drift * s, z: this.sea + 2 + f.height, age: this.t - f.t, reach: KINDS[f.kind].size * f.size, end: f.rise + KINDS[f.kind].life + (this.calm ? .5 : 1.6), heard: false });
      sound?.play?.('firework-lift', { x, y, z: 3, gain: .4 + .5 * f.size, rate: 1.2 - .4 * f.size });
    }
    const { uA, uB, uC, uD, uPx } = this.u; uPx.value = 1 / Math.max(px || 900, 1); this.live = this.live.filter((b) => (b.age += dt) < b.end);
    this.live.forEach((b, i) => {
      uA.value[i].set(b.x, b.z, -b.y, b.age); uB.value[i].set(...b.one, 0); uC.value[i].set(...b.two, b.reach); uD.value[i].set(number(b.kind), b.seed, b.rise, b.height); const t = b.age - b.rise; b.shine = t < 0 ? 0 : Math.min(1, t / .12) * (1.2 * Math.exp(-t * 1.5) + .28 * Math.max(0, 1 - t / KINDS[b.kind].life)) * b.size;
      if (t >= 0 && !b.heard) { b.heard = true; if (b.kind === 'fan') return; sound?.play?.('firework-boom', { x: b.x, y: b.y, z: b.z, gain: (.35 + .6 * b.size) * (this.calm ? .6 : 1), rate: 1.25 - .4 * b.size + b.seed * .1 }); if (KINDS[b.kind].crackle >= .5 && !this.calm) sound?.play?.('firework-crackle', { x: b.x, y: b.y, z: b.z, wait: 1.4, gain: .8 }); }
    });
    this.g.instanceCount = this.live.length * STARS; this.sparks.visible = this.live.length > 0;
    // the brightest few light up the water
    const top = [...this.live].sort((a, b) => b.shine - a.shine); FIRE.uFire.value = top[0]?.shine > .01 ? 1 : 0; for (let i = 0; i < SHINE; i++) { const b = top[i], k = b ? b.shine * (this.calm ? .6 : 1) : 0; FIRE.uFireCol.value[i].set(...(b?.one || [0, 0, 0])).multiplyScalar(k); if (b) FIRE.uFireAt.value[i].set(b.x, b.z - Math.max(0, b.age - b.rise) * 5, -b.y, b.reach); }
    // and all of them together, softened, light up the shore
    if (U.uBurst) { const L = this.glow ||= new THREE.Vector4(), to = new THREE.Vector4(); let sum = 0, high = 0; for (const b of this.live) { to.x += b.one[0] * b.shine; to.y += b.one[1] * b.shine; to.z += b.one[2] * b.shine; sum += b.shine; high += b.z * b.shine; } if (sum > .01) this.high = high / sum; L.lerp(to, 1 - Math.exp(-dt * (this.calm ? 1.2 : 5))); const w = Math.max(L.x, L.y, L.z); U.uBurst.value.set(X, this.high || 150, -Y, this.on && w > .003 ? this.calm ? .05 : .10 : 0); const m = (L.x + L.y + L.z) / 3; U.uBurstCol.value.set(L.x + m, L.y + m, L.z + m).multiplyScalar(.6 / Math.max(1, w / 2.2)); }
    if (this.next >= this.list.length && !this.live.length) { this.on = false; this.barge.visible = false; FIRE.uFire.value = 0; this.glow?.set(0, 0, 0, 0); if (U.uBurst) U.uBurst.value.w = 0; }
  }
}
