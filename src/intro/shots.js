// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Camera moves for the title screen and for films, read from a list of shots, one list per city (cities/<city>/shots.json).
// A shot is a place worth looking at, the season and the hour when it looks its best, and the path of the camera past it:
//   { "name": "English Bay before sunset", "day": 307, "hour": 17, "seconds": 14, "title": true,
//     "path": [{ "at": [x, y, z], "to": [x, y, z], "fov": 50 }, ...] }
// at: where the camera is, to: what it looks at. City metres: x east, y north, z up from the sea. Two points or more.
// fov: how wide it sees, up and down, in degrees; may be left out. title: also shown behind the title screen.
// when: at which second of the shot the camera is at a point; if every point has one, it is there exactly then, waits before the first,
// after the last and between two equal points, and moves smoothly in between.
// Films may give a shot more fields, such as a shutter; whatever this file does not know is left alone.

const FOV = 55, STEPS = 24, mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
// a smooth curve through the points: between b and c, with a before and d after
const curve = (a, b, c, d, t) => a.map((_, i) => .5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t));

// Numbers that glide from key to key, [[second, [a, b, ...]], ...]: exact at every key, never beyond two neighbours, still between two equal ones.
// soft: 0 to 1, how gently the first and the last glide begin and end
export class Keys {
  constructor(list, soft = 0) {
    this.list = list = list.filter(([t], i) => !i || t > list[i - 1][0]); const n = list.length, d = list.slice(1).map(([t, v], i) => v.map((x, k) => (x - list[i][1][k]) / (t - list[i][0])));
    this.pace = list.map(([, v], i) => v.map((_, k) => { if (n < 2) return 0; if (!i) return d[0][k] * (1 - soft); if (i === n - 1) return d[n - 2][k] * (1 - soft); const a = d[i - 1][k], b = d[i][k], u = list[i][0] - list[i - 1][0], w = list[i + 1][0] - list[i][0]; return a * b <= 0 ? 0 : 3 * (u + w) / ((2 * w + u) / a + (w + 2 * u) / b); }));
  }
  at(t) {
    const l = this.list, n = l.length; if (t <= l[0][0] || n < 2) return [...l[0][1]]; if (t >= l[n - 1][0]) return [...l[n - 1][1]]; let i = 0; while (t >= l[i + 1][0]) i++;
    const h = l[i + 1][0] - l[i][0], s = (t - l[i][0]) / h, r = 1 - s; return l[i][1].map((a, k) => (1 + 2 * s) * r * r * a + s * s * (3 - 2 * s) * l[i + 1][1][k] + h * s * r * (r * this.pace[i][k] - s * this.pace[i + 1][k]));
  }
}

export class Shot {
  constructor(shot) {
    Object.assign(this, { seconds: 12, title: false }, shot); const p = this.points = shot.path.map((q) => [...q.at, ...q.to, q.fov || FOV]); if (p.length < 2) throw new Error(`${shot.name}: a path needs two points or more`);
    this.keys = shot.path.every((q) => q.when !== undefined) ? new Keys(shot.path.map((q, i) => [q.when, p[i]]), shot.soft ?? .5) : null;
    // how far along the camera is after each small step, so that it moves at one speed however the points are spread
    this.far = [0]; let last = this.on(0); for (let i = 1; i <= (p.length - 1) * STEPS; i++) { const now = this.on(i / STEPS), move = Math.hypot(...[0, 1, 2].map((k) => now[k] - last[k])), turn = Math.hypot(...[3, 4, 5].map((k) => now[k] - last[k])); this.far.push(this.far[i - 1] + Math.max(move, turn * .25, 1e-6)); last = now; }
  }

  // u: 0 at the first point, 1 at the second and so on
  on(u) { const p = this.points, i = Math.min(p.length - 2, Math.floor(u)), t = u - i, end = (a, b) => a.map((v, k) => 2 * v - b[k]); return curve(p[i - 1] || end(p[i], p[i + 1]), p[i], p[i + 1], p[i + 2] || end(p[i + 1], p[i]), t); }

  // The camera t seconds into the shot: { at, to, fov }. It keeps one steady speed; soft: 0 to 1, how gently it sets off and stops.
  view(t, soft = 0) {
    if (this.keys) { const v = this.keys.at(t); return { at: v.slice(0, 3), to: v.slice(3, 6), fov: v[6] }; }
    const s = Math.min(1, Math.max(0, t / this.seconds)), want = mix(s, ease(s), soft) * this.far.at(-1); let i = 1; while (i < this.far.length - 1 && this.far[i] < want) i++;
    const v = this.on((i - 1 + (want - this.far[i - 1]) / (this.far[i] - this.far[i - 1])) / STEPS); return { at: v.slice(0, 3), to: v.slice(3, 6), fov: v[6] };
  }

  // how far the start of the shot is from a place, in metres
  from(x, y) { return Math.hypot(this.points[0][0] - x, this.points[0][1] - y); }
}
