// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seaplane you can fly: its shape from world/floatplane.js, with moving parts, lights, a cockpit and a wake. Forward is +x,
// up +y, right +z; the origin floats on the waterline under the wing.
import * as THREE from 'three';
import { guardSheet } from '../world/small.js';
import { Kit, kitMaterial } from '../world/kit.js';
import { slim } from '../world/slim.js';
import { U } from '../core/shared.js';
import { Wake } from '../world/wake.js';
import { fin, wing } from '../world/airframe.js';
import { Craft, Screen, afar, cast, coats, lamps, shade } from './aircraft.js';
import { ALLOY, COAT, DARK, INK, WHITE, cowling, floatplane, floats, fuselage, headset, propeller, rim, saloon, wingAt, wings } from '../world/floatplane.js';
import { clearGlass } from '../world/site.js';

const LINER = { c: '#c9c6be', r: .9 }, PANEL = { x: 2.0, y: 2.08, tilt: .15 };      // the panel in saloon(): its middle and how far it leans back
// a place on the face of the panel: metres up and to the right of its middle, and out from it
const face = (up, z, out = 0) => { const c = Math.cos(PANEL.tilt), s = Math.sin(PANEL.tilt), d = -.11 - out; return [PANEL.x + d * c - up * s, PANEL.y + d * s + up * c, z]; };
function cabin() {                                      // what there is to fly it with, seen from the seat and through the glass
  const k = headset(new Kit(), 1.10, 2.965, 0), dial = (u, z, r) => rim(k.cyl(r, r, .012, 26, DARK, ...face(u, z, .004), 0, 0, Math.PI / 2 + PANEL.tilt), r, .006, face(u, z, .010), PANEL.tilt), tick = (u, z, a, l, w, c) => k.box(.004, l, w, c, ...face(u + Math.cos(a) * l * .4, z + Math.sin(a) * l * .4, .016), a, 0, PANEL.tilt);
  for (const [u, z, a] of [[.12, .0, .6], [.12, .13, 2.4], [.12, .26, -1.1], [-.02, .0, -2.2], [-.02, .13, 1.5], [-.02, .26, .2]]) { dial(u, z, .053); tick(u, z, a, .045, .006, { c: '#f2f4f2', r: .6, glow: .4 }); } dial(.05, .43, .07); tick(.05, .43, 2.0, .06, .007, { c: '#ffb03a', r: .6, glow: .5 });
  for (let i = 0; i < 9; i++) k.box(.02, .035, .012, ALLOY, ...face(-.14, -.05 + i * .055, .012), 0, 0, PANEL.tilt); for (const [z, c] of [[-.05, '#20242a'], [.02, '#c8372c'], [.09, '#d9a520']]) k.rod([1.72, 1.72, z], [1.66, 1.93, z], .008, ALLOY, 6).ball(.024, { c, r: .4 }, 1.655, 1.95, z, 10);      // switches, and the levers for throttle, propeller and fuel
  return k;
}
function around() {                                     // the arm rests, the sun visors and the compass: only from the seat, from outside they would stand in front of the glass
  const k = new Kit(); for (const s of [1, -1]) k.box(.5, .05, .06, LINER, 1.38, 2.34, s * .60).box(.10, .05, .26, LINER, 1.62, 2.99, s * .3, 0, s * .1, -.25); k.box(.07, .08, .09, DARK, 1.98, 2.72, 0).box(.004, .045, .065, { c: '#e9e6da', r: .6, glow: .3 }, 1.928, 2.722, 0).rod([1.98, 2.72, 0], [2.03, 2.84, 0], .008, DARK, 5); return k.build();
}
function yoke() { const k = new Kit(); k.rod([.34, 0, 0], [0, 0, 0], .018, DARK).box(.03, .05, .1, DARK, 0, 0, 0); for (const s of [1, -1]) k.tube([[0, 0, s * .03], [0, -.02, s * .12], [-.01, .04, s * .16], [-.02, .13, s * .15]], .014, DARK, 12, 8); return k.build(); }

// Lights after dark, as every aircraft has them: green on the right wing tip, red on the left, white on the tail, a slow red
// beacon on the roof and a white landing light. [x, y, z, colour, size in metres]
const LAMPS = [[.5, 3.43, 7.96, '#20ff80', 1.1], [.5, 3.43, -7.96, '#ff2a20', 1.1], [-7.32, 2.78, 0, '#ffffff', .9], [-.4, 3.5, 0, '#ff2018', 1.7], [4.08, 1.71, 0, '#fff2d8', 1.5]];
// the cabin windows from outside, with the lights on
const panes = () => { const g = new THREE.BufferGeometry(), v = []; for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const x = .51 - i * .74, z = s * .72, q = [[x - .25, 2.37], [x + .25, 2.37], [x + .25, 2.79], [x - .25, 2.79]]; for (const j of [0, 1, 2, 0, 2, 3]) v.push(q[j][0], q[j][1], z); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffc27a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.visible = false; return m; };

export class Seaplane extends Craft {
  constructor(scene) {
    super(); this.g = new THREE.Group(); this.g.rotation.order = 'YZX'; this.near = new THREE.Group(); this.g.add(this.near); this.stays = true; this.tone = COAT; const mat = kitMaterial({ key: 'plane', std: { side: THREE.DoubleSide } }), mesh = (g, p = this.near) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.onBeforeShadow = guardSheet; p.add(m); return m; };
    let panes_; this.steps = [() => { const [skin, glass] = fuselage(), whole = new Kit(); panes_ = glass; for (const k of [skin, cowling(), wings(), floats(), saloon(), cabin()]) whole.parts.push(...k.parts); mesh(whole.build()); }, () => { this.near.add(this.outside = new THREE.Group()); this.inside = mesh(around()); this.inside.castShadow = false; this.inside.visible = false; this.prop = mesh(propeller().build()); this.prop.position.set(4.18, 2.0, 0);
      this.glass = new THREE.Mesh(slim(panes_.build()), clearGlass()); this.glass.renderOrder = 3; this.outside.add(this.glass);
      this.disc = new THREE.Mesh(new THREE.CircleGeometry(1.23, 40), new THREE.MeshBasicMaterial({ color: '#2b3338', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); this.disc.rotation.y = Math.PI / 2; this.disc.position.set(4.24, 2.0, 0); this.disc.renderOrder = 6; this.near.add(this.disc); }, () => {
      // parts that move: each hangs on its own hinge
      const flap = (rows, s, x, y, z, parent) => { const k = new Kit(); wing(k, rows, s); const h = new THREE.Group(); h.position.set(x, y, z); (parent || this.near).add(h); mesh(k.build(), h); return h; };
      const tail = (a, b, s) => { const p = wingAt(a), q = wingAt(b), hx = p.x - p.c * .74; return flap([a, b].map((z) => { const w = wingAt(z); return [z * s - a * s, (w.x - w.c * .735) - hx, w.y - p.y + .03, w.c * .27, w.t * .42]; }), WHITE, hx, p.y, a * s); }; this.flaps = [1, -1].map((s) => tail(.85, 4.3, s)); this.ailerons = [1, -1].map((s) => tail(4.4, 7.0, s));
      this.elevator = flap([[-2.62, -.09, .01, .36, .05], [0, -.01, 0, .48, .08], [2.62, -.09, .01, .36, .05]], { c: COAT, r: .26 }, -6.2, 2.85, 0); this.rudder = new THREE.Group(); this.rudder.position.set(-6.7, 2.86, 0); this.near.add(this.rudder); { const k = new Kit(); fin(k, [[.02, -.02, .52, .07], [.8, -.02, .46, .075], [1.5, -.02, .40, .06], [1.6, -.06, .30, .03]], INK); mesh(k.build(), this.rudder); }
      this.outside.add(this.panes = panes());
      this.yoke = mesh(yoke()); this.yoke.castShadow = false; this.yoke.position.set(1.66, 2.08, -.36);
      // the pilot's display: speed, height and heading
      const s = (this.screen = new Screen(.44, .22)).mesh; s.position.set(...face(.03, -.32, .012)); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-Math.sin(PANEL.tilt), Math.cos(PANEL.tilt), 0), new THREE.Vector3(-Math.cos(PANEL.tilt), -Math.sin(PANEL.tilt), 0))); this.inside.add(s); }];
    this.near.add(this.lamps = lamps(LAMPS)); this.far = afar(floatplane(), COAT); this.g.add(this.far);
    this.wake = new Wake(scene, [[-.3, 1.42, 3.4], [-.3, -1.42, 3.4]]); this.turn = 0; this.seen = {}; scene.add(this.g); this.shade = shade(OUTLINE); scene.add(this.shade);
  }
  // the coral parts in another colour, for a plane that somebody else keeps at the dock
  paint(tone) { this.worn = tone; this.far.tint(tone); if (!this.whole) return; const c = new THREE.Color(tone); this.coats ||= coats(this.g, COAT); for (const [a, l] of this.coats) { for (const i of l) a.setXYZ(i, c.r, c.g, c.b); a.needsUpdate = true; } }
  made() { this.elevator.rotation.z = .05; if (this.worn) this.paint(this.worn); }
  moor({ x, y, a, ground }, z) { this.still = !!ground; this.pose({ x, y, z, a, v: 0, lean: 0, pitch: .02, fl: null }, 0); }

  // the lights come on at dusk while somebody is flying; near the ground the landing light joins them
  shine(p) {
    const f = p?.fl, k = f ? Math.min(1, Math.max(0, (U.uNight.value - .12) * 3)) : 0, a = this.lamps.geometry.attributes.on; this.lamps.visible = k > .01; if (!this.whole) return; this.panes.visible = k > .01; if (k <= .01) return; const beat = (this.t || 0) % 1.6 / 1.6, low = this.landing(p);
    a.array.set([k, k, k * .9, this.first ? 0 : k * Math.max(0, Math.sin(beat * Math.PI * 2)) ** 5, this.first ? 0 : k * low]); a.needsUpdate = true; this.panes.material.opacity = .5 * k;
  }
  // 0..1: on while the plane is on the water or low
  landing(p) { const z = p.z - (p.fl?.wet ?? p.sky?.top?.(p.x, p.y) ?? 0); return Math.min(1, Math.max(0, (90 - z) / 40)); }

  // the landing light as it falls on what is ahead: where it is and how strong, and which way it points
  beam(p, at, way) { way.set(Math.cos(p.a) * Math.cos(p.pitch), Math.sin(p.pitch) - .16, -Math.sin(p.a) * Math.cos(p.pitch)).normalize(); at.set(p.x + Math.cos(p.a) * 4.2, p.z + 1.6, -p.y - Math.sin(p.a) * 4.2, 9 * this.landing(p)); }

  // nobody on board: it rocks a little at its mooring while the wake fades
  rest(dt) { this.t = (this.t || 0) + dt; this.aboard = false; const g = this.g, k = +!this.still; g.rotation.x = Math.sin(this.t * 1.05) * .012 * k; g.rotation.z = .02 + Math.sin(this.t * 1.35) * .008 * k; if (this.whole) this.disc.material.opacity *= 1 - Math.min(1, dt * 2); this.shine(null); this.wake.update({ x: 0, y: 0, a: 0, v: 0, fl: null }, dt); }

  pose(p, dt) {
    const g = this.g, f = p.fl; if (this.aboard = !!f) this.detail(true, true); g.position.set(p.x, p.z, -p.y); this.t = (this.t || 0) + dt; g.rotation.set(p.lean, p.a, p.pitch, 'YZX'); if (!this.whole) { this.shade.visible = false; return; } const power = f ? f.power : 0; this.turn += dt * (4 + power * 34) * (power > .02); this.prop.rotation.x = this.turn; const blur = Math.min(1, Math.max(0, power * 3 - .15)); this.disc.material.opacity = .16 * blur; this.prop.scale.set(1, 1 - .0 * blur, 1);
    const roll = f ? Math.max(-.4, Math.min(.4, (f.bankV || 0) * .55)) : 0, slow = f && (f.up ? Math.min(1, Math.max(0, 1 - (p.v - 23) / 18)) : power > .5 ? .6 : 0), ease = Math.min(1, dt * 4), to = (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * (dt ? ease : 1); };
    to(this.ailerons[0], 'z', -roll); to(this.ailerons[1], 'z', roll); for (const w of this.flaps) to(w, 'z', .55 * slow); to(this.elevator, 'z', f ? -Math.max(-.3, Math.min(.35, (f.up ? (p.pitch - f.vz / 46) * 1.5 : p.pitch) + Math.abs(p.lean) * .12)) : .05); to(this.rudder, 'y', f ? (f.up ? -p.lean * .25 : (f.tilt || 0) * 1.4) : 0); this.yoke.rotation.x = roll * 1.8;
    this.wake.update(p, dt); cast(this.shade, p); this.shine(p);
  }
  display(kmh, limit, night, p) { if (this.whole && this.inside.visible && p) this.screen.show(kmh, night, p); }
}
// its outline, one half of it
const OUTLINE = [[4.3, .15], [2.3, .6], [1.05, .7], [.9, 7.7], [-.55, 7.7], [-.95, .7], [-5.4, .25], [-5.6, 2.6], [-6.6, 2.6], [-7, 0]];
