// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A passenger ferry that shuttles between two berths by the clock. Both boats of a line leave at the same moment from opposite
// sides and pass each other halfway. Where a boat is follows from the time alone. Nothing here draws anything.
// Distances in metres, times in seconds.
const PULL = .12;                                       // m/s² when leaving and arriving

export class Crossing {
  // line: [[x, y], ...] from one berth to the other; top: m/s; every: seconds from one departure to the next; from, to: hours of service
  constructor({ line, top, every, from, to }) {
    this.p = smooth(line); this.d = [0]; for (let i = 1; i < this.p.length; i++) this.d.push(this.d[i - 1] + Math.hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1]));
    this.length = this.d.at(-1); this.top = top; this.every = every; this.from = from; this.to = to; this.time = this.length / top + top / PULL;
  }
  // The ferries keep their own time, which runs like real time however the clock of the game is set. It only follows when that jumps.
  tick(dt, hour) { const j = this.last === undefined ? 24 : Math.abs(hour - this.last); this.clock = Math.min(j, 24 - j) > .2 || this.clock === undefined ? hour : (this.clock + dt / 3600) % 24; this.last = hour; return this.clock; }
  // how far a boat has come `t` seconds after it left, and how fast it goes
  gone(t) { const { top, time, length } = this, up = top / PULL; if (t <= 0) return [0, 0]; if (t >= time) return [length, 0]; if (t < up) return [PULL * t * t / 2, PULL * t]; if (t > time - up) { const r = time - t; return [length - PULL * r * r / 2, PULL * r]; } return [top * up / 2 + top * (t - up), top]; }
  // boat 0 starts the day at this end of the line, boat 1 at the other: writes x, y, heading and speed (minus: back towards this end)
  place(boat, hour, out) {
    const day = ((hour - this.from) % 24 + 24) % 24 * 3600, trips = Math.floor((((this.to - this.from) % 24 + 24) % 24) * 3600 / this.every), n = Math.min(Math.floor(day / this.every), trips), t = n >= trips ? 0 : day - n * this.every;
    const [g, v] = this.gone(t), there = (n + boat) % 2 === 0, s = there ? g : this.length - g; let i = 1; while (i < this.d.length - 1 && this.d[i] < s) i++;
    const a = this.p[i - 1], b = this.p[i], u = (s - this.d[i - 1]) / (this.d[i] - this.d[i - 1] || 1); out.x = a[0] + (b[0] - a[0]) * u; out.y = a[1] + (b[1] - a[1]) * u;
    const c = this.p[Math.max(0, i - 2)], e = this.p[Math.min(this.p.length - 1, i + 1)], dir = (q, r) => Math.atan2(r[1] - q[1], r[0] - q[0]), h = dir(a, b), h0 = dir(c, a[0] === c[0] && a[1] === c[1] ? b : a), h1 = dir(b, e[0] === b[0] && e[1] === b[1] ? [2 * b[0] - a[0], 2 * b[1] - a[1]] : e), turn = (q, r) => Math.atan2(Math.sin(r - q), Math.cos(r - q));
    out.a = u < .5 ? h + turn(h, h0) * (.5 - u) : h + turn(h, h1) * (u - .5); out.v = there ? v : -v; return out;
  }
}
// corners cut three times over, ends kept: a boat turns in wide curves
function smooth(p) { for (let k = 0; k < 3; k++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (i) q.push(at(.25)); if (i < p.length - 2) q.push(at(.75)); } q.push(p.at(-1)); p = q; } return p; }
