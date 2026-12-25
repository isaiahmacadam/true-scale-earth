// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The Gordon and Leslie Diamond Health Care Centre at Laurel Street and West 12th Avenue (2006): two blocks of smooth grey concrete with narrow
// windows that change places from floor to floor, a glass hall between them and glass screens with white dots on the roof.
// Measured in the provincial laser scan of 2018: both blocks, their steps, the hall with its rounded roof, the round roof house, the stepped terraces on the east side.
// Worked out from an openly licensed photo of 2006 (link in docs/HOSPITALS-AND-MALLS.md), which shows a part of the east side: concrete, joints, windows, the orange band, the dotted screen.
// Estimated: the other three sides after the same pattern, the glass hall, the entrance.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { frame, rnd } from '../../../../src/world/front.js';
import { barrel, mass, turned, standing } from './massing.js';

const wall = { c: '#94928f', r: .92 }, joint = { c: '#6f6d6b', r: 1 }, deck = { c: '#8d8c89', r: 1 }, cap = { c: '#8a8886', r: .9 }, orange = { c: '#c9502a', r: .6 }, frit = { c: '#b9c8d2', r: .2, m: .1, finish: FINISH.pebble }, rail = { c: '#c9cfd2', r: .4, m: .5 }, white = { c: '#dfe3e2', r: .5 }, stone = { c: '#a3a09b', r: .9 }, slats = { c: '#6b6f71', r: .7, finish: FINISH.slats };
const pane = [{ c: '#7e8462', r: .1, glow: .18 }, ...['#3f6467', '#355256', '#4b7375', '#2c4144'].map((c) => ({ c, r: .08, m: .18 }))], hall = [{ c: '#7c7c62', r: .1, glow: .2 }, { c: '#486067', r: .06, m: .25 }, { c: '#53707a', r: .06, m: .25 }, { c: '#3c525a', r: .06, m: .25 }];
const { rect, pt } = turned(-370, -2605, -1.25), FLOOR = 4.1, TOP = 92;
export const at = { x: -370, y: -2607, radius: 52 };
export function build(s) { standing(s, [-370, -2607, 65], 52, draw); }

function draw(F, s) {
  const plain = (st) => (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, st), more = { roof: deck, top: cap, rim: .5 };
  // concrete, floor by floor: in every bay of 3.4 m two narrow panes, their places drawn by lot
  const fronts = (f, u0, u1, z0, z1, b, e, land) => {
    const L = u1 - u0, n = Math.floor((L - .8) / 3.4); if (n < 1 || z1 - z0 < 2) return F.rect(f, u0, z0, u1, z1, 0, wall); const w = (L - .8) / n, t0 = TOP - FLOOR * Math.floor((TOP - z0 - 1.2) / FLOOR); F.rect(f, u0, z0, u1, t0, 0, wall);
    for (let z = t0, k = 0; z < z1 - .1; z += FLOOR, k++) {
      const top = Math.min(z + FLOOR, z1); if (top - z < 3.6) { F.rect(f, u0, z, u1, z1, 0, wall); break; }
      const kk = Math.round((z - 40) / FLOOR), band = land && kk === 3 && (e === 1 || e === 0), cols = []; for (let i = 0; i < n; i++) { const r = Math.floor(rnd(b.id, e, kk, i) * 3), c = u0 + .4 + i * w; cols.push(c + [.75, .75, 1.65][r], c + [1.75, 2.7, 2.65][r]); }
      const hi = z + 3.15, lo = z + .85, tall = band ? z + 2.1 : hi; F.grid(f, u0, u1, z, top, cols, [[lo, tall]], { wall, panes: pane, w: .72, deep: .16, lit: .22, id: b.id * 9 + kk });
      if (band) F.block(f, u0, z + 2.3, u1, z + 3.9, 0, .12, orange, { back: false }); F.fine(() => { F.rect(f, u0, z - .02, u1, z + .025, .03, joint); if (!band) for (const m of cols) { F.block(f, m - .34, z + 1.75, m + .34, z + 2.3, -.16, -.06, white, { back: false }).rect(f, m - .25, z + 1.84, m + .25, z + 2.21, -.055, pane[4]); } });
    }
  };
  const glass = (f, u0, u1, z0, z1) => F.glazing(f, u0, u1, z0, z1, { bay: 2.1, floor: FLOOR, list: hall, lit: .35, id: 7, line: rail, w: .07, d: -.1 }).rect(f, u0, z1 - .02, u1, z1, 0, rail);
  const screen = (f, u0, u1, z0, z1) => { F.rect(f, u0, z0, u1, z1, 0, frit); F.fine(() => { for (let u = u0; u <= u1; u += 2.4) F.bar(f, u, z0, u + .08, z1, 0, .06, rail); }); };
  mass(F, s, [
    { id: 1, p: rect(7.5, -22.4, 28.6, 35.3), z: TOP, face: fronts, ...more }, { id: 2, p: rect(-25.5, -12.3, -6.7, 27.7), z: TOP, face: fronts, ...more }, { id: 3, p: rect(-6.7, -2, 7.5, 27.7), z: TOP, face: fronts, ...more },
    { p: rect(-19, -11, -6, 22), z: 96.4, face: screen, ...more, rim: .3 }, { p: rect(7.5, -21, 21.5, 26.5), z: 96.4, face: screen, ...more, rim: .3 }, { p: rect(-6, -1.5, 7.5, 6), z: 96.4, face: screen, ...more, rim: .3 },
    { p: Array.from({ length: 28 }, (_, i) => pt(.8 + Math.cos(i / 14 * Math.PI) * 9.6, 12.5 + Math.sin(i / 14 * Math.PI) * 9.6)), z: 98.4, face: plain(slats), ...more, rim: .2 },
    { id: 4, p: rect(-25.5, -29.5, -6.7, -12.3), z: 80.8, face: fronts, ...more }, { id: 5, p: rect(7.5, -39.3, 28.6, -22.4), z: 80.8, face: fronts, ...more },
    { p: rect(-6.7, -29.5, 7.5, -2), z: 77.2, face: glass, ...more }, { p: rect(-6.9, -37, 7.5, -29.5), z: 55.6, face: glass, ...more, rim: .3 },
    { id: 6, p: rect(-22.7, 27.7, -2.2, 35.3), z: 69.9, face: fronts, ...more }, { id: 7, p: rect(-2.2, 27.7, 7.5, 30.5), z: 69.9, face: glass, ...more }, { p: rect(-2.2, 30.5, 7.5, 35.3), z: 55, face: glass, ...more }, { id: 8, p: rect(-28, 24.5, -25.5, 29), z: 66.2, face: fronts, ...more },
    ...[[23.5, 35.6, 69.9], [15, 23.5, 66.1], [6, 15, 62.4], [-4.5, 6, 58.7]].map(([a, b, z]) => ({ p: rect(28.6, a, 32.8, b), z, face: glass, ...more, top: stone, rim: .8 })),
  ]);
  barrel(F, pt(.4, -29.3), pt(.4, -3), 77.4, 4, 2.2, hall[2], rail, { n: 8, every: 2.6 });
  for (const [a, b] of [[[-25.3, -29.3], [-6.9, -29.3]], [[-25.3, -12.5], [-25.3, -29.3]], [[7.7, -39.1], [28.4, -39.1]], [[28.4, -39.1], [28.4, -22.6]]]) { const [p, q] = [pt(...a), pt(...b)]; const f = frame(p, q); F.block(f, 0, 81.3, f.l, 84.2, -.06, .06, frit, { back: true }); F.fine(() => s.railing([[...p, 84.1], [...q, 84.1]], .15, rail, 2.4)); }
}
