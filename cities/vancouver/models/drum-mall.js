// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The mall between Abbott, Pender and Keefer Place, 1999: two storeys of red brick, cinemas in silver boxes on top of them, a silver drum on
// the corner that widens towards the top, and a glass arcade that crosses the block where the railway once ran. Homes and a garden lie on the
// south-eastern roof, a tower stands beside them. Outline, every height and the curve of the arcade: federal laser scan of 2016. Drum, brick,
// boxes and their colours: photos of the corner of 2014 and 2025, looked at only. The other three sides, the homes and the garden are guesses.
// The cinema's name and sign are invented. 3D made with: Claude Opus 5.6
import { rows, letters, textWidth, st } from '../../../src/world/oldfront.js';
import { later } from '../../../src/world/later.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';
import data from './drum-mall.json' with { type: 'json' };

export const at = { x: 1042, y: -480, radius: 85 };

const DECK = 18.9, SILVER = st('#c3c7c8', { r: .5, m: .25, finish: FINISH.panels }), RIM = st('#aab0b2', { r: .5, m: .3 }), ROOF = st('#a5a39c', { r: .95 }), STEEL = st('#59666a', { r: .5, m: .4 }), WHITE = st('#dfe3e2', { r: .5 }), DARK = st('#2f383b', { r: .6 });
const SKY = st('#7d979c', { r: .08, m: .35, glow: .08 }), HALL = [st('#54452e', { r: .1, m: .35, glow: .34 }), st('#3f4a4c', { r: .07, m: .5, glow: .16 }), st('#55605f', { r: .07, m: .5, glow: .1 })], GOLD = st('#d9a441', { r: .45, m: .2, glow: .5 }), SIGN = st('#f3f3ee', { r: .5, glow: .7 }), SHADOW = st('#4c5457', { r: .8 }), GRASS = st('#71854f', { r: 1 }), PLANT = st('#4d6338', { r: 1 });

// --- the drum: an oval, 28.6 by 23 m at the top. k: its size at this height, 1 at the top
const C = [996.5, -424.3], A = [.5, -.866], B = [.866, .5], TOP = 31.9, FOOT = 17.6, size = (z) => z > FOOT ? .78 + .22 * (z - FOOT) / (TOP - FOOT) : .73 + .05 * Math.max(0, z - 10.9) / 6.7;
const oval = (t, k, d = 0) => { const a = 14.3 * k + d, b = 11.5 * k + d; return [C[0] + a * Math.cos(t) * A[0] + b * Math.sin(t) * B[0], C[1] + a * Math.cos(t) * A[1] + b * Math.sin(t) * B[1]]; };
const FRONT = 3.32;      // the angle that looks out over the crossing
const band = (F, n, z0, z1, k0, k1, style, d = 0) => { for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => j / n * Math.PI * 2), p = (t, z, k) => [...oval(t, k, d), z]; F.quad(p(a, z0, k0), p(b, z0, k0), p(b, z1, k1), p(a, z1, k1), typeof style === 'function' ? style(i) : style); } };
const ring = (n, k) => Array.from({ length: n }, (_, i) => oval(i / n * Math.PI * 2, k));

function drum(F, D, s, G) {
  const n = D ? 56 : 24; band(F, n, FOOT, TOP, size(FOOT), 1, SILVER); band(F, n, TOP, TOP, 1, .97, RIM); band(F, n, TOP, 28.3, .97, .955, (i) => RIM); F.flat(ring(n, .96).map((p) => [...p, 28.3]), ROOF);
  // the higher half of the roof
  const half = ring(n, .965).filter(([x, y]) => (x - 999) * .755 - (y + 417.5) * .656 > 0); half.push(half.shift()); const cut = half.reduce((m, p, i) => { const q = half[(i + 1) % half.length], l = Math.hypot(p[0] - q[0], p[1] - q[1]); return l > m[0] ? [l, i] : m; }, [0, 0])[1], poly = [...half.slice(cut + 1), ...half.slice(0, cut + 1)];
  F.flat(poly.map((p) => [...p, TOP - .06]), ROOF); F.rect(frame(poly.at(-1), poly[0]), 0, 28.3, frame(poly.at(-1), poly[0]).l, TOP - .06, 0, RIM);
  // below: a ring of glass, a silver ring, the roof over the entrance, and the glass hall
  const pane = (i) => HALL[rnd(i, 3) < .4 ? 0 : 1 + Math.floor(rnd(i, 5) * 2)]; band(F, n, 12.3, FOOT, size(12.3), size(FOOT), pane); band(F, n, 10.9, 12.3, .73, size(12.3), SILVER, .12); band(F, n, G - .4, 10.7, .66, .66, pane);
  band(F, n, 10.55, 10.9, .93, .93, STEEL); F.flat(ring(n, .93).map((p) => [...p, 10.9]), STEEL).flat(ring(n, .93).map((p) => [...p, 10.55]), WHITE, false);
  // the sign, bent around the drum
  const bent = (u, z, d = 0) => [...oval(FRONT + u / 11.4, size(z), .05 + d), z], word = (E, t, h, z) => { letters(E, bent, t, -textWidth(t, h) / 2 + .1, z - .1, h, .07, SHADOW, 1.5); letters(E, bent, t, -textWidth(t, h) / 2, z, h, .16, SIGN, 1.15); };
  for (const E of D ? [D] : [F]) {
    word(E, 'MOONLIGHT', 1.8, 21.2); word(E, 'MOVIES', 1.8, 18.5);
    for (const [r, w] of [[1.55, .26], [1.02, .16]]) for (let i = 0; i < 20; i++) { const p = (j, q) => bent(Math.cos(j * Math.PI / 10) * q * 1.7, 25.3 + Math.sin(j * Math.PI / 10) * q, .16); E.quad(p(i, r), p(i, r + w), p(i + 1, r + w), p(i + 1, r), GOLD); }
  }
  if (!D) return;
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, u = .045 / 11, w = (z0, z1, k0, k1, d) => { const p = (q, z, k) => [...oval(q, k, d), z]; D.quad(p(t - u, z0, k0), p(t + u, z0, k0), p(t + u, z1, k1), p(t - u, z1, k1), DARK); }; w(12.3, FOOT, size(12.3), size(FOOT), .05); w(G, 10.55, .66, .66, .05); }
  for (const z of [G + 2.7, 14.9]) band(D, n, z, z + .09, z < 11 ? .66 : size(z), z < 11 ? .66 : size(z + .09), DARK, .06);
  for (let k = -2; k < 2; k++) { const t = FRONT + (k + .5) * .15, a = oval(t - .055, .66, .12), b = oval(t + .055, .66, .12), f = frame(a, b); D.rect(f, 0, G + .05, f.l, G + 2.5, 0, WHITE).rect(f, .1, G + .3, f.l - .1, G + 2.35, .03, HALL[0]); }
}

// --- the cinemas
const BOXES = [[29.3, [[985.6, -439], [985.6, -465.3], [1010.8, -465.3], [1010.8, -449], [1043.5, -455.3], [1050, -428.9], [1013.5, -418.9], [1010.5, -430.5], [1000.3, -439]]], [28, [[988.8, -465.3], [988.8, -517], [1000, -516.8], [1060, -461], [1068.5, -451.5], [1073, -446], [1075, -439.6], [1049.3, -432], [1043.5, -455.3], [1010.8, -449], [1010.8, -465.3]]]];
function cinemas(F, D) {
  for (const [z, o] of BOXES) { F.prism(o, DECK - .1, z, SILVER, ROOF); o.forEach((a, i) => { const f = frame(a, o[(i + 1) % o.length]); F.rect(f, 0, z - .3, f.l, z + .02, .06, RIM); }); }
  // plant on the roof, and the glass crescent inside the arcade's bow
  for (let k = 0; k < 13; k++) { const x = 1006.3 + (k % 2) * .5, y = -451 - k * 4.4; F.prism([[x - 1.6, y - 1.4], [x + 1.6, y - 1.4], [x + 1.6, y + 1.4], [x - 1.6, y + 1.4]], y < -465 ? 28 : 28, 29.9 + rnd(k, 9) * 1.4, RIM); }
  for (const [x, y] of [[1012, -443], [1024, -447], [1037, -451], [1021, -457], [1055, -452]]) F.prism([[x - 3, y - 1.8], [x + 3, y - 2.6], [x + 3.4, y + 1], [x - 2.6, y + 1.8]], 28, 31.2, RIM);
  const n = D ? 18 : 9, p = (i, r, z) => { const t = .86 + 3.03 * i / n; return [1037 + Math.cos(t) * r, -480 + Math.sin(t) * r, z]; };
  for (let i = 0; i < n; i++) { F.quad(p(i, 22, 28), p(i + 1, 22, 28), p(i + 1, 22, 31.4), p(i, 22, 31.4), SKY).quad(p(i + 1, 16.4, 28), p(i, 16.4, 28), p(i, 16.4, 31.4), p(i + 1, 16.4, 31.4), SKY).quad(p(i, 22.4, 31.4), p(i + 1, 22.4, 31.4), p(i + 1, 16, 32.2), p(i, 16, 32.2), RIM); D?.quad(p(i, 22.06, 28), p(i + .06, 22.06, 28), p(i + .06, 22.06, 31.4), p(i, 22.06, 31.4), DARK); }
  for (const [i, e] of [[0, 1], [n, -1]]) { const q = [p(i, 16.4, 28), p(i, 22, 28), p(i, 22, 31.5), p(i, 16.4, 32.1)]; F.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), RIM); }
}

// --- the arcade: t along it from the south-west, w across it to the south-east. Its curve as the scan saw it: narrow at both ends, wider in the middle
const O = [1005, -523.7], T = [.7243, .6895], LONG = 109.1, way = (t, w, z) => [O[0] + T[0] * t + T[1] * w, O[1] + T[1] * t - T[0] * w, z];
const BOW = [[-5.4, 28.8], [-4, 30], [-3, 31], [-2, 31.9], [-1, 31.7], [0, 31.2], [1, 30.9], [2, 30.3], [3, 29.4], [4, 27.8], [5, 25.6], [5.6, 23.6]], WIDE = [[-10, 28.6], [-9, 30], [-7, 31.2], [-5.5, 31.9], ...BOW.slice(3)];
function arcade(F, D, s, G) {
  for (const [t0, t1, P] of [[0, 25, BOW], [25, 71, WIDE], [71, LONG, BOW]]) {
    for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; F.quad(way(t0, b[0], b[1]), way(t1, b[0], b[1]), way(t1, a[0], a[1]), way(t0, a[0], a[1]), SKY); }
    const f = frame(way(t0, 5.6), way(t1, 5.6)), g = frame(way(t1, P[0][0]), way(t0, P[0][0])); F.rect(f, 0, DECK, f.l, 23.7, 0, HALL[2]).rect(g, 0, DECK, g.l, P[0][1], 0, RIM);
    // where the wide part begins, a wall closes the step
    if (P === WIDE) for (const [t, e] of [[t0, -1], [t1, 1]]) for (let i = 0; i < 3; i++) { const [a, b] = [P[i], P[i + 1]], q = [way(t, a[0], 28), way(t, b[0], 28), way(t, b[0], b[1]), way(t, a[0], a[1])]; F.quad(...(e < 0 ? q : [q[1], q[0], q[3], q[2]]), RIM); }
    if (!D) continue; const n = Math.round((t1 - t0) / 3.1);
    for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], q = (d, p) => way(t + d, p[0], p[1] + .07); D.quad(q(-.07, b), q(.07, b), q(.07, a), q(-.07, a), WHITE); } if (k < n) D.bar(f, (t1 - t0) * k / n, DECK, (t1 - t0) * k / n + .1, 23.7, 0, .07, WHITE); }
    for (const i of [2, 5, 8]) { const [w, z] = P[i]; D.quad(way(t0, w + .05, z + .06), way(t1, w + .05, z + .06), way(t1, w - .05, z + .07), way(t0, w - .05, z + .07), WHITE); }
  }
  // both ends: glass from the street up to the curve, doors, and an open steel frame that reaches out over the sidewalk
  for (const [t, e] of [[0, -1], [LONG, 1]]) {
    const W = (w, z, d = 0) => way(t + e * d, w, z), top = (w) => { const i = Math.max(0, BOW.findIndex((p) => p[0] >= w) - 1), [a, b] = [BOW[i], BOW[i + 1] || BOW[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, (w - a[0]) / (b[0] - a[0] || 1)); }, put = (Q, w0, w1, z0, a, b, d, style) => { const q = [W(w0, z0, d), W(w1, z0, d), W(w1, b, d), W(w0, a, d)]; Q.quad(...(e < 0 ? q : [q[1], q[0], q[3], q[2]]), style); };
    for (let i = 0; i + 1 < BOW.length; i++) { const [a, b] = [BOW[i], BOW[i + 1]]; put(F, a[0], b[0], G - .6, a[1], b[1], 0, HALL[i % 3]); }
    // below the roof garden the glass turns the corner, so that no slit is left beside the houses
    { const lo = e < 0 ? t - .3 : t - 1.5, hi = lo + 1.8; F.rect(frame(way(lo, 5.6), way(hi, 5.6)), 0, G - .6, 1.8, DECK, 0, HALL[2]).rect(frame(way(hi, -5.4), way(lo, -5.4)), 0, G - .6, 1.8, DECK, 0, RIM); }
    if (!D) continue;
    for (let w = -5.4; w <= 5.6; w += 1.375) put(D, w - .05, w + .05, G, top(w), top(w), .05, WHITE); for (let z = G + 3.1; z < 28; z += 3.1) put(D, -5.4, z > 23.4 ? 5.6 - (z - 23.4) * .37 : 5.6, z, z + .1, z + .1, .06, WHITE);
    for (let k = -2; k < 2; k++) { put(D, k * 1.1 + .06, k * 1.1 + 1.04, G + .05, G + 2.4, G + 2.4, .1, DARK); put(D, k * 1.1 + .16, k * 1.1 + .94, G + .3, G + 2.28, G + 2.28, .13, HALL[0]); }
    for (const d of [2.6, 5.2, 7.8]) for (let i = 0; i + 1 < BOW.length; i++) s.rod(W(BOW[i][0], BOW[i][1], d), W(BOW[i + 1][0], BOW[i + 1][1], d), .09, STEEL, 5, true);
    for (const i of [0, 3, 6, 9, 11]) s.rod(W(BOW[i][0], BOW[i][1], 0), W(BOW[i][0], BOW[i][1], 7.8), .07, STEEL, 5, true);
    for (const i of [0, 11]) s.rod(W(BOW[i][0], G, 7.8), W(BOW[i][0], BOW[i][1], 7.8), .14, STEEL, 8, true);
  }
}

// the garden on the roof between the homes
const LAWN = [[1049, -497], [1060, -489], [1069, -486], [1068, -500], [1062, -510], [1050, -506]];
function garden(F, D) { F.flat(LAWN.map((p) => [...p, DECK + .08]), GRASS); for (const [x, y, l, w] of [[1072.5, -492, 1.4, 22], [1036, -509, 6, 1.6], [1056, -484.5, 9, 1.4]]) F.prism([[x - l / 2, y - w / 2], [x + l / 2, y - w / 2], [x + l / 2, y + w / 2], [x - l / 2, y + w / 2]], DECK, DECK + .8, PLANT); }

export function build(s) {
  const G = s.height([996, -409]), [g0, g1] = [way(-3, 0), way(LONG + 3, 0)].map((p) => s.height([p[0], p[1]])); rows(s, data.buildings);
  const part = (x, y, r, make, z = 20) => ({ at: [x, y, z], r, far: (site) => { const F = new Front(site); make(F, null, site); F.done(); }, near: (site) => { const F = new Front(site); make(F, new Front({ raw() {} }), new Proxy({}, { get: () => () => {} })); F.done(); }, fine: (site) => { const D = new Front(site); make(new Front({ raw() {} }), D, site); D.done(); } });
  later(s, [part(C[0], C[1], 15, (F, D, q) => drum(F, D, q, G)), part(1030, -470, 45, cinemas), part(1044, -486, 60, (F, D, q) => arcade(F, D, q, Math.min(g0, g1))), part(1060, -497, 20, garden)], { size: 2, spread: 60 });
  s.solid(ring(20, .67), TOP); for (const [z, o] of BOXES) s.solid(o, z); s.solid([way(0, -5.4), way(0, 5.6), way(LONG, 5.6), way(LONG, -5.4)].map((p) => [p[0], p[1]]), 30);
  for (const [x, y, h] of [[1035, -506.5, 5.6], [1063.5, -504.5, 5.8], [1066, -471.5, 6.4], [1070, -468.5, 5.4], [1051, -489, 4.6], [1043, -496, 4.2], [1036, -521, 5], [1041, -534.5, 4.4]]) s.tree(x, y, h, h * .38, 0, DECK);
  for (const t of [-.5, -.25, 0, .25, .5]) { const [x, y] = oval(FRONT + t, .8); s.lamp(x, y, G + 4.3, 4.3, { reach: 7, power: .8, glow: false }); }
}
