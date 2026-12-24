// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trains that run to a timetable. A track is a line with stops; every train on it drives the same way: it speeds up, keeps to
// the limit, slows down for bends and stops, and waits at the platform. So one table of time and place serves them all, and
// where a train is follows from when it left. Nothing here draws anything. Distances in metres, times in seconds.
const PULL = 1, TOP = 22.2, BEND = 1.1, TUNNEL = 17;     // m/s² of speeding up and braking, m/s at most (80 km/h), m/s² sideways, m/s where nobody sees it
const WAIT = 22;                                        // s at a platform

// The part of a track above ground: points [x, y, z, ...] every `step` metres, starting `from` metres along the whole line.
export class Track {
  constructor({ p, step, from = 0, length, stops, out }) { this.p = p; this.n = p.length / 3; this.step = step; this.from = from; this.to = from + (this.n - 1) * step; this.length = length ?? this.to; this.stops = stops; this.out = out; this.run = plan(this); }
  shows(s) { return s >= this.from && s <= this.to; }
  // the point s metres along the line, written into out[0..2]
  at(s, out) { const f = Math.min(Math.max((s - this.from) / this.step, 0), this.n - 1.0001), i = Math.floor(f), t = f - i; for (let k = 0; k < 3; k++) out[k] = this.p[i * 3 + k] * (1 - t) + this.p[i * 3 + 3 + k] * t; return out; }
  heading(s) { const i = Math.min(Math.max(Math.round((s - this.from) / this.step), 1), this.n - 2) * 3, p = this.p; return Math.atan2(p[i + 4] - p[i - 2], p[i + 3] - p[i - 3]); }
}

// A run from the first stop to the last, or to the end of the track: the time, the place and the speed at every metre.
function plan(track) {
  const stops = track.stops.map(([, s]) => s), a = track.out ? stops[0] : track.from, b = track.out ? track.length : stops.at(-1), n = Math.max(2, Math.ceil(b - a)), v = new Float32Array(n + 1), s = new Float32Array(n + 1), t = new Float64Array(n + 1), h = (b - a) / n;
  for (let i = 0; i <= n; i++) {
    s[i] = a + i * h; let top = TUNNEL; if (track.shows(s[i])) { const d = track.heading(s[i] + 15) - track.heading(s[i] - 15), turn = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / 30; top = Math.min(TOP, Math.sqrt(BEND / Math.max(turn, 1e-5))); } v[i] = top;
  }
  const halts = stops.filter((q) => q >= a - .5 && q <= b + .5).map((q) => Math.min(n, Math.max(0, Math.round((q - a) / h)))); for (const i of halts) v[i] = 0;
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * PULL * h)); for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * PULL * h));
  const S = [s[0]], V = [v[0]], T = [0]; for (let i = 0; i <= n; i++) { if (i) { S.push(s[i]); V.push(v[i]); T.push(T.at(-1) + 2 * h / (v[i] + v[i - 1])); } if (halts.includes(i)) { S.push(s[i]); V.push(0); T.push(T.at(-1) + WAIT); } }
  return { S, V, T, total: T.at(-1) };
}

// where a train is `t` seconds after it left: [metres along the line, speed]
export function place({ S, V, T }, t, out = [0, 0]) {
  let i = 0, j = T.length - 2; while (i < j) { const m = (i + j + 1) >> 1; if (T[m] <= t) i = m; else j = m - 1; }
  const d = T[i + 1] - T[i] || 1, q = Math.min(Math.max(t - T[i], 0), d), acc = (V[i + 1] - V[i]) / d; out[0] = S[i] + V[i] * q + acc * q * q / 2; out[1] = V[i] + acc * q; return out;
}

// All trains of a line. `every` has the seconds between two trains for each hour of the day, 0 when none run. Trains leave at
// fixed moments, `kinds` says how many cars they have, in turn.
export class Trains {
  constructor(tracks, { every, kinds }) { this.tracks = tracks; this.every = every; this.kinds = kinds; this.list = []; this.hour = null; this.count = 0; this.next = tracks.map(() => 0); }
  gap(hour) { return this.every[Math.floor(hour) % 24]; }
  leave(k, t) { const kind = this.kinds[this.count++ % this.kinds.length]; this.list.push({ track: this.tracks[k], t, cars: kind, s: 0, v: 0, id: this.count }); }
  // the clock jumped, or the game has just begun: put every train where it would be by now
  fill(hour) { this.list = []; const gap = this.gap(hour); this.tracks.forEach((q, k) => { if (!gap) { this.next[k] = 0; return; } const first = gap * (k * .43 + .2) % gap; for (let t = first; t < q.run.total; t += gap) this.leave(k, t); this.next[k] = gap - first; }); }
  update(dt, hour) {
    const jump = this.hour === null ? 24 : Math.abs(hour - this.hour); if (Math.min(jump, 24 - jump) > .2 || this.hour === null) this.fill(hour); this.hour = hour; const gap = this.gap(hour);
    for (const q of this.list) { q.t += dt; place(q.track.run, q.t, this.o ||= [0, 0]); q.s = this.o[0]; q.v = this.o[1]; } if (this.list.some(done)) this.list = this.list.filter((q) => !done(q));
    this.tracks.forEach((_, k) => { this.next[k] -= dt; if (gap && this.next[k] <= 0) { this.leave(k, 0); this.next[k] = gap; } });
  }
}
const done = (q) => q.t > q.track.run.total;
