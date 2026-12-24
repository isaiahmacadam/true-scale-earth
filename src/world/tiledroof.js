// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Curved tiled roofs in the Chinese manner: eaves that hang a little and rise at the corners, hipped or with gables above the hips, tent roofs over
// pavilions with three to twelve sides, and covered walks along a bent line. Everything is drawn into a Front (see front.js): F for the shape that is always
// there, D for the rows of tiles that are only worth it from close by. D may be null.
import { frame } from './front.js';

const lerp = (a, b, t) => a + (b - a) * t, hang = (q) => .45 * q + .55 * q * q;
// A rectangle to build on: o is one corner, `a` its direction, W and L its sides. Gives (u, v, z) => a place in the city.
export const plot = ([x, y], a, W, L) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v, z) => [x + c * u - s * v, y + s * u + c * v, z]; P.W = W; P.L = L; return P; };
const ring = (P, d) => [[d, d], [P.W - d, d], [P.W - d, P.L - d], [d, P.L - d]];
// the four walls of a house that stand d inside the plot, looking outwards
export const wallsOf = (P, d) => ring(P, d).map((a, i, o) => frame(P(...a, 0), P(...o[(i + 1) % 4], 0)));

// Roof around the plot from the eaves at d0 up to d1. m: { tile, ridge, soffit }
export function skirt(F, D, P, d0, d1, z0, z1, lift, m, { n = D ? 12 : 4, step = .42, deep = 1.25 } = {}) {
  const R = D ? 4 : 2, at = (i, t, q) => { const d = lerp(d0, d1, q), a = ring(P, d)[i], b = ring(P, d)[(i + 1) % 4]; return P(lerp(a[0], b[0], t), lerp(a[1], b[1], t), z0 + (z1 - z0) * hang(q) + lift * Math.abs(2 * t - 1) ** 8 * (1 - q) ** 2); };
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < n; k++) for (let r = 0; r < R; r++) F.quad(at(i, k / n, r / R), at(i, (k + 1) / n, r / R), at(i, (k + 1) / n, (r + 1) / R), at(i, k / n, (r + 1) / R), m.tile);
    for (let k = 0; k < n; k++) { const a = at(i, k / n, 0), b = at(i, (k + 1) / n, 0), dn = (p) => [p[0], p[1], p[2] - .2], p = ring(P, d0 + deep)[i], q = ring(P, d0 + deep)[(i + 1) % 4], e = (t) => P(lerp(p[0], q[0], t), lerp(p[1], q[1], t), z0 - .28); F.quad(dn(a), dn(b), b, a, m.ridge).quad(e(k / n), e((k + 1) / n), dn(b), dn(a), m.soffit); }
    for (let r = 0; r < R; r++) { const a = at(i, 0, r / R), b = at(i, 0, (r + 1) / R), up = (p, x, y, h) => [p[0] + x, p[1] + y, p[2] + h]; for (const [x, y] of [[.12, 0], [0, .12]]) F.quad(up(a, -x, -y, .02), up(a, x, y, .24), up(b, x, y, .24), up(b, -x, -y, .02), m.ridge); }
    if (!D) continue; const len = i % 2 ? P.L : P.W, l0 = len - 2 * d0, c = Math.round(l0 / step);
    for (let k = 1; k < c; k++) { const t = k / c, x = Math.min(t, 1 - t) * l0, T = (q) => { const d = (d1 - d0) * q; return (t * l0 - d) / (l0 - 2 * d); }; for (let r = 0; r < 4; r++) { const e = (r + 1) / 4; if (x < (d1 - d0) * e) break; tileRow(D, at(i, T(r / 4), r / 4), at(i, T(e), e), at(i, T(r / 4) + .01, r / 4), m.tile); } }
  }
}
// one row of round tiles from a to b; `side` shows which way is across
function tileRow(D, a, b, side, tile) { const x = side[0] - a[0], y = side[1] - a[1], l = Math.hypot(x, y) || 1, X = x / l * .055, Y = y / l * .055; D.quad([a[0] - X, a[1] - Y, a[2] + .05], [a[0] + X, a[1] + Y, a[2] + .05], [b[0] + X, b[1] + Y, b[2] + .05], [b[0] - X, b[1] - Y, b[2] + .05], tile); }

// The whole roof of a hall: hips up to `gi` from the eaves, above them two slopes with a gable at each end; the ridge runs along v.
export function hall(F, D, P, d0, z0, zr, { gi = 3.2, lift = .6, m, step = .42, deep = 1.25 }) {
  const d1 = d0 + gi, W = P.W, L = P.L, zg = z0 + (zr - z0) * .28, v0 = d1 + .4, v1 = L - d1 - .4, half = [0, .33, .67, 1].map((q) => [lerp(d1 - .2, W / 2, q), zg - .1 + (zr - zg) * hang(q)]); skirt(F, D, P, d0, d1, z0, zg, lift, m, { step, deep });
  for (const e of [0, 1]) { const Q = (v, [u, z], h = 0) => P(e ? W - u : u, v, z + h), put = (E, a, b, c, d, s) => e ? E.quad(a, b, c, d, s) : E.quad(b, a, d, c, s);
    for (let k = 0; k < 3; k++) { const [p, q] = [half[k], half[k + 1]]; put(F, Q(v0 - .7, p), Q(v1 + .7, p), Q(v1 + .7, q), Q(v0 - .7, q), m.tile); if (D) for (let v = v0 - .5; v < v1 + .6; v += step) tileRow(D, Q(v, p), Q(v, q), Q(v + .1, p), m.tile);
      for (const v of [v0 - .72, v1 + .72]) F.quad(Q(v, p, -.3), Q(v, q, -.3), Q(v, q, .22), Q(v, p, .22), m.ridge); for (const v of [v0 - .6, v1 + .6]) put(F, Q(v - .14, p, .22), Q(v + .14, p, .22), Q(v + .14, q, .22), Q(v - .14, q, .22), m.ridge); } }
  const low = zg - .7; for (const [v, e] of [[v0, 0], [v1, 1]]) { const o = [...half, ...half.slice(0, -1).reverse().map(([u, z]) => [W - u, z])].map(([u, z]) => P(u, v, z - .02)); for (let i = 0; i + 1 < o.length; i++) { const dn = (p) => [p[0], p[1], low], q = [dn(o[i]), dn(o[i + 1]), o[i + 1], o[i]]; F.quad(...(e ? [q[1], q[0], q[3], q[2]] : q), m.gable || m.soffit); } }
  const r = frame(P(W / 2, v1 + .8, 0), P(W / 2, v0 - .8, 0)); F.block(r, 0, zr - .2, r.l, zr + .35, -.17, .17, m.ridge, { back: true });
  D && [[.1, 1], [r.l - .1, -1]].forEach(([u, e]) => D.shape(r, [[0, .25], [1, .25], [.9, .65], [.5, .75], [.45, 1.05], [.75, 1.25], [.35, 1.3], [.05, .95]].map(([x, z]) => [u + e * x, zr + z]), -.13, .13, m.ridge)); return { v0, v1, gable: zg };
}

// A tent roof over a pavilion with n sides, radius R at the eaves, first corner at angle `a`; it steepens towards the knob on top.
export function tent(F, D, [cx, cy], R, n, a, z0, z1, lift, m) {
  const K = D ? 8 : 2, S = D ? 6 : 2, corner = (i, r) => [cx + Math.cos(a + i / n * 2 * Math.PI) * r, cy + Math.sin(a + i / n * 2 * Math.PI) * r], rise = (q) => .32 * q + .68 * q ** 2.3;
  const at = (i, t, q) => { const w = Math.abs(2 * t - 1) ** 4 * (1 - q) ** 2, r = R * (1 - q * .96) * (1 + .1 * w), p = corner(i, r), s = corner(i + 1, r); return [lerp(p[0], s[0], t), lerp(p[1], s[1], t), z0 + (z1 - z0) * rise(q) + lift * w]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < K; k++) for (let r = 0; r < S; r++) F.quad(at(i, k / K, r / S), at(i, (k + 1) / K, r / S), at(i, (k + 1) / K, (r + 1) / S), at(i, k / K, (r + 1) / S), m.tile);
    for (let k = 0; k < K; k++) { const dn = (p, h) => [p[0], p[1], p[2] - h], p = at(i, k / K, 0), q = at(i, (k + 1) / K, 0), c = [cx, cy, z0 + .5]; F.quad(dn(p, .16), dn(q, .16), q, p, m.ridge).tri(dn(q, .16), dn(p, .16), c, m.soffit); }
    // the ridge over the corner, drawn out into a horn
    const e = [Math.cos(a + i / n * 2 * Math.PI), Math.sin(a + i / n * 2 * Math.PI)], x = -e[1] * .09, y = e[0] * .09, up = (p, s, h) => [p[0] + x * s, p[1] + y * s, p[2] + h], tip = at(i, 0, 0), line = [[tip[0] + e[0] * R * .16, tip[1] + e[1] * R * .16, tip[2] + lift * .75 + .15], ...Array.from({ length: S + 1 }, (_, r) => at(i, 0, r / S))];
    for (let r = 0; r + 1 < line.length; r++) { const [p, q] = [line[r], line[r + 1]], k = r ? 1 : .35; for (const s of [-1, 1]) F.quad(up(p, s * k, -.05), up(q, s, -.05), up(q, s, .2), up(p, s * k, .2), m.ridge); F.quad(up(p, -k, .2), up(p, k, .2), up(q, 1, .2), up(q, -1, .2), m.ridge); }
    if (D) { const w = Math.hypot(...[0, 1].map((j) => corner(0, R)[j] - corner(1, R)[j])), c = Math.round(w / .3); for (let k = 1; k < c; k++) for (let r = 0; r < S; r++) { const t = k / c, q0 = r / S, q1 = (r + 1) / S, x0 = (t - .5) * w, T = (q) => .5 + x0 / (w * (1 - q * .96)); if (Math.abs(T(q1) - .5) > .5) break; tileRow(D, at(i, T(q0), q0), at(i, T(q1), q1), at(i, T(q0) + .01, q0), m.tile); } }
  }
  for (const [r, h0, h1] of [[.2, -.1, .18], [.12, .18, .34], [.22, .34, .62], [.1, .62, .78]]) F.prism(Array.from({ length: D ? 8 : 5 }, (_, i) => [cx + Math.cos(i / (D ? 8 : 5) * 2 * Math.PI) * r, cy + Math.sin(i / (D ? 8 : 5) * 2 * Math.PI) * r]), z1 + h0, z1 + h1, m.ridge);
}

// The line `d` to the left of a bent path, mitred at its corners.
export const beside = (path, d) => path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], u = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, n0 = i ? u(a, p) : u(p, b), n1 = i < path.length - 1 ? u(p, b) : n0, k = Math.max(.35, 1 + n0[0] * n1[0] + n0[1] * n1[1]); return [p[0] + (n0[0] + n1[0]) / k * d, p[1] + (n0[1] + n1[1]) / k * d]; });
// A saddle roof along a path: half width w, eaves z0, ridge z1
export function walk(F, D, path, w, z0, z1, m, { ends = true } = {}) {
  const line = (d, z) => beside(path, d).map((p) => [...p, z]), mid = z0 + (z1 - z0) * .42;
  for (const e of [-1, 1]) { const [a, b, c, s] = [line(e * w, z0), line(e * w * .5, mid), line(0, z1), line(e * w * .55, z0 - .1)], put = (E, p, q, r, t, st) => e < 0 ? E.quad(p, q, r, t, st) : E.quad(q, p, t, r, st), dn = (p) => [p[0], p[1], p[2] - .12];
    for (let i = 0; i + 1 < path.length; i++) { put(F, a[i], a[i + 1], b[i + 1], b[i], m.tile); put(F, b[i], b[i + 1], c[i + 1], c[i], m.tile); put(F, dn(a[i]), dn(a[i + 1]), a[i + 1], a[i], m.ridge); put(F, s[i], s[i + 1], dn(a[i + 1]), dn(a[i]), m.soffit);
      if (D) { const l = Math.hypot(a[i + 1][0] - a[i][0], a[i + 1][1] - a[i][1]), n = Math.max(1, Math.round(l / .34)), at = (p, t) => p[i].map((v, j) => lerp(v, p[i + 1][j], t)); for (let k = 0; k < n; k++) { const t = (k + .5) / n; tileRow(D, at(a, t), at(b, t), at(a, t + .02), m.tile); tileRow(D, at(b, t), at(c, t), at(b, t + .02), m.tile); } } } }
  const ceil = [line(-w * .55, z0 - .1), line(w * .55, z0 - .1)]; for (let i = 0; i + 1 < path.length; i++) { F.quad(ceil[0][i + 1], ceil[0][i], ceil[1][i], ceil[1][i + 1], m.soffit); F.block(frame(path[i], path[i + 1]), 0, z1 - .08, Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]), z1 + .2, -.1, .1, m.ridge, { back: true, under: false }); }
  if (ends) for (const [i, j] of [[0, 1], [path.length - 1, path.length - 2]]) { const f = [line(-w, z0)[i], line(w, z0)[i], line(0, z1)[i], line(-w * .5, mid)[i], line(w * .5, mid)[i]]; const [a, b, c, d, e] = f, dn = (p) => [p[0], p[1], p[2] - .12], t = (...q) => j > i ? F.tri(q[1], q[0], q[2], m.ridge) : F.tri(...q, m.ridge); t(dn(a), dn(b), d); t(dn(b), e, d); t(d, e, c); }
}
