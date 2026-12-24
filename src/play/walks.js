// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Named walks: picked on the map, drawn there as a line, with their real length and the time they take on foot. On the way the corner of the
// screen says how far you have come, a few words wait at the places worth a stop, and somebody who strays hears where the walk goes on.
// Which walks there are: cities/<city>/walks.json, laid and measured by pipeline/23_trails.py. Knows nothing about any one city.
const WAYS = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'], { hypot, abs, min, max, round, atan2, PI } = Math;
const ON = 14, LOST = 28, STOP = 11, AGAIN = 20;       // m: this close you are on the way, this far off it, this close to a stop; seconds between two calls
export const COLOUR = '#8fd06a';
export const km = (m) => (m / 1000).toFixed(1);
export const label = (w) => `${w.name}, ${km(w.metres)} km, ${w.minutes < 60 ? `${w.minutes} min` : `${Math.floor(w.minutes / 60)} h ${w.minutes % 60 || ''}${w.minutes % 60 ? ' min' : ''}`.trim()}`;

export class Walks {
  // say: { hint(text, ms), note(title, text, small), chime() }
  constructor(walks, say) {
    this.say = say; this.on = null; this.told = new Set(); this.list = walks.map((w) => { const at = [0]; for (let i = 1; i < w.p.length; i++) at.push(at[i - 1] + hypot(w.p[i][0] - w.p[i - 1][0], w.p[i][1] - w.p[i - 1][1])); return { ...w, at, L: at.at(-1), colour: COLOUR, runs: [w.p.flat()], spots: [['start', 0, ...w.p[0]], ...w.stops.map((s) => ['stop', s.name, ...s.at])] }; });
  }
  pick(id) { const w = this.list.find((q) => q.id === id) || null; if (w !== this.on?.w) this.on = w && { w, s: null, went: 0, best: 0, seen: new Set(), wait: 0, off: false, done: false }; return w; }
  // the nearest point of a walk: metres along it and metres from it. Close to `s` if that is near enough, so that crossing ways do not mix
  near(w, x, y, s = null) {
    let best = null, close = null; for (let i = 1; i < w.p.length; i++) { const [ax, ay] = w.p[i - 1], bx = w.p[i][0] - ax, by = w.p[i][1] - ay, t = min(1, max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), d = hypot(ax + bx * t - x, ay + by * t - y), at = w.at[i - 1] + (w.at[i] - w.at[i - 1]) * t; if (!best || d < best.d) best = { d, s: at }; if (s !== null && abs(this.turn(w, at - s)) < 60 && (!close || d < close.d)) close = { d, s: at }; }
    return close && close.d < ON ? close : best;
  }
  turn(w, d) { return w.loop ? d - w.L * round(d / w.L) : d; }
  at(w, s) { s = w.loop ? (s % w.L + w.L) % w.L : min(w.L, max(0, s)); let i = 1; while (i < w.at.length - 1 && w.at[i] < s) i++; const t = (s - w.at[i - 1]) / (w.at[i] - w.at[i - 1] || 1), [a, b] = [w.p[i - 1], w.p[i]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  // four times a second, with the place and the seconds since the last call. Returns what the corner of the screen says, or null
  update(x, y, dt) {
    const o = this.on; if (!o) { this.greet(x, y); return null; } const { w } = o, n = this.near(w, x, y, o.s); o.wait -= dt;
    if (n.d < ON) {
      if (o.s !== null) { const d = this.turn(w, n.s - o.s); if (abs(d) < 60) o.went += d; } o.s = n.s; o.off = false; o.best = max(o.best, abs(o.went));
      for (const [i, s] of w.stops.entries()) if (!o.seen.has(i) && hypot(s.at[0] - x, s.at[1] - y) < STOP) { o.seen.add(i); this.say.note(s.name, s.text, `${w.name}, ${km(o.best)} of ${km(w.metres)} km`); this.say.chime(); }
      if (!o.done && o.best > w.L - 12) { o.done = true; this.say.note(w.name, `You walked all of it, ${km(w.metres)} km.`, w.stops.length ? `${o.seen.size} of ${w.stops.length} stops seen` : ''); this.say.chime(); }
    } else if (o.s !== null && n.d > LOST && n.d < 400 && !o.done && o.wait <= 0) { o.wait = AGAIN; o.off = true; const [u, v] = this.at(w, n.s); this.say.hint(`The walk goes on ${round(n.d / 10) * 10} m ${WAYS[(round(atan2(v - y, u - x) / (PI / 4)) + 8) % 8]} of you`, 5000); }
    return o.s === null || n.d > LOST ? null : [w.name, `${km(min(o.best, w.metres))} of ${km(w.metres)} km`];
  }
  // whoever comes across a walk by chance hears of it, once
  greet(x, y) { for (const w of this.list) if (!this.told.has(w.id) && hypot(w.p[0][0] - x, w.p[0][1] - y) < 14) { this.told.add(w.id); this.say.hint(`Here begins a walk: ${label(w)}. You can pick it on the map.`, 6000); } }
}
