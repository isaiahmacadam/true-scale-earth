// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The motorboat you can steer: its shape from world/motorboat.js, with a helm that moves, somebody at it, lights, and what the hull does
// to the water. Forward is +x, up +y, right +z; the origin floats on the waterline. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Kit, kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { U } from '../core/shared.js';
import { Wake, often } from '../world/wake.js';
import { ride } from '../world/fleet.js';
import { clearGlass } from '../world/site.js';
import { Craft, afar, lamps } from './aircraft.js';
import { COMPASS, ENGINE, GAUGE, GRIP, SEAT, STERN, THROTTLE, WHEEL, card, deck, engine, flank, helm, hull, lid, needle, plain, sheer, throttle, wheel } from '../world/motorboat.js';

const { PI, abs, cos, max, min, random, sin, sqrt } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const NAME = 'Rain Cheque', PORT = 'Vancouver';
const LAMPS = [[2.55, .955, .05, '#20ff80', .55], [2.55, .955, -.05, '#ff2a20', .55], [STERN + .055, 1.475, -.72, '#fff1d6', .7]];

// Everything that is the same on every boat of this kind is made once
let made = null; const parts = () => made ||= {};
const once = (k, f) => parts()[k] ||= f();
let mat = null; const paint = () => mat ||= kitMaterial({ key: 'small', slim: true, std: { side: THREE.DoubleSide } });

// The name on both sides at the back, and across the stern with the home port: strips that follow the hull
function names() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 256; g.fillStyle = '#ece6d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 600 118px Georgia, "Times New Roman", serif'; g.fillText(NAME, 512, 66, 1000); g.font = '600 50px "Figtree Variable", Arial, sans-serif'; g.letterSpacing = '14px'; g.fillText(PORT.toUpperCase(), 512, 196, 1000);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const pos = [], uv = [], idx = [], nor = [], strip = (at, look, n, v0, v1) => { const o = pos.length / 3; for (let i = 0; i <= n; i++) for (const t of [0, 1]) { pos.push(...at(i / n, t)); nor.push(...look); uv.push(i / n, mix(v0, v1, t)); if (i < n && t) { const q = o + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } };
  for (const e of [1, -1]) strip((u, t) => { const x = mix(-1.42, -2.36, e > 0 ? 1 - u : u) , y = mix(.145, .345, t); return [x, y, (flank(x, y) + .004) * e]; }, [0, .1, e], 10, .5, 1);
  strip((u, t) => [STERN - .004, mix(.40, .53, t), mix(-.93, -.33, u)], [-1, 0, 0], 1, .5, 1); strip((u, t) => [STERN - .004, mix(.40, .53, t), mix(.33, .93, u)], [-1, 0, 0], 1, 0, .5);
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(idx);
  return new THREE.Mesh(b, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }));
}

// ---- what the hull does to the water: it presses a hollow, leaves foam, and throws up two sheets of spray -----------------------
const ALONG = 30, ACROSS = 9, white = new THREE.Color();
class Foam extends Wake {
  constructor(scene) {
    super(scene, []); this.spray.material.size = .11; this.spray.material.opacity = .7; const n = (ALONG + 1) * (ACROSS + 1) * 2, g = new THREE.BufferGeometry(), idx = [], at = new Float32Array(n * 3); this.sheet = new Float32Array(n * 3); this.clock = 0; this.much = 0;
    for (let e = 0, o = 0; e < 2; e++) for (let i = 0; i <= ALONG; i++) for (let j = 0; j <= ACROSS; j++, o++) { at.set([i / ALONG, j / ACROSS, e], o * 3); if (i < ALONG && j < ACROSS) idx.push(o, o + 1, o + ACROSS + 1, o + 1, o + ACROSS + 2, o + ACROSS + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(this.sheet, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('at', new THREE.BufferAttribute(at, 3)); g.setIndex(idx);
    this.look = { uClock: { value: 0 }, uMuch: { value: 0 }, uTone: { value: new THREE.Color() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.look, vertexShader: `attribute vec3 at; varying vec3 vAt; varying float vFar; void main(){ vAt = at; vec4 p = modelViewMatrix * vec4(position, 1.); vFar = -p.z; gl_Position = projectionMatrix * p; }`,
      // threads and drops that run along the way the water flies; they tear apart the longer they are in the air
      fragmentShader: `varying vec3 vAt; varying float vFar; uniform float uClock, uMuch; uniform vec3 uTone;
        float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float n(vec2 p){ vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
        void main(){ float s = vAt.x, t = vAt.y; vec2 p = vec2(s * 21. + vAt.z * 31. + n(vec2(t * 3., s * 4.)) * 2., (t - uClock * 1.7) * 6.); float a = n(p * vec2(.35, .3)) * .34 + n(p) * .26 + n(p * vec2(2.7, 3.1) + 7.) * .22 + n(p * vec2(6.3, 8.7)) * .18, tear = .20 + t * .44 + (1. - uMuch) * .16;
          float edge = smoothstep(0., .10, s) * smoothstep(1., .55, s) * smoothstep(1., .8, t), o = smoothstep(tear, tear + .2, a) * edge; if (o < .01) discard; gl_FragColor = vec4(uTone * (.82 + .4 * a), o * mix(.84, .62, t) * smoothstep(0., .25, uMuch) * smoothstep(420., 260., vFar)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; scene.add(this.mesh);
  }
  update(p, dt) {
    const f = p.fl, v = f ? p.v : 0, fast = abs(v), wet = f && !f.free && !(f.load > .5), w = this.ripples, c = cos(p.a), s = sin(p.a), place = (u, o) => [p.x + c * u + s * o, p.y + s * u - c * o]; if (f) this.low = f.wet - .25; this.clock += dt;
    if (wet && w && dt > 0) {
      const pace = often(dt), gone = v * dt, n = clamp(Math.ceil(abs(gone) / .6), 1, 5), deep = .05 + .13 * smooth(.5, 5, fast) - .11 * f.rise; for (let i = 0; i < n; i++) for (const [u, r, k] of fast < 1 ? [[.9, .7, .8], [-.4, .85, 1], [-1.7, .8, 1]] : [[1.3 - .9 * f.rise, .6, .7], [0, .8, 1], [-1.5, .85, 1.1]]) { const [x, y] = place(u - gone * i / n, 0); w.press(x, y, r, deep * k, dt / n); }
      // the arms of the bow wave, and the water behind the propeller
      if (fast > 1.5) for (const e of [1, -1]) { const [x, y] = place(1.0 - 1.1 * f.rise, e * 1.05); w.knock(x, y, .5, pace * min(.55, fast * .05) * max(0, 1 + .4 * f.sway * e)); if (fast > 4) w.churn(x, y, .5, pace * .10 * smooth(4, 9, fast)); }
      const push = abs(f.gas); if (push > .05 || fast > 2) { const [x, y] = place(STERN - .7, 0); w.churn(x, y, .55, pace * clamp(.03 + push * .10 + (fast - 2) * .03, 0, .5)); if (push > .3) w.knock(x, y, .5, pace * .5 * push * sin(this.clock * 19)); }
    }
    const k = this.much += ((wet ? smooth(4.2, 12, v) + f.slam * .5 : 0) - this.much) * min(1, dt * 5), base = this.look; this.mesh.visible = !!f && k > .02; f && (f.slam *= 1 - min(1, dt * 3.5));
    if (this.mesh.visible) {
      base.uClock.value = this.clock % 512; base.uMuch.value = min(1, k); { const S = U.uSunCol.value, l = S.r * .3 + S.g * .6 + S.b * .1; base.uTone.value.copy(S).lerp(white.setRGB(l, l, l), .7).multiplyScalar(.40).add(white.copy(U.uHorizon.value).multiplyScalar(.74)).addScalar(.012 * U.uNight.value); }      // the colour of foam in water.js, whiter in a low sun, as water full of air is
      this.mesh.position.set(p.x, f.wet + .02 + (p.z - f.wet) * .5, -p.y); this.mesh.rotation.y = p.a;
      const from = mix(1.75, .75, f.rise) + p.pitch * -2, P = this.sheet; for (let e = 0, o = 0; e < 2; e++) { const side = e ? -1 : 1, more = clamp(1 + p.lean * side * 2.2, .35, 1.7) * (.4 + .6 * min(1.2, k)), up = (1.2 + 1.9 * k) * sqrt(more), out = (1.7 + 2.0 * k) * more; for (let i = 0; i <= ALONG; i++) { const q = i / ALONG, x0 = from - q * 1.9, z0 = flank(x0, .06) - .02, vz = up * (1 - .5 * q) * (.88 + .12 * sin(q * 23 + this.clock * 3)), T = vz / 4.905 + .03; for (let j = 0; j <= ACROSS; j++, o++) { const t = j / ACROSS * T; P[o * 3] = x0 - v * .5 * t; P[o * 3 + 1] = vz * t - 4.905 * t * t; P[o * 3 + 2] = (z0 + out * t * (1 - .25 * t / T)) * side; } } }
      this.mesh.geometry.attributes.position.needsUpdate = true;
      this.due += dt * 420 * min(1.3, k); while (this.due > 1) { this.due--; const e = random() < .5 ? 1 : -1, x0 = from - random() * 1.7, a = clamp(1 + p.lean * e * 2, .3, 1.7), [x, y] = place(x0, e * flank(x0, .1)), out = e * (1.2 + random() * 2.4) * (.5 + .7 * k) * a, on = v * (.45 + random() * .3); this.drop(x, y, f.wet + .10, c * on + s * out, s * on - c * out, (1.2 + random() * 2.2) * (.5 + .7 * k)); }
    }
    this.fall(dt); if (this.mesh.visible) this.spray.material.color.copy(base.uTone.value);
  }
}

// SIMPLE: m, from here on it is simple. How strong the lens is, as in the camera's matrix: 1 / tan(half the angle up and down). On foot it is 64 degrees. Below 48 go long lenses of the photo mode and of films, the tour behind the title (38), and very wide screens (37 at 32:9)
const SIMPLE = 120, FOOT = 1 / Math.tan(32 * PI / 180), LONG = 1 / Math.tan(24 * PI / 180);
const v3 = (...a) => new THREE.Vector3(...a), turn = new THREE.Quaternion(), basis = new THREE.Matrix4(), S = v3(), W = v3(), D = v3(), ax = v3(), ay = v3(), az = v3();
export class Motorboat extends Craft {
  constructor(scene) {
    super(); this.g = new THREE.Group(); this.g.rotation.order = 'YZX'; this.near = new THREE.Group(); this.g.add(this.near); this.stays = true; this.t = 0; this.first = false; this.bob = new Float32Array(6); this.sky = null; this.kmh = 0;
    // It is drawn before the sea, and the sheet over its opening right after it: where that lies, no water can be drawn into the boat
    const mesh = (geo, p = this.near) => { const m = new THREE.Mesh(slim(geo), paint()); m.castShadow = m.receiveShadow = true; m.renderOrder = -2; p.add(m); return m; }; this.mesh = mesh;
    this.steps = [() => { const [all, glass] = once('body', () => { const k = new Kit(), g = new Kit(); hull(k); deck(k); helm(k, g); return [k.build(), g.build()]; }); mesh(all); const m = new THREE.Mesh(slim(glass), clearGlass()); m.renderOrder = 3; this.near.add(m); }, () => {
      this.motor = mesh(once('engine', () => engine().build())); this.motor.position.set(...ENGINE); const at = (o, p, tilt) => { const h = new THREE.Group(); h.position.set(...p); h.rotation.z = PI / 2 - tilt; h.add(o); this.near.add(h); return o; };
      this.wheel = at(mesh(once('wheel', () => wheel().build())), WHEEL.at, WHEEL.tilt); this.hand = at(mesh(once('needle', () => needle().build())), GAUGE.at, GAUGE.tilt); this.lever = mesh(once('lever', () => throttle().build())); this.lever.position.set(...THROTTLE.at); this.card = mesh(once('card', () => card().build())); this.card.position.set(...COMPASS); for (const o of [this.hand, this.card]) o.castShadow = false; this.near.add(this.sign = once('names', names).clone());
      const m = new THREE.Mesh(once('lid', lid), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = -1; this.near.add(m); }];
    this.outside = new THREE.Group(); this.inside = new THREE.Group(); this.crew = new THREE.Group(); this.crew.visible = false; this.crew.add(this.outside); this.near.add(this.crew, this.inside); this.near.add(this.lamps = lamps(LAMPS)); this.far = afar(once('plain', plain), '#ffffff'); this.far.renderOrder = -2; const l = new THREE.Mesh(once('lid', lid), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); l.renderOrder = -1; this.far.add(l); this.g.add(this.far); this.wake = new Foam(scene); scene.add(this.g);
  }
  // somebody takes the helm: the body comes from the shapes of the people in the city, once it is needed for the first time
  async man() {
    if (this.manned) return; this.manned = true; const [{ body, unpack }, m] = await Promise.all([import('../world/bodies.js'), import('../world/skipper.js')]); if (!made.sitter) { await unpack(); made.sitter = m.sitter(body); }
    this.arms = m; const b = this.mesh(made.sitter, this.outside); this.hip = [SEAT[0] + .012, .755, SEAT[1]]; b.position.set(...this.hip); this.limbs = [1, -1].map((side) => ({ side, top: this.mesh(once('upper', () => m.upper().build()), this.outside), low: this.mesh(once('forearm', () => m.forearm().build()), this.crew), hand: this.mesh(once('hand' + side, () => m.hand(side, side > 0 ? .0148 : .0158).build()), this.crew) }));
  }
  moor({ x, y, a, dry, pitch = 0, lean = 0 }, z) { this.at = { x, y, a, z, dry }; this.g.visible = true; this.g.position.set(x, z, -y); this.g.rotation.set(dry ? lean : 0, a, dry ? pitch : 0, 'YZX'); }

  // Once a picture, also while everything stands still for a photo. With nobody on board its simple shape looks the same from 120 m on, and takes 14 drawing orders less.
  // A long lens brings it closer: there it keeps its windshield and rails until it is as small on the screen as it is from 120 m on foot
  look(camera) { if (this.crew.visible) return; const k = camera.projectionMatrix.elements[5]; this.detail(camera.position.distanceTo(this.g.position) < SIMPLE * (k > LONG ? k / FOOT : 1)); }

  // nobody on board: it lies on its lines and goes with the waves
  rest(dt) {
    this.t += dt; const near = U.uEye.value.distanceTo(this.g.position); if (near < 40) this.man(); this.crew.visible = false; this.wake.update({ x: 0, y: 0, a: 0, v: 0, lean: 0, fl: null }, dt); this.shine(false); const q = this.at; if (!q || q.dry || !this.sky || near > 400) return; const c = cos(q.a), s = sin(q.a), wave = (u, o) => this.sky.wave(q.x + c * u + s * o, q.y + s * u - c * o);
    ride(this.bob, 0, dt, wave(1.9, 0), wave(-2, 0), wave(0, -.9), wave(0, .9), 5.5, 2.1, this.t, .37); this.g.position.y = q.z + this.bob[0]; this.g.rotation.set(this.bob[4], q.a, this.bob[2], 'YZX');
  }

  // The left hand holds the wheel, the right one the lever
  arm(f) {
    if (!this.limbs) return; const m = this.arms;
    for (const l of this.limbs) {
      const left = l.side > 0, i = left ? 0 : 1; if (this.first) S.set(-.33, 1.24, SEAT[1] + (left ? -.20 : .20)); else S.set(this.hip[0] + m.SHOULDER[i][0], this.hip[1] + m.SHOULDER[i][1], this.hip[2] + m.SHOULDER[i][2]);
      if (left) { const a = 1.02 - clamp(this.wheel.rotation.y * -.6, -.55, .55), r = WHEEL.r, u = PI / 2 - WHEEL.tilt, out = (x, y, z) => ax.set(x * cos(u) - y * sin(u), x * sin(u) + y * cos(u), z); W.copy(out(cos(a) * r, 0, -sin(a) * r)).add(ay.set(...WHEEL.at)); ay.copy(out(cos(a), 0, -sin(a))); az.copy(out(sin(a), 0, cos(a))); } else { const u = this.lever.rotation.z; W.set(THROTTLE.at[0] + cos(u) * GRIP[0] - sin(u) * GRIP[1], THROTTLE.at[1] + sin(u) * GRIP[0] + cos(u) * GRIP[1], THROTTLE.at[2]); ay.set(0, 1, 0); az.set(0, 0, 1); }
      // the hand turns around the bar until the wrist points back to the elbow
      D.set(-.25, -1, left ? -.55 : .5); ax.crossVectors(ay, az); const to = S.clone().sub(W).addScaledVector(D, .34), want = Math.atan2(to.dot(ay), -to.dot(ax)); turn.setFromAxisAngle(az, clamp(left ? -want : -want, -1.5, .9)); ay.applyQuaternion(turn); ax.crossVectors(ay, az); l.hand.position.copy(W); l.hand.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, az));
      W.addScaledVector(ax, m.WRIST[0] - .03).addScaledVector(ay, m.WRIST[1] - .004); m.bend(l.top, l.low, S, W, D);
    }
  }
  shine(on) { const k = on ? clamp((U.uNight.value - .12) * 3, 0, 1) : 0, a = this.lamps.geometry.attributes.on; if (!(this.lamps.visible = k > .01)) return; a.array.set([k, k, this.first ? 0 : k]); a.needsUpdate = true; }
  // a lamp at the bow for the dark, as weak as a flashlight: where it is and which way it points
  beam(p, at, way) { way.set(cos(p.a), -.13, -sin(p.a)).normalize(); at.set(p.x + cos(p.a) * 2.7, p.z + 1.0, -p.y - sin(p.a) * 2.7, 1.5); }

  pose(p, dt) {
    const g = this.g, f = p.fl; g.position.set(p.x, p.z, -p.y); g.rotation.set(p.lean, p.a, p.pitch, 'YZX'); if (!f) return; this.t += dt; this.detail(true, true); this.man(); this.crew.visible = true;
    this.wheel.rotation.y = -f.helm * 1.35; this.motor.rotation.y = -f.helm * .52; this.motor.rotation.z = -.02 + .05 * f.rise; this.lever.rotation.z = .10 - f.gas * .52; this.card.rotation.y = -p.a; this.kmh += (abs(p.v) * 3.6 - this.kmh) * min(1, dt * 6); this.hand.rotation.y = 2.3 - 4.6 * min(1, this.kmh / 90); this.arm(f); this.wake.update(p, dt); this.shine(true);
  }
  display() {}
}
