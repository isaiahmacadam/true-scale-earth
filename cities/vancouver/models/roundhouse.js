// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The roundhouse in Yaletown, where the railway kept and turned its engines from 1888, a community centre since 1997: a front of ten bays with big
// doors in a quarter of a circle, brick halls behind it, the glass pavilion of Engine 374, the old turntable with a white sail on red masts.
// Measured in the 2016 federal laser scan: the circle (radius 24.7 m), front 14.2 m, brick hall 16.35 m, long hall with its ridge at 16.8 m, gym
// 16.9 m, pavilion 13.8 m, vents, the turntable (bridge at 6.0, pit at 4.2, wooden decks at 5.5 m), corners and ridge of the sail.
// Photos on Wikimedia Commons, looked at 2026-12-24: "YaletownRoundhouseExterior.JPG", James Kruk, 2012 (front, sail, red blocks), "Vancouver Roundhouse
// Community Arts and Recreation Centre.jpg", Bryson430 (doors, timbers, paving), "Roundhouse Community Arts & Recreation Centre (48888614848).jpg"
// and "(48888615008).jpg", GoToVan, 2019, and "... 2026.JPG", Canmenwalker (halls, entrance, lamps, letters).
// Guessed: gold letters in the pit, sizes of doors and windows to about 10 cm, windows of the gym, timbers of the pavilion, paving outside the photos, the
// arcade in the south and its shops (invented names). 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, len, near, pick, rnd } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { engine } from './engine-374.js';

// after dark the lamps over the doors shine down on them
const wash = (x, y, z) => z > 11.7 ? .03 : Math.round(6 * Math.max(.12, Math.min(1, (z - 4.6) / 5.6))) / 6 * .45;
const brick = { c: '#69453a', r: .92, finish: FINISH.brick }, cream = { c: '#d8cfb8', r: .8, glow: wash }, door = { c: '#6a6f7e', r: .75, glow: wash }, gate_ = { c: '#6a6f7e', r: .75, glow: .06 }, strap = { c: '#23242a', r: .6 }, wood = { c: '#7a372f', r: .85, finish: FINISH.ribs }, fascia = { c: '#70302a', r: .7 }, roof = { c: '#7b493d', r: .9 }, tin = { c: '#743a31', r: .8, finish: FINISH.ribs }, soffit = { c: '#5e2721', r: .9 }, bar = { c: '#8d92a0', r: .7 }, sash = { c: '#2c3034', r: .5, m: .3 }, vent = { c: '#33302d', r: .7, m: .2 }, letter = { c: '#f0ece0', r: .6, glow: .12 }, shade = { c: '#2a2f2d', r: .5, m: .3 }, bulb = { c: '#ffedc4', r: .4, glow: 1.4 };
const panes = [{ c: '#8d7a5b', r: .1, m: .1, glow: .4 }, { c: '#2f373d', r: .07, m: .5 }, { c: '#38424a', r: .07, m: .5 }, { c: '#29313a', r: .08, m: .5 }], clear = { c: '#c3d3d5', thin: true }, metal = { c: '#8f979b', r: .4, m: .5 }, deckOf = { c: '#a9adaf', r: .5, m: .3, glow: .05, finish: FINISH.ribs }, timber = { c: '#8f5d38', r: .7, glow: .08 }, floorOf = { c: '#7d5144', r: .85, glow: .12, finish: FINISH.pavers }, gravel = { c: '#8b8a86', r: 1 };
const paving = { c: '#7d5a52', r: .92, finish: FINISH.pavers }, slab = { c: '#aaa59b', r: .92, finish: FINISH.concrete }, coping = { c: '#8f8b83', r: .92, finish: FINISH.concrete }, planks = { c: '#8f8272', r: .85, finish: FINISH.boards }, black = { c: '#1f2022', r: .6, m: .3 }, stencil = { c: '#c99a45', r: .6, glow: .12 }, paint = { c: '#a02429', r: .45, m: .1 }, sail = { c: '#e9e4d8', r: .8, glow: .05 }, bench = { c: '#8e302d', r: .6 }, silver = { c: '#a9adaf', r: .4, m: .6 }, green = { c: '#4b5a55', r: .5, m: .4 };

const C = [-5.8, -1250], R = 24.7, Z = 5.98, { PI, cos, sin, hypot } = Math, pol = (a, r = R, z) => { const p = [C[0] + r * cos(a * PI / 180), C[1] + r * sin(a * PI / 180)]; if (z !== undefined) p.push(z); return p; };
export const at = { x: -45, y: -1243, radius: 82 };

// a flat piece with its corners counter-clockwise seen from outside
const fan = (F, f, p, d, st) => { for (let i = 1; i < p.length - 1; i++) F.tri(f(...p[0], d), f(...p[i], d), f(...p[i + 1], d), st); };
// four corners, turned so that they face away from a place
const face = (F, a, b, c, d, from, st) => { const u = [0, 1, 2].map((k) => c[k] - a[k]), v = [0, 1, 2].map((k) => d[k] - b[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n.reduce((s, w, k) => s + w * ((a[k] + b[k] + c[k] + d[k]) / 4 - from[k]), 0) > 0) F.quad(a, b, c, d, st); else F.quad(d, c, b, a, st); };

export function build(s) {
  const F = new Front(s).glass(clear), fine = []; front(s, F, fine); brickHall(s, F, fine); longHall(s, F, fine); gym(s, F, fine); pavilion(s, F, fine); plaza(s, F); shelter(s, F); arcade(s, F); F.done();
  near(s, [-22, -1240], 150, (d) => { const E = new Front(d); for (const make of fine) make(E, d); E.done(); });
  s.hem();
}

// the frames of a window's panes, only drawn near by
const lattice = (fine, f, x0, z0, x1, z1, nx, nz, d, st = bar, w = .045) => fine.push((E) => { for (let i = 0; i <= nx; i++) { const u = x0 + (x1 - x0) * i / nx; E.bar(f, u - w / 2, z0, u + w / 2, z1, d, d + .03, st); } for (let i = 0; i <= nz; i++) { const z = z0 + (z1 - z0) * i / nz; E.bar(f, x0, z - w / 2, x1, z + w / 2, d, d + .025, st); } });
const pane = (F, fine, f, u0, z0, u1, z1, nx, nz, id, { d = .03, st = sash, lit = .35, w = .06 } = {}) => { F.block(f, u0 - .07, z0 - .07, u1 + .07, z1 + .07, 0, d, st, { back: false }).rect(f, u0, z0, u1, z1, d + .012, pick(panes, lit, id, Math.round(u0 * 10), Math.round(z0 * 10))); lattice(fine, f, u0, z0, u1, z1, nx, nz, d + .012, st, w); };
// a lamp on a bent arm
function goose(F, s, f, u, z, d = .06) { const p = [[d, 0], [d + .28, .5], [d + .55, .86], [d + .85, .95], [d + 1.1, .78], [d + 1.16, .5]].map(([a, b]) => f(u, z + b, a)); for (let i = 0; i < 5; i++) s.rod(p[i], p[i + 1], .03, strap, 4); const q = f(u, z + .5, d + 1.16), n = 10, ring = (r, y) => Array.from({ length: n + 1 }, (_, i) => [q[0] + cos(i / n * 2 * PI) * r, q[1] + sin(i / n * 2 * PI) * r, q[2] + y]), a = ring(.07, .12), b = ring(.27, -.14); for (let i = 0; i < n; i++) F.quad(b[i], b[i + 1], a[i + 1], a[i], shade).tri([q[0], q[1], q[2] - .12], b[i + 1], b[i], bulb); s.sparks([[q[0], q[1], q[2] - .2]], { c: '#fff0cf', size: .7, power: .8 }); }

// the ten bays: seven with bevelled doors under braces of timber, three straight ones below the brick hall
function front(s, F, fine) {
  for (let k = 0; k < 10; k++) {
    const f = frame(pol(220 - 10 * k), pol(210 - 10 * k)), L = f.l, m = L / 2, e = .16, r = (z) => Z + z, arch = k < 7, id = 40 + k, g = (p) => p.map(([u, z]) => [u, r(z)]), flip = (p) => p.map(([u, z]) => [L - u, z]).reverse();
    F.rect(f, 0, r(-.5), L, r(.04), .04, strap); const T = arch ? 5.05 : 4.97, up = (u) => arch ? Math.min(5.05, 4.2 + (u - e) * .62) : T, leaf = arch ? [[e, 0], [m, 0], [m, T], [e + 1.37, T], [e, 4.2]] : [[e, 0], [m, 0], [m, T], [e, T]];
    if (arch) F.rect(f, 0, r(4), L, r(5.5), .01, pick(panes, .3, id));
    fan(F, f, g(leaf), .06, door); fan(F, f, g(flip(leaf)), .06, door);
    // windows: two tall ones at the bottom of every leaf, wide ones above them
    const wide = arch ? [[e + .28, 2.78, m - .2, 3.62]] : [2.78, 3.86].flatMap((z) => [[e + .28, z, e + .86, z + .85], [e + 1.2, z, e + 1.78, z + .85]]), tall = [[e + .28, .78, e + .86, 2.18], [e + 1.2, .78, e + 1.78, 2.18]];
    for (const [a, z0, b, z1] of [...tall, ...wide]) for (const [u0, u1] of [[a, b], [L - b, L - a]]) { F.rect(f, u0, r(z0), u1, r(z1), .075, pick(panes, .4, id, Math.round(u0 * 9), Math.round(z0 * 9))); lattice(fine, f, u0, r(z0), u1, r(z1), b - a > 1 ? 4 : 2, z1 - z0 > 1 ? 4 : arch ? 3 : 3, .075); }
    if (arch) { const w = [[e + .28, 3.98], [m - .2, 3.98], [m - .2, 4.86], [e + 1.38, 4.86], [e + .28, 4.19]]; for (const p of [w, flip(w)]) { fan(F, f, g(p), .075, pick(panes, .4, id, p === w ? 1 : 2)); fine.push((E) => { for (let i = 0; i < 5; i++) { const u = e + .28 + (m - .48 - e) * i / 4, v = p === w ? u : L - u; E.bar(f, v - .022, r(3.98), v + .022, r(Math.min(4.86, 4.19 + (u - e - .28) * .61)), .075, .105, bar); } for (const [z, a] of [[3.98, .28], [4.4, .62], [4.86, 1.38]]) { const x = [e + a, m - .2]; E.bar(f, p === w ? x[0] : L - x[1], r(z - .022), p === w ? x[1] : L - x[0], r(z + .022), .075, .1, bar); } }); } }
    // iron straps across the leaves and round the posts, the gap between the leaves
    F.block(f, m - .035, r(.1), m + .035, r(T), .06, .1, strap, { back: false }); for (const z of [.2, 2.42, 3.72]) F.block(f, e + .1, r(z), m - .12, r(z + .09), .06, .095, strap, { back: false }).block(f, m + .12, r(z), L - e - .1, r(z + .09), .06, .095, strap, { back: false });
    for (const u of [0, L]) { const [a, b] = u ? [L - e, L] : [0, e]; F.block(f, a, r(0), b, r(arch ? 5.5 : 4.97), .02, .14, cream, { back: false }); for (const z of [.05, 2.36, 3.68]) F.block(f, a, r(z), b, r(z + .19), .14, .165, strap, { back: false }); }
    if (arch) {
      // braces from the posts to the middle of the eave
      for (const p of [[[0, 4.24], [m, 5.24], [m, 5.5], [m - .22, 5.5], [0, 4.56]]]) for (const q of [p, flip(p)]) F.shape(f, g(q), .06, .15, cream);
      F.block(f, 0, r(5.36), L, r(5.5), .02, .13, cream, { back: false }).block(f, -.03, r(5.5), L + .03, r(5.84), -.4, .5, fascia, { back: false }).quad(f(0, r(5.84), .5), f(L, r(5.84), .5), f(L, r(5.96), -.4), f(0, r(5.96), -.4), roof); goose(F, s, f, m, r(5.02), .1);
    } else {
      F.block(f, 0, r(4.97), L, r(5.22), .02, .15, cream, { back: false }).rect(f, 0, r(5.22), L, 16.2, .03, wood).block(f, 0, 16.1, L, 16.42, -.3, .12, fascia, { back: true }); pane(F, fine, f, m - 1, 12.95, m + 1, 14.95, 5, 5, id, { d: .09 }); goose(F, s, f, m, r(4.9), .12);
      if (k === 7) F.block(f, 0, r(0), .22, 16.2, .02, .2, cream, { back: false });
    }
    const [x, y] = f(m, 0, 1.4); if (k % 2 === 0) s.lamp(x, y, Z, 4.6, { reach: 9, power: 1.2, glow: false }); s.solid([f(0, 0).slice(0, 2), f(L, 0).slice(0, 2)], arch ? 14 : 16, false);
  }
  // the band of windows above the middle bays, their roof, and the low roofs at both ends
  const V = (a) => { const d = [cos(a * PI / 180), sin(a * PI / 180)], p = [-54.5, -1227.3], v = [5.2, -59.2], t = ((p[0] - C[0]) * v[1] - (p[1] - C[1]) * v[0]) / (d[0] * v[1] - d[1] * v[0]); return pol(a, t); }, A0 = 212, A1 = 159.5, n = 10, ang = (i) => A0 + (A1 - A0) * i / n, in_ = R + .35;
  for (let i = 0; i < n; i++) { const f = frame(pol(ang(i), in_), pol(ang(i + 1), in_)), L = f.l; F.rect(f, 0, 11.85, L, 13.75, 0, pick(panes, .3, i, 77)); for (const u of [0, L]) F.block(f, u ? L - .08 : 0, 11.85, u ? L : .08, 13.75, 0, .12, cream, { back: false }); F.block(f, 0, 11.85, L, 11.98, 0, .1, cream, { back: false }).block(f, -.04, 13.75, L + .04, 14.2, -.2, .5, fascia, { back: true }); lattice(fine, f, .08, 11.95, L - .08, 13.75, 4, 4, .01, sash, .05);
    F.quad(pol(ang(i), R - .15, 14.2), pol(ang(i), 48.7, 12.78), pol(ang(i + 1), 48.7, 12.78), pol(ang(i + 1), R - .15, 14.2), roof).quad(pol(ang(i), 48.7, 12.78), [...V(ang(i)), 12.25], [...V(ang(i + 1)), 12.25], pol(ang(i + 1), 48.7, 12.78), roof); }
  for (const [a, side] of [[A0, 1], [A1, -1]]) { const from = pol(a - side * 5, 36, 12); face(F, pol(a, in_, 11.5), pol(a, 48.7, 10.5), pol(a, 48.7, 12.75), pol(a, in_, 14.15), from, tin); face(F, pol(a, 48.7, 10.5), [...V(a), 10.4], [...V(a), 12.25], pol(a, 48.7, 12.75), from, tin); face(F, pol(a + side * .4, R - .2, 13.75), pol(a + side * .3, 48.7, 12.4), pol(a + side * .3, 48.7, 12.82), pol(a + side * .4, R - .2, 14.22), from, fascia); F.quad(...(side > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2]).map((k) => [pol(a, R - .2, 14.2), pol(a + side * .4, R - .2, 14.22), pol(a + side * .3, 48.7, 12.82), pol(a, 48.7, 12.78)][k]), fascia); }
  F.flat([[...pol(159.5, R), 11.95], [...pol(155), 11.95], [...pol(150), 11.95], [-48.6, -1226.8, 10.85], [-54.5, -1227.3, 10.7], [...V(159.5), 10.7]], roof).flat([[...pol(220), 11.95], [...pol(216), 11.95], [...pol(212), 11.95], [...V(212), 10.7], [-49.3, -1286.5, 10.7], [-43.8, -1282.3, 10.85]], roof);
  // brick ends: along the lane in the south, and the short one towards the street
  const S = frame([-43.8, -1282.3], pol(220)), W = frame([-49.3, -1286.5], [-43.8, -1282.3]), N = frame([-48.6, -1226.8], [-54.5, -1227.3]); F.quad(S(0, 4.8), S(S.l, 4.8), S(S.l, 12.05), S(0, 10.95), brick).quad(S(0, 10.95, .06), S(S.l, 12.05, .06), S(S.l, 12.3, .06), S(0, 11.2, .06), fascia).quad(S(0, 11.2, .06), S(S.l, 12.3, .06), S(S.l, 12.3, -.3), S(0, 11.2, -.3), fascia).quad(S(S.l, 10.6, -.3), S(0, 10.6, -.3), S(0, 11.2, -.3), S(S.l, 12.3, -.3), brick).rect(W, 0, 4.8, W.l, 11, 0, brick).rect(N, 0, 4.8, N.l, 11, 0, brick);
  for (const u of [5, 10.5, 16, 21.5]) { goose(F, s, S, u, 9.2, .02); if (u < 20) pane(F, fine, S, u - 3.4, 7.3, u - 1.7, 9.1, 3, 4, 90 + u); } { const [x, y] = S(13, 0, 1.6); s.lamp(x, y, Z, 3.6, { reach: 9, power: .7, glow: false }); } s.solid([S(0, 0).slice(0, 2), S(S.l, 0).slice(0, 2)], 12, false); pane(F, fine, N, 2, 7.4, 4, 9.4, 4, 4, 99);
  // black vents on the roof
  for (const a of [168.5, 176, 184.5, 193, 203.5]) { const [x, y] = pol(a, 28.6); s.rod([x, y, 13.8], [x, y, 16], .16, vent, 8); s.rod([x, y, 16], [x, y, 16.12], .42, vent, 10); s.rod([x, y, 16.12], [x, y, 16.5], .24, vent, 8); }
  for (const [a, r, t] of [[177, 41.5, 0], [195.5, 41.6, .2]]) { const [x, y] = pol(a, r), c = cos(t), n_ = sin(t), q = (i, j) => [x + i * c - j * n_, y + i * n_ + j * c]; F.prism([q(-3.7, -1.5), q(3.7, -1.5), q(3.7, 1.5), q(-3.7, 1.5)], 12.8, 15.4, tin, roof); }
}

// the brick hall between the front and the pavilion, with its name towards the street
const H = { c: [-15, -1223.8], w: [-31.8, -1207.1], k: [-41.7, -1217], n: [-48.6, -1226.8] };
function brickHall(s, F, fine) {
  const top = 16.35, side = frame(pol(120), H.c), inner = frame(H.c, H.w), A = frame(H.w, H.k), B = frame(H.k, H.n), D = frame(H.n, pol(150)); for (const [f, z] of [[side, 4.8], [inner, 5.4], [A, 5], [B, 5], [D, 9.8]]) F.rect(f, 0, z, f.l, top, 0, brick).block(f, 0, top - .12, f.l, top + .06, -.35, .07, fascia, { ends: false, back: true });
  F.flat([...[120, 130, 140, 150].map((a) => pol(a, R + .02, 16.2)), H.n, H.k, H.w, H.c].map((p) => [p[0], p[1], 16.2]), roof); s.solid([pol(120), H.c, H.w, H.k, H.n], 16, false);
  [2.3, 5.4, 8.5, 11.6].forEach((u, i) => { pane(F, fine, A, u - .75, 10.7, u + .75, 12.1, 3, 3, 110 + i); if (i !== 1) pane(F, fine, A, u - .5, 6.75, u + .5, 9.1, 2, 5, 120 + i); }); [3.2, 8.4].forEach((u, i) => pane(F, fine, B, u - 1.35, 12.3, u + 1.35, 14.1, 5, 4, 130 + i)); pane(F, fine, B, 2.7, 6.75, 3.9, 9.9, 3, 7, 133); { const u = 9.4; F.block(B, u - 1.1, 5.4, u + 1.1, 8.4, 0, .08, door, { back: false }).block(B, u - .02, 5.9, u + .02, 8.4, .08, .11, strap, { back: false }); pane(F, fine, B, u - 1.1, 8.55, u + 1.1, 10.1, 4, 3, 134); goose(F, s, B, u, 10.4, .02); goose(F, s, A, 3.8, 9.6, .02); }
  for (const [t, h, z] of [['ROUNDHOUSE', 1.12, 14.2], ['COMMUNITY CENTRE', .66, 13.05]]) letters(F, A, t, 7 - textWidth(t, h) / 2, z, h, .12, letter, 1.75);
  // the light on the roof
  const L = [[-35, -1220.6], [-32.4, -1218.8], [-28.6, -1224.4], [-31.2, -1226.2]]; F.prism(L, 16.2, 18.5, tin, roof); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const f = frame(L[j], L[i]); F.block(f, -.25, 18.45, f.l + .25, 18.75, -.3, .25, fascia, { back: true }); if (f.l > 4) for (let k = 0; k < 4; k++) F.rect(f, .5 + k * 1.5, 16.9, 1.8 + k * 1.5, 18.2, .03, pick(panes, .3, k, i)); }
  const [x, y] = A(6, 0, 2); s.lamp(x, y, s.height([x, y]), 3.6, { reach: 9, power: .7, glow: false });
}

// the long hall behind the front: red roof with a row of windows along its ridge
function longHall(s, F, fine) {
  const O = [-65.3, -1228.1], a = [.0877, -.9961], b = [.9961, .0877], p = (w, u, z) => [O[0] + b[0] * w + a[0] * u, O[1] + b[1] * w + a[1] * u, z], U = 59.3, west = (u) => -10.8 - 1.9 * Math.min(1, u / 40), low = 4.8, M = 2.6, mz = 14.15;
  F.quad(p(-M, 0, mz), p(west(0), 0, 11.45), p(west(40), 40, 10.95), p(-M, 40, mz), roof).quad(p(-M, 40, mz), p(west(40), 40, 10.95), p(-12.7, U, 12.6), p(-M, U, mz), roof).quad(p(10.8, 0, 12.25), p(M, 0, mz), p(M, U, mz), p(10.8, U, 12.25), roof).quad(p(-M, 0, mz), p(-M, 2.8, mz), p(M, 2.8, mz), p(M, 0, mz), roof).quad(p(-M, 56.5, mz), p(-M, U, mz), p(M, U, mz), p(M, 56.5, mz), roof);
  // windows along the ridge
  const e = .5; for (const w of [-M, M]) { const f = w < 0 ? frame(p(w, 2.8), p(w, 56.5)) : frame(p(w, 56.5), p(w, 2.8)), n = 18; F.rect(f, 0, mz - .3, f.l, mz + .25, 0, fascia).rect(f, 0, 15.5, f.l, 15.75, 0, fascia); for (let i = 0; i < n; i++) F.rect(f, f.l * i / n, mz + .25, f.l * (i + 1) / n, 15.5, 0, pick(panes, .2, i, w)); fine.push((E) => { for (let i = 0; i <= n; i++) E.bar(f, Math.max(0, f.l * i / n - .05), mz + .25, Math.min(f.l, f.l * i / n + .05), 15.5, 0, .05, cream); }); const q = Math.sign(w), r = [p(0, 2.3, 16.8), p(0, 57, 16.8), p(w + q * e, 57, 15.55), p(w + q * e, 2.3, 15.55)]; face(F, ...r, p(0, 30, 10), roof); face(F, ...r.map((v) => [v[0], v[1], v[2] - .1]), p(0, 30, 30), soffit); }
  for (const [u, back] of [[2.8, 0], [56.5, 1]]) { const f = back ? frame(p(-M, u), p(M, u)) : frame(p(M, u), p(-M, u)), g = [[0, mz], [2 * M, mz], [2 * M, 15.7], [M, 16.72], [0, 15.7]]; fan(F, f, g, 0, panes[2]); for (const [i, j] of [[2, 3], [3, 4]]) { const [A, B] = [g[i], g[j]]; F.quad(f(A[0], A[1] - .05, .5), f(A[0], A[1] + .2, .5), f(B[0], B[1] + .2, .5), f(B[0], B[1] - .05, .5), fascia); } for (const x of [.9, 1.75, M, 3.45, 4.3]) F.bar(f, x - .04, mz, x + .04, 15.75 + (M - Math.abs(x - M)) * .37, 0, .06, sash); F.bar(f, 0, 15.1, 2 * M, 15.18, 0, .06, sash).block(f, 0, mz - .1, 2 * M, mz + .15, 0, .12, fascia, { back: false }); }
  // the gable towards Pacific Boulevard, with a round window
  const N = frame([-54.5, -1227.3], [-76.1, -1228.9]), l = N.l, c = 10.8, verge = (f, P, st = fascia) => { for (let i = 0; i < P.length - 1; i++) { const [[x0, z0], [x1, z1]] = [P[i], P[i + 1]]; F.quad(f(x0, z0 - .3, .16), f(x1, z1 - .3, .16), f(x1, z1 + .06, .16), f(x0, z0 + .06, .16), st).quad(f(x0, z0 + .06, .16), f(x1, z1 + .06, .16), f(x1, z1 + .06, -.1), f(x0, z0 + .06, -.1), st).quad(f(x0, z0 - .3, 0), f(x1, z1 - .3, 0), f(x1, z1 - .3, .16), f(x0, z0 - .3, .16), st); } };
  fan(F, N, [[0, low], [l, low], [l, 11.45], [c + M, mz], [c - M, mz], [0, 12.25]], 0, brick); verge(N, [[0, 12.25], [c - M, mz], [c + M, mz], [l, 11.45]]); { const ring = (r, k) => Array.from({ length: 20 }, (_, i) => [c + cos(i / 10 * PI) * r, 12.2 + sin(i / 10 * PI) * r]); fan(F, N, ring(1.28), .03, { ...brick, c: '#5a382e' }); fan(F, N, ring(1.02), .05, sash); fan(F, N, ring(.94), .065, panes[1]); fine.push((E) => { for (const t of [0, 1, 2, 3]) { const w = t * PI / 4, x = cos(w) * .94, y = sin(w) * .94, n = [-sin(w) * .03, cos(w) * .03]; E.quad(N(c - x - n[0], 12.2 - y - n[1], .09), N(c + x - n[0], 12.2 + y - n[1], .09), N(c + x + n[0], 12.2 + y + n[1], .09), N(c - x + n[0], 12.2 - y + n[1], .09), sash); } }); }
  for (const u of [3, 6.2, 9.2, 12.4, 15.4, 18.6]) pane(F, fine, N, u - 1.25, u > 7 && u < 14 ? 7 : 8, u + 1.25, 10, 5, u > 7 && u < 14 ? 5 : 4, Math.round(u * 7));
  // walls in the west and south, and the short wing across the south end
  const W = frame([-76.1, -1228.9], [-75.1, -1242.1]); F.quad(W(0, low), W(W.l, low), W(W.l, 11.25), W(0, 11.45), brick); verge(W, [[0, 11.45], [W.l, 11.25]]); for (const u of [2.6, 6.6, 10.6]) pane(F, fine, W, u - 1.2, 7.3, u + 1.2, 9.9, 5, 5, 200 + u);
  const K = [[-77.4, -1268.8], [-75.9, -1288.5], [-49.3, -1286.5]], X = frame(K[0], K[1]), S = frame(K[1], K[2]), Y = frame(p(-12.7, 40.6), K[0]), g = X.l / 2, e0 = S.l - 10.8; fan(F, X, [[0, low], [X.l, low], [X.l, 12.6], [g, 14.7], [0, 12.1]], 0, brick); verge(X, [[0, 12.1], [g, 14.7], [X.l, 12.6]]); F.rect(Y, 0, low, Y.l, 12.1, 0, brick); fan(F, S, [[0, low], [S.l, low], [S.l, 12.25], [e0 + M, mz], [e0 - M, mz], [0, 12.6]], 0, brick); verge(S, [[0, 12.6], [e0 - M, mz], [e0 + M, mz], [S.l, 12.25]]);
  const top = [...X(g, 14.7)], far = p(-1, 49.5, 14.7), n0 = [...K[0], 12.1], n1 = p(-7, 40.2, 12.1), s0 = [...K[1], 12.6], s1 = p(-3, U, 13.9); F.quad(top, n0, n1, far, roof).quad(s0, top, far, s1, roof); { const q = (i, j) => X(g + j, 0, -i).slice(0, 2); F.prism([q(.3, -1.7), q(5.6, -1.7), q(5.6, 1.7), q(.3, 1.7)], 13.9, 16.3, tin, roof); }
  for (const u of [3.5, 8, 12.5, 16.5]) pane(F, fine, X, u - 1.2, 7.3, u + 1.2, 9.9, 5, 5, 210 + u); for (let u = 3; u < S.l - 1; u += 4.1) pane(F, fine, S, u - 1.2, 7.3, u + 1.2, 9.9, 5, 5, 230 + Math.round(u)); goose(F, s, N, l / 2, 10.2, .02); { const [x, y] = N(l / 2, 0, 2); s.lamp(x, y, s.height([x, y]), 3.6, { reach: 9, power: .7, glow: false }); }
  s.solid([H.n, [-54.5, -1227.3], [-76.1, -1228.9], [-75.1, -1242.1]], 12, false); s.solid([K[0], K[1], K[2], [-43.8, -1282.3]], 12, false);
}

// the gym in the west, the low part between it and the long hall, and the steel trellis over the sidewalk
function gym(s, F, fine) {
  const G = [[-88.6, -1225.4], [-112.3, -1234.6], [-100.3, -1265.2], [-77.9, -1257]], low = 4.8, top = 16.9, w = [0, 1, 2, 3].map((i) => frame(G[i], G[(i + 1) % 4])); F.flat(G.map((p) => [...p, 16.35]), roof); for (const f of w) F.rect(f, 0, low, f.l, top, 0, brick).block(f, 0, top - .15, f.l, top + .08, -.35, .08, fascia, { back: true }); s.solid(G, top);
  const T = [[-99.4, -1264.9], [-96.2, -1274.5], [-89.6, -1272.1], [-92.9, -1262.5]]; F.prism(T, low, 15.4, brick, roof); s.solid(T, 15); F.prism([[-74.6, -1242.1], [-79.5, -1242.5], [-77.9, -1257], [-92.9, -1262.5], [-90.8, -1268.8], [-72.4, -1268.8]], low, 10.95, brick, roof); s.solid([[-75.1, -1242.1], [-79.5, -1242.5]], 11, false); s.solid([[-90.8, -1268.8], [-77.4, -1268.8]], 11, false);
  for (let u = 2.6; u < w[0].l - 2; u += 4.2) pane(F, fine, w[0], u - 1.4, 7.2, u + 1.4, 9.4, 5, 4, 300 + Math.round(u)); for (let u = 3; u < w[1].l - 2; u += 5.4) { pane(F, fine, w[1], u - 1.4, 12.9, u + 1.4, 14.7, 5, 3, 320 + Math.round(u)); pane(F, fine, w[1], u - 1.4, 7.2, u + 1.4, 9.4, 5, 4, 340 + Math.round(u)); } for (const u of [5, 12, 19]) pane(F, fine, w[3], u - 1.3, 12.9, u + 1.3, 14.7, 5, 3, 360 + u); { const f = frame([-90.8, -1268.8], [-77.4, -1268.8]); for (const u of [2.5, 6.2, 9.9]) pane(F, fine, f, u - 1.3, 7, u + 1.3, 9.2, 5, 4, 380 + Math.round(u)); }
  // bent ribs from the wall carry eight steel beams
  const f = w[0]; for (let i = 0; i <= 8; i++) { const u = .5 + (f.l - 1) * i / 8, arc = Array.from({ length: 7 }, (_, k) => { const t = k / 6 * PI / 2; return [.15 + 4.6 * (1 - cos(t)), 10 + 5.1 * sin(t)]; }); for (let k = 0; k < 6; k++) { const [[d0, z0], [d1, z1]] = [arc[k], arc[k + 1]]; s.rod(f(u, z0, d0), f(u, z1, d1), .07, green, 4); } F.block(f, u - .07, 15.1, u + .07, 15.38, 0, 6.1, green); } for (let k = 0; k < 8; k++) F.block(f, -.4, 15.38, f.l + .4, 15.6, .35 + k * .8, .5 + k * .8, green);
}

// the glass pavilion, open to all sides but the brick one, with timber trees under its roof and the engine in the middle
function pavilion(s, F, fine) {
  const N = [-23, -1198.2], u_ = [.709, -.705], v_ = [-.703, -.711], q = (u, v, z) => [N[0] + u_[0] * u + v_[0] * v, N[1] + u_[1] * u + v_[1] * v, ...(z === undefined ? [] : [z])], L = 23.7, B = 12.5, g = 6.3, under = 13.3;
  s.ground([q(0, 0, g), q(0, B, g), q(L, B, g), q(L, 0, g)], floorOf); F.flat([q(1.7, 4.6, g + .03), q(1.7, 6.8, g + .03), q(20.6, 6.8, g + .03), q(20.6, 4.6, g + .03)], gravel);
  const sides = [frame(q(0, 0), q(0, B)), frame(q(L, B), q(L, 0)), frame(q(L, 0), q(0, 0))]; sides.forEach((f, i) => {
    F.block(f, 0, 4.9, f.l, g + .35, -.15, .12, coping, { back: true }); const n = Math.round(f.l / 1.5), gate = i === 1; F.rect(f, 0, g + .35, f.l, under, 0, clear); for (let k = 0; k <= n; k++) { const u = Math.min(f.l - .06, Math.max(.06, f.l * k / n)); F.block(f, u - .035, g + .35, u + .035, under, -.09, .06, sash, { back: true, top: false, under: false }); } for (const z of [8.7, 11, 13.1]) F.block(f, 0, z, f.l, z + .09, -.08, .09, silver, { back: true, ends: false });
    if (gate) { for (let k = 0; k < 4; k++) { const a = 2.3 + k * 2; F.block(f, a, g, a + 1.96, g + 3.6, .1, .2, gate_, { back: true }); for (const z of [.5, 1.55, 2.6]) for (const x of [.22, 1.06]) { F.rect(f, a + x, g + z, a + x + .68, g + z + .8, .21, pick(panes, .5, k, z * 10, x * 10)); lattice(fine, f, a + x, g + z, a + x + .68, g + z + .8, 2, 3, .21, bar); } } }
    s.solid([f(0, 0).slice(0, 2), f(f.l, 0).slice(0, 2)], 13, false); });
  // the roof: thin edge of metal far out, boards of steel on beams below
  const o = 1.15, E = [q(-o, -o), q(-o, B), q(L + o, B), q(L + o, -o)], h = (p) => 13.62 + ((p[0] - N[0]) * v_[0] + (p[1] - N[1]) * v_[1]) * .012; F.flat(E.map((p) => [...p, h(p) + .32]), roof).flat(E.map((p) => [...p, h(p)]), deckOf, false); for (const [i, j] of [[0, 1], [2, 3], [3, 0]]) { const f = frame(E[i], E[j]); F.quad(f(0, h(E[i]) - .06, .02), f(f.l, h(E[j]) - .06, .02), f(f.l, h(E[j]) + .4, .02), f(0, h(E[i]) + .4, .02), metal).quad(f(f.l, h(E[j]) - .06, -.03), f(0, h(E[i]) - .06, -.03), f(0, h(E[i]) + .4, -.03), f(f.l, h(E[j]) + .4, -.03), metal); }
  fine.push((D, d) => {
    const beam = (a, b, w, t) => { const f = frame(a, b), z = (p) => h(p) - .03; D.quad(f(0, z(a) - t, w / 2), f(f.l, z(b) - t, w / 2), f(f.l, z(b), w / 2), f(0, z(a), w / 2), timber).quad(f(f.l, z(b) - t, -w / 2), f(0, z(a) - t, -w / 2), f(0, z(a), -w / 2), f(f.l, z(b), -w / 2), timber).quad(f(0, z(a) - t, -w / 2), f(f.l, z(b) - t, -w / 2), f(f.l, z(b) - t, w / 2), f(0, z(a) - t, w / 2), timber); };
    for (const v of [2, 6.2, 10.4]) beam(q(-.9, v), q(L + .9, v), .24, .42); for (let i = 0; i <= 11; i++) beam(q(.3 + i * 2.1, -.9), q(.3 + i * 2.1, B - .05), .14, .24);
    for (const u of [3.2, 11.8, 20.4]) for (const v of [2, 10.4]) { const c = q(u, v); d.rod([...c, g], [...c, 13.2], .2, timber, 4); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = q(u + i * 2.4, v + j * (j * (v - 6) > 0 ? 1.6 : 2.4)); d.rod([...c, 10.6], [...r, 13.05], .14, timber, 4); } }
    engine(D, [...q(2.4, 5.7), g + .16], [-u_[0], -u_[1]]); for (const u of [5, 10, 15, 20]) for (const v of [3.4, 8.6]) { const p = q(u, v, 12.2); d.rod(p, [p[0], p[1], 13.3], .015, strap, 3); d.rod([p[0], p[1], 12.05], p, .2, shade, 8); d.kit.ball(.12, bulb, p[0], 12.02, -p[1], 6); }
    // pictures of the railway on the brick wall
    const f = frame(H.c, H.w); for (let i = 0; i < 9; i++) { const x = 3 + i * 2.1, a = .5 + rnd(i, 4) * .35, z = 7.7 + rnd(i, 5) * .5; D.block(f, x - a, z, x + a, z + .95, 0, .05, strap, { back: false }).rect(f, x - a + .07, z + .07, x + a - .07, z + .88, .06, i % 3 ? coping : cream); } for (const x of [4.5, 9.5, 14.5, 19.5]) D.rect(f, x - .9, 11, x + .9, 12.4, .03, panes[1]); });
  for (const [u, v] of [[6, 2.5], [17, 2.5]]) { const [x, y] = q(u, v); s.lamp(x, y, g, 5.6, { reach: 10, power: .9, glow: false }); }
}

// the plaza: strips of brick and concrete that run to the turntable, its bridge, the pit and two wooden decks
const TT = [-6.2, -1250.5], TD = [.357, .934], TN = [.934, -.357], RIM = 13.5, tt = (o, l, z) => [TT[0] + TN[0] * o + TD[0] * l, TT[1] + TN[1] * o + TD[1] * l, ...(z === undefined ? [] : [z])];
function plaza(s, F) {
  const rim = (a, r = RIM, z = 6) => [TT[0] + cos(a * PI / 180) * r, TT[1] + sin(a * PI / 180) * r, z], arc = (o0, o1, z, end) => { const p = [], b = (o) => Math.sqrt(RIM * RIM - o * o), t0 = Math.atan2(b(o0), o0), t1 = Math.atan2(b(o1), o1), at_ = (t) => tt(cos(t) * RIM, sin(t) * RIM, z), n = 14; for (let i = 0; i <= n; i++) p.push(at_(t1 + (t0 - t1) * i / n)); for (let i = 0; i <= n; i++) p.push(at_(-t0 + (t0 - t1) * i / n)); return p; };
  // paving up to the doors; elsewhere a ring that runs out into the paving of the city
  for (let i = 0; i < 40; i++) { const a = 112 + i * 2.7, b = a + 2.7, st = i % 2 ? slab : paving, foot = (w) => { const p = pol(w, R + .02); return [...p, 6]; }, from = (w) => { const p = pol(w), t = Math.atan2(p[1] - TT[1], p[0] - TT[0]) * 180 / PI; return rim(t, RIM + .9); }; s.ground([from(a), from(b), foot(b), foot(a)], st); }
  const turn = (w) => { const p = pol(w); return Math.atan2(p[1] - TT[1], p[0] - TT[0]) * 180 / PI; }, t1 = turn(112), t0 = turn(220) - 360, rows = []; for (let i = 0; i <= 30; i++) { const t = t0 + (t1 - t0) * i / 30, e = rim(t, i === 0 ? 16.2 : i === 30 ? 16.2 : 17.2); rows.push([rim(t, RIM + .9), [e[0], e[1], null]]); } s.run(rows, [paving], { step: 9 });
  s.run(Array.from({ length: 73 }, (_, i) => [rim(i * 5, RIM), rim(i * 5, RIM + .9)]), [coping], { step: 9 });
  // the decks, the bridge between two black girders, the pit
  s.ground(arc(-RIM + .01, -2.25, 5.5), planks).ground(arc(6.4, RIM - .01, 5.5), planks); const B = 13.2; s.ground([tt(-2.25, -B, 6), tt(2, -B, 6), tt(2, B, 6), tt(-2.25, B, 6)], slab).ground(arc(2, 6.4, 4.2), coping);
  for (let i = 0; i < 72; i++) { const f = frame(rim(i * 5 + 5), rim(i * 5)); F.rect(f, 0, 4.1, f.l, 5.99, 0, coping); }
  const G = frame(tt(2, -B), tt(2, B)), Q = frame(tt(-2.25, B), tt(-2.25, -B)), P = frame(tt(6.4, B), tt(6.4, -B)); F.block(G, .3, 4.1, G.l - .3, 6.62, -.12, .1, black, { back: true }).block(G, .3, 6.55, G.l - .3, 6.68, -.2, .2, black, { back: true }).block(G, .3, 4.5, G.l - .3, 4.62, .1, .22, black).rect(Q, 0, 5.3, Q.l, 6, .02, black).rect(P, 1.2, 4.1, P.l - 1.2, 5.52, 0, coping); for (let i = 0; i <= 16; i++) { const u = .6 + i * (G.l - 1.2) / 16; if (i !== 8) F.block(G, u - .03, 4.62, u + .03, 6.55, .1, .18, black, { back: false }); }
  const word = (t, k) => [...t].forEach((c, i) => letters(F, G, c, .6 + 1.575 * (k + i + .5) - textWidth(c, .85) / 2, 5.25, .85, .13, stencil, 1.5)); word('SAFETY', 1); word('FIRST', 10);
  s.railing([tt(6.55, 11.2, 5.5), tt(6.55, 2.2, 5.5)], 1.1, silver, 1.6).railing([tt(6.55, -2.2, 5.5), tt(6.55, -11.2, 5.5)], 1.1, silver, 1.6).railing([tt(-2.1, -12.6, 6), tt(-2.1, 12.6, 6)], 1.05, black, 2.4); s.solid([tt(2, -B), tt(2, B)], 6.7, false); s.solid([tt(6.55, -11.4), tt(6.55, 11.4)], 6.6, false);
  // red benches and the old levers of the switches
  for (const [o, l, a] of [[-10.6, -5.2, 26], [-11.6, 2.5, -12], [-8, 9, -48], [10.4, 5, 24], [10.8, -4, -20]]) { const [x, y] = tt(o, l), w = Math.atan2(TD[1], TD[0]) + a * PI / 180; s.box(x, y, 5.5, 3.4, .62, .48, bench, w); s.box(x - cos(w - PI / 2) * Math.sign(o) * -.25, y - sin(w - PI / 2) * Math.sign(o) * -.25, 5.98, 3.4, .14, .42, bench, w); }
  for (const t of [100, 122, 146, 170, 194, 218]) { const [x, y] = rim(t, RIM + 1.25); s.box(x, y, 6, .5, .5, .12, black, t); s.rod([x, y, 6.1], [x, y, 6.55], .13, black, 7); s.rod([x, y, 6.5], [x + .1, y + .06, 7.25], .035, black, 5); s.rod([x, y, 6.62], [x, y, 6.74], .2, black, 8); }
}

// the white sail over the turntable: one bent mast in the pit, a ridge beam, two arms on legs
function shelter(s, F) {
  const plane = frame(tt(10, 0), tt(-10, 0)), u = (o) => 10 - o, m = { o: 6.85, z: 13.35 }, ridge = (t) => [6.85 - 19.45 * t, 0, 13.35 + (16.05 - 13.35) * t + 3.6 * t * (1 - t)], A = [-2.8, 10.9, 11], B = [-2.4, -11.3, 10.2];
  const slabOf = (p, d) => F.shape(plane, p.map(([o, z]) => [u(o), z]), -d, 0, paint).shape(frame(tt(-10, 0), tt(10, 0)), p.map(([o, z]) => [o + 10, z]), -d, 0, paint); { const [x, y] = tt(3.9, 0); s.rod([x, y, 4.1], [x, y, 5.35], 1.35, coping, 20); }
  F.shape(plane, [[4.85, 5.3], [3.1, 8.3], [2.95, 9.5], [4.1, 12.9], [4.6, 13.6], [2.6, 13.9], [1.65, 9.6], [2.1, 8.2], [3, 5.3]].map(([o, z]) => [u(o), z]), -.32, .32, paint); F.shape(frame(tt(-10, 0), tt(10, 0)), [[4.85, 5.3], [3.1, 8.3], [2.95, 9.5], [4.1, 12.9], [4.6, 13.6], [2.6, 13.9], [1.65, 9.6], [2.1, 8.2], [3, 5.3]].map(([o, z]) => [o + 10, z]), .3, .325, paint);
  const beam = (a, b, w, h) => { const p = tt(...a), q = tt(...b), f = frame(p, q); for (const [d, st] of [[w / 2, 1], [-w / 2, -1]]) { const c = [f(0, a[2] - h, d), f(f.l, b[2] - h, d), f(f.l, b[2], d), f(0, a[2], d)]; F.quad(...(st > 0 ? c : [c[1], c[0], c[3], c[2]]), paint); } F.quad(f(0, a[2], w / 2), f(f.l, b[2], w / 2), f(f.l, b[2], -w / 2), f(0, a[2], -w / 2), paint).quad(f(0, a[2] - h, -w / 2), f(f.l, b[2] - h, -w / 2), f(f.l, b[2] - h, w / 2), f(0, a[2] - h, w / 2), paint); F.quad(f(0, a[2] - h, -w / 2), f(0, a[2] - h, w / 2), f(0, a[2], w / 2), f(0, a[2], -w / 2), paint).quad(f(f.l, b[2] - h, w / 2), f(f.l, b[2] - h, -w / 2), f(f.l, b[2], -w / 2), f(f.l, b[2], w / 2), paint); };
  for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((k) => ridge(k / 8)).map(([o, l, z]) => [o, l, z - .14]); beam(a, b, .34, .5 - i * .035); } const node = [ridge(.27)[0], 0, ridge(.27)[2] - .5];
  for (const E of [A, B]) { const a = (t) => [0, 1, 2].map((k) => node[k] + (E[k] - node[k]) * t - (k === 2 ? .15 : 0)); beam(a(0), a(1.02), .3, .42); const top = a(.74), foot = [E[0] - .9, E[1] * .93, 5.5]; s.rod(tt(...top.map((v, k) => k === 2 ? v - .3 : v)), tt(...foot), .13, paint, 6); s.box(...tt(foot[0], foot[1]), 5.5, .5, .5, .1, strap, .4); }
  // the cloth: two bent triangles, each drawn from above and from below
  const T = ridge(1), M = ridge(0), mid = [(T[0] + M[0]) / 2, 0, (T[2] + M[2]) / 2 + 1.8], n = 9; for (const E of [A, B]) { const c0 = [.5, E[1] * .36, 12.95], c1 = [-5.2, E[1] * .36, 13.7], at_ = (i, j, d) => { const a = i / n, b = j / n, c = 1 - a - b; return tt(...[0, 1, 2].map((k) => c * c * M[k] + a * a * T[k] + b * b * E[k] + 2 * a * c * mid[k] + 2 * b * c * c0[k] + 2 * a * b * c1[k] + (k === 2 ? d : 0))); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) for (const p of [[[i, j], [i + 1, j], [i, j + 1]], ...(j < n - i - 1 ? [[[i + 1, j], [i + 1, j + 1], [i, j + 1]]] : [])]) for (const top of [1, 0]) { let [a, b, c] = p.map((q) => at_(...q, top ? .05 : 0)); const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (w > 0 !== !!top) [b, c] = [c, b]; F.tri(a, b, c, sail); } }
  for (const o of [-6, 0]) for (const l of [-4, 4]) { const [x, y] = tt(o, l); s.lamp(x, y, 5.5, 6, { reach: 8, power: .5, glow: false }); }
}

// brick arcade that closes the circle in the south, with small shops behind its posts
function arcade(s, F) {
  // four sections on the circle and a straight one that leads on to Davie Street; every section is [points of the open side, points of the back]
  const names = [['The Slow Train', 'Noodle Junction'], ['', 'Switch Yard Cycles'], ['Whistle Stop Bakery', 'Caboose Cuts'], ['Last Stop Laundry', ''], ['Sleeper Car Mattresses', 'Dining Car No. 5']], O = [-5.2, -1249.2], q = (a, r) => [O[0] + cos(a * PI / 180) * r, O[1] + sin(a * PI / 180) * r], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const a0 = 238.5, da = 20.4, a1 = a0 + 4 * da, end = [20.6, -1254.9], far = [23.3, -1257.7], parts = names.map((_, k) => Array.from({ length: k < 4 ? 6 : 4 }, (_, i) => k < 4 ? [22.6, 25, 26.5].map((r) => q(a0 + da * (k + i / 5), r)) : [mix(q(a1, 22.6), end, i / 3), mix(q(a1, 25), mix(end, far, .62), i / 3), mix(q(a1, 26.5), far, i / 3)]));
  parts.forEach((P, k) => { const A = P[0], B = P.at(-1), f = frame(B[1], A[1]), back = frame(A[2], B[2]); F.rect(back, 0, 4.9, back.l, 10.3, 0, brick); row(F, s, f, 9.55, names[k], { wall: brick, high: 2.9, deep: 1.2, id: 500 + k * 3, ends: .5 }); s.solid([B[1], A[1]], 10, false);
    P.forEach((c, i) => { const d = P[i + 1], w = Math.atan2(c[2][1] - c[0][1], c[2][0] - c[0][0]), [x, y] = mix(c[0], c[2], .1); if (d || k === 4) s.box(x, y, 5.4, .62, .62, 4.1, brick, w); if (!d) return; const o = [c[0], d[0], d[2], c[2]], g = frame(d[0], c[0]); F.flat(o.map((p) => [...p, 10.3]), tar).flat(o.map((p) => [...p, 9.45]), coping, false).rect(g, 0, 9.45, g.l, 10.42, 0, brick).block(g, 0, 10.35, g.l, 10.5, -.3, .06, coping, { back: true, ends: false }); }); });
  for (const [c, last] of [[parts[0][0], false], [parts[4].at(-1), true]]) { const f = last ? frame(c[2], c[0]) : frame(c[0], c[2]), g = last ? frame(c[2], c[1]) : frame(c[1], c[2]); F.rect(f, 0, 9.45, f.l, 10.42, 0, brick).rect(g, 0, 4.9, g.l, 9.45, 0, brick); }
}
const tar = { c: '#77736c', r: .95 };
