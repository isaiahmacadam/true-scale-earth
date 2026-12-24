// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands round the pool at Second Beach: the curved house with the food counter, change rooms and washrooms, its picnic
// tables, the playground's old fire engine and the two pairs of swings on the lawn.
// Outlines: OpenStreetMap contributors through Overture Maps, December 2026. Heights, tables and swings: federal laser scan,
// 2016 and 2018. Looks: photos and a video on open sites, 2018 to 2022. Guesses: how the rooms are divided, doors at the back, the
// fire engine's measures. No real names: the counter only says what it sells.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { outset, season } from '../../../src/world/pool.js';
import { OPEN, parasol } from './second-beach-pool.js';

export const at = { x: -2150, y: 1200, radius: 1200 };

const C = [-2127.37, 1250.98], turn = (d) => d * Math.PI / 180, on = (r, a, z) => [C[0] + Math.cos(turn(a)) * r, C[1] + Math.sin(turn(a)) * r, z];
const metal = { c: '#a3a5a4', r: .6, m: .25, finish: FINISH.ribs }, band = { c: '#2d5f9c', r: .55 }, steel = { c: '#7a4a3c', r: .6, m: .3 }, mast = { c: '#c3c8c9', r: .3, m: .7 }, roof = { c: '#8b8c88', r: .95 }, trim = { c: '#dfe2df', r: .6 }, light = { c: '#cfd6d4', r: .45 }, glass = { c: '#33444c', r: .1, m: .4, glow: .3 }, shut = { c: '#8d9496', r: .55, m: .4, finish: FINISH.slats }, door = { c: '#3c5c7e', r: .6 }, white = { c: '#f0f1ec', r: .6 }, black = { c: '#1a1c1e', r: .6 }, base = { c: '#8f8c85', r: .95, finish: FINISH.concrete };
const tar = { c: '#5b5b59', r: .95, finish: FINISH.concrete }, wood = { c: '#8f8468', r: .9, finish: FINISH.boards }, slabRed = { c: '#9c4a3c', r: .85 }, grey = { c: '#a19d94', r: .9, finish: FINISH.concrete }, orange = { c: '#e07a28', r: .8 }, amber = { c: '#eda24a', r: .8 }, engine = { c: '#a92a22', r: .4 }, dull = { c: '#8d9294', r: .5, m: .5 }, rubber = { c: '#191a1b', r: .9 }, galv = { c: '#9aa1a3', r: .4, m: .6 }, chainy = { c: '#6e7476', r: .5, m: .5 };

// a curved piece of wall between two angles, in steps of about 1.5 m; the outside is on the right when d > 0
function wall(s, r, a0, a1, z0, z1, st, solid = false) { const n = Math.max(1, Math.round(Math.abs(turn(a1 - a0)) * r / 1.5)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; s.panel(on(r, a, z0), on(r, b, z0), on(r, b, z1), on(r, a, z1), st); if (solid) s.walls.push(...on(r, a, 0).slice(0, 2), ...on(r, b, 0).slice(0, 2), z1); } }
function plate(s, r0, r1, a0, a1, z0, z1, top, thick, under = top) { const n = Math.max(1, Math.round(Math.abs(turn(a1 - a0)) * r1 / 2)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; s.slab([on(r0, a, z0), on(r1, a, z1), on(r1, b, z1), on(r0, b, z0)], thick, { top, edge: trim, under }); } }
// a wing: outer and inner radius, angles, height
function wing(s, r0, r1, a0, a1, g, h) { wall(s, r1, a0, a1, g + .35, h, metal, true); wall(s, r1 + .04, a0, a1, g - .3, g + .35, base); wall(s, r0, a0, a1, g - .3, h, metal, true); for (const a of [a0, a1]) { const p = on(r0, a, 0), q = on(r1, a, 0); s.panel([p[0], p[1], g - .3], [q[0], q[1], g - .3], [q[0], q[1], h], [p[0], p[1], h], metal); s.walls.push(p[0], p[1], q[0], q[1], h); } plate(s, r0 - .15, r1 + .2, a0, a1, h, h, roof, .28, trim); }

function pavilion(s) {
  const g = s.height(on(43, 225)) - .02; wing(s, 27.6, 41.6, 236.3, 249.6, g, g + 3.05); wing(s, 27.6, 41.7, 215.5, 236.3, g, g + 3.2); wing(s, 27.6, 41.5, 176.8, 215.5, g, g + 3.05);
  // the higher part in the middle with a band of windows and a round ventilator
  const t = g + 5.55; wall(s, 39.6, 203, 224, g + 3, t, metal); wall(s, 30.8, 203, 224, g + 3, t, metal); wall(s, 39.64, 205, 222, t - 1.05, t - .35, glass); for (const a of [203, 224]) { const p = on(30.8, a, 0), q = on(39.6, a, 0); s.panel([p[0], p[1], g + 3], [q[0], q[1], g + 3], [q[0], q[1], t], [p[0], p[1], t], metal); } plate(s, 30.5, 40, 203, 224, t, t, roof, .25, trim);
  for (const [r, a] of [[34, 210], [35.6, 217]]) { const p = on(r, a, t); s.rod(p, [p[0], p[1], t + .55], .42, mast, 12).rod([p[0], p[1], t + .55], [p[0], p[1], t + .95], .3, mast, 12).rod([p[0], p[1], t + .95], [p[0], p[1], t + 1.02], .55, mast, 12); }
  // the serving front: blue below, windows with a counter, a blue band over it
  wall(s, 41.76, 216.4, 235.4, g + .1, g + 1.02, band); wall(s, 41.76, 216.4, 235.4, g + 2.5, g + 3.05, band); plate(s, 41.7, 42.2, 216.8, 235, g + 1.08, g + 1.08, mast, .06);
  const bays = Array.from({ length: 6 }, (_, i) => [217 + i * 3, 219.7 + i * 3]); for (const [a, b] of bays) { wall(s, 41.77, a, b, g + 1.08, g + 2.42, glass); for (const q of [a, b]) s.rod(on(41.82, q, g + 1.05), on(41.82, q, g + 2.48), .04, trim, 4); }
  // the slanted roof over it, light panels on red-brown beams, held up by masts that go through it
  const lo = g + 3.05, hi = g + 3.95; plate(s, 41.2, 45.6, 214.6, 237, lo + .2, hi, light, .07); for (let i = 0; i <= 8; i++) { const a = 215 + i * 21.6 / 8, p = on(41, a, lo - .02), q = on(45.5, a, hi - .16); s.rod(p, q, .075, steel, 4); if (i % 2 === 0) { const m = on(44, a, 0), h = lo + (hi - lo) * .68; s.rod([m[0], m[1], g - .1], [m[0], m[1], hi + 1.9], .085, mast, 10); s.rod([m[0], m[1], hi + 1.8], q, .02, mast, 4, true); s.rod([m[0], m[1], hi + 1.8], on(41.6, a, lo + .3), .02, mast, 4, true); s.solid([[-.1, -.1], [.1, -.1], [.1, .1], [-.1, .1]].map(([u, v]) => [m[0] + u, m[1] + v]), h); } }
  for (const r of [42.6, 45.2]) for (let i = 0; i < 12; i++) s.rod(on(r, 215 + i * 1.8, lo + (r - 41) / 4.5 * .72), on(r, 216.8 + i * 1.8, lo + (r - 41) / 4.5 * .72), .05, steel, 4);
  for (const a of [218.5, 224, 229.5, 234]) s.lamp(...on(43.6, a, 0).slice(0, 2), g + 3.2, 3.1, { reach: 7, power: .8 });
  // doors: women at the south end, men at the north end, change rooms towards the pool, stores at the back
  const gate = (r, a, w, st) => { const k = w / r * 90 / Math.PI, o = r > 35 ? .05 : -.05; wall(s, r + o, a - k, a + k, g, g + 2.15, st); wall(s, r + o * 1.6, a - k - .12, a - k, g, g + 2.2, trim); wall(s, r + o * 1.6, a + k, a + k + .12, g, g + 2.2, trim); }; for (const [r, a, w] of [[41.6, 239.4, 1.1], [41.6, 245.6, 1.1], [41.5, 211.4, 1.1], [41.5, 205, 1.1], [41.5, 183, 1.1], [27.6, 240, 1.6], [27.6, 214, 1.6], [27.6, 190, 1.1]]) gate(r, a, w, door);
  for (const [a, b] of [[241.5, 243.6], [207, 209.6], [193, 197.6], [186, 189.6]]) wall(s, 41.66, a, b, g + 2.05, g + 2.6, glass);
  season(s, ...OPEN, (q) => { for (let i = 0; i < 6; i += 2) { const [a, b] = bays[i]; wall(q, 41.84, a + .2, b - .2, g + 1.75, g + 2.36, white); for (let k = 0; k < 3; k++) wall(q, 41.86, a + .4, b - .7 - k * .3, g + 1.9 + k * .13, g + 1.95 + k * .13, black); } }, (q) => { for (const [a, b] of bays) wall(q, 41.88, a, b, g + 1.08, g + 2.46, shut); });
  visited(s, on(43, 226, 0), 110, [(q) => {
    const F = { quad: (a, b, c, d, st) => q.panel(a, b, c, d, st) }, say = (text, r, a, z, h, st) => { const w = textWidth(text, h); letters(F, (u, v, d) => on(r + d, a + (u - w / 2) / r * 180 / Math.PI, v), text, 0, z, h, .012, st, 1.2); };
    say('FISH   BURGERS   ICE CREAM   COFFEE', 41.76, 225.9, g + 2.62, .3, white); say('WOMEN', 41.6, 239.4, g + 2.35, .16, black); say('MEN', 41.5, 183, g + 2.35, .16, black); say('CHANGE ROOMS', 41.5, 208.2, g + 2.72, .16, black);
  }]);
}
// two small houses of one floor under the trees, where the laser scan sees only treetops: their heights are guesses
const HUTS = [[[-2143.3, 1197.6], [-2146, 1192.3], [-2140.7, 1189.7], [-2138, 1194.9]], [[-2133.9, 1209.3], [-2135, 1206], [-2131.6, 1204.9], [-2130.5, 1208.2]]];
function hut(s, o) {
  const m = [0, 1].map((k) => o.reduce((n, p) => n + p[k], 0) / 4), g = s.height(m) - .05, e = g + 2.55, r = outset(o, .55).map((p) => [...p, e]); s.prism(o, g - .3, e + .05, wood, { solid: true }); s.face(r, trim, false);
  r.forEach((a, i) => { const b = r[(i + 1) % 4]; s.raw([a, b, [...m, e + 1.05]].flatMap(([x, y, z]) => [x, z, -y]), roof).panel([a[0], a[1], e - .14], [b[0], b[1], e - .14], b, a, trim); });
  const [a, b] = o, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [u[1], -u[0]], k = Math.sign((a[0] - m[0]) * n[0] + (a[1] - m[1]) * n[1]) * .03, f = (t, z) => [a[0] + u[0] * t + n[0] * k, a[1] + u[1] * t + n[1] * k, g + z]; s.panel(f(l / 2 - .5, 0), f(l / 2 + .5, 0), f(l / 2 + .5, 2.05), f(l / 2 - .5, 2.05), door);
}
// the asphalt in front of the counter, from the house to the gate of the pool; it follows the mapped ground, 3 cm above it
function plaza(s) { s.run(Array.from({ length: 14 }, (_, i) => [41.6, 44.5, 48, 52, 56].map((r) => { const p = on(r, 212.6 + i * 2.8, 0); return [p[0], p[1], s.height([p[0], p[1]]) + .03]; })), tar).ledges(tar); }
const TABLES = [[-2167.2, 1222.6], [-2169.8, 1222.2], [-2166.8, 1219.2], [-2163.6, 1215.2], [-2161.4, 1212.8], [-2158.2, 1213], [-2159, 1210.2], [-2154.1, 1209.2], [-2157.1, 1207.9], [-2155, 1205.9]];
function tables(s) { for (const [i, [x, y]] of TABLES.entries()) { const g = s.height([x, y]), a = i * 1.3; s.rod([x, y, g - .05], [x, y, g + .72], .16, grey, 10).rod([x, y, g + .72], [x, y, g + .8], .62, slabRed, 16); for (let k = 0; k < 4; k++) { const b = a + k * Math.PI / 2, u = x + Math.cos(b) * .98, v = y + Math.sin(b) * .98; s.rod([u, v, g - .05], [u, v, g + .4], .1, grey, 8).rod([u, v, g + .4], [u, v, g + .47], .23, slabRed, 12); } } }

// two swings hang from one frame of pipe; u runs along the frame
function swings(s, x, y, a, seats) {
  const g = s.height([x, y]), c = Math.cos(a), t = Math.sin(a), L = seats * 1.5 + .9, P = (u, v, z) => [x + u * c - v * t, y + u * t + v * c, g + z], h = 3.3; s.rod(P(-L / 2, 0, h), P(L / 2, 0, h), .045, galv, 8); for (const e of [-1, 1]) for (const v of [-1.35, 1.35]) s.rod(P(e * L / 2, 0, h), P(e * (L / 2 + .25), v, -.05), .045, galv, 8);
  for (let i = 0; i < seats; i++) { const u = (i - (seats - 1) / 2) * 1.5; for (const e of [-.24, .24]) s.rod(P(u + e, 0, h), P(u + e, 0, .5), .012, chainy, 4, true); s.box(...P(u, 0, .46), .5, .18, .04, rubber, a); } s.walls.push(...P(-L / 2, -1, 0).slice(0, 2), ...P(-L / 2, 1, 0).slice(0, 2), g + 1.5, ...P(L / 2, -1, 0).slice(0, 2), ...P(L / 2, 1, 0).slice(0, 2), g + 1.5);
}
// the retired fire engine that children climb on: long bonnet, open seats, a bed for the hoses and a ladder on its side
function truck(s, x, y, a) {
  const g = s.height([x, y]) + .02, c = Math.cos(a), t = Math.sin(a), P = (u, v, z) => [x + u * c - v * t, y + u * t + v * c, g + z], B = (u, v, z, l, w, h, st) => s.box(...P(u, v, z), l, w, h, st, a);
  B(0, 0, .5, 7, .9, .2, rubber); B(-1.9, 0, .7, 3.2, 1.9, .95, engine); B(-1.9, 0, 1.65, 3.2, 1.96, .08, dull); B(-1.9, 0, 1.4, 2.9, 1.5, .02, black); B(.45, 0, .7, 1.5, 1.8, .35, engine); B(.2, 0, 1.05, .55, 1.6, .18, black); B(-.12, 0, 1.2, .12, 1.6, .5, black); B(2.35, 0, .72, 2.2, 1.05, .72, engine); s.rod(P(1.25, 0, 1.38), P(3.42, 0, 1.36), .5, engine, 14); B(3.46, 0, .66, .1, .95, .95, dull); B(3.68, 0, .5, .12, 1.9, .2, dull); B(1.3, 0, 1.4, .06, 1.5, .5, dull);
  for (const v of [-.88, .88]) { for (const u of [2.75, -2]) { s.rod(P(u, v - .14, .47), P(u, v + .14, .47), .47, rubber, 18); s.rod(P(u, v - .16, .47), P(u, v + .16, .47), .25, engine, 12); } B(2.75, v, .98, 1.25, .34, .06, engine); B(.6, v * 1.05, .42, 2.3, .3, .05, dull); s.rod(P(3.3, v * .62, 1.05), P(3.52, v * .62, 1.05), .13, dull, 10); s.rod(P(.95, v * .95, 1), P(1.1, v * .95, 1.35), .03, dull, 5); }
  for (const z of [1.15, 1.5]) s.rod(P(-3.4, 1.04, z), P(-.1, 1.04, z), .03, dull, 5); for (let i = 0; i < 9; i++) s.rod(P(-3.3 + i * .39, 1.04, 1.15), P(-3.3 + i * .39, 1.04, 1.5), .018, dull, 4, true);
  s.rod(P(.75, .42, 1.1), P(1.02, .42, 1.5), .025, black, 5); for (let i = 0; i < 12; i++) { const f = (i) => P(.98 + Math.sin(i * .5236) * .1, .42 + Math.cos(i * .5236) * .2, 1.45 + Math.sin(i * .5236) * .17); s.rod(f(i), f(i + 1), .016, black, 4, true); } s.rod(P(2.4, 0, 1.86), P(2.4, 0, 2.02), .12, dull, 10); s.solid([P(-3.5, -1, 0), P(3.6, -1, 0), P(3.6, 1, 0), P(-3.5, 1, 0)].map((q) => q.slice(0, 2)), g + 1.7);
}

export function build(site) {
  const s = site; plaza(s); pavilion(s); tables(s); for (const o of HUTS) hut(s, o); season(s, ...OPEN, (q) => { for (const [i, [x, y]] of TABLES.entries()) parasol(q, x, y, s.height([x, y]) + .78, 1.75, 1.25, i % 3 ? [orange] : [orange, amber]); });
  swings(s, -2095.2, 1205.3, -.93, 3); swings(s, -2096.7, 1160.7, .88, 3); truck(s, -2021, 1057, .5);
}
