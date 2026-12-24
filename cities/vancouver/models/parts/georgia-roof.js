// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The top of the hotel of 1927 at 801 West Georgia Street: the balustrade with its vases, the roofs, the rooms and the garden up there, the low part behind.
// Source: openly licensed photos of 2011 to 2018 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: the garden and the walls of the rooms on the roof, of which the scan has only the heights; machines on the low part.
// 3D made with: Claude Opus 5.6
import { frame as between, rnd } from '../../../../src/world/front.js';
import { flat, wall } from '../../../../src/world/gothic.js';
import { lathe } from '../../../../src/world/classical.js';
import { make } from './hotels-parts.js';
import { ATTIC, BACK, brick, COLS, frame, georgia, H, howe, IN, left, metal, pale, pane, plain, pt, rear, shade, stone, strip, tar, W } from './georgia-parts.js';

const ROOF = 69.25, TOP = 70.42, THICK = .35, HOLE = [69.46, 70.2], wood = { c: '#8a7a62', r: .85 }, deck = { c: '#8f8a80', r: .9 }, planter = { c: '#55585a', r: .7 }, render = { c: '#a9a59a', r: .9 };
const urn = (F, f, u, d, z = TOP) => { const c = f(u, 0, d); F.block(f, u - .3, z, u + .3, z + .3, d - .3, d + .3, stone, { back: true, under: false }); lathe(F, c, F.far ? [[.2, z + .3], [.42, z + .9], [.3, z + 1.3], [.02, z + 1.5]] : [[.25, z + .3], [.12, z + .45], [.3, z + .6], [.41, z + .78], [.36, z + 1], [.41, z + 1.05], [.28, z + 1.16], [.16, z + 1.27], [.19, z + 1.38], [.02, z + 1.5]], stone, { sides: F.far ? 6 : 12 }); };
// one side of the balustrade: f its outer face, g the same from the roof with u the other way; from u0 to u1
function rail(F, f, g, u0, u1, cols, i0, i1) {
  const holes = F.far ? [] : cols.map((m) => m); wall(F, f, u0, u1, 69.02, TOP - .14, holes.map((m) => [flat(m, .63, ...HOLE), 0]), stone); wall(F, g, -i1, -i0, ROOF - .02, TOP - .14, holes.map((m) => [flat(-m, .63, ...HOLE), 0]), stone);
  if (F.far) for (const m of cols) for (let i = 0; i < 4; i++) F.rect(f, m - .58 + i * .3, HOLE[0], m - .38 + i * .3, HOLE[1], .01, shade);
  for (const m of holes) { const [a, b, z0, z1] = [m - .63, m + .63, ...HOLE], q = (u, z) => f(u, z, 0), r = (u, z) => f(u, z, -THICK); F.quad(q(a, z0), r(a, z0), r(a, z1), q(a, z1), stone).quad(r(b, z0), q(b, z0), q(b, z1), r(b, z1), stone).quad(q(a, z0), q(b, z0), r(b, z0), r(a, z0), stone).quad(r(a, z1), r(b, z1), q(b, z1), q(a, z1), stone); for (let i = 0; i < 5; i++) { const u = m + (i - 2) * .25; F.block(f, u - .035, z0, u + .035, z1, -THICK / 2 - .035, -THICK / 2 + .035, stone, { back: true, top: false, under: false }); F.fine(() => lathe(F, f(u, 0, -THICK / 2), [[.075, z0], [.095, z0 + .22], [.052, z0 + .52], [.075, z1]], stone, { sides: 6 })); } }
}
function top(F, s) {
  const over = [[0, .06, TOP - .14], [.06, .06, TOP - .11], [.06, 0, TOP]].map(([, o, z]) => [o, z]), P = [[0, TOP - .14], [.06, TOP - .12], [.06, TOP - .02], [0, TOP], [-THICK, TOP], [-THICK - .05, TOP - .03], [-THICK - .05, TOP - .11], [-THICK, TOP - .14]], line = [[0, BACK], [0, 0], [W, 0], [W, H]].map((p) => pt(...p));
  F.cornice(line, F.far ? [[0, TOP - .14], [.05, TOP], [-THICK, TOP]] : P, stone, { closed: false });
  rail(F, georgia, rear(THICK), 0, W, COLS.georgia, THICK, W - THICK); rail(F, howe, left(W - THICK), 0, H, COLS.howe, THICK, H - THICK); const inner = Object.assign((u, z, d = 0) => pt(THICK + d, u).concat(z), {}); rail(F, left(), inner, -BACK, 0, [-14.4, -10.3, -6.4, -2.6], -BACK + THICK, -THICK);
  // plain brick rims at the back
  const rim = (a, b) => { const f = between(pt(...a), pt(...b)), z = 69.95; F.rect(f, 0, 68.98, f.l, z, 0, brick).quad(f(0, z, 0), f(f.l, z, 0), f(f.l, z, -.3), f(0, z, -.3), shade).quad(f(f.l, ROOF - .02, -.3), f(0, ROOF - .02, -.3), f(0, z, -.3), f(f.l, z, -.3), pale); }; rim([IN, BACK], [0, BACK]); rim([IN, H], [IN, BACK]); rim([W, H], [IN, H]);
  F.quad(...[[0, 0], [W, 0], [W, BACK], [0, BACK]].map((p) => [...pt(...p), ROOF]).reverse(), tar).quad(...[[IN, BACK], [W, BACK], [W, H], [IN, H]].map((p) => [...pt(...p), ROOF]).reverse(), tar);
  urn(F, georgia, .32, -.32); urn(F, georgia, W - .32, -.32); urn(F, howe, H - .32, -.32);
  // rooms on the roof: lift and stairs, machines behind slats, and the lounge that opens to the garden
  const box = ([x0, n0, x1, n1], z, st, cap = tar) => { const p = [[x0, n0], [x1, n0], [x1, n1], [x0, n1]].map((q) => pt(...q)); for (let i = 0; i < 4; i++) { const f = between(p[(i + 1) % 4], p[i]), g = between(p[i], p[(i + 1) % 4]), k = g(1, 0, 1), h = (k[0] - (p[0][0] + p[2][0]) / 2) ** 2 + (k[1] - (p[0][1] + p[2][1]) / 2) ** 2, e = f(1, 0, 1), j = (e[0] - (p[0][0] + p[2][0]) / 2) ** 2 + (e[1] - (p[0][1] + p[2][1]) / 2) ** 2, w = j > h ? f : g; F.rect(w, 0, ROOF, w.l, z, 0, st); if (st === metal) F.fine(() => { for (let y = ROOF + .5; y < z - .1; y += .3) F.block(w, 0, y, w.l, y + .1, 0, .06, pale, { back: false, ends: false }); }); } F.flat(p.map((q) => [...q, z]), cap); return p; };
  box([16.7, 9, 29.7, 18], 75.5, render); box([19.7, 18, 28.7, 28], 75, metal); box([21.7, 28, 31.7, 45], 73.6, render);
  const g = Object.assign((u, z, d = 0) => [...pt(u, 9 - d), z], {}), e = Object.assign((u, z, d = 0) => [...pt(31.7 + d, u), z], {}); for (const [w, a, b] of [[g, 17.3, 29.1], [e, 28.6, 44.4]]) { const n = Math.round((b - a) / 1.5); for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n; F.rect(w, u + .05, ROOF + .15, v - .05, ROOF + 2.6, .03, pane(.6, i, a * 3, 5)); if (!F.far) F.block(w, u - .05, ROOF, u + .05, ROOF + 2.7, 0, .08, frame, { back: false }); } }
  // a deck, a trellis along both streets, green in long boxes
  F.quad(...[[1.2, 1.2], [W - 1.2, 1.2], [W - 1.2, 8.4], [1.2, 8.4]].map((p) => [...pt(...p), ROOF + .04]).reverse(), deck); if (F.far) return;
  for (const [w, a, b] of [[georgia, 3, 21], [howe, 12, 40]]) { const n = Math.round((b - a) / 3); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; for (const d of [-1.3, -3.7]) F.block(w, u - .07, ROOF, u + .07, ROOF + 2.6, d - .07, d + .07, wood, { back: true, top: false, under: false }); F.block(w, u - .05, ROOF + 2.6, u + .05, ROOF + 2.78, -4.1, -.9, wood, { back: true }); } for (const d of [-1.3, -3.7]) F.block(w, a - .3, ROOF + 2.45, b + .3, ROOF + 2.6, d - .1, d + .1, wood, { back: true }); F.fine(() => { for (let i = 0; i < (b - a) / .5; i++) F.block(w, a + i * .5, ROOF + 2.78, a + i * .5 + .06, ROOF + 2.84, -4.1, -.9, wood, { back: true }); }); }
  for (const [w, a, b] of [[georgia, 1.6, 33.6], [howe, 4, 42]]) for (let u = a; u < b; u += 4) F.block(w, u, ROOF, u + 3.4, ROOF + .55, -1.05, -.5, planter, { back: true, under: false });
}
// the low part behind, between the hotel and its new neighbours
function low(F, s) {
  const N = 33.5, w = left(), bare = (f, a, b, z0, z1, st = plain) => F.rect(f, a, z0, b, z1, 0, st); bare(w, -45, -BACK, 28, 45.0); bare(w, -45, -N, 45.0, 46.9);
  const p = (x, n, z) => [...pt(x, n), z]; F.quad(p(0, N, 44), p(IN, N, 44), p(IN, BACK, 44), p(0, BACK, 44), tar).quad(p(0, 45, 46.5), p(IN, 45, 46.5), p(IN, N, 46.5), p(0, N, 46.5), tar); const r = left(.3), g = (x) => (u, z, d = 0) => [...pt(x + d, u), z]; F.quad(w(-N, 45, 0), w(-BACK, 45, 0), w(-BACK, 45, -.3), w(-N, 45, -.3), shade).rect(g(.3), BACK, 43.9, N, 45, 0, pale); F.quad(w(-45, 46.9, 0), w(-N, 46.9, 0), w(-N, 46.9, -.3), w(-45, 46.9, -.3), shade).rect(g(.3), N, 46.4, 45, 46.9, 0, pale); bare(georgiaAt(N), 0, IN, 43.9, 46.9); bare(rear(45), -IN, 0, 28, 46.9); bare(left(IN), -H, -45, 28, 41.6); F.rect(rear(N + .3), -IN, 46.4, 0, 46.9, 0, pale).quad(...[[0, N], [IN, N], [IN, N + .3], [0, N + .3]].map(([x, n]) => p(x, n, 46.9)).reverse(), shade);
  if (F.far) return; for (const [x, n, l, b, h, z] of [[4, 22, 4, 2.4, 1.8, 44], [11, 22, 5, 2.6, 2.2, 44], [6, 28.5, 3, 3, 1.5, 44], [13.5, 29, 3.4, 2, 1.7, 44], [5, 39, 4, 3, 2, 46.5], [12.5, 39.5, 5, 2.4, 1.6, 46.5]]) { const f = georgiaAt(n - b / 2); F.block(f, x - l / 2, z, x + l / 2, z + h, -b, 0, metal, { back: true, under: false }); F.fine(() => { for (let i = 1; i < 6; i++) F.rect(f, x - l / 2 + .15, z + h * i / 6 - .05, x + l / 2 - .15, z + h * i / 6, .01, pale); for (const e of [-.25, .25]) lathe(F, f(x + l * e, 0, -b / 2), [[.55, z + h], [.55, z + h + .22], [.02, z + h + .2]], pale, { sides: 12 }); }); }
}
const georgiaAt = (n) => (u, z, d = 0) => [...pt(u, n - d), z];
export function base(s) {
  for (const [x, n, r] of [[2.4, 3, 1], [23, 1.3, 1.1], [27, 1.3, .9], [31, 1.4, 1.1], [34.6, 6, 1], [W - 1.3, 9.5, 1], [W - 1.3, 43, 1.1]]) s.tree(...pt(x, n), 2.6 + rnd(x * 3, n) * .9, r, 19, ROOF + .3);
  for (const [f, a, b] of [[georgia, 1.6, 33.6], [howe, 4, 42]]) for (let u = a; u < b; u += 4) for (const k of [.6, 1.7, 2.8]) { const p = f(u + k, 0, -.78); s.shrub(p[0], p[1], ROOF + .5, .5, .75 + rnd(u * 5, k * 9) * .4); }
  const [x, y] = pt(21.9, 2.1); s.kit.rod([x, ROOF, -y], [x, ROOF + 6.2, -y], .05, { c: '#e3e3df', r: .4 }, 8); s.kit.ball(.09, { c: '#c39a4a', r: .3, m: .5 }, x, ROOF + 6.28, -y, 8); s.flag('canada', x, y, ROOF + 6.1, 2.4);
}
export const parts = [make([...pt(W / 2, H * .4), 71], 30, top), make([...pt(10, 31), 40], 20, low)];
