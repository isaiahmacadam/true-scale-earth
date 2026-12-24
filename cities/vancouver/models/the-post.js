// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Post: the pale main post office of 1958, which fills a whole block, with two glass office towers of 2023 on its roof.
// Measured: outlines from OpenStreetMap, height of the old block from the 2016 federal laser scan (roof 54.3 m), tower heights
// 86.6 and 83 m from a published list of tall buildings. The scan is older than the towers. From photos of 2004, 2011 and 2022:
// the window grid with red-brown panels, dotted walls, colonnade. Estimated: the pattern of the three quieter sides, all shops and
// their trades, doors and gates; the way in from Homer Street is in the middle of that side (Daily Hive).
// The two reliefs are a plain shield and crest of our own, not the real coat of arms. The red granite slab stands in for
// "The Postman" by Paul Huba. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick } from '../../../src/world/front.js';
import { groundFloor } from '../../../src/world/groundfloor.js';
import { canopy, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const cream = { c: '#d3cdbf', r: .8, finish: FINISH.panels }, pale = { c: '#d6d0c2', r: .75 }, clay = { c: '#8c3f2b', r: .55 }, granite = { c: '#7d8488', r: .35 }, red = { c: '#66463e', r: .28, finish: FINISH.slabs }, metal = { c: '#7b8083', r: .45, m: .6, glow: (x, y, z) => .03 + .2 * Math.exp(-Math.max(0, z - 39.4) / 2.6) }, hole = { c: '#1d1c1a', r: .9 }, roof = { c: '#a3a19b', r: .95, finish: FINISH.slabs }, soffit = { c: '#c9c5ba', r: .8, glow: .02 }, steel = { c: '#3a4348', r: .4, m: .5 }, shade = { c: '#b9c4c9', r: .35, m: .5 }, slat = { c: '#a9a497', r: .8 }, bulb = { c: '#fff0d2', glow: 1.4 };
const pearl = { c: '#ece6d8', r: .5, glow: .35 };
const old = [{ c: '#33322c', r: .12, m: .35, glow: 1.4 }, { c: '#26302f', r: .1, m: .4 }, { c: '#2f3a38', r: .12, m: .4 }, { c: '#1f2827', r: .1, m: .4 }], blue = [{ c: '#43494a', r: .07, m: .6, glow: .75 }, { c: '#2b3b48', r: .05, m: .62 }, { c: '#314452', r: .06, m: .62 }, { c: '#273642', r: .05, m: .62 }], shop = [{ c: '#6e6250', r: .12, m: .2, glow: .5 }, { c: '#2b3436', r: .08, m: .4 }, { c: '#323d3f', r: .08, m: .4 }];

const SIGNS = [['', 'NOODLES', 'KITES', 'GATE', '', 'BICYCLES', 'GATE'], ['LAMPS', '', 'GATE', 'SOUP', 'PIANOS'], ['BAKERY', 'TEA', 'RECORDS', 'SHOES', 'FRUIT', 'CHEESE', 'PAPER']];
const W = [449.5, -432.9], S = [504.5, -487.6], E = [601.4, -391.3], N = [544.8, -335.8], TOP = 54.4, G1 = 52.1, G0 = 38.2, CREAM = 35.2, P = 1.45;
// rows of the window grid from the top: height and kind
const ROWS = [[1.1, 0], [2.15, 0], [1.3, 0], [1.95, 1], [1.3, 1], [3.45, 0], [2.65, 0]];

export const at = { x: 525, y: -410, radius: 85 };

export function build(s) {
  const F = new Front(s), fine = [], sides = [frame(W, S), frame(S, E), frame(E, N), frame(N, W)], low = Math.min(...[W, S, E, N].map((p) => s.terrain.ground(...p))) - 2;
  // One side of the old block above the ground floor, from a list of parts: a number is a window field that many panes wide,
  // a negative number a plain stretch of that many metres, 'dots' and 'arms' the blank walls, 'slats' an upright grille.
  const upper = (f, list) => {
    const fixed = list.reduce((a, p) => a + (p > 0 ? p * P : p < 0 ? -p : p === 'slats' ? 3 : 0), 0), wide = (f.l - fixed) / Math.max(1, list.filter((p) => p === 'dots' || p === 'arms').length); let u = 0;
    F.rect(f, 0, CREAM, f.l, G0, 0, pale).rect(f, 0, G1, f.l, TOP, 0, pale);
    list.forEach((p, id) => {
      const w = p > 0 ? p * P : p < 0 ? -p : p === 'slats' ? 3 : wide;
      if (p > 0 || p === 'slats') { const d = p > 0 ? -.55 : -.4; F.quad(f(u, G1, d), f(u + w, G1, d), f(u + w, G1, 0), f(u, G1, 0), pale); }      // the lintel over every recess
      if (p > 0) { let z = G1; ROWS.forEach(([h, k], r) => { for (let i = 0; i < p; i++) F.rect(f, u + i * P, z - h, u + i * P + P, z, -.55, k ? clay : pick(old, .35, id, i, r)); z -= h; F.block(f, u, z - .09, u + w, z + .09, -.55, r === 6 ? 0 : -.1, pale, { ends: false }); }); for (let i = 0; i <= p; i++) F.block(f, u + i * P - .11, G0, u + i * P + .11, G1, -.55, .06, pale, { top: false, under: false }); }
      else if (p < 0) F.rect(f, u, G0, u + w, G1, 0, pale);
      else if (p === 'slats') { F.rect(f, u, G0, u + w, G1, -.4, hole); for (let i = 0; i < 7; i++) F.block(f, u + i * .43, G0, u + i * .43 + .2, G1, -.4, 0, slat, { top: false, under: false }); }
      else {
        F.rect(f, u + .15, G0, u + w - .15, G1, .12, cream); for (const e of [u, u + w - .15]) F.rect(f, e, G0, e + .15, G1, -.1, hole);
        const side = (x, d0, d1, st) => F.quad(f(x, G0, d0), f(x, G0, d1), f(x, G1, d1), f(x, G1, d0), st); side(u, -.55, -.1, pale).quad(f(u + w, G0, -.1), f(u + w, G0, -.55), f(u + w, G1, -.55), f(u + w, G1, -.1), pale); side(u + .15, -.1, .12, cream).quad(f(u + w - .15, G0, .12), f(u + w - .15, G0, -.1), f(u + w - .15, G1, -.1), f(u + w - .15, G1, .12), cream);      // the steps to the walls beside it
        const m = u + w / 2, a = [], z0 = G0 + 1.1; if (p === 'arms') emblem(f, m, z0); const nx = Math.floor((w - 2) / 2.85);
        for (let r = 0; r < 11; r++) for (let i = 0; i < nx + (r & 1); i++) { const x = m + (i - (nx - 1) / 2 - (r & 1 ? .5 : 0)) * 2.85, z = G1 - 1.1 - r * 1.17; if (p === 'arms' && Math.abs(x - m) < 3 && z < z0 + 6.6) continue; a.push([x, z]); } fine.push([f, a]);
      } u += w;
    });
  };
  // our own relief: shield, crest, two upright figures and a band, 5.8 m high
  const emblem = (f, m, z) => {
    const at = (l) => l.map(([x, y]) => [m + x, z + y]), both = (l, d0, d1) => { F.shape(f, at(l), d0, d1, metal); F.shape(f, at(l.map(([x, y]) => [-x, y])), d0, d1, metal); };
    F.shape(f, at([[-1.05, 3.7], [-1.05, 2.1], [-.75, 1.45], [0, .95], [.75, 1.45], [1.05, 2.1], [1.05, 3.7]]), .12, .42, metal).shape(f, at([[-.8, 3.45], [-.8, 2.15], [-.55, 1.65], [0, 1.28], [.55, 1.65], [.8, 2.15], [.8, 3.45]]), .42, .5, metal);
    F.shape(f, at([[-.75, 3.95], [.75, 3.95], [.6, 4.5], [-.6, 4.5]]), .12, .4, metal).shape(f, at([[-.62, 4.6], [.62, 4.6], [.85, 5.35], [.4, 5.0], [0, 5.8], [-.4, 5.0], [-.85, 5.35]]), .12, .36, metal);
    both([[1.3, 1.1], [1.95, 1.0], [2.2, 2.3], [2.0, 3.3], [2.25, 4.0], [1.9, 4.7], [1.45, 4.4], [1.5, 3.6], [1.25, 2.9], [1.5, 2.0]], .12, .36); both([[0, .1], [1.1, .25], [2.3, .7], [2.1, 1.0], [1.05, .75], [0, .65]], .12, .42);
    s.box(...f(m, z - .55, .75), .5, .2, .12, bulb, f.a);
  };
  upper(sides[0], [-1.9, 5, 'arms', 15, 'arms', 5, -1.9]); upper(sides[1], [-1.9, 12, -1.5, 'slats', 'dots', 24, -1, 24, 'dots', 5, -1.9]); upper(sides[2], [-1.9, 14, 'dots', 14, -1.9]); upper(sides[3], [-1.9, 5, 'dots', 24, -1, 24, 'dots', 12, -1.9]);
  F.cornice([W, S, E, N], [[0, TOP - .35], [.35, TOP - .3], [.35, TOP], [-.3, TOP], [-.3, TOP - .6]], pale); F.flat([W, S, E, N].map((p) => [...p, TOP - .5]), roof);

  // Georgia Street: an open colonnade of grey granite over a base that rises out of the slope
  const f = sides[0], FL = s.height(W) + .02, back = -4.6; F.quad(f(0, CREAM, back), f(f.l, CREAM, back), f(f.l, CREAM, 0), f(0, CREAM, 0), soffit); const inner = Object.assign((u, z, d) => f(u, z, d + back), { l: f.l, a: f.a });
  room(F, s, inner, 1.2, f.l - 1.2, FL, CREAM - .02, { deep: 6, d: 0, id: 4, bar: steel, bay: 1.8, doors: [11.6, 14.4, 37.4, 40.2], land: () => FL, rail: 2.9 }); for (const u of [14.1, 39.9]) canopy(F, s, inner, u - 3.6, u + 3.6, FL + 3.1, 1.8, steel, { thick: .22, hung: false });
  for (let i = 0; i <= 8; i++) { const u = .7 + i * (f.l - 1.4) / 8; F.block(f, u - .7, low, u + .7, CREAM, -1.4, -.02, granite, { top: false, under: false }); F.rect(f, u - .7, FL, u + .7, CREAM, -1.4, granite); s.solid([[u - .7, -1.4], [u + .7, -1.4], [u + .7, 0], [u - .7, 0]].map(([a, d]) => f(a, 0, d).slice(0, 2)), CREAM); }
  F.flat([f(0, FL, 0), f(f.l, FL, 0), f(f.l, FL, back), f(0, FL, back)], { c: '#8b8d8c', r: .7, finish: FINISH.slabs }); s.floor([f(0, 0, .3), f(f.l, 0, .3), f(f.l, 0, back), f(0, 0, back)], FL); F.rect(f, 0, low, f.l, FL, 0, red); s.solid([f(0, 0).slice(0, 2), f(34, 0).slice(0, 2)], FL, false).solid([f(1, 0, back).slice(0, 2), f(f.l - 1, 0, back).slice(0, 2)], CREAM, false);
  // wide steps along the lower half: each begins where the pavement has fallen that far. Railings where the porch and the steps end above it.
  for (let i = 0; i < 9; i++) { const z = FL - .42 * (i + 1), u0 = Math.max(34, 4 + i * 8.4), d = .9 + i * .75; if (u0 > f.l - 3) break; F.block(f, u0, low, f.l - .3, z, 0, d, red, { under: false }); s.floor([[u0, -.4], [f.l - .3, -.4], [f.l - .3, d], [u0, d]].map(([a, e]) => f(a, 0, e)), z); }
  { const p = (u, z, d) => { const [x, y] = f(u, 0, d); return [x, y, z]; }; s.railing([p(.3, FL, -.12), p(33.9, FL, -.12), p(33.9, FL - 1.68, 3.1)], 1.05, steel).railing([p(f.l - .45, FL, -.12), p(f.l - .45, FL - 3.78, 6.85)], 1.05, steel); }
  s.solid([f(f.l, 0, back).slice(0, 2), f(f.l, 0).slice(0, 2)], FL + .9, false); for (const e of [back, 0]) s.rod(f(f.l - .1, FL, e), f(f.l - .1, FL + 1.05, e), .03, steel); s.rod(f(f.l - .1, FL + 1.05, back), f(f.l - .1, FL + 1.05, 0), .035, steel);

  // the other three ground floors: red granite with a ribbon of windows, shops and entrances with flat canopies
  sides.slice(1).forEach((g, k) => {
    const n = Math.round(g.l / 7.6), w = g.l / n, homer = k === 2, top = homer ? CREAM - .5 : CREAM - 2.7, names = SIGNS[k]; F.block(g, 0, CREAM - .5, g.l, CREAM, -.3, 0, pale, { ends: false, top: false });
    // one unit for each bay between two piers; on Homer Street three bays in the middle are the way into the hall that runs through the block
    const hall = homer ? Math.floor(n / 2) - 1 : -9, units = []; for (let i = 0; i < n; i++) {
      if (i === hall) { const q = [i * w + .6, (i + 3) * w - .6]; units.push({ u: q, n: 5, kind: 'lobby', door: [1, 2, 3], sill: .2, deep: 5 }); i += 2; continue; }
      const name = names[i % names.length], u = [i * w + (i ? .45 : 3.4), (i + 1) * w - (i < n - 1 ? .45 : 3.4)], small = u[1] - u[0] < 5; units.push(name === 'GATE' ? { u, kind: 'gate' } : name ? { u, n: small ? 1 : 2, door: small ? 0 : i % 2, sign: name } : { u, n: small ? 1 : 3, kind: 'lobby', door: small ? 0 : 1, sill: .3 });
    }
    for (const q of units) q.head = Math.min(top - .85, Math.max(...q.u.map((u) => { const [x, y] = g(u, 0, .7); return s.height([x, y]); })) + (homer ? 3.3 : 3.7));
    groundFloor(F, s, g, 0, g.l, top, units, { wall: red, bar: steel, foot: granite, high: .45, pier: .4, deep: 2.6, id: 300 + k * 40, letter: .32, sign: pearl });
    units.forEach((q) => { if (q.kind === 'lobby') canopy(F, s, g, q.u[0] - .3, q.u[1] + .3, q.head + .12, q.n === 5 ? 3 : 1.8, steel, { thick: .26, hung: false }); if (q.n === 5) { const t = 'THE POST', h = .42, m = (q.u[0] + q.u[1]) / 2; letters(F, g, t, m - textWidth(t, h) / 2, q.head + .46, h, 2.96, { c: '#8a5a30', r: .4, glow: .6 }, 1.4); } });
    if (!homer) for (let i = 0; i < n; i++) { const h = [.3, CREAM - 2.3, w - .3, CREAM - .7]; F.hole((u, y, d) => g(i * w + u, y, d), 0, top, w, CREAM - .5, h, .3, { wall: red, pane: pick(old, .4, k, i, 4) }); }
    s.solid([g(0, 0).slice(0, 2), g(g.l, 0).slice(0, 2)], TOP, false);
  });
  s.roofs.push(TOP - .5, 1, 4, ...W, ...S, ...E, ...N, 0);

  // --- the towers: a floor of square columns, then glass with a pale shade line on every floor of the long sides
  const tower = (p, z1, id, step) => {
    const z0 = 60; p.forEach((a, i) => {
      const f = frame(a, p[(i + 1) % p.length]), long = f.l > 30; F.glazing(f, 0, f.l, TOP - .5, z0, { bay: 3, floor: 5, list: blue, lit: .5, id: id + i, line: steel, d: -2.6, out: -2.5 });
      if (f.l > 5) for (let k = 0, n = Math.round(f.l / 7.6); k <= n; k++) { const u = .7 + (f.l - 1.4) * k / n; F.block(f, u - .6, TOP - .5, u + .6, z0, -1.2, 0, pale, { top: false, under: false }); }
      const parts = step && long && step[i] ? step[i] : [[0, f.l, z1]];
      for (const [u0, u1, top] of parts) { const m = Math.round((top - z0) / 3.62); F.glazing(f, u0, u1, z0, top, { bay: long ? 3.05 : 2.6, floor: (top - z0) / m, list: blue, lit: .28, id: id * 9 + i, line: steel, w: .07, d: -.05, out: .03 }); if (long) for (let k = 1; k <= m; k++) F.block(f, u0 + .2, z0 + k * (top - z0) / m - .5, u1 - .2, z0 + k * (top - z0) / m - .42, 0, .42, shade, { ends: false }); }
    }); F.flat(p.map((q) => [...q, z0]), soffit, false);
  };
  // South Tower, parallel to Georgia Street: a deep upright slot near Homer Street, and a lower end towards Hamilton Street
  { const a = [454.6, -434.2], b = [505.1, -484.8], c = [527.3, -460.8], d = [477, -411.8], f = frame(a, b), L = f.l, q = (u, w) => f(u, 0, w).slice(0, 2), cut = 45, H = 114.9, h2 = 104, D = Math.hypot(c[0] - b[0], c[1] - b[1]);
    tower([a, q(10.5, 0), q(10.5, -3.4), q(13.5, -3.4), q(13.5, .5), q(L, .5), c, d], H, 1, { 4: [[0, cut - 13.5, H], [cut - 13.5, L - 13.5, h2]], 5: [[0, D + .5, h2]], 6: [[0, L - cut, h2], [L - cut, L, H]] }); F.flat([a, q(10.5, 0), q(10.5, -3.4), q(13.5, -3.4), q(13.5, .5), q(cut, .5), q(cut, -D), d].map((p) => [...p, H]), roof).flat([q(cut, .5), q(L, .5), c, q(cut, -D)].map((p) => [...p, h2]), roof); F.glazing(frame(q(cut, .5), q(cut, -D)), 0, D, h2, H, { bay: 2.6, floor: 3.6, list: blue, id: 77, line: steel }); F.rect(frame(b, q(L, .5)), 0, 60, .5, h2, 0, steel);
    F.prism([q(17, -9), q(38, -9), q(38, -23), q(17, -23)], H, H + 3.4, shade, roof); }
  // North Tower, towards Dunsmuir Street, with stepped ends
  { const p = [[519.6, -362.2], [517.1, -372.7], [564.4, -419.2], [574.8, -416.7], [594.9, -397.1], [597, -389.5], [544.9, -337]]; tower(p, 111.4, 2); F.flat(p.map((q) => [...q, 111.4]), roof).prism([[540, -362], [571, -393], [578, -386], [547, -355]], 111.4, 114.6, shade, roof); }
  // a plain slab at the corner in place of the carved figure
  { const g = sides[1], z = s.terrain.ground(...S) - .5; F.block((u, y, d) => g(u + 2.4, y, d), 0, z, 1.7, z + 5.4, .35, 1.25, red); s.solid([[2.4, .35], [4.1, .35], [4.1, 1.25], [2.4, 1.25]].map(([a, d]) => g(a, 0, d).slice(0, 2)), z + 5.4); }
  F.done();
  near(s, [525, -410], 280, (d) => { const E = new Front(d); for (const [f, dots, h] of fine) { if (dots) for (const [x, z] of dots) E.rect(f, x - .17, z - .17, x + .17, z + .17, .135, hole); else E.bars(f, h, 4, 2, -.5, .07, steel); } E.done(); });
}
