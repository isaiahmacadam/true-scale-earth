// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The entrance of Killarney Manor under its round canopy: four columns in two pairs, the door between fluted pilasters with a fan window over it, the tall stair
// window with the hall behind it, the long lantern on its chain, brass lamps, two steps of red tiles with black railings.
// Source: measured in photos by day and by night (see killarney-parts.js): columns, door, window, lamps and lantern fit both within about 10 cm.
// Estimated: the room behind the side windows.
// 3D made with: Claude Opus 5.6
import { lathe, panel } from '../../../../src/world/classical.js';
import { arc, fill, rib, segment } from '../../../../src/world/gothic.js';
import { round, sheetOn, wash } from '../../../../src/world/wash.js';
import { DOOR, HALF, HEAD, LANDING as L, NO, P, SILL, SOFFIT, STEP, TURN, flat, frame, gap, iron, make, on, pt, reveal, rod, smooth, tile, trim, twice, wall, white, wood } from './killarney-parts.js';
import { bulb, hall } from './killarney-stairs.js';

const f = P.wall([1.654, DOOR], [-1.654, DOOR]), M = f.l / 2, SPRING = 12.92, fan = segment(M, 1.4, SPRING, SPRING, 1.17, 10);
export const COLUMNS = [[1.5, 21.75], [2.2, 21.4], [-1.5, 21.75], [-2.2, 21.4]], LAMP = [0, 21.05, 18.35], BRACKETS = [[2, 20.146], [-2, 20.146]];
const milk = { c: '#e8dfca', r: .35, glow: 1.3 }, brass = { c: '#8d6a34', r: .35, m: .6 }, clear = { c: '#a9c4c8' }, warm = { c: '#7a6040', r: .1, glow: .4 }, mat = { c: '#2a2b2d', r: .98 }, hollow = { c: '#aaa79e', r: .8 };

function columns(F) {
  for (const c of COLUMNS) {
    const p = pt(...c); if (F.far) { lathe(F, p, [[.27, L], [.22, SOFFIT]], smooth, { sides: 8 }); continue; }
    lathe(F, p, [[.37, L], [.37, L + .09], [.385, L + .12], [.385, L + .17], [.35, L + .22], [.3, L + .24], [.31, L + .29], [.29, L + .33], [.255, L + .37]], smooth, { sides: 28 }); lathe(F, p, [[.255, L + .37], [.25, L + 4], [.235, L + 7], [.212, SOFFIT - .62]], white, { sides: 28 });
    lathe(F, p, [[.212, SOFFIT - .62], [.235, SOFFIT - .6], [.235, SOFFIT - .55], [.215, SOFFIT - .53], [.22, SOFFIT - .36], [.25, SOFFIT - .24], [.3, SOFFIT - .13], [.305, SOFFIT - .06], [.325, SOFFIT - .05], [.325, SOFFIT]], smooth, { sides: 28 });
  }
}

// the wall with the door: side windows, pilasters, the ledge with its small teeth, the fan, the stair window
function front(F, s) {
  wall(F, f, 0, f.l, 9.9, SOFFIT, [[flat(M, HALF, L, 12.7), 0], [fan, 0], [flat(M, HALF, SILL, HEAD), 0]], smooth); const d = -.14;
  if (F.far) { F.rect(f, M - .5, L, M + .5, 12.56, .04, wood); fill(F, f, fan, .03, gap); F.rect(f, M - HALF, SILL, M + HALF, HEAD, .03, gap); for (const x of [-.47, .47]) F.rect(f, M + x - .03, SILL, M + x + .03, HEAD, .08, trim); for (let i = 1; i < 6; i++) F.rect(f, M - HALF, SILL + i * STEP - .03, M + HALF, SILL + i * STEP + .03, .08, trim); return; }
  reveal(F, f, [M - HALF, L, M + HALF, 12.7], -.3, trim, tile); reveal(F, f, [M - HALF, SILL, M + HALF, HEAD], -.24, smooth); F.block(f, 0, 12.7, f.l, SPRING, -.04, .1, trim, { back: false }); F.rect(f, M - HALF, L, M + HALF, 12.7, -.3, hollow);
  F.block(f, 0, SPRING - .05, f.l, SPRING, .1, .15, trim, NO); F.fine(() => { for (let x = .06; x < f.l - .05; x += .11) F.block(f, x, SPRING - .12, x + .055, SPRING - .05, .1, .135, trim, NO); });
  // six panels in a white door; the handle is on the left
  const D = -.2, a = M - .5, b = M + .5; F.block(f, a, L + .02, b, 12.56, -.28, D, wood, NO).block(f, a - .11, L, a - .01, 12.66, -.3, -.1, trim, NO).block(f, b + .01, L, b + .11, 12.66, -.3, -.1, trim, NO).block(f, a - .01, 12.57, b + .01, 12.7, -.3, -.1, trim, NO); for (const x of [a + .08, M + .04]) for (const [z0, z1] of [[10.71, 11.19], [11.39, 12.05], [12.21, 12.48]]) { panel(F, f, x, z0, x + .38, z1, D, trim, { w: .035, out: .022 }).rect(f, x + .035, z0 + .035, x + .345, z1 - .035, D + .004, hollow); F.fine(() => F.rect(f, x + .07, z0 + .07, x + .31, z1 - .07, D + .012, trim)); }
  F.fine(() => { F.block(f, a + .035, 11.44, a + .075, 11.62, D, D + .03, iron, NO).block(f, a + .04, 11.53, a + .17, 11.555, D + .03, D + .06, iron, { back: true }); for (const z of [10.8, 11.55, 12.3]) F.block(f, b - .02, z, b + .01, z + .11, D, D + .012, brass, NO); });
  for (const e of [-1, 1]) {
    // a fluted pilaster with a rosette, and a side window of two by seven panes
    const [p, q] = e < 0 ? [M - .92, M - .61] : [M + .61, M + .92], [u, v] = e < 0 ? [M - 1.4, M - .99] : [M + .99, M + 1.4]; F.block(f, p, L, q, 12.7, -.3, -.04, trim, NO).block(f, p - .02, L, q + .02, L + .2, -.3, -.02, trim, NO).block(f, p - .02, 12.36, q + .02, 12.4, -.3, -.015, trim, NO).block(f, p - .02, 12.66, q + .02, 12.7, -.3, -.01, trim, NO);
    F.fine(() => { for (let i = 0; i < 6; i++) { const x = p + .035 + i * .048; F.block(f, x, L + .24, x + .026, 12.32, -.04, -.022, trim, NO); } const c = [(p + q) / 2, 12.53]; F.shape(f, Array.from({ length: 12 }, (_, i) => { const r = i % 2 ? .06 : .085, t = i * Math.PI / 6; return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; }), -.04, -.02, hollow); });
    F.rect(f, u, 10.78, v, 12.62, -.2, warm).block(f, u, L, v, 10.78, -.3, -.12, trim, NO); for (const k of [[u, 10.78, u + .045, 12.7], [v - .045, 10.78, v, 12.7], [u, 12.6, v, 12.7]]) F.bar(f, ...k, -.2, -.12, trim); F.bars(f, [u + .045, 10.78, v - .045, 12.6], 2, 7, -.2, .02, trim, .05);
  }
  // the fan: two arcs and eleven rays
  const at = (t, k) => [M + Math.cos(t) * 1.4 * k, SPRING + Math.sin(t) * 1.17 * k], ring = (k, n = 18) => Array.from({ length: n + 1 }, (_, i) => at(Math.PI * i / n, k)); for (const [k, w] of [[.28, .03], [.62, .03]]) rib(F, f, ring(k), w, d, d + .05, trim); for (let i = 1; i < 12; i++) { const t = Math.PI * i / 12; rib(F, f, [at(t, .1), at(t, .985)], .024, d, d + .045, trim); } rib(F, f, arc(fan, -.025), .06, d - .04, .02, trim); F.shape(f, [...ring(.11, 8)], d, d + .06, trim); F.bar(f, M - 1.4, SPRING, M + 1.4, SPRING + .05, d, d + .06, trim);
  // the stair window: three panes wide and six high, the upper row in a frame of its own
  const x = [M - HALF, M - .465, M + .465, M + HALF]; for (const [i, q] of x.entries()) F.bar(f, q - (i === 0 ? 0 : i === 3 ? .06 : .03), SILL, q + (i === 0 ? .06 : i === 3 ? 0 : .03), HEAD, d, d + .09, trim); for (let i = 0; i <= 6; i++) { const z = SILL + i * STEP, w = i === 5 ? .055 : .028; F.bar(f, x[0], Math.max(SILL, z - w), x[3], Math.min(HEAD, z + w), d, d + .08, trim); }
  if (F.part === 'fine') return; s.panel(f(x[0], SILL, d), f(x[3], SILL, d), f(x[3], HEAD, d), f(x[0], HEAD, d), clear, s.glass); { const p = arc(fan, 0, 8); for (let i = 1; i < p.length; i++) s.raw([f(M, SPRING, d), f(...p[i], d), f(...p[i - 1], d)].flatMap(([a, b, c]) => [a, c, -b]), clear, s.glass); }
}

// The lantern: eight tall panes of cream glass between bars of black iron with pointed heads, on a chain with four thin stays
function lantern(F) {
  const [u, v] = LAMP, c = pt(u, v), z0 = 17.9, z1 = 18.78, r = .2, turn = Math.PI / 8 + TURN, p = (i, q, z) => { const a = turn + i * Math.PI / 4; return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q, z]; };
  lathe(F, c, [[.15, z0 - .02], [r, z0 + .02], [r, z1]], milk, { sides: 8, turn }); lathe(F, c, [[.06, z0 - .1], [.17, z0 - .06], [r + .035, z0 - .02], [r + .035, z0 + .07], [r + .01, z0 + .07]], iron, { sides: 8, turn }); lathe(F, c, [[r + .01, z1 - .03], [r + .035, z1 - .02], [r + .03, z1 + .04], [.12, z1 + .13], [.03, z1 + .19], [.02, z1 + .3]], iron, { sides: 8, turn }); rod(F, [...c, z1 + .28], [...c, SOFFIT], .012, iron, 5); if (F.far) return;
  lathe(F, c, [[.02, SOFFIT - .08], [.1, SOFFIT - .04], [.11, SOFFIT]], iron, { sides: 12 });
  F.fine(() => { for (let i = 0; i < 8; i++) { rod(F, p(i, r + .012, z0), p(i, r + .012, z1), .013, iron, 4); const w = frame(p(i + 1, r + .004, 0), p(i, r + .004, 0)).l, g = frame(p(i, r + .004, 0), p(i + 1, r + .004, 0)); for (const l of [[[.01, z1 - .24], [w * .22, z1 - .13], [w / 2, z1 - .05]], [[w - .01, z1 - .24], [w * .78, z1 - .13], [w / 2, z1 - .05]]]) rib(F, g, l, .012, 0, .012, iron); for (let k = 0; k < 3; k++) F.block(g, w * (k + .3) / 3, z0 - .02, w * (k + .75) / 3, z0 + .12, .02, .035, iron, NO); } for (let i = 0; i < 4; i++) rod(F, [...c, z1 + 1.15], p(i * 2 + .5, r + .02, z1 + .02), .005, iron, 3); });
}
function lamps(F) {      // a brass lamp on both walls, and the dark board beside the door
  twice(14, (w, span, e) => { const m = span(16.95, 16.95)[0], c = w(m, 0, .16), z = 13; F.block(w, m - .05, z - .12, m + .05, z + .16, 0, .03, brass, NO); rod(F, w(m, z - .02, .02), w(m, z - .02, .16), .014, brass, 5); lathe(F, c, [[.02, z - .16], [.05, z - .1], [.06, z - .08]], brass, { sides: 8 }); lathe(F, c, [[.055, z - .08], [.075, z + .13]], bulb, { sides: 8 }); lathe(F, c, [[.095, z + .13], [.05, z + .2], [.015, z + .26]], brass, { sides: 8 }); if (e > 0) F.block(w, 16.62, 11.6, 16.86, 12.42, 0, .05, gap, NO); });
}

// The landing with its curved front, two steps down, a railing on both sides of the way
const bow = (v, n = 8) => { const r = 8.9; return Array.from({ length: n + 1 }, (_, i) => { const u = 2.75 - 5.5 * i / n; return [u, v - r + Math.sqrt(r * r - u * u)]; }); }, EDGE = bow(22.72), POSTS = [[1.05, 21.86, L], [1.43, 22.66, L], [1.8, 23.42, null]];
export const FEET = bow(23.32);      // the line where the lower step stands on the path
function steps(F, s) {
  for (const e of [1, -1]) { const w = e > 0 ? P.wall([2.75, 20.85], [2.75, 23.3]) : P.wall([-2.75, 23.3], [-2.75, 20.85]), q = [2.47 - .5, 2.45], [a, b] = e > 0 ? [0, q[0]] : [q[1] - q[0], q[1]]; F.rect(w, a, 9.8, b, L, 0, tile); } F.fine(() => F.prism(on([[.6, 19.95], [.6, 21.2], [-.6, 21.2], [-.6, 19.95]].reverse()), L - .02, L + .022, mat));
  F.fine(() => { for (const e of [1, -1]) { const p = POSTS.map(([u, v, z]) => { const c = pt(e * u, v); return [...c, z ?? s.height(c)]; }); for (let i = 1; i < 3; i++) { const [a, b] = [p[i - 1], p[i]], n = i > 1 ? 6 : 7; for (let k = 0; k <= n; k++) { const t = k / n, c = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * t); rod(F, [c[0], c[1], c[2] + (k % n ? .1 : -.02)], [c[0], c[1], c[2] + .88], k % n ? .008 : .017, iron, 4); } for (const h of [.1, .88]) rod(F, [...a.slice(0, 2), a[2] + h], [...b.slice(0, 2), b[2] + h], h > .5 ? .021 : .01, iron, 5); } } });
}

export function base(s) {
  s.ground(on([[1.654, DOOR], [2.75, 20.9], ...EDGE, [-2.75, 20.9], [-1.654, DOOR]]).map((p) => [...p, L]), tile); for (let i = 1; i < EDGE.length; i++) s.steps(pt(...FEET[i - 1]), pt(...FEET[i]), [...pt(...EDGE[i - 1]), L], [...pt(...EDGE[i]), L], tile);
  for (const c of COLUMNS) s.solid(Array.from({ length: 6 }, (_, i) => { const p = pt(...c), t = i * Math.PI / 3; return [p[0] + Math.cos(t) * .3, p[1] + Math.sin(t) * .3]; }), SOFFIT);
  for (const e of [1, -1]) for (let i = 1; i < 3; i++) { const [a, b] = [POSTS[i - 1], POSTS[i]].map(([u, v]) => pt(e * u, v)); s.rails.push(...a, ...b, L + .9, L - .7); }
  // light after dark: the lantern lights the walls of the bay, its ceiling and the inner sides of the columns, the brass lamps the foot of the walls
  const p = pt(LAMP[0], LAMP[1]), big = { at: [...p, 18.2], c: '#ffedd8', power: 1.05 }, small = BRACKETS.map(([u, v]) => ({ at: [...pt(u * .93, v + .3), 13.1], c: '#ffb765', power: .3 })), all = [big, ...small], sheets = [];
  twice(14, (w, span) => { for (const [a, b, z0, z1] of [[13.4, 15.8, L, SOFFIT], [15.8, 17.05, L, 14.1], [15.8, 17.05, 15.8, 16.86], [15.8, 17.05, 18.56, 19.62], [15.8, 17.05, 21.28, SOFFIT], [17.05, 17.42, L, SOFFIT]]) { const [u0, u1] = span(a, b); sheets.push([sheetOn(w, u0, z0, u1, z1, .03), Math.ceil((u1 - u0) / .3), Math.ceil((z1 - z0) / .45), all, a === 13.4 ? (t) => Math.max(0, Math.min(1, (span(0, 1)[0] ? 1 - t : t) * 2 - .55)) : undefined]); } });
  sheets.push([(a, b) => [...pt(-3.1 + 6.2 * (1 - a), 20.3 + 2.6 * (1 - b)).slice(0, 2), SOFFIT - .03], 14, 6, [big], (a, b) => 1 - .5 * Math.abs(a - .5)]); for (const c of COLUMNS) sheets.push([round(pt(...c), (t) => .27 - .034 * t, L + .4, SOFFIT - .6), 28, 16, all]); wash(s, sheets, { veil: .25 });
  s.sparks([[...p, 18.3]], { c: '#fff0d8', size: 1.3, power: 1.1 }); s.sparks(BRACKETS.map(([u, v]) => [...pt(u * .94, v + .22), 13.05]), { c: '#ffbf73', size: .5, power: .6 }); s.sparks([[...pt(0, 16.3), 18]], { c: '#ffc98a', size: 1, power: .5 });
  s.lamp(...p, 18.2, 7.7, { reach: 9, power: .35, glow: false }); s.lamp(...pt(0, 20.6), 13, 2.5, { reach: 4, power: .25, glow: false });
}
export const parts = [make([...pt(0, 21), 15], 7, (F, s) => { columns(F); front(F, s); hall(F); lantern(F); if (!F.far) { lamps(F); steps(F, s); } })];
