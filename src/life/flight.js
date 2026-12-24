// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The way a flock takes through the city, worked out before it leaves, so that nobody ever flies into a building: a line of points
// over the map, lifted over everything that stands below it, and no steeper than a bird can climb. Null where that is impossible.
import { TAU, clamp, ease, wrap } from './waters.js';
const { abs, hypot, max, min, ceil, atan2, cos, sin, PI } = Math;
const STEP = 3, CLIMB = .95;                 // m between two points; the steepest climb and descent, metres up for each metre forward
export const smooth = (t) => { const u = min(1, max(0, t)); return u * u * (3 - 2 * u); };

// a round line through the corners [x, y], one point every STEP metres
export function line(corners, step = STEP) {
  const out = [], P = (i) => corners[min(corners.length - 1, max(0, i))]; for (let i = 0; i < corners.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = max(1, ceil(hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); }
  } out.push(corners.at(-1)); return out;
}
// The corners of a turn or more around a place, from one spot on the ground to another
export function circling([ax, ay], [bx, by], [cx, cy], r, turns = 1, way = 1) {
  const from = atan2(ay - cy, ax - cx), to = atan2(by - cy, bx - cx), all = turns * PI * 2 + (((to - from) * way) % (PI * 2) + PI * 2) % (PI * 2), n = max(4, ceil(all / (PI / 4))), out = [[ax, ay]]; for (let i = 1; i < n; i++) { const a = from + way * all * i / n; out.push([cx + cos(a) * r, cy + sin(a) * r]); } out.push([bx, by]); return out;
}
// from, to: heights at the two ends, null where it comes from or goes on into the distance. high: how far above the ground it likes to be,
// free: metres it keeps from whatever is below, wide: how far the flock reaches to either side
export function path(sky, corners, { from = null, to = null, high = 6, free = 1.6, wide = 3, climb = CLIMB, step = STEP } = {}) {
  const xy = line(corners, step), n = xy.length, s = new Float64Array(n), z = new Float64Array(n), low = new Float64Array(n); if (n < 4) return null;
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]); const L = s[n - 1];
  for (let i = 0; i < n; i++) {
    const [x, y] = xy[i], end = min(from === null ? 1e9 : s[i], to === null ? 1e9 : L - s[i]), a = atan2(xy[min(n - 1, i + 1)][1] - xy[max(0, i - 1)][1], xy[min(n - 1, i + 1)][0] - xy[max(0, i - 1)][0]), w = min(wide, .6 + end * .3), ox = -sin(a) * w, oy = cos(a) * w;
    const over = end < 9 ? max(sky.top(x, y), sky.top(x + ox, y + oy), sky.top(x - ox, y - oy)) : max(sky.broad(x, y), sky.broad(x + ox, y + oy), sky.broad(x - ox, y - oy)), deck = sky.deck(x, y); low[i] = over + (end < 3 ? 0 : free); z[i] = max(low[i], over < 1e8 ? groundOf(sky, x, y) + high : 0);
    if (deck) z[i] = max(z[i], deck[1] + free); low[i] = deck && end > 12 ? max(low[i], deck[1] + free) : low[i];
  }
  // both ends are on the ground: down to them as steeply as a bird flies, and up again
  const cone = (i) => min(from === null ? 1e9 : from + s[i] * climb, to === null ? 1e9 : to + (L - s[i]) * climb); for (let i = 0; i < n; i++) { const c = cone(i); if (c < low[i] - .15) return null; z[i] = min(z[i], c); }
  for (let i = 1; i < n; i++) z[i] = max(z[i], z[i - 1] - (s[i] - s[i - 1]) * climb); for (let i = n - 2; i >= 0; i--) z[i] = max(z[i], z[i + 1] - (s[i + 1] - s[i]) * climb); 
  if ((from !== null && z[0] > from + .3) || (to !== null && z[n - 1] > to + .3)) return null;
  // the corners of the line rounded off, never below what stands there
  for (let k = 0; k < 6; k++) for (let i = 1; i < n - 1; i++) z[i] = max(low[i], (z[i - 1] + z[i] * 2 + z[i + 1]) / 4);
  return { xy, z, s, L, top: max(...z) };
}
const groundOf = (sky, x, y) => max(sky.water(x, y) ?? -1e9, sky.inCity(x, y) ? sky.t.ground(x, y) : sky.farGround(x, y));

// where the path is after `d` metres, into `out` [x, y, z, how steep it is there]
export function along(p, d, out) {
  const { s, xy, z } = p, n = s.length; let i = min(n - 2, max(0, Math.floor(d / p.L * (n - 1)))); while (i > 0 && s[i] > d) i--; while (i < n - 2 && s[i + 1] < d) i++; const t = (d - s[i]) / (s[i + 1] - s[i] || 1);      // beyond both ends it goes on straight
  out[0] = xy[i][0] + (xy[i + 1][0] - xy[i][0]) * t; out[1] = xy[i][1] + (xy[i + 1][1] - xy[i][1]) * t; const u = min(1, max(0, t)); out[2] = z[i] + (z[i + 1] - z[i]) * u; out[3] = u === t ? (z[i + 1] - z[i]) / (s[i + 1] - s[i] || 1) : 0; return out;
}

// to a new place: heading, bank and climb follow from the way it took
export function move(b, x, y, z, dt) {
  const dx = x - b.x, dy = y - b.y, d = hypot(dx, dy); if (d > .01 && dt > 0) { const turn = clamp(wrap(atan2(dy, dx) - b.a), -9 * dt, 9 * dt); b.a = wrap(b.a + turn); b.bank = ease(b.bank, clamp(-turn / dt * .55, -1.1, 1.1), 5, dt); } b.vz = ease(b.vz || 0, dt > 0 ? clamp((z - b.z) / dt, -9, 9) : 0, 9, dt); b.x = x; b.y = y; b.z = z;
}
// beats, and still wings now and then: flap is the phase of the beat
export function wings(b, K, dt, work) { b.rest = (b.rest ?? b.tone * 2) - dt; if (b.rest < -K.glide * 2) b.rest = 1 + b.tone * 1.4 - K.glide; b.flap = !work && b.rest < 0 && abs(wrap(b.flap - .3)) < .9 ? b.flap + wrap(.3 - b.flap) * min(1, dt * 14) : (b.flap + dt * TAU * K.beat * (work ? 1.12 : .95 + b.tone * .1)) % TAU; }
// Metres over the map in `dt` for a bird that flies at `v` and climbs at most 5 metres a second
export const forward = (v, steep, dt) => dt * min(v / hypot(1, steep), steep > 0 ? 5 / steep : 1e9);
