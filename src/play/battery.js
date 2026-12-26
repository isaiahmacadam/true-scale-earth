// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The battery of the drone goes by time: 10 minutes at its usual speed and while it hovers, about 7 at full speed. Once it is empty the view is back
// with the player, and it charges by itself for less than a minute. Whoever comes back early keeps what is left, so a short flight costs a short wait or none.
export const LASTS = 600, HURRIED = 420, CHARGE = 45, LOW = .15;      // s it flies at its usual speed and at full speed, s from empty to full on the ground, and the share from which on it says so
const FAST = [14.5, 27.5], WIND = 12, AGAINST = .1, START = .2;        // from which speed on it takes more, and from which on the most, in m/s; the wind in m/s against which it takes that much more; and the share it needs to take off
const clamp = (v) => Math.min(1, Math.max(0, v));

export class Battery {
  constructor(now = () => performance.now() / 1000) { this.now = now; this.kept = 1; this.since = null; this.flat = false; }
  // how full it is, 0 to 1. On the ground it charges all the time, in a pause of the game too
  get left() { return this.since === null ? this.kept : clamp(this.kept + (this.now() - this.since) / CHARGE); }
  begin() { this.kept = this.left; this.since = null; this.flat = false; }
  end() { this.flat = this.kept <= 0; this.since = this.now(); }
  // dt: s in the air, v: m/s east, north and up, breeze: the wind on it, east and north. True once it is empty
  use(dt, v, breeze = [0, 0]) {
    const go = Math.hypot(...v), more = (LASTS / HURRIED - 1) * clamp((go - FAST[0]) / (FAST[1] - FAST[0])), against = go > 1 ? AGAINST * clamp(-(v[0] * breeze[0] + v[1] * breeze[1]) / go / WIND) : 0;
    this.kept = clamp(this.kept - (1 + more) * (1 + against) * dt / LASTS); return this.kept <= 0;
  }
  // seconds until it can take off again: full after it was empty, a little otherwise
  get wait() { return this.since === null ? 0 : Math.max(0, Math.ceil(((this.flat ? 1 : START) - this.left) * CHARGE - 1e-6)); }
}
