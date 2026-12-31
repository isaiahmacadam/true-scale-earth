// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// City Square: the Model School of 1905 and the Normal School of 1908, joined in 1989 by a glass-roofed mall (architect Paul
// Merrick), with two stepped office blocks along 12th Avenue and wide stone steps towards Cambie Street.
// Measured in the federal laser scan (Lower Mainland 2016, tiles marked 2018) to about 20 cm: outlines, every eave, ridge, terrace
// and chimney, the glass roofs, the levels of the forecourt and the lines of its steps.
// Read from photos (Wikimedia Commons, 2010 to 2025): stone, windows, both doorways of the Model School, the cream porch, the glass
// end on Cambie Street, the low beige building beside it, and the hall inside with white columns, bell lamps and a gallery.
// Guessed: the office fronts, the west and south ends, the backs of both schools, the shops inside, the stairs between the two
// levels. The mall's own name is not used, the sign is invented. The arms on the porch are a plain shield.
// 3D made with: Claude Opus 5.6, GPT-6.3 Astra
import { FINISH } from '../../../src/world/site.js';
import { Front, ccw, frame, near, pick, rnd, walls } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const sand = { c: '#a89a7a', r: .93, finish: FINISH.rough }, brown = { c: '#898170', r: .93, finish: FINISH.rough }, granite = { c: '#83827e', r: .9, finish: FINISH.rough }, ashlar = { c: '#9d8f70', r: .92 }, quoin = { c: '#989182', r: .92 }, cream = { c: '#cfc9b4', r: .8 }, creamy = { c: '#d9d4c2', r: .75 };
const slate = { c: '#4c4d4c', r: .9 }, eave = { c: '#3d3a35', r: .8 }, white = { c: '#e6e5df', r: .5 }, copper = { c: '#6fa593', r: .7 }, black = { c: '#1c1e1f', r: .5, m: .4 }, brick = { c: '#7b5a48', r: .92, finish: FINISH.brick }, cut = { c: '#4b4030', r: .95 }, gold = { c: '#b8923c', r: .4, m: .5 }, shield = { c: '#8d2f2b', r: .6 }, wood = { c: '#2f4f3f', r: .7 };
const beige = { c: '#cbc3b1', r: .88 }, block = { c: '#a8a69f', r: .9, finish: FINISH.slabs }, teal = { c: '#4f7f82', r: .5 }, green = { c: '#5f8577', r: .55, m: .25, finish: FINISH.ribs }, greenE = { ...green, run: Math.PI / 2 }, gravel = { c: '#8b8982', r: .95 }, steel = { c: '#5d7070', r: .45, m: .4 }, pale = { c: '#dedfda', r: .5 }, ceiling = { c: '#e2e2da', r: .9, glow: .05 };
const glass = { c: '#b4c9c6', thin: true }, stair = { c: '#918e87', r: .92 }, riser = { c: '#5d5a54', r: .95 }, paved = { c: '#8c867d', r: .9, finish: FINISH.slabs }, tiles = { c: '#dad3c4', r: .4, finish: FINISH.tiles, glow: .03 }, bell = { c: '#ffd9a0', r: .4, glow: 1.2 }, shopwall = { c: '#d5cbb4', r: .85, glow: .08 };
const old = [{ c: '#7d7560', r: .1, m: .3, glow: .7 }, { c: '#5b6668', r: .08, m: .4 }, { c: '#8f9694', r: .3 }, { c: '#444d50', r: .08, m: .45 }, { c: '#a7aba6', r: .5 }], office = [{ c: '#5f655a', r: .08, m: .4, glow: .7 }, { c: '#46585a', r: .06, m: .5 }, { c: '#51666a', r: .06, m: .5 }, { c: '#3b4b4e', r: .06, m: .5 }], shop = [{ c: '#caa873', r: .5, glow: .9 }, { c: '#8f7a58', r: .5, glow: .7 }, { c: '#7c8a80', r: .5, glow: .6 }, { c: '#a08a78', r: .5, glow: .7 }], dark = { c: '#2a2723', r: .9 };

// plan: u runs east and v north along the schools, which are turned by a little more than one degree
const C = [334, -2630], A = -1.17 * Math.PI / 180, K = Math.cos(A), S = Math.sin(A), pt = (u, v, z) => { const p = [C[0] + u * K - v * S, C[1] + u * S + v * K]; if (z !== undefined) p.push(z); return p; };
const wall = (a, b) => frame(pt(...a), pt(...b)), out = (p) => p.map((q) => pt(...q)), box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], turn = (p, e) => e > 0 ? p : p.map(([u, ...q]) => [-u, ...q]);
const each = (poly, make) => { const p = ccw(poly); p.forEach((a, i) => make(wall(a, p[(i + 1) % p.length]), a, p[(i + 1) % p.length])); }, seq = (a, d, n) => Array.from({ length: n }, (_, i) => a + i * d);
const LOW = 38.7, UP = 42.9, FOOT = 36.5, DECK = 50.8;

export const at = { x: 336, y: -2636, radius: 98 };
export const overGround = true;

export function build(s) {
  const F = new Front(s).glass(glass), fine = []; modelSchool(s, F, fine); normalSchool(s, F, fine); for (const e of [-1, 1]) { offices(s, F, fine, e); lowWing(s, F, fine, e); } roofs(s, F); ends(s, F, fine); hall(s, F, fine); forecourt(s); terrace(s, F); F.done(); walk(s);
  near(s, C, 330, (d) => { const E = new Front(d); for (const f of fine) f(E, d); E.done(); });
}

// Walls with windows in rows. cols: [middle, width], rows: [sill, head]; `arch` gives the top row round heads, `door` makes one column a door.
function windows(F, fine, f, u0, u1, z0, z1, cols, rows, st, { id = 0, deep = .32, arch = false, lit = .3, sill = ashlar, doors = [] } = {}) {
  if (!cols.length) return F.rect(f, u0, z0, u1, z1, 0, st); const cu = [u0, ...cols.slice(1).map(([m, w], i) => (cols[i][0] + cols[i][1] / 2 + m - w / 2) / 2), u1], cz = [z0, ...rows.slice(1).map((r, i) => (rows[i][1] + r[0]) / 2 + (arch ? .2 : 0)), z1];
  cols.forEach(([m, w], i) => rows.forEach(([lo, hi], k) => {
    const a = m - w / 2, b = m + w / 2, door = k === 0 && doors.includes(i), y = door ? 39.15 : lo, pane = pick(old, lit, id, i, k), mid = (y + hi) / 2, e = -deep, o = { wall: st, side: sill, pane }; arch ? F.arch(f, cu[i], cz[k], cu[i + 1], cz[k + 1], [a, y, b, hi - w / 2], deep, { ...o, n: 6 }) : F.hole(f, cu[i], cz[k], cu[i + 1], cz[k + 1], [a, y, b, hi], deep, o);
    const t = arch ? hi - w / 2 : hi; F.bar(f, a, y, a + .1, t, e, e + .1, white).bar(f, b - .1, y, b, t, e, e + .1, white).bar(f, a, y, b, y + .12, e, e + .1, white).bar(f, a, t - .1, b, t, e, e + .1, white).bar(f, a, mid - .05, b, mid + .05, e, e + .12, white); if (!door) F.block(f, a - .08, y - .16, b + .08, y, 0, .1, sill);
    fine.push((E) => E.bars(f, [a, mid, b, t], 3, 3, e, .035, white, .04).bars(f, [a, y, b, mid], door ? 3 : 2, door ? 3 : 1, e, .035, white, .04));
  })); return F;
}
const pair = (m, w = 1.15, gap = .32) => [[m - (w + gap) / 2, w], [m + (w + gap) / 2, w]], three = (m, w = 1.15, gap = .32) => [[m - w - gap, w], [m, w], [m + w + gap, w]];

// A hipped roof over a rectangle: eaves at ze, ridge from a to b at zr
function hip(F, [u0, v0, u1, v1], ze, a, b, zr, st = slate, stE = st) {
  const c = box(u0, v0, u1, v1).map((p) => pt(...p, ze)), A = pt(...a, zr), B = pt(...b, zr), ew = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]); for (const [q, side] of ew ? [[[c[0], c[1], B, A], 0], [[c[1], c[2], B], 1], [[c[2], c[3], A, B], 0], [[c[3], c[0], A], 1]] : [[[c[0], c[1], A], 0], [[c[1], c[2], B, A], 1], [[c[2], c[3], B], 0], [[c[3], c[0], A, B], 1]]) F.flat(q, side ? stE : st);
  const p = out(box(u0, v0, u1, v1)); F.cornice(p, [[-.1, ze - .32], [0, ze - .28], [0, ze], [-.02, ze + .02]], eave).flat(p.map((q) => [...q, ze - .32]), eave, false);
}
const chimney = (F, u, v, w, d, z0, z1, st = brick) => { const p = out(box(u - w / 2, v - d / 2, u + w / 2, v + d / 2)); F.prism(p, z0, z1 - .3, st).prism(out(box(u - w / 2 - .12, v - d / 2 - .12, u + w / 2 + .12, v + d / 2 + .12)), z1 - .3, z1, ashlar, ashlar, true); };

const MODEL = [[-58.6, 3], [-12.4, 3], [-12.4, 26.7], [-25.4, 26.7], [-25.4, 27.4], [-46.4, 27.4], [-46.4, 26.7], [-58.6, 26.7]];
function modelSchool(s, F, fine) {
  const rows = [[39.75, 41.3], [42.7, 45.4], [47, 49.7]], E = 51.5; s.solid(out(MODEL), E);
  windows(F, fine, wall(MODEL[7], MODEL[0]), 0, 23.7, FOOT, E, [3.2, 8, 12.8, 17.6, 21].flatMap((m) => pair(m)), rows, sand, { id: 1 });
  windows(F, fine, wall(MODEL[0], MODEL[1]), 0, 46.2, FOOT, E, seq(3.5, 4.35, 10).flatMap((m) => pair(m)), rows.slice(1), sand, { id: 2, lit: .5 }); windows(F, fine, wall(MODEL[1], MODEL[2]), 0, 23.7, FOOT, E, seq(3.4, 4.2, 5).flatMap((m) => pair(m)), rows, sand, { id: 3 });
  windows(F, fine, wall(MODEL[2], MODEL[3]), 0, 13, FOOT, E, [[1.9, 1.2], [4.6, 1.2], ...pair(8.3), [11.6, 1.2]], rows, sand, { id: 4 }); windows(F, fine, wall(MODEL[6], MODEL[7]), 0, 12.2, FOOT, E, [[1.4, 1.2], ...pair(4.8), [8.2, 1.2], [10.7, 1.2]], rows, sand, { id: 5 });
  for (const [a, b] of [[3, 4], [5, 6]]) { const g = wall(MODEL[a], MODEL[b]); F.rect(g, 0, FOOT, g.l, 57, 0, sand); }
  // the taller middle, with one row of round-headed windows above the bays
  const f = wall(MODEL[4], MODEL[5]), T = 56.9, bays = [[.2, 4.7], [16.3, 20.8]]; windows(F, fine, f, 4.7, 16.3, FOOT, 49.1, seq(6.5, 2, 5).map((m) => [m, 1.15]), [[39.6, 41.2], [42.3, 45], [46.1, 48.7]], sand, { id: 6, doors: [0, 3] }); F.rect(f, 4.7, 49.1, 16.3, 50.5, .03, ashlar).rect(f, 0, FOOT, .2, 50.75, 0, sand).rect(f, 20.8, FOOT, 21, 50.75, 0, sand);
  const name = 'MODEL SCHOOL', w = textWidth(name, .72); fine.push((D) => letters(D, f, name, 10.5 - w / 2, 49.4, .72, .045, cut)); F.block(f, 4.7, 50.5, 16.3, 50.75, 0, .14, ashlar, { ends: false });
  windows(F, fine, f, 0, 21, 50.75, T, [1.25, 2.5, 3.75, ...seq(6.5, 2, 5), 17.25, 18.5, 19.75].map((m) => [m, m > 5 && m < 16 ? 1.15 : .95]), [[51.9, 54.9]], sand, { id: 7, arch: true });
  for (const [a, b, i] of [[[-25.4, 10.5], [-25.4, 27.4], 8], [[-46.4, 27.4], [-46.4, 10.5], 9]]) windows(F, fine, wall(a, b), 0, 16.9, 50.5, T, [], [], sand, { id: i }); windows(F, fine, wall([-46.4, 10.5], [-25.4, 10.5]), 0, 21, 50.5, T, seq(3, 3, 6).map((m) => [m, 1.1]), [[52.6, 55]], sand, { id: 10 }); s.solid(out(box(-46.4, 10.5, -25.4, 27.4)), T);
  bays.forEach(([a, b], i) => bay(s, F, fine, f, a, b, i));
  hip(F, [-59.5, 2.1, -43.9, 27.3], E + .1, [-51.7, 9.9], [-51.7, 19.5], 55.2); hip(F, [-28, 2.1, -11.6, 27.3], E + .1, [-19.9, 10.2], [-19.9, 19.2], 55.1); hip(F, [-47.3, 9.6, -24.5, 28.3], 57, [-40, 18.95], [-32, 18.95], 61.5);
  // the flat roof at the back between the two wings, behind a low parapet
  F.flat(out(box(-44, 3.3, -27.9, 10.5)).map((p) => [...p, 50.75]), gravel).flat(out(box(-44, 3, -27.9, 3.3)).map((p) => [...p, E]), ashlar); for (const [p, q] of [[[-44, 3.3], [-44, 10.5]], [[-27.9, 10.5], [-27.9, 3.3]], [[-27.9, 3.3], [-44, 3.3]]]) { const g = wall(p, q); F.rect(g, 0, 50.75, g.l, E + (q[1] === 3.3 && p[1] === 3.3 ? 0 : .15), 0, sand); }
  // dormer over the middle, vent with a pointed cap, chimneys
  const d = wall([-32.7, 26.9], [-39.3, 26.9]); F.shape(d, [[0, 57], [6.6, 57], [6.6, 58.1], [3.3, 60.4], [0, 58.1]], -.2, 0, sand); for (const m of [2.2, 3.3, 4.4]) F.rect(d, m - .38, 57.6, m + .38, 58.9, .03, old[1]).bar(d, m - .38, 58.2, m + .38, 58.26, .03, .07, white);
  for (const [a, b, e] of [[-32.4, -36, 1], [-36, -39.6, 0]]) { const z = (u) => 60.55 - Math.abs(u + 36) * .7, v = (u) => 27.5 - (z(u) - 57) / .48; F.flat([[b, 27.2], [a, 27.2], [a, Math.min(26, v(a))], [b, Math.min(26, v(b))]].map(([u, q]) => pt(u, q, z(u))), slate).bar(d, e ? 0 : 3.3, 0, 0, 0, 0, 0, eave); }
  F.prism(out(box(-37.4, 17.55, -34.6, 20.35)), 60.6, 63, pale); each(box(-37.4, 17.55, -34.6, 20.35), (g) => { for (let k = 0; k < 5; k++) F.rect(g, .35, 61.7 + k * .23, 2.45, 61.82 + k * .23, .03, dark); }); const top = pt(-36, 18.95, 66.3), q = out(box(-37.8, 17.15, -34.2, 20.75)).map((p) => [...p, 63]); q.forEach((a, i) => F.flat([a, q[(i + 1) % 4], top], slate)); F.flat(q, eave, false); s.rod(pt(-36, 18.95, 66), pt(-36, 18.95, 67.2), .04, black, 4);
  for (const [u, v, w, l, z] of [[-46.1, 21.9, 1.6, 2.4, 62.4], [-26, 21.8, 1.6, 2.4, 62.4], [-49.4, 14.4, 1.8, 1.4, 57.4], [-23, 14.4, 1.8, 1.4, 57.3]]) chimney(F, u, v, w, l, 52, z);
}
// One of the two entrance bays: a round arch with a moulded ring, a pair of small windows, the date, and an open loggia with a column
function bay(s, F, fine, f, a, b, i) {
  const d = 1.5, m = (a + b) / 2, z = 40.2, r = 1.2, k = 42.9; F.arch(f, a, FOOT, b, 45.2, [m - r, FOOT, m + r, k], 1.45, { wall: sand, side: ashlar, d, n: 10 }).rect(f, m - r, z, m + r, 44.2, .06, dark).rect(f, m - .85, z, m + .85, 42.7, .08, wood).rect(f, m - .72, z + 1, m - .1, 42.5, .1, old[0]).rect(f, m + .1, z + 1, m + .72, 42.5, .1, old[0]);
  for (const g of [f(a, 0, 0), f(b, 0, 0)].map((_, j) => j ? wall([-25.4 - b, 27.4 + d], [-25.4 - b, 27.4]) : wall([-25.4 - a, 27.4], [-25.4 - a, 27.4 + d]))) F.rect(g, 0, FOOT, d, 50.9, 0, sand);
  for (let n = 0; n < 12; n++) { const [p, q] = [n, n + 1].map((x) => x / 12 * Math.PI), P = (t, o, e) => f(m - Math.cos(t) * o, k + Math.sin(t) * o, e); F.quad(P(q, r, d + .12), P(p, r, d + .12), P(p, r + .42, d + .12), P(q, r + .42, d + .12), ashlar).quad(P(p, r + .42, d), P(q, r + .42, d), P(q, r + .42, d + .12), P(p, r + .42, d + .12), ashlar); }
  for (const e of [-1, 1]) { F.block(f, m + e * 1.42 - .3, 42.5, m + e * 1.42 + .3, 42.9, d, d + .2, ashlar).block(f, m + e * 1.42 - .3, 39, m + e * 1.42 + .3, 40.3, d, d + .2, ashlar); const p = f(m + e * 1.42, 41.4, d + .02); s.kit.cyl(.2, .2, 2.2, 9, ashlar, p[0], p[2], -p[1]); }
  F.rect(f, a, 45.2, m - 1, 47.2, d, sand).rect(f, m + 1, 45.2, b, 47.2, d, sand); for (const e of [-1, 1]) F.hole(f, e < 0 ? m - 1 : m, 45.2, e < 0 ? m : m + 1, 47.2, [m + e * .5 - .36, 45.7, m + e * .5 + .36, 46.9], .3, { wall: sand, side: ashlar, pane: old[1], d }); F.block(f, m - 1.2, 45.5, m + 1.2, 45.7, d, d + .12, ashlar);
  F.rect(f, a, 47.2, b, 48.2, d, ashlar); const t = 'A.D. 1905'; if (i) fine.push((D) => letters(D, f, t, m - textWidth(t, .5) / 2, 47.45, .5, d + .02, cut)); F.block(f, a, 48.1, b, 48.3, d, d + .12, ashlar);
  F.hole(f, a, 48.3, b, 50.9, [a + .7, 48.45, b - .7, 50.45], 1.4, { wall: sand, side: ashlar, d, pane: dark }); const c = f(m, 49.45, d - .3); s.kit.cyl(.17, .15, 2, 9, ashlar, c[0], c[2], -c[1]);
  const o = [f(a, 0, 0), f(a, 0, d), f(b, 0, d), f(b, 0, 0)].map(([x, y]) => [x, y]); F.cornice([o[0], o[1], o[2], o[3]].reverse(), [[0, 50.7], [.1, 50.75], [.16, 51.05], [.45, 51.2], [.45, 51.45], [0, 51.6]], pale, { closed: false }).flat(o.map((p) => [...p, 51.6]), slate); const u = -25.4 - m, v = 27.4 + d; s.solid(out([[u - 2.25, 27.4], [u - 1.2, 27.4], [u - 1.2, v], [u - 2.25, v]]), 51.4).solid(out([[u + 1.2, 27.4], [u + 2.25, 27.4], [u + 2.25, v], [u + 1.2, v]]), 51.4);
  s.steps(pt(u + 2.2, v + 2.6), pt(u - 2.2, v + 2.6), pt(u + 1.6, v + .5, z), pt(u - 1.6, v + .5, z), stair, { rise: .15 }).ground([[u - 1.6, v + .5], [u + 1.6, v + .5], [u + 1.2, v], [u + 1.2, 27.45], [u - 1.2, 27.45], [u - 1.2, v]].map((p) => pt(...p, z)), stair); for (const e of [-1, 1]) s.railing([pt(u + e * 2.1, v + 2.4, 39.15), pt(u + e * 1.55, v + .5, z)], .95, black, 1.3);
}

const NORMAL = [[13.5, 5.3], [26.6, 5.3], [26.6, 8.3], [31.2, 8.3], [31.2, -5.4], [43, -5.4], [43, 8.3], [49.8, 8.3], [49.8, 5.3], [61.4, 5.3], [61.4, 26.8], [49.8, 26.8], [49.8, 24.6], [26.6, 24.6], [26.6, 26.8], [13.5, 26.8]];
function normalSchool(s, F, fine) {
  const E = 51.5, B = 43.2; s.solid(out(NORMAL), E);
  const side = (f, cols, id, o = {}) => { windows(F, fine, f, 0, f.l, FOOT, B, cols, [[o.sill || 40.3, 42.5]], granite, { id, sill: quoin, ...o }); F.block(f, 0, B - .12, f.l, B + .12, 0, .1, quoin); windows(F, fine, f, 0, f.l, B, E, cols, [[43.95, 46.55], [47.9, 50.45]], brown, { id: id + 20, sill: quoin }); if (o.door) return; };
  const edges = { 0: [3.5, 9.5].flatMap((m) => three(m)), 1: [], 2: [[2.3, 1.15]], 3: [3, 7.5, 11].flatMap((m) => pair(m)), 4: [3, 8.8].flatMap((m) => pair(m)), 5: [3, 7.5, 11].flatMap((m) => pair(m)), 6: pair(3.4), 7: [], 8: [3.2, 8.4].flatMap((m) => three(m)), 10: [3, 8.6].flatMap((m) => three(m)), 11: [], 12: [...pair(2.6), ...pair(6.7), [16.8, 1.15], ...three(20.6)], 13: [], 14: [3.6, 9.5].flatMap((m) => three(m)), 15: seq(2.7, 4, 5).flatMap((m) => pair(m)) };
  for (const [i, cols] of Object.entries(edges)) side(wall(NORMAL[+i], NORMAL[(+i + 1) % 16]), cols, 20 + +i, { doors: +i === 10 || +i === 14 ? [4] : [], sill: +i < 10 ? 40.6 : undefined });
  // towards Cambie Street: a square tower between two groups of windows
  const e = wall(NORMAL[9], NORMAL[10]); side(e, [[2, 1.15], ...pair(5.3), ...pair(15.7), ...pair(19.2)], 60, { sill: 40.75 }); const T = [[61.4, 13.2], [65.7, 13.2], [65.7, 19.2], [61.4, 19.2]]; s.solid(out(T), 51); for (const [i, cols] of [[0, []], [1, [1.6, 3, 4.4]], [2, []]]) { const g = wall(T[i], T[i + 1]); F.rect(g, 0, FOOT, g.l, B, 0, granite).block(g, 0, B - .12, g.l, B + .12, 0, .1, quoin); windows(F, fine, g, 0, g.l, B, 50.7, cols.map((m) => [m, .85]), [[48.8, 50.05]], brown, { id: 64 + i, sill: quoin }); if (i === 1) for (const [a, b] of [[0, .45], [g.l - .45, g.l]]) F.rect(g, a, B + .12, b, 50.7, .03, quoin); }
  F.cornice([T[0], T[1], T[2], T[3]].map((p) => pt(...p)), [[0, 50.5], [.12, 50.6], [.2, 50.95], [.4, 51.05], [.4, 51.25], [0, 51.3]], eave, { closed: false }).flat(out(T).map((p) => [...p, 51.3]), slate);
  // roofs: two hipped wings, a higher ridge between them, a wing at the back
  hip(F, [12.7, 4.4, 27.4, 27.6], E + .1, [20.05, 11.7], [20.05, 20.3], 55); hip(F, [48.9, 4.4, 62.2, 27.6], E + .1, [55.55, 11.1], [55.55, 21], 54.8); hip(F, [30.4, -6.2, 43.8, 21], E + .1, [37.1, .5], [37.1, 15.8], 54.9);
  const R = (u, v, z) => pt(u, v, z), z = 55.5; F.flat([R(15.8, 7.4, 51.6), R(59, 7.4, 51.6), R(59, 16.3, z), R(15.8, 16.3, z)], slate).flat([R(59, 25.3, 51.6), R(15.8, 25.3, 51.6), R(15.8, 16.3, z), R(59, 16.3, z)], slate); F.tri(R(15.8, 25.3, 51.6), R(15.8, 7.4, 51.6), R(15.8, 16.3, z), slate).tri(R(59, 7.4, 51.6), R(59, 25.3, 51.6), R(59, 16.3, z), slate); for (const [a, b, v] of [[49, 27.3, 25.3], [27.3, 30.5, 7.4], [43.7, 49, 7.4]]) { const g = wall([a, v], [b, v]); F.block(g, 0, 51.3, g.l, 51.62, -.7, 0, eave, { ends: false }); }
  chimney(F, 25, 16.2, 2.4, 2, 54, 59, brown); chimney(F, 49.6, 15.8, 2.4, 2, 54, 59, brown); chimney(F, 32.1, 8.8, 1.3, 1.3, 51, 55.7, brown);
  const [x, , y] = [pt(37.2, 6.2)[0], 0, pt(37.2, 6.2)[1]]; s.kit.cyl(1.35, 1.35, 1.6, 8, eave, x, 54.6, -y); s.kit.cyl(1.05, 1.05, 1.3, 8, dark, x, 56, -y); s.kit.cyl(1.4, 1.3, .22, 8, copper, x, 56.7, -y); s.kit.cyl(1.25, .75, .8, 8, copper, x, 57.2, -y); s.kit.cyl(.75, .08, .6, 8, copper, x, 57.9, -y);
  porch(s, F, fine); fine.push((D) => { const g = wall(NORMAL[12], NORMAL[13]); D.block(g, 5.7, 39.1, 7.7, 42.55, 0, .06, white); for (const [a, k] of [[5.75, 1], [7.65, -1]]) for (const h of [39.7, 41.9]) { D.rect(g, Math.min(a, a + k * .75), h - .05, Math.max(a, a + k * .75), h + .05, .08, black); for (const j of [.25, .5]) D.rect(g, a + k * j - .04, h - .16, a + k * j + .04, h + .16, .08, black); } D.rect(g, 6.68, 39.1, 6.72, 42.5, .07, black); });
}
// The cream porch: open below behind a pointed arch, with a plain shield and a pair of windows above, on top of a flight of stairs
function porch(s, F, fine) {
  const u0 = 34.2, u1 = 40.6, v0 = 24.6, v1 = 28.2, Z = 41.2, P = [[u1, v0], [u1, v1], [u0, v1], [u0, v0]], T = 55; for (let i = 0; i < 3; i++) {
    const f = wall(P[i], P[i + 1]), front = i === 1, l = f.l, m = l / 2, w = front ? 1.55 : 1; F.rect(f, -.15, FOOT, l + .15, Z, .15, granite).quad(f(-.15, Z, .15), f(l + .15, Z, .15), f(l, Z + .15, 0), f(0, Z + .15, 0), creamy);
    const head = [[m - w, 43.7], [m - w * .72, 44.4], [m, 45], [m + w * .72, 44.4], [m + w, 43.7]]; F.rect(f, 0, Z, m - w, 45.9, 0, cream).rect(f, m + w, Z, l, 45.9, 0, cream); for (let k = 0; k < 4; k++) { const [a, b] = [head[k], head[k + 1]]; F.quad(f(...a, 0), f(...b, 0), f(b[0], 45.9, 0), f(a[0], 45.9, 0), cream).quad(f(...a, -.45), f(...b, -.45), f(...b, 0), f(...a, 0), creamy); } for (const e of [-1, 1]) F.quad(f(m + e * w, Z, 0), f(m + e * w, 43.7, 0), f(m + e * w, 43.7, -.45), f(m + e * w, Z, -.45), creamy);
    F.rect(f, 0, 45.9, l, 48.6, 0, cream); windows(F, fine, f, 0, l, 48.6, T, front ? pair(m, 1.05, .35) : [[m, .9]], [[49.1, 51.9]], cream, { id: 70 + i, sill: creamy }); for (const [z, h, d] of [[45.75, .22, .14], [48.35, .2, .1], [53.1, .16, .1], [T - .15, .25, .16]]) F.block(f, -d, z, l + d, z + h, 0, d, creamy, { ends: false });
    if (front) { F.shape(f, [[m - .75, 47.95], [m - .75, 47], [m, 46.2], [m + .75, 47], [m + .75, 47.95]], 0, .08, gold).shape(f, [[m - .62, 47.83], [m - .62, 47.05], [m, 46.38], [m + .62, 47.05], [m + .62, 47.83]], .08, .13, shield); for (const e of [-1, 1]) F.block(f, m + e * 2.1 - .5, 49, m + e * 2.1 + .5, 52.4, 0, .05, creamy); }
  }
  for (const [u, v] of [P[1], P[2]]) { const p = pt(u, v); s.kit.cyl(.42, .42, T + .25 - Z, 8, creamy, p[0], (T + .25 + Z) / 2, -p[1]); } F.flat(out(box(u0, v0, u1, v1)).map((p) => [...p, 45.6]), creamy, false).prism(out(box(u0 + .2, 17, u1 - .2, v1 - .3)), 51, T - .6, cream, gravel); s.solid(out(box(u0, v0, u1, v0 + .1)), T);
  const g = wall([u1, v0], [u0, v0]), m = g.l / 2; F.rect(g, 0, Z, g.l, 45.6, .06, cream).rect(g, m - 1, Z, m + 1, 44.2, .1, white).rect(g, m - .85, Z + .9, m - .08, 44, .12, old[0]).rect(g, m + .08, Z + .9, m + .85, 44, .12, old[0]);
  for (const u of [u0, u1]) for (const v of [v0 + .1, v1 - .35]) s.walls.push(...pt(u, v), ...pt(u, v + .3), T); for (const e of [-1, 1]) s.walls.push(...pt(37.4 + e * 1.55, v1), ...pt(37.4 + e * 3.2, v1), T);
  s.ground(box(u0, v0, u1, v1).map((p) => pt(...p, Z)), stair).steps(pt(39.1, 33.1), pt(35.7, 33.1), pt(39.1, v1, Z), pt(35.7, v1, Z), stair, { rise: .16 }); for (const u of [35.45, 39.35]) { s.coping([pt(u, v1 + .1, Z), pt(u, 32.4, 39.35)], .75, .5, granite, { sink: 2.4 }); s.coping([pt(u, v1 + .1, Z + .75), pt(u, 32.4, 40.1)], .14, .62, creamy, { solid: false, sink: 0 }); const k = u < 37 ? .45 : -.45; s.railing([pt(u + k, 33, 39.2), pt(u + k, v1, Z)], .9, black, 1.6); }
}

// Office blocks on 12th Avenue, stepping back as they rise; the pair is the same left and right
function offices(s, F, fine, e) {
  const S1 = e > 0 ? [[37.7, -40.7], [37.7, -38.7], [46.4, -38.7]] : [[56, -40.7], [56, -34.4], [46.4, -34.4]], base = turn([[8.5, -14.5], [8.5, -36.4], [13.3, -36.4], [13.3, -38.7], [17.9, -38.7], [17.9, -40.7], ...S1, [46.4, -14.5]], e), id = 100 + e * 40; s.solid(out(base), 51.3);
  each(base, (f, a, b) => { const inside = a[1] > -15 && b[1] > -15 || Math.abs(a[0]) < 9 && Math.abs(b[0]) < 9; if (inside) F.rect(f, 0, LOW - 1, f.l, 51.8, 0, shopwall); else { F.rect(f, -.06, 39, f.l + .06, 43.4, .06, block); ribbon(F, fine, f, 43.4, 51.8, 2, id, true); } }); top(F, base, 51.3);
  const tier = (r, z0, z1, n, k, under) => { const p = turn(box(...r), e); each(p, (f) => ribbon(F, fine, f, z0, z1 + .5, n, id + k)); top(F, p, z1); s.solid(out(p), z1 + .4); if (under) F.flat(out(p).map((q) => [...q, z0]), beige, false); };
  tier([13.4, -38.5, 46.2, -36.9], 51.3, 54.9, 1, 1); tier([8.7, -37, 46.2, -14.7], 51.3, 58.6, 2, 2); tier([8.7, -36.95, 46.2, -17.5], 58.6, 62.3, 1, 3); tier([8.7, -36.9, 32, -22.4], 62.3, 65.8, 1, 4); tier([43.4, -30, 46.2, -22.4], 62.3, 64.9, 1, 5); tier([6.2, -28.8, 22, -22.6], 65.8, 72.4, 0, 6, true); tier([8.5, -14.5, 28.3, -9.2], DECK, 54.9, 1, 7);
  const h = turn(box(32, -34.2, 43.4, -22.5), e); each(h, (f) => F.rect(f, 0, 62.3, f.l, 65.4, 0, beige)); const r = e > 0 ? [31.6, -34.6, 43.7, -22.2] : [-43.7, -34.6, -31.6, -22.2]; hip(F, r, 65.5, [e * 37.6 - .6, -28.4], [e * 37.6 + .6, -28.4], 69.1, green, greenE);
}
const top = (F, p, z) => F.flat(out(p).map((q) => [...q, z]), gravel).cornice(out(ccw(p)), [[0, z + .42], [.07, z + .44], [.07, z + .56], [-.3, z + .56], [-.3, z]], pale);
// storeys with long windows; without any floors a plain wall
function ribbon(F, fine, f, z0, z1, n, id, shops) {
  if (f.l < 2.4 || !n) return F.rect(f, 0, z0, f.l, z1, 0, beige); const h = (z1 - (shops ? .5 : .5) - z0) / n, k = Math.max(1, Math.round((f.l - 1.4) / 1.6)), w = (f.l - 1.4) / k, i0 = Math.round(f(0, 0)[0] * 3);
  for (let i = 0; i < n; i++) { const a = z0 + i * h, y0 = a + (shops && !i ? .1 : 1), y1 = a + h - .75, c = i === n - 1 ? z1 : a + h; F.hole(f, 0, a, f.l, c, [.7, y0, f.l - .7, y1], .22, { wall: beige }); for (let j = 0; j < k; j++) F.rect(f, .7 + j * w, y0, .7 + j * w + w, y1, -.22, pick(office, shops && !i ? .6 : .32, id, i0, i, j)); fine.push((E) => E.bars(f, [.7, y0, f.l - .7, y1], k, 1, -.22, .07, steel, .08)); if (shops && !i) F.block(f, .5, y1 + .1, f.l - .5, y1 + .55, 0, .12, teal); }
  return F;
}

// The low beige buildings at both ends, with a green metal roof set back behind a parapet
function lowWing(s, F, fine, e) {
  const U = e > 0 ? 75.2 : 78.5, I = e > 0 ? 72 : 74, wallTop = 48, p = turn(e > 0 ? [[46.4, -36.6], [55.7, -36.6], [55.7, -34.5], [U, -34.5], [U, -4.9], [61.5, -4.9], [61.5, -9.7], [46.4, -9.7]] : [[56, -34.4], [63, -34.4], [63, -36.3], [U, -36.3], [U, -4.3], [58.5, -4.3], [58.5, -9.7], [46.4, -9.7], [46.4, -34.4]], e); s.solid(out(p), wallTop);
  each(p, (f, a, b) => {
    const inside = a[1] === -9.7 && b[1] === -9.7 || Math.abs(a[0]) < 47 && Math.abs(b[0]) < 47 || Math.abs(a[0]) < 62 && Math.abs(b[0]) < 62 && a[1] > -10 && b[1] > -10; if (inside) return F.rect(f, 0, LOW - 1, f.l, wallTop, 0, shopwall); const g = a[1] < -30 && b[1] < -30 ? UP : LOW, n = Math.max(1, Math.round(f.l / 4.6)), w = f.l / n, k = g + 1.9;
    F.rect(f, -.06, FOOT, f.l + .06, g, .06, block); for (let i = 0; i < n; i++) { const u = i * w, m = u + w / 2, open = i % 3 === 1 || n < 3, h = w > 3.4 ? 1.25 : .8; if (g === LOW) { open ? F.hole(f, u, g, u + w, k + 2, [m - h, g + .1, m + h, g + 3.1], .5, { wall: block, side: teal, pane: shop[(i + n) % 4] }).bars(f, [m - h, g + .1, m + h, g + 3.1], 3, 1, -.5, .08, teal, .08).block(f, m - h, g + 2.3, m + h, g + 2.42, -.5, -.42, teal, { ends: false }) : F.rect(f, i ? u : -.06, g, i < n - 1 ? u + w : f.l + .06, k, .06, block).rect(f, u, k, u + w, k + 2, 0, beige); F.hole(f, u, k + 2, u + w, wallTop, [m - .85, 43.7, m + .85, 45.6], .25, { wall: beige, side: teal, pane: pick(office, .4, 300 + e, i, n) }).bars(f, [m - .85, 43.7, m + .85, 45.6], 2, 2, -.25, .07, teal); } else F.hole(f, u, g, u + w, wallTop, [m - h, g + .3, m + h, g + 3], .4, { wall: beige, side: teal, pane: shop[(i + n) % 4] }).bars(f, [m - h, g + .3, m + h, g + 3], 3, 1, -.4, .08, teal, .08); }
    F.block(f, 0, 47.15, f.l, 47.3, 0, .08, teal, { ends: false }).block(f, 0, 47.85, f.l, 48.05, -.3, .16, pale, { ends: false }); fine.push((E) => { const c = Math.round(f.l / .7); for (let i = 0; i < c; i++) E.block(f, (i + .3) * f.l / c, 47.42, (i + .7) * f.l / c, 47.72, 0, .05, eave); });
  });
  F.flat(out(p).map((q) => [...q, 47.4]), gravel); const Z = 50.7, H = 55, D = I - 6.5, N = I - 13, flat = (q, st) => F.flat(turn(q, e).map((c) => pt(...c)), st); each(turn(box(46.4, -34.3, I, -9.7), e), (f) => F.rect(f, 0, 47.4, f.l, Z, 0, beige));
  flat([[46.4, -34.3, Z], [I, -34.3, Z], [D, -27, H], [46.4, -27, H]], green); flat([[I, -34.3, Z], [I, -9.7, Z], [D, -15.5, H], [D, -27, H]], greenE); flat([[I, -9.7, Z], [N, -9.7, Z], [D, -15.5, H]], green); flat([[N, -9.7, Z], [N, -17.5, Z], [D, -17.5, H], [D, -15.5, H]], greenE); flat([[46.4, -27, H], [D, -27, H], [D, -17.5, H], [46.4, -17.5, H]], gravel); F.stand(turn([[46.4, -27], [D, -27], [D, -17.5], [46.4, -17.5]], e).map((q) => pt(...q)), H); flat([[46.4, -17.5, Z], [N, -17.5, Z], [N, -9.7, Z], [46.4, -9.7, Z]], gravel);
  { const a = turn([[D, -17.5], [46.4, -17.5]], e), f = e > 0 ? wall(...a) : wall(a[1], a[0]); F.rect(f, 0, Z, f.l, H, 0, beige); } for (const [u, v, w, d, h] of [[50, -21.5, 4, 3, 1], [56, -20.5, 2.6, 2.6, 1.6], [61, -23.5, 4.5, 2.4, 1.3]]) F.prism(turn(box(u, v - d / 2, u + w, v + d / 2), e).map((q) => pt(...q)), H, H + h, pale); s.solid(turn(box(46.4, -34.3, I, -9.7), e).map((q) => pt(...q)), 51);
}

// Flat roofs of the mall, glass gables over its halls and the tall light over the crossing
function roofs(s, F) {
  for (const p of [[[-58.5, -9.7], [-46.4, -9.7], [-46.4, -14.4], [-8.5, -14.4], [-6.6, -14.4], [-6.6, -2.9], [-58.5, -2.9]], [[6.6, -14.4], [46.4, -14.4], [46.4, -9.7], [61.5, -9.7], [61.5, -2.9], [6.6, -2.9]], [[-58.5, 2.6], [-6.6, 2.6], [-6.6, 6.7], [-3.2, 6.7], [-3.2, 24.4], [-12.4, 24.4], [-12.4, 3], [-58.5, 3]], [[6.6, 2.6], [61.5, 2.6], [61.5, 5.3], [49.8, 5.3], [49.8, 8.3], [26.6, 8.3], [26.6, 5.3], [13.5, 5.3], [13.5, 24.4], [3.2, 24.4], [3.2, 6.7], [6.6, 6.7]], [[-8.5, -34.7], [-3.2, -34.7], [-3.2, -6.7], [-6.6, -6.7], [-6.6, -14.4], [-8.5, -14.4]], [[3.2, -34.7], [8.5, -34.7], [8.5, -14.4], [6.6, -14.4], [6.6, -6.7], [3.2, -6.7]]]) { const o = out(p); s.roofs.push(DECK, 1, o.length, ...o.flat(), 0); F.flat(o.map((q) => [...q, DECK]), gravel).flat(o.map((q) => [...q, DECK - .4]), ceiling, false); }
  for (const [a, b, w, ze, zr] of [[[-58.5, -.15], [-6.6, -.15], 2.75, 51.1, 53], [[6.6, -.15], [31.2, -.15], 2.75, 51.1, 53], [[43, -.15], [61.5, -.15], 2.75, 51.1, 53], [[0, 6.7], [0, 24.4], 3.2, 51.4, 53.6], [[0, -34.7], [0, -6.7], 3.2, 51, 53]]) {
    const f = wall(a, b), n = Math.round(f.l / 1.5); for (const e of [-1, 1]) { F.quad(f(0, ze, e * w), f(f.l, ze, e * w), f(f.l, zr, 0), f(0, zr, 0), glass).rect(f, 0, DECK - .4, f.l, ze, e * w, pale); for (let i = 0; i <= n; i++) s.rod(f(f.l * i / n, ze, e * w), f(f.l * i / n, zr, 0), i % 4 ? .035 : .07, steel, 4); s.rod(f(0, (ze + zr) / 2, e * w / 2), f(f.l, (ze + zr) / 2, e * w / 2), .035, steel, 4).rod(f(0, ze, e * w), f(f.l, ze, e * w), .06, steel, 4); } s.rod(f(0, zr, 0), f(f.l, zr, 0), .07, steel, 4);
    for (const u of [0, f.l]) { F.tri(f(u, ze, w), f(u, ze, -w), f(u, zr, 0), glass); F.quad(f(u, DECK - .4, w), f(u, DECK - .4, -w), f(u, ze, -w), f(u, ze, w), glass); }
  }
  const ring = (r, a, b) => each(box(-r, -r, r, r), (f) => F.rect(f, 0, a, f.l, b, 0, pale)), step = (r, q, z0, z1, st) => { const a = box(-r, -r, r, r), b = box(-q, -q, q, q); a.forEach((c, i) => { const j = (i + 1) % 4; F.quad(pt(...c, z0), pt(...a[j], z0), pt(...b[j], z1), pt(...b[i], z1), st); }); };
  ring(6.6, DECK - .4, 56.7); step(6.6, 5, 56.7, 56.75, gravel); ring(5, 56.75, 58.4); step(5, 4, 58.4, 58.45, gravel); step(4, 1.5, 58.45, 62, green); ring(1.5, 62, 62.7); step(1.7, .02, 62.7, 63.3, glass); for (let i = 0; i < 4; i++) { const f = wall(box(-5, -5, 5, 5)[i], box(-5, -5, 5, 5)[(i + 1) % 4]); F.rect(f, 1, 57, 9, 58.1, .03, office[1]); }
}

// Glass ends of the halls. `gap` is a doorway [from, to, head] that stands open.
function screen(s, F, f, u0, u1, z0, z1, gap) {
  const n = Math.max(1, Math.round((u1 - u0) / 1.5)), m = Math.max(1, Math.round((z1 - z0) / 1.5)), w = (u1 - u0) / n, h = (z1 - z0) / m, solid = (a, b) => s.walls.push(...f(a, 0).slice(0, 2), ...f(b, 0).slice(0, 2), z1);
  if (gap) { const [a, b, t] = gap; F.rect(f, u0, z0, a, z1, 0, glass).rect(f, b, z0, u1, z1, 0, glass).rect(f, a, t, b, z1, 0, glass).block(f, a - .1, t, b + .1, t + .2, -.1, .1, steel); for (const u of [a, b]) F.block(f, u - .06, z0, u + .06, t, -.08, .08, steel); solid(u0, a); solid(b, u1); } else { F.rect(f, u0, z0, u1, z1, 0, glass); solid(u0, u1); }
  for (const u of [u0, u1 - .08]) F.bar(f, u, z0, u + .08, z1, -.04, .04, steel); for (let i = 1; i < n; i++) { const u = u0 + i * w, cut = gap && u > gap[0] && u < gap[1]; s.rod(f(u, cut ? gap[2] : z0), f(u, z1), i % 3 ? .04 : .08, steel, 4); } for (let k = 0; k <= m; k++) { const z = z0 + k * h; if (gap && z < gap[2] - .05) { s.rod(f(u0, z), f(gap[0], z), .04, steel, 4).rod(f(gap[1], z), f(u1, z), .04, steel, 4); } else s.rod(f(u0, z), f(u1, z), .05, steel, 4); }
}
function ends(s, F, fine) {
  const E = wall([61.45, -4.9], [61.45, 5.3]); screen(s, F, E, 0, E.l, LOW, DECK, [2.9, 5.9, 41.6]); screen(s, F, wall([13.5, 24.4], [-12.4, 24.4]), 0, 25.9, LOW, DECK, [11.2, 14.8, 41.8]); screen(s, F, wall([-8.5, -34.7], [8.5, -34.7]), 0, 17, UP, DECK, [6.7, 10.3, 45.8]); screen(s, F, wall([-58.5, 3], [-58.5, -4.3]), 0, 7.3, LOW, DECK, [2.2, 5, 41.6]);
  // the glass porch on Cambie Street, and the sign over it
  const a = [67.2, -4.7], b = [67.2, 3.3], f = wall(a, b), z = 42.7, r = 45, m = f.l / 2; for (const [p, q, g] of [[[61.5, -4.7], a], [a, b, [2.4, 5.6, 41.5]], [b, [61.5, 3.3]]]) screen(s, F, wall(p, q), 0, wall(p, q).l, LOW, z, g); for (let i = 0; i <= 5; i++) { const u = 61.5 + i * 1.14; for (const v of [-4.7, 3.3]) s.rod(pt(u, v, z), pt(u, -.7, r), .05, steel, 4); } for (const v of [-4.7, 3.3]) F.quad(pt(61.5, v, z), pt(67.2, v, z), pt(67.2, -.7, r), pt(61.5, -.7, r), glass); s.rod(pt(61.5, -.7, r), pt(67.4, -.7, r), .07, steel, 4); F.tri(f(0, z, 0), f(f.l, z, 0), f(m, r, 0), glass);
  F.block(E, 2.7, 49.1, 7.7, 51.6, .15, .4, black); for (const [t, y] of [['BELL', 50.45], ['SQUARE', 49.3]]) fine.push((D) => letters(D, E, t, 5.2 - textWidth(t, .85) / 2, y, .85, .42, { c: '#f2efe4', r: .5, glow: 1.1 }));
}

// Inside: a floor level with Cambie Street, a gallery level with 12th Avenue, wide stairs between them, white columns and bell lamps
function hall(s, F, fine) {
  const lay = (p, z = LOW, o) => s.ground(p.map(([u, v, h]) => pt(u, v, h ?? z)), tiles, o); lay([[-58.5, -9.7], [-46.4, -9.7], [-46.4, -14.4], [-3.2, -14.4], [-3.2, -4.4], [3.2, -4.4], [3.2, -14.4], [46.4, -14.4], [46.4, -9.7], [61.5, -9.7], [61.5, 5.3], [43, 5.3], [43, -5.4], [31.2, -5.4], [31.2, 5.3], [13.5, 5.3], [13.5, 24.4], [-12.4, 24.4], [-12.4, 3], [-58.5, 3]]);
  lay([[61.5, -4.9], [67.2, -4.9], [67.2, 3.3], [61.5, 3.3]]); lay(box(-8.5, -34.7, 8.5, -14.4), UP); s.steps(pt(3.2, -4.4, LOW), pt(-3.2, -4.4, LOW), pt(3.2, -14.4, UP), pt(-3.2, -14.4, UP), stair, { rise: .16 }); risers(s, pt(3.2, -4.4, LOW), pt(-3.2, -4.4, LOW), pt(3.2, -14.4, UP), pt(-3.2, -14.4, UP), 26);
  for (const u of [-3.2, 0, 3.2]) s.railing([pt(u, -4.5, LOW), pt(u, -14.4, UP)], .95, black, 2.4); for (const e of [-1, 1]) { const g = turn(box(3.3, -14.4, 46.3, -10.2), e); lay(g, UP, { under: .5 }); F.flat(out(g).map((p) => [...p, UP - .5]), ceiling, false); s.railing(turn([[3.3, -14.4], [3.3, -10.2], [46.3, -10.2]], e).map((p) => pt(...p, UP)), 1.05, black, 2); }
  s.ledges(shopwall, LOW - 1, () => -Infinity); const doors = [[wall([46.4, -14.4], [8.5, -14.4]), 1], [wall([-8.5, -14.4], [-46.4, -14.4]), 1], [wall([-8.5, -14.4], [-8.5, -34.7]), 0], [wall([8.5, -34.7], [8.5, -14.4]), 0]];
  doors.forEach(([f, two], k) => { const n = Math.round(f.l / 5.4), w = f.l / n; for (const z of two ? [LOW, UP] : [UP]) for (let i = 0; i < n; i++) { const u = i * w + .35, v = u + w - .7, st = shop[Math.floor(rnd(k, i, z) * 4)]; F.rect(f, u, z + .1, v, z + 2.7, .06, st).block(f, u - .1, z + 2.7, v + .1, z + 3.3, .02, .3, [teal, wood, eave, shield][Math.floor(rnd(i, k, z, 3) * 4)]); fine.push((E) => { E.bars(f, [u, z + .1, v, z + 2.7], 3, 1, .06, .07, eave, .06); for (let j = 0; j < 4; j++) { const a = u + .3 + j * (v - u - .5) / 4; E.rect(f, a, z + .3, a + .7, z + .9 + rnd(i, j, k) * .9, .075, [cream, wood, shield, gold][Math.floor(rnd(i, j, k, 4) * 4)]); } }); } });
  const cols = [...[-54, -46, -38, -30, -22, -14, 14, 22, 48, 56].flatMap((u) => [[u, -3.3], [u, 2.2]]), ...[-6.2, 6.2].flatMap((u) => [[u, -6.4], [u, 6.4], [u * .62, 12], [u * .62, 18.5]])]; for (const [u, v] of cols) { F.prism(out(box(u - .2, v - .2, u + .2, v + .2)), LOW, DECK - .3, pale); F.prism(out(box(u - .42, v - .42, u + .42, v + .42)), LOW, LOW + .9, block); s.solid(out(box(u - .42, v - .42, u + .42, v + .42)), DECK - 1); }
  for (const [u, v] of [...cols.filter((_, i) => i % 2), [-20, -12], [20, -12], [-36, -12], [36, -12], [0, -24], [0, -31]]) { const g = v < -20 ? UP : LOW, p = pt(u, v); s.lamp(p[0], p[1], g + 3.4, 3.4, { reach: 9, power: .55, glow: false }); }
  fine.push((E, d) => { for (const [u, v] of cols) for (const [a, b] of [[.75, 0], [-.75, 0], [0, .75], [0, -.75]]) { const p = pt(u + a, v + b); d.kit.cyl(.26, .07, .24, 9, bell, p[0], LOW + 3.3, -p[1]); d.rod(pt(u, v, LOW + 3), pt(u + a * .5, v + b * .5, LOW + 3.75), .025, black, 4).rod(pt(u + a * .5, v + b * .5, LOW + 3.75), pt(u + a, v + b, LOW + 3.42), .025, black, 4); }
    for (const [u, v] of [[-3, 10], [3, 12.5], [-1, 15], [2.5, 17.5], [-10, 8], [-9.5, 13], [9, 9], [10, 15], [-4.8, 1], [5, -1]]) { const p = pt(u, v); d.kit.cyl(.45, .45, .04, 12, wood, p[0], LOW + .75, -p[1]).cyl(.04, .04, .73, 6, black, p[0], LOW + .37, -p[1]).cyl(.24, .24, .03, 10, black, p[0], LOW + .02, -p[1]); for (const a of [.6, 2.7, 4.8]) { const q = pt(u + Math.cos(a) * .75, v + Math.sin(a) * .75); d.kit.cyl(.2, .2, .04, 8, gold, q[0], LOW + .45, -q[1]).cyl(.03, .03, .43, 5, black, q[0], LOW + .22, -q[1]); d.box(q[0] + Math.cos(a) * .18, q[1] + Math.sin(a) * .18, LOW + .5, .04, .36, .38, black, a); } } });
}

// the shaded face of every step, a centimetre in front of it
function risers(s, a0, a1, b0, b1, n) { const at = (p, q, t, z) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = t - .012 / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * z]; }; for (let i = 0; i < n; i++) s.panel(at(a1, b1, i / n, i / n), at(a0, b0, i / n, i / n), at(a0, b0, i / n, (i + .82) / n), at(a1, b1, i / n, (i + .82) / n), riser); }

// Cambie Street: two flights of stone steps that bend round the corner of the old school's terrace
function forecourt(s) {
  const c = [70, 14], line = (r, za, zb) => { const p = [[61.5, c[1] - r], [66, c[1] - r]]; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } p.push([c[0] + r, 18.5], [c[0] + r, 23]); return p.map(([u, v], i) => pt(u, v, za + (zb - za) * Math.min(1, Math.max(0, (i - 2) / 6)))); };
  const a = line(6.7, 38.68, 38.3), b = line(5.8, 39.1, 38.95), d = line(3.9, 39.12, 39), e = line(3, 39.6, 39.6), n = a.length, fly = (p, q, k) => { for (let i = 0; i < n - 1; i++) { s.steps(p[i], p[i + 1], q[i], q[i + 1], stair, { rise: (q[i][2] - p[i][2] + q[i + 1][2] - p[i + 1][2]) / 2 / k }); risers(s, p[i], p[i + 1], q[i], q[i + 1], k); } };
  for (let i = 0; i < n - 1; i++) s.ground([b[i], b[i + 1], d[i + 1], d[i]], stair); fly(a, b, 3); fly(d, e, 3);
  s.ground([pt(67.2, -4.9, LOW), pt(75.3, -4.9, LOW), pt(80, -4.9), pt(80, 6), pt(79.2, 10), ...a.slice(0, 6).reverse(), pt(61.5, 3.3, LOW), pt(67.2, 3.3, LOW)], paved); s.ground([a[5], pt(79.2, 10), pt(79, 14), pt(79, 18.5), pt(79, 23), a[10], a[9], a[8], a[7], a[6]], paved);
  s.ground([...e, pt(70.5, 23.4, 40), pt(66, 21.5, 40), pt(61.5, 19.3, 40)], paved); s.ground([pt(61.5, 19.3, 40), pt(66, 21.5, 40), pt(70.5, 23.4, 40), e[10], pt(73.2, 27, 39.8), pt(61.5, 27, 39.7)], paved); s.coping([pt(73, 23.1, 39.6), pt(79, 23.1, 38)], .55, .4, block, { sink: 1.6 });
  for (const [u, v] of [[63.5, 8.9], [68.5, 9.1], [74.6, 13], [74.6, 20]]) { const [x, y] = pt(u, v); s.kit.cyl(.3, .42, .6, 12, beige, x, 39.42, -y).cyl(.47, .47, .08, 12, beige, x, 39.75, -y).ball(.42, { c: '#3e5730', r: 1 }, x, 39.95, -y, 8); s.solid(out(box(u - .35, v - .35, u + .35, v + .35)), 39.9); }
}
// The terrace beside the old school stands on a wall 4 m above the parking lane, with the two garage doors that the mapped
// driveways lead to and a stair at its corner. Wall and levels are measured, the stair is mapped, doors and parapet are guesses.
function terrace(s, F) {
  const X = 409.6, S0 = -2608.4, N = -2592.2, d = [.894, .447], n = [-.447, .894], roller = { c: '#4d5557', r: .7 }, up = [406.4, -2588.4], down = [412.4, -2585.4], side = (p, k, z) => { const q = [p[0] + n[0] * k, p[1] + n[1] * k]; if (z) q.push(z); return q; }, top = 39.9;
  const west = [-2586.1, -2590, -2594, -2598, -2602].map((y) => [396.4, y]), a = side(up, -1.2, top), b = side(up, 1.2, top), edge = [[X, S0], [X, N], a.slice(0, 2)], north = [b.slice(0, 2), [404.4, -2586.7], [396.2, -2585.9], [396.2, -2583.4]];
  s.ground([pt(73, 23, 39.6), [X - .52, S0, 39.6], [X - .52, -2604.5, 39.8], pt(73.2, 27, 39.8)], paved);
  s.ground([pt(61.5, 27, 39.7), pt(73.2, 27, 39.8), [X - .52, -2604.5, 39.8], [X - .52, N, top], a, b, [404.4, -2587, top], ...west], paved);
  s.steps(side(down, -1.2), side(down, 1.2), a, b, stair, { rise: .15 });
  const g = frame(edge[0], edge[1]), doors = [8.9, 13.2].map((m) => [m - 1.8, m + 1.8]), foot = 34.8, cut = [0, 11.05, g.l]; doors.forEach(([u0, u1], i) => { F.hole(g, cut[i], foot, cut[i + 1], top, [u0, foot, u1, 38.5], .45, { wall: block, side: beige, pane: roller }); for (let z = 36.4; z < 38.4; z += .4) F.rect(g, u0, z, u1, z + .04, -.42, dark); });
  for (const line of [edge.slice(1), north]) for (let i = 0; i < line.length - 1; i++) { const f = frame(line[i], line[i + 1]); F.rect(f, 0, foot, f.l, top, 0, block); }
  // the parapet keeps people from the edge, and two sloping walls hold the stair
  const inner = [[X - .3, S0 + .1, top], [X - .3, N - .1, top], side(up, -1.38, top)], back = [side(up, 1.38, top), [404.4, -2586.9, top], [396.4, -2586.1, top], [396.4, -2583.5, top]]; s.coping(inner, .9, .58, block, { sink: .6 }).coping(back, .9, .38, block, { sink: 1.8 });
  for (const k of [-1.38, 1.38]) { const lo = side(down, k); s.coping([side(up, k, top), [...lo, s.height(lo)]], .9, .34, block, { sink: 4.4 }); }
  // the big old tree of the scan, in a round bed that people can sit on
  const x = 399.5, y = -2595.3, z = s.height([x, y]), bed = Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * 2.3, y + Math.sin(i * Math.PI / 6) * 2.3]); s.prism(bed, z - .6, z + .48, block, { solid: true, top: { c: '#4a5a34', r: 1 } }); s.tree(x, y, 18.8, 5.8);
}
// The walk in front of the schools: black posts with two bell lamps, green benches; and short links from the doors to the streets
function walk(s) {
  s.ground([pt(-2.1, 24.4, LOW), pt(2.9, 24.4, LOW), pt(3.4, 28), pt(-2.6, 28)], paved); s.ground([pt(-8.5, -34.7, UP), pt(-8.5, -37.6), pt(8.5, -37.6), pt(8.5, -34.7, UP)], paved); s.ground([pt(-58.5, -4.3, LOW), pt(-58.5, 3, LOW), pt(-61.5, 3), pt(-61.5, -4.3)], paved); s.ledges(block, FOOT);
  for (const u of [-55, -36, -18, 8, 24, 45, 58]) { const v = 32.6, [x, y] = pt(u, v), z = s.height([x, y]); s.kit.cyl(.11, .09, .5, 8, black, x, z + .25, -y); s.rod([x, y, z], [x, y, z + 3.7], .055, black, 6); s.solid(out(box(u - .1, v - .1, u + .1, v + .1)), z + 3.7); for (const e of [-1, 1]) { const q = (d, h) => [...pt(u + e * d, v), z + h]; s.rod(q(0, 3), q(.35, 3.75), .03, black, 4).rod(q(.35, 3.75), q(.8, 3.75), .03, black, 4).rod(q(.8, 3.75), q(.9, 3.45), .03, black, 4); const p = q(.9, 3.3); s.kit.cyl(.27, .08, .26, 10, bell, p[0], p[2], -p[1]); } s.lamp(x, y, z + 3.3, 3.3, { reach: 11, power: .8 }); }
  for (const u of [-14, 12, 29, 47]) { const v = 30.4, at_ = (a, b, h) => { const p = pt(u + a, v + b); return [p[0], p[1], s.height(pt(u, v)) + h]; }; for (let i = 0; i < 4; i++) { const p = at_(0, .1 + i * .11, .44); s.box(...p, 1.8, .08, .035, wood, A); } for (let i = 0; i < 3; i++) { const p = at_(0, .04 - i * .03, .58 + i * .13); s.box(...p, 1.8, .035, .09, wood, A); } for (const a of [-.75, .75]) s.rod(at_(a, .05, 0), at_(a, .05, .5), .03, black, 4).rod(at_(a, .45, 0), at_(a, .45, .45), .03, black, 4).rod(at_(a, .05, .45), at_(a, -.04, .95), .025, black, 4); s.solid(out(box(u - .9, v - .05, u + .9, v + .5)), s.height(pt(u, v)) + .8); }
}
