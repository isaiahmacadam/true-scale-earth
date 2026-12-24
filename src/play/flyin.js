// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The opening flight: from high over the water, past the skyline, down behind the rider and into the saddle.
// The path is made from the starting place alone, so it works for any city. Coordinates: x east, y north, z up.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = (t) => t * t * t * (t * (6 * t - 15) + 10), N = 160;
export const SECONDS = 5.8, SHORT = 2.8, NEAR = .6;       // the whole flight, and the short one of somebody who has been here before, which starts this far along

export class FlyIn {
  // sky: heights of the city (world/skyline.js); from: { x, y, z, a }, where the rider waits and looks
  constructor(sky, from, { again = false } = {}) {
    this.t = 0; this.first = again ? NEAR : 0; this.seconds = again ? SHORT : SECONDS; this.rate = 1; this.on = false; this.drift = 0;
    const { x, y, z, a } = from, at = (d, turn) => [x + Math.cos(a + turn) * d, y + Math.sin(a + turn) * d];
    // begin over the side with the most open water and curl round to come down behind the rider
    let turn = Math.PI, best = -1e9; for (let k = -10; k <= 10; k++) { const q = Math.PI + k * .3; let s = -Math.abs(k) * .04; for (let d = 300; d <= 1500; d += 100) if (sky.water(...at(d, q)) !== null) s += .2; if (s > best) { best = s; turn = q; } }
    const P = [[1250, 1, 330], [860, .8, 235], [500, .55, 160], [240, .26, 90], [80, .05, 30], [9, 0, 4]].map(([d, k, up]) => new THREE.Vector3(...at(d, Math.PI + (turn - Math.PI) * k), z + up));
    const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), pts = c.getSpacedPoints(N);
    // stay clear of every roof and treetop on the way, and let the climb over them begin early and end late
    const floor = pts.map((p, i) => { const left = (N - i) / N, room = clamp(left * 90, 3, 26); let top = z; for (const [dx, dy] of [[0, 0], [room, 0], [-room, 0], [0, room], [0, -room]]) top = Math.max(top, sky.top(p.x + dx * (left > .12), p.y + dy * (left > .12))); return left < .05 ? -1e9 : top + room * .7; });
    const h = pts.map((p, i) => { let m = p.z; for (let k = -14; k <= 14; k++) { const f = floor[clamp(i + k, 0, N)]; m = Math.max(m, f - Math.abs(k) * .8 * (f > p.z ? 1 : 0)); } return m; });
    this.p = pts.map((p, i) => { let s = 0, w = 0; for (let k = -6; k <= 6; k++) { const j = clamp(i + k, 0, N), g = 7 - Math.abs(k); s += h[j] * g; w += g; } return [p.x, p.y, i > N - 6 ? p.z : Math.max(p.z, s / w)]; });
    this.aim = [...at(60, 0), z + 26]; this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
  }
  hurry() { this.first = Math.max(this.first, NEAR); this.seconds = Math.min(this.seconds, SHORT); }          // the city further out is still on its way: begin closer
  go() { this.on = true; this.t = 0; }
  skip() { if (this.on) this.rate = 9; }

  // Moves the camera, which the rider's head has just placed where the flight must end. True once it is there.
  update(dt, camera) {
    if (this.on) this.t += dt * this.rate / this.seconds; else this.drift += dt;
    const t = Math.min(1, this.t), s = soft(t), u = this.first + (1 - this.first) * s, f = u * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = this.p[i], b = this.p[i + 1];
    const sway = (1 - s) * Math.sin(this.drift * .11) * 26 * (1 - this.first * .8), dx = Math.cos(this.drift * .07) - 1;
    this.v.set(a[0] + (b[0] - a[0]) * k + sway, a[2] + (b[2] - a[2]) * k, -(a[1] + (b[1] - a[1]) * k) + dx * 14 * (1 - s));
    const land = soft(clamp((u - .82) / .18, 0, 1)); this.w.set(this.aim[0], this.aim[2] * (1 - .5 * u), -this.aim[1]);
    this.q.setFromRotationMatrix(this.m.lookAt(this.v, this.w, this.up)); camera.position.lerpVectors(this.v, camera.position, land); camera.quaternion.slerpQuaternions(this.q, camera.quaternion, land);
    return t >= 1;
  }
}
