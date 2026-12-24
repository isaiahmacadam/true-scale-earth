// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The view for a vehicle that is seen from behind: a camera that trails it softly, or the pilot's own seat. The arrow keys, a
// finger and the right stick turn it by the same rules and to the same limits as the rider's head. It follows a climb or a dive
// only a little and a moment later, so that you see the nose move against the horizon. Only when the path is really steep does it
// come round behind the plane, about half the way, so that you see where a dive leads.
import * as THREE from 'three'; import { Springs } from './springs.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const FAR = [21, 6.4], TILT = -.075;                    // m behind and above, unless the vehicle has its own `far`, and how far the camera looks down

// In a steep turn of the helicopter the pilot's head stays a little more upright than the cabin, so that the horizon keeps calm
export const upright = (lean) => { const over = Math.max(0, Math.abs(lean) - .6); return lean - Math.sign(lean) * .5 * over * over / (over + .25); };

export class Chase {
  constructor(skyline) { this.sky = skyline; this.first = false; this.q = new THREE.Quaternion(); this.l = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.b = new THREE.Euler(0, 0, 0, 'YZX'); this.p = new THREE.Vector3(); this.heave = new Springs(6.5, .85); this.reset(); }
  reset() { this.a = null; this.pull = 1; this.climb = this.steep = 0; this.roll = 0; this.fov = 0; this.heave.rest(); this.late = 0; this.z = null; this.out = false; this.calm = 0; }
  // are we in the seat right now? When the plane is thrown about, the view steps outside and comes back once it is calm again
  get seated() { return this.first && !this.out; }
  update(C, head, r, dt, base) {
    if (r.spec.eyes) return r.spec.eyes(this, C, head, r, dt, base);      // a boat brings its own
    const k = (s) => 1 - Math.exp(-dt / s), f = r.fl, lively = head.motion !== 'off', yaw = clamp(head.yaw + head.side, -Math.PI / 3, Math.PI / 3), tip = clamp(head.pitch + head.tip, -1.15, 1.2);
    // a landing or a knock is one soft dip of the camera and no more. On the ground and on the water it lets the plane move over the bumps and the waves, and follows them a moment later
    if (r.landed) { if (lively) this.heave.knock(-Math.min(1.1, r.landed * .4)); r.landed = 0; } this.heave.step(dt); const jump = this.z === null || Math.abs(r.z - this.z) > 1 ? 0 : r.z - this.z; this.z = r.z; if (f && !f.up && !f.body) this.late = clamp(this.late - jump, -.5, .5); this.late *= 1 - k(.3); const eye = r.z + this.heave.up + this.late;
    const way = f?.body ? f.face ?? r.a : r.a, tumble = !!f?.body; this.a = this.a === null || (!tumble && !this.wild && Math.abs(wrap(way - this.a)) > 1.6) ? way : wrap(this.a + wrap(way - this.a) * k(tumble ? .9 : .34)); this.wild = tumble || (this.wild && Math.abs(wrap(way - this.a)) > .3); const steep = clamp((f?.vz || 0) / Math.max(r.v, 20), -.5, .5); this.climb += (steep - this.climb) * k(.9); const path = f?.steep ? Math.asin(clamp(f.vz / Math.max(r.v, 12), -1, 1)) : 0, over = Math.sign(path) * Math.max(0, Math.abs(path) - .4) * (lively ? .62 : .45); this.steep += (over - this.steep) * k(.7); this.roll += ((lively ? clamp(r.lean, -1.1, 1.1) * .22 : 0) - this.roll) * k(.25);
    if (this.first) { const B = f?.body, wild = B && (Math.hypot(...B.w) > 1.3 || B.U[2] < .6 || Math.abs(B.F[2]) > .6); this.calm = wild ? 0 : this.calm + dt; if (wild && !this.out) { this.out = true; this.pull = .2; this.a = way; } else if (this.out && this.calm > 1.2 && this.pull < .3) { this.out = false; this.pull = 1; } }
    if (this.seated) {
      const [ahead, up, side] = r.spec.seat; this.q.setFromEuler(this.b.set(r.lean, r.a, r.pitch)); this.p.set(ahead, up + .12, side).applyQuaternion(this.q); C.position.set(r.x + this.p.x, r.z + this.p.y + (this.heave.up + this.late) * .12, -r.y + this.p.z);
      if (f?.heli) this.q.setFromEuler(this.b.set(upright(r.lean), r.a, r.pitch)); C.quaternion.copy(this.q).multiply(this.l.setFromEuler(this.e.set(tip - (r.spec.gaze ?? .09), yaw - Math.PI / 2, 0)));
    } else {
      // looking to a side swings the camera round the plane, so that it stays in the picture
      const a = this.a + yaw, [back, up] = r.spec.far || FAR, down = TILT + this.climb * .22, dist = back + clamp((r.v - 30) * .07, 0, 5), high = up - this.climb * 5 - clamp(tip, -.6, .5) * 9, cs = Math.cos(this.steep), sn = Math.sin(this.steep), far = dist * cs + high * sn, lift = high * cs - dist * sn; let want = 1;
      for (let t = 1; t > .3; t -= .1) { const x = r.x - Math.cos(a) * far * t, y = r.y - Math.sin(a) * far * t; if (this.sky.top(x, y) + 1 > r.z + 2 + lift * t) want = t - .12; } const home = this.out && this.calm > 1.2; if (home) want = .1; this.pull += (want - this.pull) * k(home ? .35 : want < this.pull ? .08 : .6);
      const d = far * this.pull, x = r.x - Math.cos(a) * d, y = r.y - Math.sin(a) * d, z = Math.max(eye + 2 + lift * this.pull, (this.sky.water(x, y) ?? this.sky.sea) + 1.3); C.position.set(x, z, -y); C.rotation.set(clamp(down + this.steep * .8 + tip * .82, -1.3, 1.25), a - Math.PI / 2, -this.roll, 'YXZ');
    }
    this.fov += ((lively ? clamp((r.v - 32) * .2, 0, 15) : 0) - this.fov) * k(.5); const w = base + this.fov - (this.seated ? 0 : 4); if (Math.abs(C.fov - w) > .02) { C.fov = w; C.updateProjectionMatrix(); }
  }
}
