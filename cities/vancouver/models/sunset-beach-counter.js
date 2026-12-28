// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The food counter at Sunset Beach: a low house of three parts under shingle roofs. Towards the water it has cream boards, a long
// serving window and a patio with green chairs; towards the path a wall of rough stone below a strip of high windows, and washrooms.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Heights of the roofs: federal laser scan, 2016. Looks: open
// street photos of 2014 and 2019 and photos on a visitors' site. Guesses: the side to the parking lot, how the rooms are divided, how
// high the patio stands above the path. No real names: the counter only says what it sells.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { season } from '../../../src/world/pool.js';
import { bush, palm } from '../../../src/world/planted.js';
import { fence, parasol } from './second-beach-pool.js';

export const at = { x: -1227, y: -640, radius: 700 };

// u runs from the water towards the parking lot, v along the house from south to north, both in metres
const A = [-1225.4, -653], N = [-.54, .842], TURN = Math.atan2(N[1], N[0]), G = 3.9, EAVE = 6.22, RISE = .38, p = (u, v, z) => [A[0] + u * N[1] + v * N[0], A[1] - u * N[0] + v * N[1], z], F = (a, b) => frame(p(...a), p(...b)), box = (u0, v0, u1, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)].map((q) => q.slice(0, 2));
const boards = { c: '#cbbd9e', r: .8, finish: FINISH.boards }, cream = { c: '#ddd3b8', r: .75 }, stone = { c: '#8d877b', r: .95, finish: FINISH.rough }, trim = { c: '#e7e3d8', r: .6 }, fascia = { c: '#6f6d68', r: .6 }, glass = { c: '#33444a', r: .1, m: .4, glow: .3 }, frost = { c: '#aeb6b0', r: .35, glow: .16 }, dark = { c: '#23292b', r: .7 }, teal = { c: '#2c7f92', r: .55 }, steel = { c: '#b4b9ba', r: .35, m: .6 }, pave = { c: '#a5a199', r: .92, finish: FINISH.concrete }, edge = { c: '#b7b1a2', r: .95, finish: FINISH.concrete }, green = { c: '#2a5f4a', r: .6 }, sun = { c: '#0f5a38', r: .85 }, table = { c: '#e4e4de', r: .5 }, ink = { c: '#2b2f30', r: .7 }, red = { c: '#a8372f', r: .6 }, white = { c: '#f2f0e9', r: .6 }, shut = { c: '#a9a698', r: .6, finish: FINISH.slats }, rock = { c: '#8f8b84', r: 1 }, wood = { c: '#8d8578', r: .9 };
const shingles = [TURN, TURN + Math.PI / 2].map((run) => ({ c: '#5f5850', r: .95, finish: FINISH.shingles, run: (run + Math.PI) % Math.PI }));      // rows along v and along u
const flat = (s, f, a, b, z0, z1, st, d = 0) => s.panel(f(a, z0, d), f(b, z0, d), f(b, z1, d), f(a, z1, d), st);
// the three parts and the washrooms at the north end: outline of the roof, walls stand back from it
const PARTS = [[0, -.5, 11.9, 7.3], [.4, 13.6, 11.8, 21.7], [2.4, 20, 9.9, 25.8]], IN = .6, MID = [2, 6, 10, 15], PATIO = [-3.05, 7.2, 13.8];

// a hipped roof over a rectangle, with a gutter board round it and its underside
function hip(s, [u0, v0, u1, v1], ez = EAVE) {
  const w = Math.min(u1 - u0, v1 - v0) / 2, h = ez + w * RISE, along = u1 - u0 > v1 - v0, a = along ? [u0 + w, v0 + w] : [u0 + w, v0 + w], b = along ? [u1 - w, v0 + w] : [u0 + w, v1 - w], c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], q = c.map((k) => p(...k, ez)), P = p(...a, h), Q = p(...b, h), [ru, rv] = [shingles[1], shingles[0]];
  if (along) { s.panel(q[0], q[1], Q, P, ru).panel(q[2], q[3], P, Q, ru); tri(s, q[1], q[2], Q, rv); tri(s, q[3], q[0], P, rv); } else { s.panel(q[1], q[2], Q, P, rv).panel(q[3], q[0], P, Q, rv); tri(s, q[0], q[1], P, ru); tri(s, q[2], q[3], Q, ru); }
  c.forEach((k, i) => { const f = F(k, c[(i + 1) % 4]); flat(s, f, 0, f.l, ez - .2, ez, fascia); }); s.face(c.map((k) => p(...k, ez - .2)), trim, false);
}
const tri = (s, a, b, c, st) => s.raw([a, b, c].flatMap(([x, y, z]) => [x, z, -y]), st);

function house(s) {
  for (const o of PARTS) hip(s, o); const walls = PARTS.map(([a, b, c, d]) => [a + IN, b + IN, c - IN, d - IN]), top = EAVE - .15, [S, B, X] = walls;
  // the part in the middle: a plain gable between the two hips
  const [m0, v0, m1, v1] = MID, r = (m0 + m1) / 2, h = 7.66, e = h - (r - m0) * RISE; s.panel(p(m0, v1, e), p(m0, v0, e), p(r, v0, h), p(r, v1, h), shingles[0]).panel(p(m1, v0, e), p(m1, v1, e), p(r, v1, h), p(r, v0, h), shingles[0]); for (const f of [F([m0, 13.6], [m0, 7.3]), F([m1, 7.3], [m1, 13.6])]) flat(s, f, 0, f.l, e - .2, e, fascia); s.face(box(m0, 7.3, m1, 13.6).map((q) => [...q, e - .2]), trim, false);
  // sides that look at the water are boards, the others stone up to 1.25 m, cream above it
  const side = (a, b, sea) => { const f = F(a, b); flat(s, f, 0, f.l, G - .4, sea ? top : G + 1.25, sea ? boards : stone); if (!sea) { flat(s, f, 0, f.l, G + 1.25, top, cream); flat(s, f, 0, f.l, G + 1.22, G + 1.32, trim, .05); } s.walls.push(...a2(a), ...a2(b), EAVE); return f; }, a2 = (q) => p(...q).slice(0, 2);
  const M = [m0 + IN, m1 - IN]; side([S[0], S[1]], [S[2], S[1]], false); const lot = side([S[2], S[1]], [S[2], S[3]], false); side([S[2], S[3]], [M[1], S[3]], false); side([M[1], S[3]], [M[1], B[1]], false); side([M[1], B[1]], [B[2], B[1]], false); const lot2 = side([B[2], B[1]], [B[2], B[3]], false); side([B[2], B[3]], [X[2], B[3]], false); const lot3 = side([X[2], B[3]], [X[2], X[3]], false), path = side([X[2], X[3]], [X[0], X[3]], false), wc = side([X[0], X[3]], [X[0], B[3]], false); side([X[0], B[3]], [B[0], B[3]], true);
  const left = side([B[0], B[3]], [B[0], B[1]], true), back = side([B[0], B[1]], [M[0], B[1]], true), front = side([M[0], B[1]], [M[0], S[3]], true), turn = side([M[0], S[3]], [S[0], S[3]], true), right = side([S[0], S[3]], [S[0], S[1]], true); s.roofs.push(EAVE + .6, 1, 4, ...box(...PARTS[0]).flat(), 0, EAVE + .6, 1, 4, ...box(MID[0], 7.3, MID[2], 13.6).flat(), 0, EAVE + .6, 1, 4, ...box(...PARTS[1]).flat(), 0);
  // high windows and doors
  const strip = (f, list) => { for (const [a, b] of list) { flat(s, f, a - .08, b + .08, G + 1.36, G + 2.1, trim, .03); flat(s, f, a, b, G + 1.43, G + 2.03, frost, .05); } }, gate = (f, t, st = teal) => { flat(s, f, t - .56, t + .56, G - .05, G + 2.14, trim, .03); flat(s, f, t - .47, t + .47, G - .02, G + 2.06, st, .05); };
  strip(path, [[.5, 1.7], [1.9, 3.1]]); strip(lot, [[1, 2.2], [2.4, 3.6]]); strip(lot2, [[.8, 2], [2.2, 3.4], [4.6, 5.8]]); strip(lot3, [[.6, 1.8]]); gate(path, 5.1, cream); gate(wc, 2, cream); gate(left, 5.7); gate(lot, 5.4, dark); flat(s, right, .8, 2.6, G + 1, G + 2.1, trim, .03); flat(s, right, .9, 2.5, G + 1.08, G + 2.02, glass, .05);
  for (const [a, b] of SERVE) { flat(s, front, a - .09, b + .09, G + .98, G + 2.12, trim, .03); flat(s, front, a, b, G + 1.07, G + 2.05, dark, .04); } const q = [front(.45, 0), front(SERVE[1][1] + .2, 0), front(SERVE[1][1] + .2, 0, .34), front(.45, 0, .34)].map((k) => k.slice(0, 2)); s.prism(q, G + 1, G + 1.06, steel);
  // chimneys and the kitchen's fan on the roof
  for (const [u, v, k] of [[5.2, 12.6, .11], [5.4, 11.7, .09]]) { const g = p(u, v, 7.2); s.rod(g, [g[0], g[1], 8.35], k, steel, 8).rod([g[0], g[1], 8.35], [g[0], g[1], 8.5], k * 1.7, steel, 8); } s.box(...p(5.9, 9.8, 7.3), .95, .95, .85, steel, TURN); const k = p(5.9, 9.8, 8.15); s.rod(k, [k[0], k[1], 8.5], .42, steel, 12).rod([k[0], k[1], 8.5], [k[0], k[1], 8.62], .52, steel, 12);
  s.lamp(...p(1.2, 10.6, G + 2.2), 2.2, { reach: 7, power: .7 }); s.lamp(...p(6.2, 25.9, G + 2.1), 2.1, { reach: 6, power: .6 }); return { front, left, path, wc };
}
const SERVE = [[.6, 2.35], [2.6, 4.35]];      // the two serving windows, from the left end of the middle part

// the patio in front of the counter: level with the floor, one low step above the path
function patio(s) {
  const [u0, a, b] = PATIO; s.ground([p(u0, a, G), p(2.6, a, G), p(2.6, b, G), p(u0, b, G)], pave); s.ground([p(1, b, G), p(2.6, b, G), p(1, b + 5.6, G)].concat([p(-.9, b + 5.6, G), p(-.9, b, G)]), pave);
  // Split the rise from the approach to the patio evenly over the two risers.
  s.run([a, b].map((v) => {
    const step = (G + s.height(p(u0 - .33, v).slice(0, 2)) + .03) / 2;
    return [p(u0 - .32, v, step), p(u0, v, step)];
  }), edge);
  // the paving between the step and the path, 3 cm above the mapped ground
  s.run([a, 10, b].map((v) => [u0 - .33, -5.66 - (v - 10) * .07].map((u) => { const q = p(u, v); return [q[0], q[1], s.height(q.slice(0, 2)) + .03]; })), pave); s.ledges(edge, 2);
  // rough stone holds the beds on both sides; behind it low conifers, shrubs and two palms
  for (const [c, d] of [[.6, a - .1], [b + .1, 20.4]]) { s.coping([p(u0 + .1, c), p(u0 + .1, d)].map((q) => [...q.slice(0, 2), null]), .5, .4, stone, { sink: .3 }); s.coping([[u0 + .1, d > 14 ? c : d], [d > 14 ? -.95 : .5, d > 14 ? c : d]].map((q) => [...p(...q).slice(0, 2), null]), .5, .3, stone, { sink: .3 }); for (let v = c + .7, i = 0; v < d - .5; v += 1.15, i++) { const [x, y] = p(u0 + 1 + (i * .618 % 1) * .8, v), z = s.height([x, y]); bush(s, x, y, z, .5 + (i * .37 % 1) * .35, i + (d > 14 ? 5 : 0)); } }
  for (const [u, v, h, i] of [[-1.7, 15, 3.1, 2], [-1.9, 17.4, 2.5, 5]]) { const [x, y] = p(u, v); palm(s, x, y, s.height([x, y]), h, i); }
  const [x, y] = p(.8, 25.4), z = s.height([x, y]); for (const [a, b, l, w, h, k] of [[0, 0, 1.25, .62, .8, 0], [.75, .1, .75, .55, .62, 1], [-.8, -.05, .6, .5, .5, 2]]) s.kit.add(new THREE.IcosahedronGeometry(1, 1).scale(l, h, w), rock, x + a * Math.cos(TURN + .5) - b * Math.sin(TURN + .5), z + .22, -y - a * Math.sin(TURN + .5) - b * Math.cos(TURN + .5), .1 * k, TURN + .5 + k * .4, .12 - k * .1); s.solid([[-1.2, -.5], [1.2, -.5], [1.2, .5], [-1.2, .5]].map(([c, d]) => [x + c * Math.cos(TURN + .5) - d * Math.sin(TURN + .5), y + c * Math.sin(TURN + .5) + d * Math.cos(TURN + .5)]), z + .8);
}
const SEATS = [[-1.6, 8.3, 3], [-1.4, 10.4, 4], [.6, 8.6, 2], [-1.7, 12.6, 4]];
function chair(s, x, y, z, a) { const c = Math.cos(a), t = Math.sin(a), P = (u, v, w) => [x + u * c - v * t, y + u * t + v * c, z + w]; s.box(...P(0, 0, .41), .42, .42, .03, green, a); for (const [u, v] of [[-.19, -.19], [.19, -.19], [.19, .19], [-.19, .19]]) s.rod(P(u * 1.15, v * 1.15, 0), P(u, v, u < 0 ? .88 : .64), .017, green, 4, true); for (const v of [-.1, 0, .1]) s.rod(P(-.2, v, .43), P(-.21, v, .86), .012, green, 3, true); s.rod(P(-.2, -.19, .87), P(-.2, .19, .87), .02, green, 4); for (const v of [-.2, .2]) s.rod(P(-.2, v, .64), P(.2, v, .64), .017, green, 4); }
function seats(s) { for (const [i, [u, v, n]] of SEATS.entries()) { const [x, y] = p(u, v); s.rod([x, y, G], [x, y, G + .7], .035, steel, 6).rod([x, y, G + .7], [x, y, G + .73], .42, table, 16).rod([x, y, G], [x, y, G + .03], .24, steel, 10); for (let k = 0; k < n; k++) { const a = i * .9 + k * 2 * Math.PI / n; chair(s, x + Math.cos(a) * .72, y + Math.sin(a) * .72, G, a + Math.PI); } } }

export function build(site) {
  const s = site, { front, left, path, wc } = house(s); patio(s);
  // open from spring to fall: chairs, sunshades and the board; shutters in winter
  season(s, [4, 1], [10, 15], (q) => { seats(q); for (const i of [1, 3]) { const [x, y] = p(...SEATS[i]); parasol(q, x, y, G + .7, 1.75, 1.35, [sun]); } }, (q) => { for (const [a, b] of SERVE) flat(q, front, a, b, G + 1.07, G + 2.05, shut, .06); });
  visited(s, p(0, 11), 100, [(q) => {
    const say = (f, text, t, z, h, st) => { const w = textWidth(text, h); letters({ quad: (a, b, c, d, k) => q.panel(a, b, c, d, k) }, (u, v, d) => f(t - w / 2 + u, v, .06 + d), text, 0, z, h, .01, st, 1.2); };
    flat(q, front, 5.15, 6.75, G + 1.45, G + 1.95, red, .05); say(front, 'FISH N CHIPS', 5.95, G + 1.73, .13, white); say(front, 'ICE CREAM', 5.95, G + 1.52, .13, white); say(path, 'WOMEN', 5.1, G + 2.17, .1, ink); say(wc, 'MEN', 2, G + 2.17, .1, ink);
    for (const [a, b] of [[.9, 2.2], [2.9, 4.2]]) { const z = G + .95; for (const t of [a, b]) q.rod(front(t, G, 1.05), front(t, z, 1.05), .025, steel, 6); q.rod(front(a, z, 1.05), front(b, z, 1.05), .025, steel, 6); }      // rails for the line of people
    for (const f of [left]) for (const [a, b] of [[.6, 1.8], [2.2, 3.4]]) { flat(q, f, a, b, G + .9, G + 1.95, ink, .03); flat(q, f, a + .05, b - .05, G + .95, G + 1.9, cream, .04); }
    fence(q, [p(-.75, .6, G), p(-.75, 5.6, G), p(.5, 5.6, G)], 1.25); const [x, y] = p(.1, 6.4); bush(q, x, y, G + 1.35, .21, 2); q.rod([x, y, G + 1.4], [x, y, EAVE - .2], .008, ink, 3, true);
    // benches of grey wood along the path
    for (const v of [3, 16.5]) for (const k of [0, 1, 2, 3]) { const [a, b] = p(PATIO[0] - .75 - Math.min(k, 2) * .17 + (k === 3 ? .51 : 0), v), z = s.height([a, b]); q.box(a, b, z + (k === 3 ? .62 : .43), k === 3 ? .04 : .14, 1.8, k === 3 ? .2 : .05, wood, TURN - Math.PI / 2); if (k < 2) for (const e of [-.7, .7]) { const [c, d] = p(PATIO[0] - .78 - k * .3, v + e); q.rod([c, d, z], [c, d, z + .44], .03, steel, 5); } }
  }]);
}
