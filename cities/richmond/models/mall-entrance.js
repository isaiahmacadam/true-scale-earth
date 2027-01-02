// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The arched entrance of the large shopping mall on No. 3 Road, across from the station. It stands before the building from the map.
// 3D made with: Claude Opus 5.6
// Measured in the federal laser scan of 2016, the same in the provincial scan of 2024: the place, both rings of the arch (12.2 and
// 13.1 m), the shoulders beside it (8.6 m), the wall along the road (8.0 m) and the canopy (5.0 m).
// From a photo on Wikimedia Commons by Wpcpey, 2018-07-13, https://commons.wikimedia.org/wiki/File:CF_Richmond_Centre_Outside_view_2018.jpg,
// the only one that could be opened, so its look still needs a second photographer: pale walls on a base of brown pink stone,
// the tall window with its dark blue green bars, the steel canopy, bollards, two blue awnings and a black front with a red line.
// Guesses: all colours, the sizes of doors and small windows, what is behind the glass. The names of the mall and its shops are left out.
import { FINISH } from '../../../src/world/site.js';
import { every, mix } from '../../../src/world/station.js';

export const at = { x: 119, y: 241, radius: 34 };

const pale = { c: '#c9c3b6', r: .9 }, wall = { c: '#bdb7ab', r: .9, finish: FINISH.panels }, stone = { c: '#a08478', r: .6, finish: FINISH.blocks }, bars = { c: '#27424c', r: .5, m: .3 }, black = { c: '#232426', r: .6, finish: FINISH.panels }, red = { c: '#b3222b', r: .55 }, blue = { c: '#2468ad', r: .6 }, dark = { c: '#1d2224', r: .4 };
const pane = { c: '#2f454c', r: .1, m: .2 }, lit = { c: '#2f454c', r: .1, glow: .35 }, clear = { c: '#8fb0b2' }, inside = { c: '#4a4740', r: .5, glow: .22 };
const X = 119.42, MID = 238, G = 1.62, SPRING = 8.95;
// everything here looks east: y along the wall, z up, d metres out of it
const f = (y, z, d = 0) => [X + d, y, z], quad = (s, a, b, z0, z1, d, m) => s.panel(f(a, z0, d), f(b, z0, d), f(b, z1, d), f(a, z1, d), m), block = (s, a, b, z0, z1, d0, d1, m) => s.box(X + (d0 + d1) / 2, (a + b) / 2, z0, d1 - d0, b - a, z1 - z0, m);

export function build(s) { arch(s); shoulders(s); canopy(s); south(s); north(s); }

function arch(s) {
  const n = 28, ring = (r, k) => [MID + Math.cos(Math.PI * k / n) * r, SPRING + Math.sin(Math.PI * k / n) * r];
  // two rings, the taller one stands behind; each has a front, an outer and an inner side
  for (const [r0, r1, d0, d1] of [[2.25, 3.2, -.9, .25], [3.0, 4.1, -2.1, -.7]]) {
    for (let k = 0; k < n; k++) { const [a, b, c, e] = [ring(r0, k), ring(r1, k), ring(r1, k + 1), ring(r0, k + 1)]; s.panel(f(...a, d1), f(...b, d1), f(...c, d1), f(...e, d1), pale); s.panel(f(...b, d1), f(...b, d0), f(...c, d0), f(...c, d1), pale); s.panel(f(...e, d1), f(...e, d0), f(...a, d0), f(...a, d1), pale); s.panel(f(...e, d0), f(...c, d0), f(...b, d0), f(...a, d0), pale); }
    for (const e of [-1, 1]) block(s, Math.min(MID + e * r0, MID + e * r1), Math.max(MID + e * r0, MID + e * r1), 4.3, SPRING, d0, d1, pale);
  }
  // the window: bars in squares, and a fan above
  const d = -.35, W = 2.25; quad(s, MID - W, MID + W, 4.9, SPRING, d, pane); s.raw(Array.from({ length: n }, (_, k) => [f(MID, SPRING, d), f(...ring(W, k), d), f(...ring(W, k + 1), d)]).flat().flatMap(([x, y, z]) => [x, z, -y]), pane); s.raw(Array.from({ length: n }, (_, k) => [f(MID, SPRING, d - .05), f(...ring(W, k + 1), d - .05), f(...ring(W, k), d - .05)]).flat().flatMap(([x, y, z]) => [x, z, -y]), pane);
  for (const y of every(MID - W, MID + W, .9)) s.rod(f(y, 4.9, d + .06), f(y, SPRING, d + .06), .05, bars, 4); for (const z of every(5, SPRING, .8)) s.rod(f(MID - W, z, d + .06), f(MID + W, z, d + .06), .045, bars, 4);
  for (const r of [.75, 1.5, 2.2]) for (let k = 0; k < n; k += 2) s.rod(f(...ring(r, k), d + .06), f(...ring(r, k + 2), d + .06), .045, bars, 4); for (let k = 4; k < n; k += 4) s.rod(f(...ring(.75, k), d + .06), f(...ring(W, k), d + .06), .045, bars, 4);
}
function shoulders(s) {
  for (const [a, b, w] of [[231.7, MID - 3.2, 233.3], [MID + 3.2, 244.5, 242.7]]) {
    for (const [p, q, z0, z1] of [[a, b, 7.7, 8.6], [a, w - .4, 4.3, 7.7], [w + .4, b, 4.3, 7.7]]) block(s, p, q, z0, z1, -1.6, 0, pale); for (const [p, q] of [[a, w - .4], [w + .4, b]]) block(s, p, q, 1, 4.3, -.5, .06, stone);
    s.windows(f(w - .4, 1.8, -.25), f(w + .4, 1.8, -.25), f(w + .4, 7.7, -.25), f(w - .4, 7.7, -.25), pane, { lit, share: .5, bay: 3, id: Math.round(w) }); for (const z of every(1.9, 7.6, .95)) s.rod(f(w - .4, z, -.2), f(w + .4, z, -.2), .03, bars, 4); s.rod(f(w, 1.8, -.2), f(w, 7.7, -.2), .03, bars, 4); quad(s, w - .4, w + .4, 1, 1.8, -.2, stone);
    // a flower basket on a bracket
    const y = w < MID ? a + .5 : b - .5; s.rod(f(y, 5.3, 0), f(y, 5.3, .55), .025, dark, 4).rod(f(y, 5.3, .5), f(y, 4.75, .5), .015, dark, 4); s.kit.ball(.36, { c: '#46632f', r: 1 }, X + .5, 4.6, -y, 7); for (let i = 0; i < 9; i++) s.kit.ball(.1, { c: i % 2 ? '#b8455c' : '#c8a0b8', r: 1 }, X + .5 + Math.cos(i * 2.4) * .31, 4.6 + Math.sin(i * 1.7) * .22, -y + Math.sin(i * 2.4) * .31, 5);
  }
  s.solid([[X - 1, 231.7], [X, 231.7], [X, 244.5], [X - 1, 244.5]], 8.6);
}
function canopy(s) {
  const a = 234.4, b = 241.6, z = 4.95; for (const d of [.05, 2.45]) block(s, a, b, z - .32, z - .14, d - .06, d + .06, bars); for (const y of every(a, b, 1.2)) { s.rod(f(y, z - .2, 0), f(y, z - .2, 2.5), .06, bars, 5); s.rod(f(y, z - .5, .1), f(y, z - .22, 2.3), .03, bars, 4); } s.panel(f(a - .1, z - .08, 0), f(a - .1, z - .08, 2.6), f(b + .1, z - .08, 2.6), f(b + .1, z - .08, 0), clear, s.glass); for (const y of [MID - 2.9, MID + 2.9]) s.rod(f(y, 7.6, .25), f(y, z - .1, 2.4), .028, bars, 5);
  // the doors below it, set back between dark posts
  const W = 3.2; quad(s, MID - W, MID + W, G - .5, 4.7, -.55, inside); for (const e of [-1, 1]) block(s, Math.min(MID + e * W, MID + e * 2.6), Math.max(MID + e * W, MID + e * 2.6), 1, 4.6, -.6, .1, stone); for (const y of every(MID - 2.6, MID + 2.6, 1.04)) s.rod(f(y, G + .1, -.5), f(y, 4.6, -.5), .055, bars, 4); for (const z of [G + .1, G + 1.05, G + 2.35]) s.rod(f(MID - 2.6, z, -.5), f(MID + 2.6, z, -.5), .05, bars, 4); block(s, MID - 2.7, MID + 2.7, 4.35, 4.9, -.6, -.35, bars);
  for (const y of every(233.6, 242.4, 1.75)) { const g = s.terrain.ground(X + 3.2, y); s.rod(f(y, g - .2, 3.2), f(y, g + 1.05, 3.2), .1, dark, 10); s.solid([[X + 3.1, y - .1], [X + 3.3, y - .1], [X + 3.3, y + .1], [X + 3.1, y + .1]], g + 1); } s.lamp(X + 1.4, MID, G, 3, { reach: 11, power: .8, glow: false });
}
// a front with its openings: a wall above, posts between them, and shop windows that stand back
function openings(s, a, b, list, top, m, id) { block(s, a, b, top, 8.02, -.3, 0, m); let y = a; for (const [p, q] of [...list, [b, b]]) { if (p - y > .05) block(s, y, p, 1, top, -.3, 0, m); y = q; } list.forEach(([p, q], i) => { quad(s, p, q, G - .5, G + .45, -.2, dark); s.windows(f(p, G + .45, -.2), f(q, G + .45, -.2), f(q, top, -.2), f(p, top, -.2), pane, { lit, share: .75, bay: 2.6, id: id + i }); for (const v of every(p, q, 1.3)) s.rod(f(v, G + .3, -.16), f(v, top, -.16), .04, bars, 4); s.rod(f(p, G + 2.3, -.16), f(q, G + 2.3, -.16), .035, bars, 4); }); s.solid([[X, a], [X, b]], 8, false); }
function south(s) {
  const list = [[220.6, 225.2], [225.9, 230.9]]; openings(s, 212.2, 231.7, list, 4.6, wall, 300); for (const y of [216.6, 220.3, 225.55]) block(s, y - .22, y + .22, 1, 8.05, 0, .16, pale); block(s, 212.2, 231.7, 7.9, 8.12, -.35, .08, pale);
  for (const [a, b] of list) { const n = 12, z = (k) => 5.35 + Math.sin(Math.PI * k / n) * .75; for (let k = 0; k < n; k++) { const p = mix(a, b, k / n), q = mix(a, b, (k + 1) / n); s.panel(f(p, 4, .75), f(q, 4, .75), f(q, z(k + 1), .75), f(p, z(k), .75), blue); s.panel(f(p, z(k), .75), f(q, z(k + 1), .75), f(q, z(k + 1), 0), f(p, z(k), 0), blue); s.panel(f(q, 4, .75), f(p, 4, .75), f(p, 4, 0), f(q, 4, 0), dark); } s.panel(f(a, 4, 0), f(a, 4, .75), f(a, 5.35, .75), f(a, 5.35, 0), blue); s.panel(f(b, 4, .75), f(b, 4, 0), f(b, 5.35, 0), f(b, 5.35, .75), blue); }
}
function north(s) {
  const a = 244.5, b = 272.4; openings(s, a, b, [[246.4, 252.2], [253.8, 262], [265.4, 271.2]], 4.75, black, 330); block(s, 262.6, 264.4, 1, 8.1, 0, .14, pale); block(s, a, b, 7.94, 8.08, -.35, .06, dark);
  for (const [p, q] of [[a + .1, 262.6], [264.4, b]]) { block(s, p, q, 5.15, 5.65, 0, .07, red); block(s, p < 250 ? p : q - .8, p < 250 ? p + .8 : q, 1.1, 5.15, 0, .07, red); if (p < 250) block(s, q - .8, q, 1.1, 5.15, 0, .07, red); }
}
