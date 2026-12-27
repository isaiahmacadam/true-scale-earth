// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The corner of Broadway and Cambie Street: the entrance of Broadway-City Hall station (2009) under its swooping timber roof, the
// fence round the subway site behind it, the glass bank building across Cambie, and a small burger place with a billboard.
// Measured in the federal laser scan (Lower Mainland 2016, tiles marked 2018) to about 20 cm: every height along the station roof, the
// concrete wall, the levels of the sidewalk, the burger place and the billboard. Outline of the glass building: Overture Maps 2026-12.
// Read from photos (Wikimedia Commons, October 2025 and February 2026): materials, the doorway, the kiosk, the blue mesh and the
// painted boards. The two buildings that the scan still shows east of the station are gone, the subway station is built there.
// Guessed: the front of the glass building (three floors, no photo), what stands inside the station and behind the fence, how far the
// fence still reaches in December 2026. Names and the drawings on the boards are our own, the transit operator's sign is a plain train.
// 3D made with: Claude Opus 5.6, GPT-6.3 Astra
import { FINISH } from '../../../src/world/site.js';
import { Front, ccw, frame, inset, near, pick, rnd, walls } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const concrete = { c: '#9b978d', r: .92, finish: FINISH.formwork }, smooth = { c: '#aba79d', r: .9, finish: FINISH.concrete }, timber = { c: '#7d5230', r: .7, finish: FINISH.strips, run: Math.PI / 2 }, metal = { c: '#8f9699', r: .4, m: .5 }, edge = { c: '#a9aeb0', r: .4, m: .5 }, frameS = { c: '#7d8587', r: .45, m: .5 }, black = { c: '#1d1f20', r: .5, m: .4 };
const blue = { c: '#23479b', r: .5, glow: .5 }, white = { c: '#eceeec', r: .5, glow: .9 }, floor = { c: '#8b8a85', r: .6, finish: FINISH.tiles, glow: .03 }, lit = { c: '#d9d5c8', r: .7, glow: .25 }, dark = { c: '#23262a', r: .6 }, screenS = { c: '#7fb4d8', r: .4, glow: 1 }, mesh = { c: '#152f72', r: .9 }, meshB = { c: '#1a3a85', r: .9 }, roofS = { c: '#7c8184', r: .6, m: .3, finish: FINISH.ribs };
const slab = { c: '#e2e2dd', r: .7 }, line = { c: '#4c5457', r: .4, m: .5 }, glass = { c: '#aebfc2', thin: true }, gravel = { c: '#8b8982', r: .95 }, brown = { c: '#6d4a33', r: .8 }, orange = { c: '#d4672a', r: .6, glow: .5 }, cream = { c: '#e3dccb', r: .8 }, soft = { c: '#c9ccc9', r: .5, m: .2 };
const panes = [{ c: '#67665a', r: .07, m: .4, glow: .7 }, { c: '#4b6470', r: .05, m: .5 }, { c: '#577280', r: .05, m: .5 }, { c: '#3f5661', r: .05, m: .5 }], shop = [{ c: '#d8bb85', r: .4, glow: .9 }, { c: '#7a7462', r: .3, glow: .7 }, { c: '#8b8f88', r: .3, glow: .7 }];

// u runs east along Broadway and v north, turned by a little more than one degree like the streets
const C = [470, -2418], A = -1.17 * Math.PI / 180, K = Math.cos(A), S = Math.sin(A), pt = (u, v, z) => { const p = [C[0] + u * K - v * S, C[1] + u * S + v * K]; if (z !== undefined) p.push(z); return p; };
const wall = (a, b) => frame(pt(...a), pt(...b)), box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], out = (p) => p.map((q) => pt(...q));
const curve = (list) => (v) => { let i = 0; while (i < list.length - 2 && v < list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]], t = (v - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; };

export const at = { x: 465, y: -2405, radius: 95 };

export function build(s) {
  const F = new Front(s).glass(glass), fine = []; station(s, F, fine); fences(s, F, fine); bank(s, F, fine); burgers(s, F, fine); F.done(); s.ledges(smooth, 21);
  near(s, [440, -2392], 260, (d) => { const E = new Front(d); for (const f of fine) f(E, d); E.done(); });
}

// The roof is a long sheet, high towards Cambie Street and low at the wall, dipping in the middle. Heights every few metres from the scan.
const WEST = curve([[16.6, 29.75], [13, 29.4], [9, 29.18], [5, 28.95], [2, 28.8], [-1, 28.8], [-4, 28.95], [-7, 29.15], [-10, 29.5], [-14.5, 29.98]]), EAST = curve([[16.6, 28.55], [13, 28.2], [9, 27.98], [5, 27.7], [2, 27.54], [-1, 27.54], [-4, 27.8], [-7, 28.35], [-10, 28.95], [-14.5, 29.85]]);
const U0 = -5.45, U1 = 4.4, Z = 23.45, TOP = 30.55, over = (u, v) => WEST(v) + (EAST(v) - WEST(v)) * (u - U0) / (U1 - U0);
function station(s, F, fine) {
  const N = 20, vs = Array.from({ length: N + 1 }, (_, i) => 16.6 - i * 31.1 / N), T = .42;
  for (let i = 0; i < N; i++) {
    const [a, b] = [vs[i], vs[i + 1]], q = (u, v, d = 0) => pt(u, v, over(u, v) - d), p = [q(U0, b), q(U1, b), q(U1, a), q(U0, a)];
    s.roofs.push(Math.max(...p.map(v => v[2])), 1, 4, ...p.flatMap(([x, y]) => [x, y]), 2, ...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
    s.panel(...p, roofS); s.panel(q(U0, a, T), q(U1, a, T), q(U1, b, T), q(U0, b, T), timber);
    for (const [u, e] of [[U0, 1], [U1, -1]]) e > 0 ? s.panel(q(u, a, T + .06), q(u, b, T + .06), q(u, b, -.06), q(u, a, -.06), edge) : s.panel(q(u, b, T), q(u, a, T), q(u, a), q(u, b), edge);
  }
  for (const [v, d] of [[16.6, 1], [-14.5, -1]]) { const q = (u, z) => pt(u, v, over(u, v) - z); d > 0 ? s.panel(q(U1, T + .06), q(U0, T + .06), q(U0, -.06), q(U1, -.06), edge) : s.panel(q(U0, T + .06), q(U1, T + .06), q(U1, -.06), q(U0, -.06), edge); }
  for (let v = 15; v > -14; v -= 3.2) { const q = (u, d) => pt(u, v, over(u, v) - T - d); s.rod(q(U0 + .5, .16), q(U1, .3), .15, metal, 4); s.rod(q(-3.7, .9), q(U0 + .9, .2), .06, metal, 4); const p = q(-4.6, .25); s.lamp(p[0], p[1], p[2], 5, { reach: 7, power: .5, glow: false }); }
  // the tall wall of raw concrete that the roof leans against
  F.prism(out(box(4.8, -12.3, 6, 17)), 21.5, TOP, concrete); s.solid(out(box(4.8, -12.3, 6, 17)), TOP); F.prism(out(box(4.4, -14.3, 5, -12.3)), 25, 29.4, smooth);
  // Cambie Street: a concrete base that steps up with the sidewalk, glass above it up to the roof
  const g = (v) => s.height(pt(-4.6, v)), W = -3.7, steps = [13.4, 10.4, 7.4, 4.4, 1.4, -1.6, -4.6, -7.6, -10.6, -13.6]; for (let i = 0; i < 9; i++) {
    const [a, b] = [steps[i], steps[i + 1]], f = wall([W, a], [W, b]), foot = i < 3 ? 26.55 : Math.max(g(b) + .75, 26.55), top = (u) => over(W, a - u) - T; F.rect(f, 0, 22, f.l, foot, 0, i < 3 ? dark : smooth); F.quad(f(0, foot, 0), f(f.l, foot, 0), f(f.l, top(f.l), 0), f(0, top(0), 0), glass); s.rod(f(0, foot), f(0, top(0)), .06, frameS, 4); s.rod(f(f.l / 2, foot), f(f.l / 2, top(f.l / 2)), .03, frameS, 4); s.rod(f(0, foot + .03), f(f.l, foot + .03), .05, frameS, 4);
  } s.walls.push(...pt(W, 13.4), ...pt(W, -13.6), 29);
  { const f = wall([W, -13.6], [4.4, -13.6]); F.rect(f, 0, 24, f.l, 27.6, 0, smooth); F.quad(f(0, 27.6, 0), f(f.l, 27.6, 0), f(f.l, over(4.4, -13.6) - T, 0), f(0, over(W, -13.6) - T, 0), glass); s.walls.push(...pt(W, -13.6), ...pt(4.8, -13.6), 29.5); for (let i = 1; i < 6; i++) s.rod(f(i * f.l / 6, 27.6), f(i * f.l / 6, over(W + i * 1.35, -13.6) - T), .035, frameS, 4); }
  // the glass kiosk at the corner, with a flat roof that runs on along the side
  const k = [[W, 5.2], [W, 13.7], [-1.5, 13.7], [-1.5, 14.1], [-4.75, 14.1], [-4.75, 5.2]]; F.prism(out(k), 26.45, 26.7, edge, edge, true); const kw = wall([-4.7, 14], [-4.7, 5.3]), kn = wall([-1.5, 14], [-4.7, 14]);
  for (const [f, n] of [[kw, 5], [kn, 2]]) for (let i = 0; i < n; i++) { const a = i * f.l / n, b = a + f.l / n, m = Math.max(Z, f === kw ? g(14 - b) : Z) + .75; F.rect(f, a, 22.4, b, m, .04, smooth).rect(f, a, m, b, 26.45, 0, pick(shop, .7, 5, i, n)).bar(f, a, m, a + .08, 26.45, 0, .07, frameS).bar(f, b - .08, m, b, 26.45, 0, .07, frameS).bar(f, a, m, b, m + .08, 0, .07, frameS).bar(f, a, 25.6, b, 25.66, 0, .06, frameS); }
  F.rect(wall([-1.5, 13.4], [-1.5, 14]), 0, 22.4, .6, 26.45, 0, smooth); s.solid(out(box(-4.7, 5.3, W, 14)), 26.6).solid(out(box(-3.7, 12.6, -1.5, 14)), 26.6);
  // the doorway towards Broadway: open, with a blue sign across it and glass above
  const f = wall([4.8, 13.4], [W, 13.4]), L = f.l, up = (u) => over(4.8 - u, 13.4) - T; F.rect(f, 0, Z, 1.9, 26.1, 0, glass); for (let i = 0; i < 4; i++) s.rod(f(0, Z + .1 + i * .87), f(1.9, Z + .1 + i * .87), .04, frameS, 4); F.block(f, 1.85, 22.6, 2.1, 26.2, -.15, .15, frameS).block(f, 6.15, 22.6, 6.4, 26.2, -.15, .15, frameS); s.walls.push(...pt(4.8, 13.4), ...pt(2.8, 13.4), 29, ...pt(-1.5, 13.4), ...pt(W, 13.4), 29);
  F.quad(f(0, 26.9, 0), f(L, 26.9, 0), f(L, up(L), 0), f(0, up(0), 0), glass).rect(f, 0, 26.1, L, 26.9, 0, metal); for (let i = 0; i <= 5; i++) s.rod(f(i * L / 5, 26.9), f(i * L / 5, up(i * L / 5)), .05, frameS, 4); F.block(f, 1.5, 26.1, 6.6, 26.95, .02, .3, blue); F.block(f, 2.1, 25.75, 6.15, 26.1, -.3, .1, dark);
  fine.push((E) => { const t = 'BROADWAY-CITY HALL STATION', h = .215, w = textWidth(t, h); letters(E, f, t, 3.95 - w / 2, 26.42, h, .315, white); }); const mark = (E, q, u, z, d, k) => { E.rect(q, u - .3 * k, z - .28 * k, u + .3 * k, z + .42 * k, d, white).rect(q, u - .22 * k, z + .02 * k, u + .22 * k, z + .32 * k, d + .01, blue); for (const e of [-1, 1]) E.rect(q, u + (e * .16 - .05) * k, z - .19 * k, u + (e * .16 + .05) * k, z - .09 * k, d + .01, blue).quad(q(u + (e * .2 - .04) * k, z - .5 * k, d), q(u + (e * .2 + .04) * k, z - .5 * k, d), q(u + (e * .1 + .04) * k, z - .28 * k, d), q(u + (e * .1 - .04) * k, z - .28 * k, d), white); };
  { const q = wall([-2.6, 14.6], [-3.9, 14.6]), r = wall([-3.9, 14.3], [-2.6, 14.3]); F.block(q, 0, 26.95, 1.3, 28.25, -.3, 0, blue); F.rect(r, 0, 26.95, 1.3, 28.25, 0, blue); const p = q(.65, 28.6, -.15); s.rod([p[0], p[1], 28.2], [p[0], p[1], over(-3.25, 14.45) - T], .05, metal, 5); fine.push((E) => mark(E, q, .65, 27.65, .015, 1)); }
  // inside: a tiled floor, ticket machines, a lit back wall and the head of the escalators behind a rail
  s.ground(box(W, 2.5, 4.8, 13.4).map((p) => pt(...p, Z)), floor).ground([pt(4.8, 13.4, Z), pt(4.8, 17.4), pt(-1.5, 17.4), pt(-1.5, 13.4, Z)], smooth); const b = wall([4.8, 2.5], [W, 2.5]); F.rect(b, 0, Z, b.l, 28.4, 0, lit).block(b, 0, 26, b.l, 26.5, 0, .2, metal); s.walls.push(...pt(4.8, 2.9), ...pt(W, 2.9), 28); F.rect(wall([4.75, 13.4], [4.75, 2.5]), 0, Z, 10.9, 28, 0, smooth).rect(wall([W + .05, 2.5], [W + .05, 13.4]), 0, Z, 10.9, 26.5, 0, lit);
  F.rect(b, 1.2, Z, 7.3, 25.7, .03, dark); for (const u of [1.2, 4.1, 4.4, 7.3]) { const p = b(u, Z + .95, .5), q = b(u, Z + .95, 2.1); s.rod(p, q, .06, black, 5).rod([q[0], q[1], Z], q, .05, black, 5); } for (let i = 0; i < 4; i++) { const p = pt(4.3, 5.2 + i * 1.25); s.box(p[0], p[1], Z, .7, 1, 1.75, dark, A); const q = wall([3.94, 5.7 + i * 1.25], [3.94, 4.7 + i * 1.25]); F.rect(q, .2, Z + .95, .8, Z + 1.5, 0, screenS); } s.solid(out(box(3.9, 4.6, 4.8, 9.6)), Z + 1.8); const l = pt(.8, 8); s.lamp(l[0], l[1], Z + 3.6, 3.6, { reach: 9, power: .9, glow: false });
  // the low wall and the steel rail beside the sloping sidewalk
  s.coping([pt(-1.9, 14.3), pt(-1.9, 18.6)], .75, .3, smooth, { sink: .6 }); s.coping([pt(-1.9, 18.6), pt(-5.4, 18.6)], .32, .3, smooth, { sink: .6 }); const h = (u) => pt(u, 18.6, s.height(pt(u, 18.6)) + .32); s.railing([h(-2.1), h(-5.3)], .85, soft, 1.6);
}

// Blue mesh along Cambie Street, painted boards along Broadway, and a few things of the subway site behind them
function fences(s, F, fine) {
  const run = (a, b, step, make) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / step); for (let i = 0; i < n; i++) { const p = [0, 1].map((k) => a[k] + (b[k] - a[k]) * i / n), q = [0, 1].map((k) => a[k] + (b[k] - a[k]) * (i + 1) / n); make(wall(p, q), s.height(pt(...p)), s.height(pt(...q)), i); } };
  const net = (f, z0, z1, i) => { const st = i % 3 ? mesh : meshB, sag = .05 * rnd(i, 3); F.quad(f(0, z0 + .12, 0), f(f.l, z1 + .12, 0), f(f.l, z1 + 1.95 - sag, 0), f(0, z0 + 1.95, 0), st).quad(f(f.l, z1 + .12, -.05), f(0, z0 + .12, -.05), f(0, z0 + 1.95, -.05), f(f.l, z1 + 1.95 - sag, -.05), st); for (const [u, z] of [[.03, z0]]) { s.rod(f(u, z + .02), f(u, z + 2.05), .025, soft, 5); const p = f(u, z); s.box(p[0], p[1], z - .06, .6, .22, .17, smooth, f.a + Math.PI / 2); } s.rod(f(0, z0 + 2), f(f.l, z1 + 2), .02, soft, 4); s.walls.push(...f(0, 0).slice(0, 2), ...f(f.l, 0).slice(0, 2), Math.max(z0, z1) + 2); };
  run([-6.5, 4.6], [-6.5, -44], 3, net); run([-6.5, -44], [8.5, -44], 3, net); run([-6.5, 4.6], [-4.7, 4.6], 1.8, net);
  const paint = ['#2b62a8', '#e8ecec', '#8fb8d8', '#d98a3a', '#3f8f86', '#f0c75a'].map((c) => ({ c, r: .7 })), board = (f, z0, z1, i) => {
    F.quad(f(0, z0 - .2, 0), f(f.l, z1 - .2, 0), f(f.l, z1 + 2.4, 0), f(0, z0 + 2.4, 0), paint[[0, 1, 2, 0, 2][i % 5]]).quad(f(f.l, z1 - .2, -.08), f(0, z0 - .2, -.08), f(0, z0 + 2.4, -.08), f(f.l, z1 + 2.4, -.08), brown).quad(f(0, z0 + 2.4, 0), f(f.l, z1 + 2.4, 0), f(f.l, z1 + 2.4, -.08), f(0, z0 + 2.4, -.08), brown); s.walls.push(...f(0, 0).slice(0, 2), ...f(f.l, 0).slice(0, 2), Math.max(z0, z1) + 2.4);
    fine.push((E) => { const z = Math.max(z0, z1), a = rnd(i, 1), c = paint[(i % 5 + 2 + (i % 2)) % 6], w = f.l; if (i % 4 === 0) E.quad(f(0, z + .1, .02), f(w, z + .1, .02), f(w, z + .5 + a, .02), f(0, z + .9, .02), c); else if (i % 4 === 1) for (let k = 0; k < 5; k++) { const u = w * (k + .3) / 5, h = .5 + rnd(i, k) * 1.2; E.rect(f, u, z + .15, u + w * .13, z + .15 + h, .02, paint[(k + i) % 3 * 2 % 6]); } else if (i % 4 === 2) { E.shape(f, Array.from({ length: 18 }, (_, k) => [w / 2 + Math.cos(k / 9 * Math.PI) * .8, z + 1.2 + Math.sin(k / 9 * Math.PI) * .8]), .01, .025, c); E.rect(f, 0, z + 1.1, w, z + 1.3, .035, paint[3]); } else { E.rect(f, .3, z + .5, w - .3, z + .62, .02, c).rect(f, .3, z + 1, w * .6, z + 1.12, .02, c).rect(f, .3, z + 1.5, w * .8, z + 1.9, .02, paint[3]); } });
  };
  run([88, 22.4], [6.3, 22.4], 3.6, board); run([6.3, 22.4], [6.3, 17], 2.7, board); run([88, -27], [88, 22.4], 4.9, board);
  for (const [u, v, l, w, h, c, a] of [[24, 8, 12.2, 2.44, 2.6, '#3c6d9c', 0], [24, 4.6, 12.2, 2.44, 2.6, '#b7b9b6', 0], [24, 8, 12.2, 2.44, 2.6, '#b7b9b6', 2.6], [62, 12, 6.1, 2.44, 2.6, '#c8642f', 0], [72, -14, 6.1, 2.44, 2.6, '#3c6d9c', 0], [45, -18, 9, 3, 2.9, '#d9d8d2', 0]]) { const p = out(box(u - l / 2, v - w / 2, u + l / 2, v + w / 2)), z = Math.min(...p.map((q) => s.height(q))) - .1 + a; F.prism(p, z, z + h + (a ? 0 : .1), { c, r: .6, finish: FINISH.ribs }); s.solid(p, z + h); }
  for (const [u, v, n] of [[42, 6, 5], [54, -4, 7], [34, -10, 4]]) for (let i = 0; i < n; i++) { const p = pt(u, v + i * .32); s.box(p[0], p[1], s.height(p) + (i % 2) * .3 - .05, 6, .3, .35, i % 3 ? brown : metal, A); }
}

// Three floors of glass between pale slab edges, with the bank on the corner
function bank(s, F, fine) {
  const P = [[377.2, -2427], [421.4, -2427.8], [422, -2394.5], [402.7, -2394.2], [402.8, -2390.9], [377.8, -2390.5]], base = 22.6, z = [27.9, 31.9, 35.9], g = inset(P, .5); s.solid(P, 36.8);
  walls(P).forEach((f, i) => {
    const q = walls(g)[i], street = i === 1 || i === 2 || i === 4 || i === 3, west = i === 5; if (west) { const b = frame(f(f.l, 0, -.62), f(0, 0, -.62)); return F.rect(f, 0, base, f.l, 36.3, 0, smooth).rect(b, 0, base, 1, 36.3, 0, smooth).rect(b, b.l - 1, base, b.l, 36.3, 0, smooth).rect(f, 0, 36.3, f.l, 36.8, 0, smooth).rect(frame(f(0, 0, -.62), f(0, 0, 0)), 0, base, .62, 36.8, 0, smooth).rect(frame(f(f.l, 0, 0), f(f.l, 0, -.62)), 0, base, .62, 36.8, 0, smooth); } const n = Math.max(1, Math.round(q.l / 1.6)), w = q.l / n, foot = Math.max(...[0, q.l].map((u) => s.height(q(u, 0).slice(0, 2)))) + .15;
    F.rect(q, -.06, base - 1, q.l + .06, foot, .06, smooth); for (let k = 0; k < 3; k++) { const a = k ? z[k - 1] : foot, b = z[k] - .55; for (let j = 0; j < n; j++) F.rect(q, j * w, a, j * w + w, b, 0, pick(k ? panes : shop.concat(panes.slice(1)), k ? .34 : street ? .4 : .1, 7, i, j, k)); fine.push((E) => E.bars(q, [0, a, q.l, b], n, k ? 2 : 1, 0, .06, line, .1)); F.block(f, 0, z[k] - .55, f.l, z[k] + .25, -.6, 0, slab, { ends: true }); }
    F.rect(f, 0, z[2] + .2, f.l, 36.8, 0, slab); if (street && f.l > 10) for (let u = 5.5; u < f.l - 3; u += 7.5) F.block(f, u - .22, base, u + .22, z[2], -.62, .02, slab, { top: false, under: false });
  }); F.flat(P.map((p) => [...p, 36.3]), gravel).cornice(ccw(P), [[0, 36.8], [-.3, 36.8], [-.3, 36.3]], slab); F.prism([[385, -2418], [399, -2418.3], [399.2, -2408], [385.2, -2407.7]], 36.3, 39.2, soft, gravel);
  for (const [f, u] of [[walls(P)[1], 26.8], [walls(P)[2], 6.5]]) { F.block(f, u - 4.2, 27.4, u + 4.2, 28.1, 0, .18, { c: '#31564a', r: .5, glow: .25 }); fine.push((E) => letters(E, f, 'SOCK DRAWER BANK', u - textWidth('SOCK DRAWER BANK', .5) / 2, 27.5, .5, .2, white)); }
}

// One floor with a brown band and an orange stripe, big windows, a parking lot on the corner and a billboard behind it
function burgers(s, F, fine) {
  const P = [[471.5, -2364.7], [482, -2365], [482.3, -2349.7], [471.9, -2349.5]], T = 27.35; s.solid(P, T); const base = 21.8, z = 23.15; F.flat(P.map((p) => [...p, T - .5]), gravel).cornice(ccw(P), [[0, T], [-.3, T], [-.3, T - .5]], brown).prism([[475, -2357], [478, -2357.1], [478.1, -2354.4], [475.1, -2354.3]], T - .5, T + .45, soft);
  walls(P).forEach((f, i) => { F.rect(f, 0, base, f.l, z + .5, 0, brown); if (i === 0 || i === 3) { const n = Math.round(f.l / 2.4), w = (f.l - .8) / n; F.hole(f, 0, z + .5, f.l, 26, [.4, z + .6, f.l - .4, 25.7], .2, { wall: cream }); for (let j = 0; j < n; j++) F.rect(f, .4 + j * w, z + .6, .4 + j * w + w, 25.7, -.2, shop[j % 4 === 1 ? 1 : 0]); fine.push((E) => E.bars(f, [.4, z + .6, f.l - .4, 25.7], n, 1, -.2, .08, line, .08)); if (i === 3) { F.block(f, 8.4, base, 10.2, 25.6, -.1, .12, line).rect(f, 8.5, z, 10.1, 25.5, .13, shop[0]); } } else F.rect(f, 0, z + .5, f.l, 26, 0, cream); F.block(f, 0, 26, f.l, T, 0, .12, brown).block(f, 0, 26.05, f.l, 26.25, .12, .16, orange, { ends: false }); });
  for (const i of [0, 3]) { const f = walls(P)[i], m = f.l / 2; fine.push((E) => letters(E, f, 'Q&A BURGERS', m - textWidth('Q&A BURGERS', .62) / 2, 26.45, .62, .15, cream)); }
  // the billboard: 5.6 by 4.2 m on a steel post, with a picture of our own on both sides
  const a = [466.2, -2347.9], b = [466.4, -2342.3], y = 31, g = s.height([466.3, -2345.1]); s.rod([466.3, -2345.1, g - .3], [466.3, -2345.1, y + .2], .28, line, 10); s.solid([[466, -2345.4], [466.6, -2345.4], [466.6, -2344.8], [466, -2344.8]], y); for (const f of [frame([466.02, -2342.3], [465.82, -2347.9]), frame([466.6, -2347.9], [466.8, -2342.3])]) { F.block(f, 0, y, f.l, y + 4.2, -.38, 0, line).rect(f, .15, y + .15, f.l - .15, y + 4.05, .02, { c: '#7fb0c9', r: .6, glow: .35 }); F.quad(f(.15, y + .15, .04), f(f.l - .15, y + .15, .04), f(f.l - .15, y + 1.1, .04), f(.15, y + 1.5, .04), { c: '#2f5f74', r: .6, glow: .3 }); for (const [u, w, h] of [[1.3, 1.1, 1.7], [2.6, 1.4, 2.3], [4, 1.2, 1.5]]) F.tri(f(u - w, y + 1.2, .03), f(u + w, y + 1.2, .03), f(u, y + 1.2 + h, .03), { c: '#4d7f92', r: .6, glow: .3 }); fine.push((E) => letters(E, f, 'LOOK NORTH', f.l / 2 - textWidth('LOOK NORTH', .5) / 2, y + .42, .5, .06, white)); }
}
