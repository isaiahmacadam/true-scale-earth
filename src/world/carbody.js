// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shape of a road vehicle: a body that runs around in plan like a real one, with round corners, wheel arches and lamps
// that follow the skin. Forward is +x, z is to the side, origin on the ground, metres. 3D made with: Claude Opus 5.6
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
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
    const N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...N) || 1, s = N[0] * p[0] + N[2] * p[2] > 0 ? d / l : -d / l; return p.map((q, i) => q + N[i] * s);
  }
  find(x) { for (let i = 0; i < this.n; i++) { const a = this.at(i, .5)[0], b = this.at(i + 1, .5)[0]; if (a >= x && b <= x) return i + (a - x) / (a - b || 1); } return this.n; }       // the u of a place along the side
  // the whole way around, open at the top and the bottom
  around(k, s, rows) { const us = []; for (let u = -this.n; u <= this.n; u++) us.push(u); k.loft(rows.map((v) => us.map((u) => this.at(u, v))), s); }
  // a lid over the rim, a little higher in the middle
  lid(k, s, v, crown, across = [1, .93, .6, 0], lift = 0) {
    const rows = []; for (let u = 0; u <= this.n; u++) { const [x, y, z] = this.at(u, v); const f = (q) => y + lift + crown * (1 - q ** 4) * clamp(z / .5); rows.push([...across.map((q) => [x, f(q), z * q]), ...across.slice(0, -1).reverse().map((q) => [x, f(q), -z * q])]); } k.loft(rows, s);
  }
  // a piece of the skin in another surface: lo and hi give v at each u
  patch(k, s, u0, u1, lo, hi, d = .02, m = 1, both = true) {
    const us = [u0]; for (let i = Math.floor(u0) + 1; i < u1; i++) us.push(i); us.push(u1); const f = (e, u) => typeof e === 'function' ? e(u) : e;
    for (const z of both ? [1, -1] : [1]) { const rows = us.map((u) => { const a = f(lo, u), b = f(hi, u), r = []; for (let i = 0; i <= m; i++) r.push(this.out(u * z, lerp(a, b, i / m), d)); return r; }); k.loft(z > 0 ? rows : rows.reverse(), s, { keep: true }); }
  }
}

// The body up to the shoulder line: the bottom edge rises over the wheels.
export function tub({ pts, low, top, side, nose, tail, L, arches }) {
  const under = (x) => { let b = low(x); for (const [a, r, y] of arches) if (Math.abs(x - a) < r) b = Math.max(b, y + Math.sqrt(r * r - (x - a) ** 2)); return b; };
  return new Skin(pts.length - 1, (i, v) => {
    const [x, z] = pts[i], b = z < pts[Math.min(8, pts.length - 1)][1] * .8 ? low(x) : under(x), y = lerp(b, top(x), v), f = clamp((x - L / 2 + .5) / .5), r = clamp((-x - L / 2 + .5) / .5);
    return [x - nose(y) * f + tail(y) * r, y, z * side(v)];
  });
}
export { lerp, clamp };
