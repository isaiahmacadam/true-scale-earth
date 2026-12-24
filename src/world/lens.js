// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A little water on the view: a few drops when rain is blown at you, and more for a moment when something splashes close by. They sit mostly
// near the edges, run together, run down and are dry again after some seconds. Never under a roof, fewer while you stand still or look
// down. Each drop is a small patch that shows the finished picture upside down, as a real drop does, so it costs next to nothing and
// nothing at all where no drop is. Loaded after the start, on computers only, not on the setting Low. How many and how large is set by eye.
import * as THREE from 'three';
import { near } from './splash.js';

const MOST = 44, RUNS = .019, FREE = .52;      // drops at once; from this radius on a drop runs down (1 is the height of the screen); the middle that stays clear, 1 is the edge
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// How many drops a second the rain blows onto the view. rain, open (no roof above): 0 to 1; wind: m/s; into: how fast the air comes from the
// front, m/s; up: where you look, -1 straight down to 1 straight up
export const pelt = ({ rain, open, wind, into, up }) => rain * open * (.35 + .65 * smooth(3, 9, wind)) * smooth(-.75, -.2, up) * (.4 + 7 * smooth(2, 15, into) + 1.5 * smooth(.2, .8, up));
// How much of a splash gets here: k its strength 0 to 1, d metres away, ahead: 1 before you, -1 behind you
export const reached = (k, d, ahead) => clamp(k, 0, 1) * (1 - smooth(1.5, 3 + 9 * clamp(k, 0, 1), d)) * (d < 1.5 ? 1 : smooth(-.6, .3, ahead));
// 0 in the middle of the view, 1 at the middle of an edge, more in the corners. x from 0 to wide, y from 0 at the bottom to 1
export const edge = (x, y, wide) => Math.hypot((x / wide - .5) * 2, (y - .5) * 2);

export class Drops {
  constructor(random = Math.random) { this.list = []; this.late = []; this.due = 0; this.random = random; this.wide = 16 / 9; }
  clear() { this.list.length = this.late.length = this.due = 0; }
  some(a, b, bend = 1) { return a + (b - a) * this.random() ** bend; }
  // One more drop. free: how much of the middle stays clear, from: the side of the view it comes from, 0 to 1
  land(r, free = FREE, from = null) {
    if (this.list.length >= MOST) return null; const { wide } = this; let x, y; for (let i = 0; i < 24; i++) { x = this.random(); if (from !== null) x += (from - x) * .35 * this.random(); x *= wide; y = this.random(); if (edge(x, y, wide) > free + (1.05 - free) * this.random()) break; if (i === 23) return null; }
    // what would run through the middle starts at the side
    if (r > RUNS && y > .5 && Math.abs(x / wide - .5) < .3) r = RUNS * this.some(.5, .95); const d = { x, y, r: r * .6, to: r, v: 0, age: 0, last: this.some(2.6, 6), seed: this.random() * 6.283, left: 0, slip: 0, tall: 1 }; this.list.push(d); return d;
  }
  // a splash that reaches the viewer with this much of its strength, `wait` seconds later
  splash(k, from = null, wait = 0) { const n = k * 15, whole = Math.floor(n) + (this.random() < n % 1 ? 1 : 0); for (let i = 0; i < whole && this.late.length < MOST; i++) this.late.push([wait + this.some(0, .35), this.some(.005, .02 + .013 * k, 1.5), from]); }
  // rate: drops a second from the rain, wind: how hard the air presses from the front, m/s
  step(dt, rate = 0, wind = 0) {
    const { list, late, wide } = this; this.due += rate * dt; while (this.due > 1) { this.due--; this.land(this.some(.005, .022, 2.)); } if (rate <= 0) this.due = 0; for (let i = late.length; i--;) if ((late[i][0] -= dt) <= 0) { const [, r, from] = late[i]; late.splice(i, 1); this.land(r, .4, from); }
    const push = smooth(8, 45, wind);
    for (const d of list) {
      d.age += dt * (1 + 1.6 * (1 - smooth(.25, .6, edge(d.x, d.y, wide)))); d.r += (d.to - d.r) * Math.min(1, dt * 14);      // in the middle they dry sooner
      const runs = d.to > RUNS; let want = 0; if (runs) { d.slip -= dt; if (d.slip < 0) { d.slip = this.some(.15, .7); d.go = this.random() < .3 ? .08 : this.some(.5, 1.2); } want = (d.to - RUNS * .8) * 24 * d.go; } d.v += (want - d.v) * Math.min(1, dt * 7);
      if (d.v > .001) { const on = d.v * dt, out = (d.x / wide - .5) * 2; d.y -= on * (1 - push * 1.3 * smooth(-.2, .8, (d.y - .5) * 2)); d.x += on * (.35 * Math.sin(d.y * 31 + d.seed) + push * 1.6 * out); d.left += on; if (d.left > d.to * 3.5 && list.length < MOST - 4) { d.left = -d.to * 3 * this.random(); d.to *= .965; const b = { x: d.x, y: d.y + d.to * 1.3, r: d.to * .25, to: d.to * this.some(.2, .4), v: 0, age: 0, last: this.some(1, 2.4), seed: this.random() * 6.283, left: 0, slip: 0, tall: 1, of: d }; (this.beads ||= []).push(b); } }
      d.tall += (1 + Math.min(.7, d.v * 2.6) - d.tall) * Math.min(1, dt * 5);
    }
    if (this.beads?.length) { list.push(...this.beads); this.beads.length = 0; }
    // drops that touch become one
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (a.age > a.last || b.age > b.last) continue; if (Math.hypot(a.x - b.x, a.y - b.y) > (a.r + b.r) * .85 || ((a.of === b || b.of === a) && Math.min(a.age, b.age) < 1)) continue; const [big, small] = a.to >= b.to ? [a, b] : [b, a], m = small.to ** 3 / (big.to ** 3 + small.to ** 3); big.x += (small.x - big.x) * m; big.y += (small.y - big.y) * m; big.to = Math.min(.034, Math.cbrt(big.to ** 3 + small.to ** 3)); big.age = Math.min(big.age, big.last * .5); small.age = 1e9; }
    for (let i = list.length; i--;) { const d = list[i]; if (d.age > d.last || d.y < -.03 || d.y > 1.03 || d.x < -.03 || d.x > wide + .03) list.splice(i, 1); }
  }
}

const VERT = `in vec2 position; in vec4 aAt; in vec2 aHow; uniform float uWide; out vec2 vP; out vec2 vAt; flat out vec4 vHow; void main(){
  vP = position; vAt = vec2(aAt.x / uWide, aAt.y); vHow = vec4(aHow, aAt.zw); vec2 p = vAt + position * aAt.z * vec2(1. / uWide, aAt.w); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
// vHow: how much of it is left, its shape, its radius, how long it is drawn out
const FRAG = `precision highp float; in vec2 vP; in vec2 vAt; flat in vec4 vHow; uniform sampler2D tPicture; uniform float uWide; out vec4 o;
  void main(){ vec2 q = vP; q.x *= 1. + .55 * (vHow.w - 1.) * max(0., q.y + .2); float a = atan(q.y, q.x), d = length(q) * (1.04 + .055 * sin(2. * a + vHow.y) + .04 * sin(3. * a + vHow.y * 2.3)); if (d > 1.) discard;
    // nearly the whole city stands in a drop, upside down: the sky below, the ground above
    vec2 u = .5 + (vAt - .5) * .55 - q * (.24 + .16 * d * d) * vec2(1.15, 1.25); vec3 c = texture(tPicture, clamp(u, .01, .99)).rgb;
    c *= 1.04 - .32 * smoothstep(.45, 1., d); o = vec4(c, vHow.x * (1. - smoothstep(.58, 1., d))); }`;
// the picture made small, so that nothing flickers in a drop
const SMALL = `precision highp float; uniform sampler2D tFull; out vec4 o; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 16; i++) c += texture(tFull, (gl_FragCoord.xy - .375 + .25 * vec2(i & 3, i >> 2)) / vec2(SIZE)).rgb; o = vec4(c / 16., 1.); }`;
const LITTLE = [72, 40];
// one dot: how much of the sky is free just before the camera, asked of the picture that keeps the rain off (shelter.js)
const ALL = 'in vec2 position; void main(){ gl_Position = vec4(position, 0., 1.); }';
const OPEN = `precision highp float; uniform highp sampler2DShadow uRoof; uniform mat4 uRoofAt; uniform vec3 uEye[4]; out vec4 o; void main(){ float s = 0.; for (int i = 0; i < 4; i++) { vec3 r = (uRoofAt * vec4(uEye[i], 1.)).xyz; s += r == clamp(r, 0., 1.) ? texture(uRoof, r) : 1.; } o = vec4(s * .25); }`;

export class Lens {
  // finish: whose picture the drops show, roof: see rain.js, sky: how hard it rains, wind: see wind.js
  constructor(renderer, camera, { finish, roof, sky, wind }) {
    Object.assign(this, { r: renderer, camera, finish, roof, sky, wind }); this.drops = new Drops(); this.on = true; this.inside = false; this.open = 0; this.asked = 0; this.dir = new THREE.Vector3(1, 0, 0); this.was = new THREE.Vector3(1e9); this.to = new THREE.Vector3(); this.cam = new THREE.OrthographicCamera();
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); this.how = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2); for (const a of [this.at, this.how]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', this.at); g.setAttribute('aHow', this.how);
    const flat = (vertexShader, fragmentShader, uniforms, more) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...more }), scene = (geometry, m) => { const s = new THREE.Scene(), o = new THREE.Mesh(geometry, m); o.frustumCulled = false; geometry.boundingSphere = new THREE.Sphere(); s.add(o); return s; };
    this.small = new THREE.WebGLRenderTarget(...LITTLE, { depthBuffer: false }); this.full = { value: null }; this.u = { tPicture: { value: this.small.texture }, uWide: { value: 1 } }; this.scene = scene(g, flat(VERT, FRAG, this.u, { transparent: true }));
    this.eye = Array.from({ length: 4 }, () => new THREE.Vector3()); const all = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 3, -1, -1, 3], 2)); this.less = scene(all, flat(ALL, SMALL, { tFull: this.full }, { blending: THREE.NoBlending, defines: { SIZE: LITTLE.join() } })); this.ask = scene(all, flat(ALL, OPEN, { uRoof: roof.map, uRoofAt: roof.matrix, uEye: { value: this.eye } }, { blending: THREE.NoBlending })); this.dot = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }); this.answer = new Uint8Array(4);
    for (const s of [this.scene, this.less, this.ask]) renderer.compile(s, this.cam);      // ready before the first drop falls
    near.wet = (...s) => this.splash(...s);
  }
  // Something splashes at x east, y north, z up, as hard as k, 0 to 1
  splash(x, y, z, k) {
    if (!this.on || this.inside) return; const { to, camera } = this; to.set(x, z, -y).sub(camera.position); const d = to.length(), ahead = d > .01 ? to.dot(this.dir) / d : 1, much = reached(k, d, ahead); if (much < .02) return;
    let from = null; if (ahead > .2) { to.set(x, z, -y).project(camera); from = clamp(to.x * .5 + .5, 0, 1); } this.drops.splash(much, from, d / 9);
  }
  // vel: how the viewer moves, in the scene. inside: in a room or a cabin. on: false when somebody wants none
  update(dt, vel, inside, on) {
    const { camera, wind, dir, drops } = this, p = camera.position; this.on = on; this.inside = inside; camera.getWorldDirection(dir); if (!on || p.distanceTo(this.was) > 25 + dt * 150) drops.clear(); this.was.copy(p); if (!on) return;
    const rain = this.sky.rain, blow = wind.mean * (.4 + .6 * wind.shelter(p.x, -p.z, p.y)), a = wind.toward, into = (vel.x - Math.cos(a) * blow) * dir.x + vel.y * dir.y + (vel.z + Math.sin(a) * blow) * dir.z; drops.wide = camera.aspect;
    drops.step(dt, inside || rain < .05 ? 0 : pelt({ rain, open: this.open, wind: blow, into, up: dir.y }), into);
  }
  // Is there a roof above? The graphics card knows, and is asked now and then without waiting for it
  look() {
    const { roof, r, eye, camera: { position: p }, dir } = this; if (!roof.on.value || !roof.map.value) { this.open = 0; return; } if (this.asked || performance.now() - (this.when || 0) < 250) return; this.when = performance.now(); this.asked = 1;
    const a = this.wind.toward; [0, .5, 1, 2].forEach((d, i) => eye[i].copy(p).addScaledVector(dir, d * .6).add(this.to.set(-Math.cos(a) * d * .4, d * .8, Math.sin(a) * d * .4))); r.setRenderTarget(this.dot); r.render(this.ask, this.cam); r.setRenderTarget(null);
    r.readRenderTargetPixelsAsync(this.dot, 0, 0, 1, 1, this.answer).then(() => { this.open = smooth(.4, .9, this.answer[0] / 255); this.asked = 0; }, () => { this.open = this.asked = 0; });
  }
  // On top of the finished picture. While the game stands still and the camera goes elsewhere (photo mode) there are none
  draw() {
    if (!this.on) return; const { r, drops: { list }, finish, at, how, g } = this, auto = r.autoClear, shadow = r.shadowMap.autoUpdate; r.autoClear = r.shadowMap.autoUpdate = false; if (this.sky.rain > .05) this.look(); const n = this.camera.position.distanceToSquared(this.was) > 4 ? 0 : Math.min(MOST, list.length);
    if (n) {
      for (let i = 0; i < n; i++) { const d = list[i]; at.setXYZW(i, d.x, d.y, d.r * (1 - .2 * d.age / d.last), d.tall); how.setXY(i, .86 * smooth(0, .06, d.age) * (1 - smooth(.55, 1, d.age / d.last)), d.seed); } at.needsUpdate = how.needsUpdate = true; g.instanceCount = n;
      this.full.value = finish.main.texture; this.u.uWide.value = this.camera.aspect; r.setRenderTarget(this.small); r.render(this.less, this.cam); r.setRenderTarget(null); r.render(this.scene, this.cam);
    } r.autoClear = auto; r.shadowMap.autoUpdate = shadow;
  }
}
