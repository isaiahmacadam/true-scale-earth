// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Vogue Theatre at 918 Granville Street, opened in 1941 (architects Kaplan and Sprachman): a smooth cream front with upright ribs, a canopy, a
// board with changeable letters and a tall sign tower like a ship's bow, with a kneeling Diana in neon on top. One of the buildings in theatres.js.
// Measured in the 2016 federal laser scan: outline, roof, stage house, canopy, sign tower. Worked out from two openly licensed photos set against the
// scan, of 2016 and 2026: ribs, ornaments, every letter's place, the board, the band. Photos: docs/OLD-BUILDINGS.md.
// The words on the sign and the board are our own. The figure is a work of art, see PLAIN. Estimated: the hall inside the doors, sides and back.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame, Front } from '../../../src/world/front.js';
import { plan, rib } from '../../../src/world/gothic.js';
import { room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { bent, channel, edge, GLYPHS, tubes } from '../../../src/world/neon.js';
import { sheetOn, wash } from '../../../src/world/wash.js';

export const PLAIN = false;                                                     // true leaves out the figure of Diana by Bud Graves (1941, made again in the 1960s)
const WORD = 'VAGUE', SHOWS = ['THE MAYBES       FRI', 'SOMETHING OR OTHER', 'DOORS AT 8 OR SO', 'SOLD OUT PROBABLY'];

// u along Granville Street towards the harbour, v towards the street. On the front, x is measured from the middle, to the right as seen from the street.
const { pt, wall: side, rect } = plan(-46.74, -534.5), U0 = -10.8, U1 = 12.2, V0 = -18.2, V1 = 18.2, C = 11.4, L = U1 - U0, g0 = side([U1, V1], [U0, V1]), f = (x, z, d = 0) => g0(C + x, z, d); f.l = L; f.a = g0.a;
const FOOT = 26.4, CANOPY = 30, BAND = 31, EAVE = 44.2, CREST = 45.2, X0 = -C, X1 = L - C, HALF = 5.6, OUT = 3.7;
const cream = { c: '#e3dcc8', r: .92 }, ochre = { c: '#c9ba8f', r: .93 }, white = { c: '#ece7da', r: .8 }, gold = { c: '#b58a26', r: .5, m: .15 }, groove = { c: '#8f6a18', r: .6, m: .1 }, bronze = { c: '#5c4630', r: .8 }, leaf = { c: '#a98448', r: .65, m: .1 }, hollow = { c: '#4a3a28', r: .9 }, iron = { c: '#3a2c1f', r: .6, m: .3 };
const red = { c: '#9c1029', r: .5 }, rim = { c: '#5c0c19', r: .7 }, fascia = { c: '#a81427', r: .5, glow: .1 }, board = { c: '#eef1ea', r: .5, glow: .55 }, black = { c: '#15161a', r: .5 }, tile = { c: '#1a1d26', r: .22, m: .05 }, mosaic = { c: '#23252b', r: .35, finish: FINISH.tiles }, wine = { c: '#6d1622', r: .4 }, metal = { c: '#b9b9b2', r: .5, m: .2 }, corrugated = { c: '#d8d3c4', r: .7, finish: FINISH.ribs };
const soffit = { c: '#d9d0ba', r: .8, glow: .22 }, terrazzo = { c: '#7b3f35', r: .35 }, dark = { c: '#2a2523', r: .8, glow: .05 }, warm = { c: '#6b5138', r: .7, glow: .3 }, pane = { c: '#4b463c', r: .1, m: .05, glow: .2 }, tar = { c: '#8d8a83', r: 1 }, render = { c: '#c9c2b0', r: .95 }, brick = { c: '#e0ddd4', r: .9, finish: FINISH.brick }, rung = { c: '#d5cfc0', r: .3 };
const STRIPS = [[5.42, 6.95], [7.5, 9], [9.55, 11.05]], both = (make) => { make(1); make(-1); }, span = (e, a, b) => e > 0 ? [a, b] : [-b, -a];

// ---- the sign tower: two flat sides that open like a book from a narrow bow. d is the way out from the wall
const BOW = 2.4, BACK = -1.5, OPEN = .33, K = Math.hypot(1, OPEN), wide = (d) => .3 + OPEN * (BOW - d), place = (x, d) => f(x, 0, d).slice(0, 2);
const FACES = [1, -1].map((e) => { const a = place(e * wide(BACK), BACK), b = place(e * .3, BOW), w = e > 0 ? frame(b, a) : frame(a, b); return { e, w, t: (d) => e > 0 ? (BOW - d) * K : (d - BACK) * K }; });
const on = ({ e, t }, d0, d1) => e > 0 ? [t(d1), t(d0)] : [t(d0), t(d1)], ROW = [[46.9, 2.65], [44.12, 2.4], [41.24, 2.32], [38.4, 2.32], [35.68, 2.32]];
const LETTERS = FACES.flatMap((o) => ROW.map(([z, h], i) => { const [a, b] = on(o, .5, 1.8); return { ...o, g: GLYPHS.plain[WORD[i]], a, w: b - a, f: o.w, z, h }; }));
function tower(F) {
  const top = 51.45, S = 34.7; for (const o of FACES) {
    const { w, t } = o, P = (l) => l.map(([d, z]) => [t(d), z]); F.shape(w, P([[BOW, S], [BOW, top], [-.45, top], [-.78, 51.2], [BACK, 46.6], [BACK, 45], [-.02, 45], [-.02, S]]), -.12, 0, white);
    const line = (k) => P([[-.02 - .15 + k, 40], [-.02 - .15 + k, 45.9], ...[[BACK + .42 + k, 47.4], [-.62 + k * .8, 50.9 - k], [-.35 + k * .7, 51.33 - k], [BOW - .02, 51.33 - k]]].slice(2));
    for (const [i, k] of [.05, .24, .43].entries()) rib(F, w, line(k), F.far ? .56 : .15, 0, F.far ? .1 : .14 - i * .03, gold); if (!F.far) rib(F, w, line(.24), .56, 0, .05, groove); if (F.far) { const [a, b] = on(o, 2.05, BOW); F.block(w, a, S, b, top - .2, 0, .1, gold, { back: false }); continue; }
    const [a, b] = on(o, 2.2, BOW), [p, q] = on(o, 2, 2.2); F.block(w, a, S, b, 50.95, 0, .12, gold, { back: false }); F.rect(w, p, S, q, 50.85, .02, groove); F.fine(() => { for (let z = S + .4; z < 50.7; z += .42) F.bar(w, p, z, q, z + .035, .02, .13, rung); });
  }
  F.rect(f, -.3, S, .3, top, BOW, gold); if (!F.far) for (const x of [-.2, 0, .2]) F.block(f, x - .05, S, x + .05, top - .1, BOW, BOW + .07, gold, { back: false }); F.fine(() => { for (let z = S + .4; z < 51; z += .42) F.bar(f, -.3, z, .3, z + .04, BOW + .06, BOW + .12, rung); });
  const R = [[-.3, BOW], [.3, BOW], [wide(-.45), -.45], [-wide(-.45), -.45]].map(([x, d]) => [...place(x, d), top]); F.flat(R, gold); F.quad(f(wide(BACK), 44.5, BACK), f(-wide(BACK), 44.5, BACK), f(-wide(BACK), 46.6, BACK), f(wide(BACK), 46.6, BACK), gold).quad(f(wide(BACK), 46.6, BACK), f(-wide(BACK), 46.6, BACK), f(-wide(-.6), 51.45, -.45), f(wide(-.6), 51.45, -.45), gold);
  for (const l of LETTERS) if (F.far) F.rect(l.f, l.a + l.w * .08, l.z, l.a + l.w * .92, l.z + l.h, .06, red); else channel(F, l.f, l.g, l.a, l.z, l.w, l.h, 0, .26, red, rim);
}
// The figure, as on "Vogue Theatre Vancouver 01.JPG" of 2012 (Wikimedia Commons): d and height in metres
const M = (l) => l.map(([x, y]) => [-.8 + (x - 812) * .006, 52 + (485 - y) * .0075]);
const BODY = M([[1018, 102], [1050, 140], [1055, 168], [960, 178], [900, 190], [850, 195], [812, 208], [820, 232], [870, 237], [910, 230], [960, 250], [1010, 280], [1045, 300], [1050, 320], [1020, 345], [1003, 370], [1010, 395], [985, 425], [955, 466], [920, 470], [880, 490], [845, 492], [830, 478], [805, 500], [790, 530], [1205, 530], [1200, 485], [1180, 470], [1170, 445], [1185, 410], [1215, 365], [1228, 335], [1222, 312], [1205, 295], [1175, 292], [1182, 280], [1190, 250], [1180, 215], [1185, 178], [1200, 165], [1212, 150], [1200, 120], [1185, 95], [1150, 80], [1100, 88]]);
const LINES = [M([[1055, 168], [1018, 102], [1100, 88], [1150, 82], [1185, 98], [1198, 122], [1206, 150], [1184, 176], [1178, 215], [1186, 250], [1172, 290]]), M([[1120, 195], [1108, 178], [1055, 172], [960, 182], [850, 199], [818, 210], [824, 228], [870, 232], [912, 226], [960, 246], [1006, 274], [1041, 298], [1046, 318], [1024, 345], [1008, 372], [1016, 396], [1060, 402], [1120, 375], [1150, 350]]), M([[860, 212], [960, 214], [1040, 212], [1108, 226]]), M([[1050, 326], [1120, 300], [1170, 292], [1204, 300], [1220, 316], [1222, 336], [1208, 365], [1180, 408], [1164, 445], [1174, 470], [1194, 482], [1128, 482], [1128, 440], [1138, 380], [1150, 350]]), M([[1016, 396], [988, 428], [958, 470], [922, 474], [880, 494], [845, 496], [832, 484], [812, 500], [900, 506], [975, 494], [1020, 455], [1045, 406]])];
const keel = (e, h) => e > 0 ? { w: frame(place(h, 3), place(h, -2)), t: (d) => 3 - d } : { w: frame(place(-h, -2), place(-h, 3)), t: (d) => d + 2 };
function figure(F) {
  for (const e of [1, -1]) { const { w, t } = keel(e, .24); F.quad(...(e > 0 ? [[2.4, 51.45, .3], [-.95, 51.45, 1.2], [-.8, 52.02, .27], [1.6, 52.02, .27]] : [[-.95, 51.45, 1.2], [2.4, 51.45, .3], [1.6, 52.02, .27], [-.8, 52.02, .27]]).map(([d, z, x]) => f(e * x, z, d)), gold); if (!PLAIN) F.shape(w, BODY.map(([d, z]) => [t(d), z]), -.24, 0, gold); }
  F.quad(f(-.3, 51.45, 2.4), f(.3, 51.45, 2.4), f(.27, 52.02, 1.6), f(-.27, 52.02, 1.6), gold).quad(f(1.2, 51.45, -.95), f(-1.2, 51.45, -.95), f(-.27, 52.02, -.8), f(.27, 52.02, -.8), gold); F.flat([[-.27, 1.6], [.27, 1.6], [.27, -.8], [-.27, -.8]].map(([x, d]) => [...place(x, d), 52.02]), gold);
}

// ---- the front above the band
// a fan of leaves between two curls
function palmette(F, a, b) {
  const m = (a + b) / 2, z = 42.5, w = b - a; F.rect(f, a, z, b, 43.72, .03, hollow); if (F.far) return; for (const [x0, y0, x1, y1] of [[a, z, b, z + .06], [a, 43.66, b, 43.72], [a, z, a + .05, 43.72], [b - .05, z, b, 43.72]]) F.block(f, x0, y0, x1, y1, 0, .09, bronze, { back: false });
  F.fine(() => { for (let i = -4; i <= 4; i++) { const t = i * .36, l = .86 - Math.abs(i) * .035, p = [[0, .06], [.07, .4 * l], [.13, .78 * l], [.07, .96 * l], [0, l], [-.07, .96 * l], [-.13, .78 * l], [-.07, .4 * l]].map(([x, y]) => [m + x * Math.cos(t) + y * Math.sin(t) * w * .56, z + .22 + y * Math.cos(t) - x * Math.sin(t)]); F.shape(f, p, .03, .1 + .02 * (4 - Math.abs(i)) / 4, i % 2 ? bronze : leaf); } both((e) => { const c = [m + e * w * .16, z + .19]; for (const [r, d, st] of [[.13, .14, leaf], [.08, .15, hollow], [.045, .17, leaf]]) F.shape(f, Array.from({ length: 12 }, (_, i) => [c[0] + Math.cos(i / 6 * Math.PI) * r, c[1] + Math.sin(i / 6 * Math.PI) * r]), .03, d, st); }); });
}
// a tall wrought-iron screen at the foot of a rib
function screen(F, a, b) {
  const lo = BAND + .05, hi = 33.5, m = (a + b) / 2, w = (b - a) / 2 - .04; F.rect(f, a, lo, b, hi, .13, hollow); if (F.far) return; for (const [x0, y0, x1, y1] of [[a, lo, a + .05, hi], [b - .05, lo, b, hi], [a, lo, b, lo + .05], [a, hi - .05, b, hi]]) F.bar(f, x0, y0, x1, y1, .13, .2, iron);
  F.fine(() => { const R = (...p) => rib(F, f, p, .025, .13, .18, iron); for (const x of [-.5, 0, .5]) R([m + x * w, lo], [m + x * w, hi]); for (const z of [31.75, 32.75]) for (const e of [-1, 1]) { R([m + e * w, z + .1], [m + e * w * .55, z + .42], [m, z + .52]); R([m + e * w, z - .1], [m + e * w * .55, z - .42], [m, z - .52]); } for (const z of [31.75, 32.75]) for (const [r, d] of [[.13, .2], [.07, .23]]) F.shape(f, Array.from({ length: 10 }, (_, i) => [m + Math.cos(i / 5 * Math.PI) * r, z + Math.sin(i / 5 * Math.PI) * r]), .13, d, iron); });
}
function front(F) {
  const ridge = (a, b, z0, z1) => { const k = .12, d = .16; F.rect(f, a + k, z0, b - k, z1, d, cream).quad(f(a, z0, 0), f(a + k, z0, d), f(a + k, z1, d), f(a, z1, 0), cream).quad(f(b - k, z0, d), f(b, z0, 0), f(b, z1, 0), f(b - k, z1, d), cream).quad(f(a + k, z1, d), f(b - k, z1, d), f(b, z1, 0), f(a, z1, 0), cream); };
  both((e) => {
    const [a, b] = span(e, 5.05, e > 0 ? X1 : -X0), [p, q] = span(e, 0, 5.05); F.rect(f, a, BAND, b, EAVE, 0, cream).rect(f, p, BAND, q, CREST, 0, cream);
    for (const s of STRIPS) { const [x0, x1] = span(e, ...s); F.rect(f, x0 + .02, BAND, x1 - .02, 43.72, .015, ochre); palmette(F, x0 + .03, x1 - .03); }
    for (const [r0, r1] of [[6.95, 7.5], [9, 9.55]]) { const [x0, x1] = span(e, r0, r1); ridge(x0, x1, 33.55, EAVE); ridge(x0, x1, BAND, 33.6); screen(F, x0 + .06, x1 - .06); } { const [x0, x1] = span(e, 11.05, e > 0 ? X1 : -X0); if (x1 - x0 > .3) ridge(x0, x1, BAND, EAVE); const [y0, y1] = span(e, 5.05, 5.42); ridge(y0, y1, BAND, EAVE); }
    if (!F.far) for (const [x0, x1, d, z] of [[1, 1.85, .45, 46.7], [1.85, 2.3, .2, 45.95]]) { const [m, n] = span(e, x0, x1); F.block(f, m, BAND, n, z, 0, d, white, { back: false }); F.block(f, m, CREST, n, z, -1.3, 0, white, { back: true }); }
    // the fluted crest of the middle, round its end and a little way back
    const n = F.far ? 0 : 13; if (F.far) F.block(f, p, CREST, q, CREST + .22, -.25, .1, cream); else { F.block(f, ...[p, CREST, q, CREST + .3], -.25, .02, cream); F.fine(() => { for (let i = 0; i < n; i++) { const [m0, m1] = span(e, 2.4 + i * .205, 2.4 + i * .205 + .12); F.block(f, m0, CREST - .02, m1, CREST + .34, .02, .11, cream, { back: false }); } }); }
    const w = e > 0 ? frame(place(5.05, 0), place(5.05, -9)) : frame(place(-5.05, -9), place(-5.05, 0)); F.rect(w, 0, 43, w.l, CREST + (F.far ? .22 : .3), 0, cream); F.rect(e > 0 ? frame(place(4.75, -9), place(4.75, -.25)) : frame(place(-4.75, -.25), place(-4.75, -9)), 0, 43, 8.75, CREST + (F.far ? .22 : .3), 0, cream); F.rect(e > 0 ? frame(place(5.05, -9), place(4.75, -9)) : frame(place(-4.75, -9), place(-5.05, -9)), 0, 43, .3, CREST + (F.far ? .22 : .3), 0, cream); F.quad(...[[4.75, -.25], [5.05, -.25], [5.05, -9], [4.75, -9]].map(([x, d]) => f(e * x, CREST + (F.far ? .22 : .3), d))[e > 0 ? 'slice' : 'reverse'](), cream);
    F.block(f, a, EAVE, b, EAVE + .06, -.3, .05, cream);
  });
  // the band over the ground floor, stepped, and the floodlights that stand on it
  for (const [z0, z1, d] of [[CANOPY, 30.12, .28], [30.12, 30.24, .22], [30.24, 30.72, .14], [30.72, 30.86, .24], [30.86, BAND, .34]]) for (const [a, b] of F.far && z0 > CANOPY ? [] : [[X0, -HALF], [HALF, X1]]) F.block(f, a, z0, b, F.far ? BAND : z1, 0, F.far ? .3 : d, cream, { back: false });
  if (!F.far) for (const [a, b] of STRIPS) both((e) => F.block(f, e * (a + b) / 2 - .32, BAND + .03, e * (a + b) / 2 + .32, BAND + .16, .1, .32, { c: '#4c4a45', r: .6 }, { back: true }));
}

// ---- canopy, board and ground floor
function canopy(F, s) {
  F.block(f, -HALF, CANOPY, HALF, BAND - .06, 0, OUT, soffit, { back: false, top: false }).rect(f, -HALF, CANOPY, HALF, BAND, 0, cream); F.quad(f(-HALF, BAND - .06, OUT), f(HALF, BAND - .06, OUT), f(HALF, BAND - .06, 0), f(-HALF, BAND - .06, 0), tar);
  const E = [frame(place(-HALF, 0), place(-HALF, OUT)), frame(place(-HALF, OUT), place(HALF, OUT)), frame(place(HALF, OUT), place(HALF, 0))]; if (F.far) return E.forEach((w) => F.rect(w, 0, 30.16, w.l, 30.72, .02, fascia));
  E.forEach((w, i) => { const o = { back: false }; F.block(w, 0, 29.96, w.l, 30.1, 0, .14, cream, o).block(w, 0, 30.1, w.l, 30.17, 0, .08, cream, o).block(w, 0, 30.72, w.l, 30.82, 0, .1, cream, o).block(w, 0, 30.82, w.l, BAND, -.1, .16, cream, o); F.rect(w, 0, 30.17, w.l, 30.72, .03, fascia); const n = i === 1 ? 3 : 1, t = .34; for (let k = 0; k < n; k++) { const u = (k + .5) * w.l / n; F.fine(() => [...WORD].forEach((c, j) => channel(F, w, GLYPHS.plain[c], u + (j - 2.5) * .26 + .03, 30.28, .2, t, .03, .05, board))); if (k) F.bar(w, k * w.l / n - .02, 30.17, k * w.l / n + .02, 30.72, .03, .06, cream); } });
  F.fine(() => { for (let x = -HALF + .7; x < HALF; x += 1.4) F.bar(f, x - .03, CANOPY - .05, x + .03, CANOPY, .1, OUT - .1, cream); for (let d = .8; d < OUT; d += .95) F.bar(f, -HALF + .1, CANOPY - .04, HALF - .1, CANOPY, d - .03, d + .03, cream); });
  if (F.part !== 'fine') { const l = []; for (let i = 0; i < 7; i++) for (const d of [.4, 1.5, 2.6]) { const p = f(-HALF + .8 + i * 1.67, CANOPY - .06, d); l.push(p); s.kit.rod([p[0], p[2] + .04, -p[1]], [p[0], p[2], -p[1]], .09, board, 8); } s.sparks(l, { c: '#ffe6bd', size: .55, power: .6 }); }
}
function sign(F) {
  const E = [frame(place(-5.1, .12), place(-.2, 3)), frame(place(.2, 3), place(5.1, .12))], lo = 32.35, hi = 34.7; F.rect(f, -.2, BAND - .06, .2, hi, 3, F.far ? rim : white); F.flat([[-5.1, .12], [-.2, 3], [.2, 3], [5.1, .12]].map(([x, d]) => [...place(x, d), hi]), rim);
  E.forEach((w, i) => {
    F.rect(w, 0, BAND - .06, w.l, lo, -.2, corrugated).block(w, 0, lo, w.l, hi, -.2, 0, rim, { back: false, top: false }); const o = { back: false }, [a, b] = [.26, w.l - .26]; F.rect(w, a, lo + .26, b, hi - .26, .02, board); if (F.far) return; for (const [x0, y0, x1, y1] of [[0, lo, w.l, lo + .1], [0, hi - .1, w.l, hi], [0, lo, .1, hi], [w.l - .1, lo, w.l, hi]]) F.block(w, x0, y0, x1, y1, 0, .1, rim, o);
    F.fine(() => { for (let k = 1; k < 4; k++) F.bar(w, a, hi - .26 - k * .4575 - .012, b, hi - .26 - k * .4575 + .012, .02, .035, metal); SHOWS.forEach((t, k) => letters(F, w, t, a + .12 + (k % 2 && k < 3 ? .35 : k === 3 ? .5 : 0), hi - .26 - (k + 1) * .4575 + .08, .29, .045, black, 1.25)); });
  });
}
const POSTERS = ['#c98d2e', '#355f78', '#a63a34', '#6e8b5a', '#d8cfb4', '#5a4470', '#c25b2a', '#27313d'].map((c) => ({ c, r: .5, glow: .14 }));
function street(F, s) {
  const z0 = Math.min(...[X0, 0, X1].map((x) => s.height(place(x, .2)))), floor = Math.max(...[-HALF, 0, HALF].map((x) => s.height(place(x, .1)))) + .03, deep = -3.6; F.rect(f, X0, z0 - 1.5, X1, z0, 0, tile);
  if (F.far) { F.rect(f, X0, z0, X1, CANOPY, 0, tile); return F.rect(f, X0 + .6, 29.25, -HALF - .5, CANOPY - .05, .03, cream).rect(f, HALF + .5, 29.25, X1 - .6, CANOPY - .05, .03, cream).rect(f, -HALF + .4, 27.1, HALF - .4, 29.6, .03, warm); }
  // piers of dark tile, and the cream strip over the shops
  for (const [a, b] of [[X0, X0 + .5], [-HALF - .5, -HALF], [HALF, HALF + .5], [X1 - .5, X1]]) F.block(f, a, z0 - .5, b, CANOPY, -.4, .12, tile, { back: false, top: false }); F.block(f, X0 + .5, 29.2, -HALF - .5, CANOPY, -.4, .02, cream, { back: false }).block(f, HALF + .5, 29.2, X1 - .5, CANOPY, -.4, .02, cream, { back: false });
  // left: a wall of posters. Right: a small shop
  { const a = X0 + .5, b = -HALF - .5, zs = Math.max(s.height(place(a, .1)), s.height(place(b, .1))) + .02; F.rect(f, a, z0, b, 29.2, -.12, black); if (F.part !== 'fine') F.block(f, a + .1, zs, a + .95, 29, -.12, -.02, metal, { back: false }).rect(f, a + .3, zs + 1.15, a + .75, zs + 1.55, 0, { c: '#7fb6d8', r: .3, glow: .7 });
    F.fine(() => { for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { const u = a + 1.15 + i * .62, z = 27.35 + k * .9, c = POSTERS[(i * 3 + k * 5) % 8]; if (u + .52 > b) continue; F.rect(f, u, z, u + .52, z + .8, -.1, c).rect(f, u + .06, z + .08, u + .46, z + .16, -.09, POSTERS[(i + k * 3 + 4) % 8]).rect(f, u + .1, z + .28, u + .42, z + .66, -.09, POSTERS[(i * 5 + k + 2) % 8]); } }); }
  if (F.part !== 'fine') { const a = HALF + .5, b = X1 - .5, zs = Math.max(s.height(place(a, .1)), s.height(place(b, .1))) + .03; room(F, s, g0, C + a, C + b, zs, 29.2, { kind: 'shop', deep: 3.4, id: 71, d: -.35, bar: black, doors: [C + a + 1.6], land: (x, y) => s.height([x, y]) }); }
  // the entrance: a deep porch with a ticket booth between two pairs of doors
  F.rect(f, -HALF, z0 - .5, HALF, floor, 0, terrazzo).quad(f(-HALF, floor, 0), f(HALF, floor, 0), f(HALF, floor, deep), f(-HALF, floor, deep), terrazzo).quad(f(-HALF, CANOPY, deep), f(HALF, CANOPY, deep), f(HALF, CANOPY, 0), f(-HALF, CANOPY, 0), soffit); for (const [a, b] of [[place(-HALF, 0), place(-HALF, deep)], [place(HALF, deep), place(HALF, 0)]]) F.rect(frame(a, b), 0, floor, -deep, CANOPY, 0, wine);
  const booth = [[-1.75, deep], [-1.75, -1.7], [-.9, -.9], [.9, -.9], [1.75, -1.7], [1.75, deep]]; for (let i = 0; i < 5; i++) { const w = frame(place(...booth[i]), place(...booth[i + 1])), mid = i > 0 && i < 4; F.rect(w, 0, floor, w.l, floor + 1.05, 0, mosaic).rect(w, 0, floor + (mid ? 1.95 : 1.05), w.l, CANOPY, 0, mosaic); if (mid) { F.rect(w, 0, floor + 1.05, w.l, floor + 1.95, -.08, pane).block(w, -.05, floor + 1.02, w.l + .05, floor + 1.09, -.1, .16, black, { back: false }); F.bar(w, 0, floor + 1.05, .06, floor + 1.95, -.08, .02, wine); F.bar(w, w.l - .06, floor + 1.05, w.l, floor + 1.95, -.08, .02, wine); } }
  both((e) => {
    const [a, b] = span(e, 1.75, HALF); F.rect(f, a, floor, b, CANOPY, deep, dark); const m = (a + b) / 2; F.block(f, e * 1.95 - .13, floor, e * 1.95 + .13, CANOPY, deep, -1.9, wine, { back: true }).block(f, e * (HALF - .15) - .13, floor, e * (HALF - .15) + .13, CANOPY, deep, deep + .2, wine, { back: false });
    for (const x of [m - .95, m + .02]) F.rect(f, x, floor + .08, x + .93, floor + 2.15, deep + .05, black).rect(f, x + .13, floor + .55, x + .8, floor + 2.02, deep + .06, warm).rect(f, x, floor + 2.25, x + .93, CANOPY - .25, deep + .05, warm); F.fine(() => { for (const x of [m - .1, m + .1]) F.s.rod(f(x, floor + .85, deep + .13), f(x, floor + 1.5, deep + .13), .02, metal, 5); });
  });
}

// ---- roof, sides, stage house
function shell(F) {
  const Z = (v, z) => z - (14 - Math.min(14, v)) * .204, X = [[U0, 42.75], [-8, 43.35], [-5, 44.1], [7, 44.15], [9, 43.6], [U1, 42.75]], v0 = -11.9, at = (u, v, z) => [...pt(u, v), z];
  for (let i = 0; i < 5; i++) { const [a, za] = X[i], [b, zb] = X[i + 1]; for (const [p, q] of [[v0, 14], [14, V1 - .1]]) F.quad(at(a, p, Z(p, za)), at(b, p, Z(p, zb)), at(b, q, Z(q, zb)), at(a, q, Z(q, za)), tar); }
  const wall = (u, e) => { const h = 42.75 + .25; const P = (v, z) => at(u, v, z), q = [[V1, 23.5], [V0, 23.5], [V0, Z(v0, h)], [v0, Z(v0, h)], [14, h], [V1, EAVE]]; for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) { const c = t.map((k) => P(...q[k])); F.tri(...(e < 0 ? c.reverse() : c), render); } };
  wall(U1, -1); wall(U0, 1); const yard = side([U0, V0], [U1, V0]); F.rect(yard, 0, 23.5, L, Z(v0, 42.9), 0, render); F.flat([[U0, V0], [U1, V0], [U1, v0], [U0, v0]].map((p) => at(...p, Z(v0, 42.75))), tar);
  F.prism(rect(-8.2, V0 + .02, 10, v0), 37, 47.8, render, tar).prism(rect(-2.7, -17.2, 4.6, -12.8), 47.8, 50, render, tar).prism(rect(-7.5, -11, -5, -9), 38.5, 45.6, render, tar); if (F.far) return;
  F.cornice(rect(-8.2, V0 + .02, 10, v0), [[0, 47.55], [.12, 47.6], [.12, 47.85], [-.1, 47.85]], render); F.fine(() => { for (const u of [-6, 2]) F.block(yard, u - U0, 25.6, u - U0 + 1.1, 27.7, 0, .06, black, { back: false }); });
}
// the hotel next door begins 1.5 m further along on the map, its wall is drawn to the theatre here
const filler = (F) => { F.prism(rect(-12.45, -18, U0, V1 - .25), 23.5, 42.3, brick, tar); };

function draw(F, s) { front(F); tower(F); figure(F); canopy(F, s); sign(F); street(F, s); shell(F); filler(F); }

export function base(s) {
  s.solid([[U0 - 1.6, V0], [U1, V0], [U1, V1], [-4.75, V1], [-4.75, V1 - 3.5], [6.3, V1 - 3.5], [6.3, V1]].filter((_, i) => i < 3).concat([[U0 - 1.6, V1]]).map((p) => pt(...p)), EAVE);
  const amber = '#ffae2e', hot = '#ff2238', runs = LETTERS.flatMap((l) => edge(l.f, l.g, l.a, l.z, l.w, l.h, .31, .055, { c: hot, r: .026, glow: .13, power: 1.3 }));
  if (!PLAIN) for (const e of [1, -1]) { const { w, t } = keel(e, .24); for (const l of LINES) runs.push({ p: bent(l, 1).map(([d, z]) => w(t(d), z, .05)), c: '#ffd21c', r: .024, glow: .26 }); } tubes(s, runs);
  const sheets = [], lamps = ROW.flatMap(([z, h]) => [z + h * .25, z + h * .75]); for (const e of [1, -1]) {
    const red = lamps.map((z) => ({ at: f(e * 1.35, z, 1.4), c: hot, power: .16 })), [a, b] = span(e, 2.32, 5); sheets.push([sheetOn(f, a, 34.8, b, CREST, .03), 4, 9, red]); const [p, q] = span(e, 1, 1.85); sheets.push([sheetOn(f, p, 34.8, q, 46.7, .48), 2, 9, red]);
    const o = FACES.find((x) => x.e === e), [m, n] = on(o, -.1, 2.02); sheets.push([sheetOn(o.w, m, 34.8, n, 50.3, .03), 4, 14, lamps.flatMap((z) => [on(o, .55, .56)[0], on(o, 1.7, 1.71)[0]].map((t) => ({ at: o.w(t, z, .55), c: hot, power: .016 })))]);
    for (const k of STRIPS) { const [x0, x1] = span(e, ...k), l = [{ at: f((x0 + x1) / 2, BAND + .2, .62), c: amber, power: .2 }]; sheets.push([sheetOn(f, x0, BAND + .02, x1, 41.5, .05), 4, 12, l]); }
  } wash(s, sheets, { veil: .75 });
  for (const x of [-3.6, 0, 3.6]) s.lamp(...place(x, 1.8), 29.9, 2.9, { reach: 7, power: .5, glow: false });
}
export const parts = [{
  at: [...pt(0, 4), 38], r: 27,
  far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); },
  near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); },
  fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); },
}];
