// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Read first what went wrong before: docs/COMMON_FAULTS.md#things-that-move-and-things-seen-near-and-far
// TEMPLATE: a kick bike. A new vehicle that players ride always needs the maintainer's yes first, so ask in an issue.
// 1. `spec` goes into VEHICLES in src/play/vehicles.js: only real, published numbers, in SI units. The physics needs nothing else.
// 2. The model goes into src/play/<name>.js, and one line in src/main.js puts it into the Garage.
// 3. Its size and speed limits go under "rideable" in tools/classes.json.
import * as THREE from 'three';
import { Kit, kitMaterial } from '../src/world/kit.js';

export const spec = {
  label: 'Kick bike', mass: 87, cda: .6, crr: .007, wheelbase: 1.2, wheel: .3,       // kg with rider, m² of drag, rolling resistance, m, m
  push: 120, boostPush: { 60: 200, 100: 300 }, power: { 30: 250, 45: 500, 60: 1200, 100: 6000 },   // N, and W for each speed mode
  brake: .5, grip: .7, wetGrip: .65, hop: .4, reverse: 1.3, eye: [1.7, -.4],         // share of weight, m, m/s, m
};

const frame = { c: '#c9772b', r: .4, m: .2 }, rubber = { c: '#141516', r: .9 };

export class KickBike {
  constructor(scene) {                                 // forward is +x, the origin is on the ground
    this.g = new THREE.Group(); this.mat = kitMaterial({ key: 'bike' }); this.wheels = [];
    this.part(new Kit().rod([-.3, .16, 0], [.3, .16, 0], .05, frame).rod([.3, .16, 0], [.52, .95, 0], .03, frame).rod([.5, .98, -.27], [.5, .98, .27], .015, rubber).build());
    for (const x of [-.6, .6]) { const w = this.part(new Kit().torus(.28, .02, rubber).build()); w.position.set(x, .3, 0); this.wheels.push(w); }
    scene.add(this.g);
  }
  part(shape) { const m = new THREE.Mesh(shape, this.mat); m.castShadow = m.receiveShadow = true; this.g.add(m); return m; }
  display() {}                                         // speed and limit, for vehicles with a screen
  // called on every frame with the rider's place, heading, lean and speed
  pose(p, dt) { this.g.position.set(p.x, p.z, -p.y); this.g.rotation.set(p.lean, p.a, p.pitch, 'YZX'); for (const w of this.wheels) w.rotation.z -= p.v * dt / spec.wheel; }
}
