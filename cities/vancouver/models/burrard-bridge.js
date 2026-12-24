// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Burrard Bridge (1932): the two concrete gateways over the road, on the piers in the water, and the steel truss between them.
// Measured in the 2016 federal laser scan: place, direction, outline and height of the towers, roof of the galleries, the curve of
// the truss and its nine frames. From photos of 2012 to 2016: arches, windows, tiles, brackets, prows, colours.
// The city crest and the two figures on the prows are plain stand-ins of our own. Guessed: thickness of the steel, shape of the
// piers below the deck. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near } from '../../../src/world/front.js';

const cream = { c: '#d3c08c', r: .9, finish: FINISH.concrete }, pale = { c: '#c3b9a0', r: .92, finish: FINISH.concrete }, stone = { c: '#a8a08c', r: .95, finish: FINISH.concrete }, inside = { c: '#a99a72', r: .95 };
const tile = { c: '#6e3a2c', r: .7 }, ridge = { c: '#5c3025', r: .75 }, blue = { c: '#8fc3cc', r: .45 }, green = { c: '#9cc9ad', r: .45 }, pane = { c: '#262b2e', r: .3, m: .2 }, bar = { c: '#4b4a44', r: .7 };
const steel = { c: '#7e878b', r: .6, m: .25 }, dark = { c: '#646c70', r: .65, m: .25 };

// t runs along the bridge from the north gateway to the south, o across it, positive to the east
const A = [-1098.63, -981.9], U = [-.89743, -.44116], W = [.44116, -.89743], xy = (t, o) => [A[0] + U[0] * t + W[0] * o, A[1] + U[1] * t + W[1] * o], P = (t, o, z) => [...xy(t, o), z];
export const at = { x: A[0] + U[0] * 57, y: A[1] + U[1] * 57, radius: 62 };

const GATES = [8.6, 104.8], TOWER = [9.7, 15.1], HALF = 3.75, TOP = 45.1, CROWN = 46.3, LOW = 38.9, EAVE = 44.1, RIDGE = 45.4;      // metres above sea level
const PLANE = 9.95, FRAMES = [[20.6, 39.7], [29.65, 43], [38.7, 45], [47.75, 45.8], [56.8, 45.9], [65.85, 45.7], [74.9, 44.9], [83.95, 42.8], [93, 39.9]];

export function build(s) {
  const F = new Front(s), deck = (t, o = 0) => s.terrain.deck(...xy(t, o)) ?? 31.6, rect = (t0, t1, o0, o1) => [xy(t0, o0), xy(t1, o0), xy(t1, o1), xy(t0, o1)], block = (t0, t1, o0, o1, z0, z1, st, top = st, under = false) => F.prism(rect(t0, t1, o0, o1), z0, z1, st, top, under);
  // a wall between two spots that looks away from the middle of its tower
  const wall = (a, b, [t, o]) => { const p = xy(...a), q = xy(...b), c = xy(t, o); return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0 ? frame(p, q) : frame(q, p); };

  for (const g of GATES) {
    const D = deck(g), bottom = D - 1.3;
    // below the deck: two shafts, wider at the foot, and the recessed wall that joins them
    for (const e of [-1, 1]) {
      const o = [9.2 * e, 15.6 * e]; block(g - 4.6, g + 4.6, o[0] - .4 * e, o[1] + .5 * e, -4, 3.2, stone); block(g - 4.1, g + 4.1, ...o, 3.2, bottom, pale); block(g - 4.3, g + 4.3, o[0], o[1] + .2 * e, 22.6, 23, pale, pale, true);
      s.solid(rect(g - 4.6, g + 4.6, o[0] - .4 * e, o[1] + .5 * e), 3.2).solid(rect(g - 4.1, g + 4.1, ...o), bottom);
    }
    block(g - 3.1, g + 3.1, -9.4, 9.4, -4, bottom, stone); s.solid(rect(g - 3.1, g + 3.1, -9.4, 9.4), bottom);

    for (const e of [-1, 1]) {
      // A tower: open below, where the sidewalk passes through a round arch, and closed above
      const [i, o] = TOWER.map((v) => v * e), m = [g, (i + o) / 2], w = TOWER[1] - TOWER[0], z = D - 1.2, hole = [.75, z, w - 1.35, D + 4.3], side = [HALF - .95, D + .9, HALF + .95, D + 3.9];
      for (const k of [-1, 1]) {
        const f = wall([g + k * HALF, i], [g + k * HALF, o], m), q = xy(g + k * HALF, i), from = Math.hypot(f(0, 0)[0] - q[0], f(0, 0)[1] - q[1]) < .1, h = from ? hole : [w - hole[2], z, w - hole[0], hole[3]];
        F.arch(f, 0, z, w, LOW, h, .7, { wall: cream, side: pale, n: 10 }); F.arch(f, 0, LOW, w, TOP, [w / 2 - .42, LOW + 1.5, w / 2 + .42, LOW + 3.6], .3, { wall: cream, side: pale, pane });
        const r = wall([g + k * (HALF - .7), i], [g + k * (HALF - .7), o], [g + k * 9, m[1]]), l = Math.hypot(r(0, 0)[0] - xy(g + k * (HALF - .7), i)[0], r(0, 0)[1] - xy(g + k * (HALF - .7), i)[1]) < .1 ? hole : [w - hole[2], z, w - hole[0], hole[3]]; F.arch(r, 0, z, w, D + 6.6, l, 0, { wall: inside, n: 10 });
        for (const [a, b] of [[0, hole[0]], [hole[2], w]]) for (const n of [HALF, HALF - .7]) s.rails.push(...xy(g + k * n, i + a * e), ...xy(g + k * n, i + b * e), D + 6, D - .6);
        for (const [a, b, d] of [[LOW - .1, LOW + .12, .1], [LOW + 4.6, LOW + 4.8, .1], [LOW + 5, LOW + 5.2, .14], [TOP - .2, TOP + .02, .12]]) F.block(f, -.1, a, w + .1, b, 0, d, pale);
      }
      const out = wall([g - HALF, o], [g + HALF, o], m), back = wall([g - HALF, i], [g + HALF, i], m);
      F.arch(out, 0, z, HALF * 2, LOW, side, .55, { wall: cream, side: pale }); F.arch(back, 0, z, HALF * 2, LOW, side, .55, { wall: cream, side: pale }); F.arch(out, 0, LOW, HALF * 2, TOP, [HALF - .42, LOW + 1.5, HALF + .42, LOW + 3.6], .3, { wall: cream, side: pale, pane }); F.rect(back, 0, LOW, HALF * 2, TOP, 0, cream);
      for (const [a, b, d] of [[LOW - .1, LOW + .12, .1], [LOW + 4.6, LOW + 4.8, .1], [LOW + 5, LOW + 5.2, .14], [TOP - .2, TOP + .02, .12]]) F.block(out, 0, a, HALF * 2, b, 0, d, pale);
      F.block(out, side[0] - .4, D + .45, side[2] + .4, D + .85, 0, .75, pale); for (const u of [side[0], side[2] - .3]) F.block(out, u, D - .3, u + .3, D + .45, 0, .5, pale);       // the little balcony over the water
      for (const n of [i, o]) s.rails.push(...xy(g - HALF, n), ...xy(g + HALF, n), D + 6, D - .6);
      F.flat(rect(g - HALF, g + HALF, i, o).map((p) => [...p, TOP]), stone); F.flat(rect(g - HALF, g + HALF, i, o).map((p) => [...p, D + 6.6]), inside, false);
      block(g - HALF + .9, g + HALF - .9, i + .35 * e, o - .35 * e, TOP, CROWN - .45, cream, stone); block(g - HALF + .15, g + HALF - .15, m[1] - 1.35, m[1] + 1.35, TOP, CROWN, cream, stone);
      // a ship's prow over the sidewalk, on the side where people arrive, with a plain figure on it
      const k = g < 50 ? -1 : 1, c = (t, a, h) => P(g + k * (HALF + t), m[1] + a, D + h), hull = [[c(0, -1, 7.2), c(0, 1, 7.2), c(1.5, 0, 7.75)], [c(0, -.75, 6.3), c(0, .75, 6.3), c(.95, 0, 6.5)], [c(0, -.1, 5.75), c(0, .1, 5.75), c(.15, 0, 5.8)]];
      for (let n = 0; n < 2; n++) { const [a, b] = [hull[n], hull[n + 1]]; for (const [x, y] of [[0, 2], [2, 1]]) k > 0 === (x === 0) ? F.quad(b[x], b[y], a[y], a[x], pale) : F.quad(b[y], b[x], a[x], a[y], pale); } k > 0 ? F.tri(hull[0][0], hull[0][2], hull[0][1], pale) : F.tri(hull[0][0], hull[0][1], hull[0][2], pale); F.tri(hull[0][0], hull[0][1], hull[0][2], pale).tri(hull[0][0], hull[0][2], hull[0][1], pale);
      s.rod(c(.45, 0, 7.3), c(.38, 0, 8.3), .3, pale, 8); s.rod(c(.38, 0, 8.3), c(.36, 0, 8.55), .12, pale, 6); { const b = c(.38, 0, 8.7); s.kit.ball(.21, pale, b[0], b[2], -b[1], 10); }
    }

    // The gallery over the road: brackets, windows, a band of blue and green tiles, and a tiled roof
    const G = 3.05, wide = TOWER[0] * 2; for (const k of [-1, 1]) {
      const f = wall([g + k * G, -TOWER[0]], [g + k * G, TOWER[0]], [g, 0]), win = [.065, .23, .285, .34, .66, .715, .77, .935].map((v) => v * wide); let u = 0;
      F.rect(f, 0, LOW, wide, LOW + 2, 0, cream).rect(f, 0, LOW + 3.3, wide, EAVE, 0, cream); for (const v of win) { F.rect(f, u, LOW + 2, v - .4, LOW + 3.3, 0, cream); F.hole(f, v - .4, LOW + 2, v + .4, LOW + 3.3, [v - .4, LOW + 2, v + .4, LOW + 3.3], .22, { wall: cream, side: pale, pane }); F.bars(f, [v - .4, LOW + 2, v + .4, LOW + 3.3], 3, 3, -.22, .05, bar); u = v + .4; } F.rect(f, u, LOW + 2, wide, LOW + 3.3, 0, cream);
      F.block(f, 0, LOW, wide, LOW + .75, 0, .22, pale); for (let n = 0; n < 17; n++) { const v = (n + .5) / 17 * wide; F.block(f, v - .22, LOW + .75, v + .22, LOW + 1, 0, .26, cream); }
      const n = 56, h = .3; for (let a = 0; a < n; a++) for (let b = 0; b < 4; b++) F.rect(f, .3 + (wide - .6) * a / n, EAVE - .3 - h * (b + 1), .3 + (wide - .6) * (a + 1) / n, EAVE - .3 - h * b, .02, (a + b) % 2 ? blue : green);
      for (const v of [.17, .39, .61, .83]) { const c = v * wide; F.block(f, c - .24, EAVE - 2.1, c + .24, EAVE - .55, 0, .12, pale).block(f, c - .3, EAVE - .6, c + .3, EAVE, 0, .42, cream); }
      // a plain shield with waves in place of the city crest
      const c = wide / 2, y = LOW + 1.4; F.shape(f, [[c - .7, y + 2.5], [c - .7, y + .9], [c, y], [c + .7, y + .9], [c + .7, y + 2.5]], 0, .16, pale); for (let b = 0; b < 3; b++) F.rect(f, c - .5, y + .95 + b * .5, c + .5, y + 1.17 + b * .5, .18, blue);
      // roof and haunches
      const r = (o, t, z) => P(g + k * t, o, z), slope = [r(-TOWER[0], G + .45, EAVE), r(TOWER[0], G + .45, EAVE), r(TOWER[0], 0, RIDGE), r(-TOWER[0], 0, RIDGE)]; k > 0 ? F.quad(...slope, tile) : F.quad(slope[1], slope[0], slope[3], slope[2], tile); F.block(f, 0, EAVE - .14, wide, EAVE + .01, 0, .45, ridge); for (let a = 0; a <= 64; a++) { const o = -TOWER[0] + a / 64 * wide; s.rod(r(o, G + .47, EAVE + .02), r(o, 0, RIDGE + .02), .07, a % 3 ? tile : ridge, 4); }
    }
    F.flat(rect(g - G, g + G, -TOWER[0], TOWER[0]).map((p) => [...p, LOW]), inside, false); s.rod(P(g, -TOWER[0], RIDGE + .03), P(g, TOWER[0], RIDGE + .03), .14, ridge, 6);
    for (const e of [-1, 1]) for (const [d, h] of [[1.5, .5], [.95, 1], [.45, 1.5]]) block(g - G + .3, g + G - .3, e * (TOWER[0] - d), e * TOWER[0], LOW - h, LOW, pale, pale, true);
    for (const o of [-6, 0, 6]) s.lamp(...P(g, o, LOW - .1), LOW - D, { reach: 9, power: .5, glow: false });
  }

  // The truss: two arched frames beside the road, posts and slanting ties between, and struts across at every post
  const Q = (t) => deck(t) - .1, beam = (a, b, w, h, st = steel) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, d = a.map((v, i) => (b[i] - v) / l), n = Math.hypot(d[0], d[1]) > .05 ? Math.hypot(d[0], d[1]) : 0, x = n ? [-d[1] / n, d[0] / n, 0] : [W[0], W[1], 0], y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], c = (p, i, j) => p.map((v, k) => v + x[k] * w / 2 * i + y[k] * h / 2 * j), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; r.forEach((p, i) => { const q = r[(i + 1) % 4]; F.quad(c(a, ...p), c(a, ...q), c(b, ...q), c(b, ...p), st); }); };
  const from = [12.2, Q(12.2)], to = [101.4, Q(101.4)], line = [from, ...FRAMES, to];
  for (const o of [-PLANE, PLANE]) {
    for (let i = 0; i < line.length - 1; i++) beam(P(line[i][0], o, line[i][1]), P(line[i + 1][0], o, line[i + 1][1]), .56, .6);
    FRAMES.forEach(([t, z], i) => { beam(P(t, o, Q(t) - 1), P(t, o, z), .42, .34); const d = i < 4 ? 1 : i > 4 ? -1 : 0; if (d) { const n = FRAMES[i + d]; beam(P(t, o, z), P(n[0], o, Q(n[0]) - .5), .34, .3, dark); } });
    beam(P(from[0], o, Q(from[0]) - 1.2), P(to[0], o, Q(to[0]) - 1.2), .5, .7, dark); s.rails.push(...xy(from[0], o), ...xy(to[0], o), Q(57) + 1, 30);
  }
  FRAMES.forEach(([t, z], i) => {
    const end = !i || i === FRAMES.length - 1, low = z - (end ? 1.15 : Math.min(2.2, z - 37.6)); if (end) for (let h = z; h > low; h -= .3) beam(P(t, -PLANE, h), P(t, PLANE, h), .34, .31); else { beam(P(t, -PLANE, z), P(t, PLANE, z), .3, .34); beam(P(t, -PLANE, low), P(t, PLANE, low), .26, .28); }
    if (!end) for (let n = 0; n < 6; n++) { const a = -PLANE + n / 6 * PLANE * 2, b = a + PLANE / 3; beam(P(t, a, n % 2 ? z : low), P(t, b, n % 2 ? low : z), .12, .12, dark); }
    if (i < FRAMES.length - 1) { const n = FRAMES[i + 1]; for (const k of [-1, 1]) beam(P(t, -PLANE * k, z), P(n[0], PLANE * k, n[1]), .16, .16, dark); }
  });
  F.done();

  // rivets and lacing would be lost from afar: the small lattice on the posts is only drawn close by
  near(s, xy(57, 0), 130, (d) => { const g = new Front(d); for (const o of [-PLANE, PLANE]) for (const [t, z] of FRAMES) for (let h = Q(t) + .4, n = 0; h < z - .8; h += .62, n++) for (const k of [-1, 1]) { const a = P(t + (n % 2 ? .2 : -.2), o + k * .235, h), b = P(t + (n % 2 ? -.2 : .2), o + k * .235, h + .62); d.rod(a, b, .028, dark, 3); } g.done(); });
}
