// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shape of a road vehicle: a body that runs around in plan like a real one, with round corners, wheel arches and lamps
// that follow the skin. Forward is +x, z is to the side, origin on the ground, metres. 3D made with: Claude Opus 5.6
const soft = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// reads a list of [place, value] pairs, rising or falling, smoothed so that no kink shows
export const along = (list) => {
  const l = [...list].sort((a, b) => a[0] - b[0]), n = l.length, m = l.map((p, i) => i && i < n - 1 && (l[i + 1][1] - p[1]) * (p[1] - l[i - 1][1]) > 0 ? (l[i + 1][1] - l[i - 1][1]) / (l[i + 1][0] - l[i - 1][0]) : 0);
  return (x) => { if (x <= l[0][0]) return l[0][1]; if (x >= l[n - 1][0]) return l[n - 1][1]; let i = 0; while (x > l[i + 1][0]) i++; const h = l[i + 1][0] - l[i][0], t = (x - l[i][0]) / h, u = 1 - t; return u * u * (1 + 2 * t) * l[i][1] + t * t * (3 - 2 * t) * l[i + 1][1] + h * t * u * (u * m[i] - t * m[i + 1]); };
};

// Half an outline seen from above, from the middle of the nose around the corner and along the side to the middle of the tail.
// front, back: { x, w half width at that corner, r radius of the corner, bow how far the middle stands out }; side: the x of every point between.
export function outline(front, back, wide, side, fine = 4) {
  const end = ({ x, w, r, bow }, d) => { const p = [], flat = w - r, n = fine; for (let i = 0; i < n; i++) { const z = flat * i / n; p.push([x - d * bow * (z / w) ** 2, z]); } const x0 = x - d * bow * (flat / w) ** 2; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([x0 - d * r * (1 - Math.cos(a)), flat + r * Math.sin(a)]); } return p; };
  const a = end(front, 1), b = end(back, -1); return [...a, ...side.filter((x) => x < a.at(-1)[0] - .03 && x > b.at(-1)[0] + .03).map((x) => [x, wide(x)]), ...b.reverse()];
}

// A skin over an outline. `at(u, v)` is a place on it: u counts the points of the outline (negative: the other side), v runs from 0 to 1 upward.
export class Skin {
  constructor(n, at) { this.n = n; this.at = (u, v) => { const s = u < 0 ? -1 : 1, a = Math.min(Math.abs(u), n), i = Math.min(Math.floor(a), n - 1), t = a - i, p = at(i, v), q = t ? at(i + 1, v) : p; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), s * lerp(p[2], q[2], t)]; }; }
  // the same place, moved out of the skin
  out(u, v, d) {
    if (!d) return this.at(u, v); const e = .06, a = this.at(u - e, v), b = this.at(u + e, v), c = this.at(u, clamp(v - .02)), f = this.at(u, clamp(v + .02)), p = this.at(u, v), A = b.map((q, i) => q - a[i]), B = f.map((q, i) => q - c[i]);
    const N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; if (Math.abs(u) > this.n - e || Math.abs(u) < e) N[2] = 0;      // both halves meet in the middle
    const l = Math.hypot(...N) || 1, s = N[0] * p[0] + N[2] * p[2] > 0 ? d / l : -d / l; return p.map((q, i) => q + N[i] * s);
  }
  find(x, v = .5) { for (let i = 0; i < this.n; i++) { const a = this.at(i, v)[0], b = this.at(i + 1, v)[0]; if (a >= x && b <= x) return i + (a - x) / (a - b || 1); } return this.n; }       // the u of a place along the side
  // the same around the back, from u0 on one side to u0 on the other in one piece, so that the light runs over the middle without a fold
  back(k, s, u0, lo, hi, d, m, rim) { const us = [u0]; for (let i = Math.floor(u0) + 1; i < this.n; i++) us.push(i); this.sheet(k, s, [...us, this.n, ...us.toReversed().map((u) => -u)], lo, hi, d, m, rim); }
  // the u at s metres along the plan from the middle of the nose, or from the middle of the tail
  along(s, tail = false, v = .5) { for (let i = 0, l = 0; i < this.n; i++) { const p = this.at(tail ? this.n - i : i, v), q = this.at(tail ? this.n - i - 1 : i + 1, v), d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l + d >= s) { const u = i + (s - l) / (d || 1); return tail ? this.n - u : u; } l += d; } return tail ? 0 : this.n; }
  // A shape with straight edges through places [u, lower v, upper v]. It is on both sides, or in one piece if it runs across the middle of nose or tail.
  shape(k, s, places, d, m = 1, rim = false) {
    const l = [...places].sort((a, b) => a[0] - b[0]), edge = (i) => (u) => { if (u <= l[0][0]) return l[0][i]; let j = 1; while (j < l.length - 1 && u > l[j][0]) j++; const [a, b] = [l[j - 1], l[j]]; return lerp(a[i], b[i], clamp((u - a[0]) / (b[0] - a[0] || 1))); }, u0 = l[0][0], u1 = l.at(-1)[0];
    const us = [...new Set([...l.map((p) => p[0]), ...Array.from({ length: this.n + 1 }, (_, i) => i).filter((i) => i > u0 && i < u1 && l.every((p) => Math.abs(p[0] - i) > .05))])].sort((a, b) => a - b), other = us.toReversed().map((u) => -u);
    if (u0 < .01) this.sheet(k, s, [...other.slice(0, -1), ...us], edge(1), edge(2), d, m, rim); else if (u1 > this.n - .01) this.sheet(k, s, [...us, ...other.slice(1)], edge(1), edge(2), d, m, rim); else { this.sheet(k, s, us, edge(1), edge(2), d, m, rim); this.sheet(k, s, other, edge(1), edge(2), d, m, rim); }
  }
  // an upright strip on both sides, `wide` across, with its middle at x0 below and at x1 above
  post(k, s, x0, x1, wide, lo, hi, d, m) { for (const z of [1, -1]) k.loft(Array.from({ length: m + 1 }, (_, i) => { const v = lerp(lo, hi, i / m), x = lerp(x0, x1, i / m); return [x - wide / 2 * z, x + wide / 2 * z].map((q) => this.out(this.find(q, v) * z, v, d)); }), s, { keep: true }); }
  // the whole way around, open at the top and the bottom
  around(k, s, rows) { const us = []; for (let u = -this.n; u <= this.n; u++) us.push(u); k.loft(rows.map((v) => us.map((u) => this.at(u, v))), s); }
  // a lid over the rim, a little higher in the middle
  lid(k, s, v, crown, across = [1, .93, .6, 0], lift = 0) {
    const rows = []; for (let u = 0; u <= this.n; u++) { const [x, y, z] = this.at(u, v); const f = (q) => y + lift + crown * (1 - q ** 4) * clamp(z / .5); rows.push([...across.map((q) => [x, f(q), z * q]), ...across.slice(0, -1).reverse().map((q) => [x, f(q), -z * q])]); } k.loft(rows, s);
  }
  // a piece of the skin in another surface: lo and hi give v at each u. rim: with an edge down to the skin, or a lamp seen from the side would float
  patch(k, s, u0, u1, lo, hi, d = .02, m = 1, both = true, rim = false) {
    const us = [u0]; for (let i = Math.floor(u0) + 1; i < u1; i++) us.push(i); us.push(u1);
    this.sheet(k, s, us, lo, hi, d, m, rim); if (both) this.sheet(k, s, us.toReversed().map((u) => -u), lo, hi, d, m, rim);
  }
  sheet(k, s, us, lo, hi, d, m, rim) {
    const f = (e, u) => typeof e === 'function' ? e(u) : e, at = (u, j, d) => this.out(u, lerp(f(lo, Math.abs(u)), f(hi, Math.abs(u)), j / m), d), js = Array.from({ length: m + 1 }, (_, j) => j); k.loft(us.map((u) => js.map((j) => at(u, j, d))), s, { keep: true });
    if (rim) { const edge = [...us.map((u) => [u, 0]), ...js.slice(1).map((j) => [us.at(-1), j]), ...us.slice(0, -1).toReversed().map((u) => [u, m]), ...js.slice(0, -1).toReversed().map((j) => [us[0], j])]; k.loft([d, -.006].map((d) => edge.map(([u, j]) => at(u, j, d))), s, { keep: true }); }
  }
}

// The body up to the shoulder line: the bottom edge rises over the wheels.
// Wheel arches: [x, radius, height of the axle, 2 for round, more for squarer].
export const arc = (t, p = 2) => (1 - Math.min(1, Math.abs(t)) ** p) ** (1 / p);
export function tub({ pts, low, top, side, nose, tail, L, arches }) {
  const under = (x) => { let b = low(x); for (const [a, r, y, p] of arches) if (Math.abs(x - a) < r) b = Math.max(b, y + r * arc((x - a) / r, p)); return b; };
  return new Skin(pts.length - 1, (i, v) => {
    const [x, z] = pts[i], b = z < pts[Math.min(8, pts.length - 1)][1] * .8 ? low(x) : under(x), y = lerp(b, top(x), v), h = (y - low(x)) / (top(x) - low(x)), f = clamp((x - L / 2 + .5) / .5), r = clamp((-x - L / 2 + .5) / .5);
    return [x - nose(y) * soft(f) + tail(y) * soft(r), y, z * side(h)];      // the side is as wide at a height above a wheel as beside it, or the light would show a dent there
  });
}
export { lerp, clamp };
