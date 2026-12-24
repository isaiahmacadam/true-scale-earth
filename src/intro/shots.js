// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Camera moves for the title screen and for films, read from a list of shots, one list per city (cities/<city>/shots.json).
// A shot is a place worth looking at, the season and the hour when it looks its best, and the path of the camera past it:
//   { "name": "English Bay before sunset", "day": 307, "hour": 17, "seconds": 14, "title": true,
//     "path": [{ "at": [x, y, z], "to": [x, y, z], "fov": 50 }, ...] }
// at: where the camera is, to: what it looks at. City metres: x east, y north, z up from the sea. Two points or more.
// fov: how wide it sees, up and down, in degrees; may be left out. title: also shown behind the title screen.
// Films may give a shot more fields, such as a shutter; whatever this file does not know is left alone.

const FOV = 55, STEPS = 24, mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
// a smooth curve through the points: between b and c, with a before and d after
const curve = (a, b, c, d, t) => a.map((_, i) => .5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t));

export class Shot {
  constructor(shot) {
    Object.assign(this, { seconds: 12, title: false }, shot); const p = this.points = shot.path.map((q) => [...q.at, ...q.to, q.fov || FOV]); if (p.length < 2) throw new Error(`${shot.name}: a path needs two points or more`);
    // how far along the camera is after each small step, so that it moves at one speed however the points are spread
    this.far = [0]; let last = this.on(0); for (let i = 1; i <= (p.length - 1) * STEPS; i++) { const now = this.on(i / STEPS), move = Math.hypot(...[0, 1, 2].map((k) => now[k] - last[k])), turn = Math.hypot(...[3, 4, 5].map((k) => now[k] - last[k])); this.far.push(this.far[i - 1] + Math.max(move, turn * .25, 1e-6)); last = now; }
  }

  // u: 0 at the first point, 1 at the second and so on
  on(u) { const p = this.points, i = Math.min(p.length - 2, Math.floor(u)), t = u - i, end = (a, b) => a.map((v, k) => 2 * v - b[k]); return curve(p[i - 1] || end(p[i], p[i + 1]), p[i], p[i + 1], p[i + 2] || end(p[i + 1], p[i]), t); }

  // The camera t seconds into the shot: { at, to, fov }. It keeps one steady speed; soft: 0 to 1, how gently it sets off and stops.
  view(t, soft = 0) {
    const s = Math.min(1, Math.max(0, t / this.seconds)), want = mix(s, ease(s), soft) * this.far.at(-1); let i = 1; while (i < this.far.length - 1 && this.far[i] < want) i++;
    const v = this.on((i - 1 + (want - this.far[i - 1]) / (this.far[i] - this.far[i - 1])) / STEPS); return { at: v.slice(0, 3), to: v.slice(3, 6), fov: v[6] };
  }

  // how far the start of the shot is from a place, in metres
  from(x, y) { return Math.hypot(this.points[0][0] - x, this.points[0][1] - y); }
}
