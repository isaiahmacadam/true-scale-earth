// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ground laid over an outline whose corners lie at different heights: a plaza between a sloping street and a level deck. Only
// the outline has heights. Cut into triangles from edge to edge, such a place gets long thin ones that tip a little one way
// and the other, and paving on them looks like waves. So points are laid inside, their heights follow from all of the outline (mean value
// coordinates, Floater 2003), and the triangles are turned until they are as compact as they can be (Delaunay). The outline
// keeps its lines, so neighbours still fit.
const STEP = 4.5, FLAT = .025, CLEAR = 1.7, ENOUGH = .012;      // m between points inside, m off a plane that nobody sees, m between a point and the outline, m by which a point has to change something
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);

// the plane that fits the outline best: is anything off it?
function plane(p) {
  const n = p.length, m = [0, 1, 2].map((k) => p.reduce((s, q) => s + q[k], 0) / n); let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0; for (const q of p) { const x = q[0] - m[0], y = q[1] - m[1], z = q[2] - m[2]; xx += x * x; xy += x * y; yy += y * y; xz += x * z; yz += y * z; }
  const d = xx * yy - xy * xy || 1, a = (xz * yy - yz * xy) / d, b = (yz * xx - xz * xy) / d; return p.every((q) => Math.abs(m[2] + a * (q[0] - m[0]) + b * (q[1] - m[1]) - q[2]) < FLAT);
}
const inside = (x, y, p) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const off = (x, y, p) => { let d = 1e9; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ux = b[0] - a[0], uy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(a[0] + ux * t - x, a[1] + uy * t - y)); } return d; };
function level(x, y, p) {
  let sum = 0, z = 0; const n = p.length, v = p.map((q) => { const a = q[0] - x, b = q[1] - y; return [a, b, Math.hypot(a, b)]; }), half = v.map((a, i) => { const b = v[(i + 1) % n], s = a[0] * b[1] - a[1] * b[0], c = a[0] * b[0] + a[1] * b[1]; return Math.abs(s) < 1e-9 ? 0 : (a[2] * b[2] - c) / s; });
  for (let i = 0; i < n; i++) { const w = (half[(i + n - 1) % n] + half[i]) / v[i][2]; sum += w; z += w * p[i][2]; } const lo = Math.min(...p.map((q) => q[2])), hi = Math.max(...p.map((q) => q[2])); return Math.max(lo, Math.min(hi, z / sum));
}

// does the plain way of filling the outline leave a fold that the eye takes for a wave: longer than 9 m, .8 degrees or more?
function folded(p, tri) {
  const side = new Map(), slope = ([a, b, c]) => { const [A, B, C] = [p[a], p[b], p[c]], w = cross(A, B, C) || 1e-9, u = B[2] - A[2], v = C[2] - A[2]; return [(u * (C[1] - A[1]) - v * (B[1] - A[1])) / w, (v * (B[0] - A[0]) - u * (C[0] - A[0])) / w]; };
  return tri.some((t) => { const g = slope(t); return t.some((a, e) => { const b = t[(e + 1) % 3], k = Math.min(a, b) * 65536 + Math.max(a, b), h = side.get(k); side.set(k, g); return h && Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]) > 9 && Math.hypot(g[0] - h[0], g[1] - h[1]) > .014; }); });
}
// p: the outline, counter-clockwise, [x, y, z]; tri: its triangles as numbers of corners. Returns { p, tri }, with points added where that helps
export function even(p, tri) {
  if (tri.length < 3 || plane(p) || !folded(p, tri)) return { p, tri };
  const all = [...p], T = [], side = new Map(), key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a), round = (t) => (cross(all[t[0]], all[t[1]], all[t[2]]) < 0 ? [t[0], t[2], t[1]] : t);
  const each = (i, f) => T[i].forEach((a, e) => f(key(a, T[i][(e + 1) % 3]))), put = (i, t) => { T[i] = round(t); each(i, (k) => (side.get(k) || side.set(k, []).get(k)).push(i)); }, drop = (i) => each(i, (k) => { const l = side.get(k); l.splice(l.indexOf(i), 1); });
  // Turns the edge between two triangles whenever the corners across from it add up to more than half a circle, and then looks at the four edges around
  const settle = (queue) => { while (queue.length) {
    const k = queue.pop(), l = side.get(k); if (!l || l.length !== 2) continue; const [i, j] = l, a = Math.floor(k / 65536), b = k % 65536, c = T[i].find((v) => v !== a && v !== b), d = T[j].find((v) => v !== a && v !== b), [A, B, C, D] = [a, b, c, d].map((v) => all[v]);
    const ang = (o) => Math.atan2(Math.abs(cross(o, A, B)), (A[0] - o[0]) * (B[0] - o[0]) + (A[1] - o[1]) * (B[1] - o[1])); if (ang(C) + ang(D) < Math.PI + 1e-6 || cross(C, D, A) * cross(C, D, B) > -1e-3 || cross(A, B, C) * cross(A, B, D) >= 0) continue;
    drop(i); drop(j); put(i, [c, d, a]); put(j, [c, d, b]); queue.push(key(a, c), key(c, b), key(b, d), key(d, a));
  } };
  const split = (k, q, parts) => { const n = all.push(q) - 1, now = []; drop(k); parts.map((t) => t.map((v) => v ?? n)).forEach((t, i) => { const m = i ? T.length : k; put(m, t); each(m, (e) => now.push(e)); }); settle(now); return n; };
  tri.forEach((t) => put(T.length, t)); settle([...side.keys()]);
  // long straight sides get points too, on the line itself, the same for the neighbour on the other side of it
  p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP); let from = i; for (let m = 1; m < n; m++) { const k = side.get(key(from, j))?.[0]; if (k === undefined) return; const c = T[k].find((v) => v !== from && v !== j); from = split(k, [0, 1, 2].map((d) => a[d] + (b[d] - a[d]) * m / n), [[from, null, c], [null, j, c]]); } });
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  // where a fold is left after that, 1 cm was enough to see along a long side: then every point counts
  for (const enough of [ENOUGH, .001]) if (enough === ENOUGH || folded(all, T)) for (let j = 0, y = y0 + STEP * .6; y < y1; y += STEP * .87, j++) for (let x = x0 + STEP * (j % 2 ? .35 : .85); x < x1; x += STEP) {
    if (!inside(x, y, p) || off(x, y, p) < CLEAR) continue; const q = [x, y, level(x, y, p)], k = T.findIndex((t) => t.every((_, i) => cross(all[t[i]], all[t[(i + 1) % 3]], q) > 1e-4)); if (k < 0) continue; const [a, b, c] = T[k], [A, B, C] = [a, b, c].map((v) => all[v]), w = cross(A, B, C);
    if (Math.abs((cross(B, C, q) * A[2] + cross(C, A, q) * B[2] + cross(A, B, q) * C[2]) / w - q[2]) > enough) split(k, q, [[a, b, null], [b, c, null], [c, a, null]]);
  }
  return { p: all, tri: T };
}
