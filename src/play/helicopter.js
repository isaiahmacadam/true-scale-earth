// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The helicopter you can fly: its shape from world/helicopter.js, with a turning rotor, lights, a cockpit and the wind it makes.
// Forward is +x, up +y, right +z; the origin is under the mast, at the bottom of the floats. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { guardSheet } from '../world/small.js';
import { Kit, kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { U } from '../core/shared.js';
import { Wake } from '../world/wake.js';
import { clearGlass } from '../world/site.js';
import { Craft, Screen, afar, cast, lamps, shade } from './aircraft.js';
import { headset, rim } from '../world/floatplane.js'; import { FAN, MAST, PANEL, REACH, SLATE, body, engine, fan, floats, helicopter, hub, rotor, saloon, tail } from '../world/helicopter.js';

const DARK = { c: '#17191b', r: .7 }, ALLOY = { c: '#c3c8ca', r: .3, m: .75 }, PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// a place on the face of the panel: metres up and to the right of its middle, and out from it
const face = (up, z, out = 0) => { const c = Math.cos(PANEL.tilt), s = Math.sin(PANEL.tilt), d = -.08 - out; return [PANEL.x + d * c - up * s, PANEL.y + d * s + up * c, z]; };
function cabin() {                                      // what there is to fly it with, seen from the seat and through the glass
  const k = headset(new Kit(), 1.40, 2.35, 0), dial = (u, z, r, a) => { rim(k, r, .005, face(u, z, .002), PANEL.tilt).box(.004, r * .85, .006, { c: '#f2f4f2', r: .6, glow: .4 }, ...face(u + Math.cos(a) * r * .34, z + Math.sin(a) * r * .34, .004), a, 0, PANEL.tilt); };
  for (const [u, z, a] of [[.13, 0, .6], [.13, -.13, 2.4], [0, 0, -2.2], [0, -.13, 1.5], [-.13, 0, .2], [-.13, -.13, -1.1]]) dial(u, z, .052, a); for (let i = 0; i < 8; i++) k.box(.02, .035, .012, ALLOY, ...face(-.18, .16 + i * .055, .012), 0, 0, PANEL.tilt);
  k.box(.07, .07, .09, DARK, 2.34, 1.63, 0).box(.004, .04, .065, { c: '#e9e6da', r: .6, glow: .3 }, 2.288, 1.632, 0); for (const s of [1, -1]) k.box(.03, .12, .10, ALLOY, 2.28, .99, .38 + s * .14, 0, 0, -.5); return k;       // compass, pedals
}
const stick = () => { const k = new Kit(); k.tube([[0, 0, 0], [-.03, .22, 0], [.05, .40, 0], [.03, .47, 0]], .014, DARK, 8, 6).box(.045, .13, .04, DARK, .03, .50, 0, 0, 0, .12).ball(.012, { c: '#c8372c', r: .4 }, .005, .565, .012, 6); return k.build(); };
const lever = () => { const k = new Kit(); k.rod([0, 0, 0], [.42, .13, 0], .016, DARK, 8).rod([.30, .093, 0], [.44, .136, 0], .024, { c: '#2b2e30', r: .9 }, 10); return k.build(); };

// green on the right, red on the left, white at the tail, a slow red beacon over the engine and a white landing light
const LAMPS = [[-4.96, 2.24, 1.38, '#20ff80', 1], [-4.96, 2.24, -1.38, '#ff2a20', 1], [-7.42, 2.42, 0, '#ffffff', .9], [-1.35, 3.10, 0, '#ff2018', 1.6], [2.33, .73, 0, '#fff2d8', 1.5]];
const OUTLINE = [[3, 0], [2.6, .6], [1.5, .95], [-1, .95], [-2.6, .4], [-4.7, .25], [-4.7, 1.25], [-5.2, 1.25], [-5.2, .2], [-7.4, .2], [-7.4, 0]];
// the cabin windows from outside, with the lights on
const panes = () => { const g = new THREE.BufferGeometry(), v = []; for (const s of [1, -1]) for (const [a, b] of [[-.3, .54], [-1.18, -.64], [.88, 1.54]]) { const q = [[a, 1.76], [b, 1.76], [b, 2.14], [a, 2.14]]; for (const j of [0, 1, 2, 0, 2, 3]) v.push(q[j][0], q[j][1], s * .86); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffc27a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.visible = false; return m; };
// the blades at full speed: a soft disc with a streak behind each blade
function blur() {
  const g = new THREE.BufferGeometry(), p = [], c = [], N = 100; for (let i = 0; i < N; i++) for (const [t, r] of [[i, .6], [i + 1, .6], [i + 1, REACH], [i, .6], [i + 1, REACH], [i, REACH]]) { const a = t / N * PI * 2, u = (t * 5 / N) % 1; p.push(Math.cos(a) * r, r === REACH ? .10 : 0, Math.sin(a) * r); c.push(.11, .13, .15, .20 + .42 * Math.max(0, 1 - u * 2.4) ** 1.5); }
  for (let i = 0; i < N; i++) for (const [t, r] of [[i, 4.45], [i + 1, 4.45], [i + 1, 4.8], [i, 4.45], [i + 1, 4.8], [i, 4.8]]) { const a = t / N * PI * 2; p.push(Math.cos(a) * r, .14, Math.sin(a) * r); c.push(.9, .9, .88, .22); }      // the light bands near the tips make a ring
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 6; m.visible = false; return m;
}

export class Helicopter extends Craft {
  constructor(scene) {
    super(); this.g = new THREE.Group(); this.g.rotation.order = 'YZX'; this.near = new THREE.Group(); this.g.add(this.near); this.stays = true; const mat = kitMaterial({ key: 'plane', std: { side: THREE.DoubleSide } }), mesh = (g, p = this.near) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.onBeforeShadow = guardSheet; p.add(m); return m; };
    this.steps = [() => { const [skin, glass] = body(), whole = new Kit(); for (const k of [skin, engine(), tail(), floats(), saloon(), cabin()]) whole.parts.push(...k.parts); for (const p of hub().parts) { p.translate(0, MAST, 0); whole.parts.push(p); } mesh(whole.build()); this.near.add(this.outside = new THREE.Group()); this.glass = new THREE.Mesh(slim(glass.build()), clearGlass()); this.glass.renderOrder = 3; this.outside.add(this.glass); this.outside.add(this.panes = panes()); }, () => {
      this.rotor = mesh(rotor().build()); this.fan = mesh(fan().build()); this.fan.position.set(FAN[0], FAN[1], 0); this.near.add(this.disc = blur()); for (const o of [this.rotor, this.disc]) o.position.y = MAST; }, () => {
      this.near.add(this.inside = new THREE.Group()); this.inside.visible = false; this.stick = mesh(stick()); this.stick.position.set(1.93, .91, .38); this.lever = mesh(lever()); this.stick.castShadow = this.lever.castShadow = false; this.lever.position.set(1.42, 1.05, .11);
      const s = (this.screen = new Screen(.40, .20)).mesh, c = Math.cos(PANEL.tilt), n = Math.sin(PANEL.tilt); s.position.set(...face(.06, .32, .012)); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-n, c, 0), new THREE.Vector3(-c, -n, 0))); this.inside.add(s); }];
    this.near.add(this.lamps = lamps(LAMPS)); this.far = afar(helicopter(), SLATE); this.g.add(this.far); this.wake = new Wake(scene, [[0, 1.15, 2.4], [0, -1.15, 2.4]]); this.spin = 0; this.angle = 0; this.t = 0; this.due = 0; scene.add(this.g, this.shade = shade(OUTLINE));
  }
  moor(at, z) { const { x, y, a, wet } = at; this.at = at; this.still = !wet; this.z = z; this.pose({ x, y, z, a, v: 0, lean: 0, pitch: 0, fl: null }, 0); }

  // The rotor takes its time to start and to stop. Fast enough, the eye sees a disc instead of blades.
  turn(power, dt) {
    this.spin += clamp(power * 40 - this.spin, -7 * dt, 14 * dt); if (!this.whole) return; this.angle = (this.angle + this.spin * dt) % (PI * 2); const fast = this.spin > 17; this.rotor.visible = !fast; this.disc.visible = fast; this.rotor.rotation.y = this.angle; this.disc.rotation.y = this.t * 1.7; this.fan.rotation.z = this.angle * 3; this.rotor.scale.y = 1 - this.spin * .055;      // the blades lift as they turn
  }
  // Air pushed down onto the water: a ring of ruffled water and a mist that blows outwards
  wash(p, dt) {
    const f = p.fl, up = f.wet === null ? 1e9 : p.z - f.wet, k = clamp(1.15 - up / 15, 0, 1) * clamp(f.power * 2 - 1, 0, 1), w = this.wake.ripples; if (k <= .02 || !dt) return; const R = REACH * (1.05 + up * .06);
    if (w) for (this.gusts = Math.min(15, (this.gusts || 0) + dt * 300); this.gusts >= 1; this.gusts--) { const a = Math.random() * PI * 2, r = R * (.85 + Math.random() * .5), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; w.knock(x, y, .8, (Math.random() - .55) * 1.5 * k); w.churn(x, y, .8, .10 * k); }
    this.due += dt * 130 * k; while (this.due > 1) { this.due--; const a = Math.random() * PI * 2, r = R * (.8 + Math.random() * .5), out = 4 + Math.random() * 6; this.wake.drop(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, f.wet + .15, Math.cos(a) * out + f.vx * .3, Math.sin(a) * out + f.vy * .3, .7 + Math.random() * 1.9); }
  }

  // the lights come on at dusk while somebody is flying; near the ground the landing light joins them
  shine(p) {
    const f = p?.fl, k = f ? clamp((U.uNight.value - .12) * 3, 0, 1) : 0, a = this.lamps.geometry.attributes.on; this.lamps.visible = k > .01; if (!this.whole) return; this.panes.visible = k > .01; if (k <= .01) return; const beat = this.t % 1.4 / 1.4;
    a.array.set([k, k, k * .9, this.first ? 0 : k * Math.max(0, Math.sin(beat * PI * 2)) ** 5, this.first ? 0 : k * this.landing(p)]); a.needsUpdate = true; this.panes.material.opacity = .45 * k;
  }
  landing(p) { return clamp((110 - (p.z - (p.fl?.wet ?? p.sky?.top?.(p.x, p.y) ?? 0))) / 40, 0, 1); }       // 0..1: on while it is low
  // the landing light as it falls on what is ahead: where it is and how strong, and which way it points
  beam(p, at, way) { const low = p.pitch - .34; way.set(Math.cos(p.a) * Math.cos(low), Math.sin(low), -Math.sin(p.a) * Math.cos(low)).normalize(); at.set(p.x + Math.cos(p.a) * 2.4, p.z + .8, -p.y - Math.sin(p.a) * 2.4, 9 * this.landing(p)); }

  // nobody on board: the rotor runs down, and on water it rocks a little
  busy() { return this.aboard || this.spin > .5; }
  rest(dt) { this.t += dt; this.aboard = false; this.turn(0, dt); const k = +!this.still; this.g.rotation.x = Math.sin(this.t * 1.1) * .012 * k; this.g.rotation.z = Math.sin(this.t * 1.4) * .008 * k; const p = this.at?.carry?.(dt); if (p) { this.g.position.set(p.x, p.z, -p.y); this.g.rotation.set(p.lean, p.a, p.pitch, 'YZX'); } this.shade.visible = false; this.shine(null); this.wake.update({ x: 0, y: 0, a: 0, v: 0, fl: null }, dt); }

  pose(p, dt) {
    const g = this.g, f = p.fl; if (this.aboard = !!f) this.detail(true, true); this.t += dt; g.position.set(p.x, p.z, -p.y); g.rotation.set(p.lean, p.a, p.pitch, 'YZX'); if (!f) return;
    this.turn(f.power, dt); const k = Math.min(1, dt * 8), to = (o, a, v) => { o.rotation[a] += (v - o.rotation[a]) * k; }; to(this.stick, 'z', clamp(-f.tipV * .10 - f.tip * .25, -.3, .3)); to(this.stick, 'x', clamp(f.bankV * .10 + f.bank * .2, -.3, .3)); to(this.lever, 'z', (f.gas - .4) * .5);
    this.disc.rotation.z = -clamp(f.tipV * .05, -.05, .05); this.wash(p, dt); this.wake.update(p, dt); cast(this.shade, p); this.shine(p);
  }
  display(kmh, limit, night, p) { if (this.whole && this.inside.visible && p) this.screen.show(kmh, night, p); }
}
