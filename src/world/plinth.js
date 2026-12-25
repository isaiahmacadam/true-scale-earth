// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Pedestals, steps and hewn stones for monuments. 3D made with: Claude Opus 5.6
import { rnd } from './front.js';

// The place of a monument at (x, y) that looks along (fx, fy): pt(u, v, z) is u metres to the right for whoever stands before it and v metres
// towards them. pt.angle is the way it looks, for statues()
export function place(x, y, fx, fy) {
  const l = Math.hypot(fx, fy), a = fx / l, b = fy / l, pt = (u, v, z) => z === undefined ? [x - b * u + a * v, y + a * u + b * v] : [x - b * u + a * v, y + a * u + b * v, z]; pt.angle = Math.atan2(b, a); return pt;
}
const outline = (pt, u, v, w, d) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => pt(u + i * w / 2, v + j * d / 2));

// The side wall of a terrace along its open edges, from the heights of `line` down into the slope outside, which lies to the right of the line.
// Every terrace that lays its own ground needs one: the mapped ground ends there, and whoever stands lower would see the sea below it.
// lip: how far the top course stands out, m
export function footing(s, line, style, { sink = .5, lip = 0, course = .12, solid = true } = {}) {
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.5)), ox = (b[1] - a[1]) / l, oy = (a[0] - b[0]) / l, at = (k) => { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; return [x, y, z, Math.min(z - course, s.height([x, y]) - sink, s.height([x + ox * .6, y + oy * .6]) - sink)]; };
    for (let k = 0; k < n; k++) { const [ax, ay, az, a0] = at(k), [bx, by, bz, b0] = at(k + 1); s.panel([ax, ay, a0], [bx, by, b0], [bx, by, bz], [ax, ay, az], style); }
    if (lip) { const c = [a, b].map(([x, y, z], e) => { const k = (e ? 1 : -1) * lip; return [x - oy * k, y + ox * k, z]; }), out = ([x, y, z], h) => [x + ox * lip, y + oy * lip, z - h], [p, q] = c; s.panel(out(p, course), out(q, course), out(q, 0), out(p, 0), style).panel(p, out(p, 0), out(q, 0), q, style).panel([p[0], p[1], p[2] - course], [q[0], q[1], q[2] - course], out(q, course), out(p, course), style); }
    if (solid) s.walls.push(a[0], a[1], b[0], b[1], Math.max(a[2], b[2]));
  } return s;
}

// a stack of cut blocks round (u, v): [height, width, depth] from the ground up; two rows at the same height give a ledge
export function stack(s, pt, u, v, rows, style, { solid = true, top = true } = {}) {
  const R = rows.map(([z, w, d = w]) => outline(pt, u, v, w, d).map((p) => [...p, z]));
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.panel(R[i][k], R[i][n], R[i + 1][n], R[i + 1][k], style); }
  if (top) s.panel(...R.at(-1), style); if (solid) { let j = 0; for (let i = 1; i < R.length; i++) if (i === R.length - 1 || (rows[i + 1][0] === rows[i][0] && rows[i + 1][1] < rows[i][1] - .1)) { s.solid(R[j].map((p) => p.slice(0, 2)), rows[i][0]); j = i + 1; } } return s;
}
// a rough stone, split and not sawn: its faces are broken by up to `deep` metres. bottom and top: [width, depth]
export function hewn(s, pt, u, v, z0, z1, [w0, d0], [w1, d1], style, { deep = .018, seed = 1, cell = .13, solid = true } = {}) {
  const N = Math.max(2, Math.round((z1 - z0) / cell)), per = (a) => Math.max(2, Math.round(a / cell)), nu = per(w0), nv = per(d0), ring = (t, i) => {
    const w = (w0 + (w1 - w0) * t) / 2, d = (d0 + (d1 - d0) * t) / 2, o = [], z = z0 + (z1 - z0) * t, put = (a, b, k, corner) => { const e = i ? (rnd(k, i, seed) - .5) * 2 * deep : 0, f = corner ? .5 : 1; o.push(pt(u + a + (Math.abs(a) >= w - 1e-6 ? Math.sign(a) * e * f : 0), v + b + (Math.abs(b) >= d - 1e-6 ? Math.sign(b) * e * f : 0), z + (i && i < N ? (rnd(k, i, seed + 7) - .5) * cell * .3 : i ? (rnd(k, seed) - .6) * deep : 0))); };
    for (let k = 0; k < nu; k++) put(-w + 2 * w * k / nu, d, k, !k); for (let k = 0; k < nv; k++) put(w, d - 2 * d * k / nv, k + 40, !k); for (let k = 0; k < nu; k++) put(w - 2 * w * k / nu, -d, k + 80, !k); for (let k = 0; k < nv; k++) put(-w, -d + 2 * d * k / nv, k + 120, !k); return o;
  }, R = Array.from({ length: N + 1 }, (_, i) => ring(i / N, i)), flat = (...p) => s.raw(p.flatMap(([x, y, z]) => [x, z, -y]), style);
  for (let i = 0; i < N; i++) for (let k = 0, n = R[0].length; k < n; k++) { const q = (k + 1) % n; if ((i + k) % 2) { flat(R[i][k], R[i][q], R[i + 1][q]); flat(R[i][k], R[i + 1][q], R[i + 1][k]); } else { flat(R[i][k], R[i][q], R[i + 1][k]); flat(R[i][q], R[i + 1][q], R[i + 1][k]); } }
  const c = pt(u, v, z1 + deep * .4); if (solid) s.solid(outline(pt, u, v, w0, d0), z1); R[N].forEach((p, k) => flat(p, R[N][(k + 1) % R[N].length], c)); return s;
}
// something turned on a lathe round (u, v): [height, radius] from the ground up. `flute` cuts grooves, `from` and `to` leave a part of the round out
export function turned(s, pt, u, v, rows, style, { from = 0, to = 2 * Math.PI, m = 24, flute = 0 } = {}) {
  const R = rows.map(([z, r]) => Array.from({ length: m + 1 }, (_, i) => { const t = from + (to - from) * i / m, q = r * (1 - flute * (i % 2)); return pt(u + Math.cos(t) * q, v + Math.sin(t) * q, z); })), P = ([x, y, z]) => [x, z, -y];
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < m; i++) { const [a, b, c, d] = [R[j][i + 1], R[j][i], R[j + 1][i], R[j + 1][i + 1]].map(P); if (rows[j][1] > 1e-3) s.raw([...a, ...b, ...c], style); if (rows[j + 1][1] > 1e-3) s.raw([...a, ...c, ...d], style); } return s;
}
