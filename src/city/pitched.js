// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Pitched roofs of houses: gabled, or hipped where the direction in the tile is HIP more (pipeline/houses.py). A roof is
// the lowest of two or four sloping planes over an outline of any shape.
import earcut from './earcut.js';

// roofs of asphalt shingles, by the number of the house: greys and browns, seldom a weathered green
const SHINGLES = [[86, 84, 82], [100, 97, 93], [72, 73, 76], [104, 93, 82], [88, 79, 71], [112, 108, 102], [78, 84, 79], [94, 87, 84], [80, 80, 82], [120, 112, 101], [97, 96, 97]];
export const shingles = (seed) => SHINGLES[seed % SHINGLES.length];
export const HIP = 8, EAVES = .42;                      // m that the roof of a house reaches past its walls
const inward = (q, f) => { const out = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], u = f(a), w = f(b); if (u >= 0) out.push(a); if (u * w < 0) { const k = u / (u - w); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return out; };

// the ring moved out by d, or null where that would fold it
export function wider(R, d) {
  const n = R.length, e = R.map((a, i) => { const b = R[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const out = R.map((a, i) => { const p = e[(i + n - 1) % n], q = e[i], k = 1 + p[0] * q[0] + p[1] * q[1]; return k < .25 ? null : [a[0] + (p[1] + q[1]) * d / k, a[1] - (p[0] + q[0]) * d / k]; });
  return out.every((a, i) => { const b = out[(i + 1) % n]; return a && b && (b[0] - a[0]) * e[i][0] + (b[1] - a[1]) * e[i][1] > .02; }) ? out : null;
}

// R: outline, counter-clockwise; z: height of the eaves over the walls. -> ring: the top of the walls [x, y, z, how far along its wall, how long that is]; faces: the slopes, each
// { at: [x, y, z] corners, tri, n: normal }; edge: [outer a, outer b, wall b, wall a] along the eaves, empty where the roof ends at the wall
// strips: a large hall instead, see pipeline/halls.py: [slope, height above z in the middle] of each flat strip of its roof, across the ridge
export function pitched(R, ang, rise, z, out = 0, strips = null) {
  const hip = ang >= HIP - 1, a = hip ? ang - HIP : ang, c = Math.cos(a), s = Math.sin(a), span = (dx, dy) => { let lo = 1e9, hi = -1e9; for (const [x, y] of R) { const t = x * dx + y * dy; lo = Math.min(lo, t); hi = Math.max(hi, t); } return [lo, hi]; };
  const [t0, t1] = span(-s, c), [p0, p1] = span(c, s), run = (hip ? Math.min(t1 - t0, p1 - p0) : t1 - t0) / 2 || 1, k = strips ? 1 : rise / run;
  const planes = strips ? strips.map(([m, e]) => [m * s, -m * c, e - m * (t0 + t1) / 2]) : [[-s, c, t1], [s, -c, -t0], ...(hip ? [[c, s, p1], [-c, -s, -p0]] : [])], f = ([x, y, e], v) => e - x * v[0] - y * v[1], h = (v) => z + k * Math.min(...planes.map((p) => f(p, v)));
  const ring = []; R.forEach((v, i) => {                 // a corner more wherever a wall passes under a ridge
    const w = R[(i + 1) % R.length], cut = [], L = Math.hypot(w[0] - v[0], w[1] - v[1]); ring.push([v[0], v[1], h(v), 0, L]);
    for (let i = 0; i < planes.length; i++) for (let j = 0; j < i; j++) { const u = f(planes[i], v) - f(planes[j], v), q = f(planes[i], w) - f(planes[j], w); if (u * q >= -1e-6) continue; const t = u / (u - q), m = [v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]; m.push(h(m), t * L, L); if (t > .002 && t < .998 && Math.abs(z + k * f(planes[i], m) - m[2]) < 1e-4) cut.push([t, m]); }
    ring.push(...cut.sort((a, b) => a[0] - b[0]).map((q) => q[1]));
  });
  const far = out ? wider(R, out) : null, q = far || R, faces = [];
  for (const p of planes) { let g = q; const l = Math.hypot(k * p[0], k * p[1], 1); for (const o of planes) if (o !== p) g = inward(g, (v) => f(o, v) - f(p, v)); if (g.length > 2) faces.push({ at: g.map((v) => [v[0], v[1], z + k * f(p, v)]), tri: earcut(g.flat()), n: [p[0] * k / l, p[1] * k / l, 1 / l] }); }
  // Keep the short pieces between nearby cuts too. Leaving one out opens both the board and the underside.
  const edge = []; if (far) { far.forEach((v, i) => { const w = far[(i + 1) % far.length], n = [R[i], R[(i + 1) % R.length]], cuts = [0, 1]; for (let a = 0; a < planes.length; a++) for (let b = 0; b < a; b++) { const u = f(planes[a], v) - f(planes[b], v), g = f(planes[a], w) - f(planes[b], w); if (u * g < -1e-6) cuts.push(u / (u - g)); } cuts.sort((a, b) => a - b); const on = (a, b, t) => { const m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [...m, h(m)]; }; for (let j = 1; j < cuts.length; j++) if (cuts[j] - cuts[j - 1] > 1e-8) edge.push([on(v, w, cuts[j - 1]), on(v, w, cuts[j]), on(...n, cuts[j]), on(...n, cuts[j - 1])]); }); }
  return { ring, faces, edge };
}
