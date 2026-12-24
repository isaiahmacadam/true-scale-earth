// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What one sees through the glass of the restaurant at English Bay, and what stands outside on its patio and terrace: tables, chairs, sunshades,
// heaters, lamps like pebbles, the bar. Source: how the rooms are laid out and what is in them: photos on greenbuildingaudiotours.com, looked at only.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame, rnd } from '../../../src/world/front.js';

// u runs from the beach to the street, v along the building from south to north, both in metres
const A = [-1586.1, 224.4], N = [.1538, .9881], TURN = Math.atan2(-N[0], N[1]);
export const Z = { PATIO: 4.1, LAND: 4.42, UP: 7.4 }, V0 = 7.3, BAY = 1.56, p = (u, v, z) => [A[0] + u * N[1] + v * N[0], A[1] - u * N[0] + v * N[1], z], F = (a, b) => frame(p(...a), p(...b)), box = (u0, v0, u1, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)].map((q) => q.slice(0, 2)), flat = (s, f, a, b, z0, z1, st, d = 0) => s.panel(f(a, z0, d), f(b, z0, d), f(b, z1, d), f(a, z1, d), st);
const { PATIO, UP } = Z, RUN = (Math.PI / 2 - TURN) % Math.PI;
export const rooms = { floor: { c: '#7d4f2e', r: .6, glow: .12, finish: FINISH.pavers }, deck: { c: '#8f8b84', r: .9, finish: FINISH.slabs } };
const slats = { c: '#a8622f', r: .7, glow: .17, finish: FINISH.slats, run: RUN }, pale = { c: '#b87a42', r: .7, glow: .075, finish: FINISH.boards }, wood = { c: '#c4955c', r: .6, glow: .06 }, leather = { c: '#1d1c1e', r: .5 }, iron = { c: '#2a2d2f', r: .5, m: .4 }, alu = { c: '#5d666b', r: .5, m: .5 }, chrome = { c: '#c3c8c9', r: .3, m: .7 }, lamp = { c: '#fff0cf', r: .4, glow: 1 }, spot = { c: '#ffe2b0', r: .4, glow: 1 }, shelf = { c: '#ffc877', r: .5, glow: .8 }, ribbed = { c: '#7c8790', r: .4, m: .6, finish: FINISH.ribs }, cloth = [{ c: '#e2ab2b', r: .85 }, { c: '#cb952a', r: .85 }], blade = [{ c: '#7f8f3f', r: 1 }, { c: '#97a052', r: 1 }, { c: '#5f7732', r: 1 }], bottle = ['#4f6b3a', '#8a4b1f', '#c9b27a', '#35505a'].map((c) => ({ c, r: .2, glow: .5 }));
const put = (s, u, v, z, l, w, h, st, a = 0) => s.box(...p(u, v, z), l, w, h, st, TURN + a);

// one chair, looking along +u turned by a: seat, back and four thin legs
function chair(s, u, v, z, a, st) {
  const c = Math.cos(a), n = Math.sin(a), q = (d, e) => [u + d * c - e * n, v + d * n + e * c]; put(s, ...q(0, 0), z + .43, .44, .44, .04, st, a); put(s, ...q(-.21, 0), z + .47, .035, .42, .38, st, a); for (const [d, e] of [[-.19, -.19], [-.19, .19], [.19, -.19], [.19, .19]]) s.rod(p(...q(d, e), z), p(...q(d, e), z + .44), .016, st, 3, true);
}
// a table for four with its chairs, `w` along the building
function four(s, u, v, z, { top = wood, seat = leather, l = 1.1, w = .78, id = 0 } = {}) {
  put(s, u, v, z + .71, l, w, .045, top); s.rod(p(u, v, z), p(u, v, z + .71), .04, iron, 5, true); put(s, u, v, z, .5, .5, .03, iron); for (const [d, e] of [[-.27, 1], [.27, 1], [-.27, -1], [.27, -1]]) chair(s, u + d + (rnd(id, d, e) - .5) * .06, v + e * (w / 2 + .16 + rnd(id, e, d) * .12), z, -e * Math.PI / 2 + (rnd(d, id, e) - .5) * .25, seat);
}
// ceilings, the walls behind and the lamps can be seen from the path at night: they are always there
export function inside(s) {
  const up = [[2.7, V0], [10, V0], [10, 29.4], [6.5, 29.4], [6.5, 26], [2.7, 26]]; s.face(up.map((q) => p(...q, UP + .03)), rooms.floor); s.face(up.map((q) => p(...q, 10.1)), slats, false); s.face([[.45, 0], [6.9, 0], [6.9, 29.4], [4.85, 29.4], [4.85, 26], [.45, 26]].map((q) => p(...q, 6.98)), pale, false);
  const back = F([6.9, 29.4], [6.9, 0]), south = F([6.9, .3], [.45, .3]), core = F([7.2, 15.5], [7.2, 8.4]); flat(s, back, 0, back.l, PATIO, 6.98, pale); flat(s, south, 0, south.l, PATIO, 6.98, pale); s.prism(box(7.2, 8.4, 9.5, 10.6), UP, 10.1, pale); flat(s, F([9.5, 15.5], [9.5, 10.6]), 0, 4.9, UP, 10.1, pale); flat(s, F([9.55, 10.6], [9.55, 15.5]), 0, 4.9, UP, 10.1, pale);
  for (let i = 0; i < 6; i++) { const v = V0 + (i + .5) * 3.12; for (const u of [3.6, 6]) s.kit.box(.16, .02, .16, spot, ...((q) => [q[0], q[2], -q[1]])(p(u, v, 10.08))); s.rod(p(6.35, v + 1.5, UP), p(6.35, v + 1.5, 10.1), .07, iron, 6); } for (let i = 0; i < 8; i++) for (const u of [1.6, 4]) s.kit.box(.16, .02, .16, spot, ...((q) => [q[0], q[2], -q[1]])(p(u, 1.8 + i * 3.1, 6.96)));
  // smooth lamps like pebbles, hung at different heights over the stairs
  const hung = [[8.7, 18.6, 9.35, .24], [8.2, 19.3, 8.95, .34], [9, 19.8, 9.3, .36], [8.5, 20.5, 9.6, .22], [8.1, 20.9, 9.05, .2], [9.1, 21.2, 8.8, .3], [8.6, 21.7, 9.2, .22], [9.2, 18.9, 8.75, .2], [8, 18.3, 8.7, .22]]; for (const [u, v, z, r] of hung) { const [x, y] = p(u, v); s.kit.ball(r, lamp, x, z, -y, 10); s.rod([x, y, z], [x, y, 10.1], .008, iron, 3, true); }
  s.sparks(hung.map(([u, v, z]) => p(u, v, z)), { c: '#ffd89a', size: 1.3, power: .55 });
  // the long bar downstairs and the bottles of the one upstairs
  put(s, 5.2, 12, PATIO, .7, 8, 1.05, ribbed); put(s, 5.15, 12, PATIO + 1.05, .95, 8.3, .06, wood); put(s, 7.75, 13, UP, .6, 4.6, 1.05, pale); put(s, 7.75, 13, UP + 1.05, .75, 4.8, .05, iron); for (const [u, v0, l, z] of [[6.75, 8.5, 7, PATIO + 1.2], [9.4, 10.9, 4.3, UP + 1.2]]) { put(s, u + .1, v0 + l / 2, z, .03, l, 1.15, shelf); for (let k = 0; k < 3; k++) put(s, u, v0 + l / 2, z + k * .4, .22, l, .03, iron); }
}

// --- close by ---------------------------------------------------------------------------------------------------------
function upstairs(s) {
  for (let i = 0; i < 12; i++) four(s, 3.55, V0 + .85 + i * 1.53, UP + .03, { id: i });
  for (let i = 0; i < 8; i++) { const v = 8.6 + i * 1.9; put(s, 5.65, v, UP + .73, 1.15, .75, .05, wood); s.rod(p(5.65, v, UP), p(5.65, v, UP + .73), .05, iron, 5, true); for (const e of [-1, 1]) { put(s, 5.65, v + e * .62, UP + .03, 1.2, .42, .42, leather); } put(s, 5.65, v + .93, UP + .03, 1.25, .12, 1.05, leather); }
  // railing of wooden slats round the stairs, the way down, the desk at the door
  for (const [a, b] of [[[7.1, 16.6], [7.1, 22.4]], [[7.1, 16.6], [9.7, 16.6]]]) { for (let k = 0; k < 7; k++) s.rod(p(...a, UP + .16 + k * .14), p(...b, UP + .16 + k * .14), .028, pale, 4); s.rod(p(...a, UP + 1.12), p(...b, UP + 1.12), .04, iron, 4); for (let t = 0; t <= 4; t++) { const q = [0, 1].map((j) => a[j] + (b[j] - a[j]) * t / 4); s.rod(p(...q, UP), p(...q, UP + 1.12), .03, iron, 4); } }
  put(s, 8.4, 19.4, UP + .035, 2.2, 5, .01, leather); for (const u of [7.5, 9.4]) s.rod(p(u, 21.8, UP + .95), p(u, 18, UP + .05), .022, chrome, 5); put(s, 8.5, 23.4, UP, .6, 1.1, 1.1, pale); put(s, 8.5, 23.4, UP + 1.1, .7, 1.2, .05, iron);
}
function downstairs(s) {
  for (let i = 0; i < 12; i++) four(s, 1.45, 1.9 + i * 2, PATIO, { id: 20 + i }); for (const v of [2, 4.2, 6.4, 18, 20.2, 22.4, 24.6]) four(s, 4, v, PATIO, { id: v });
  for (let i = 0; i < 9; i++) { const v = 8.4 + i * .9; put(s, 4.35, v, PATIO + .74, .4, .4, .05, leather); put(s, 4.16, v, PATIO + .79, .035, .38, .3, leather); for (const [d, e] of [[-.16, -.16], [-.16, .16], [.16, -.16], [.16, .16]]) s.rod(p(4.35 + d, v + e, PATIO), p(4.35 + d, v + e, PATIO + .75), .016, leather, 3, true); }
  for (const [u, v0, l, z] of [[6.7, 8.5, 7, PATIO + 1.23], [9.35, 10.9, 4.3, UP + 1.23]]) for (let k = 0; k < l / .16; k++) for (let j = 0; j < 3; j++) if (rnd(k, j, l) > .15) put(s, u, v0 + .1 + k * .16, z + j * .4, .06, .06, .2 + rnd(k, j) * .12, bottle[(k * 5 + j * 3) % 4]);
}
// a square sunshade in two tones of yellow
function shade(s, u, v, z) {
  const t = [...p(u, v, z + 2.95)], r = 1.22; s.rod(p(u, v, z), t, .028, wood, 6); const q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => p(u + a * r, v + b * r, z + 2.3)); q.forEach((a, i) => { const b = q[(i + 1) % 4]; s.panel(a, b, t, t, cloth[i % 2]); s.panel(b, a, t, t, cloth[1]); s.panel([a[0], a[1], a[2] - .15], [b[0], b[1], b[2] - .15], b, a, cloth[1]); });
}
// a gas heater: a foot with the bottle in it, a pole, a wide hat of metal
const heater = (s, u, v, z) => { const [x, y] = p(u, v); s.rod([x, y, z], [x, y, z + .62], .16, chrome, 10); s.rod([x, y, z + .6], [x, y, z + 1.95], .035, chrome, 6); s.rod([x, y, z + 1.9], [x, y, z + 2.15], .1, iron, 8); s.kit.cyl(.03, .42, .12, 14, chrome, x, z + 2.22, -y); };
const LINE = [[-.3, -1.95], [8, -2.8], [16, -3.55], [22.6, -4.2]], out = (v) => { for (let i = 0; i < 3; i++) { const [a, u] = LINE[i], [b, w] = LINE[i + 1]; if (v <= b) return u + (w - u) * (v - a) / (b - a); } return -4.2; };
const SHADES = [[2.3, 2.6], [5.2, 2.9], [8, 2.6]], TABLES = [...Array.from({ length: 12 }, (_, i) => 1.2 + i * 1.85).flatMap((v) => [[-.95 - Math.max(0, 9 - v) * .02, v, PATIO], ...(v > 10 ? [[out(v) + 1.3, v + .3, PATIO]] : [])]), ...SHADES.flatMap(([u, v]) => [[u, v - 1.1, UP], [u, v + 1.1, UP]])];
// what one bumps into out there: the tables, and the wooden rail behind the grass
export function solids(s) {
  for (const [u, v, z] of TABLES) for (const [a, b] of [[.45, 0], [0, .6]]) s.rails.push(...p(u - a, v - b).slice(0, 2), ...p(u + a, v + b).slice(0, 2), z + .8, z - .3); for (let v = -.3; v < 22.2; v += 1.9) s.rails.push(...p(out(v) + .52, v).slice(0, 2), ...p(out(v + 1.9) + .52, v + 1.9).slice(0, 2), PATIO + .85, PATIO - .4);
}
function tables(s) {
  TABLES.forEach(([u, v, z], i) => four(s, u, v, z, { seat: alu, l: .9, id: 40 + i })); for (const v of [2.1, 5.8, 9.5, 13.2, 16.9, 20.6]) heater(s, v < 9 ? -1.55 : -1.75, v + .05, PATIO);
  for (const [u, v] of SHADES) shade(s, u, v, UP); for (const u of [3.8, 6.6]) heater(s, u, 5.7, UP);
  // the desk of cedar where one waits for a table
  put(s, -3.3, 23.5, PATIO, .5, 1.1, 1.05, pale); put(s, -3.3, 23.5, PATIO + 1.05, .6, 1.2, .05, iron);
  for (let v = .4; v < 22.4; v += 2.4) put(s, out(v) + .52, v, PATIO + .3, .1, .1, .55, wood); for (let v = .4; v < 20; v += 2.4) s.rod(p(out(v) + .52, v, PATIO + .78), p(out(v + 2.4) + .52, v + 2.4, PATIO + .78), .012, chrome, 4);
}
// grass in the long bed: tufts of thin blades that lean apart
function grass(s) {
  const pos = [[], [], []]; const tuft = (u, v, z, h, id) => { for (let k = 0; k < 9; k++) { const a = rnd(id, k) * 6.283, l = h * (.6 + .5 * rnd(k, id, 3)), d = l * (.15 + .4 * rnd(id, k, 5)), c = Math.cos(a), n = Math.sin(a), b = p(u + c * .05, v + n * .05, z), m = p(u + c * d * .4, v + n * d * .4, z + l * .65), t = p(u + c * d, v + n * d, z + l * .95), w = .012, e = [-n * w, c * w], P = (q, k) => [q[0] + e[0] * k, q[2], -q[1] - e[1] * k]; pos[(id + k) % 3].push(...P(b, -1), ...P(b, 1), ...P(m, 1), ...P(b, -1), ...P(m, 1), ...P(m, -1), ...P(m, -1), ...P(m, 1), ...P(t, 0), ...P(b, 1), ...P(b, -1), ...P(m, 1), ...P(m, 1), ...P(b, -1), ...P(m, -1), ...P(m, 1), ...P(m, -1), ...P(t, 0)); } };
  let id = 0; for (let v = -.1; v < 22.4; v += .14) for (const o of [.12, .32]) tuft(out(v) + o + (rnd(id, 1) - .5) * .12, v + (rnd(id, 2) - .5) * .1, PATIO + .3, .5 + .2 * rnd(id, 4), id++); for (let i = 0; i < 150; i++) tuft(-2.6 + rnd(i, 7) * 6.8, 28.6 + rnd(i, 8) * 7, PATIO + .43, .32, id++); for (let v = 26.4; v < 29.2; v += .2) tuft(5.2, v, UP, .7, id++);
  pos.forEach((q, i) => s.raw(q, blade[i]));
}
export const patio = [tables, grass, upstairs, downstairs];
