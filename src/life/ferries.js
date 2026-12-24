// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small passenger ferries that go back and forth between their stops by themselves. Where they go belongs to the city: see
// models/false-creek-ferries.js there. They ride on the waves, and close to you they push the water aside, so that moored boats rock.
import * as THREE from 'three';
import { kitMaterial } from '../world/kit.js';
import { littleFerry } from '../world/boats.js';
import { ride, stand } from '../world/fleet.js';
import { swell } from '../world/swell.js';
import { Way } from './air.js';

const CRUISE = 3.1, WAIT = 22, EASE = 26, SEEN = 1400;    // m/s (6 knots), s at a stop, m to get up to speed, m
const CLOSE = 120, SIZE = [7.4, 2.84];

export class Ferries {
  // plan: [{ stops: [way, way, ...], tone, at: where it starts, 0 to 1 }], each way a list of [east, north] that begins where the last one ends
  constructor(plan, sea) {
    this.group = new THREE.Group(); this.sea = sea; this.t = 0; const mat = kitMaterial(), n = plan.length; this.draw = [false, true].map((low) => { const g = littleFerry(low); g.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); const m = new THREE.InstancedMesh(g, mat, n); m.count = 0; m.castShadow = !low; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m; });
    this.boats = plan.map(({ stops, tone, at = 0 }, k) => {
      const legs = [...stops, ...[...stops].reverse().map((w) => [...w].reverse())].map((w) => new Way(w, 6)), c = new THREE.Color(tone);
      const boat = { legs, tone: [c.r, c.g, c.b, 1], leg: 0, s: 0, rest: 0, x: 0, y: 0, a: null, v: 0, state: new Float32Array(6), seed: k * .37 }; let go = at * legs.reduce((n, l) => n + l.length, 0); while (go > legs[boat.leg].length) go -= legs[boat.leg++].length; boat.s = go; return boat;
    });
  }
  update(dt, w = {}) {
    this.t += dt; const wave = (x, y) => swell(x, y) + (w.ripples?.height(x, y) ?? 0); for (const m of this.draw) m.count = 0;
    for (const b of this.boats) {
      const way = b.legs[b.leg]; let speed = 0;
      if (b.rest > 0) { b.rest -= dt; if (b.rest <= 0) { b.leg = (b.leg + 1) % b.legs.length; b.s = 0; } }
      else { speed = CRUISE * Math.min(1, .12 + b.s / EASE, .12 + (way.length - b.s) / EASE); b.s += speed * dt; if (b.s >= way.length) { b.s = way.length; b.rest = WAIT; } }
      const now = b.legs[b.leg], p = now.pose(b.s, 5), want = p.a, off = b.a === null ? 0 : Math.atan2(Math.sin(want - b.a), Math.cos(want - b.a)); b.a = b.a === null ? want : b.a + off * Math.min(1, dt * .7); b.x = p.x; b.y = p.y; b.v = speed; w.afloat?.push([b.x, b.y, this.sea, speed]);       // it turns on the spot at a stop, as they do
      const d = Math.hypot(b.x - (w.x ?? 1e9), b.y - (w.y ?? 0)), low = d > CLOSE; if (d > SEEN) continue;
      const c = Math.cos(b.a), s = Math.sin(b.a), [L, B] = SIZE, u = L * .42, v = B * .45;
      if (d < 70 && w.ripples && speed > .4) { const k = speed / CRUISE; w.ripples.follow(w.x, w.y); w.ripples.press(b.x + c * 2.4, b.y + s * 2.4, 1.1, .16 * k, dt); w.ripples.press(b.x - c * 1.5, b.y - s * 1.5, 1.3, .12 * k, dt); w.ripples.churn(b.x - c * 3.9, b.y - s * 3.9, .7, dt * 1.6 * k); }
      ride(b.state, 0, dt, swell(b.x + c * u, b.y + s * u), swell(b.x - c * u, b.y - s * u), wave(b.x - s * v * 2, b.y + c * v * 2), wave(b.x + s * v * 2, b.y - c * v * 2), L, B, this.t, b.seed);
      const m = this.draw[+low], tone = m.geometry.attributes.tone; tone.array.set(b.tone, m.count * 4); tone.needsUpdate = true; stand(m.instanceMatrix.array, m.count++ * 16, b.x, b.y, this.sea + b.state[0], b.a, b.state[2] + .012 * speed / CRUISE, b.state[4], 1, 1, 1); m.instanceMatrix.needsUpdate = true;
    }
    for (const m of this.draw) m.visible = m.count > 0;
  }
}
