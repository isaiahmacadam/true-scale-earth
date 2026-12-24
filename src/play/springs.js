// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What rough ground does to a vehicle, and how softly it is taken. The ground itself is uneven in a fixed place, so whoever
// stands still stands completely still, and whoever goes faster meets the bumps faster until the springs swallow them.
// Nothing here, and nothing else in the game, shakes by the clock: tests/calm.test.js measures that.
const mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t), at = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
// How high the ground stands at a place, about -1 to 1, in soft humps and hollows `long` metres apart
export function uneven(x, y, long) { x /= long; y /= long; const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j); return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); }

// The body of a vehicle on its springs: up in metres, nod and tilt in radians. beat: how quick the springs are, in radians a second
export class Springs {
  constructor(beat = 7, damp = .8) { this.beat = beat; this.damp = damp; this.rest(); }
  rest() { this.up = this.upV = this.nod = this.nodV = this.tilt = this.tiltV = 0; }
  // a knock from outside, in metres a second. One that lasts for a while pushes no harder than its hardest moment
  knock(v) { if (v < 0) this.upV = Math.min(this.upV, v); else this.upV = Math.max(this.upV, v); }
  step(dt, up = 0, nod = 0, tilt = 0) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, w = this.beat, c = 2 * this.damp * w; for (let i = 0; i < n; i++) { this.upV += (w * w * (up - this.up) - c * this.upV) * h; this.nodV += (w * w * (nod - this.nod) - c * this.nodV) * h; this.tiltV += (w * w * (tilt - this.tilt) - c * this.tiltV) * h; this.up += this.upV * h; this.nod += this.nodV * h; this.tilt += this.tiltV * h; } }
}
