// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The tower with an oak on its roof, 1919 Beach Avenue on English Bay (1987): two sides of pale stone with windows two storeys high, a front of
// green glass with a round bay on a concrete cone, and above it a wide concrete bowl with the tree.
// Measured in the 2016 federal laser scan: outline, height of every storey (2.90 m, read from the edges of the balconies), terrace 58.8 m, rim of
// the bowl 59.9 m, curve of the roof 61.9 to 64.4 m, chimneys 64.7 m, balconies and half landings at the back, low wing 10.3 m, ground.
// Photos on Wikimedia Commons, looked at 2026-12-24: "Vancouver Eugenia Place (3925264726).jpg", Thomas Woodtli, 2009, and "2018-01-22 Sylvia Hote;
// (39950384541).jpg", Darren Kirby (the tower beside the hotel): how the windows are divided, the bay, bowl and tree, chimneys, colours.
// Architect Richard Henriquez, first pin oak planted 1987; it died, and a new pin oak of about 10 m was lifted up on 1 November 2017: cbc.ca, "Eugenia
// Place tree", 2017-11-01. House and tree together show how high the old forest stood here: viewpointvancouver.ca, 2017-11-02. Both read 2026-12-24.
// Guessed: concrete cone, piers, pool and granite wall at the street, how much the oak has grown since, the back, everything in the lobby, low wing and plants. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';

// u runs from the beach through the house, w across it, both from the middle of the front
const K = Math.SQRT1_2, O = [-1602.7 - 1.35 * K, 480.3 + 1.35 * K], pt = (u, w, z) => { const p = [O[0] + (u - w) * K, O[1] + (u + w) * K]; if (z !== undefined) p.push(z); return p; };
const wall = (a, b) => frame(pt(...a), pt(...b)), box = (u0, w0, u1, w1) => [pt(u0, w0), pt(u1, w0), pt(u1, w1), pt(u0, w1)], ring = (u, r, z, n, from = 0, to = 2 * Math.PI) => Array.from({ length: n + 1 }, (_, i) => { const a = from + (to - from) * i / n; return pt(u + Math.cos(a) * r, Math.sin(a) * r, z); });
const F0 = -.9, B = 17.7, H = 8.35, PIER = 1.3, FLOOR = 6.95, SOFFIT = 13.75, Z0 = 14.45, STEP = 2.9, L = (k) => Z0 + k * STEP, TERRACE = 58.8, PIERS = 60.75, EAVE = 61.9, BACK = 5.4, BAY = -1, R = 3.3, RIM = 59.75;
const BAYS = [[1.5, 5.7], [7.4, 11.5], [13.2, 17.1]];
// what the trees file calls a broad crown whose leaves turn red, as pin oaks do: kind 3 of src/life/season.js
const OAK = 3 << 8 | 16;
export const at = { x: -1597, y: 487, radius: 32 };

const stone = { c: '#9f988a', r: .88, finish: FINISH.courses }, smooth = { c: '#9d9688', r: .85 }, under = { c: '#8f897f', r: .9 }, concrete = { c: '#aaa596', r: .85, finish: FINISH.concrete }, bowl = { c: '#a3a295', r: .9 }, frameC = { c: '#83958c', r: .45, m: .35 }, dark = { c: '#3b403d', r: .7 }, copper = { c: '#5b4338', r: .6, m: .3 };
const patina = { c: '#7d867c', r: .7 }, soil = { c: '#3f3426', r: 1 }, paving = { c: '#a39c90', r: .9, finish: FINISH.slabs }, rust = { c: '#7a3f2c', r: .5 }, clear = { c: '#a9d2c2', thin: true }, water = { c: '#2c4644', r: .04, m: .2 }, granite = { c: '#9d9a93', r: .9, finish: FINISH.rough }, lamp = { c: '#fff0cf', r: .4, glow: 1.2 }, render = { c: '#c9c5ba', r: .85 }, deep = { c: '#28322f', r: .8 };
// the first of each list is a room with the light on
const front = [{ c: '#8aa583', r: .1, m: .15, glow: .3 }, { c: '#4f9c84', r: .07, m: .3 }, { c: '#5dab91', r: .08, m: .25 }, { c: '#47907b', r: .07, m: .3 }, { c: '#6bb59b', r: .1, m: .2 }, { c: '#2f6458', r: .06, m: .4 }], side = [{ c: '#8f9f84', r: .1, m: .15, glow: .3 }, { c: '#3d6a63', r: .07, m: .4 }, { c: '#6f9a92', r: .12, m: .2 }, { c: '#335650', r: .06, m: .45 }, { c: '#83aba3', r: .14, m: .15 }];

export function build(s) {
  const F = new Front(s).glass(clear); sides(F); glassFront(F); back(F); crown(s, F); lobby(s, F); wing(s, F); F.done(); garden(s);
  for (const a of [box(F0, -H, F0 + 1.5, -H + PIER), box(F0, H - PIER, F0 + 1.5, H), box(9.4, -5.6, B, 7)]) s.solid(a, EAVE);
  s.solid(box(F0 - .1, -H - .1, B + .1, H + .1), FLOOR);
}

// a window with its frame: a wide pane beside a narrow one with a vent on top; `turn` puts the narrow one on the left
function pane(F, f, a, b, z0, z1, d, list, id, k, turn = false, share = .5) {
  const m = turn ? a + (b - a) * share : b - (b - a) * share, [p, q] = turn ? [a, m] : [m, b], y = z0 + (z1 - z0) * .64; F.rect(f, a, z0, m, z1, d, pick(list, .15, id, k)).rect(f, m, z0, b, z1, d, pick(list, .15, id, k, rnd(id, k) < .6 ? 0 : 5));
  F.bar(f, m - .06, z0, m + .06, z1, d, d + .08, frameC).bar(f, p, y - .04, q, y + .04, d, d + .06, frameC);
}

// the two stone sides: seven rows of openings two storeys high, one row of single ones above them, balconies in the middle
function sides(F) {
  for (const e of [-1, 1]) {
    const f = e < 0 ? wall([F0, -H], [B, -H]) : wall([B, H], [F0, H]), X = (a, b) => e < 0 ? [a, b] : [f.l - b, f.l - a], id = e + 3, d = -.42; let s0 = 0;
    BAYS.forEach(([a, b], i) => {
      const [x0, x1] = X(a, b), [p, q] = X(s0, a), high = i ? EAVE : TERRACE; F.rect(f, p, SOFFIT, q, i ? EAVE : PIERS, 0, stone); s0 = b; let z = SOFFIT;
      const holes = [...Array.from({ length: 7 }, (_, k) => [L(2 * k) + .12, L(2 * k + 2) - 1.12]), [L(14) + .25, L(15) - .02], ...(i ? [[L(15) + .22, EAVE - .75]] : [])];
      holes.forEach(([lo, hi], k) => {
        const loggia = i === 1 && k < 7, e0 = loggia ? -1.5 : d; F.rect(f, x0, z, x1, lo, 0, stone); z = hi;
        F.quad(f(x0, lo, 0), f(x0, lo, e0), f(x0, hi, e0), f(x0, hi, 0), smooth).quad(f(x1, lo, e0), f(x1, lo, 0), f(x1, hi, 0), f(x1, hi, e0), smooth).quad(f(x0, lo, 0), f(x1, lo, 0), f(x1, lo, e0), f(x0, lo, e0), smooth).quad(f(x0, hi, e0), f(x1, hi, e0), f(x1, hi, 0), f(x0, hi, 0), under);
        const mid = k < 7 ? L(2 * k + 1) - .1 : null, rows = mid ? [[lo, mid - .16], [mid + .16, hi]] : [[lo, hi]];
        rows.forEach(([y0, y1], n) => pane(F, f, x0, x1, y0, y1, e0, side, id * 10 + i, k * 2 + n, (e < 0) !== (i === 2)));
        if (mid) F.block(f, x0, mid - .16, x1, mid + .16, e0, loggia ? .55 : e0 + .1, loggia ? smooth : frameC, { ends: loggia, back: false });
        F.bar(f, x0, lo, x1, lo + .08, e0, e0 + .1, frameC).bar(f, x0, hi - .08, x1, hi, e0, e0 + .1, frameC);
        if (loggia) for (const [y, out] of [[mid + .16, .5], [lo, -.12]]) { F.rect(f, x0 + .05, y + .1, x1 - .05, y + .95, out, clear).bar(f, x0, y + .95, x1, y + 1.02, out - .04, out + .02, frameC); for (let j = 0; j <= 4; j++) { const x = x0 + .03 + j * (x1 - x0 - .06) / 4; F.bar(f, x - .025, y, x + .025, y + .95, out - .045, out, frameC); } if (out > 0) for (const [x, g] of [[x0, 1], [x1, 0]]) { const c = [f(x, y + .1, -.02), f(x, y + .1, out), f(x, y + .95, out), f(x, y + .95, -.02)]; F.quad(...(g ? c : c.reverse()), clear); } }
      });
      F.rect(f, x0, z, x1, high, 0, stone);
    }); { const [p, q] = X(17.1, 18.6); F.rect(f, p, SOFFIT, q, EAVE, 0, stone); }
    // the end of the taller part above the terrace, and a rail of glass before it
    const [p, q] = X(1.5, 5.7); F.rect(f, p, TERRACE + .1, q, TERRACE + 1.05, -.1, clear).bar(f, p, TERRACE + 1.05, q, TERRACE + 1.12, -.14, -.06, frameC);
  }
}

// the front to the beach: glass between two piers, the round bay, the little drum on top of it
function glassFront(F) {
  const f = wall([F0, H], [F0, -H]), l = f.l, half = R * Math.cos(Math.asin((F0 + .4 - BAY) / R)), c0 = H - half, c1 = H + half, d = -.4;
  for (const [a, b, e] of [[0, PIER, 1], [l - PIER, l, 0]]) { F.rect(f, a, SOFFIT, b, PIERS, 0, stone); const x = e ? b : a, c = [f(x, SOFFIT, 0), f(x, SOFFIT, -1.5), f(x, PIERS, -1.5), f(x, PIERS, 0)]; F.quad(...(e ? c.reverse() : c), stone).rect(wall([F0 + 1.5, e ? H - PIER : -H], [F0 + 1.5, e ? H : -H + PIER]), 0, TERRACE, PIER, PIERS, 0, stone); const g = e ? box(F0, H - PIER, F0 + 1.5, H) : box(F0, -H, F0 + 1.5, -H + PIER); F.flat(g.map((p) => [...p, PIERS]), smooth); F.cornice(g, [[0, PIERS - .02], [.1, PIERS], [.1, PIERS + .12], [0, PIERS + .13]], copper); }
  [[PIER, c0, 0], [c1, l - PIER, 1]].forEach(([a, b, right]) => {
    for (let k = 0; k < 15; k++) { const top = k === 14 ? TERRACE - .35 : L(k + 1) - .3; pane(F, f, a, b, L(k) + .06, top, d, front, 61 + right, k, !!right, .38); F.block(f, a, k === 14 ? TERRACE - .35 : L(k + 1) - .3, b, k === 14 ? TERRACE : L(k + 1) + .06, d, d + .12, frameC, { ends: false, back: false }); }
    F.block(f, a, SOFFIT, b, L(0) + .06, d, d + .14, smooth, { ends: false, back: false }); for (const x of [a, b]) F.bar(f, x - .06, L(0), x + .06, TERRACE, d, d + .13, frameC);
    F.rect(f, a, TERRACE + .06, b, TERRACE + 1, d, clear).bar(f, a, TERRACE + 1, b, TERRACE + 1.07, d - .04, d + .04, frameC);
  });
  // the bay: nine straight panes round the curve, a low vent and a band under each storey
  const top = L(14), a0 = Math.PI - Math.PI * .57, a1 = Math.PI + Math.PI * .57, N = 9, P = ring(BAY, R, undefined, N, a0, a1);
  for (let i = 0; i < N; i++) {
    const g = frame(P[i], P[i + 1]); for (let k = 0; k < 14; k++) { const y = L(k); F.rect(g, 0, y + .55, g.l, y + STEP - .16, 0, pick(front, .15, k * 3 + (i >> 1), k)).rect(g, 0, y + .1, g.l, y + .5, 0, i % 2 ? front[5] : front[3]); F.bar(g, 0, y + .48, g.l, y + .57, 0, .06, frameC).bar(g, 0, y - .16, g.l, y + .12, 0, .09, frameC); }
    F.bar(g, -.05, L(0), .05, top, 0, .08, frameC); if (i === N - 1) F.bar(g, g.l - .05, L(0), g.l + .05, top, 0, .08, frameC); F.rect(g, 0, SOFFIT - .1, g.l, L(0) - .15, .02, frameC).rect(g, 0, top, g.l, top + .14, .02, frameC).rect(g, 0, top + .2, g.l, top + 1.02, -.02, clear).bar(g, 0, top + 1.02, g.l, top + 1.1, -.05, .03, frameC);
  }
  F.flat(P.map((p) => [...p, top + .02]), paving).flat(ring(BAY, R, SOFFIT - .1, N, a0, a1), under, false);
  // the wall behind the balcony and the drum that carries the bowl
  const w = wall([F0 + 1.3, half], [F0 + 1.3, -half]); F.rect(w, 0, top, w.l, TERRACE, 0, smooth).flat([pt(F0 + .4, half, top), pt(F0 + .4, -half, top), pt(F0 + 1.3, -half, top), pt(F0 + 1.3, half, top)], paving); for (const e of [-1, 1]) { const g = e < 0 ? wall([F0 + 1.3, -half], [F0 + .4, -half]) : wall([F0 + .4, half], [F0 + 1.3, half]); F.rect(g, 0, top, g.l, TERRACE, 0, smooth); }
  const D = ring(BAY + .5, 1.8, undefined, 12, Math.PI * .5, Math.PI * 1.5); for (let i = 0; i < 12; i++) { const g = frame(D[i], D[i + 1]); if (i % 3 === 1 || i > 2 && i < 9 && i % 2) F.hole(g, 0, top, g.l, 57.75, [.06, top + .1, g.l - .06, top + 2.2], .1, { wall: concrete, side: frameC, pane: front[5] }); else F.rect(g, 0, top, g.l, 57.75, 0, concrete); }
}

// rings of a round body, [radius, height] from the bottom up
function lathe(F, u, rows, st, n = 36) { for (let k = 0; k < rows.length - 1; k++) { const [a, b] = [ring(u, ...rows[k], n), ring(u, ...rows[k + 1], n)]; for (let i = 0; i < n; i++) F.quad(a[i], a[i + 1], b[i + 1], b[i], st); } }

// bowl, terrace, the curved roof with its glass gable, chimneys
function crown(s, F) {
  const C = BAY + .45; lathe(F, C, [[1.85, 57.6], [2.1, 57.85], [2.75, 58.3], [3.75, 58.9], [4.75, 59.42], [5.35, 59.66]], bowl); lathe(F, C, [[5.35, 59.66], [5.4, 59.7], [5.4, 59.88], [5.3, 59.9]], smooth); F.flat(ring(C, 5.3, 59.9, 36).slice(1), paving); lathe(F, C, [[2.5, 59.9], [2.5, 60.35], [2.35, 60.35]], concrete, 20); F.flat(ring(C, 2.35, 60.3, 20).slice(1), soil);
  { const a = ring(C, 5.2, 59.95, 24), b = ring(C, 5.2, 60.85, 24), n = 24; for (let i = 0; i < n; i++) { F.quad(a[i], a[i + 1], b[i + 1], b[i], clear); s.rod(b[i], b[i + 1], .025, frameC, 4); } }
  s.tree(...pt(C, 0), 9.6, 3, OAK, 60.3);
  F.flat([[F0 + .5, -H + .05], [BACK, -H + .05], [BACK, H - .05], [F0 + .5, H - .05]].map((p) => pt(...p, TERRACE)), paving);
  // the roof is a flat arch from side to side; a dark metal edge, below it boards
  const n = 16, W = H + 1.05, y = (w) => EAVE + .1 + 2.45 * (1 - Math.abs(w / W) ** 2.3), w = Array.from({ length: n + 1 }, (_, i) => -W + 2 * W * i / n), [r0, r1] = [BACK - .5, B + .5], q = (u, i, dz = 0) => pt(u, w[i], y(w[i]) + dz);
  for (let i = 0; i < n; i++) { F.quad(q(r0, i), q(r1, i), q(r1, i + 1), q(r0, i + 1), patina).quad(q(r0, i + 1, -.3), q(r1, i + 1, -.3), q(r1, i, -.3), q(r0, i, -.3), dark).quad(q(r0, i + 1, -.3), q(r0, i, -.3), q(r0, i), q(r0, i + 1), copper).quad(q(r1, i, -.3), q(r1, i + 1, -.3), q(r1, i + 1), q(r1, i), copper); }
  for (const e of [0, n]) { const c = [q(r0, e, -.3), q(r1, e, -.3), q(r1, e), q(r0, e)]; F.quad(...(e ? c.reverse() : c), copper); }
  // gables under the arch, glass to the beach and stone at the back
  const g = wall([BACK, H], [BACK, -H]), cols = 12, top = (x) => y(x - H) - .3; for (let i = 0; i < cols; i++) { const a = i * g.l / cols, b = a + g.l / cols, st = pick(front, .4, 77, i); F.quad(g(a, TERRACE, 0), g(b, TERRACE, 0), g(b, top(b), 0), g(a, top(a), 0), i % 11 ? st : stone); F.quad(g(a - .04, TERRACE, .06), g(a + .04, TERRACE, .06), g(a + .04, top(a), .06), g(a - .04, top(a), .06), frameC); }
  for (const h of [TERRACE + .06, TERRACE + 2.35]) F.bar(g, 1.4, h - .06, g.l - 1.4, h + .06, 0, .07, frameC); const m = wall([B, -H], [B, H]); for (let i = 0; i < 8; i++) { const a = i * m.l / 8, b = a + m.l / 8; F.quad(m(a, EAVE - .3, 0), m(b, EAVE - .3, 0), m(b, y(b - H) - .3, 0), m(a, y(a - H) - .3, 0), stone); }
  // a glass pergola over the terrace door
  for (let i = 0; i <= 10; i++) { const x = -5 + i, z = 61.75; F.block(wall([BACK - 1.7, 5.1], [BACK - 1.7, -5.1]), i + .06, z - .16, i + .14, z, -1.7, 0, frameC, { back: false }); if (i < 10) F.flat([pt(BACK - 1.7, x, z + .02), pt(BACK, x, z + .1), pt(BACK, x + 1, z + .1), pt(BACK - 1.7, x + 1, z + .02)], clear); }
  F.block(wall([BACK - 1.7, 5.1], [BACK - 1.7, -5.1]), 0, 61.55, 10.2, 61.62, -.1, 0, frameC);
  for (const e of [-1, 1]) for (const [a, b] of [[5.9, 7.2], [11.7, 13], [17.3, 18.6]]) {
    const c = e < 0 ? box(F0 + a, -H - .06, F0 + b, -H + 1.2) : box(F0 + a, H - 1.2, F0 + b, H + .06), [x, k] = [F0 + (a + b) / 2, e * (H - .57)]; F.prism(c, EAVE - .4, 64.7, stone, smooth, true); F.cornice(c, [[0, 64.55], [.09, 64.6], [.09, 64.74], [0, 64.76]], copper); s.rod(pt(x, k, 64.7), pt(x, k, 65.1), .22, dark, 8); F.prism(box(x - .42, k - .42, x + .42, k + .42), 65.22, 65.28, dark, dark, true); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.rod(pt(x + i * .34, k + j * .34, 64.7), pt(x + i * .34, k + j * .34, 65.24), .02, dark, 4);
  }
  s.sparks([[1.6, 5.3], [9.3, 9.1], [15, 9.1]].flatMap(([u, k]) => [pt(u, -k, EAVE - .3), pt(u, k, EAVE - .3)]), { c: '#ffe2b0', size: .5, power: .7 });
}

// the back: two columns of balconies, single windows, the staircase between them whose landings lie half a storey higher
function back(F) {
  const f = wall([B, -H], [B, H]), stair = [5.6, 8.6], cols = [[1, 3.4, 1], [3.9, 5.2, 0], [10.2, 13.8, 1], [14.4, 15.7, 0]]; let u = 0; F.rect(f, 0, SOFFIT, f.l, L(0), 0, stone);
  for (const [a, b, open] of [...cols.slice(0, 2), [...stair, 2], ...cols.slice(2)]) {
    F.rect(f, u, L(0), a, EAVE - .3, 0, stone); u = b; if (open === 2) continue;
    for (let k = 0; k < 16; k++) { const lo = L(k) + (open ? .08 : .9), hi = L(k) + 2.3, end = k === 15 ? EAVE - .3 : L(k + 1); F.hole(f, a, L(k), b, end, [a, lo, b, hi], .3, { wall: stone, side: smooth, pane: null }); pane(F, f, a, b, lo, hi, -.3, side, 30 + open + (a | 0), k, a > 8); if (open && k) { F.block(f, a - .15, L(k) - .18, b + .15, L(k), 0, 1.2, smooth, { back: false }).block(f, a - .1, L(k) + .1, b + .1, L(k) + .95, 1.08, 1.11, clear, { back: false }).bar(f, a - .15, L(k) + .95, b + .15, L(k) + 1.02, 1.05, 1.15, frameC); } }
  }
  F.rect(f, u, L(0), f.l, EAVE - .3, 0, stone); F.block(f, stair[0], SOFFIT, stair[1], 60.6, 0, .45, smooth, { back: false }); for (let k = 0; k < 15; k++) F.rect(f, stair[0] + .9, L(k) + 1.7, stair[1] - .9, L(k) + 2.5, .5, pick(side, .5, 90, k)); F.rect(f, stair[0], 60.6, stair[1], EAVE - .3, 0, stone).rect(f, stair[0], L(0), stair[1], L(0) + .01, 0, stone);
}

// below the tower: piers, the concrete cone with the way in from the beach, a lobby of glass and red stone
function lobby(s, F) {
  F.flat(box(F0, -H, B, H).map((p) => [...p, SOFFIT]), under, false); const foot = 5.2; F.prism([pt(F0 - .1, -H - .1), pt(B + .1, -H - .1), pt(B + .1, H + .1), pt(F0 - .1, H + .1)], foot, FLOOR, smooth, paving);
  for (const e of [-1, 1]) for (const [a, b] of [[0, 1.5], [5.7, 7.4], [11.5, 13.2], [17.1, 18.6]]) { const t = a && b < 18 ? 1.15 : PIER; F.prism(e < 0 ? box(F0 + a, -H, F0 + b, -H + t) : box(F0 + a, H - t, F0 + b, H), FLOOR, SOFFIT, stone); }
  // the cone, with a doorway cut into its front
  const rows = [[1.72, 5.3], [1.78, FLOOR + .7], [1.98, 9], [2.2, 10.05], [2.42, 11.2], [2.62, 11.95], [2.8, 12.9], [2.92, SOFFIT - .1]], n = 32, door = [Math.PI * .88, Math.PI * 1.12], head = FLOOR + 3, on = (i, k) => door[1] + (2 * Math.PI - door[1] + door[0]) * i / n;
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { const p = ([r, z], i) => { const a = on(i); return pt(BAY + Math.cos(a) * r, Math.sin(a) * r, z); }; F.quad(p(rows[k], i), p(rows[k], i + 1), p(rows[k + 1], i + 1), p(rows[k + 1], i), concrete); }
  const width = 1.72 * Math.sin(Math.PI * .12), f = wall([BAY - 1.63, width], [BAY - 1.63, -width]), lean = rows.filter(([, z]) => z >= 9).map(([r, z]) => [r, z]); const rim = (r, z, e) => pt(BAY + Math.cos(door[e]) * r, Math.sin(door[e]) * r, z), at = (z) => { let k = 0; while (k < rows.length - 2 && rows[k + 1][1] < z) k++; const [a, b] = [rows[k], rows[k + 1]]; return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); };
  const zs = [head, ...lean.map(([, z]) => z).filter((z) => z > head + .05)]; for (let k = 0; k < zs.length - 1; k++) for (let j = 0; j < 3; j++) { const p = (z, t) => { const a = door[0] + (door[1] - door[0]) * t; return pt(BAY + Math.cos(a) * at(z), Math.sin(a) * at(z), z); }; F.quad(p(zs[k], j / 3), p(zs[k], (j + 1) / 3), p(zs[k + 1], (j + 1) / 3), p(zs[k + 1], j / 3), concrete); }
  const inner = -.55; for (const e of [0, 1]) { const hi = head, x = e ? 2 * width : 0, a = [rim(at(FLOOR), FLOOR, e), rim(at(9), 9, e), rim(at(hi), hi, e), f(x, hi, inner), f(x, FLOOR, inner)]; for (const t of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) F.tri(...(e ? t : [...t].reverse()).map((i) => a[i]), concrete); }
  F.quad(f(0, head, inner), f(2 * width, head, inner), rim(at(head), head, 1), rim(at(head), head, 0), concrete); F.rect(f, 0, FLOOR, 2 * width, head, inner, clear).bar(f, width - .04, FLOOR, width + .04, head, inner, inner + .06, frameC).bar(f, 0, FLOOR + 2.2, 2 * width, FLOOR + 2.28, inner, inner + .06, frameC).bar(f, 0, FLOOR, .07, head, inner, inner + .06, frameC).bar(f, 2 * width - .07, FLOOR, 2 * width, head, inner, inner + .06, frameC); F.rect(f, -.2, FLOOR, 2 * width + .2, head + .2, -2.4, rust);
  // steps to it between two low walls
  { const g = wall([BAY - 1.6, 1.1], [BAY - 1.6, -1.1]), low = s.height(pt(BAY - 5, 0)), k = Math.max(2, Math.round((FLOOR - low) / .17)), h = (FLOOR - low) / k, deep = .34; for (let i = 0; i < k; i++) F.block(g, 0, foot, g.l, FLOOR - i * h, 0, .5 + (i + 1) * deep, smooth, { back: false, under: false }); s.foot([pt(BAY - 2.1 - k * deep, -1.1), pt(BAY - 1.6, -1.1), pt(BAY - 1.6, 1.1), pt(BAY - 2.1 - k * deep, 1.1)], low); for (const e of [-1, 1]) { const w0 = e < 0 ? -1.4 : 1.1; F.prism(box(BAY - 2.3 - k * deep, w0, BAY - 1.2, w0 + .3), foot, FLOOR + .25, concrete); s.rod(pt(BAY - 2.2 - k * deep, e * 1.02, low + .95), pt(BAY - 1.7, e * 1.02, FLOOR + .95), .025, frameC, 6); s.rod(pt(BAY - 2.2 - k * deep, e * 1.02, low), pt(BAY - 2.2 - k * deep, e * 1.02, low + .95), .025, frameC, 6); } }
  // lobby: glass towards the beach, red stone behind, one canopy to the pool
  const g = box(2.4, -5.6, 9.4, 7), G = [wall([2.4, 7], [2.4, -5.6]), wall([2.4, -5.6], [9.4, -5.6]), wall([9.4, 7], [2.4, 7])]; for (const v of G) { const n = Math.round(v.l / 1.6); F.rect(v, 0, FLOOR, v.l, SOFFIT, 0, clear); for (let i = 0; i <= n; i++) { const x = i * v.l / n; F.bar(v, x - .05, FLOOR, x + .05, SOFFIT, -.08, .06, frameC); } for (const z of [FLOOR + .1, FLOOR + 2.7, SOFFIT - .1]) F.bar(v, 0, z - .08, v.l, z + .08, -.08, .07, frameC); }
  F.prism(box(9.4, -5.6, B - .4, 7), FLOOR, SOFFIT, rust, rust); F.flat(g.map((p) => [...p, FLOOR + .06]), { c: '#8d7f70', r: .25 }); F.prism([pt(8.6, -8.9), pt(12.4, -8.9), pt(12.4, -5.5), pt(8.6, -5.5)], FLOOR + 2.75, FLOOR + 2.95, dark, dark, true); { const v = wall([9.4, -5.6], [B - .4, -5.6]); F.rect(v, .3, FLOOR, 2.3, FLOOR + 2.5, .06, side[0]).bar(v, 1.27, FLOOR, 1.33, FLOOR + 2.5, .06, .12, frameC); }
  const ceiling = []; for (const u of [3.4, 5.4, 7.4]) for (const w of [-3.6, .7, 5]) { F.flat([[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]].map(([a, b]) => pt(u + a, w + b, SOFFIT - .06)), lamp, false); if (w < 1) ceiling.push(pt(u, w, SOFFIT - .1)); } s.sparks(ceiling, { c: '#ffe2b0', size: .5 }); for (const [u, w] of [[4.5, -4], [4.5, 5.5]]) s.lamp(...pt(u, w), FLOOR, 5, { reach: 11, power: .8, glow: false });
}

// the low wing round the court, with a garden on its roof
function wing(s, F) {
  const P = [[1, 8.6], [23.3, 8.6], [23.3, -8], [32, -8], [31.5, 19], [1, 18.4]], p = P.map((q) => pt(...q)), z = 10.25, foot = Math.min(...p.map((q) => s.height(q))) - .5; p.forEach((a, i) => {
    const b = p[(i + 1) % 6], f = frame(a, b), low = Math.max(s.height(a), s.height(b)); if (i === 0) { F.rect(f, 0, foot, f.l, z, 0, render); return; } const n = Math.max(1, Math.floor(f.l / 3.4)), w = f.l / n; for (let k = 0; k < n; k++) { const x = k * w, y = Math.min(low + 1, z - 2.4); F.hole(f, x, foot, x + w, z, [x + .7, y, x + w - .7, y + 1.45], .16, { wall: render, side: smooth, pane: null }); pane(F, f, x + .7, x + w - .7, y, y + 1.45, -.16, side, 40 + i, k, k % 2 > 0); }
  });
  F.cornice(p, [[0, z - .35], [.35, z - .3], [.35, z - .02], [0, z]], dark).flat(p.map((q) => [...q, z - .45]), paving).parapet(p, z - .45, z, render); s.solid(p, z);
  for (const [a, b] of [[[1.9, 17.3], [30.4, 17.9]], [[1.9, 9.6], [1.9, 16.6]], [[24.4, -7], [30.9, -7]], [[30.7, -6], [30.4, 16.5]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.15); for (let i = 0; i <= n; i++) { const t = i / n; s.shrub(...pt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), z - .45, .55 + rnd(i, a[0]) * .25, .8 + rnd(i, b[1]) * .5); } }
}

// a pool beside the lobby, shrubs, and the low granite wall with its pointed stones along the street
function garden(s) {
  const F = new Front(s), zp = s.height(pt(7, -11)) + .5, edge = box(1.2, -12.6, 13.6, -9), hole = box(1.5, -12.3, 13.3, -9.3), foot = zp - 1.2; for (const q of [box(1.2, -12.6, 13.6, -12.3), box(1.2, -9.3, 13.6, -9), box(1.2, -12.3, 1.5, -9.3), box(13.3, -12.3, 13.6, -9.3)]) F.prism(q, foot, zp, smooth); F.flat(hole.map((p) => [...p, zp - .14]), water); s.solid(edge, zp);
  for (const [u, w, h, r] of [[2.7, -10.6, 1.35, .4], [3.4, -11, 1.05, .36], [3, -11.4, .8, .34], [3.7, -10.3, .7, .3]]) { const n = 7, a = Array.from({ length: n }, (_, i) => { const t = i / n * 6.283; return [u + Math.cos(t) * r * (.85 + .3 * rnd(i, h)), w + Math.sin(t) * r * (.85 + .3 * rnd(i, r))]; }); a.forEach((p, i) => { const q = a[(i + 1) % n], up = ([x, y]) => pt(u + (x - u) * .6, w + (y - w) * .6, zp + h); F.quad(pt(...p, zp - .2), pt(...q, zp - .2), up(q), up(p), granite); }); F.flat(a.map(([x, y]) => pt(u + (x - u) * .6, w + (y - w) * .6, zp + h)), granite); }
  for (const [a, b] of [[-9, -2.2], [2.2, 9.6]]) { const n = Math.round((b - a) / .95), step = (b - a) / n; for (let i = 0; i < n; i++) { const w0 = a + i * step, z = s.height(pt(-7.4, w0 + step / 2)), f = wall([-7.6, w0 + step], [-7.6, w0]), c = f.l / 2; F.block(f, 0, z - .4, f.l, z + .5, -.42, 0, granite, { ends: i === 0 || i === n - 1, back: true }); const t = f(c, z + .78, -.21), q = [f(.12, z + .5, -.02), f(f.l - .12, z + .5, -.02), f(f.l - .12, z + .5, -.4), f(.12, z + .5, -.4)]; q.forEach((p, k) => F.tri(p, q[(k + 1) % 4], t, granite)); }
    s.solid(box(-7.6, a, -7.18, b), s.height(pt(-7.4, (a + b) / 2)) + .6); }
  F.done(); let i = 0; for (const [a, b, n] of [[[-6.3, -8.6], [-6.3, -2.4], 8], [[-6.3, 2.4], [-6.3, 9.2], 9], [[-3.4, -8], [-3.4, -2.9], 6], [[-3.4, 2.9], [-3.4, 8.4], 7], [[-1.8, 3.6], [-1.8, 8], 5]]) for (let k = 0; k < n; k++, i++) { const t = k / (n - 1), p = pt(a[0] + (b[0] - a[0]) * t + rnd(i, 1) * .5, a[1] + (b[1] - a[1]) * t); s.shrub(...p, s.height(p) - .05, .45 + rnd(i, 2) * .4, .6 + rnd(i, 5) * .8, i % 6 === 2 ? [.34, .09, .15, 1] : undefined); }
}
