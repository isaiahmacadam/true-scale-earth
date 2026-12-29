// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Killarney Manor: its plan, surfaces and windows, shared by the other killarney-*.js files.
// Source: outline, roofs and ground from the laser scan of 2016; windows, storeys and depths measured in photos of the front by working out where each camera stood
// (most points fit within 5 cm). The photos were only looked at, see docs/OLD-BUILDINGS.md.
// Estimated: which blinds are down and where the light is on.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { frame, inset, rnd } from '../../../../src/world/front.js';
import { flat, plan, rod, wall } from '../../../../src/world/gothic.js';
import { NO, loaf, make, reveal } from './hotels-parts.js';

// u to the east and v to the north from the middle of the house, z metres above the sea. The house is the same on both sides of u = 0
export const TURN = -Math.PI / 180, P = plan(-3598.3, -1553.5, TURN), pt = P.pt, OVER = .42;      // OVER: how far the edge of the roof stands out of the wall
export const FOOT = 8.8, SOFFIT = 21.51, ROOF = 22.05, RIM = 22.82, LANDING = 10.54, DOOR = 19.8;      // DOOR: v of the wall with the entrance
export const ROWS = [[12.05, 12.87], [14.26, 15.72], [17.02, 18.48], [19.78, 21.21]], SLABS = [13.55, 16.3, 19.05];      // sill and head of the windows of each storey; floors of the balconies
export const SILL = 14.33, HEAD = 20.9, STEP = (HEAD - SILL) / 6, HALF = 1.42;      // the tall stair window: foot, top, height of one pane, half its width

const both = (half) => [...half, ...half.map(([u, v]) => [-u, v]).reverse()], EAST = [[3, -23.3], [12, -32.8], [26.1, -32.8], [26.1, -17.3], [23, -17.3], [21.2, -15.6], [18.8, -15.6], [8.5, -5.2], [8.5, 2.9], [18.5, 12.9], [21.3, 12.9], [23.5, 15.2], [26, 15.2], [26, 32.55], [13.8, 32.55]];
// the round canopy bulges out of the court between the two wings: middle v and radius of its edge
export const ROUND = { v: 18.67, r: 4.83, n: 18 }, bulge = (r, n = ROUND.n) => { const a = Math.asin(Math.min(1, (22.14 - ROUND.v) / ROUND.r)); return Array.from({ length: n + 1 }, (_, i) => { const t = a + (Math.PI - 2 * a) * i / n; return [Math.cos(t) * r, ROUND.v + Math.sin(t) * r]; }); };
export const WALL = inset(both([...EAST, [DOOR + OVER - 18.74, DOOR + OVER]]), OVER), EDGE = inset([...EAST, ...bulge(ROUND.r), ...EAST.map(([u, v]) => [-u, v]).reverse()], OVER);      // where the walls stand, and the line that the cornice follows
export const side = (i) => P.wall(WALL[i], WALL[(i + 1) % WALL.length]), LAST = 30;      // the wall from corner i to the next, counter-clockwise; LAST - i is its mirror image
export const on = (list) => list.map((p) => pt(...p));
// both halves of the house: draws on the wall i and on its mirror image. span(a, b) gives a stretch of the wall measured from its eastern version
export const twice = (i, draw) => { for (const e of [1, -1]) { const f = side(e > 0 ? i : LAST - i); draw(f, (a, b) => e > 0 ? [a, b] : [f.l - b, f.l - a], e); } };

export const white = { c: '#d3d1ca', r: .95 }, smooth = { c: '#cfcdc6', r: .85 }, trim = { c: '#d6d5cf', r: .6 }, rim = { c: '#b3b1a9', r: .9 }, brick = { c: '#5f3a31', r: .85, finish: FINISH.brick }, tile = { c: '#6b4b40', r: .75, finish: FINISH.tiles }, plinth = { c: '#8d939a', r: .9 }, gap = { c: '#23272b', r: .7 }, line = { c: '#77766f', r: .9 };
export const iron = { c: '#1b1d1f', r: .5, m: .3 }, black = { c: '#1f2124', r: .75 }, alu = { c: '#9ba0a2', r: .4, m: .4 }, tar = { c: '#5b5a57', r: .97 }, deck = { c: '#8b8982', r: .95 }, siding = { c: '#8d9296', r: .7, finish: FINISH.ribs }, band = { c: '#cccbc5', r: .7 }, wood = { c: '#d8d7d2', r: .5 };
const DARK = ['#20262a', '#272e32', '#1b2023', '#2c3438'].map((c) => ({ c, r: .24 })), LIT = [{ c: '#4a3a2a', r: .1, glow: .3 }, { c: '#54412c', r: .1, glow: .42 }], BLIND = [{ c: '#a9a698', r: .5 }, { c: '#b3ab92', r: .5 }], GLOW = { c: '#c0a273', r: .5, glow: .14 };
export const pane = (...k) => rnd(...k, 4) < .26 ? LIT[rnd(...k, 6) < .5 ? 0 : 1] : DARK[Math.floor(rnd(...k, 7) * 3.999)];

// One sash window: two halves with six small panes each. The panes lie at depth d
function sash(F, f, a, b, z0, z1, d, ...k) {
  const g = pane(...k), h = rnd(...k, 11), w = .055, m = (z0 + z1) / 2; F.rect(f, a, z0, b, z1, d, g); if (h < .34) F.rect(f, a, z1 - (z1 - z0) * (.3 + h * 1.6), b, z1, d + .006, g.glow ? GLOW : BLIND[h < .17 ? 0 : 1]);
  for (const q of [[a, z0, a + w, z1], [b - w, z0, b, z1], [a + w, z0, b - w, z0 + w], [a + w, z1 - w, b - w, z1], [a + w, m - .03, b - w, m + .03]]) F.rect(f, ...q, d + .055, trim);
  F.fine(() => { for (const i of [1, 2]) { const x = a + w + (b - a - 2 * w) * i / 3; F.rect(f, x - .011, z0 + w, x + .011, z1 - w, d + .05, trim); } for (const z of [(z0 + w + m) / 2, (z1 - w + m) / 2]) F.rect(f, a + w, z - .011, b - w, z + .011, d + .05, trim); });
}
// The windows of the house. [kind, a, b, row]: 'pair' two sashes, 'triple' a plain pane between two sashes, 'low' the half sunken ground storey: a dark half with an iron pattern beside a sash,
// 'glass' a plain window. hood: a thin ledge over it
export const opening = ([, a, b, row]) => { const [z0, z1] = ROWS[row]; return [flat((a + b) / 2, (b - a) / 2, z0, z1), 0]; };
export function window(F, f, [kind, a, b, row, hood = false], id) {
  const [z0, z1] = ROWS[row], d = -.12, t = .035, x0 = a + t, x1 = b - t, y0 = z0 + .02, y1 = z1 - t, k = [id, row, Math.round(a * 9)], w = x1 - x0;
  if (F.far) { F.rect(f, a, z0, b, z1, .05, pane(...k)).rect(f, a, z0 - .1, b, z0, .07, brick); const m = (a + b) / 2, u = kind === 'triple' ? [a + w * .29, b - w * .29] : [m]; for (const x of u) F.rect(f, x - .06, z0, x + .06, z1, .11, trim); return F; }
  F.rect(f, a, z0, b, z1, d - .06, gap); reveal(F, f, [a, z0, b, z1], d - .06, smooth, brick);
  if (kind === 'triple') { const s = w * .285; sash(F, f, x0, x0 + s, y0, y1, d, ...k, 1); sash(F, f, x1 - s, x1, y0, y1, d, ...k, 2); const g = [x0 + s + .03, y0, x1 - s - .03, y1]; F.rect(f, ...g, d, pane(...k, 3)); for (const q of [[g[0], y0, g[0] + .05, y1], [g[2] - .05, y0, g[2], y1], [g[0], y0, g[2], y0 + .05], [g[0], y1 - .05, g[2], y1]]) F.rect(f, ...q, d + .055, trim); }
  else if (kind === 'low') { const m = (x0 + x1) / 2; F.rect(f, x0, y0, m, y1, d, DARK[2]); sash(F, f, m + .03, x1, y0, y1, d, ...k, 1); F.bar(f, m - .03, y0, m + .03, y1, d, d + .07, trim); F.fine(() => { for (let i = 1; i < 6; i++) { const x = x0 + (m - x0) * i / 6; F.rect(f, x - .008, y0, x + .008, y1, d + .06, iron); } for (let i = 1; i < 5; i++) { const z = y0 + (y1 - y0) * i / 5; F.rect(f, x0, z - .008, m, z + .008, d + .065, iron); } }); }
  else { const m = (x0 + x1) / 2; sash(F, f, x0, m - .035, y0, y1, d, ...k, 1); sash(F, f, m + .035, x1, y0, y1, d, ...k, 2); }
  F.block(f, a - .05, z0 - .095, b + .05, z0 - .005, 0, .07, brick, NO); if (hood) loaf(F, f, a - .2, b + .2, [[0, z1 + .17], [.09, z1 + .18], [.14, z1 + .23], [.13, z1 + .29], [0, z1 + .33]], smooth); return F;
}
export { NO, flat, frame, inset, loaf, make, reveal, rnd, rod, wall };
