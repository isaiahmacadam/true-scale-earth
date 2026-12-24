// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Beatty Street side of the drill hall: two long wings of two storeys, and between them the gatehouse with its two round towers,
// the arched door for the troops, two eight-sided chimneys and the fire escape.
// Measured: outline, towers, roofs, parapets and chimneys in the laser scan, every window, belt and landing in photos with solved cameras.
// Estimated: the windows at the sides of the gatehouse over the roof, what stands on the roofs, the shield over the door (a plain one of our own), what is lit at night.
// 3D made with: Claude Opus 5.6
import { rnd } from '../../../src/world/front.js';
import { fill, mould, octagon, segment, taper, wall } from '../../../src/world/gothic.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { raise } from '../../../src/world/flags.js';
import { NO, band, battlement, belt, black, blocks, door, dunsmuir, face, foot, holeOf, iron, leafed, make, paint, park, pt, rough, round, shade, smooth, stone, street, tar, win } from './drill-hall-parts.js';

export const LOW = 18.6, ROOF = 27.9, END = 27.175, SIDE = 7.845, FRONT = 16.65, HALL = 8.78;      // under the ground, the wings' roof; half the length of the wings and of the gatehouse; v of the front, v where the hall begins
const TOWER = 4.975, R = 2.87, BACK = 16.2, TOP = 30.55, DECK = 31.35, half = Math.PI / 2 * R, look = 48.5 / 180 * Math.PI * R;
const AT = [8.97, 10.65, 13.65, 15.35, 18.56, 20.3, 23.47, 25.2];
const sill = [[0, 28.66], [.07, 28.7], [.13, 28.8], [.13, 28.9], [0, 28.95]];

function wing(F, s, side) {      // side: 1 towards the park, -1 towards Dunsmuir Street
  const f = street(FRONT), [a, b] = side > 0 ? [SIDE, END] : [-END, -SIDE], e = side > 0 ? park(-END) : dunsmuir(END), [c, d] = side > 0 ? [-FRONT, -HALL] : [HALL, FRONT], list = AT.flatMap((u, i) => [{ m: side * u, w: .97, lo: 24.44, hi: 26.6, low: .13 }, { m: side * u, w: .97, lo: 20.46, hi: 22.7, low: .14, k: side > 0 && i < 2 ? 'd' : 'b' }]);
  face(F, f, a, b, LOW, 27.48, list); face(F, e, c, d, LOW, 27.48, [{ m: side > 0 ? -9.35 : 9.35, w: .82, lo: 24.44, hi: 26.55 }]);
  for (const [g, p, q, n] of [[f, a, b, 1], [e, c, d, 5]]) { const P = p === -END || p === -FRONT ? .07 : 0, Q = q === END || q === FRONT ? .07 : 0; foot(F, g, p - P * 1.4, q + Q * 1.4, LOW, { seed: n + side }); belt(F, g, p, q, 24.08, 24.42, { seed: n * 3 + side }); battlement(F, g, p - P, q + Q, 27.48, { roofAt: ROOF, seed: n * 7 + side, first: g === f && side < 0 ? 0 : g === f ? .46 : side < 0 ? .05 : 0 }); }
  F.flat([[a, 8.6], [b, 8.6], [b, FRONT - .3], [a, FRONT - .3]].map(([x, v]) => pt(-x, v, ROOF)), tar);
}

// the gatehouse: from the ground to the third storey, seen from the street
function gate(F, s) {
  const f = street(BACK), T = [round(-TOWER, 16.58, R), round(TOWER, 16.58, R)], w = TOWER - R;
  for (const [i, t] of T.entries()) {
    const list = [-look, 0, look].flatMap((m) => [{ m, w: 1.1, lo: 20.46, hi: 22.66, k: 'b' }, { m, w: 1.1, lo: 24.44, hi: 26.57 }, { m, w: .92, lo: 28.97, hi: 30.47, k: 'x' }]);
    face(F, t, -half, half, LOW, TOP, list); foot(F, t, -half, half, LOW, { seed: 11 + i }); belt(F, t, -half, half, 24.08, 24.42, { seed: 21 + i }); belt(F, t, -half, half, 27.47, 27.75, { seed: 31 + i, out: .07 }); band(F, t, -half, half, sill, smooth); battlement(F, t, -half, half, TOP, { high: 1.27, tooth: .56, wide: .72, gap: .4, first: .28, roofAt: DECK, seed: 41 + i });
  }
  const o = segment(0, 1.7, LOW, 21.95, .75, 6), rise = 22.7; wall(F, f, -w, w, LOW, rise, [[o, 0]], stone); wall(F, f, -w, w, rise, 27.99, [.9, -.9].map((m) => [holeOf({ m, w: 1.04, lo: 24.46, hi: 26.57 }), 0]), paint); face(F, f, -w, w, 27.99, TOP, [.9, -.9].map((m) => ({ m, w: .88, lo: 28.99, hi: 30.47, k: 'x' }))); for (const m of [.9, -.9]) win(F, f, { m, w: 1.04, lo: 24.46, hi: 26.57, k: 'x' });
  belt(F, f, -w, w, 24.08, 24.42, { seed: 51 }); belt(F, f, -w, w, 27.47, 27.75, { seed: 52, out: .07 }); band(F, f, -w, w, sill, smooth); battlement(F, f, -w, w, TOP, { high: 1.27, tooth: .62, wide: .72, gap: .46, first: .15, roofAt: DECK, seed: 53 });
  for (const [g, x] of [[park(w), -16.58], [dunsmuir(-w), BACK]]) F.rect(g, x, LOW, x + 16.58 - BACK, TOP, 0, paint).rect(g, x, TOP, x + 16.58 - BACK, TOP + 1.27, 0, stone);      // where the towers meet the wall between them
  gateway(F, s, f, o, w); if (!F.far) sign(F, f);
}
function gateway(F, s, f, o, w) {
  const e = -.62; mould(F, f, o, [[0, 0], [0, e]], stone); if (F.far) return fill(F, f, o, e, leafed);
  // rough blocks beside the arch, and the ring of long stones over it
  for (const m of [-1, 1]) blocks(F, f, m < 0 ? -w : 1.71, m < 0 ? -1.71 : w, LOW, 21.9, 0, .47, 1.4, .1, 60 + m); const n = 11, q = Math.asin(1.7 / o.R) * 1.0, at = (a, r) => [Math.sin(a) * r, rise(o) + Math.cos(a) * r];
  for (let i = 0; i < n; i++) { const a = -q + 2 * q * i / n + .008, b = -q + 2 * q * (i + 1) / n - .008, r = o.R + .6 + .05 * rnd(i, 3); F.shape(f, [at(a, o.R), at((a + b) / 2, o.R), at(b, o.R), at(b, r), at(a, r)], 0, .07 + .04 * rnd(i, 9), rough); }
  // the door: boards, a small door in the right half, four panes in the head
  fill(F, f, o, e, door); const top = (x) => rise(o) + Math.sqrt(o.R ** 2 - x * x) - .09; for (const [a, b] of [[-1.56, -.86], [-.76, -.07], [.07, .76], [.86, 1.56]]) F.shape(f, [[a, 21.52], [b, 21.52], [b, top(b)], [(a + b) / 2, top((a + b) / 2)], [a, top(a)]], e, e + .015, { c: '#4b463a', r: .2, glow: .1 });
  F.block(f, -1.7, 21.36, 1.7, 21.48, e, e + .06, leafed, NO); F.bar(f, -.045, LOW, .045, 22.68, e, e + .05, leafed); F.fine(() => { for (let x = -1.62; x < 1.66; x += .162) if (Math.abs(x) > .06) F.rect(f, x - .008, LOW, x + .008, 21.36, e + .012, { c: '#093a22', r: .7 }); for (const [a, b, c, d] of [[.5, 19.35, .56, 21.2], [1.4, 19.35, 1.46, 21.2], [.5, 21.14, 1.46, 21.2]]) F.block(f, a, b, c, d, e, e + .03, leafed, NO); letters(F, f, '620', -.06, 21.12, .16, e + .055, { c: '#c4a552', r: .4, m: .3 }); F.block(f, -.72, 20.7, -.12, 21.1, e, e + .035, { c: '#e6e6e2', r: .7 }, NO); letters(F, f, 'NO', -.5, 20.93, .1, e + .04, black); letters(F, f, 'TRESPASSING', -.42 - textWidth('TRESPASSING', .07) / 2, 20.78, .07, e + .04, black); F.block(f, -1.12, 20.68, -.78, 21.12, e, e + .035, { c: '#8f9a9c', r: .5 }, NO); F.block(f, .6, 20.02, .72, 20.62, e, e + .05, { c: '#b99a4a', r: .4, m: .4 }, NO); });
  // the lamp over the arch
  F.block(f, -.24, 23.6, .24, 23.86, .05, .4, black).block(f, -.16, 23.36, .16, 23.5, .05, .3, black).rect(f, -.2, 23.63, .2, 23.8, .405, { c: '#e8dcc0', r: .3, glow: .8 });
}
const rise = (o) => o.spring + o.h - o.R;
function sign(F, f) {
  F.fine(() => { F.block(f, -1.28, 28.38, 1.28, 28.44, 0, .05, smooth, NO); for (const x of [-1.28, 1.22]) F.block(f, x, 27.8, x + .06, 28.38, 0, .05, smooth, NO); const h = .29, a = textWidth('DRILL', h), b = textWidth('HALL', h), x = -(a + b + .22) / 2, ink = { c: '#1e1d1a', r: .8 }; letters(F, f, 'DRILL', x, 27.95, h, .015, ink); F.rect(f, x + a + .085, 27.95, x + a + .135, 28, .015, ink); letters(F, f, 'HALL', x + a + .22, 27.95, h, .015, ink);
    F.shape(f, Array.from({ length: 14 }, (_, i) => { const a = i / 7 * Math.PI; return [Math.sin(a) * .2, 27.1 + Math.cos(a) * .29]; }), 0, .06, smooth); F.shape(f, [[-.11, 27.2], [-.11, 27.06], [0, 26.94], [.11, 27.06], [.11, 27.2]], .06, .09, stone); F.shape(f, [[-.1, 27.38], [.1, 27.38], [.14, 27.5], [0, 27.45], [-.14, 27.5]], 0, .07, smooth); });
}

// what shows of the gatehouse over the wings' roof
function upper(F, s) {
  for (const [f, a, b, i] of [[dunsmuir(SIDE), 7.75, 16.58, 0], [park(-SIDE), -16.58, -7.75, 1]]) { const m = i ? -1 : 1; face(F, f, a, b, 27.7, TOP, [9.3, 10.7].map((v) => ({ m: m * v, w: .82, lo: 29.1, hi: 30.4, k: 'x' }))); battlement(F, f, a, b, TOP, { high: 1.27, tooth: .56, roofAt: DECK, first: i ? 1.1 : .1, seed: 71 + i, last: false }); }
  const back = (x, z, d = 0) => pt(x, 7.75 - d, z); F.rect(back, -SIDE, 28.4, SIDE, 31.6, 0, paint); F.block(back, -SIDE, 31.6, SIDE, 32.32, -.5, .06, rough, { back: true }); blocks(F, back, -SIDE, SIDE, 31.62, 32.3, .06, .34, .9, .07, 81); F.rect(street(8.25), -SIDE, DECK, SIDE, 31.6, 0, stone);
  const arc = (c) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * Math.PI, r = R - .3; return pt(c - r * Math.sin(a), 16.58 + r * Math.cos(a), DECK); }); F.flat([pt(-SIDE + .2, 8.1, DECK), pt(SIDE - .2, 8.1, DECK), ...arc(TOWER), pt(TOWER - R, BACK - .3, DECK), pt(-TOWER + R, BACK - .3, DECK), ...arc(-TOWER)], tar);
  // eight-sided chimneys: painted, rough where they pass the parapet, with a rough cap that gets thinner
  for (const m of [-1, 1]) { const c = pt(m * 7.76, 13.4), h = .93, T = (z0, h0, z1, h1, st) => taper(F, c, [[z0, h0], [z1, h1]], st), ring = (z, k, t) => F.cornice(octagon(c, k), F.far ? [[0, z], [.09, z + t / 2], [0, z + t]] : [[0, z], [.05, z + .02], [.1, z + t * .5], [.1, z + t * .8], [0, z + t]], smooth); T(27.7, h, TOP - .05, h, paint); T(TOP - .05, h + .04, 32.42, h + .04, F.far ? stone : rough); T(32.42, h + .04, 32.48, h, smooth); T(32.48, h, 34.28, h, paint); ring(34.24, h - .02, .2); T(34.4, h, 34.78, h, stone); ring(34.74, h - .02, .16); T(34.88, h - .02, 35.16, h - .1, stone); T(35.16, h - .1, 35.45, h - .19, stone); F.flat(octagon(c, h - .19).map((p) => [...p, 35.45]), shade);
    if (!F.far) { const q = octagon(c, h + .04); q.forEach((a, i) => { const b = q[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = (x, z, d = 0) => [a[0] + (b[0] - a[0]) * x / l + (b[1] - a[1]) / l * d, a[1] + (b[1] - a[1]) * x / l - (b[0] - a[0]) / l * d, z]; blocks(F, g, 0, l, TOP, 32.4, 0, .46, 1, .08, 90 + i); }); F.fine(() => { s.kit.cyl(.17, .2, .5, 10, { c: '#6f5a4a', r: .8 }, c[0], 35.65, -c[1]); s.kit.cyl(.21, .21, .06, 10, { c: '#4b4038', r: .8 }, c[0], 35.92, -c[1]); }); } }
}

// The fire escape: a long landing at the first floor, a flight up to a second landing, another one back to a third at the parapet
function escape(F, s) {
  if (F.far) return; const f = street(FRONT), out = 1.25, bar = (a, b, r = .022) => s.rod(f(...a), f(...b), r, iron, 4), grate = { c: '#26282a', r: .7, m: .2 };
  F.fine(() => {
    const deck = (a, b, z, c = .04) => { F.block(f, a, z - .05, b, z, c, out, grate, { back: true }); for (const d of [c, out]) bar([a, z - .06, d], [b, z - .06, d], .045); }, rail = (p) => { for (const h of [.35, .7, 1.05]) for (let i = 0; i < p.length - 1; i++) bar([p[i][0], p[i][1] + h, p[i][2]], [p[i + 1][0], p[i + 1][1] + h, p[i + 1][2]]); for (const q of p) bar(q, [q[0], q[1] + 1.05, q[2]], .026); };
    const flight = (x0, z0, x1, z1, d0, d1) => { const n = Math.round((z1 - z0) / .21), l = Math.sign(x1 - x0); for (const d of [d0, d1]) { bar([x0, z0, d], [x1, z1, d], .05); for (const h of [.5, 1]) bar([x0, z0 + h, d], [x1, z1 + h, d]); for (const t of [0, .33, .67, 1]) bar([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, d], [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t + 1, d]); } for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; F.block(f, x - .12, z - .03, x + .12, z, d0, d1, grate, { back: true }); } };
    deck(7.75, 12.2, 24.12); rail([[7.75, 24.12, .9], [7.75, 24.12, out], [9.1, 24.12, out]]); rail([[10.2, 24.12, out], [11.2, 24.12, out], [12.2, 24.12, out], [12.2, 24.12, .05]]); flight(9.35, 24.12, 11.3, 26.37, .68, 1.2);
    deck(11.3, 13.5, 26.37); rail([[12.1, 26.37, out], [13.5, 26.37, out], [13.5, 26.37, .05]]); flight(12.05, 26.37, 10.06, 28.48, .08, .6); deck(8.42, 10.06, 28.48); rail([[10.06, 28.48, .7], [10.06, 28.48, out], [9.2, 28.48, out], [8.42, 28.48, out], [8.42, 28.48, .05]]);
    for (const x of [8.6, 10]) bar([x, 24.12, out], [x, 28.44, out], .035); for (const [x, z] of [[8.5, 24.06], [10.1, 24.06], [11.95, 24.06], [11.6, 26.3], [13.2, 26.3]]) { bar([x, z, out], [x, z - 1.15, .04], .035); bar([x, z, .04], [x, z - 1.2, .04], .035); } for (const d of [.25, .7]) bar([7.9, 24, d + .4], [7.9, 23.1, d + .4], .025); for (const z of [23.2, 23.45, 23.7]) bar([7.9, z, .65], [7.9, z, 1.1], .02); bar([7.7, 23.15, 1.1], [11, 23.45, 1.1], .03);
    F.quad(f(7.8, 24.3, out + .03), f(9.05, 24.25, out + .03), f(9.05, 24.95, out + .03), f(7.8, 25.05, out + .03), { c: '#7d7352', r: .95 });
  });
}

export function base(s) {
  s.solid([[-END, HALL], [END, HALL], [END, FRONT], [-END, FRONT]].map((p) => pt(...p)), 28.95); s.solid([[-SIDE, 7.75], [SIDE, 7.75], [SIDE, 16.58], [-SIDE, 16.58]].map((p) => pt(...p)), 32.3); for (const m of [-1, 1]) s.solid(Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return pt(m * TOWER + R * Math.sin(a), 16.58 + R * Math.cos(a)); }), 32.3);
  raise(s, 'canada', street(BACK)(0, 29.1, .25), 7.7, { long: 2.4, solid: false }); s.lamp(...pt(0, BACK + .5), 19.3, 4.2, { reach: 9, power: .8, glow: false }); s.sparks([street(BACK)(0, 23.7, .5)], { c: '#ffdfae', size: .5, power: .7 });
}
export const parts = [make([...pt(0, 14, 26)], 17, (F, s) => { gate(F, s); upper(F, s); }), make([...pt(-17.5, 12, 24)], 14, (F, s) => { wing(F, s, 1); escape(F, s); }), make([...pt(17.5, 12, 24)], 14, (F, s) => wing(F, s, -1))];
