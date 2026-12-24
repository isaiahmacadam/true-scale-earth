// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Chinese Cultural Centre between East Pender Street, Carrall Street and the classical garden: two wings of grey concrete with round columns,
// 1980, joined by an upper floor over an open passage, galleries behind red railings all around, a hall of 1986 on the roof of the western wing; and
// the museum on Columbia Street, 1998, with two storeys of green tiled roofs one above the other. Outlines, floors, roofs and ridges: federal laser
// scan of 2016. Columns, bands, railings and colours: photos of 2005, 2013, 2016 and 2025, looked at only. The sides towards Carrall Street and the
// garden and the ground floor of the museum are guesses. The white gate in front came from the world's fair of 1986: its
// place, columns and panels are measured, the reliefs and the lions on the columns are simple stand-ins of our own. 3D made with: Claude Opus 5.6
import { letters, textWidth, st } from '../../../src/world/oldfront.js';
import { later } from '../../../src/world/later.js';
import { Front, frame, inset, rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';

export const at = { x: 1282, y: -512, radius: 78 };

const GREY = st('#a39d92', { r: .95, finish: FINISH.concrete }), PALE = st('#b2aca0', { r: .92 }), ROOF = st('#8f8c85', { r: .95 }), RED = st('#a3262b', { r: .6 }), FRAME = st('#2b2d2e', { r: .55 }), CEIL = st('#8d877c', { r: .95 }), DECK = st('#7d7870', { r: .95 }), PAVE = st('#7c4f42', { r: .92, finish: FINISH.pavers }), SIGN = st('#4a4b4b', { r: .8 }), INK = st('#f0eee6', { r: .5, glow: .5 }), LANTERN = st('#c5281f', { r: .6, glow: .35 }), GOLD = st('#d8a53c', { r: .5 });
const GLASS = [st('#5b482e', { r: .1, m: .35, glow: .36 }), st('#39444a', { r: .07, m: .5, glow: .1 }), st('#4b585d', { r: .07, m: .5, glow: .06 })], TILE = st('#33695d', { r: .4 }), RIDGE = st('#28554a', { r: .45 }), STONE = st('#aaa598', { r: .92, finish: FINISH.blocks }), TRIM = st('#bdb8ab', { r: .9 }), BEIGE = st('#beb3a0', { r: .92 }), BRICK = st('#a5523d', { r: .9 }), WHITE = st('#dedcd3', { r: .8 });
const pane = (...k) => GLASS[rnd(...k) < .3 ? 0 : 1 + Math.floor(rnd(...k, 5) * 2)];

// --- the centre. Kind of every side: g gallery, p gallery over the open passage, n a neighbour stands against it
const HALL = [[[1293.2, -498], 'g'], [[1293, -509.6], 'g'], [[1306.9, -509.9], 'n'], [[1307.7, -474.8], 'g'], [[1290.9, -474.4], 'g'], [[1290.7, -483.4], 'g'], [[1285.3, -483.3], 'p'], [[1275.5, -483.1], 'g'], [[1268.7, -482.9], 'g'], [[1268.9, -473.8], 'g'], [[1226.8, -472.8], 'g'], [[1226.6, -481.6], 'g'], [[1217.4, -481.4], 'g'], [[1216.4, -521.9], 'g'], [[1225.1, -522.1], 'g'], [[1225.1, -524.4], 'g'], [[1254.2, -525.1], 'g'], [[1254.2, -523.3], 'g'], [[1264.9, -523.5], 'g'], [[1265.1, -518.1], 'g'], [[1267.4, -518.2], 'g'], [[1267.6, -508.4], 'g'], [[1265.3, -508.3], 'g'], [[1265.6, -497.3], 'g'], [[1275.2, -497.6], 'p'], [[1284.9, -497.8], 'g']], OUT = HALL.map((p) => p[0]), IN = inset(OUT, 1.7);
const LOW = 7.65, UP = 8.45, EAVE = 11.15, TOP = 12.5;
function hall(F, D, s, G) {
  const N = OUT.length; F.flat(OUT.map((p) => [...p, 11.8]), ROOF); F.flat(OUT.map((p) => [...p, G + .05]), PAVE).flat([[1268.9, -472.6], [1268.7, -482.9], [1290.7, -483.4], [1290.9, -472.6]].map((p) => [...p, G + .05]), PAVE);
  for (let i = 0; i < N; i++) {
    const a = OUT[i], b = OUT[(i + 1) % N], f = frame(a, b), l = f.l, kind = HALL[i][1], c = IN[i], e = IN[(i + 1) % N], g = frame(c, e), n = Math.max(1, Math.round(l / 5.2)), w = l / n; if (kind === 'n') { F.rect(f, 0, G - .6, l, TOP, 0, GREY); continue; }
    // two concrete bands, the upper one with a groove
    for (const [z0, z1, d] of [[LOW, UP, 0], [EAVE, 11.68, .1], [11.68, 11.8, -.06], [11.8, TOP, .04]]) F.rect(f, -d, z0, l + d, z1, d, z1 === 11.8 ? CEIL : GREY); F.quad(f(-.04, TOP, .04), f(l + .04, TOP, .04), f(l, TOP, -.4), f(0, TOP, -.4), GREY).rect(f, 0, 11.8, l, TOP, -.4, GREY).quad(f(-.1, 11.68, .1), f(l + .1, 11.68, .1), f(l, 11.68, -.06), f(0, 11.68, -.06), GREY).quad(f(0, 11.8, -.06), f(l, 11.8, -.06), f(l, 11.8, .04), f(0, 11.8, .04), GREY);
    for (const [z, m] of [[LOW, CEIL], [UP, DECK], [EAVE, CEIL]]) { const q = [a, b, e, c].map((p) => [...p, z]); F.quad(...(m === DECK ? q : q.reverse()), m); }
    // behind the gallery: glass in dark frames, red panels here and there
    const m = Math.max(1, Math.round(g.l / 2.6)), v = g.l / m; for (let k = 0; k < m; k++) { const u = k * v, red = rnd(i, k, 3) < .3; F.rect(g, u, UP, u + v, UP + .75, 0, red ? RED : FRAME).rect(g, u, UP + .75, u + v, EAVE, 0, red && k % 2 ? RED : pane(i, k, 1)); if (kind === 'g') F.rect(g, u, G - .6, u + v, G + .4, 0, GREY).rect(g, u, G + .4, u + v, LOW, 0, rnd(i, k, 8) < .22 ? RED : pane(i, k, 2)); }
    for (let k = 0; k <= n; k++) { if (k === n && HALL[(i + 1) % N][1] !== 'n') continue; const p = f(k * w, 0, k ? -.36 : -.36), x = k ? p[0] : c[0] + (a[0] - c[0]) * .78, y = k ? p[1] : c[1] + (a[1] - c[1]) * .78, S = D ? 12 : 6, o = Array.from({ length: S }, (_, j) => [x + Math.cos(j / S * 2 * Math.PI) * .31, y + Math.sin(j / S * 2 * Math.PI) * .31]); for (const q of o.map((p, j) => frame(p, o[(j + 1) % S]))) F.rect(q, 0, G - .6, q.l, EAVE, 0, PALE); }
    F.rect(f, .1, UP + .95, l - .1, UP + 1.05, -.12, RED).rect(f, .1, UP + .12, l - .1, UP + .2, -.12, RED); if (!D) { F.rect(f, .1, UP + .5, l - .1, UP + .6, -.12, RED); continue; }
    for (let k = 0; k < m; k++) { const u = k * v; D.rect(g, u - .05, UP, u + .05, EAVE, .05, FRAME); if (kind === 'g') D.rect(g, u - .05, G, u + .05, LOW, .05, FRAME); D.rect(g, u, UP + 1.9, u + v, UP + 1.98, .05, FRAME); if (kind === 'g') { D.rect(g, u, G + 2.35, u + v, G + 2.45, .05, FRAME); if (k % 4 === 1) for (const [x0, x1] of [[.12, v / 2 - .05], [v / 2 + .05, v - .12]]) D.rect(g, u + x0, G + .06, u + x1, G + 2.3, .04, RED).rect(g, u + x0 + .15, G + .9, u + x1 - .15, G + 2.1, .06, GLASS[0]); } }
    for (let u = .1; u < l - .05; u += .36) D.rect(f, u - .018, UP + .2, u + .018, UP + .95, -.12, RED); for (let k = 0; k < n; k++) for (const [z0, z1] of [[UP + .42, UP + .47], [UP + .68, UP + .73]]) D.rect(f, k * w + w * .3, z0, k * w + w * .7, z1, -.115, RED);
    for (let k = 0; k < n; k++) if (rnd(i, k, 17) < .3 && l > 6) lantern(D, f((k + .5) * w, 0, -.85), LOW - 1.05, .36);
  }
  // the passage in the middle: walls on both sides, ceiling, lights
  const [a, b, c, d] = [IN[7], IN[24], IN[25], IN[6]]; for (const [p, q] of [[b, a], [d, c]]) { const f = frame(p, q); F.rect(f, 0, G - .6, f.l, LOW, 0, GREY); D?.rect(f, 2, G + .5, f.l - 2, G + 2.7, .05, RED).rect(f, 2.2, G + .7, f.l - 2.2, G + 2.5, .07, GLASS[0]); } F.flat([a, b, c, d].map((p) => [...p, LOW]), CEIL, false);
  for (let k = 0; k < 4; k++) { const y = -486 - k * 2.8; F.flat([[1279.3, y], [1281.3, y], [1281.3, y + .14], [1279.3, y + .14]].map((p) => [...p, LOW - .02]), INK, false); }
  // on the roof: the hall, skylights beside it, plant, and the raised wall with the name over the passage
  const box = (o, z0, z1, m = GREY, top = ROOF) => F.prism(o, z0, z1, m, top), sq = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  box([[1229, -520.6], [1255.5, -521.3], [1256, -495.9], [1234.2, -495.5], [1234.2, -503], [1229.2, -503]], 11.75, 14.4, PALE); for (let k = 0; k < 4; k++) { const x = 1256.6 + k * 1.9; F.quad([x, -516, 12], [x + 1.7, -516, 13.2], [x + 1.7, -508, 13.2], [x, -508, 12], GLASS[1]).quad([x + 1.7, -508, 12], [x + 1.7, -516, 12], [x + 1.7, -516, 13.2], [x + 1.7, -508, 13.2], PALE).tri([x, -516, 12], [x + 1.7, -516, 12], [x + 1.7, -516, 13.2], PALE).tri([x + 1.7, -508, 12], [x, -508, 12], [x + 1.7, -508, 13.2], PALE); }
  for (const [o, z] of [[sq(1275, 1284, -494, -486), 12.75], [sq(1270.5, 1273, -490, -488.6), 13.2], [sq(1270.5, 1273, -486.6, -485.2), 13.2], [sq(1301.4, 1303, -485, -482.5), 13.5], [sq(1301.4, 1303, -494, -491.5), 13.5], [sq(1245, 1246.6, -486, -478), 13], [sq(1222.5, 1224.5, -494, -490), 13.4], [sq(1249.6, 1252.8, -502.5, -498.5), 13.8]]) box(o, 11.75, z, ROOF, PALE);
  const f = frame([1285.6, -483.35], [1275.2, -483.05]); F.block(f, 0, TOP - .05, f.l, 13.55, -.5, .1, GREY, { back: true, under: false }); F.rect(f, 1.6, 12.05, f.l - 1.6, 13.35, .16, SIGN); D?.block(f, 1.6, 12.05, f.l - 1.6, 13.35, .1, .16, SIGN); if (D) letters(D, f, 'CULTURAL CENTRE', f.l / 2 - textWidth('CULTURAL CENTRE', .5) / 2, 12.45, .5, .2, INK, 1.3);
}
function lantern(D, [x, y], z, r) { const p = (i, h, k) => [x + Math.cos(i * Math.PI / 5) * r * k, y + Math.sin(i * Math.PI / 5) * r * k, z + h * r]; for (let i = 0; i < 10; i++) { for (const [a, b, k, q] of [[-.8, -.35, .5, .95], [-.35, .35, .95, .95], [.35, .8, .95, .5]]) D.quad(p(i, a, k), p(i + 1, a, k), p(i + 1, b, q), p(i, b, q), LANTERN); for (const [a, b] of [[-.95, -.8], [.8, .95]]) D.quad(p(i, a, .5), p(i + 1, a, .5), p(i + 1, b, .5), p(i, b, .5), GOLD); } D.quad([x - .02, y, z + r], [x + .02, y, z + r], [x + .02, y, z + 1.1], [x - .02, y, z + 1.1], FRAME); D.quad([x - .03, y, z - r * 2], [x + .03, y, z - r * 2], [x + .03, y, z - r], [x - .03, y, z - r], GOLD); }

// --- the white gate: four round columns on carved blocks, three panels between them, the middle one higher, a lion on every column
const GATE = [[1272.9, -474.1, 10.9], [1277.6, -474.2, 11.75], [1283.4, -474.3, 11.75], [1288.1, -474.4, 10.9]];
function gate(F, D, s, G) {
  const n = D ? 12 : 6, disc = (x, y, r, z0, z1, m) => F.prism(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]), z0, z1, m), sq = (x, y, e) => [[x - e, y - e], [x + e, y - e], [x + e, y + e], [x - e, y + e]];
  for (const [x, y, top] of GATE) { for (const [e, z0, z1] of [[.62, 0, .3], [.52, .3, 1.15], [.6, 1.15, 1.4]]) F.prism(sq(x, y, e), z0 ? G + z0 : G - .4, G + z1, WHITE); disc(x, y, .24, G + 1.4, top, GREY); F.prism(sq(x, y, .33), top, top + .14, WHITE); if (D) for (const f of [0, 1, 2, 3].map((i) => frame(sq(x, y, .52)[i], sq(x, y, .52)[(i + 1) % 4]))) for (const z of [.42, .62, .82, 1]) D.block(f, .1, G + z, f.l - .1, G + z + .09, 0, .05, WHITE);
    lion(D || F, x, y, top + .14, !D); }
  GATE.slice(0, 3).forEach(([x0, y0], i) => { const [x1, y1] = GATE[i + 1], f = frame([x0, y0], [x1, y1]), g = frame([x1, y1], [x0, y0]), l = f.l - .24, hi = i === 1 ? 11.2 : 10.55; F.block(f, .24, 9.05, l, hi, -.13, .13, WHITE, { back: true }); if (!D) return;
    for (const q of [f, g]) { for (const [a, z0, b, z1] of [[.24, 9.05, l, 9.15], [.24, hi - .1, l, hi], [.24, 9.05, .36, hi], [l - .12, 9.05, l, hi]]) D.block(q, a, z0, b, z1, .13, .19, WHITE); const w = l - .24, m = Math.round(w / .8);
      for (let k = 0; k < m; k++) for (const h of i === 1 ? [.55, 1.45] : [.75]) { const u = .24 + (k + .5) * w / m, z = 9.05 + h + (k % 2 - .5) * .16; if (i === 1 && Math.abs(u - f.l / 2) < .55) continue; for (let j = 0; j < 7; j++) { const a = j * .8, b = a + .8, r = (t) => .34 - t * .045, p = (t, e) => q(u + Math.cos(t + k) * (r(t) + e), z + Math.sin(t + k) * (r(t) + e) * .85, .16); D.quad(p(a, 0), p(a, .055), p(b, .055), p(b, 0), GREY); } }
      if (i === 1) { D.rect(q, f.l / 2 - .5, 9.25, f.l / 2 + .5, hi - .2, .15, PALE); ['玉', '花'].forEach((c, k) => letters(D, q, c, f.l / 2 - textWidth(c, .62) / 2, 10.3 - k * .9, .62, .17, GOLD, 1.1)); } } });
}
// a seated lion of a few round blocks
function lion(E, x, y, z, plain) { const ball = (dx, dy, dz, r, n = plain ? 5 : 8, m = plain ? 3 : 5) => { const p = (i, j) => { const a = i / n * 2 * Math.PI, b = (j / m - .5) * Math.PI; return [x + dx + Math.cos(a) * Math.cos(b) * r, y + dy + Math.sin(a) * Math.cos(b) * r, z + dz + Math.sin(b) * r * 1.1]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) E.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), WHITE); }; ball(0, -.06, .24, .25); ball(0, .06, .42, .2); ball(0, .12, .66, .2); if (!plain) { ball(0, .29, .62, .09); for (const e of [-1, 1]) { ball(e * .13, .2, .12, .11); ball(e * .16, .08, .82, .06); } } }

// --- the museum: a rectangle turned by a hair, so that its corners fit the map. u from the west, v from the south, both from the edge of the lower eaves
const M0 = [1327.9, -554.6], MU = [.9999, -.0095], MV = [.0133, .9999], W = 20.5, L = 35.4, P = (u, v, z) => [M0[0] + MU[0] * u + MV[0] * v, M0[1] + MU[1] * u + MV[1] * v, z], ring = (d) => [[d, d], [W - d, d], [W - d, L - d], [d, L - d]];
// one storey of roof around the house, from the eaves at d0 to d1, hollow in the middle and lifted at the corners
function skirt(F, D, d0, d1, z0, z1, lift) {
  const n = 12, R = D ? 4 : 2, at = (i, t, q) => { const d = d0 + (d1 - d0) * q, a = ring(d)[i], b = ring(d)[(i + 1) % 4]; return P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z0 + (z1 - z0) * (.45 * q + .55 * q * q) + lift * Math.abs(2 * t - 1) ** 8 * (1 - q) ** 2); };
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < n; k++) for (let r = 0; r < R; r++) { const t = (j) => j / n; F.quad(at(i, t(k), r / R), at(i, t(k + 1), r / R), at(i, t(k + 1), (r + 1) / R), at(i, t(k), (r + 1) / R), TILE); }
    for (let k = 0; k < n; k++) { const [a, b] = [at(i, k / n, 0), at(i, (k + 1) / n, 0)], dn = (p, h) => [p[0], p[1], p[2] - h], d = d0 + 1.25, e = (t) => { const p = ring(d)[i], q = ring(d)[(i + 1) % 4]; return P(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z0 - .28); }; F.quad(dn(a, .2), dn(b, .2), b, a, RIDGE).quad(e(k / n), e((k + 1) / n), dn(b, .2), dn(a, .2), TRIM); }
    for (let r = 0; r < R; r++) { const a = at(i, 0, r / R), b = at(i, 0, (r + 1) / R), c = [a[0] + b[0] - a[0], 0], s = .12, up = (p, x, y, h) => [p[0] + x, p[1] + y, p[2] + h]; if (c) for (const [x, y] of [[s, 0], [0, s]]) F.quad(up(a, -x, -y, .02), up(a, x, y, .24), up(b, x, y, .24), up(b, -x, -y, .02), RIDGE); }
    if (!D) continue; const len = i % 2 ? L : W, m = Math.round((len - 2 * d0) / .42); for (let k = 1; k < m; k++) { const t = k / m, h = .055 / (len - 2 * d0), x = Math.min(t, 1 - t) * (len - 2 * d0); for (let r = 0; r < 4; r++) { const e = (r + 1) / 4; const T = (q) => { const d = (d1 - d0) * q, l = len - 2 * d0 - 2 * d; return (t * (len - 2 * d0) - d) / l; }; if (x < (d1 - d0) * e) break; const A = at(i, T(r / 4), r / 4), B = at(i, T(e), e), o = i % 2 ? [0, h * len] : [h * len, 0], q = (p, g, z) => [p[0] + o[0] * g, p[1] + o[1] * g, p[2] + z], g = i < 2 ? 1 : -1; D.quad(q(A, -g, .05), q(A, g, .05), q(B, g, .05), q(B, -g, .05), TILE); } }
  }
}
function museum(F, D, s, G) {
  const walls = (d) => ring(d).map((a, i, o) => frame(P(...a), P(...o[(i + 1) % 4])));
  // the ground floor: a base, stone piers, beige fields between them, a frieze under the eaves
  walls(1.25).forEach((f, i) => {
    const n = i % 2 ? 7 : 4, w = f.l / n, z = G; F.rect(f, 0, z - 1.4, f.l, z + 1, .08, STONE).rect(f, 0, z + 1, f.l, 11.1, 0, BEIGE).rect(f, 0, 11.1, f.l, 12.3, .1, TRIM); F.quad(f(0, z + 1, .08), f(f.l, z + 1, .08), f(f.l, z + 1, 0), f(0, z + 1, 0), STONE).quad(f(0, 11.1, 0), f(f.l, 11.1, 0), f(f.l, 11.1, .1), f(0, 11.1, .1), TRIM);
    for (let k = 0; k <= n; k++) { F.block(f, k * w - .42, z - 1.4, k * w + .42, 11.5, 0, .28, STONE, { back: false }); D?.block(f, k * w - .55, 10.6, k * w + .55, 11.05, .28, .42, TRIM); }
    for (let k = 0; k < n; k++) {
      const m = (k + .5) * w; if (i === 1 && k === 3) { F.rect(f, m - 1.5, z, m + 1.5, z + 3.1, .06, GLASS[0]); F.block(f, m - 2, z + 3.2, m + 2, z + 3.55, 0, 1.3, RIDGE); if (D) { for (const u of [-1.5, -.75, 0, .75, 1.5]) D.rect(f, m + u - .05, z, m + u + .05, z + 3.1, .1, RED); D.rect(f, m - 1.5, z + 2.3, m + 1.5, z + 2.4, .1, RED); D.block(f, m - .9, z + 4.2, m + .9, z + 5, .02, .12, SIGN); letters(D, f, '花玉', m - textWidth('花玉', .55) / 2, z + 4.33, .55, .15, GOLD, 1); } continue; }
      if (i === 3 || i === 0 && k > 1) F.rect(f, m - w * .3, z + 1.3, m + w * .3, z + 3.6, .03, pane(i, k, 21)); F.rect(f, m - w * .3, 9.2, m + w * .3, 10.5, .03, pane(i, k, 22)); if (D) for (const [z0, z1] of i === 3 || i === 0 && k > 1 ? [[z + 1.3, z + 3.6], [9.2, 10.5]] : [[9.2, 10.5]]) { for (let u = 0; u <= 4; u++) D.rect(f, m - w * .3 + w * .15 * u - .04, z0, m - w * .3 + w * .15 * u + .04, z1, .07, FRAME); D.block(f, m - w * .3 - .1, z0 - .18, m + w * .3 + .1, z0, 0, .16, TRIM); }
    }
  });
  skirt(F, D, 0, 3.3, 12.6, 13.85, .5);
  // the upper floor: windows between stone piers over a red band
  walls(3.3).forEach((f, i) => { const n = i % 2 ? 9 : 4, w = f.l / n; F.rect(f, 0, 13.4, f.l, 14.25, 0, TRIM).rect(f, 0, 14.25, f.l, 14.75, 0, RED).rect(f, 0, 16.15, f.l, 16.75, 0, TRIM); for (let k = 0; k < n; k++) { F.rect(f, k * w, 14.75, (k + 1) * w, 16.15, -.08, pane(i, k, 31)); if (D) for (const u of [.25, .5, .75]) D.rect(f, (k + u) * w - .035, 14.75, (k + u) * w + .035, 16.15, -.03, FRAME); } for (let k = 0; k <= n; k++) F.block(f, k * w - .22, 13.4, k * w + .22, 16.6, -.1, .14, TRIM, { back: false }); });
  skirt(F, D, 2, 5.2, 16.75, 18, .7);
  // the upper roof: two slopes with a gable at each end
  const v0 = 5.6, v1 = L - 5.6, half = [[5, 17.9], [6.6, 18.75], [8.4, 20.15], [W / 2, 21.75]];
  for (const e of [0, 1]) { const Q = (v, [u, z], d = 0) => P(e ? W - u : u, v, z + d), put = (E, a, b, c, d, m) => e ? E.quad(a, b, c, d, m) : E.quad(b, a, d, c, m); for (let k = 0; k < 3; k++) { put(F, Q(v0 - .7, half[k]), Q(v1 + .7, half[k]), Q(v1 + .7, half[k + 1]), Q(v0 - .7, half[k + 1]), TILE); if (D) for (let v = v0 - .5; v < v1 + .6; v += .42) put(D, Q(v - .055, half[k], .05), Q(v + .055, half[k], .05), Q(v + .055, half[k + 1], .05), Q(v - .055, half[k + 1], .05), TILE);
    for (const v of [v0 - .72, v1 + .72]) F.quad(Q(v, half[k], -.3), Q(v, half[k + 1], -.3), Q(v, half[k + 1], .22), Q(v, half[k], .22), RIDGE); for (const v of [v0 - .6, v1 + .6]) put(F, Q(v - .14, half[k], .22), Q(v + .14, half[k], .22), Q(v + .14, half[k + 1], .22), Q(v - .14, half[k + 1], .22), RIDGE); } }
  for (const [v, e] of [[v0, 0], [v1, 1]]) { const o = [...half, ...half.slice(0, -1).reverse().map(([u, z]) => [W - u, z])].map(([u, z]) => P(u, v, z - .02)), base = [P(5, v, 17.3), P(W - 5, v, 17.3)]; for (let i = 0; i + 1 < o.length; i++) { const lo = (p) => [p[0], p[1], 17.3], q = [lo(o[i]), lo(o[i + 1]), o[i + 1], o[i]]; F.quad(...(e ? [q[1], q[0], q[3], q[2]] : q), BRICK); } if (D && base) { const f = e ? frame(P(W, v, 0), P(0, v, 0)) : frame(P(0, v, 0), P(W, v, 0)); D.shape(f, Array.from({ length: 12 }, (_, i) => [W / 2 + Math.cos(i * Math.PI / 6) * .5, 19.4 + Math.sin(i * Math.PI / 6) * .5]), .0, .06, TRIM); } }
  // the ridge with a curled tail at each end
  const r = frame(P(W / 2, v1 + .8, 0), P(W / 2, v0 - .8, 0)); F.block(r, 0, 21.55, r.l, 22.1, -.17, .17, RIDGE, { back: true }); if (D) for (const [u, e] of [[.1, 1], [r.l - .1, -1]]) D.shape(r, [[0, 22], [1, 22], [.9, 22.4], [.5, 22.5], [.45, 22.8], [.75, 23], [.35, 23.05], [.05, 22.7]].map(([x, z]) => [u + e * x, z]), -.13, .13, RIDGE);
}

export function build(s) {
  const G = s.height([1280, -479]), Q = s.height([1351, -537]), only = (q) => ({ rod: (...a) => q?.rod(...a) });
  const part = (x, y, r, make, z = 9) => ({ at: [x, y, z], r, far: (q) => { const F = new Front(q); make(F, null, s); F.done(); }, near: (q) => { const F = new Front(q); make(F, new Front({ raw() {} }), only(null)); F.done(); }, fine: (q) => { const D = new Front(q); make(new Front({ raw() {} }), D, only(q)); D.done(); } });
  later(s, [part(1262, -499, 52, (F, D, q) => hall(F, D, q, G)), part(1280.5, -474.3, 9, (F, D, q) => gate(F, D, q, G), 8), part(1338, -537, 21, (F, D, q) => museum(F, D, q, Q), 13)], { size: 2, spread: 40 });
  s.solid([...IN.slice(7, 25)], TOP); s.solid([...IN.slice(25), ...IN.slice(0, 7)], TOP); s.solid(ring(1.25).map((p) => P(...p, 0).slice(0, 2)), 17);
  for (const [x, y] of GATE) s.solid([[x - .6, y - .6], [x + .6, y - .6], [x + .6, y + .6], [x - .6, y + .6]], G + 1.4);
  for (const [x, y] of [[1280.3, -486], [1280.3, -494]]) s.lamp(x, y, LOW - .1, LOW - G, { reach: 9, power: .8, glow: false }); for (const [x, y] of [[1291.8, -479], [1267.8, -478], [1250, -473.8], [1299, -475.4]]) s.lamp(x, y, G + 3, 3, { reach: 7, power: .6, glow: false }); const [x, y] = P(W + .3, 17.7, 0); s.lamp(x, y, Q + 3.1, 3.1, { reach: 7, power: .8, glow: false });
}
