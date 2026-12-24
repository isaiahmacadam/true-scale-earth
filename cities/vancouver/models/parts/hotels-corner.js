// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hotel at the corner of Granville and Nelson Street, 1911 to 1912, by the architects Parr & Fee. Its cornice came off long ago: a plain painted brick block
// with a band under the roof whose edge rises into flat gables, white window frames, a pink corner on the ground floor, striped awnings, and lamps that shine down its walls at night.
// Measured: all windows, ledges, gables and the ground floor of 2010 on a photo, together with the laser scan of 2016, which also gave the roof.
// The colours, signs, awnings and lamps follow looks at photos of 2020 to 2026. All names and words on it are our own.
// Estimated: the sizes of the boards and canopies, the pattern of the painted doors, the rooms behind the glass, the wall to the lane.
// Source: an open photo of 2010 and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../../src/world/front.js';
import { flat, rib, wall } from '../../../../src/world/gothic.js';
import { room } from '../../../../src/world/lobby.js';
import { sheetOn, wash } from '../../../../src/world/wash.js';
import { NO, black, body, caps, dome, front, glass, grey, ground, iron, loaf, make, north, pt, sill, slate, stripes, well, white, words } from './hotels-parts.js';

const W = 15.24, END = 36.6, main = front(), side = north(0), ROWS = [[32.72, 34.5], [35.6, 37.35], [38.4, 40.15], [41.22, 42.95], [44.0, 45.73]], BAND = 46.42, TOP = 48.2;
const ON = [2.1, 4.86, 7.66, 10.42, 13.14].map((m, i) => [m, .775, i ? 1 : 0]), OFF = [[3.39, .74, 0], [6.13, .42, 1], [9.06, .74, 1], [12.76, .72, 1], [15.21, .4, 1], [17.77, .72, 1], [20.58, .74, 1], [23.03, .42, 1], [25.57, .72, 1], [29.01, .72, 1], [31.65, .44, 1], [34.41, .72, 1]].map(([n, w, k]) => [-n, w, k]);      // windows: middle, half the width, 1 for white frames
const wallc = { ...grey, c: '#85817e' }, line = { c: '#5b5957', r: .85 }, pink = { ...grey, c: '#c9487c' }, stone = { c: '#6f6e6d', r: .85, finish: grey.finish }, board = { c: '#e4e6e6', r: .5, glow: .1 }, amber = { c: '#e6c31f', r: .5, glow: .45 }, lit = { c: '#f4f1e6', r: .5, glow: .5 }, dark = { c: '#131417', r: .14, m: .2 }, bulb = { c: '#ffe9c2', r: .4, glow: 1 }, rose = { c: '#d9a7c0', r: .7 }, mint = { c: '#a5cfd0', r: .7 };

// a wall with its rows of windows: two lights over two, the lower ones shallow
function windows(F, f, u0, u1, list, id) {
  const holes = list.flatMap(([m, w]) => ROWS.map(([a, b]) => [flat(m, w, a, b), 0])); wall(F, f, u0, u1, 32.3, BAND, holes, wallc); const d = -.17;
  list.forEach(([m, w, k], i) => ROWS.forEach(([z0, z1], j) => {
    const a = m - w, b = m + w, st = k ? white : line, t = .055, y = z0 + (z1 - z0) * .36; for (const [p, q] of [[[a, z0], [a, z1]], [[b, z1], [b, z0]]]) F.quad(f(...p, d), f(...p, 0), f(...q, 0), f(...q, d), wallc); F.quad(f(a, z1, d), f(b, z1, d), f(b, z1, 0), f(a, z1, 0), wallc).quad(f(a, z0, 0), f(b, z0, 0), f(b, z0, d), f(a, z0, d), sill);
    glass(F, f, a, z0, b, z1, d, k ? .38 : .12, id, i, j); if (F.far) return F.rect(f, a, y - .04, b, y + .04, d + .05, st); F.block(f, a - .12, z0 - .13, b + .12, z0, 0, .09, line, NO);
    for (const [p, q, r, s] of [[a, z0, a + t, z1], [b - t, z0, b, z1], [a, z1 - t, b, z1], [a, z0, b, z0 + t], [a, y - .035, b, y + .035]]) F.bar(f, p, q, r, s, d, d + .06, st); if (w > .6) F.bar(f, m - .03, z0, m + .03, z1, d, d + .05, st);
  }));
}
// the band under the roof: 6 cm in front of the wall, its lower edge a dark line that rises into a flat gable over every pair of windows
function band(F, f, u0, u1, peaks) {
  const p = [[u0, BAND]]; for (const m of peaks) p.push([m - 2.47, BAND], [m - 2.46, BAND + .3], [m, BAND + 1.13], [m + 2.46, BAND + .3], [m + 2.47, BAND]); p.push([u1, BAND]); F.rect(f, u0, BAND, u1, TOP - .3, 0, wallc);
  if (F.far) return F.rect(f, u0, TOP - .5, u1, TOP, .06, line); wall(F, f, u0, u1, p, TOP, [], wallc, .06); rib(F, f, p, .1, 0, .11, line); F.block(f, u0, TOP - .06, u1, TOP + .02, -.3, .11, line, { back: false });
}
function above(F, s) {
  windows(F, main, 0, W, ON, 6); windows(F, side, -END, 0, OFF, 7); band(F, main, 0, W, [4, 11.45]); band(F, side, -END, 0, [3.9, 11.3, 18.7, 26.1, 33.5].map((n) => -n).reverse());
  body(F, s, { x0: 0, x1: W, wells: [0, 2.62], crest: [[0, TOP], [END, TOP]], roofs: [[48.0, 47.8], [47.8, 47.55], [47.55, 47.4]], sides: [null, grey], inside: well, back: grey, low: 31.9, foot: 23.5, rows: ROWS, id: 106, rim: TOP });
  const a = 6.2, b = 11, n = 23.5, m = 28, z = 47.5, t = 52.35; F.rect(front(-n), a, z, b, t, 0, stone).rect((u, h, d = 0) => [...pt(-u, -m - d), h], -b, z, -a, t, 0, stone).rect(north(a), -m, z, -n, t, 0, stone).rect((u, h, d = 0) => [...pt(b + d, -u), h], n, z, m, t, 0, stone).flat([[a, -n], [b, -n], [b, -m], [a, -m]].map((p) => [...pt(...p), t]), sill); if (!F.far) F.block(north(a), -26.6, z, -25.6, z + 2.1, 0, .05, iron, NO);
  // the ledge over the ground floor, and the lamps under the band
  for (const [f, u0, u1] of [[main, -.3, W], [side, -END, .3]]) loaf(F, f, u0, u1, F.far ? [[0, 32.2], [.3, 32.4], [.3, 32.6], [0, 32.62]] : [[0, 32.2], [.08, 32.2], [.12, 32.3], [.22, 32.36], [.3, 32.44], [.3, 32.55], [0, 32.62]], black); if (F.far) return;
  F.fine(() => { for (const [f, l] of FLOODS) for (const u of l) F.block(f, u - .03, 46.2, u + .03, 46.26, 0, .4, iron).block(f, u - .16, 46.12, u + .16, 46.3, .3, .52, iron).rect((x, y, d = 0) => { const [p, q] = f(x, 0, .32 + y); return [p, q, 46.1 + d]; }, u - .12, 0, u + .12, .17, 0, bulb); });
}
const FLOODS = [[main, [.6, 3.48, 6.26, 9.04, 11.78, 14.6]], [side, [.8, 5, 7.7, 10.9, 14, 16.5, 19.2, 22, 24.3, 27.3, 30.4, 33.1].map((n) => -n)]];

// ---- the street
const SILL = 27.76, FRIEZE = 31.15;
function frame(F, f, u, z0, z1, w, st, id) {      // a tall framed notice with three small lamps over it
  F.block(f, u - w / 2 - .1, z0 - .12, u + w / 2 + .1, z1 + .14, .02, .1, black, NO).block(f, u - w / 2 - .2, z1 + .14, u + w / 2 + .2, z1 + .24, .02, .18, black, NO).rect(f, u - w / 2, z0, u + w / 2, z1, .11, st); if (F.far) return;
  F.fine(() => { const t = id ? ['TODAY', 'SOUP', 'TOMORROW', 'ALSO', 'SOUP'] : ['TONIGHT', 'LIVE', 'MUSIC', 'MIND', 'YOUR', 'HEAD']; F.rect(f, u - w / 2, z1 - .55, u + w / 2, z1, .13, id ? mint : black); const n = t.length - (id ? 0 : 1), y0 = id ? z1 - .1 : z1 - .62, k = (y0 - z0 - .12) / n; t.forEach((q, i) => id || i ? words(F, f, q, u, y0 - (i + (id ? 1 : 0)) * k + (k - .19) / 2, .19, .145, black, 1.4) : words(F, f, q, u, z1 - .38, .2, .145, white, 1.4)); for (const k of [-.4, 0, .4]) { F.s.rod(f(u + k * w, z1 + .5, .02), f(u + k * w, z1 + .56, .3), .012, iron, 4); F.s.rod(f(u + k * w, z1 + .56, .3), f(u + k * w, z1 + .42, .36), .045, iron, 6); } });
}
function boards(F, f, e) {      // white letter boards that run round the corner: e is the side of the corner on which this wall lies
  const B = [[.06, 1.36, 29.95, 30.95, ['EAT, DRINK', 'SLEEP, REPEAT']], [.06, 1.0, 28.92, 29.72, ['DAILY', 'SPECIALS']], [1.12, 1.86, 28.5, 29.72, ['OPEN', 'LATE', 'ISH']], [.06, 1.36, 27.86, 28.68, e > 0 ? ['YOU ARE HERE'] : ['WATCH', 'YOUR STEP']]];
  for (const [a, b, z0, z1, t] of B) { const [p, q] = e > 0 ? [a, b] : [-b, -a]; F.block(f, p, z0, q, z1, .02, .13, black, NO).rect(f, p + .04, z0 + .04, q - .04, z1 - .04, .15, board); if (!F.far) F.fine(() => t.forEach((w, i) => { const h = Math.min(.17, (q - p - .2) / (w.length * .72)); words(F, f, w, (p + q) / 2, (z0 + z1) / 2 + ((t.length - 1) / 2 - i) * .27 - h / 2, h, .165, black, 1.5); })); }
}
const LAMPS = [[main, [2.3, 4.45]], [side, [-2.25, -4.35, -8.55, -9.65, -13.0, -16.2, -19.4, -22.75]]];
// black doors and walls with wide white stripes: straight ones and quarter circles, in squares of `k` metres
function pattern(F, f, x0, x1, z0, z1, id, k = 1.27) {
  const n = Math.round((x1 - x0) / k), m = Math.round((z1 - z0) / k), a = (x1 - x0) / n, b = (z1 - z0) / m, d = .035;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const t = Math.floor(rnd(id, i, j) * 6), u = (p, q) => f(x0 + (i + p) * a, z0 + (j + q) * b, d);
    if (t < 4) { const P = (r, w) => { const q = w * Math.PI / 2, [c, s] = [Math.cos(q) * r, Math.sin(q) * r]; return t === 0 ? u(c, s) : t === 1 ? u(1 - s, c) : t === 2 ? u(1 - c, 1 - s) : u(s, 1 - c); }; for (let r = .1; r < 1; r += .2) for (let w = 0; w < 6; w++) F.quad(P(r, w / 6), P(r + .1, w / 6), P(r + .1, (w + 1) / 6), P(r, (w + 1) / 6), white); }
    else for (let r = .1; r < 1.95; r += .2) { const c = (v) => v <= 1 ? [[v, 0], [0, v]] : [[1, v - 1], [v - 1, 1]], [p, q] = [c(r), c(r + .1)], l = r < 1 && r + .1 > 1 ? [p[0], [1, 0], q[0], q[1], [0, 1], p[1]] : [p[0], q[0], q[1], p[1]], g = l.map(([v, y]) => t === 4 ? u(v, y) : u(1 - v, y)); for (let v = 1; v < g.length - 1; v++) { const T = [g[0], g[v], g[v + 1]]; F.tri(...(t === 4 ? T : [T[0], T[2], T[1]]), white); } }
  }
}
function street(F, s) {
  const G = (n) => s.height(pt(-.4, -n)), f = main, g = side, D = -.36;
  // Granville Street: pink corner, the bar under its black canopy
  F.rect(f, 0, FRIEZE, W, 32.25, .04, black).block(f, .02, 31.2, 5, 32.2, .04, .16, black, NO); F.rect(f, 0, SILL, W, FRIEZE, 0, pink).block(f, 0, 25.2, 5, SILL, 0, .07, black, NO).rect(f, 5, 25.2, W, SILL, 0, black); for (const x of [6.4, 12.3]) F.block(f, x, 30, x + 1.05, FRIEZE, 0, .1, black, NO);
  const door = [9.75, 13.35], z0 = ground(s, 9) + .03; F.rect(f, 5, SILL, W, 29.9, .01, black); F.block(f, 5, 29.35, W - .1, 30.3, 0, 2.3, black, NO); boards(F, f, 1); frame(F, f, 3.38, 28.15, 30.65, 1.15, rose, 0);
  if (!F.far) {
    F.fine(() => { pattern(F, f, 5.15, door[0], z0, 29.3, 3); pattern(F, f, door[1], W - .1, z0, 29.3, 5); caps(F, f, 'THE LAST ORDER', 10.1, 29.6, .46, 2.3, lit); F.block(f, 9.2, 30.4, 12.2, 31.08, 0, .14, black, NO); caps(F, f, 'WHISKEY', 10.7, 30.57, .34, .14, lit); caps(F, f, 'MIND THE STEP', 2.55, 31.45, .46, .16, lit, { w: .6 }); for (const x of [5.6, 10, 14.6]) F.s.rod(f(x, 30.3, 2.1), f(x, 32.1, .06), .018, iron, 5); for (let x = 5.2; x < W - .15; x += .42) { const [p, q, r] = f(x, 29.32, 2.2); F.s.kit.ball(.045, bulb, p, r, -q, 6); } });
    const q = (x, z, d = 0) => f(x, z, d + .03); F.rect(q, door[0], z0, door[1], 28.75, .02, dark); F.fine(() => { pattern(F, (x, z, d) => q(x, z, d + .01), door[0] + .1, door[1] - .1, z0 + .1, 28.65, 11, 1.7); for (const x of [door[0], (door[0] + door[1]) / 2 - .06, door[1] - .12]) F.block(q, x, z0, x + .12, 28.8, 0, .1, iron, NO); F.block(q, door[0], 28.72, door[1], 28.84, 0, .1, iron, NO); for (const e of [-.22, .22]) F.s.rod(q((door[0] + door[1]) / 2 + e, z0 + .8, .14), q((door[0] + door[1]) / 2 + e, z0 + 1.5, .14), .022, white, 6); });
  }
  // Nelson Street: the restaurant under striped awnings, further down the grey wall with the door of the hotel
  F.rect(g, -23.2, FRIEZE, 0, 32.25, .04, black).block(g, -5, 31.2, -.02, 32.2, .04, .16, black, NO); boards(F, g, -1); frame(F, g, -3.3, 28.15, 30.65, 1.15, mint, 1);
  const A = [0, 1, 2, 3].map((i) => 11.35 + i * 3.2), open = [flat(-6.78, 1.05, G(6.8) + .03, 30.0), ...A.map((n, i) => flat(-n, 1.2, i === 1 ? G(n) + .03 : 26.55, 30.0))], foot = [[-23.2, 24.6], [0, 25.2]]; wall(F, g, -23.2, 0, SILL, FRIEZE, open.map((o) => [{ ...o, sill: Math.max(o.sill, SILL) }, 0]), pink); wall(F, g, -23.2, 0, foot, SILL, open.map((o) => [{ ...o, spring: SILL }, 0]), black, .07);
  for (const o of open) { const [a, b] = [o.m - o.w, o.m + o.w]; F.quad(g(a, o.sill, D), g(a, o.sill, .07), g(a, 30, .07), g(a, 30, D), black).quad(g(b, o.sill, .07), g(b, o.sill, D), g(b, 30, D), g(b, 30, .07), black).quad(g(a, 30, D), g(b, 30, D), g(b, 30, .07), g(a, 30, .07), black).quad(g(a, o.sill, .07), g(b, o.sill, .07), g(b, o.sill, D), g(a, o.sill, D), sill); if (F.far) F.rect(g, a, o.sill, b, 30, D, dark); }
  for (const n of A) stripes(F, g, -n - 1.45, -n + 1.45, 30.95, 1.35, 1.0); dome(F, g, -6.78, 29.95, 1.45, 1.45);
  F.quad(g(0, 24.9, .07), [...pt(-.07, .07), 24.9], [...pt(-.07, .07), SILL], g(0, SILL, .07), black).quad([...pt(-.07, .07), 24.9], f(0, 24.9, .07), f(0, SILL, .07), [...pt(-.07, .07), SILL], black).flat([pt(-.07, 0), pt(-.07, .07), pt(0, .07), pt(0, 0)].map((p) => [...p, SILL]), black); F.rect(g, -END, 23.8, -23.2, 32.25, 0, stone); F.block(g, -31.2, 28.35, -24, 29.0, 0, 1.9, black, NO); const E = [-30.6, -24.7], z1 = G(26.3) + .04; F.block(g, E[0] - .12, 24.3, E[1] + .12, 28.35, 0, .03, black, NO);
  if (F.far) return F.rect(g, E[0], 24.6, E[1], 28.3, .05, dark);
  if (F.part !== 'fine') { const o = { bar: iron, foot: .05, land: (x, y) => s.height([x, y]) }; room(F, s, g, -22.55, -9.95, G(14.55) + .03, 30.35, { ...o, kind: 'lobby', deep: 4, id: 61, d: D, doors: [-15.7] }); room(F, s, g, -8.3, -5.4, G(6.8) + .03, 30.35, { ...o, kind: 'lobby', deep: 3, id: 62, d: D, doors: [-7.93] }); }
  F.rect(g, E[0], z1, E[1], 28.3, .05, dark); F.fine(() => {
    for (const u of [E[0], -29.1, -27.6, -26.45, -25.3, E[1] - .08]) F.block(g, u, 24.4, u + .08, 28.32, .05, .13, iron, NO); F.block(g, E[0], 27.25, E[1], 27.35, .05, .13, iron, NO).rect(g, E[0], 24.4, E[1], z1, .06, sill); for (const u of [-26.6, -26.2]) F.s.rod(g(u, z1 + .8, .2), g(u, z1 + 1.5, .2), .022, white, 6);
    caps(F, g, 'HOTEL BELLHOP', -27.6, 28.5, .36, 1.9, amber); caps(F, g, 'THE WAITING ROOM', -2.55, 31.5, .36, .16, lit, { w: .58 }); for (let u = -31; u < -24; u += .4) { const [p, q, r] = g(u, 28.33, 1.8); F.s.kit.ball(.045, bulb, p, r, -q, 6); }
    for (const [h, l] of LAMPS) for (const u of l) F.block(h, u - .06, 29.3, u + .06, 29.72, .02, .16, white, NO); for (let i = 0; i < 3; i++) { const n = -34.6 + i * 1.1; F.block(g, n, 28.6, n + .75, 30.0, 0, .05, slate, NO); }
  });
}
export function base(s) {
  s.solid([[0, 0], [0, -END], [W, -END], [W, 0]].map((p) => pt(...p)), 47.9);
  const sheets = [], P = (f, ...p) => f(...p); for (const [f, l, a, b] of [[FLOODS[0][0], FLOODS[0][1], .02, W - .02], [FLOODS[1][0], FLOODS[1][1], -END + .02, -.02]]) { const lamps = l.map((u) => ({ at: P(f, u, 46.0, .62), c: '#fff2dc', power: .62 })); sheets.push([sheetOn(f, a, 32.7, b, 46.3, .1), Math.round((b - a) / .7), 14, lamps]); s.sparks(l.map((u) => P(f, u, 46.0, .5)), { c: '#fff0d8', size: 1.1, power: 1 }); }
  for (const [f, l] of LAMPS) { const u0 = Math.min(...l) - 1.4, u1 = Math.min(-.02 * (l[0] < 0), Math.max(...l) + 1.4) || 5; sheets.push([sheetOn(f, f === main ? .02 : u0, SILL, f === main ? 5 : u1, FRIEZE, .012), f === main ? 14 : 60, 9, l.flatMap((u) => [[29.9, .035], [29.15, .035]].map(([z, power]) => ({ at: P(f, u, z, .16), c: '#ffcf94', power })))]); s.sparks(l.map((u) => P(f, u, 29.5, .22)), { c: '#ffd9a4', size: .45, power: .6 }); }
  wash(s, sheets, { veil: .35 });
  for (const [f, u, z, d, power] of [[main, 7, 29.2, 1.5, .5], [main, 12, 29.2, 1.5, .5], [side, -27.6, 28.2, 1.2, .5], [side, -14, 29.4, 1, .3], [side, -20, 29.4, 1, .3], [main, 3, 29.4, .6, .25]]) { const p = P(f, u, z, d); s.lamp(p[0], p[1], p[2], z - s.height(p.slice(0, 2)), { reach: 7, power, glow: false }); }
}
export const parts = [make([...pt(7.6, -18), 38], 26, (F, s) => { above(F, s); street(F, s); })];
