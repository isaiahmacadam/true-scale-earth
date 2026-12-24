// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Granville Island: the public market, the theatre beside it and the yellow restaurant on the point. The shape of every roof and wall comes from the federal
// laser scan of 2016 and outlines from OpenStreetMap, see pipeline/roofs.py. Colours after photos on Wikimedia Commons where a building can be told
// apart there. Doors and windows are placed by rule and are a guess. The long awning, the two canopies and the board on the roof were
// measured in the same scan; which wall carries the smaller sign is a guess. 3D made with: Claude Opus 5.6
import { Front, frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { group, st, STEEL, DARK, WOOD } from '../../../src/world/sheds.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import data from './granville-island-market.json' with { type: 'json' };
import { at as hall, inside, outlines } from './granville-island-market-inside.js';
import gangways from './gangways.json' with { type: 'json' };

export const at = { x: -1040, y: -1345, radius: 130 };
const WHITE = st('#f1efe6', { r: .6, glow: .55 }), BOARD = st('#25282b', { r: .7 }), GREEN = st('#2f7a56', { r: .92 }), CREAM = st('#efebdd', { r: .92 }), RED = st('#c23a2c', { r: .45, m: .2 }), BLUE = st('#2c62a0', { r: .92 });

// a post with a footing and two struts up to the beam it carries
const post = (d, x, y, z, top, ux, uy) => { d.rod([x, y, z - .3], [x, y, top], .13, WOOD, 7); for (const e of [-1, 1]) d.rod([x, y, top - .75], [x + ux * .7 * e, y + uy * .7 * e, top - .05], .05, WOOD, 4); d.solid([[x - .13, y - .13], [x + .13, y - .13], [x + .13, y + .13], [x - .13, y + .13]], top); };

// The covered walk along the street: striped cloth from the wall down to a red pipe, on round timber posts.
function walk(d, D, a, b, g) {
  const f = frame(a, b), n = Math.round(f.l / .62), w = f.l / n, hi = 7.75, lo = 6.62, out = 2.15;
  for (let i = 0; i < n; i++) { const u = i * w, s = i % 2 ? CREAM : GREEN; D.quad(f(u, lo, out), f(u + w, lo, out), f(u + w, hi, .08), f(u, hi, .08), s).quad(f(u + w, lo - .02, out), f(u, lo - .02, out), f(u, hi - .02, .08), f(u + w, hi - .02, .08), s).rect(f, u, lo - .34, u + w, lo, out + .02, s); }
  d.rod(f(0, lo - .38, out), f(f.l, lo - .38, out), .055, RED, 7); const u = [(b[0] - a[0]) / f.l, (b[1] - a[1]) / f.l];
  d.rod(f(.1, lo + .5, .05), f(.1, lo - .38, out), .04, RED, 5);      // the first post leaves the way to the door of the hall free
  for (let k = 0, m = Math.round(f.l / 4.05); k <= m; k++) { const q = f(2.4 + (f.l - 2.7) * k / m, 0, out - .2); post(d, q[0], q[1], g, lo - .1, ...u); if (k % 2) d.lamp(...f(.3 + (f.l - .6) * k / m, 0, 1.2).slice(0, 2), 6.3, 2.5, { reach: 6, power: .7, glow: false }); }
}

// A canopy that stands free: a ridge roof on two rows of posts.
function canopy(d, D, a, b, half, eaves, ridge, g, one, two) {
  const f = frame(a, b), n = Math.round(f.l / 1.2), w = f.l / n, u = [(b[0] - a[0]) / f.l, (b[1] - a[1]) / f.l];
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const s = i % 2 ? one : two, p = [f(i * w, eaves, half * e), f((i + 1) * w, eaves, half * e), f((i + 1) * w, ridge, 0), f(i * w, ridge, 0)], q = p.map(([x, y, z]) => [x, y, z - .03]); e > 0 ? D.quad(...p, s).quad(q[1], q[0], q[3], q[2], s) : D.quad(p[1], p[0], p[3], p[2], s).quad(...q, s); }
  for (const e of [-1, 1]) { d.rod(f(0, eaves - .06, half * e), f(f.l, eaves - .06, half * e), .05, RED, 6); for (let k = 0, m = Math.round(f.l / 5.4); k <= m; k++) { const q = f(.25 + (f.l - .5) * k / m, 0, (half - .12) * e); post(d, q[0], q[1], Math.min(g, d.terrain.ground(q[0], q[1])), eaves - .08, ...u); } }
  for (let k = 1; k < f.l / 7; k++) d.lamp(...f(k * 7, 0, 0).slice(0, 2), eaves - .2, eaves - g, { reach: 7, power: .7, glow: false });
}

// The board above the ridge, written on both sides, on a black frame with lamps that lean over its top.
function board(d, D, a, b, foot, z0, z1, text) {
  for (const [p, q, side] of [[a, b, 1], [b, a, -1]]) { const f = frame(p, q), h = 1.22, w = textWidth(text, h); D.rect(f, 0, z0, f.l, z1, .16, BOARD); letters(D, f, text, (f.l - w) / 2, z0 + (z1 - z0 - h) / 2, h, .2, WHITE, 1.9); if (side > 0) { D.quad(f(0, z1, .16), f(f.l, z1, .16), f(f.l, z1, -.16), f(0, z1, -.16), DARK).quad(f(0, z0, -.16), f(f.l, z0, -.16), f(f.l, z0, .16), f(0, z0, .16), DARK); for (const [u, v, k] of [[0, -.16, .16], [f.l, .16, -.16]]) D.quad(f(u, z0, v), f(u, z0, k), f(u, z1, k), f(u, z1, v), DARK); }
    for (let k = 0, m = Math.round(f.l / 3); k < m; k++) { const u = (k + .5) * f.l / m; d.rod(f(u, z1, .1), f(u, z1 + .45, .3), .025, DARK, 4).rod(f(u, z1 + .45, .3), f(u, z1 + .4, .85), .025, DARK, 4).rod(f(u, z1 + .42, .85), f(u, z1 + .25, .82), .12, DARK, 6); } }
  const f = frame(a, b); for (let k = 0, m = Math.round(f.l / 4); k <= m; k++) { const u = .1 + (f.l - .2) * k / m; d.rod(f(u, foot, 0), f(u, z1, 0), .07, DARK, 5); for (const e of [-1, 1]) d.rod(f(u, foot - .62, 1.3 * e), f(u, z0 + .2, 0), .045, DARK, 4); }
  for (const z of [z0 - .05, foot + .35]) d.rod(f(0, z, 0), f(f.l, z, 0), .06, DARK, 5);
}

// The blue railings of the two wharves, open where a gangway goes down to the docks.
const WHARVES = [[[-1093.7, -1282], [-1093.7, -1267.35], [-1043.5, -1267.35], [-1043.5, -1281]], [[-995.8, -1287], [-987.3, -1292.9], [-978, -1302.6], [-981.7, -1310]]], PAINT = st('#2f6ea6', { r: .45, m: .2 });
function wharf(d, line) {
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (u) => { const x = a[0] + (b[0] - a[0]) * u / l, y = a[1] + (b[1] - a[1]) * u / l; return [x, y, d.terrain.ground(x, y) + .15]; }; let from = 0;
    for (const u of [...gangways.ways.map(([x, y]) => { const u = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l, q = at(u); return u > 0 && u < l && Math.hypot(x - q[0], y - q[1]) < 1.6 ? u : null; }).filter((u) => u !== null).sort((p, q) => p - q), l + 1]) { const to = Math.min(l, u - 1); if (to - from > .5) d.railing([at(from), at(to)], 1.08, PAINT, 1.8); from = u + 1; } }
}

export function build(s) {
  const far = new Front(s), g = 3.8, G = s.terrain.ground(data.buildings[0].f[0][0][0], data.buildings[0].f[0][0][1]) + .12; group(s, data.buildings);
  // the north hall can be walked into
  outlines(s, data.buildings[0], 0, G); visited(s, hall(30, 13), 85, inside(data.buildings[0], 0, G));
  visited(s, [-1040, -1345], 230, [(d) => {
    const D = new Front(d); WHARVES.forEach((l) => wharf(d, l)); walk(d, D, [-1062.8, -1343.1], [-1024.7, -1390.1], g);
    canopy(d, D, [-1083.9, -1285.1], [-1083.2, -1312.3], 1.3, 6.6, 7.3, g, CREAM, BLUE); canopy(d, D, [-1056.8, -1272.8], [-1056.2, -1299.6], 2.1, 6.45, 7.65, g, CREAM, st('#b8392e', { r: .92 }));
    // the smaller sign on the street side of the middle hall, above a truss of dark steel
    const f = frame([-1058.2, -1348.6], [-1049.9, -1358.6]), h = .95, t = 'PUBLIC MARKET', w = textWidth(t, h); D.block(f, .8, 9.5, f.l - .8, 11.3, .02, .16, BOARD); letters(D, f, t, (f.l - w) / 2, 9.93, h, .2, WHITE, 1.9);
    for (const z of [8.3, 9.4]) d.rod(f(.3, z, .3), f(f.l - .3, z, .3), .06, DARK, 6); for (let u = .3, k = 0; u < f.l - 1.3; u += 1.24, k++) d.rod(f(u, k % 2 ? 8.3 : 9.4, .3), f(u + 1.24, k % 2 ? 9.4 : 8.3, .3), .035, DARK, 4);
    D.done();
  }], { solid: true });
  // the board is seen from the bridge and from across the water, so it is always drawn
  board(s, far, [-1066.4, -1337.2], [-1038.8, -1314.2], 13.3, 14.35, 16.35, 'GRANVILLE ISLAND PUBLIC MARKET'); s.sparks([0, .2, .4, .6, .8, 1].map((t) => [-1066.4 + 27.6 * t, -1337.2 + 23 * t, 16.9]), { c: '#ffe2b0', size: .5 }); far.done();
}
