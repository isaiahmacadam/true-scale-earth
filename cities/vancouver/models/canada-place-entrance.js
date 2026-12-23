// The street level of the hotel at Canada Place: lobbies behind clear glass, doors, the light under the glass roofs, and what stands in front.
// Source: the photo of April 2011 named in canada-place-hotel.js. Seen there: glass from the ground to about 4 m, white posts, glass roofs, a sign over the doors. Guessed: how the lobbies are
// furnished, the planting, and where the flags, bollards and trolleys stand.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { W } from './canada-place-hotel.js';

const white = { c: '#e6e8e7', r: .42 }, steel = { c: '#b9bfc2', r: .28, m: .5 }, bar = { c: '#cfd5d7', r: .35, m: .3 }, clear = { c: '#a9c4c8' }, grip = { c: '#d9dcdd', r: .2, m: .5 }, black = { c: '#1d2225', r: .45 }, ink = { c: '#23475c', r: .4 };
const floor = { c: '#b9a994', r: .28, finish: FINISH.slabs }, warm = { c: '#c39a6b', r: .55, finish: FINISH.slats, glow: .2 }, cream = { c: '#dcc099', r: .8, glow: .16 }, ceiling = { c: '#ead9b8', r: .9, glow: .3 }, bulb = { c: '#fff1d6', r: .3, glow: 1 }, stone = { c: '#77706a', r: .4 }, cloth = ['#7c3f34', '#38586a', '#a08a62', '#5b6b52'].map((c) => ({ c, r: .95 })), art = ['#2d6f86', '#c9793f', '#7a9a6b'].map((c) => ({ c, r: .6, glow: .4 }));
const box = { c: '#a39c90', r: .9, finish: FINISH.concrete }, soil = { c: '#3a2f27', r: 1 }, hedge = { c: '#40602f', r: 1, finish: FINISH.meadow }, leaves = ['#35542f', '#436639', '#54773f'].map((c) => ({ c, r: 1 })), petals = ['#b8324a', '#e2b33c', '#e9e4ea', '#8a4a86'].map((c) => ({ c, r: .9 })), red = { c: '#c81f2d', r: .8 }, sheet = { c: '#f1f1ee', r: .8 }, flags = ['#24528f', '#2f7a4a', '#c89a2c'].map((c) => ({ c, r: .8 })), brass = { c: '#b48a45', r: .25, m: .5 };

// the front line of the lobbies, from the plaza corner to the basin
export const FRONT = [[-27, 65.4], [-27, 37], [-25, 25], [-13.6, 9], [-6.2, 7.5], [-.4, .5]];
export const FOOT = 16.02, HEAD = 20;

export function entrance(s) {
  const f = new Front(s), P = FRONT.map((p) => W(...p)), sides = P.slice(1).map((b, i) => frame(P[i], b)); s.solid(P, 24, false);
  // glass, frames and doors
  const doors = [[2.4, 8.2, 14], [3.2], [5.6, 13], [], [2.2]];
  sides.forEach((w, i) => {
    f.rect(w, 0, 15, w.l, FOOT + .06, .05, stone).rect(w, 0, HEAD, w.l, HEAD + .5, .05, white); const n = Math.max(1, Math.round(w.l / 1.9)), at = (u) => doors[i].find((d) => u > d - .01 && u < d + 2.3);
    s.panel(w(0, FOOT), w(w.l, FOOT), w(w.l, HEAD), w(0, HEAD), clear, s.glass);
    for (let k = 0; k <= n; k++) { const u = k / n * w.l; if (!at(u)) f.bar(w, u - .045, FOOT, u + .045, HEAD, -.06, .07, bar); } f.bar(w, 0, FOOT + 2.55, w.l, FOOT + 2.65, -.06, .08, bar);
    for (const d of doors[i]) { for (const u of [d, d + 1.13, d + 2.26]) f.bar(w, u - .06, FOOT, u + .06, FOOT + 2.6, -.08, .1, steel); f.block(w, d - .06, FOOT + 2.5, d + 2.32, FOOT + 2.72, -.08, .12, steel).rect(w, d, FOOT, d + 2.26, FOOT + .22, .06, steel); for (const u of [d + 1, d + 1.26]) s.rod(w(u, FOOT + .8, .16), w(u, FOOT + 1.6, .16), .022, grip, 6); f.flat([w(d - .3, 0, .4), w(d + 2.6, 0, .4), w(d + 2.6, 0, 2), w(d - .3, 0, 2)].map(([x, y]) => [x, y, (s.land.at(x, y) ?? 15.9) + .025]), black); }
  });
  lobby(f, s, sides); front(f, s, sides); f.done();
  near(s, W(-30, 30), 150, (d) => { const g = new Front(d); planting(d); bollards(d); poles(d, g); trolleys(d); g.done(); });
}

// what is behind the glass: a floor, a lit back wall with pictures, lamps, a long desk, sofas and pillars
function lobby(f, s, sides) {
  const inner = [[-21.2, 65.4], [-21.2, 37], [-15, 24.2], [-.2, 12], [1, 7.8]].map((p) => W(...p)), room = [...FRONT.slice(0, 5).map((p) => W(...p)), W(1, 7.6), ...inner.slice(0, 4).reverse()]; f.flat(room.map((p) => [...p, FOOT]), floor).flat(room.map((p) => [...p, HEAD]), ceiling, false);
  for (let i = 0; i < inner.length - 1; i++) { const w = frame(inner[i], inner[i + 1]); f.rect(w, 0, FOOT, w.l, HEAD, .02, i % 2 ? cream : warm); for (let u = 2.2, k = 0; u < w.l - 3; u += 5.2, k++) f.block(w, u, FOOT + 1.1, u + 2.2, FOOT + 2.7, .02, .09, art[(i + k) % 3]); }
  { const w = frame(inner[0], W(-27, 65.4)); f.rect(w, 0, FOOT, w.l, HEAD, 0, cream); const e = frame(inner[0], inner[1]); f.block(e, 9, FOOT, 18, FOOT + 1.1, 1.3, 2.1, warm).block(e, 8.9, FOOT + 1.1, 18.1, FOOT + 1.18, 1.2, 2.2, stone); }
  const lamps = [], spot = (w, u, d, k) => { const [x, y] = w(u, 0, d); s.kit.rod([x, HEAD, -y], [x, HEAD - .7, -y], .012, black, 4); s.kit.ball(.17, bulb, x, HEAD - .85, -y, 8); lamps.push([x, y, HEAD - .85]); if (k % 2) return; };
  sides.slice(0, 4).forEach((w, i) => { for (let u = 1.8, k = 0; u < w.l - 1; u += 3.4, k++) { spot(w, u, -2.4, k); const [x, y] = w(u + 1, 0, -2.7), a = w.a + (rnd(i, k) < .5 ? 0 : Math.PI); if (w.l > 10 && k % 2 === (i % 2)) { const c = cloth[(i * 2 + k) % 4], t = Math.cos(a), n = Math.sin(a); s.box(x, y, FOOT + .16, 2, .8, .28, c, a); s.box(x - n * .34, y + t * .34, FOOT + .42, 2, .16, .5, c, a); s.box(x + n * .95, y - t * .95, FOOT, .9, .55, .38, stone, a); } } });
  s.sparks(lamps, { c: '#ffdca8', size: .7, power: .7 });
  for (const [u, v] of [[-26, 51], [-24.5, 31], [-19.5, 19.5], [-10, 11]]) { const [x, y] = W(u + 1.2, v); s.rod([x, y, FOOT], [x, y, HEAD], .36, white, 14); }
}

// signs over the doors, round posts below the turrets, light under the glass roofs
function front(f, s, sides) {
  const [a, , c] = sides, word = (w, t, u, z, h, d, st) => letters(f, w, t, u - textWidth(t, h) / 2, z, h, d, st, 1.15);
  const wall = frame(W(-27.5, 70.8), W(-27.5, 37)); word(wall, 'CANADA PLACE', 6.1, 32.4, 1.05, .06, ink); word(a, 'CRUISE TERMINAL', 9.4, HEAD + .09, .32, .09, ink); word(c, 'HOTEL', 9.8, HEAD + .07, .36, .09, ink);
  for (const [u, v] of [[-28.6, 34], [-24, 14.8], [-9.8, 5.4]]) { const [x, y] = W(u, v); s.rod([x, y, 15.2], [x, y, HEAD + .3], .5, white, 16); s.solid([[x - .4, y - .4], [x + .4, y - .4], [x + .4, y + .4], [x - .4, y + .4]], HEAD); }
  const glow = []; for (const [u, v, r, n] of [[-33, 29.5, 7.4, 8], [-19, 10, 5, 6]]) { for (let i = 0; i < n; i++) { const [x, y] = W(u + Math.cos(i / n * 6.2832) * r, v + Math.sin(i / n * 6.2832) * r); s.kit.rod([x, 20.02, -y], [x, 19.95, -y], .1, bulb, 8); glow.push([x, y, 19.8]); } const [x, y] = W(u, v); s.lamp(x, y, 19.8, 4, { reach: 13, power: .9, glow: false }); }
  for (const v of [42, 47, 52, 57, 61]) { const [x, y] = W(-30.6, v); s.kit.rod([x, 20.02, -y], [x, 19.95, -y], .1, bulb, 8); glow.push([x, y, 19.8]); if (v % 10 === 7) s.lamp(x, y, 19.8, 4, { reach: 11, power: .8, glow: false }); } s.sparks(glow, { c: '#ffe3b8', size: .8, power: .8 });
}

// long planters with a clipped hedge and flowers in front of it
function planting(d) {
  const bush = [], dots = [];
  const bed = (x, y, l, w, a, k) => { const z = d.terrain.ground(x, y), c = Math.cos(a), n = Math.sin(a); d.box(x, y, z - .15, l, w, .7, box, a); d.box(x, y, z + .5, l - .24, w - .24, .06, soil, a); d.box(x - .16 * n, y + .16 * c, z + .5, l - .3, .62, .72, hedge, a); d.solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * l / 2 * c - j * w / 2 * n, y + i * l / 2 * n + j * w / 2 * c]), z + .9);
    for (let u = -l / 2 + .4; u < l / 2 - .2; u += .3) { const h = rnd(k, u * 9), o = .16 + (rnd(u * 3, k) - .5) * .5; bush.push([x + u * c - o * n, y + u * n + o * c, z + 1.08 + h * .1, .16 + h * .1, leaves[Math.floor(h * 2.99)]]); for (const e of [-.42, -.6]) if (rnd(k, u * 7, e * 5) < .8) dots.push([x + u * c - e * n * -1, y + u * n + e * c, z + .66 + h * .08, .1 + h * .04, petals[(k + Math.floor(rnd(u * 5, k) * 1.6)) % 4]]); } };
  [[-37.5, 47], [-37.5, 57], [-16.5, 1], [-9, -7]].forEach(([u, v], k) => bed(...W(u, v), k < 2 ? 5 : 3.6, 1.7, k < 2 ? 2.06 : 2.7, k));
  for (const [x, y, z, r, st] of bush) { d.kit.ball(r, st, x, z, -y, 7); } for (const [x, y, z, r, st] of dots) d.kit.ball(r, st, x, z, -y, 5);
}

const along = (a, b, step, make) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / step); for (let i = 0; i <= n; i++) make(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i); };
function bollards(d) {
  const one = (x, y) => { const z = d.terrain.ground(x, y); d.rod([x, y, z - .1], [x, y, z + .86], .09, steel, 10); d.kit.rod([x, z + .72, -y], [x, z + .78, -y], .094, bulb, 10); d.solid([[x - .1, y - .1], [x + .1, y - .1], [x + .1, y + .1], [x - .1, y + .1]], z + .9); };
  along([521.5, 351.4], [553.6, 336.5], 2.4, one); along([557, 335], [577, 325.6], 2.4, one);
}

// a row of flags at the corner by the plaza: the flag of Canada and plain coloured ones
function poles(d, g) {
  along([500, 361], [515.5, 354], 4.1, (x, y, i) => {
    const z = d.terrain.ground(x, y); d.rod([x, y, z - .1], [x, y, z + 9.6], .06, white, 8); d.kit.ball(.1, brass, x, z + 9.68, -y, 8); d.rod([x, y, z - .1], [x, y, z + .18], .22, steel, 12); d.solid([[x - .1, y], [x + .1, y]], z + 9, false);
    const N = 9, L = 2.5, H = 1.25, a = .5 + i * .05, at = (t, h) => { const w = Math.sin(t * 7 + i) * .13 * t; return [x + Math.cos(a) * t * L - Math.sin(a) * w, y + Math.sin(a) * t * L + Math.cos(a) * w, z + 8.1 + h * H - t * t * .35]; };
    for (let k = 0; k < N; k++) { const p = k / N, q = (k + 1) / N, plain = i % 2 ? flags[(i >> 1) % 3] : p < .24 || q > .76 ? red : sheet; g.quad(at(p, 0), at(q, 0), at(q, 1), at(p, 1), plain).quad(at(q, 0), at(p, 0), at(p, 1), at(q, 1), plain); }
    if (i % 2 === 0) for (const e of [.012, -.012]) { const c = (u, h) => { const v = at(.5 + u, .5 + h); return [v[0] - Math.sin(a) * e, v[1] + Math.cos(a) * e, v[2]]; }, r = [[0, .38], [.05, .16], [.14, .2], [.1, 0], [.05, -.16], [0, -.38]], poly = [...r, ...r.slice(1, -1).reverse().map(([u, h]) => [-u, h])]; for (let k = 1; k < poly.length - 1; k++) e > 0 ? g.tri(c(...poly[0]), c(...poly[k]), c(...poly[k + 1]), red) : g.tri(c(...poly[0]), c(...poly[k + 1]), c(...poly[k]), red); }
  });
}

// a few luggage trolleys by the hotel doors, and benches
function trolleys(d) {
  for (const [u, v, a] of [[-21.8, 12.2, 2.2], [-20.9, 11.2, 2.4]]) { const [x, y] = W(u, v), z = d.terrain.ground(x, y), c = Math.cos(a), n = Math.sin(a), q = (i, j, h) => [x + i * c - j * n, y + i * n + j * c, z + h]; d.box(x, y, z + .2, 1.15, .6, .08, cloth[0], a); for (const i of [-.52, .52]) { for (const j of [-.26, .26]) { d.rod(q(i, j, .28), q(i, j, 1.5), .02, brass, 6); d.kit.ball(.08, black, q(i, j, .1)[0], q(i, j, .1)[2], -q(i, j, .1)[1], 6); } d.rod(q(i, -.26, 1.5), q(i, .26, 1.5), .02, brass, 6); } d.rod(q(-.52, 0, 1.75), q(.52, 0, 1.75), .02, brass, 6); for (const i of [-.52, .52]) for (const j of [-.26, .26]) d.rod(q(i, j, 1.5), q(i, 0, 1.75), .02, brass, 6); d.box(x - .2 * c, y - .2 * n, z + .28, .5, .4, .55, cloth[1], a); d.box(x + .3 * c, y + .3 * n, z + .28, .38, .42, .4, cloth[2], a); }
}
