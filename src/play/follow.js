// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The view on a gull, from close behind and a little above. It is slow on purpose: the gull may dart, the picture never does. The
// horizon stays level, turns are followed a moment later and never faster than TURN, and with a steady camera nothing else moves.
import { blocked } from './wings.js';
const { cos, sin, min, max, abs, PI } = Math, clamp = (v, a, b) => min(b, max(a, v)), wrap = (a) => Math.atan2(sin(a), cos(a)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const TURN = 1.7, FAR = [2.1, 3.3, 4.3], UP = [.62, .85, .95];      // rad/s; m behind and above it: on its feet, in the air, and fast

export class Follow {
  constructor() { this.reset(); }
  reset() { this.a = null; this.aV = 0; this.z = null; this.pull = 1; this.out = .0; this.tilt = 0; this.fov = 0; }
  update(C, head, r, dt, base) {
    const k = (s) => 1 - Math.exp(-dt / s), f = r.fl, calm = head.motion === 'off', up = f?.up ? 1 : 0, look = clamp(head.yaw + head.side, -PI / 2.6, PI / 2.6), tip = clamp(head.pitch + head.tip, -.9, .9); r.landed = 0;
    // behind the way it flies, eased in and out like something on a spring
    if (this.a === null) { this.a = r.a; this.z = r.z; this.out = up; } const w = calm ? 2.1 : 2.9, off = wrap(r.a - this.a); this.aV += (w * w * off - 2 * w * this.aV) * dt; this.aV = clamp(this.aV, -TURN, TURN); this.a = wrap(this.a + this.aV * dt);
    this.out += ((up ? 1 + smooth(9, 17, r.v) : 0) - this.out) * k(.55); const o = min(1, this.out), q = max(0, this.out - 1), mix = (l) => l[0] + (l[1] - l[0]) * o + (l[2] - l[1]) * q; if (abs(r.z - this.z) > 6) this.z = r.z; this.z += (r.z - this.z) * k(up ? .16 : .1); this.z = clamp(this.z, r.z - .7, r.z + .7);
    this.tilt += ((calm ? 0 : clamp((f?.vz || 0) / max(8, r.v), -.5, .5) * .32) - this.tilt) * k(.7);
    const a = this.a + look, far = mix(FAR) * (1 - max(0, tip) * .25), c = cos(a), s = sin(a), lift = mix(UP) - tip * 1.7, at = (t) => [r.x - c * far * t, r.y - s * far * t]; let want = 1;
    // nearer when a wall is in the way, and never into the ground, the water or the girders of a bridge
    for (let t = .25; t <= 1.01; t += .15) { const [x, y] = at(t); if (blocked(r, x, y, this.z + max(.2, lift * t) - .4, .22)) { want = max(.22, t - .2); break; } } this.pull += (want - this.pull) * k(want < this.pull ? .1 : .7);
    const [x, y] = at(this.pull); let z = this.z + .18 + max(.12, lift * (.35 + .65 * this.pull)); const wet = r.sky.water(x, y), low = max(r.t.surface(x, y, r.z + .7), wet ?? -1e9) + .28; if (low < r.z + 2.2) z = max(z, low); const D = r.sky.deck(x, y); if (D && r.z < D[0]) z = min(z, D[0] - .3);
    C.position.set(x, z, -y); const flat = max(.6, far * this.pull), aim = this.z + .2 + (up ? .25 : .12) - z; C.rotation.set(clamp(Math.atan2(aim, flat + .9) + this.tilt + max(0, tip) * .55, -1.3, 1.1), a - PI / 2, 0, 'YXZ');
    this.fov += ((calm ? 0 : 5 * smooth(9, 17, r.v)) - this.fov) * k(.6); const v = base - 6 + this.fov; if (abs(C.fov - v) > .02) { C.fov = v; C.updateProjectionMatrix(); }
  }
}
