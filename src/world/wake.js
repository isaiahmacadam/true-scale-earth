// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What a hull does to the water: it presses it down, so that bow waves and a wake run out from it, it leaves foam, and at speed
// it throws up spray. The waves and the foam live in ripples.js, the drops are here. Nothing is left in the air: spray stops the
// moment the hull lifts off.
import * as THREE from 'three';
import { U } from '../core/shared.js'; import { splatter } from './splash.js';

const DROPS = 420, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function dot() { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }

// Waves and foam that are added in every picture, as a share of what one of 60 a second adds: so they look the same at any speed of the
// computer, and in films, which take many small steps
export const often = (dt) => Math.min(dt * 60, 3);

export class Wake {
  // hulls: [middle ahead, to the right, half the length] of each, most: drops in the air at once
  constructor(scene, hulls, most = DROPS) {
    this.hulls = hulls; this.ripples = null; const g = new THREE.BufferGeometry(); this.pos = new Float32Array(most * 3).fill(-1e4); this.vel = new Float32Array(most * 3); this.age = new Float32Array(most).fill(9); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); this.next = 0; this.due = 0; this.low = -1e4;
    this.spray = new THREE.Points(g, new THREE.PointsMaterial({ size: .55, map: dot(), transparent: true, opacity: .5, depthWrite: false })); this.spray.frustumCulled = false; this.spray.renderOrder = 7; this.spray.visible = false; scene.add(this.spray);
  }
  // one drop: from a place, with a speed, both x east, y north, z up
  drop(x, y, z, vx, vy, vz) { const i = this.next = (this.next + 1) % this.age.length; this.pos.set([x, z, -y], i * 3); this.vel.set([vx, vz, -vy], i * 3); this.age[i] = 0; }
  // a hit on the water at a point: a crown of drops, a hole that closes again, and rings
  burst(x, y, z, hard, vx = 0, vy = 0) {
    splatter(x, y, z + .5, hard);
    const k = clamp(hard, 0, 1), n = Math.round(16 + 110 * k); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = .4 + Math.random() * (.6 + k), out = (1.5 + 5 * k) * (.4 + Math.random()); this.drop(x + Math.cos(a) * r, y + Math.sin(a) * r, z + .1, vx * .45 * Math.random() + Math.cos(a) * out, vy * .45 * Math.random() + Math.sin(a) * out, (2 + 8 * k) * (.35 + Math.random() * .65)); }
    const w = this.ripples; if (!w) return; w.knock(x, y, .9 + k, -1.2 - 5 * k); w.churn(x, y, 1.2 + 2 * k, .5 + .5 * k);
  }
  update(r, dt) {
    const f = r.fl, wet = f && !f.up && !f.ground && !f.body && f.wet !== null, c = Math.cos(r.a), s = Math.sin(r.a), v = Math.abs(r.v), w = this.ripples;
    if (f && f.wet !== null) this.low = f.wet - .3;
    if (wet && w && dt > 0) {
      // The faster it goes, the less time the hull has to push the water, and the more it cuts it into foam. At speed the steps between two pictures are filled in.
      const pace = often(dt), gone = r.v * dt, n = clamp(Math.ceil(Math.abs(gone) / .7), 1, 5), rise = clamp((v - 7) / 9, 0, 1), deep = .08 + .3 * clamp(v / 7, 0, 1) - .14 * rise;
      for (const [p, o, half] of this.hulls) for (let i = 0; i < n; i++) for (const q of v < 1 ? [0] : [half * .7, -half * .2, -half * .8]) { const d = p + (v < 1 ? 0 : q) - gone * i / n, x = r.x + c * d + s * o, y = r.y + s * d - c * o; w.press(x, y, .75, deep, dt / n); if (v > 8 && q < 0) w.knock(x, y, .7, -.8 * pace * Math.min(1, v / 14) / n); if (v > 2.5 && q < -half * .5) w.churn(x, y, .55, pace * clamp((v - 2) / 12, .04, .55) / n); }
    }
    if (wet && v > 5) { this.due += dt * 150 * Math.min(1, (v - 4) / 9) * (v > 24 ? .7 : 1); while (this.due > 1) { this.due--; const [mid, o] = this.hulls[this.next % this.hulls.length], side = Math.random() < .5 ? 1 : -1, p = mid + 1.2 - Math.random() * 1.6 - clamp((v - 12) / 20, 0, 1) * 1.4, u = o + side * .42, out = side * (1.4 + Math.random() * 2.2) * Math.min(1.5, v / 12), on = v * (.55 + Math.random() * .3); this.drop(r.x + c * p + s * u, r.y + s * p - c * u, r.z + .1, c * on + s * out, s * on - c * out, (1.2 + Math.random() * 2.4) * Math.min(1.6, v / 11)); } } else this.due = 0; this.fall(dt);
  }
  // the drops in the air
  fall(dt) {
    this.spray.material.color.copy(U.uHorizon.value).multiplyScalar(.9).addScalar(.10 * (1 - U.uNight.value)); let live = 0; for (let i = 0; i < this.age.length; i++) { if (this.age[i] > 1.8 || (this.age[i] > .2 && this.pos[i * 3 + 1] < this.low)) { this.age[i] = 9; this.pos[i * 3 + 1] = -1e4; continue; } live++; this.age[i] += dt; this.vel[i * 3 + 1] -= 9.81 * dt; const drag = 1 - Math.min(1, dt * 1.8); this.vel[i * 3] *= drag; this.vel[i * 3 + 2] *= drag; for (let q = 0; q < 3; q++) this.pos[i * 3 + q] += this.vel[i * 3 + q] * dt; }
    this.spray.visible = live > 0; if (live) this.spray.geometry.attributes.position.needsUpdate = true;
  }
}
