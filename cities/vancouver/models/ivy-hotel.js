// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ivy hotel on English Bay, 1154 Gilford Street (1912): eight storeys of dark brown brick on two storeys of pale stone, a deep cornice on
// brackets, and a climber that has covered it from the ground to the top floor since the 1930s. Walls of the ivy: src/world/ivy.js.
// Measured in the 2016 federal laser scan: outline, roof 34.4 m, edge of the cornice 34.7 m, parapet 35.5 m, penthouse 37.1 m, four vents.
// Photos on Wikimedia Commons, looked at 2026-12-24: "Sylvia hotel vancouver.jpg", Usgnus, 2006, "Sylvia Hotel (2807882678).jpg", RAF-YYC, 2005, and
// "2018-01-22 Sylvia Hote; (39950384541).jpg", Darren Kirby: columns and rows of windows, balcony, big windows of the restaurant, blue awnings, bed
// along the wall, where the ivy is thin, the bare walls in winter.
// Built 1912, eight storeys, ivy: the hotel's own history page and heritagesitefinder.ca, read 2026-12-23.
// Guessed: spacing of the windows on Gilford Street to about 40 cm, sides away from the street, everything indoors, the plants. The name on the
// signs is a plain description, the shield is our own. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { awning, lantern } from '../../../src/world/groundfloor.js';
import { shrubBody } from '../../../src/world/vines.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { ivy } from '../../../src/world/ivy.js';
import { LEAF } from '../../../src/world/flags.js';

// s runs along Gilford Street away from the beach, t from the side wall (-18.2) to Gilford Street (0)
const O = [-1577.9, 448.1], A = Math.atan2(28.2, 28.9), C = Math.cos(A), S = Math.sin(A), pt = (s, t, z) => { const p = [O[0] + s * C - t * S, O[1] + s * S + t * C]; if (z !== undefined) p.push(z); return p; }, wall = (a, b) => frame(pt(...a), pt(...b)), box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)];
const L = 40.3, W = 18.2, FLOOR = 6.5, SILL = 8.05, HEAD = 10.25, BASE = 11.3, BAND = 14.55, BRICK = 15.35, STEP = 3.05, TOP = 31, CORNICE = 33.45, EDGE = 34.7;
export const at = { x: -1557, y: 455.6, radius: 26 };

const brick = { c: '#715a4b', r: .92, finish: FINISH.brick }, pale = { c: '#cbc1ab', r: .85, finish: FINISH.painted }, stone = { c: '#c6bda9', r: .85, finish: FINISH.courses }, trim = { c: '#cdc4b0', r: .82 }, under = { c: '#a9a08d', r: .9 }, rough = { c: '#a29a8f', r: .95, finish: FINISH.rough }, roof = { c: '#8a8781', r: .96 }, tar = { c: '#5b5956', r: .96 };
const green = { c: '#6f9384', r: .6 }, iron = { c: '#7fa091', r: .55 }, navy = { c: '#1d2f63', r: .7, glow: .06 }, wave = { c: '#8fc4f0', r: .5, glow: .9 }, gold = { c: '#f7e3b0', r: .5, glow: .9 }, brass = { c: '#b89a55', r: .35, m: .5 }, white = { c: '#e9e6dc', r: .6 }, wood = { c: '#5b3a28', r: .6 }, oak = { c: '#7c5637', r: .6, glow: .1 }, cream = { c: '#c9a673', r: .8, glow: .13 }, ceiling = { c: '#dcc497', r: .9, glow: .15 }, carpet = { c: '#6b2f2a', r: .95, glow: .06 }, bulb = { c: '#ffe9bd', r: .4, glow: 1.2 }, cloth = { c: '#efeade', r: .8, glow: .1 }, soil = { c: '#4a3a2c', r: 1, finish: FINISH.concrete }, clear = { c: '#a9bcbc', thin: true };
const panes = [{ c: '#a07c4c', r: .15, m: .1, glow: .34 }, { c: '#2a3336', r: .07, m: .5 }, { c: '#39454a', r: .07, m: .45 }, { c: '#232b2e', r: .07, m: .5 }], net = [{ c: '#b3925f', r: .3, glow: .27 }, { c: '#a9aca6', r: .22, m: .1 }, { c: '#8b918e', r: .2, m: .1 }, { c: '#3a4448', r: .08, m: .45 }, { c: '#2c3639', r: .07, m: .5 }];

// the middles of the windows: on the beach from the corner of Gilford Street, there from the beach
const FRONT = [1.8, 4.05, 6.3, 9.1, 11.9, 14.15, 16.4], LONG = [1.6, 3.5, 5.9, 7.75, 9.05, 10.95, 12.25, 14.2, 16.3, 17.6, 19.7, 21, 23.1, 25.2, 26.5, 28.6, 29.9, 32.2, 34.4, 36.6, 38.7];
const ROWS = Array.from({ length: 6 }, (_, i) => [15.95 + i * STEP, 17.7 + i * STEP]), SECOND = [[12, 13.85]];

export function build(s) {
  const F = new Front(s).glass(clear), beach = wall([0, 0], [0, -W]), long = wall([L, 0], [0, 0]), side = wall([0, -W], [L, -W]), back = wall([L, -W], [L, 0]), turned = LONG.map((m) => L - m).reverse(), foot = Math.min(...[0, L].flatMap((a) => [0, -W].map((b) => s.height(pt(a, b))))) - 1.2;
  const faces = [[beach, FRONT, 1], [long, turned, 1], [side, LONG.filter((_, i) => i % 5 !== 2), 0], [back, FRONT, 0]];
  faces.forEach(([f, cols, street], id) => {
    rows(F, f, cols, [ROWS[5]], TOP + .2, CORNICE, id < 2 ? pale : brick, id * 9 + 5); rows(F, f, cols, ROWS.slice(0, 5), BRICK, TOP, brick, id * 9);
    if (street) rows(F, f, cols, SECOND, BASE, BAND, stone, id * 9 + 7, id ? null : 3); else rows(F, f, id === 3 ? cols : [], [[9, 10.8], ...SECOND], foot, BAND, brick, id * 9 + 7);
  });
  crown(s, F); ground(s, F, beach, long, foot, turned); green_(s, beach, long, back, turned); F.done(); garden(s, long); s.solid(box(0, -W, L, 0), EDGE);
}

// a wall with sash windows: a green frame, the upper half in front of the lower one, nets behind some of them, a stone sill
function rows(F, f, cols, list, z0, z1, st, id, door = null) {
  const w = 1.14, deep = .24; let u = 0;
  cols.forEach((m, i) => {
    const a = m - w / 2, b = m + w / 2; F.rect(f, u, z0, a, z1, 0, st); u = b; let z = z0;
    list.forEach(([lo0, hi], k) => {
      const lo = door === i ? lo0 - .55 : lo0, mid = (lo0 + hi) / 2, e = -deep; F.rect(f, a, z, b, lo, 0, st); z = hi; F.quad(f(a, lo, 0), f(a, lo, e), f(a, hi, e), f(a, hi, 0), st).quad(f(b, lo, e), f(b, lo, 0), f(b, hi, 0), f(b, hi, e), st).quad(f(a, hi, e), f(b, hi, e), f(b, hi, 0), f(a, hi, 0), st);
      F.rect(f, a, lo, b, mid, e, pick(panes, .2, id, i, k)).rect(f, a, mid, b, hi, e, pick(net, .2, id, i, k)); for (const q of [[a, lo, a + .09, hi], [b - .09, lo, b, hi], [a + .09, hi - .1, b - .09, hi], [a + .09, lo, b - .09, lo + .1]]) F.rect(f, ...q, e + .06, green); F.bar(f, a + .09, mid - .04, b - .09, mid + .04, e, e + .07, green);
      if (door !== i) F.block(f, a - .1, lo - .17, b + .1, lo, -deep, .1, trim, { back: false });
    });
    F.rect(f, a, z, b, z1, 0, st);
  }); F.rect(f, u, z0, f.l, z1, 0, st);
}

// mouldings, the brackets under the cornice, roof and penthouse
function crown(s, F) {
  const P = box(0, -W, L, 0); F.cornice(P, [[0, BAND], [.1, BAND], [.1, BAND + .18], [.22, BAND + .24], [.22, BAND + .36], [.5, BAND + .48], [.5, BAND + .62], [0, BRICK]], trim); F.cornice(P, [[0, TOP], [.12, TOP], [.12, TOP + .16], [0, TOP + .2]], trim);
  F.cornice(P, [[0, CORNICE], [.14, CORNICE + .06], [.14, CORNICE + .3], [.24, CORNICE + .36], [.24, CORNICE + .72]], trim).cornice(P, [[.24, CORNICE + .72], [.95, CORNICE + .76]], under).cornice(P, [[.95, CORNICE + .76], [.95, CORNICE + .98], [1.08, EDGE - .08], [1.08, EDGE], [0, EDGE + .1], [0, 35.5]], trim);
  for (const f of [wall([0, 0], [0, -W]), wall([L, 0], [0, 0]), wall([0, -W], [L, -W]), wall([L, -W], [L, 0])]) { const n = Math.round(f.l / .82); for (let i = 0; i < n; i++) { const u = (i + .5) * f.l / n; F.block(f, u - .11, CORNICE + .42, u + .11, CORNICE + .74, .24, .84, trim, { top: false, back: false }); } }
  F.flat(box(.4, .4 - W, L - .4, -.4).map((p) => [...p, 34.4]), roof).parapet(P, 34.4, 35.5, trim, tar); F.prism(box(19.7, -13.5, 26.3, -6.1), 34.4, 37.1, brick, tar); F.prism(box(17.4, -13.3, 19.65, -10), 34.4, 36.4, brick, tar);
  for (const [a, b] of [[10.4, -7.7], [29.3, -7.5], [8.8, -11.8], [31.2, -11.8]]) F.prism(box(a - 1.5, b - 1.1, a + 1.5, b + 1.1), 34.4, 34.95, under, roof); const [x, y] = pt(1.6, -1.6); s.rod([x, y, 34.4], [x, y, 41.2], .06, white, 6); s.flag('canada', x, y, 41, 2.6);
}

// the restaurant round the corner, its stone arch on the beach, the entrance on Gilford Street
function ground(s, F, beach, long, foot, turned) {
  const g = (f, u, d = .6) => s.height(f(u, 0, d).slice(0, 2)), big = [[.85, 2.9], [3.95, 7.15], [11, 14.2], [15, 17.5]], DOOR = [8.3, 9.9], R = 5.6;
  // beach side: rough granite up to the sills, pale stone above, five openings
  const z = Math.max(g(beach, DOOR[0]), g(beach, DOOR[1])) + .05, spring = z + 2.75; let u = 0; F.rect(beach, 0, foot, DOOR[0] - .55, SILL - .15, .06, rough).rect(beach, DOOR[1] + .55, foot, W, SILL - .15, .06, rough); F.quad(beach(0, SILL - .15, .06), beach(DOOR[0] - .55, SILL - .15, .06), beach(DOOR[0] - .55, SILL - .12, 0), beach(0, SILL - .12, 0), rough).quad(beach(DOOR[1] + .55, SILL - .15, .06), beach(W, SILL - .15, .06), beach(W, SILL - .12, 0), beach(DOOR[1] + .55, SILL - .12, 0), rough);
  big.forEach(([a, b], i) => { const next = i === 1 ? DOOR[0] - .55 : i === 3 ? W : (b + big[i + 1][0]) / 2; F.hole(beach, u, SILL - .16, next, BASE, [a, SILL, b, HEAD], .3, { wall: stone, side: trim, pane: null }); window_(F, beach, a, b, i > 0); u = i === 1 ? DOOR[1] + .55 : next; });
  F.arch(beach, DOOR[0] - .55, foot, DOOR[1] + .55, BASE, [...[DOOR[0], z, DOOR[1]], spring], .5, { wall: trim, side: trim, pane: null, d: .14, n: 10, flat: .45 }); for (const e of [DOOR[0] - .55, DOOR[1] + .55]) F.quad(...(e < 9 ? [[0, 0], [.14, 0], [.14, 1], [0, 1]] : [[.14, 0], [0, 0], [0, 1], [.14, 1]]).map(([d, k]) => beach(e, k ? BASE : foot, d)), trim); F.quad(beach(DOOR[0] - .55, BASE, .14), beach(DOOR[1] + .55, BASE, .14), beach(DOOR[1] + .55, BASE, 0), beach(DOOR[0] - .55, BASE, 0), trim);
  F.rect(beach, DOOR[0], z, DOOR[1], spring + .75, -.36, wood); for (let k = 0; k <= 8; k++) F.bar(beach, DOOR[0] + k * .2 - .012, z, DOOR[0] + k * .2 + .012, z + 2.3, -.36, -.33, navy); for (const k of [-.09, .09]) s.rod(beach(9.1 + k, z + .95, -.28), beach(9.1 + k, z + 1.35, -.28), .02, brass, 5); hood(F, beach, DOOR[0] + .03, DOOR[1] - .03, z + 2.25, spring + .66, .62);
  for (const u of [7.4, 10.75]) lantern(F, s, beach, u, z + 2.35); F.block(beach, DOOR[0] - .2, z - .6, DOOR[1] + .2, z, 0, .5, rough, { back: false });
  // Gilford Street: the same room for the first metres, then small windows of guest rooms and the entrance between them
  const a = L - 4.75, b = L - .75, E = [L - 24.9, L - 22.6], low = turned.filter((m) => m < a - .8 && (m < E[0] - .9 || m > E[1] + .9)); F.hole(long, L - R, SILL - .16, L, BASE, [a, SILL, b, HEAD], .3, { wall: stone, side: trim, pane: null }); window_(F, long, a, b, true); F.rect(long, L - R, foot, L, SILL - .16, 0, rough);
  const zd = Math.max(g(long, E[0]), g(long, E[1])) + .04, sides = [[0, E[0] - .5], [E[1] + .5, L - R]]; sides.forEach(([p, q], k) => { const v = (x, y, d) => long(p + x, y, d); v.l = q - p; rows(F, v, low.filter((m) => m > p && m < q).map((m) => m - p), [[8.6, 10.3]], foot, BASE, stone, 40 + k); });
  F.hole(long, E[0] - .5, foot, E[1] + .5, BASE, [E[0], zd, E[1], zd + 2.55], .55, { wall: trim, side: white, pane: null }); const mid = (E[0] + E[1]) / 2, D = -.5; F.rect(long, E[0], zd, E[1], zd + 2.55, -2.6, cream).quad(long(E[0], zd, 0), long(E[1], zd, 0), long(E[1], zd, -2.6), long(E[0], zd, -2.6), carpet).quad(long(E[0], zd + 2.55, -2.6), long(E[1], zd + 2.55, -2.6), long(E[1], zd + 2.55, D), long(E[0], zd + 2.55, D), ceiling).quad(long(E[0], zd, D), long(E[0], zd, -2.6), long(E[0], zd + 2.55, -2.6), long(E[0], zd + 2.55, D), oak).quad(long(E[1], zd, -2.6), long(E[1], zd, D), long(E[1], zd + 2.55, D), long(E[1], zd + 2.55, -2.6), oak);
  F.rect(long, E[0], zd, E[1], zd + 2.55, D, clear); for (const x of [E[0] + .06, mid - .05, mid + .05, E[1] - .06]) F.bar(long, x - .055, zd, x + .055, zd + 2.55, D, D + .06, white); for (const y of [zd + .1, zd + 2.45]) F.bar(long, E[0], y - .1, E[1], y + .1, D, D + .06, white); for (const k of [-.2, .2]) s.rod(long(mid + k, zd + .95, D + .12), long(mid + k, zd + 1.4, D + .12), .02, brass, 5);
  barrel(s, F, long, E[0] - .25, E[1] + .25, zd, zd + 2.75, 2.5); for (const x of [E[0] - 1.6, E[1] + .55]) { F.block(long, x, zd + 1.55, x + 1.05, zd + 2.2, .02, .1, navy, { back: false }); [['IVY', .2, .36], ['HOTEL', .15, .1]].forEach(([t, h, y]) => letters(F, long, t, x + .52 - textWidth(t, h) / 2, zd + 1.55 + y, h, .15, white, 1.2)); }
  // indoors: one room behind both sides of the corner
  const q = (a, b, z) => pt(a, b, z), wallOf = (a, b, st) => { const f = wall(a, b); F.rect(f, 0, FLOOR, f.l, 10.7, 0, st); }, i = .32; F.flat([[i, i - W], [5.2, i - W], [5.2, -i], [i, -i]].map((p) => q(...p, FLOOR)), carpet).flat([[i, i - W], [5.2, i - W], [5.2, -i], [i, -i]].map((p) => q(...p, 10.7)), ceiling, false); wallOf([5.2, -i], [5.2, i - W], cream); wallOf([5.2, i - W], [i, i - W], oak);
  { const f = wall([i, i - W], [i, -i]), h = wall([i, -i], [5.2, -i]); for (const v of [f, h]) for (const [y0, y1] of [[FLOOR, SILL], [HEAD, 10.7]]) F.rect(v, 0, y0, v.l, y1, 0, oak); }
  near(s, pt(3, -W / 2), 70, (d) => {
    const E = new Front(d), back = wall([5.2, -i], [5.2, i - W]), lights = []; for (let k = 0; k < 6; k++) E.block(back, 1.2 + k * 2.8, FLOOR + 1.5, 2.5 + k * 2.8, FLOOR + 2.5, .02, .08, k % 2 ? navy : brass, { back: false }).rect(back, 1.3 + k * 2.8, FLOOR + 1.6, 2.4 + k * 2.8, FLOOR + 2.4, .13, [green, wave, cream][k % 3]);
    for (let k = 0; k < 6; k++) for (const x of [1.35, 3.6]) { const [px, py] = pt(x, -1.7 - k * 2.9); d.kit.rod([px, FLOOR, -py], [px, FLOOR + .72, -py], .05, wood, 6); d.kit.rod([px, FLOOR + .72, -py], [px, FLOOR + .76, -py], .48, cloth, 14); d.kit.ball(.05, bulb, px, FLOOR + .84, -py, 6); for (const e of [-1, 1]) { const [cx, cy] = pt(x, -1.7 - k * 2.9 + e * .72); d.box(cx, cy, FLOOR + .1, .44, .44, .36, carpet, A); const [bx, by] = pt(x, -1.7 - k * 2.9 + e * .93); d.box(bx, by, FLOOR + .1, .44, .06, .9, wood, A); } }
    for (let k = 0; k < 4; k++) { const [px, py] = pt(2.6, -2.6 - k * 4.3); d.kit.rod([px, 10.7, -py], [px, 10, -py], .015, brass, 4); for (let j = 0; j < 6; j++) { const w = j * Math.PI / 3; d.kit.rod([px, 9.95, -py], [px + Math.cos(w) * .38, 10.02, -py + Math.sin(w) * .38], .012, brass, 4); d.kit.ball(.06, bulb, px + Math.cos(w) * .38, 10.1, -py + Math.sin(w) * .38, 6); } lights.push([px, py, 10.1]); } E.done(); d.sparks(lights, { c: '#ffdca0', size: .8, power: .8 });
  });
  signs(s, F, beach, long); balcony(s, F, beach); for (const u of [3, 9.1, 15]) { const [x, y] = beach(u, 0, 1.5); s.lamp(x, y, s.height([x, y]), 2.8, { reach: 9, power: .8, glow: false }); } { const [x, y] = long(mid, 0, 1.6); s.lamp(x, y, s.height([x, y]), 2.6, { reach: 8, power: .9, glow: false }); }
}

// a wide pane with a narrow one that opens on one side or on both
function window_(F, f, a, b, both) {
  F.rect(f, a, SILL, b, HEAD, -.3, clear); const w = Math.min(.62, (b - a) * .24), x = [a + .05, ...(both ? [a + w] : []), b - w, b - .05]; for (const u of x) F.bar(f, u - .05, SILL, u + .05, HEAD, -.3, -.2, green); for (const z of [SILL + .05, HEAD - .05]) F.bar(f, a, z - .05, b, z + .05, -.3, -.2, green);
  for (const [p, q] of both ? [[a, a + w], [b - w, b]] : [[b - w, b]]) F.bar(f, p, SILL + 1.4, q, SILL + 1.47, -.3, -.21, green); F.block(f, a - .08, SILL - .14, b + .08, SILL, -.3, .1, trim, { back: false });
}

// a quarter round of blue cloth inside the arch
function hood(F, f, a, b, z0, z1, out) {
  const n = 6, p = Array.from({ length: n + 1 }, (_, i) => [z0 + .18 + (z1 - z0 - .18) * Math.sin(i / n * Math.PI / 2), -.3 + (out + .3) * Math.cos(i / n * Math.PI / 2)]); F.rect(f, a, z0, b, z0 + .18, out, navy).quad(f(b, z0, out - .05), f(a, z0, out - .05), f(a, z0 + .18, out - .05), f(b, z0 + .18, out - .05), navy);
  for (let i = 0; i < n; i++) { const [[y0, d0], [y1, d1]] = [p[i], p[i + 1]]; F.quad(f(a, y0, d0), f(b, y0, d0), f(b, y1, d1), f(a, y1, d1), navy); if (i < n - 1) F.quad(f(b, y0 - .04, d0 - .05), f(a, y0 - .04, d0 - .05), f(a, y1 - .04, d1 - .05), f(b, y1 - .04, d1 - .05), navy); for (const [u, k] of [[a, 1], [b, 0]]) { const t = [f(u, z0, -.3), f(u, y0, d0), f(u, y1, d1)]; F.tri(...(k ? t : t.reverse()), navy); } } for (const [u, k] of [[a, 1], [b, 0]]) { const t = [f(u, z0, -.3), f(u, z0, out), f(u, z0 + .18, out)]; F.tri(...(k ? t : t.reverse()), navy); }
  letters(F, f, 'BAR', (a + b) / 2 - textWidth('BAR', .13) / 2, z0 + .03, .12, out + .05, white, 1.2);
}

// the blue barrel over the entrance, on two brass poles
function barrel(s, F, f, a, b, floor, z, out) {
  const n = 10, m = (a + b) / 2, r = (b - a) / 2, on = (i, k = 1) => [m - Math.cos(i / n * Math.PI) * r * k, z + .22 + Math.sin(i / n * Math.PI) * .72 * k]; for (const [k, flip] of [[1, 0], [.95, 1]]) for (let i = 0; i < n; i++) { const p = on(i, k), q = on(i + 1, k), c = [f(...p, .04), f(...p, out - .2), f(...q, out - .2), f(...q, .04)]; F.quad(...(flip ? c : c.reverse()), navy); }
  for (let i = 0; i < n; i++) { const p = on(i), q = on(i + 1), p1 = on(i, .9), q1 = on(i + 1, .9); F.quad(f(...p1, out), f(...q1, out), f(...q, out - .2), f(...p, out - .2), navy).tri(f(m, z + .22, out), f(...q1, out), f(...p1, out), navy).tri(f(m, z + .22, out - .06), f(...p1, out - .06), f(...q1, out - .06), navy); }
  // the hem hangs in waves
  const w = 9; for (let i = 0; i < w; i++) { const u0 = a + .12 + i * (b - a - .24) / w, u1 = u0 + (b - a - .24) / w, um = (u0 + u1) / 2; for (const [d, k] of [[out, 1], [out - .05, 0]]) { const c = [f(u0, z + .22, d), f(u0, z + .08, d), f(um, z, d), f(u1, z + .08, d), f(u1, z + .22, d)]; if (!k) c.reverse(); F.quad(c[0], c[1], c[2], c[4], navy).tri(c[2], c[3], c[4], navy); } }
  for (const [u, k] of [[a, 1], [b, 0]]) for (const e of [0, 1]) { const x = u + (k ? .05 : -.05) * e, c = [f(x, z, .04), f(x, z, out - .2), f(x, z + .22, out - .2), f(x, z + .22, .04)]; F.quad(...(k ^ e ? c.reverse() : c), navy); }
  letters(F, f, 'IVY', m - textWidth('IVY', .3) / 2, z + .4, .3, out + .05, white, 1.3); for (const u of [a + .1, b - .1]) { const [x, y] = f(u, 0, out - .1), h = s.height([x, y]); s.rod([x, y, h - .1], [x, y, z + .2], .028, brass, 6); } s.sparks([f(m, z - .02, 1.4)], { c: '#ffe0a8', size: .9, power: .8 }); F.block(f, a + .3, floor - .5, b - .3, floor, 0, .5, rough, { back: false });
}

// the blue band with waves of light on both sides of the corner, and a shield with a leaf on it
function signs(s, F, beach, long) {
  const h = .52, z = 10.36, name = 'IVY HOTEL', band = (f, a, b) => {
    F.block(f, a, z, b, z + h, .02, .16, navy); const m = (a + b) / 2, w = textWidth(name, .3); letters(F, f, name, m - w / 2, z + .11, .3, .21, gold, 1.5);
    for (const [p, q] of [[a + .2, m - w / 2 - .25], [m + w / 2 + .25, b - .2]]) for (const y of [.18, .34]) { const n = Math.max(4, Math.round((q - p) / .16)), at = (i) => [p + (q - p) * i / n, z + y + Math.abs(i % 4 - 2) * .035]; for (let i = 0; i < n; i++) { const [c, d] = [at(i), at(i + 1)]; F.quad(f(c[0], c[1] - .018, .21), f(d[0], d[1] - .018, .21), f(d[0], d[1] + .018, .21), f(c[0], c[1] + .018, .21), wave); } }
  }; band(beach, .1, 7.2); band(long, L - 5.1, L - .1);
  // the shield hangs from the corner on an iron arm, seen along both streets
  const O2 = pt(0, 0), k = Math.SQRT1_2, dir = pt(-k, k).map((v, i) => v - O2[i]), g = (e) => { const f = (u, y, d) => [O2[0] + dir[0] * u * e - dir[1] * d * e, O2[1] + dir[1] * u * e + dir[0] * d * e, y]; return f; }, mid = 1.15, shield = (w, y0, y1) => [[mid - w, y1], [mid - w, y0 + .45 * w], [mid, y0], [mid + w, y0 + .45 * w], [mid + w, y1]];
  for (const e of [1, -1]) { const f = g(e), m = (p) => e > 0 ? p : p.map(([u, y]) => [-u, y]); F.shape(f, m(shield(.62, 9.05, 10.62)), 0, .09, gold).shape(f, m(shield(.55, 9.14, 10.55)), .09, .14, navy).shape(f, m(LEAF.map(([u, y]) => [mid + u, 9.9 + y * .95])), .14, .19, { c: '#7fd06a', r: .5, glow: .9 }); } s.rod([...O2.map((v, i) => v + dir[i] * .1), 10.74], [...O2.map((v, i) => v + dir[i] * 1.9), 10.74], .035, iron, 6);
}

// the long green balcony over the restaurant: a slab on struts, a railing with crossed bars
function balcony(s, F, f) {
  const a = 1, b = W - .5, z = 11.18, out = 1.3; F.block(f, a, z - .16, b, z, .02, out, iron, { back: false }); near(s, pt(0, -W / 2), 260, (d) => { const rod = (p, q, r) => d.rod(p, q, r, iron, 4), n = 10, e = (b - a) / n, h = 1.08; for (const [y, r] of [[z + h, .03], [z + .12, .02]]) { rod(f(a, y, out - .05), f(b, y, out - .05), r); for (const u of [a, b]) rod(f(u, y, .03), f(u, y, out - .05), r); }
    for (let i = 0; i <= n; i++) { const u = a + i * e; rod(f(u, z, out - .05), f(u, z + h, out - .05), .025); rod(f(u, z - .16, out - .15), f(u, z - .75, .03), .03); if (i < n) { const m = u + e / 2, y = z + .6; for (const [p, q] of [[u, z + .12], [u + e, z + .12], [u, z + h], [u + e, z + h]]) rod(f(p, q, out - .05), f(m, y, out - .05), .013); } } });
}

// where the climber grows: thick along Gilford Street, thinner on the pale stone of the corner and towards the far end of the beach side
function green_(s, beach, long, back, turned) {
  const holes = (cols, list, w = .57) => cols.flatMap((m) => list.map(([a, b]) => [m - w, a - .02, m + w, b])), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), low = turned.filter((m) => m < L - 5.6 && (m < L - 25.8 || m > L - 21.7)), D = .55;
  const corner = (u) => clamp((L - u) / 5.5, 0, 1), left = (u) => clamp(1 - u / 16, 0, 1), G = Math.min(s.height(pt(20, .5)), s.height(pt(3, .5))) - .3, walls = [
    { f: long, u0: 0, u1: L, z0: BRICK, z1: TOP, holes: holes(turned, ROWS.slice(0, 5)), cover: (u) => .82 + .2 * corner(u) }, { f: long, u0: 0, u1: L, z0: TOP + .2, z1: CORNICE, holes: holes(turned, [ROWS[5]]), cover: (u) => .75 * corner(u), bare: 'top right' },
    { f: long, u0: 0, u1: L, z0: BAND - .2, z1: BRICK + .1, cover: (u) => .55 + .35 * corner(u), d: D }, { f: long, u0: 0, u1: L, z0: BASE, z1: BAND, holes: holes(turned, SECOND), cover: (u) => .3 + .62 * corner(u), bare: 'right' },
    { f: long, u0: 0, u1: L - 5.6, z0: G, z1: BASE, holes: [...holes(low, [[8.6, 10.3]]), [L - 26.2, G, L - 21.3, 9.9]], cover: (u) => .62 + .3 * corner(u) },
    { f: beach, u0: 0, u1: W, z0: BRICK, z1: TOP, holes: holes(FRONT, ROWS.slice(0, 5)), cover: (u, z) => .5 + .42 * left(u) + .1 * clamp((z - 20) / 10, 0, 1) }, { f: beach, u0: 0, u1: W, z0: BAND - .2, z1: BRICK + .1, cover: (u) => .35 + .4 * left(u), d: D },
    { f: beach, u0: 0, u1: W, z0: BASE + .1, z1: BAND, holes: holes(FRONT, SECOND), cover: (u) => .16 + .42 * left(u), bare: 'right' }, { f: beach, u0: 0, u1: 7.6, z0: G, z1: SILL - .15, cover: (u) => .8 - .03 * u, d: .13, bare: 'right' }, { f: back, u0: 0, u1: W, z0: BRICK, z1: TOP, holes: holes(FRONT, ROWS.slice(0, 5)), cover: (u) => .35 + .55 * clamp(u / W, 0, 1), bare: 'left' },
  ]; ivy(s, walls, { foot: 6 });
}

// a bed between the wall and the sidewalk with a low hedge and round shrubs, tubs beside the doors, the old stems of the climber
function garden(s, long) {
  const leaf = ['#40592c', '#4a6331', '#36502a', '#567038'].map((c) => ({ c, r: 1 })), at_ = (u, d) => { const [x, y] = long(u, 0, d); return [x, y, s.height([x, y])]; }, bark = { c: '#5a4738', r: .95 }, tub = { c: '#8d8577', r: .9 }, balls = [];
  const plant = (u, d, r, h, up = 0) => { const [x, y, z] = at_(u, d), i = balls.length; balls.push([x, y, z + up, r, h, leaf[Math.floor(rnd(i, 9) * 4)]]); s.shrub(x, y, z + up, r * 1.04, h, i % 9 === 4 ? [.16, .10, .02, 1] : undefined); };
  for (const [a, b] of [[1.2, L - 26.8], [L - 20.7, L - 5.9]]) { const n = Math.round((b - a) / .62); for (let i = 0; i < n; i++) { const u = a + (i + .5) * (b - a) / n; plant(u, 1.35, .42, .62 + rnd(i, 3) * .1); if (rnd(i, a) < .3) plant(u, .62, .3 + rnd(i, 7) * .3, .8 + rnd(i, 8) * .7); } } for (const u of [L - 25.6, L - 21.9]) plant(u, .55, .34, .95, .45);
  // slabs from the wall to the curb on the beach side, a hand's breadth above the mapped lawn
  { const slab = { c: '#a29f98', r: .9, finish: FINISH.slabs }, n = 11; s.run(Array.from({ length: n + 1 }, (_, j) => [0, 1, 2].map((i) => { const q = pt(-.02 - i * 1.18, -.4 - j * (W - .4) / n); return [...q, s.height(q) + .06]; })), slab); }
  near(s, pt(20, 1), 150, (d) => {
    const body = shrubBody(); for (const [x, y, z, r, h, st] of balls) d.kit.add(body.clone().scale(r, h * .5, r), st, x, z + h * .46, -y);
    // stems as thick as an arm at the foot of the wall, forking on their way up
    for (let i = 0; i < 13; i++) { const u0 = 1.6 + i * 2.75; if (u0 > L - 26.4 && u0 < L - 21) continue; const grow = (u, z, r, a, left_, id) => { for (let k = 0; k < left_; k++) { const v = u + Math.sin(a) * .9 + (rnd(id, k, 2) - .5) * .5, w = z + Math.cos(a) * .9, r1 = r * .87; d.rod(long(u, z, .1), long(v, w, .1), r, bark, 5); if (k && rnd(id, k, 4) < .42 && left_ > 3) grow(v, w, r1 * .7, a + (rnd(id, k, 5) < .5 ? -.8 : .8), left_ - k - 2, id * 3 + k); u = v; z = w; r = r1; a += (rnd(id, k, 6) - .5) * .7; a *= .8; } }; grow(u0, at_(u0, .2)[2] - .1, .085 + rnd(i, 1) * .05, (rnd(i, 2) - .5) * .6, 6, i + 1); }
    for (const u of [L - 25.6, L - 21.9]) { const [x, y, z] = at_(u, .55); d.kit.rod([x, z - .05, -y], [x, z + .5, -y], .27, tub, 12); }
  });
}
