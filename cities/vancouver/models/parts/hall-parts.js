// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heritage Hall, 3102 Main Street, the post office of 1916: its plan, surfaces, stones, windows and carved pieces, shared by the other hall-*.js files.
// Source: two openly licensed photos of 2010 and 2026, both solved for their camera, and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: which curtains are drawn, and the rooms behind the glass, of which the photos only show brass lamps and dark red walls.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { Front, rnd } from '../../../../src/world/front.js';
import { plan, rib } from '../../../../src/world/gothic.js';
import { lathe, roll } from '../../../../src/world/classical.js';
import { cap } from './georgia-parts.js';
import { NO, reveal } from './hotels-parts.js';

// u to the east along 15th Avenue, v to the north along Main Street, both turned a little with the streets; z metres above the sea
const TURN = -1.39 * Math.PI / 180, P = plan(1465, -3038, TURN); export const pt = P.pt;
// walls: along the wall from left to right as one stands in front of it, height, metres out of it
export const north = (v) => Object.assign((x, z, d = 0) => pt(-x, v + d, z), { a: TURN + Math.PI }), west = (u) => Object.assign((x, z, d = 0) => pt(u - d, -x, z), { a: TURN - Math.PI / 2 }), east = (u) => Object.assign((x, z, d = 0) => pt(u + d, x, z), { a: TURN + Math.PI / 2 }), south = (v) => Object.assign((x, z, d = 0) => pt(x, v - d, z), { a: TURN });
// the same wall counted from the point m
export const from = (f, m) => Object.assign((x, z, d = 0) => f(x + m, z, d), { a: f.a });
export const square = (u, v, h, k = h) => [[u - h, v - k], [u + h, v - k], [u + h, v + k], [u - h, v + k]].map((p) => pt(...p));

// the tower stands at the corner; two pavilions end the fronts along 15th Avenue and along Main Street, and between them the walls stand back
export const TOWER = { u: -10.625, v: 9.46, h: 2.975 }, NE = { u: 5.5, v: 9.28, h: 2.9, k: 3.07 }, SW = { u: -10.95, v: -11.2, h: 2.75, k: 3.25 }, MID = 12.25, BACK = -11.45, REAR = 2.9, YARD = 8.2, END = -14.45;
// the line of the fronts from the lane round both streets to the neighbour, for everything that runs along them
export const LINE = [[NE.u + NE.h, 6.21], [NE.u + NE.h, 12.35], [NE.u - NE.h, 12.35], [NE.u - NE.h, MID], [-7.65, MID], [-7.65, 12.435], [-13.6, 12.435], [-13.6, 6.485], [BACK, 6.485], [BACK, -7.95], [-13.7, -7.95], [-13.7, END]].map((p) => pt(...p));

const t = (c, more) => ({ c, r: .92, finish: FINISH.concrete, ...more });
export const stone = t('#a59476'), trim = t('#9b8b6e'), carved = { c: '#a39272', r: .85 }, ROCK = ['#7e6f58', '#87775e', '#74664f', '#8b7c63'].map((c) => t(c)), sooty = t('#5f5543'), joint = { c: '#5d5241', r: .95 }, brick = { c: '#967b57', r: .92, finish: FINISH.brick }, plain = { c: '#7d6a55', r: .95, finish: FINISH.brick }, frame = { c: '#4a4f52', r: .5 }, iron = { c: '#1b1c1e', r: .5, m: .3 };
export const slate = { c: '#47484b', r: .8, finish: FINISH.shingles }, scales = { c: '#5c5c5a', r: .8, finish: FINISH.shingles, run: 3.12 }, copper = { c: '#59625c', r: .6 }, dark = { c: '#2f3331', r: .55 }, verd = { c: '#8b9a86', r: .7 }, lead = { c: '#a4a7a3', r: .6 }, tar = { c: '#55544f', r: .97 }, wood = { c: '#4a2c1c', r: .55 }, brass = { c: '#8a6a30', r: .4, m: .5 };
const PANES = ['#1b2022', '#22282b', '#1e2528', '#2a3134'].map((c) => ({ c, r: .19, m: .62 })), WARM = [{ c: '#6b5233', r: .1, glow: .4 }, { c: '#7a603c', r: .1, glow: .5 }], BLIND = ['#a9a798', '#b7b4a6', '#9a9a90'].map((c) => ({ c, r: .5 })), LACE = { c: '#b4ab97', r: .6, glow: .07 };
export const pane = (lit, ...k) => rnd(...k, 4) < lit ? WARM[rnd(...k, 6) < .5 ? 0 : 1] : PANES[Math.floor(rnd(...k, 7) * 3.999)];

// One part of the building: from afar, from nearby, and with its small pieces
export const make = (at, r, draw) => ({ at, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main').glass(clear); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine').glass(clear); draw(F, s); F.done(); } });
export const clear = { c: '#a9b6b8', thin: true };

// A stone with a face as it broke in the quarry: its edges lie flat, everything between them stands out unevenly
function rock(F, f, a, b, z0, z1, d, out, k, st) {
  const n = Math.max(3, Math.round((b - a) / .17)), g = .012, X = (i) => i < 1 ? 0 : i >= n ? 1 : i === 1 ? .055 : i === n - 1 ? .945 : i / n, Y = [0, .16, .5, .84, 1], swell = .75 + .25 * rnd(k, 5);
  const at = (i, j) => { const edge = !i || i === n || !j || j === 4, u = X(i) + (edge ? 0 : (rnd(k, i, j) - .5) * .35 / n), w = Y[j] + (edge ? 0 : (rnd(k, i, j, 1) - .5) * .12); return f(a + g + (b - a - 2 * g) * u, z0 + g + (z1 - z0 - 2 * g) * w, edge ? d + .012 : d + out * swell * (.55 + .45 * rnd(k, i, j, 2)) * (j === 3 ? .82 : 1)); };
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if (rnd(k, i, j, 3) < .5) F.tri(q[0], q[1], q[2], st).tri(q[0], q[2], q[3], st); else F.tri(q[0], q[1], q[3], st).tri(q[1], q[2], q[3], st); }
}
// what is left of a..b between openings [x0, x1]
const rests = (a, b, holes) => { const l = []; let u = a; for (const [x0, x1] of [...holes].sort((p, q) => p[0] - q[0])) { if (x0 > u + .01) l.push([u, x0]); u = Math.max(u, x1); } if (b > u + .01) l.push([u, b]); return l; };
// one course of rock-faced stones, or with `smooth` of dressed ones that lie a little deeper
export function course(F, f, a, b, z0, z1, holes, smooth, d = 0) {
  for (const [p, q] of rests(a, b, holes)) {
    const k = Math.round(z0 * 100), n = Math.max(1, Math.round((q - p) / (smooth ? 1.1 : .78))); if (F.far) { const m = smooth ? 1 : Math.max(1, Math.round((q - p) / 1.7)); for (let i = 0; i < m; i++) F.rect(f, p + (q - p) * i / m, z0, p + (q - p) * (i + 1) / m, z1, d, smooth ? stone : ROCK[Math.floor(rnd(k, i, p) * 3.99)]); continue; }
    if (smooth) { F.rect(f, p, z0, q, z1, d, stone); F.fine(() => { for (let i = 1; i < n; i++) { const x = p + (q - p) * (i + (rnd(k, i, p) - .5) * .4) / n; F.rect(f, x - .006, z0, x + .006, z1, d + .004, joint); } }); continue; }
    F.block(f, p, z0, q, z1, d, d + .035, joint, { back: false }); let x = p; for (let i = 0; i < n; i++) { const e = i === n - 1 ? q : p + (q - p) * (i + 1 + (rnd(k, i, p, 7) - .5) * .5) / n, st = ROCK[Math.floor(rnd(k, i, p, 8) * 3.99)], y = x; if (F.part !== 'fine') F.rect(f, y + .01, z0 + .01, e - .01, z1 - .01, d + .042, st); F.fine(() => rock(F, f, y, e, z0, z1, d + .036, .1, k + i * 31 + Math.round(p * 10), st)); x = e; }
  }
}
// The ground floor: from the grass up to the ledge under the tall windows, and seven pairs of rough and smooth courses above it. tall: middles and half widths of the windows, low: those of the basement
export const LEDGE = 52.72, HEAD = 56.44, FOOT = 49.2, TALL = .8, SILL = 58.4;
// ends: which end is an outer corner, where the stones of both walls have to meet; gap: [middle, half width] of a door that goes down to the ground
export function base(F, f, a0, b0, { tall = [], low = tall, foot = FOOT, wide = .85, ends = [0, 0], gap = null } = {}) {
  if (gap) { const [m, w] = gap; base(F, f, a0, m - w, { tall: tall.filter(([x]) => x < m), low: low.filter(([x]) => x < m), foot, wide, ends: [ends[0], 0] }); return base(F, f, m + w, b0, { tall: tall.filter(([x]) => x > m), low: low.filter(([x]) => x > m), foot, wide, ends: [0, ends[1]] }); }
  const a = a0 - ends[0] * .06, b = b0 + ends[1] * .06, a2 = a0 - ends[0] * .047, b2 = b0 + ends[1] * .047, own = (i) => i % 2 ? [a0, b0] : [a2, b2];
  const L = low.map(([m, w = wide]) => [m - w, m + w]), T = tall.map(([m, w = TALL]) => [m - w - .02, m + w + .02]);
  for (const [p, q] of rests(a, b, L)) F.rect(f, p, 49.86, q, 51.08, .06, stone); F.rect(f, a, foot, b, 49.86, .06, stone).rect(f, a, 51.08, b, 51.35, .06, stone); if (!F.far) F.fine(() => { for (const [p, q] of rests(a, b, L)) for (const z of [50.25, 50.85]) F.rect(f, p, z - .008, q, z + .008, .064, joint); });
  for (const [m, w = wide] of low) { F.rect(f, m - w, 49.86, m + w, 51.08, -.3, pane(.12, m * 9, 3)); reveal(F, f, [m - w, 49.86, m + w, 51.08], -.3, stone, trim, .06); if (!F.far) for (const x of [m - w, m - .04, m + w - .08]) F.bar(f, x, 49.86, x + .08, 51.08, -.3, -.24, frame); F.fine(() => { for (let x = m - w + .16; x < m + w - .1; x += .14) F.bar(f, x - .01, 49.86, x + .01, 51.08, -.16, -.14, iron); }); }
  course(F, f, a2, b2, 51.56, 52.04, []); course(F, f, a2, b2, 52.04, 52.54, []);
  let z = HEAD; for (let i = 0; z > LEDGE + .02; i++) { const h = i % 2 ? .26 : .36, z0 = Math.max(LEDGE, z - h); course(F, f, ...own(i), z0, z, T, i % 2 === 1); z = z0; }
}
// a moulding along a line; `dirt`: how many of its last faces lie in the rain and have gone dark
export const around = (F, profile, st, line = LINE, closed = false, dirt = 0) => { const p = F.far ? profile.filter(([, , far]) => far) : profile, k = p.length - 1 - (F.far ? Math.min(dirt, 1) : dirt); F.cornice(line, p.slice(0, k + 1), st, { closed }); if (dirt) F.cornice(line, p.slice(k), sooty, { closed }); };
// the ledges that run along the ground floor; the third number of a point keeps it for the view from far away
export const MIDDLE = [[0, 56.43, 1], [.06, 56.44], [.06, 56.6], [.1, 56.63], [.1, 56.78], [.02, 56.82, 1], [.02, 57.14, 1], [.07, 57.17], [.11, 57.26], [.16, 57.3], [.34, 57.35], [.4, 57.41], [.5, 57.45, 1], [.5, 57.54], [.55, 57.6, 1], [.55, 57.66, 1], [-.35, 57.78, 1]];
export function belts(F) {
  // the two lower ones end on both sides of the door
  for (const line of [[...LINE.slice(0, 9), pt(BACK, .9)], [pt(BACK, -2.45), ...LINE.slice(9)]]) { around(F, [[.06, 51.35, 1], [.13, 51.37], [.16, 51.42, 1], [.16, 51.5, 1], [.05, 51.57, 1]], trim, line, false, 1); around(F, [[.02, 52.52, 1], [.1, 52.55], [.17, 52.6, 1], [.17, 52.67, 1], [0, 52.73, 1]], trim, line, false, 1); }
  around(F, MIDDLE, trim, LINE, false, 2);
}
// the cornice of the upper storey: three flat bands, a smooth frieze and the ledge that carries the gutter
export const CROWN = [[.06, 61.66, 1], [.06, 61.78], [.1, 61.8], [.1, 61.94], [.16, 61.98], [.16, 62.04], [.06, 62.08, 1], [.06, 62.44, 1], [.1, 62.46], [.14, 62.52], [.22, 62.54], [.38, 62.6], [.44, 62.68], [.52, 62.7, 1], [.52, 62.8], [.58, 62.88, 1], [.58, 62.95, 1]];

// A leaf that lies on a wall, its middle raised
export const leaf = (F, f, x, z, a, l, w, d, e, st) => { const co = Math.cos(a), si = Math.sin(a), q = (i, j) => [x + co * i - si * j, z + si * i + co * j], tip = q(l, 0), foot = q(0, 0), u = q(l * .5, w), v = q(l * .5, -w), o = f(...q(l * .5, 0), d + e); for (const [g, h] of [[foot, v], [v, tip], [tip, u], [u, foot]]) F.tri(f(...g, d), f(...h, d), o, st); };
// a leaf that grows up a capital and curls over at its tip
const curl = (F, f, x, z, h, w, d, out, st) => { const p = [[1, 0, .01], [1.05, .45, .3], [.9, .8, .7], [.5, .98, 1.05], [.36, .86, 1.2]].map(([k, y, o]) => [w * k, z + h * y, d + out * o]); for (let i = 0; i < 4; i++) { const [a, b] = [p[i], p[i + 1]]; F.quad(f(x - a[0], a[1], a[2] - .012), f(x, a[1], a[2]), f(x, b[1], b[2]), f(x - b[0], b[1], b[2] - .012), st).quad(f(x, a[1], a[2]), f(x + a[0], a[1], a[2] - .012), f(x + b[0], b[1], b[2] - .012), f(x, b[1], b[2]), st); } };
// A flat pier with a sunk panel and a leafed capital. d: how far it stands out, z: its foot, where the capital begins, its top
export const RISE = [57.78, 61.13, 61.68];
export function pier(F, f, a, b, d = .1, [z0, zc, z1] = RISE, d0 = 0) {
  const m = (a + b) / 2, w = (b - a) / 2; if (F.far) return F.block(f, a, z0, b, zc, d0, d, trim, NO).block(f, a - .03, zc, b + .03, z1, d0, d + .05, carved, { back: false, top: false });
  F.block(f, a - .07, z0, b + .07, z0 + .14, d0, d + .07, trim, { back: false, under: false }).block(f, a - .035, z0 + .14, b + .035, z0 + .24, d0, d + .035, trim, { back: false, under: false }).block(f, a, z0 + .24, b, zc, d0, d, trim, NO).block(f, a - .03, zc, b + .03, zc + .06, d0, d + .035, carved, { back: false }).block(f, a, zc + .06, b, z1 - .08, d0, d + .01, carved, NO).block(f, a - .06, z1 - .08, b + .06, z1, d0, d + .1, carved, { back: false });
  return F.fine(() => {
    const e = .055, x0 = a + e, x1 = b - e, y0 = z0 + .36, y1 = zc - .1; for (const q of [[a, z0 + .24, x0, zc], [x1, z0 + .24, b, zc], [x0, z0 + .24, x1, y0], [x0, y1, x1, zc]]) F.block(f, ...q, d, d + .022, trim, { back: false, ends: true }); leaf(F, f, m, y1, -Math.PI / 2, .3, .06, d, .03, carved);
    const h = z1 - .08 - zc - .06, z = zc + .06; for (const k of [-.68, 0, .68]) curl(F, f, m + k * w, z, h * .52, w * .33, d + .01, .06, carved); for (const k of [-1, -.34, .34, 1]) curl(F, f, m + k * w, z + h * .22, h * .56, w * .3, d + .01, .075, carved);
    for (const e2 of [-1, 1]) roll(F, f, m + e2 * (w - .02), z1 - .17, .075, d0, d + .1, carved, e2, { turns: 1, n: 8, back: false }); leaf(F, f, m, z1 - .13, Math.PI / 2, .1, .05, d + .1, .03, carved);
  });
}
// A garland between two points, thickest in the middle, with a loose end hanging at both
export function garland(F, f, a, b, z, sag, d, st = carved, thick = .11) {
  if (F.far) { const m = (a + b) / 2, p = (x, y) => f(x, y, d + .03); return F.quad(p(a, z - .06), p(m, z - sag - .1), p(m, z - sag + .06), p(a, z + .06), st).quad(p(m, z - sag - .1), p(b, z - .06), p(b, z + .06), p(m, z - sag + .06), st); } const n = 9, at = (i) => { const k = i / n; return [a + (b - a) * k, z - sag * 4 * k * (1 - k)]; }, pts = Array.from({ length: n + 1 }, (_, i) => at(i)); rib(F, f, pts, thick, d, d + .05, st, { chamfer: .02 });
  return F.fine(() => { for (let i = 0; i <= n; i++) { const [x, y] = pts[i], q = at(Math.min(n, i + .5)), p = at(Math.max(0, i - .5)), t0 = Math.atan2(q[1] - p[1], q[0] - p[0]), k = .7 + 1.2 * (i / n) * (1 - i / n); for (const e of [-1, 1]) leaf(F, f, x, y, t0 + e * .9 + (i < n / 2 ? 0 : Math.PI), thick * 1.7 * k, thick * .5, d + .03, .05, st); lathe(F, f(x, 0, d + .05), [[.01, y - thick * .4 * k], [thick * .42 * k, y], [.01, y + thick * .4 * k]], st, { sides: 6 }); } for (const [x, e] of [[a, -1], [b, 1]]) { leaf(F, f, x, z, -Math.PI / 2, thick * 3.4, thick * .5, d, .05, st); leaf(F, f, x, z, Math.PI / 2 + e * .7, thick * 1.8, thick * .5, d, .05, st); } });
}
// the carved head in the middle of a bay
export function head(F, f, m, z, d, st = carved) {
  F.shape(f, [[m - .1, z - .3], [m + .1, z - .3], [m + .15, z + .3], [m - .15, z + .3]], d, d + .1, st); if (F.far) return F; return F.fine(() => { lathe(F, f(m, 0, d + .1), [[.03, z - .19], [.08, z - .15], [.115, z - .02], [.12, z + .08], [.08, z + .18], [.02, z + .21]], st, { sides: 9 }); F.block(f, m - .018, z - .04, m + .018, z + .05, d + .2, d + .245, st, NO); for (const a of [-1, -.5, 0, .5, 1]) leaf(F, f, m + a * .07, z + .1, Math.PI / 2 - a * 1.1, .2, .045, d + .14, .05, st); });
}
// An upper window: a flat frame of stone, a stone cross in the opening, and four wooden sashes behind it. w: half the width of its glass
export function cross(F, f, m, w, z0, z1, d, id, { t0 = .3, sill = true, mid = .585 } = {}) {
  const e = d - .24, y = z0 + (z1 - z0) * mid, a = m - w, b = m + w, st = trim; F.rect(f, a - t0, z0 - .2, a, z1 + t0, d + .05, st).rect(f, b, z0 - .2, b + t0, z1 + t0, d + .05, st).rect(f, a, z1, b, z1 + t0, d + .05, st).rect(f, a, z0 - .2, b, z0, d + .05, st);
  F.quad(f(a - t0, z0 - .2, d), f(a - t0, z0 - .2, d + .05), f(a - t0, z1 + t0, d + .05), f(a - t0, z1 + t0, d), st).quad(f(b + t0, z0 - .2, d + .05), f(b + t0, z0 - .2, d), f(b + t0, z1 + t0, d), f(b + t0, z1 + t0, d + .05), st).quad(f(a - t0, z1 + t0, d + .05), f(b + t0, z1 + t0, d + .05), f(b + t0, z1 + t0, d), f(a - t0, z1 + t0, d), st); reveal(F, f, [a, z0, b, z1], e, st, st, d + .05);
  [[a, z0, m - .095, y - .09], [m + .095, z0, b, y - .09], [a, y + .09, m - .095, z1], [m + .095, y + .09, b, z1]].forEach(([x0, y0, x1, y1], i) => {
    const on = pane(.3, id, m * 9), blind = rnd(id, m * 7, 5), drop = i < 2 ? 0 : blind < .5 ? .5 + .5 * rnd(id, m, i) : 0; F.rect(f, x0, y0, x1, y1, e, on); if (drop) F.rect(f, x0, y1 - (y1 - y0) * drop, x1, y1, e + .004, on.glow ? LACE : BLIND[Math.floor(blind * 5.9)]); if (F.far) return;
    for (const q of [[x0, y0, x0 + .06, y1], [x1 - .06, y0, x1, y1], [x0 + .06, y0, x1 - .06, y0 + .07], [x0 + .06, y1 - .06, x1 - .06, y1]]) F.bar(f, ...q, e, e + .06, frame); if (i < 2) F.fine(() => F.bar(f, x0 + .06, (y0 + y1) / 2 - .02, x1 - .06, (y0 + y1) / 2 + .02, e, e + .05, frame));
  });
  F.block(f, m - .095, z0, m + .095, z1, e, d - .02, st, NO).block(f, a, y - .09, b, y + .09, e, d - .02, st, { ends: false, back: false }); if (F.far) return F;
  if (sill) F.block(f, a - t0 - .06, z0 - .2, b + t0 + .06, z0 - .07, d, d + .13, st, { back: false });
  return F.fine(() => { const x0 = a - t0, x1 = b + t0, y1 = z1 + t0; for (const q of [[x0, z0 - .07, x0 + .08, y1], [x1 - .08, z0 - .07, x1, y1], [x0 + .08, y1 - .08, x1 - .08, y1], [a - .05, z0, a, z1 + .05], [b, z0, b + .05, z1 + .05], [a, z1, b, z1 + .05]]) F.block(f, ...q, d + .05, d + .085, st, { back: false }); });
}
// A tall window of the hall: three small panes over one large one, curtains, and behind the glass a real room with a brass chandelier. deep: how far the wall goes in
export function hall(F, f, m, id, { deep = .34, lamp = true, w = TALL, top = 56.36, room = 1.9 } = {}) {
  const a = m - w, b = m + w, z0 = LEDGE, y = 55.32, e = -deep; reveal(F, f, [a, z0, b, top], e, trim, trim, .0); F.rect(f, a - .02, top, b + .02, HEAD, 0, trim);
  if (F.far) { F.rect(f, a, z0, b, y, e, WALL2).rect(f, a, y, b, top, e, LACE).rect(f, a, y - .07, b, y + .07, e + .05, frame); for (const [p, q, x, z] of [[a, z0, a + .08, top], [b - .08, z0, b, top], [a, top - .08, b, top], [m - w / 3 - .025, y, m - w / 3 + .025, top], [m + w / 3 - .025, y, m + w / 3 + .025, top]]) F.rect(f, p, q, x, z, e + .04, frame); if (lamp) F.rect(f, m - .12, 54.05, m + .12, 54.5, e + .02, bulb).rect(f, m - .015, 54.5, m + .015, y, e + .02, brass); return F; }
  F.rect(f, a, z0, b, top, e + .02, clear);
  const r = e - room, x0 = a - .5, x1 = b + .5; F.rect(f, x0, 53.75, x1, 56.0, r, WALL).rect(f, x0, z0, x1, 53.7, r, wood).rect(f, x0, 53.7, x1, 53.78, r + .01, brass).rect(f, x0, 56.0, x1, top + .3, r, LACE).quad(f(x0, z0, e), f(x0, z0, r), f(x0, top + .3, r), f(x0, top + .3, e), WALL2).quad(f(x1, z0, r), f(x1, z0, e), f(x1, top + .3, e), f(x1, top + .3, r), WALL2).quad(f(x0, z0, e), f(x1, z0, e), f(x1, z0, r), f(x0, z0, r), wood).quad(f(x0, top + .3, r), f(x1, top + .3, r), f(x1, top + .3, e), f(x0, top + .3, e), LACE);
  for (const [p, q] of [[a, a + .08], [b - .08, b]]) F.block(f, p, z0, q, top, e, e + .1, frame, { back: false }); for (const [p, q] of [[z0, z0 + .12], [y - .07, y + .07], [top - .08, top]]) F.block(f, a + .08, p, b - .08, q, e, e + .1, frame, { back: false, ends: false }); for (const k of [-1, 1]) F.bar(f, m + k * w / 3 - .025, y + .07, m + k * w / 3 + .025, top - .08, e, e + .08, frame);
  // curtains: white cloth in folds behind the small panes, and one drawn to the side at most windows
  const folds = (p, q, z2, z3) => { const n = Math.max(3, Math.round((q - p) / .07)); for (let i = 0; i < n; i++) { const g = (k) => f(p + (q - p) * k / n, 0, e - .1 - (k % 2) * .05).slice(0, 2); F.quad([...g(i), z2], [...g(i + 1), z2], [...g(i + 1), z3], [...g(i), z3], LACE); } }; folds(a, b, y - .02, top); const k = rnd(id, 5); if (k < .7) { const c = .16 + .22 * rnd(id, 6); if (k < .45) folds(b - c, b, z0, y); if (k > .25) folds(a, a + c, z0, y); }
  if (lamp) chandelier(F, f, m, 54.0, r + room * .45); return F;
}
const WALL = { c: '#4e2a1f', r: .9, glow: .13 }, WALL2 = { c: '#452a20', r: .9, glow: .08 }, bulb = { c: '#ffb648', r: .5, glow: .9 };
// brass lamp: a ring with eight glasses that hangs on three chains
export function chandelier(F, f, m, z, d) {
  const c = f(m, 0, d); lathe(F, c, [[.02, z], [.2, z + .03], [.27, z + .12], [.27, z + .17], [.24, z + .17]], brass, { sides: 14 }); lathe(F, c, [[.2, z + .16], [.22, z + .5], [.2, z + .62]], bulb, { sides: 12 }); lathe(F, c, [[.23, z + .6], [.24, z + .68], [.05, z + .8], [.02, 56.6]], brass, { sides: 10 });
  return F.fine(() => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = [c[0] + Math.cos(a) * .27, c[1] + Math.sin(a) * .27]; lathe(F, q, [[.01, z + .15], [.014, z + .62]], brass, { sides: 4 }); lathe(F, q, [[.015, z + .62], [.045, z + .66], [.05, z + .72], [.03, z + .77]], bulb, { sides: 6 }); } });
}
// closes the end of a moulding
export const stop = (F, f, x, profile, st, right) => cap(F, f, x, F.far ? profile.filter(([, , far]) => far) : profile, st, right);
export { NO, reveal, rib, lathe, roll, rnd };
