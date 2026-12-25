// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Vancouver General Hospital, the old health centre at 715 West 12th Avenue: a cream building of the 1940s in the shape of an H, with ribbed
// bands between its windows, tall fluted piers over the door and curved stairs with two lamps.
// Measured in the provincial laser scan of 2018: both wings with their steps, the bar between them, the boxes on the roof, porch and stairs.
// Worked out from openly licensed photos of 2005 and 2011 (links in docs/HOSPITALS-AND-MALLS.md): the court on 12th Avenue with everything named above.
// Estimated: the sides and the back after the same pattern, the number of windows there.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { frame } from '../../../../src/world/front.js';
import { letters, textWidth } from '../../../../src/world/oldfront.js';
import { columns, mass, turned, standing } from './massing.js';

const cream = { c: '#cfc9b1', r: .9 }, taupe = { c: '#8f8374', r: .92 }, groove = { c: '#6f6559', r: 1 }, deck = { c: '#8a8882', r: 1 }, cap = { c: '#c4bea7', r: .9 }, wood = { c: '#7a4f2f', r: .7 }, blue = { c: '#2a6a8e', r: .6 }, iron = { c: '#26302e', r: .5, m: .3 }, globe = { c: '#f4ecd6', r: .4, glow: .6 }, step = { c: '#9b978d', r: .95, finish: FINISH.concrete }, white = { c: '#e6e3d8', r: .7 };
const panes = [{ c: '#8b8162', r: .12, glow: .2 }, ...['#404a4e', '#333d42', '#525b5c', '#2b3438'].map((c) => ({ c, r: .1, m: .12 }))];
const { pt, rect } = turned(4, -2640, -1.25), STEP = 3.65;
export const at = { x: 4, y: -2640, radius: 36 };
export function build(s) { standing(s, [4, -2640, 45], 36, draw); }

function draw(F, s) {
  const more = { roof: deck, top: cap, rim: .45 }, plain = (f, u0, u1, z0, z1) => F.rect(f, u0, z0, u1, z1, 0, cream);
  const bands = (f, u0, u1, z0, z1, b, e) => {
    const cols = columns(u0, u1, 2.6, .5), list = []; for (let z = b.head; z - 1.9 > z0 + .5; z -= STEP) if (z < z1 - .5) list.unshift([z - 1.9, z]); if (!cols.length || !list.length) return plain(f, u0, u1, z0, z1); let z = z0;
    for (const [lo, hi] of list) { F.rect(f, u0, z, u1, lo - .12, 0, cream).grid(f, u0, u1, lo - .12, hi + .12, cols, [[lo, hi]], { wall: taupe, panes, w: 1.3, deep: .22, lit: .24, id: 40 + e * 7 + (hi | 0) + (b.head | 0), sill: cream }); z = hi + .12;
      F.fine(() => { for (let i = 0; i <= cols.length; i++) { const a = i ? cols[i - 1] + .7 : u0 + .1, c = i < cols.length ? cols[i] - .7 : u1 - .1; for (let k = 0; k < 4; k++) F.rect(f, a, lo + .22 + k * .5, c, lo + .29 + k * .5, .03, groove); } for (const m of cols) F.bar(f, m - .65, (lo + hi) / 2 - .04, m + .65, (lo + hi) / 2 + .04, -.22, -.16, white); }); }
    F.rect(f, u0, z, u1, z1, 0, cream); if (z1 > 56) F.block(f, u0, z1 - 1.15, u1, z1 - .95, 0, .14, cream, { back: false });
  };
  // the middle of the court: five tall strips of window between fluted piers, a pair of windows on either side
  const court = (f, u0, u1, z0, z1, b, e) => {
    if (e !== 0) return bands(f, u0, u1, z0, z1, b, e); const m = (u0 + u1) / 2, w = 4.1; bands(f, u0, m - w, z0, z1, b, 8); bands(f, m + w, u1, z0, z1, b, 9); F.rect(f, m - w, z0, m + w, 50.6, 0, cream).rect(f, m - w, 59, m + w, z1, 0, cream);
    for (let i = 0; i < 3; i++) { const a = m - 2.7 + i * 2.7; F.rect(f, a - .75, 50.6, a + .75, 59, -.35, taupe); for (const hi of [58.6, 58.6 - STEP]) F.rect(f, a - .62, hi - 1.95, a + .62, hi, -.3, panes[1 + (i + (hi | 0)) % 4]); for (const u of [a - .75, a + .75]) F.quad(f(u, 50.6, -.35), f(u, 50.6, 0), f(u, 59, 0), f(u, 59, -.35), cream); F.quad(f(a - .75, 59, -.35), f(a + .75, 59, -.35), f(a + .75, 59, 0), f(a - .75, 59, 0), cream); }
    for (const [a, c] of [[-4.1, -3.45], [-1.95, -.75], [.75, 1.95], [3.45, 4.1]]) { F.rect(f, m + a, 50.6, m + c, 59, 0, cream); F.fine(() => { const n = Math.round((c - a) / .3); for (let k = 0; k < n; k++) F.block(f, m + a + (k + .18) * (c - a) / n, 50.8, m + a + (k + .82) * (c - a) / n, 58.7, 0, .09, cream, { back: false }); }); }
  };
  const door = (f, u0, u1, z0, z1, b, e) => { if (e !== 0) return plain(f, u0, u1, z0, z1); const m = (u0 + u1) / 2, z = 48.4; F.hole(f, u0, z0, u1, z1, [m - 1.9, z, m + 1.9, z1 - 1.1], 1, { wall: cream, pane: panes[1] }); for (const u of [-.95, .95]) F.block(f, m + u - .8, z, m + u + .8, z + 2.1, -1, -.9, wood, { back: false }).rect(f, m + u - .5, z + .5, m + u + .5, z + 1.9, -.88, panes[0]); F.fine(() => letters(F, f, '715', m - textWidth('715', .55) / 2, z1 - .85, .55, .05, blue)); };
  const W = [-20.4, -7.2], E = [8.6, 21.8], hi = 58.9, lo = 55.2;
  mass(F, s, [
    { p: rect(W[0], 11, W[1], 27.6), z: 57.1, head: lo, face: bands, ...more }, { p: rect(W[0], -5.8, W[1], 11), z: 61.1, head: hi, face: bands, ...more }, { p: rect(W[0], -22, W[1], -5.8), z: 60.4, head: hi, face: bands, ...more },
    { p: rect(E[0], 11, E[1], 27.2), z: 57.1, head: lo, face: bands, ...more }, { p: rect(E[0], -6.6, E[1], 11), z: 61.1, head: hi, face: bands, ...more }, { p: rect(E[0], -22.6, E[1], -6.6), z: 57.1, head: lo, face: bands, ...more },
    { p: rect(W[1], -4.4, E[0], 10.8), z: 61.1, head: hi, face: court, ...more }, { p: rect(-10.4, -3.6, -4.8, 2.4), z: 66, face: plain, ...more, rim: .2 }, { p: rect(5.6, -4.3, 11, 2), z: 66, face: plain, ...more, rim: .2 }, { p: rect(-5.4, 4.6, -2.6, 10.6), z: 64.5, face: plain, ...more, rim: .2 },
    { p: rect(-4.4, -12, 5.8, -4.4), z: 50.4, face: door, ...more, rim: .6 }, { p: rect(-14.4, 27.6, -9, 32), z: 53.6, face: plain, ...more }, { p: rect(8.6, 27.2, 14, 31.5), z: 53.6, face: plain, ...more },
  ]);
  // the stairs up from 12th Avenue between curved walls, each with a lamp at its foot
  const g = frame(pt(-3, -12), pt(4.4, -12)), top = 48.4, foot = s.terrain.level(...pt(.7, -22)), n = Math.max(4, Math.min(16, Math.round((top - foot) / .165))), run = 9.2 / n, m = g.l / 2;
  for (let i = 0; i < n; i++) { const z = top - (i + 1) * (top - foot) / n; F.rect(g, 1.2, z, g.l - 1.2, z + (top - foot) / n, .6 + i * run, step).quad(g(1.2, z, .6 + i * run + run), g(g.l - 1.2, z, .6 + i * run + run), g(g.l - 1.2, z, .6 + i * run), g(1.2, z, .6 + i * run), step); } F.quad(g(1.2, top, .6), g(g.l - 1.2, top, .6), g(g.l - 1.2, top, 0), g(1.2, top, 0), step);
  for (const k of [-1, 1]) {
    const N = 10, line = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [m + k * (2.5 + .9 * t * t), .1 + t * 9.6, top + 1 - (top - foot) * Math.min(1, t * 1.02) ** 1.1]; });
    for (let i = 0; i < N; i++) { const [a, b] = [line[i], line[i + 1]], q = (p, x, z) => g(p[0] + k * x, z, p[1]); for (const x of [0, .45]) F.quad(q(a, x, foot - 1), q(b, x, foot - 1), q(b, x, b[2]), q(a, x, a[2]), cream); F.quad(q(a, 0, a[2]), q(b, 0, b[2]), q(b, .45, b[2]), q(a, .45, a[2]), cream); }
    const e = line[N], f = frame(g(e[0] + k * .22 - .6, 0, e[1] - .6), g(e[0] + k * .22 + .6, 0, e[1] - .6)); F.block(f, 0, foot - 1, 1.2, foot + 1.75, 0, 1.2, cream, { back: true }); F.fine(() => F.rect(f, .3, foot + .75, .9, foot + 1.3, 1.23, blue)); const o = f(.6, 0, .6);
    if (F.part === 'main') { s.rod([o[0], o[1], foot + 1.75], [o[0], o[1], foot + 4.6], .06, iron, 6); s.kit.ball(.24, globe, o[0], foot + 4.85, -o[1], 10); s.sparks([[o[0], o[1], foot + 4.85]], { c: '#ffe2b0', size: .8, power: .7 }); }
  }
}
