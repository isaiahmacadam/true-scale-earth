// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Trains that run to a timetable. A track is a line with stops; every train on it drives the same way: it speeds up, keeps to
// the limit, slows down for bends and stops, and waits at the platform. So one table of time and place serves them all, and
// where a train is follows from when it left. Nothing here draws anything. Distances in metres, times in seconds.
const PULL = 1, TOP = 22.2, BEND = 1.1, TUNNEL = 17;     // m/s² of speeding up and braking, m/s at most (80 km/h), m/s² sideways, m/s where nobody sees it
const WAIT = 22;                                        // s at a platform

// A line of which only some stretches lie above ground. parts: [{ from, step, p }], points [x, y, z, ...] every `step` metres,
// starting `from` metres along the whole line, in that order.
export class Track {
  constructor({ parts, length, stops, out }) { this.parts = parts.map((q) => ({ ...q, n: q.p.length / 3, to: q.from + (q.p.length / 3 - 1) * q.step })); this.from = parts[0].from; this.to = this.parts.at(-1).to; this.length = length ?? this.to; this.stops = stops; this.out = out; this.run = plan(this); }
  shows(s) { return this.parts.some((q) => s >= q.from && s <= q.to); }
  part(s) { let best = this.parts[0], d = Infinity; for (const q of this.parts) { const e = Math.max(q.from - s, s - q.to, 0); if (e < d) { d = e; best = q; } } return best; }
  // the point s metres along the line, written into out[0..2]
  at(s, out) { const { p, n, from, step } = this.part(s), f = Math.min(Math.max((s - from) / step, 0), n - 1.0001), i = Math.floor(f), t = f - i; for (let k = 0; k < 3; k++) out[k] = p[i * 3 + k] * (1 - t) + p[i * 3 + 3 + k] * t; return out; }
  heading(s) { const { p, n, from, step } = this.part(s), i = Math.min(Math.max(Math.round((s - from) / step), 1), n - 2) * 3; return Math.atan2(p[i + 4] - p[i - 2], p[i + 3] - p[i - 3]); }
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

// All trains of a line. A track may name the one on which its trains go back (`then`): they turn where the first ends and the
// second begins, and no others leave there. `every` has the seconds between two trains for each hour of the day, 0 when none run. Trains leave at
// fixed moments, `kinds` says how many cars they have, in turn.
export class Trains {
  constructor(tracks, { every, kinds, then = [] }) { this.tracks = tracks; this.then = tracks.map((_, k) => then[k] ?? -1); this.every = every; this.kinds = kinds; this.list = []; this.hour = null; this.count = 0; this.next = tracks.map(() => 0); }
  gap(hour) { return this.every[Math.floor(hour) % 24]; }
  leave(k, t, cars = this.kinds[this.count++ % this.kinds.length]) { this.list.push({ track: this.tracks[k], k, t, cars, s: 0, v: 0, id: this.count }); }
  fed(k) { return this.then.includes(k); }
  // trains at the end of their track go back on the next one or are gone
  turn() { if (!this.list.some(done)) return; const over = this.list.filter(done); this.list = this.list.filter((q) => !done(q)); for (const q of over) if (this.then[q.k] >= 0) this.leave(this.then[q.k], q.t - q.track.run.total, q.cars); }
  // the clock jumped, or the game has just begun: put every train where it would be by now
  fill(hour) { this.list = []; const gap = this.gap(hour); this.tracks.forEach((q, k) => { if (!gap || this.fed(k)) { this.next[k] = 0; return; } const first = gap * (k * .43 + .2) % gap; for (let t = first; t < q.run.total + (this.tracks[this.then[k]]?.run.total ?? 0); t += gap) this.leave(k, t); this.next[k] = gap - first; }); this.turn(); }
  update(dt, hour) {
    const jump = this.hour === null ? 24 : Math.abs(hour - this.hour); if (Math.min(jump, 24 - jump) > .2 || this.hour === null) this.fill(hour); this.hour = hour; const gap = this.gap(hour);
    for (const q of this.list) q.t += dt; this.turn(); for (const q of this.list) { place(q.track.run, q.t, this.o ||= [0, 0]); q.s = this.o[0]; q.v = this.o[1]; }
    this.tracks.forEach((_, k) => { if (this.fed(k)) return; this.next[k] -= dt; if (gap && this.next[k] <= 0) { this.leave(k, 0); this.next[k] = gap; } });
  }
}
const done = (q) => q.t > q.track.run.total;
