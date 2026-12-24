// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hotel at 433 Robson Street (1999), its tower shaped like the lid of a grand piano: a wave of blue-green glass with white floor edges
// towards Robson and Homer Street, brick on the straight sides. It stands on a base of rosy stone with a pool on its roof, and along
// Homer Street an open stone frame with a curved steel trellis.
// Measured in the 2016 federal laser scan: the wave in plan, tower 107.8 m with its roof at 104.9 m, base 36.2 m, frame 46.1 m.
// Two photos on Wikimedia Commons, looked at 2026-12-24: "The Westin Grand light up with heart (49779282363).jpg" and "(49779815341).jpg", GoToVan,
// 2020: the wave with its floors and windows, bays of the frame, curved trellis, shops at the corner.
// Guessed: brick sides with small balconies, the way in for cars, the pool terrace, number of floors (25), curtains, colours by day, lobby, furniture. The hotel's name is invented. 3D made with: Claude Opus 5.6
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { canopy } from '../../../src/world/lobby.js';
import { row } from '../../../src/world/groundfloor.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const teal = [{ c: '#6a5a3c', r: .12, m: .3, glow: .7 }, { c: '#1d6b74', r: .08, m: .5 }, { c: '#2a7f86', r: .08, m: .5 }, { c: '#175a66', r: .08, m: .5 }, { c: '#4d9a9d', r: .1, m: .4 }], under = { c: '#1a4f59', r: .15, m: .5 }, white = { c: '#e9ebe8', r: .55 }, brick = { c: '#a3765f', r: .92 }, trim = { c: '#c9b8a6', r: .85 }, panes = [{ c: '#6a5a3c', r: .12, m: .3, glow: .7 }, { c: '#2b4a52', r: .08, m: .5 }, { c: '#35565c', r: .08, m: .5 }, { c: '#24404a', r: .08, m: .5 }], stone = { c: '#bba08e', r: .88 }, inside = { c: '#a8917f', r: .9 }, dark = { c: '#26292b', r: .5, m: .4 }, steel = { c: '#b9bcba', r: .4, m: .5 }, roof = { c: '#a39e95', r: .95 }, deck = { c: '#b7aa97', r: .9 }, water = { c: '#3fa3b5', r: .06 }, green = { c: '#3d5230', r: 1 }, shade = { c: '#e6d3ae', r: .9 }, soil = { c: '#4a3b2c', r: 1 }, lamp = { c: '#fff0cf', r: .5, glow: 1 }, cave = { c: '#3a3633', r: .95 };

// s runs along Homer Street to the north-east, away from Robson Street, t away from Homer Street to the north-west
const O = [312, -512], K = Math.SQRT1_2, pt = (s, t, z) => { const p = [O[0] + (s - t) * K, O[1] + (s + t) * K]; if (z !== undefined) p.push(z); return p; }, box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)], wall = (a, b) => frame(pt(...a), pt(...b));
const W = -39.2, E = -3.1, S = -17.6, N = 15.7, BASE = 36.2, TOP = 107.8, FRAME = 46.1, T0 = -13.4, FLOORS = 25, step = (104.9 - BASE) / FLOORS;
// the wave, from the brick wall on the north-west side round to the brick wall on the north-east side
const WAVE = [[-32.6, N], [-33.6, 12.4], [-33.9, 9.6], [-33.3, 7], [-31.5, 4.6], [-29.3, 2.2], [-27.4, .3], [-26.2, -2], [-25.5, -4.8], [-23.9, -7.7], [-21.4, -9.7], [-18, -10.6], [-14, -10.5], [-9.3, -9.7]];
export const at = { x: 297, y: -526, radius: 45 };

// the wave drawn through these points as an even curve, one short piece for each pane of glass
function curve(n) {
  const at = (i, u) => { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => WAVE[Math.min(Math.max(i + k, 0), WAVE.length - 1)]); return [0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };
  const fine = []; for (let i = 0; i < WAVE.length - 1; i++) for (let k = 0; k < 8; k++) fine.push(at(i, k / 8)); fine.push(WAVE.at(-1)); const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, j) => { const l = run.at(-1) * j / n; let i = 1; while (i < run.length - 1 && run[i] < l) i++; const u = (l - run[i - 1]) / (run[i] - run[i - 1]); return pt(...[0, 1].map((k) => fine[i - 1][k] + (fine[i][k] - fine[i - 1][k]) * u)); });
}

export function build(s) {
  const F = new Front(s), P = curve(32); tower(s, F, P); base(s, F); arcade(s, F); terrace(s, F); F.done();
}

function tower(s, F, P) {
  const n = P.length - 1, ws = P.slice(1).map((q, i) => frame(P[i], q)), out = P.map((q, i) => { const a = ws[Math.max(0, i - 1)], b = ws[Math.min(n - 1, i)], x = Math.sin(a.a) + Math.sin(b.a), y = -Math.cos(a.a) - Math.cos(b.a), l = Math.hypot(x, y); return [q[0] + x / l * .3, q[1] + y / l * .3]; });
  for (let i = 0; i < n; i++) {
    const w = ws[i], o = frame(out[i], out[i + 1]);
    for (let k = 0; k <= FLOORS; k++) {
      const z = BASE + k * step, y = k === FLOORS ? TOP - .5 : z + step; F.rect(w, 0, z, w.l, z + .75, 0, under).rect(w, 0, z + .75, w.l, y, 0, pick(teal, .11, i >> 1, k, 3));
      if (k) F.rect(o, 0, z - .12, o.l, z + .2, 0, white).quad(w(0, z + .2, 0), o(0, z + .2, 0), o(o.l, z + .2, 0), w(w.l, z + .2, 0), white).quad(o(0, z - .12, 0), w(0, z - .12, 0), w(w.l, z - .12, 0), o(o.l, z - .12, 0), white);
    }
    F.rect(o, 0, TOP - .55, o.l, TOP + .1, 0, white).quad(w(0, TOP + .1, -.5), o(0, TOP + .1, 0), o(o.l, TOP + .1, 0), w(w.l, TOP + .1, -.5), white).quad(o(0, TOP - .55, 0), w(0, TOP - .55, 0), w(w.l, TOP - .55, 0), o(o.l, TOP - .55, 0), white).quad(w(w.l, 104.9, -.5), w(0, 104.9, -.5), w(0, TOP + .1, -.5), w(w.l, TOP + .1, -.5), under);
  }
  near(s, pt(-24, 2), 260, (d) => { const D = new Front(d); for (const w of ws) D.bar(w, -.035, BASE, .035, TOP - .5, 0, .07, dark); for (const w of ws) for (let k = 0; k <= FLOORS; k++) D.bar(w, 0, BASE + k * step + .72, w.l, BASE + k * step + .78, 0, .05, dark); D.done(); });
  // the straight sides of brick, with a column of small balconies where they meet the glass
  const sides = [[[-9.3, -9.7], [-8.9, N]], [[-8.9, N], [-32.6, N]]], rows = Array.from({ length: FLOORS }, (_, k) => [BASE + k * step + .85, BASE + k * step + 2.35]);
  sides.forEach(([a, b], j) => {
    const w = wall(a, b), foot = j ? Math.min(s.height(w(1, 0, .5).slice(0, 2)), s.height(w(w.l - 1, 0, .5).slice(0, 2))) - .6 : BASE, m = Math.floor((w.l - 4.4) / 2.9), g0 = j ? 1.6 : 4.2, cols = Array.from({ length: m }, (_, i) => g0 + (i + .5) * (w.l - 5.6) / m);
    F.grid(w, 0, w.l, foot, TOP, cols, rows, { wall: brick, panes, w: 1.7, deep: .22, lit: .2, id: 40 + j, sill: trim }); for (let k = 5; k <= FLOORS; k += 5) F.rect(w, 0, BASE + k * step - .1, w.l, BASE + k * step + .15, .05, trim);
    const u = j ? w.l - 2.6 : .2; for (let k = 1; k < FLOORS; k++) { const z = BASE + k * step; F.block(w, u, z - .12, u + 2.4, z + .16, 0, 1.15, white).rect(w, u + .3, z + .2, u + 2.1, z + 2.35, .05, panes[1 + k % 3]).block(w, u, z + 1.12, u + 2.4, z + 1.2, 1.08, 1.15, white); for (const v of [0, .8, 1.6, 2.34]) F.block(w, u + v, z + .16, u + v + .06, z + 1.12, 1.09, 1.14, white, { top: false, under: false }); }
    F.rect(frame(w(w.l, 0, -.5), w(0, 0, -.5)), 0, 104.9, w.l, TOP, 0, brick).quad(w(0, TOP, 0), w(w.l, TOP, 0), w(w.l, TOP, -.5), w(0, TOP, -.5), trim);
  });
  const plan = [...P, pt(-8.9, N)]; F.flat(plan.map((q) => [...q, 104.9]), roof); F.prism(box(-28, 6.4, -20.6, 13), 104.8, 107.4, trim, roof).prism(box(-19.6, -8, -10.4, 13.4), 104.8, 108.1, brick, roof); s.solid(plan, TOP);
  // the name along the crown
  const run = [0]; ws.forEach((w) => run.push(run.at(-1) + w.l)); const name = 'THE BABY GRAND', h = 1.5, mid = run.at(-1) * .33, bent = (u, z, d) => { let i = 0; while (i < n - 1 && run[i + 1] < u) i++; return ws[i](u - run[i], z, d); }; letters(F, bent, name, mid - textWidth(name, h) / 2, TOP - 2.6, h, .36, { c: '#f4f6f4', r: .5, glow: .5 }, 1.5);
}

function base(s, F) {
  // Robson Street: shops and the way in for cars below, wide windows above
  const w = wall([W, N], [W, S]), L = w.l, C = L - 5.4, foot = Math.min(...[0, .5, 1].map((u) => s.height(w(u * L, 0, .5).slice(0, 2)))) - .6, two = 30;
  const g = 7.2, z0 = s.height(w(3.6, 0, .6).slice(0, 2)), part = frame(w(g, 0, 0), w(L, 0, 0)); row(F, s, part, two, ['Middle C Coffee', '', 'Sheet Music & Sheets', 'The Loud Pedal'], { wall: stone, ends: [.5, 1], high: 3.7, roof: steel, id: 21 });
  F.rect(w, 0, foot, .6, two, 0, stone).rect(w, g - .6, foot, g, two, 0, stone).rect(w, .6, 28.6, g - .6, two, 0, stone).quad(w(.6, z0, 0), w(g - .6, z0, 0), w(g - .6, z0, -7), w(.6, z0, -7), cave).quad(w(.6, 28.6, -7), w(g - .6, 28.6, -7), w(g - .6, 28.6, 0), w(.6, 28.6, 0), cave).rect(w, .6, z0, g - .6, 28.6, -7, cave).quad(w(.6, z0, 0), w(.6, z0, -7), w(.6, 28.6, -7), w(.6, 28.6, 0), cave).quad(w(g - .6, z0, -7), w(g - .6, z0, 0), w(g - .6, 28.6, 0), w(g - .6, 28.6, -7), cave);
  for (const d of [-1.8, -4.4]) F.block(w, 2.4, 28.55, 4.6, 28.6, d - .15, d + .15, lamp, { top: false });
  const win = (f, u0, u1, a, b, lo, hi, z1, id) => { F.hole(f, u0, z1[0], u1, z1[1], [a, lo, b, hi], .35, { wall: stone, side: inside, pane: null }); const n = Math.max(1, Math.round((b - a) / 1.25)); for (let i = 0; i < n; i++) for (const [k, l, h] of [[0, lo, lo + (hi - lo) * .62], [1, lo + (hi - lo) * .62, hi]]) F.rect(f, a + (b - a) * i / n, l, a + (b - a) * (i + 1) / n, h, -.35, pick(panes, .3, id, i, k)); F.bars(f, [a, lo, b, hi], n, 1, -.35, .07, dark).bar(f, a, lo + (hi - lo) * .62 - .04, b, lo + (hi - lo) * .62 + .04, -.35, -.29, dark); };
  const m = 5, e = C / m; for (let i = 0; i < m; i++) win(w, i * e, (i + 1) * e, i * e + .7, (i + 1) * e - .7, 31, 34.6, [two, BASE + .8], 60 + i); win(w, C, L, C + 1, L - 1, 31, 35, [two, BASE + .8], 70);
  F.quad(w(0, BASE + .8, 0), w(C, BASE + .8, 0), w(C, BASE + .8, -.45), w(0, BASE + .8, -.45), stone).rect(frame(w(C, 0, -.45), w(0, 0, -.45)), 0, BASE, C, BASE + .8, 0, stone); const name = 'THE BABY GRAND'; letters(F, w, name, 1.2, BASE - .75, .62, .06, dark, 1.5); canopy(F, s, frame(w(g, 0, 0), w(L, 0, 0)), 6.4, 12, 28.9, 2.6, steel, { thick: .22 });
  // Homer Street: a row of shops, tall windows above; the lane and the side of the theatre next door are plain
  const h = wall([W, S], [E, S]), H = h.l; row(F, s, h, two, ['Four Hands Gifts', 'Encore Pharmacy', '', 'Black Key Books', 'White Key Laundry'], { wall: stone, ends: 1, high: 3.7, roof: steel, id: 30 }); for (let i = 0; i < 8; i++) win(h, i * H / 8, (i + 1) * H / 8, i * H / 8 + .75, (i + 1) * H / 8 - .75, 31, 35, [two, BASE + .8], 80 + i);
  const q = wall([E, S], [E, N]), l = wall([E, N], [-8.9, N]), k = wall([-32.6, N], [W, N]); F.rect(q, 0, s.height(q(q.l / 2, 0, .5).slice(0, 2)) - 3, q.l, 40.2, 0, stone); for (const f of [l, k]) F.rect(f, 0, foot, f.l, f === l ? 40.2 : BASE + .8, 0, stone);
  F.prism(box(-8.95, T0, E, N), BASE - .1, 40.2, stone, roof); s.solid([[W, S], [E, S], [E, N], [W, N]].map((p) => pt(...p)), BASE + .8);
}

// The open frame along Homer Street: two walls of piers and beams with a flat roof, and the steel trellis that curves up from its edge
function arcade(s, F) {
  const n = 8, z = [BASE + .8, 42.5, 43.35, 45.1, FRAME], L = E - W, b = L / n, opt = { top: false, under: false, back: true };
  const row = (f, m, first, last, d) => { const e = f.l / m; F.block(f, 0, z[1], f.l, z[2], d - .9, d, stone, { back: true, ends: false }).block(f, 0, z[3], f.l, z[4], d - .9, d, stone, { back: true, ends: false, under: true }); for (let i = 0; i <= m; i++) { const u = Math.min(Math.max(i * e, .5), f.l - .5); F.block(f, u - .5, z[0], u + .5, z[1], d - .9, d, stone, opt).block(f, u - .5, z[2], u + .5, z[3], d - .9, d, stone, opt); if (i < m) F.block(f, (i + .5) * e - .4, z[2], (i + .5) * e + .4, z[3], d - .9, d, stone, opt); } };
  const h = wall([W, S], [E, S]), r = wall([W, T0], [W, S]), k = wall([E, T0], [W, T0]); row(h, n, 0, 0, 0); row(k, n, 0, 0, 0); row(r, 1, 0, 0, 0); row(wall([E, S], [E, T0]), 1, 0, 0, 0);
  F.flat(box(W + .1, S + .1, E - .1, T0 - .1).map((p) => [...p, FRAME]), roof).flat(box(W + .9, S + .9, E - .9, T0 - .9).map((p) => [...p, z[3]]), inside, false).flat(box(W + .4, S + .4, E, T0).map((p) => [...p, BASE + .1]), deck);
  for (let i = 0; i < n; i++) { const a = i * b + .5, e = (i + 1) * b - .5; F.bars(h, [a, z[0], e, z[1]], 4, 4, -.5, .08, dark, .08); } F.bars(r, [.6, z[0], r.l - .5, z[1]], 4, 4, -.5, .08, dark, .08);
  const arm = [[-.9, FRAME], [.2, 46.7], [1.2, 47.6], [2, 48.8]]; for (let i = 0; i <= 6; i++) { const u = .4 + i * (L - .8) / 6; for (let j = 0; j < 3; j++) s.rod(h(u, arm[j][1], arm[j][0]), h(u, arm[j + 1][1], arm[j + 1][0]), .09, steel, 6); } for (let j = 0; j < 9; j++) { const v = j / 8 * 2.98, i = Math.min(2, Math.floor(v)), d = arm[i][0] + (arm[i + 1][0] - arm[i][0]) * (v - i), y = arm[i][1] + (arm[i + 1][1] - arm[i][1]) * (v - i); s.rod(h(-.6, y + .1, d), h(L + .3, y + .1, d), .045, steel, 5); }
  for (const u of [-1, 1]) letters(F, u < 0 ? r : h, 'GRAND', u < 0 ? r.l / 2 - textWidth('GRAND', .6) / 2 : 1, z[1] + .13, .58, .06, dark, 1.6);
}

function terrace(s, F) {
  F.flat([[W + .4, T0], [E, T0], [E, N], [W + .4, N]].map((p) => pt(...p, BASE)), deck);
  F.flat(box(-38, -5.4, -34.6, 6.4).map((p) => [...p, BASE + .06]), white).flat(box(-37.6, -5, -35, 6).map((p) => [...p, BASE + .12]), water);
  for (let i = 0; i < 6; i++) { const [x, y] = pt(-32.9 + Math.max(0, 3 - i) * -.1, -8.6 + i * 1.7), a = -Math.PI / 4; s.box(x, y, BASE + .25, 1.8, .6, .1, white, a); if (i % 2) { const [p, q] = pt(-32.2, -7.8 + i * 1.7); s.rod([p, q, BASE], [p, q, BASE + 2.5], .03, steel, 6); s.kit.cyl(.06, 1.3, .45, 8, shade, p, BASE + 2.4, -q); } }
  // beds along the edge, small trees
  for (const [a, b, c, d] of [[-38.6, 8, -36, 14.8], [-38.6, -12.6, -36.4, -7], [-33.4, -12.8, -25, -11.6]]) { F.prism(box(a, b, c, d), BASE, BASE + .7, stone, soil); const m = Math.round((c - a) * (d - b) * 1.6); for (let i = 0; i < m; i++) s.shrub(...pt(a + .3 + rnd(i, a, 1) * (c - a - .6), b + .3 + rnd(i, a, 2) * (d - b - .6)), BASE + .66, .42, .5 + rnd(i, a, 3) * .6); }
  for (const [a, b, h] of [[-37.3, 10, 3], [-37.2, 13.4, 3.4], [-37.4, -8.6, 2.8], [-37.5, -11.4, 3.2]]) s.tree(...pt(a, b), h, h * .36, 0, BASE + .7);
}
