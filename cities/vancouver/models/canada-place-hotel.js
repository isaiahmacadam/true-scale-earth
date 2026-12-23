// The hotel at the street end of Canada Place and the entrance below it. Outlines from the federal LiDAR (2016); storeys, window rows, columns and
// glass were measured in photos whose place and direction were worked out from the masts of the sails (Rabich, June 2022, and Vellut, April 2011).
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, walls } from '../../../src/world/front.js';

const white = { c: '#dfe2e2', r: .42, finish: FINISH.panels }, plain = { c: '#e6e8e7', r: .42 }, shade = { c: '#a9afb1', r: .7, finish: FINISH.panels }, roof = { c: '#bfc1bd', r: .85 }, line = { c: '#aebfc6', r: .3, m: .35 }, dim = { c: '#6f8189', r: .35, m: .35 };
const lit = { c: '#5b523f', r: .08, m: .35, glow: .7 }, room = [lit, { c: '#5c8596', r: .08, m: .35 }, { c: '#527a8b', r: .08, m: .35 }, { c: '#688f9d', r: .08, m: .35 }];                        // windows in the white walls; which have the light on is a guess
const sky = [{ c: '#8d9c98', r: .08, m: .35, glow: .7 }, { c: '#86b3c4', r: .06, m: .5 }, { c: '#7dabbd', r: .06, m: .5 }, { c: '#90bccb', r: .06, m: .5 }], blue = [{ c: '#6d8488', r: .08, m: .35, glow: .7 }, { c: '#4a83a6', r: .06, m: .5 }, { c: '#42799c', r: .06, m: .5 }], night = [lit, { c: '#27343a', r: .06, m: .45 }, { c: '#2d3b42', r: .06, m: .45 }, { c: '#222d33', r: .06, m: .45 }];
const black = { c: '#20262a', r: .3, m: .3 }, shutter = { c: '#7d868a', r: .6, finish: FINISH.ribs }, red = { c: '#c81f2d', r: .5, glow: .35 }, snow = { c: '#f3f3f1', r: .5, glow: .35 }, rail = { c: '#dfe2e1', r: .4 }, dome = { c: '#39474e', r: .25, m: .4 }, rib = { c: '#1f282d', r: .4, m: .4 };

// The hotel's own directions: u along the side to the east basin, towards the harbour; v from there across to the plaza
export const W = (u, v) => [584 + u * .8824 - v * .4706, 339 + u * .4706 + v * .8824];
const ring = (u, v, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const g = (from + (to - from) * i / n) * Math.PI / 180; return [u + Math.cos(g) * r, v + Math.sin(g) * r]; }), at = (p) => p.map(([u, v]) => W(u, v)), wall = (a, b) => frame(W(...a), W(...b));

const FLOOR = 3.2, BASE = 43.5, STEP = 51.3, TOP = 24.9, QUAY = 4.2, DECK = 16.4;

export function hotel(s) {
  const f = new Front(s); s.solid(at([[-26.9, 70.8], [-26.9, 65.8], [10, 65.8], [48, 70.8], [48, 8], [2, 8]]), BASE, false); base(f, s); steps(f); tower(f); street(f, s); f.done(); crown(s);
}

// a white wall with rows of windows in pairs, as on the tower; on a curve one long window for each side
function rooms(f, w, z0, z1, id, { curve = false } = {}) {
  const n = Math.max(1, Math.round((z1 - z0) / FLOOR)), h = (z1 - z0) / n, rows = Array.from({ length: n }, (_, k) => [z0 + k * h + .85, z0 + k * h + 2.55]);
  if (curve) return f.grid(w, 0, w.l, z0, z1, [w.l / 2], rows, { wall: plain, panes: room, w: w.l - .5, deep: .16, lit: .24, id });
  const m = Math.max(1, Math.round(w.l / 4.3)), b = w.l / m; f.grid(w, 0, w.l, z0, z1, Array.from({ length: m }, (_, i) => (i + .5) * b), rows, { wall: plain, panes: room, w: 3.2, deep: .22, lit: .24, id });
  for (let i = 0; i < m; i++) f.bar(w, (i + .5) * b - .06, z0 + .6, (i + .5) * b + .06, z1 - .5, -.21, -.02, line);
}
const sheet = (f, w, z0, z1, list, id, o = {}) => f.glazing(w, 0, w.l, z0, z1, { bay: 1.75, floor: 1.6, list, lit: .07, id, line: list === night ? dim : line, w: .045, d: 0, out: .05, ...o });

function tower(f) {
  // the outline from the corner over the basin round the harbour end and back along the street, and what each side is made of
  const nose = (u, r = 9) => ring(u, 20.7, r, -90, 90, 8), T = [[1.8, 6.7], [5, 11.7], ...nose(51), [31, 29.7], [15, 46], [-11, 41], [-17, 35], [-15, 25], [-3.6, 9]], n = T.length, side = (i) => i === 0 || i === n - 1 || i === n - 2 ? sky : i === n - 5 || i === n - 4 ? night : null;
  walls(at(T)).forEach((w, i) => {
    const g = side(i), curve = i > 1 && i < 10;
    if (g) return sheet(f, w, i === 0 ? 73.5 : BASE, 95.6, g, 40 + i);
    if (i === n - 3) { const a = 3.4, b = w.l - 3.4; rooms(f, part(w, 0, a), BASE, 95.6, 60, { curve: true }); rooms(f, part(w, b, w.l), BASE, 95.6, 61, { curve: true }); return sheet(f, part(w, a, b), BASE, 95.6, night, 62); }
    rooms(f, w, STEP - .1, 90.9, i, { curve }); sheet(f, w, 90.9, 95.6, blue, i, { floor: 1.55, bay: 2.1 });
  });
  const top = at(T); f.flat(top.map((p) => [...p, 94.6]), roof).parapet(top, 94.6, 95.6, plain, shade);
  // the block of dark glass in front of the white wall, with a slanting end
  const D = [[-3.6, 9], [1.8, 6.7], [24, 6.7], [26.9, 12.3], [5, 12.3]]; [[1, night], [2, sky]].forEach(([i, g]) => sheet(f, wall(D[i], D[i + 1]), STEP - .1, 73.5, g, 80 + i)); f.flat(at(D.slice(1)).map((p) => [...p, 73.5]), roof);
  // the harbour end steps down in rounded terraces
  for (const [u, z] of [[55.6, 71.2], [59.4, 57.4]]) { const p = [[44, 11.65], ...nose(u, 9.05), [44, 29.75]], q = at(p); walls(q).slice(0, -1).forEach((w, i) => rooms(f, w, STEP - .1, z, 90 + i + u, { curve: i > 0 && i < 9 })); f.flat(q.map((c) => [...c, z - .8]), roof).parapet(q, z - .8, z, plain, plain, { skip: [q.length - 1] }); }
}
// a stretch of a wall as a wall of its own
const part = (w, a, b) => { const g = (u, z, d) => w(u + a, z, d); g.l = b - a; g.a = w.a; return g; };

// The storey between the base and the tower: dark ribbons to the street side, a sheet of pale glass to the basin, a round glass end
function steps(f) {
  const P = [[6, 3.4], [26.9, 3.4], [26.9, 0], [59, 0], ...ring(61, 17.5, 15.5, -50, 60, 8), [47, 70.6], [-11, 70.6], [-11.5, 40], [-3, 9]], q = at(P), n = P.length;
  walls(q).forEach((w, i) => { if (i === 0 || i === n - 2 || i === n - 1) sheet(f, w, BASE, STEP, night, 120 + i); else if (i === n - 3) ribbon(f, w, BASE, STEP, [[44.8, 46.7], [48.6, 50.4]], 130); else if (i === 2) return; else sheet(f, w, i === 1 ? BASE : BASE - .1, STEP, sky, 120 + i, { bay: 2.9, floor: 1.95 }); });
  f.flat(q.map((p) => [...p, STEP - .5]), roof).parapet(q, STEP - .5, STEP, plain, shade);
  const c = at([[62, 1.5], ...ring(66, 18, 15, -52, 66, 8), [60, 32]]); walls(c).slice(0, -1).forEach((w, i) => sheet(f, w, BASE - .1, 47.6, sky, 140 + i, { bay: 2.9, floor: 2 })); f.flat(c.map((p) => [...p, 47.2]), roof).parapet(c, 47.2, 47.6, plain, plain, { skip: [c.length - 1] });
}
// a wall of white panels with long windows, the glass set back
function ribbon(f, w, z0, z1, rows, id, u0 = 0, u1 = w.l) {
  let z = z0; for (const [a, b] of rows) { f.rect(w, u0, z, u1, a, 0, white).quad(w(u0, a, 0), w(u1, a, 0), w(u1, a, -.25), w(u0, a, -.25), plain).quad(w(u0, b, -.25), w(u1, b, -.25), w(u1, b, 0), w(u0, b, 0), plain); f.glazing(w, u0, u1, a, b, { bay: 1.9, floor: 9, list: night, lit: .12, id: id + a, line: dim, w: .05, d: -.25, out: -.18 }); for (const [u, e] of [[u0, u0 + .01], [u1 - .01, u1]]) f.block(w, u, a, e, b, -.25, 0, plain); z = b; }
  return f.rect(w, u0, z, u1, z1, 0, white);
}

// The base: white panels with ribbon windows, on the basin side a sheet of glass, all of it carried by columns
function base(f, s) {
  const drum = ring(72, 19, 12, -62, 75, 10), P = [[0, 0], [66.5, 0], [66.5, 8.4], ...drum, [48, 70.8], [-27.5, 70.8], [-27.5, 37], [-25.5, 25], [-14, 8.5], [-6.5, 7]], q = at(P), n = P.length, side = walls(q), U = 28.3;
    // to the basin
  const e = side[0], J = 26.9; let z = U;
  const squares = Array.from({ length: 4 }, (_, i) => 5.1 + i * 5.85); f.grid(e, 0, J, U, 35.8, squares.concat(24.9 + 1).slice(0, 4), [[30.4, 33.7]], { wall: white, panes: night, w: 4.4, deep: .22, lit: .2, id: 7 }); for (const m of squares) for (const d of [-1.1, 0, 1.1]) f.bar(e, m + d - .05, 30.4, m + d + .05, 33.7, -.22, -.08, line);
  ribbon(f, e, 35.8, BASE, [[35.9, 37.9], [39.4, 41.5]], 11, 0, J); z = STEP; f.glazing(e, J, 59, 29.4, z, { bay: 2.9, floor: 1.95, list: sky, lit: .05, id: 13, line, w: .045, d: .03, out: .08 }).glazing(e, 59, 66.5, 29.4, BASE, { bay: 2.5, floor: 1.95, list: sky, lit: .05, id: 14, line, w: .045, d: .03, out: .08 }).rect(e, J, U, 66.5, 29.4, .03, plain).block(e, J - .06, 29.4, J, z, -.2, .08, line).rect(side[1], 0, U, side[1].l, BASE, 0, white);
  // the round end on its own columns, with a glass room below
  drum.slice(1).forEach((_, i) => { const w = side[3 + i]; f.rect(w, 0, 36.2, w.l, 37.6, 0, plain).rect(w, 0, 39.3, w.l, 40.4, 0, plain).rect(w, 0, 42.1, w.l, BASE + .4, 0, plain); for (const a of [37.6, 40.4]) { const b = a + 1.7; f.glazing(w, 0, w.l, a, b, { bay: 1.4, floor: 9, list: sky, lit: .15, id: 150 + i + a, line, w: .04, d: -.12, out: -.05 }).quad(w(0, a, 0), w(w.l, a, 0), w(w.l, a, -.12), w(0, a, -.12), plain).quad(w(0, b, -.12), w(w.l, b, -.12), w(w.l, b, 0), w(0, b, 0), plain); } });
  const under = at(drum); f.flat([...under, W(66.5, 30)].map((p) => [...p, 36.2]), shade, false); const lounge = at(ring(70, 19, 9.6, -80, 88, 9)); walls(lounge).slice(0, -1).forEach((w, i) => f.glazing(w, 0, w.l, TOP, 36.2, { bay: 1.5, floor: 3.75, list: sky, lit: .4, id: 170 + i, line, w: .06, d: 0, out: .06 })); for (const [u, v] of ring(72, 19, 11, -55, 65, 4)) s.rod([...W(u, v), TOP], [...W(u, v), 36.2], .5, plain, 12);
  // to the harbour, over the sails: not seen in a photo from close by, so kept quiet
  ribbon(f, side[3 + drum.length - 1], TOP, BASE, [[35.9, 37.9], [39.4, 41.5]], 21);
  f.flat(q.map((p) => [...p, BASE]), roof).parapet(q, BASE, BASE + .4, plain, plain, { skip: [0] });
  // below it: open decks between the columns, the wall set back in the shade
  const back = wall([0, 8.04], [68.6, 8.04]), wide = 66.5, open = [[QUAY, 9.4], [10.6, 15.4], [DECK, 21.7], [TOP - 2, U]]; f.rect(back, 0, QUAY, back.l, U, 0, shade).flat(at([[0, 0], [wide, 0], [wide, 8.04], [0, 8.04]]).map((p) => [...p, U]), shade, false);
  for (const [a, b] of [[9.4, 10.6], [15.4, DECK], [21.7, 22.9]]) f.rect(e, 0, a, wide, b, 0, plain).flat(at([[0, 0], [wide, 0], [wide, 8.04], [0, 8.04]]).map((p) => [...p, a]), shade, false).flat(at([[0, 0], [wide, 0], [wide, 8.04], [0, 8.04]]).map((p) => [...p, b]), roof);
  for (const [k, [a, b]] of open.entries()) for (let i = 0; i < 9; i++) { const u = 2 + i * 7.1 + (k * 3) % 5, h = Math.min(b, a + 3.1); if ((i * 7 + k * 5) % 4) { f.rect(back, u - .15, a, u + 4.75, h + .15, .04, plain); (i + k) % 3 ? f.glazing(back, u, u + 4.6, a, h, { bay: 1.5, floor: 9, list: night, lit: .3, id: 190 + i * 9 + k, line, w: .05, d: .07, out: .12 }) : f.rect(back, u, a, u + 4.6, h, .07, shutter); }; }
  for (const x of [0, wide]) { const w = x ? wall([x, 0], [x, 8.04]) : wall([0, 8.04], [0, 0]); for (const [a, b] of [[9.4, 10.6], [15.4, DECK], [21.7, 22.9]]) f.rect(w, 0, a, w.l, b, 0, plain); if (!x) f.rect(w, 0, QUAY, 3, U, -.02, shade); }
  for (const h of [10.6, DECK, 22.9]) for (const d of [.55, 1.05]) f.bar(e, 0, h + d - .03, wide, h + d + .03, -.2, -.14, rail);
  for (const u of [1.4, 12.9, 24.4, 35.9, 47.4, 58.9, 65.9]) { s.rod([...W(u, .75), QUAY], [...W(u, .75), 26.6], .55, plain, 12); s.box(...W(u, .75), 26.5, 1.7, 1.7, 1.8, plain, frame(W(0, 0), W(1, 0)).a); }
}

// The entrance side: a white wall with a screen, dark glass, round white turrets; on the plaza side tall columns under the overhang
function street(f, s) {
  const LOW = 27.4, w = wall([-27.5, 70.8], [-27.5, 37]), cols = [23.4, 26.3, 29.2, 32.1];
  f.rect(w, 0, LOW, 22, 37.8, 0, white).rect(w, 0, 40.4, 22, BASE, 0, white).rect(w, 5, 20, 22, LOW, 0, white); f.glazing(w, .3, 22, 37.8, 40.4, { bay: 2.4, floor: 9, list: blue, lit: .1, id: 31, line: plain, w: .06, d: -.2, out: -.1 }).rect(w, 0, 37.8, .3, 40.4, 0, plain).quad(w(.3, 37.8, 0), w(22, 37.8, 0), w(22, 37.8, -.2), w(.3, 37.8, -.2), plain).quad(w(.3, 40.4, -.2), w(22, 40.4, -.2), w(22, 40.4, 0), w(.3, 40.4, 0), plain);
  f.grid(w, 22, w.l, 20, BASE, cols.slice(0, 3), [[20.4, 24.2], [27.2, 31.4], [33.6, 36.6], [38.4, 40.6]], { wall: white, panes: night, w: 2.3, deep: .25, lit: .16, id: 33 }); f.glazing(w, 31, w.l, 20.2, 37.4, { bay: 1.4, floor: 1.9, list: night, lit: .1, id: 35, line: dim, w: .05, d: .03, out: .09 });
  // the screen, with the flag on it
  const [a, b, c, d] = [12.2, 20.6, 29.3, 35.2], m = (a + b) / 2, h = (c + d) / 2, leaf = [[0, -2], [.12, -1], [1.05, -1.12], [.92, -.72], [1.85, .05], [1.6, .2], [1.75, .85], [1.15, .72], [1, 1], [.5, .45], [.72, 1.55], [.38, 1.35], [0, 2.05]]; f.block(w, a - .25, c - .25, b + .25, d + .25, .02, .75, black).rect(w, a, c, b, d, .78, snow).rect(w, a, c, a + 2, d, .8, red).rect(w, b - 2, c, b, d, .8, red);
  f.shape(w, [...leaf, ...leaf.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [m + x, h + y * 1.05]), .78, .82, red);
  // the wall round the corner to the plaza: an overhang with two ribbons, a balcony and columns with wide heads
  const p = wall([48, 70.8], [-27.5, 70.8]), L = p.l, K = 58.5; f.rect(p, 0, LOW, L, 34.6, 0, white).rect(p, K, 34.6, L, 37.8, 0, white).rect(p, K, 40.4, L, BASE, 0, white).glazing(p, K, L - .3, 37.8, 40.4, { bay: 2.4, floor: 9, list: blue, lit: .1, id: 41, line: plain, w: .06, d: -.2, out: -.1 }).rect(p, L - .3, 37.8, L, 40.4, 0, plain).quad(p(K, 37.8, 0), p(L, 37.8, 0), p(L, 37.8, -.2), p(K, 37.8, -.2), plain).quad(p(K, 40.4, -.2), p(L, 40.4, -.2), p(L, 40.4, 0), p(K, 40.4, 0), plain);
  const o = at([[48, 74], [-10.5, 74], [-10.5, 70.8], [48, 70.8]]), W2 = [wall([48, 74], [-10.5, 74]), wall([-10.5, 74], [-10.5, 70.8]), wall([48, 70.8], [48, 74])]; for (const x of W2) ribbon(f, x, 34.6, BASE, [[36, 37.9], [39.6, 41.5]], 43); f.flat(o.map((q) => [...q, 34.6]), shade, false).flat(o.map((q) => [...q, BASE]), roof);
  const n = wall([10, 65.8], [-27.5, 65.8]), t = wall([-27.5, 70.8], [-27.5, 65.8]); f.rect(n, 0, DECK - 1, n.l, LOW, 0, shade).glazing(n, 12, n.l - 1, DECK, 20.2, { bay: 2, floor: 9, list: night, lit: .4, id: 47, line, w: .07, d: .03, out: .1 }).flat(at([[10, 65.8], [10, 70.8], [-27.5, 70.8], [-27.5, 65.8]]).map((q) => [...q, LOW]), shade, false);
  const g = at([[10, 65.8], [10, 70.4], [-24.5, 70.4], [-24.5, 65.8]]); f.prism(g, 20.4, 22.2, plain, roof, true); f.quad(t(0, LOW, 0), t(5, LOW, 0), t(5, LOW + .02, 0), t(0, LOW + .02, 0), plain);
  for (const u of [-26.2, -17.2, -8.2, .8, 9.2]) { const [x, y] = W(u, 70.2); column(s, x, y, DECK - .6, LOW); } s.rod([...W(10, 70.6), LOW], [...W(-27.3, 70.6), LOW], .55, plain, 10);
  // round turrets towards the street corner, stepping up to the tower, with dark glass between them
  const Q = [[-27.5, 37], [-25.5, 25], [-14, 8.5], [-6.5, 7], [0, 0]]; for (let i = 0; i < 4; i++) { const x = wall(Q[i], Q[i + 1]); f.glazing(x, 0, x.l, 20.4, BASE, { bay: 1.5, floor: 1.9, list: night, lit: .1, id: 50 + i, line: dim, w: .05, d: 0, out: .06 }); }
  for (const [u, v, r, z] of [[-25.2, 32.6, 4.3, 40.6], [-20.6, 17.6, 4.6, 44.6], [-7, 9, 4.6, 48.2]]) { const c = at(ring(u, v, r, 0, 345, 23)); walls(c).forEach((x, i) => { f.rect(x, 0, 20.3, x.l, z - 4.2, 0, white).rect(x, 0, z - 2, x.l, z, 0, white); if (i % 4 === 1) f.rect(x, 0, z - 4.2, x.l, z - 2, 0, plain); else f.rect(x, 0, z - 4.2, x.l, z - 2, 0, night[1 + i % 3]); }); f.flat(c.map((q) => [...q, 20.3]), plain, false).flat(c.map((q) => [...q, z - .5]), roof).parapet(c, z - .5, z, plain, plain, { t: .25 }); }
}

export function column(s, x, y, z0, z1) {
  const o = (r, z, n = 12) => { const q = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, z, -y - Math.sin(i / n * 6.2832) * r]); return [...q, q[0]]; };
  s.rod([x, y, z0], [x, y, z1 - 2.3], .72, plain, 14); s.kit.loft([o(.72, z1 - 2.4), o(1.1, z1 - 1.9), o(1.1, z1 - 1.5), o(.85, z1 - 1.2)], plain); s.box(x, y, z1 - 1.3, 1.9, 1.9, 1.3, plain, .49); s.solid([[x - .5, y - .5], [x + .5, y - .5], [x + .5, y + .5], [x - .5, y + .5]], z1);
}

// the ribbed glass dome and the small white fin on the roof
function crown(s) {
  const [X, Y] = W(8, 27), H = 9.2, prof = Array.from({ length: 9 }, (_, i) => { const g = i / 8 * Math.PI / 2, r = Math.max(.05, Math.cos(g) * H); return Array.from({ length: 33 }, (_, k) => [X + Math.cos(k / 16 * Math.PI) * r, 95 + Math.sin(g) * 4.6, -Y - Math.sin(k / 16 * Math.PI) * r]); });
  s.kit.loft(prof, dome); for (let k = 0; k < 32; k += 2) for (let i = 0; i < 8; i++) s.kit.rod(prof[i][k], prof[i + 1][k], .1, rib, 4);
  const [a, b, c] = [W(44, 14), W(53, 15), W(51.5, 15)]; for (const e of [-.25, .25]) s.raw([[...a, 94.6], [...b, 94.6], [...c, 103.6]].flatMap(([x, y, z]) => [x + e * .47, z, -(y - e * .88)]), plain);
}
