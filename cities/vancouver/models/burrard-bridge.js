// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Burrard Bridge (1932): the two concrete gateways over the road on their piers in the water, and the four piers beside them.
// The steel is in burrard-steel.js, the edges with railings and lamps in burrard-railing.js. The road itself is the map's.
// Measured in the 2016 federal laser scan: place, direction, outline and height of the towers, roof of the galleries, piers.
// Arches, windows, tiles, brackets, prows, lanterns, colours, light: photos on Wikimedia Commons, looked at 2026-12-24: "Burrard Bridge
// 04.JPG", Xicotencatl, 2016, "Burrard ne approach.jpg", 2008, "Burrard Bridge, Vancouver (2012) - 1.JPG", Another Believer,
// "Burrard Street Bridge in Night.JPG", Jayaddev; all of them in docs/OLD-BUILDINGS.md. The city crest and the two figures on the
// prows are plain stand-ins of our own. Guessed: how thick the piers are near the ground, how strong the light on the towers is. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame } from '../../../src/world/front.js';
import { later } from '../../../src/world/later.js';
import { lathe } from '../../../src/world/classical.js';
import { sheetOn, wash } from '../../../src/world/wash.js';
import { steelwork } from './burrard-steel.js';
import { railing } from './burrard-railing.js';

// lamps at the road shine up the towers, as on photos at night; the piers have amber ones at the water, see `wash` below
const shine = (x, y, z) => z < 33 ? 0 : .045 * Math.exp(-Math.max(0, z - 36) / 9);
const cream = { c: '#d0bb8c', r: .9, finish: FINISH.stained, glow: shine }, pale = { c: '#c3b9a0', r: .92, finish: FINISH.stained, glow: shine }, stone = { c: '#a8a08c', r: .95, finish: FINISH.concrete, glow: shine }, plain = { c: '#a8a08c', r: .95, finish: FINISH.formwork }, inside = { c: '#a99a72', r: .95 };
const tile = { c: '#6e3a2c', r: .7 }, ridge = { c: '#5c3025', r: .75 }, blue = { c: '#8fc3cc', r: .45 }, green = { c: '#9cc9ad', r: .45 }, pane = { c: '#262b2e', r: .3, m: .2 }, lit = { c: '#e6ad5c', r: .12, glow: .45 }, bar = { c: '#4b4a44', r: .7 };
const iron = { c: '#2b2e30', r: .5, m: .3 }, cap = { c: '#a9a491', r: .8 }, amber = { c: '#f3ad55', r: .2, glow: .42 };

// t runs along the bridge from the north gateway to the south, o across it, positive to the east
const A = [-1098.864, -981.424], U = [-.89743, -.44116], W = [.44116, -.89743], xy = (t, o) => [A[0] + U[0] * t + W[0] * o, A[1] + U[1] * t + W[1] * o], P = (t, o, z) => [...xy(t, o), z];
export const at = { x: A[0] + U[0] * 57, y: A[1] + U[1] * 57, radius: 185 };

const GATES = [8.5, 104.65], TOWER = [9.4, 14.55], HALF = 4, TOP = 45.3, CROWN = 46.4, LOW = 38.9, EAVE = 44.1, RIDGE = 45.4;      // metres above sea level
const BANDS = [[LOW - .1, LOW + .12, .1], [42.9, 43.12, .1], [43.24, 43.46, .13], [43.58, 43.86, .17], [TOP - .2, TOP + .02, .12]];
const PIERS = [[-61.4, 2.75], [174.4, 2.75]], ENDS = [[-118.2, 3.3], [231.2, 3.7]];      // the smaller piers and the great ones at both ends: metres along the bridge, half their thickness

export function build(s) {
  const F = new Front(s), deck = (t, o = 0) => s.terrain.deck(...xy(t, o)) ?? 31.6, rect = (t0, t1, o0, o1) => [xy(t0, o0), xy(t1, o0), xy(t1, o1), xy(t0, o1)], block = (t0, t1, o0, o1, z0, z1, st, top = st, under = false) => F.prism(rect(t0, t1, o0, o1), z0, z1, st, top, under);
  // a wall between two spots that looks away from the middle of its tower
  const wall = (a, b, [t, o]) => { const p = xy(...a), q = xy(...b), c = xy(t, o); return (q[0] - p[0]) * (c[1] - p[1]) - (q[1] - p[1]) * (c[0] - p[0]) > 0 ? frame(p, q) : frame(q, p); };

  // the raised middle of a tower's face on three small blocks, and on it a tall lantern: a pointed cap, a glass drum in a dark grid, a funnel below
  const panel = (f, m) => {
    F.block(f, m - 1.33, LOW + .15, m + 1.33, CROWN, 0, .32, cream); for (const u of [-1, 0, 1]) F.block(f, m + u - .28, LOW - .3, m + u + .28, LOW + .15, 0, .26, cream);
    const c = f(m, 0, .74).slice(0, 2), z = 42.2, r = .4; F.block(f, m - .1, z - .3, m + .1, z - .05, .3, .5, iron); F.block(f, m - .1, z + 1.55, m + .1, z + 1.7, .3, .5, iron);
    lathe(F, c, [[0, z - 1], [.07, z - .9], [.09, z - .62], [.3, z - .2], [r + .05, z - .12], [r + .05, z]], cap, { sides: 12 }); lathe(F, c, [[r, z], [r, z + 1.55]], amber, { sides: 12 }); lathe(F, c, [[r + .1, z + 1.52], [r + .1, z + 1.64], [.32, z + 1.8], [.12, z + 2.05], [.05, z + 2.4], [0, z + 2.5]], cap, { sides: 12 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s.rod([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z], [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r, z + 1.55], .018, iron, 3, true); } for (const h of [0, .3, .78, 1.25, 1.52]) lathe(F, c, [[r + .03, z + h], [r + .03, z + h + .05]], iron, { sides: 12 });
    s.lamp(...c, z + .8, 6, { reach: 9, power: .35 });
  };
  for (const g of GATES) {
    const D = deck(g), bottom = D - 1.3;
    // below the deck: two shafts, wider at the foot, and the recessed wall that joins them
    for (const e of [-1, 1]) {
      const o = [8.9 * e, 14.5 * e]; block(g - 4.6, g + 4.6, o[0] - .4 * e, o[1] + .5 * e, -4, 3.2, stone); block(g - 4.1, g + 4.1, ...o, 3.2, bottom, pale); block(g - 4.3, g + 4.3, o[0], o[1] + .2 * e, 22.6, 23, pale, pale, true); block(g - 4.35, g + 4.35, o[0], o[1] + .28 * e, 6.2, 6.6, stone, stone, true); for (let n = 0; n < 7; n++) block(g - 3.9 + n * 1.2, g - 3.4 + n * 1.2, o[1], o[1] + .3 * e, 22.1, 22.6, pale, pale, true);
      s.solid(rect(g - 4.6, g + 4.6, o[0] - .4 * e, o[1] + .5 * e), 3.2).solid(rect(g - 4.1, g + 4.1, ...o), bottom);
    }
    // the wall between them is open near the water, with a low bench of concrete in the opening
    { const f = wall([g + 3.1, -9.4], [g + 3.1, 9.4], [g, 0]), b = wall([g - 3.1, -9.4], [g - 3.1, 9.4], [g, 0]), h = [4.6, 7.4, 14.2, 12.4]; for (const q of [f, b]) F.arch(q, 0, -4, 18.8, bottom, h, 0, { wall: stone, n: 12, flat: .32 });
      const l = [[h[0], h[1]], ...Array.from({ length: 13 }, (_, i) => [9.4 - Math.cos(i / 12 * Math.PI) * 4.8, h[3] + Math.sin(i / 12 * Math.PI) * 4.8 * .32]), [h[2], h[1]], [h[0], h[1]]]; for (let i = 0; i < l.length - 1; i++) F.quad(f(...l[i], -6.2), f(...l[i + 1], -6.2), f(...l[i + 1], 0), f(...l[i], 0), stone); }
    F.flat(rect(g - 3.1, g + 3.1, -9.4, 9.4).map((p) => [...p, bottom]), stone); block(g - 4.9, g + 4.9, -9.4, 9.4, -4, 3.2, stone); block(g - 4.3, g + 4.3, -9.4, 9.4, 3.2, 6.5, stone); s.solid(rect(g - 4.9, g + 4.9, -9.4, 9.4), 7.4);

    for (const e of [-1, 1]) {
      // A tower: open below, where the sidewalk passes through a round arch, and closed above
      const [i, o] = TOWER.map((v) => v * e), m = [g, (i + o) / 2], w = TOWER[1] - TOWER[0], z = D - 1.2, hole = [.75, z, w - 1.35, D + 4.3], side = [HALF - .95, D + .9, HALF + .95, D + 3.9];
      for (const k of [-1, 1]) {
        const f = wall([g + k * HALF, i], [g + k * HALF, o], m), q = xy(g + k * HALF, i), from = Math.hypot(f(0, 0)[0] - q[0], f(0, 0)[1] - q[1]) < .1, h = from ? hole : [w - hole[2], z, w - hole[0], hole[3]];
        F.arch(f, 0, z, w, LOW, h, .7, { wall: cream, side: pale, n: 10 }); const steelSide = k > 0 === g < 50; if (steelSide) F.rect(f, 0, LOW, w, TOP, 0, cream); else F.arch(f, 0, LOW, w, TOP, [w / 2 - .42, LOW + 2.6, w / 2 + .42, LOW + 4.7], .3, { wall: cream, side: pale, pane }); if (steelSide) panel(f, w / 2);
        const r = wall([g + k * (HALF - .7), i], [g + k * (HALF - .7), o], [g + k * 9, m[1]]), l = Math.hypot(r(0, 0)[0] - xy(g + k * (HALF - .7), i)[0], r(0, 0)[1] - xy(g + k * (HALF - .7), i)[1]) < .1 ? hole : [w - hole[2], z, w - hole[0], hole[3]]; F.arch(r, 0, z, w, D + 6.6, l, 0, { wall: inside, n: 10 });
        for (const [a, b] of [[0, hole[0]], [hole[2], w]]) for (const n of [HALF, HALF - .7]) s.rails.push(...xy(g + k * n, i + a * e), ...xy(g + k * n, i + b * e), D + 6, D - .6);
        for (const [a, b, d] of BANDS) F.block(f, -.1, a, w + .1, b, 0, d, pale);
      }
      const out = wall([g - HALF, o], [g + HALF, o], m), back = wall([g - HALF, i], [g + HALF, i], m);
      F.arch(out, 0, z, HALF * 2, LOW, side, .55, { wall: cream, side: pale }); F.arch(back, 0, z, HALF * 2, LOW, side, .55, { wall: cream, side: pale }); F.rect(out, 0, LOW, HALF * 2, TOP, 0, cream); panel(out, HALF); F.rect(back, 0, LOW, HALF * 2, TOP, 0, cream);
      for (const [a, b, d] of BANDS) F.block(out, 0, a, HALF * 2, b, 0, d, pale);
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
      F.rect(f, 0, LOW, wide, LOW + 2, 0, cream).rect(f, 0, LOW + 3.3, wide, EAVE, 0, cream); for (const v of win) { F.rect(f, u, LOW + 2, v - .4, LOW + 3.3, 0, cream); F.hole(f, v - .4, LOW + 2, v + .4, LOW + 3.3, [v - .4, LOW + 2, v + .4, LOW + 3.3], .22, { wall: cream, side: pale, pane: lit }); F.bars(f, [v - .4, LOW + 2, v + .4, LOW + 3.3], 3, 3, -.22, .05, bar); u = v + .4; } F.rect(f, u, LOW + 2, wide, LOW + 3.3, 0, cream);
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

  // --- the piers below the side spans: two columns that widen towards the foot, joined by a beam with rounded corners -----------
  const taper = (t, h, o0, o1, z0, z1, k, st) => { const r = (z, g) => [[-h - g, o0], [h + g, o0], [h + g, o1 + g * Math.sign(o1)], [-h - g, o1 + g * Math.sign(o1)]].map(([a, o]) => P(t + a, o, z)), a = r(z0, k), b = r(z1, 0); a.forEach((p, i) => { const j = (i + 1) % 4; o1 > o0 ? F.quad(p, a[j], b[j], b[i], st) : F.quad(a[j], p, b[i], b[j], st); }); F.flat(b, st); };
  const foot = (t, o) => Math.min(...[-3, 3].flatMap((a) => [-2, 2].map((b) => s.terrain.ground(...xy(t + a, o + b)))));
  for (const [t, h] of PIERS) {
    const top = deck(t) - 13.75; for (const e of [-1, 1]) { const g = foot(t, e * 6.5); taper(t, h, e * 4.7, e * 8.2, g - 1, top, .45, plain); block(t - h - 1, t + h + 1, e * 3.9, e * 9.3, g - 1.5, Math.max(g + .5, 1.6), plain); s.solid(rect(t - h - .4, t + h + .4, e * 4.7, e * 8.6), top); }
    for (const k of [-1, 1]) { const f = wall([t + k * (h - .35), -4.7], [t + k * (h - .35), 4.7], [t, 0]), l = 9.4, n = 12, z = (u) => top - 2 - 2.6 * Math.max(0, Math.abs(u - l / 2) / (l / 2) - .45) ** 2 / .3025; for (let i = 0; i < n; i++) { const a = l * i / n, b = l * (i + 1) / n; F.quad(f(a, z(a)), f(b, z(b)), f(b, top), f(a, top), plain); if (k > 0) F.quad(f(a, z(a), -2 * h + .7), f(b, z(b), -2 * h + .7), f(b, z(b)), f(a, z(a)), plain); } }
    F.flat(rect(t - h + .35, t + h - .35, -4.7, 4.7).map((p) => [...p, top]), plain);
  }
  // the piers at both ends stand from the ground to the sidewalk, with a wall between their shafts that is open below
  for (const [t, h] of ENDS) {
    const top = deck(t) - 1.5; for (const e of [-1, 1]) { const g = foot(t, e * 11); taper(t, h, e * 8.6, e * 13.6, g - 1, top - .4, .4, plain); block(t - h - .2, t + h + .2, e * 8.5, e * 13.95, top - .9, top + 1.75, plain); block(t - h, t + h, e * 12.1, e * 13.9, top + 1.7, top + 3.1, pale); s.solid(rect(t - h, t + h, e * 8.6, e * 13.8), top); }
    const g = foot(t, 0); for (const k of [-1, 1]) F.arch(wall([t + k * (h - 1), -8.6], [t + k * (h - 1), 8.6], [t, 0]), 0, g - 1, 17.2, top, [4.2, g - 1, 13, g + 9], 0, { wall: plain, n: 12, flat: .5 });
    { const f = wall([t + h - 1, -8.6], [t + h - 1, 8.6], [t, 0]), d = -2 * h + 2, q = Array.from({ length: 13 }, (_, i) => [8.6 - Math.cos(i / 12 * Math.PI) * 4.4, g + 9 + Math.sin(i / 12 * Math.PI) * 2.2]), l = [[4.2, g - 1], ...q, [13, g - 1]]; for (let i = 0; i < l.length - 1; i++) F.quad(f(...l[i], d), f(...l[i + 1], d), f(...l[i + 1], 0), f(...l[i], 0), plain); }
    F.flat(rect(t - h + 1, t + h - 1, -8.6, 8.6).map((p) => [...p, top]), plain); for (const e of [-1, 1]) s.solid(rect(t - h + 1, t + h - 1, e * 4.4, e * 8.6), top);
  }
  // amber light from below on the great piers
  const sheets = []; for (const g of GATES) for (const e of [-1, 1]) for (const [a, b, out] of [[[g - 4.1, e * 14.5], [g + 4.1, e * 14.5], [g, e * 19]], [[g - 4.1, e * 8.9], [g - 4.1, e * 14.5], [g - 8.6, e * 11.7]], [[g + 4.1, e * 8.9], [g + 4.1, e * 14.5], [g + 8.6, e * 11.7]]]) { const f = wall(a, b, [g, e * 11.7]); sheets.push([sheetOn(f, .02, 6.65, f.l - .02, 22, .035), 4, 12, [{ at: P(...out, 2.5), c: '#ff9a3a', power: 13 }], (a, b) => (1 - b) ** 1.3]); }
  s.extra.push(wash(s, sheets, { veil: .3 }));
  F.done();

  // The steel and both edges come in stretches: simple from afar, in detail for whoever is close
  const axes = { P, D: (t) => deck(t), U: [...U, 0], W: [...W, 0] }, LONG = 45, stretches = new Map(); for (const j of [...steelwork(axes), ...railing(s, axes)]) { const k = Math.floor((j.t + 124) / LONG); stretches.get(k)?.push(j) || stretches.set(k, [j]); }
  later(s, [...stretches].sort((a, b) => a[0] - b[0]).map(([k, list]) => { const t = (k + .5) * LONG - 124, put = (how) => (site) => { for (const j of list) j.put(site, how); }; return { at: P(t, 0, 33), r: 26, far: put('far'), near: put('near'), fine: put('fine') }; }), { size: 1 });
}
