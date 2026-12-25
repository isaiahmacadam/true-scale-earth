// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The top of a wall is built with a level and a string, the ground behind it is not. The heights of a terrace come from a laser scan that
// is confused at corners, trees and parked cars, so a wall that simply follows them waves. Here its top is drawn as a mason would:
// dips and humps shorter than 14 m go, and what is left becomes a few straight pieces.
const REACH = 7, STRAIGHT = .15, LOW = .25;      // metres: half the length of a dip that goes, how far a straight piece may be off, how much lower than asked the top may get

// p: points [x, y] along the wall, z: the height that its top should have at each. low: how much lower than asked it may get, more where a parapet stands above the ground behind. -> the heights that it gets
export function tops(p, z, low = LOW) {
  const n = p.length; if (n < 3) return z; const long = [0]; for (let i = 1; i < n; i++) long.push(long[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const over = (v, pick) => v.map((_, i) => { let m = v[i]; for (let k = i - 1; k >= 0 && long[i] - long[k] <= REACH; k--) m = pick(m, v[k]); for (let k = i + 1; k < n && long[k] - long[i] <= REACH; k++) m = pick(m, v[k]); return m; });
  // both ends keep their height, for another piece of the wall may go on there
  const ends = (v) => { v[0] = z[0]; v[n - 1] = z[n - 1]; return v; }, full = ends(over(over(z, Math.max), Math.min)), even = ends(over(over(full, Math.min), Math.max)), out = [...even];
  const line = (a, b) => { let far = STRAIGHT, at = 0; for (let k = a + 1; k < b; k++) { out[k] = even[a] + (even[b] - even[a]) * (long[k] - long[a]) / (long[b] - long[a] || 1); const e = Math.abs(out[k] - even[k]); if (e > far) { far = e; at = k; } } if (at) { line(a, at); line(at, b); out[at] = even[at]; } }; line(0, n - 1);
  return out.map((v, i) => Math.max(v, z[i] - low));
}
