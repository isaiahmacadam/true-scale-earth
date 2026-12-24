// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The two long wings of St. Paul's Hospital on Burrard Street (architects Gardiner and Mercer): the north wing of 1931 along Comox Street and the
// south wing of 1940, each with a stepped gable to Burrard Street, a stair hall behind a tall arched window on its outer side, and a corner cut back over a stone loggia.
// Measured in the 2016 federal laser scan: outlines, belts, sills, eaves, gables, roofs and what stands on them.
// Worked out from five openly licensed photos of 2010 and 2013 set against the scan: every window, belt, arch and balcony of both gables and of
// the Comox side as far as the stair hall. Photos and licences: docs/OLD-BUILDINGS.md.
// Estimated: the outer side of the south wing (taken as the mirror image of Comox Street), windows behind the stair halls and in the courts, the way in on Comox Street behind its red canopy.
// 3D made with: Claude Opus 5.6
import { Front } from '../../../src/world/front.js';
import { balustrade, console as bracket } from '../../../src/world/classical.js';
import { sheetOn, wash } from '../../../src/world/wash.js';
import * as H from './hospital-brick.js';
const { pt, south, east, west, north, face, win, striped, table, belt, chequer, gaps, reeds, arcade, coping, bigCross, ring, flat, ogive, mould, fill, wall, NO, brick, old, dark, cream, trim, carved, casing, granite, copper, soffit, verdigris, tile, tar, grey, iron } = H;

// u0..u1 its walls, g0..g1 the gable that stands forward, v0 its front, vs the front of the corners beside it, dz how far its top floors lie below the north wing's
const N = { id: 1, u0: 26.95, u1: 40.65, g0: 29.25, g1: 38.85, m: 34.05, v0: -45.2, vs: -41.2, v1: 19.2, eave: 61.65, side: 64.4, tip: 66.9, dz: 0, foot: 36.2 }, S = { id: 2, u0: -47, u1: -33.1, g0: -45.35, g1: -35.15, m: -40.25, v0: -45.65, vs: -44.95, v1: 30.6, eave: 61.3, side: 63.95, tip: 66.35, dz: -.35, foot: 33.4 };
const ROWS = [[42.8, 45.02], [46.6, 48.9], [50.5, 52.62], [54.55, 56.5], [58.55, 60.65]], STAIR = [-14.95, -4.75, -9.85], shift = [0, 0, 0, .15, 1];
const row = (W, i) => ROWS[i].map((z) => z + W.dz * shift[i]);
// columns of windows on the long sides, as places v: a window, or a pair of narrow ones under one arch on the fourth floor
const FRONT = { ones: [-39.15, -34.05, -30.95, -27.9, -24.85, -19.68], twins: [-36.72, -22.42] }, BACK = { ones: [2.8, 5.45, 8.5, 14.2, 17.2], twins: [.35, 11.4] };
const TOP = [[-38.4, 2.6, 'p'], [-34, 1.2, 's'], [-24.8, 1.2, 's'], [-20.9, 1.2, 's'], [-16.5, 2.4, 'p'], [-3.25, .9, 's'], [-1.25, 1.25, 'd'], [2.1, 1.25, 's'], [5.45, 1.2, 's'], [8.5, 1.2, 's'], [11.4, 2.4, 'p'], [14.2, 1.2, 's'], [17.2, 1.2, 's']];

// One long side: `sgn` turns places v into numbers on the wall, from vA to vB
function long(F, W, f, sgn, vA, vB, { ones, twins, top, ground = true, from = 0, foot = W.foot, plinth = 39.05, checks = true }) {
  const [a, b] = sgn > 0 ? [vA, vB] : [-vB, -vA], x = (v) => v * sgn, inside = (o) => o.m - o.w / 2 > a + .1 && o.m + o.w / 2 < b - .1, list = [], arches = [];
  for (let i = from; i < 4; i++) { const [lo, hi] = row(W, i); for (const v of ones) list.push({ m: x(v), w: 1.15, lo, hi, key: i === 3 }); for (const v of twins) for (const e of [-.55, .55]) list.push({ m: x(v) + e, w: .62, lo: lo + .38, hi: hi + (i === 3 ? .18 : 0), arch: i === 3 }); }
  const [lo, hi] = row(W, 4); for (const [v, w, k] of top) list.push({ m: x(v), w, lo, hi: hi + .05, k, bare: true }); const L = list.filter(inside); face(F, f, a, b, from ? row(W, from)[0] - 1.5 : 42.1, W.eave + .1, L);
  for (const v of twins) if (x(v) > a + 1 && x(v) < b - 1) { arches.push({ m: x(v), w: 2.6 }); if (!F.far) ring(F, f, ogive(x(v), 1.02, 0, row(W, 3)[1] + .05, 1.02, 6), .02, .3, 0, .06, dark); }
  if (checks) chequer(F, f, gaps(a, b, [...L.filter((o) => o.key), ...arches]), row(W, 3)[1] - .4, 0);
  if (ground) striped(F, f, a, b, foot, plinth, [...ones.map((v) => ({ m: x(v), w: 1.1, lo: 39.3, hi: 41.2 })), ...twins.flatMap((v) => [-.55, .55].map((e) => ({ m: x(v) + e, w: .62, lo: 39.6, hi: 41.2 })))].filter(inside));
  F.rect(f, a, W.eave - .82, b, W.eave - .34, .06, cream);
}
// the stone balcony on eight pointed corbels under a wide window of the top floor, set in a stone frame
function oriel(F, W, f, m) {
  const z = row(W, 4)[0], a = m - 3.4, b = m + 3.4, d = .85; F.block(f, m - 3.05, z, m + 3.05, W.eave - .36, 0, .06, trim, NO);
  F.block(f, a, z - .72, b, z - .06, 0, d, trim, NO); if (F.far) return; F.block(f, a - .06, z - .12, b + .06, z + .04, 0, d + .1, cream, NO); const n = 8, s = (b - a) / n;
  for (let i = 0; i <= n; i++) { const x = Math.min(b - .13, Math.max(a + .13, a + i * s)); F.block(f, x - .13, z - 1.7, x + .13, z - .72, 0, d * .55, trim, NO).block(f, x - .13, z - 1.25, x + .13, z - .72, d * .55, d, trim, NO); }
  for (let i = 0; i < n; i++) { const p = a + i * s + .13, q = p + s - .26, c = (p + q) / 2; F.shape(f, [[p, z - 1.25], [c, z - .82], [q, z - 1.25], [q, z - .7], [p, z - .7]], d - .14, d, trim); }
}
// a stone balcony with a row of small arches before a pair of windows, its corner running down in steps
function gallery(F, f, a, b, z, stepAt) {
  const d = .75, n = 6, s = (b - a - .7) / n; F.block(f, a, z - .42, b, z, 0, d, trim, NO).block(f, a, z + 1.12, b, z + 1.36, d - .3, d + .06, cream, { back: true }); for (const x of [a, b - .35]) F.block(f, x, z, x + .35, z + 1.12, 0, d, trim, { back: true }); if (F.far) { F.rect(f, a + .35, z, b - .35, z + 1.12, d - .1, dark); return; }
  F.block(f, a + .5, z - .7, b - .5, z - .42, 0, d - .2, carved, NO); for (let i = 0; i < n; i++) { const p = a + .35 + i * s, o = ogive(p + s / 2, s / 2 - .09, z, z + .78, s / 2 - .09, 3); wall(F, f, p, p + s, z, z + 1.12, [[o, 0]], cream, d - .05); mould(F, f, o, [[0, d - .05], [0, d - .22]], cream); wall(F, (x, y, e) => f(x, y, e), p, p + s, z, z + 1.12, [[o, 0]], cream, d - .22); }
  const e = stepAt < (a + b) / 2 ? 1 : -1, x = e > 0 ? a : b; for (let i = 0; i < 4; i++) { const w = .62 - i * .13; F.block(f, e > 0 ? x : x - w, z - .85 - i * .42, e > 0 ? x + w : x, z - .42 - i * .42, 0, .62 - i * .14, trim, NO); }
}

// The stair hall in the middle of the outer side: a gable over a stone arch three floors high, with lights of small panes
function stairs(F, W, f, sgn, s) {
  const [v0, v1, vm] = STAIR, m = vm * sgn, a = Math.min(v0 * sgn, v1 * sgn), b = Math.max(v0 * sgn, v1 * sgn), d = .6, z = W.dz, line = [[a, 65.1 + z], [a + .75, 65.1 + z], [m, 68.3 + z], [b - .75, 65.1 + z], [b, 65.1 + z]], big = ogive(m, 1.78, 42.8, 61.6 + z, 1.78, 8);
  const list = [0, 1, 2, 3, 4].flatMap((i) => { const [lo, hi] = i === 4 ? [59.4 + z, 61.4 + z] : row(W, i); return [-3.3, 3.3].map((e) => ({ m: m + e, w: 1, lo, hi, key: i === 4 })); });
  face(F, f, a, b, 42.1, line.map(([x, y]) => [x, y - .3]), list, { d, more: [[big, .6]] }); coping(F, f, line, { d }); arcade(F, f, line, { d }); bigCross(F, f, m, 65.45 + z, 2, d, { w: .2, arm: .56 });
  // stone round the arch, its outer blocks long and short in turn
  const deep = d - .42; if (F.far) { wall(F, f, m - 2.5, m + 2.5, 42.8, 64.2 + z, [], brick, d); mould(F, f, big, [[.62, d + .05], [0, d + .05]], trim); fill(F, f, big, d + .05, casing); } else { mould(F, f, big, [[.6, d], [.6, d + .07], [.34, d + .07], [.26, d - .02], [.2, d + .06], [.1, d + .06], [.04, d - .08], [0, d - .1], [0, deep]], trim); fill(F, f, big, deep, casing); }
  F.fine(() => { for (let k = 0, y = 43; y < 61.4 + z; y += .46, k++) for (const e of [-1, 1]) { const w = k % 2 ? .22 : .46, x = m + e * 2.38; F.block(f, e > 0 ? x : x - w, y, e > 0 ? x + w : x, y + .44, d, d + .06, trim, NO); } });
  const g = F.far ? d + .1 : deep + .05, glass = [{ c: '#2a3a38', r: .11, m: .1, glow: .2 }, { c: '#33443f', r: .1, glow: .24 }], pale = { c: '#7fae9b', r: .3, glow: .1 }, lead = { c: '#5a2f2c', r: .6 };
  for (const [z0, z1, bars] of [[43.6, 46.8, 4], [48.35 + z, 54.6 + z, 8], [56.2 + z, 60 + z, 5]]) for (let i = 0; i < 4; i++) { const x = m - 1.72 + i * .88, w = .78; F.rect(f, x, z0, x + w, z1, g, glass[(i + bars) % 2]); if (F.far) continue; F.block(f, x - .1, z0 - 1.6, x, z1, deep, deep + .14, cream, NO); F.fine(() => { F.bar(f, x + w / 2 - .02, z0, x + w / 2 + .02, z1, g, g + .05, lead); for (let j = 1; j < bars; j++) { const y = z0 + (z1 - z0) * j / bars; F.bar(f, x, y - .02, x + w, y + .02, g, g + .05, lead); } }); }
  fill(F, f, { ...big, w: 1.66 }, g + .01, pale, { from: 61.35 + z }); if (!F.far) { F.block(f, m - 1.78, 60.2 + z, m + 1.78, 61.35 + z, deep, deep + .1, trim, NO); F.fine(() => { for (let i = 1; i < 6; i++) { const x = i * .56 - 1.68, h = Math.sqrt(Math.max(0, 1.6 * 1.6 - x * x)); F.bar(f, m + x - .015, 61.35 + z, m + x + .015, 61.6 + z + h, g + .01, g + .05, trim); } for (let y = .35; y < 1.7; y += .35) { const w = Math.sqrt(Math.max(0, 1.6 * 1.6 - (y - .25) ** 2)); F.bar(f, m - w, 61.35 + z + y, m + w, 61.38 + z + y, g + .01, g + .05, trim); } }); for (const [y0, y1] of [[46.85, 48.3 + z], [54.65 + z, 56.15 + z]]) { F.rect(f, m - 1.78, y0, m + 1.78, y1, deep + .06, cream); reeds(F, f, m, 3.4, y0 + .15, y1 - .1, deep + .06, 0); } }
  // the block behind it: its two sides over the eaves, and a tiled roof across the wing
  const back = -(W.u1 - W.u0) + 2.6; for (const x of [a, b]) F.quad(...(x === b ? [f(x, W.foot, d), f(x, W.foot, -.1), f(x, W.eave, -.1), f(x, W.eave, d)] : [f(x, W.foot, -.1), f(x, W.foot, d), f(x, W.eave, d), f(x, W.eave, -.1)]), brick).quad(...(x === b ? [f(x, W.eave, d), f(x, W.eave, back), f(x, 64.8 + z, back), f(x, 64.8 + z, d)] : [f(x, W.eave, back), f(x, W.eave, d), f(x, 64.8 + z, d), f(x, 64.8 + z, back)]), brick);
  for (const [x, e] of [[a, 1], [b, -1]]) { const p = [f(x, 64.8 + z, d - .3), f(x, 64.8 + z, back), f(m, 67.75 + z, back), f(m, 67.75 + z, d - .3)]; F.quad(...(e > 0 ? p.reverse() : p), tile); if (!F.far) F.block(f, x + (e > 0 ? -.12 : -.18), 64.76 + z, x + (e > 0 ? .18 : .12), 65.1 + z, back, d - .43, trim, NO); }
  F.quad(f(b, W.eave, back), f(a, W.eave, back), f(a, 64.8 + z, back), f(b, 64.8 + z, back), brick).tri(f(b, 64.8 + z, back), f(a, 64.8 + z, back), f(m, 67.75 + z, back), brick);
  ground(F, W, f, sgn, a, b, d, m, s);
}
// the foot of the stair hall; on Comox Street it is a way in, under a stone balcony and a canopy of red tubes
function ground(F, W, f, sgn, a, b, d, m, s) {
  const red = { c: '#a3312a', r: .45 }, doors = W === N, list = [-3.4, 3.4].map((e) => ({ m: m + e, w: 1.1, lo: 39.3, hi: 41.2 })); if (!doors) list.push({ m: m - .9, w: 1.3, lo: 39.3, hi: 41.2, k: 'd' }, { m: m + .9, w: 1.3, lo: 39.3, hi: 41.2, k: 'd' });
  if (!doors) striped(F, f, a, b, W.foot, 39.05, list, { d }); else {
    const z = 38.42, hall = { c: '#a48a62', r: .12, glow: .32 }, glass = { c: '#5b625c', r: .1, glow: .28 }; striped(F, f, a, m - 2.2, W.foot, 39.05, [list[0]], { d }); striped(F, f, m + 2.2, b, W.foot, 39.05, [list[1]], { d }); F.rect(f, m - 2.2, 41.2, m + 2.2, 42.12, d, trim);
    F.quad(f(m - 2.2, W.foot, d), f(m - 2.2, W.foot, d - .9), f(m - 2.2, 41.2, d - .9), f(m - 2.2, 41.2, d), trim).quad(f(m + 2.2, W.foot, d - .9), f(m + 2.2, W.foot, d), f(m + 2.2, 41.2, d), f(m + 2.2, 41.2, d - .9), trim).quad(f(m - 2.2, 41.2, d - .9), f(m + 2.2, 41.2, d - .9), f(m + 2.2, 41.2, d), f(m - 2.2, 41.2, d), trim).quad(f(m - 2.2, z - .02, d + .1), f(m + 2.2, z - .02, d + .1), f(m + 2.2, z - .02, d - .9), f(m - 2.2, z - .02, d - .9), grey).rect(f, m - 2.2, W.foot, m + 2.2, z - .02, d + .1, granite);
    F.rect(f, m - 2.2, z - .02, m + 2.2, 41.2, d - .9, casing); for (let i = 0; i < 4; i++) { const x = m - 2.12 + i * 1.07; F.rect(f, x, z + .08, x + 1.02, z + 2.25, d - .84, i % 2 ? hall : glass).rect(f, x, z + 2.35, x + 1.02, 41.12, d - .84, glass); }
    if (!F.far) { F.block(f, m - 2.6, 42.12, m + 2.6, 42.4, d, d + 1.1, trim, NO); balustrade(F, f, m - 2.4, m + 2.4, 42.4, 43.5, d + .95, cream, { t: .24, every: .34 }); for (const e of [-1, 1]) { F.block(f, m + e * 2.5 - .16, 42.4, m + e * 2.5 + .16, 43.62, d + .75, d + 1.1, cream, { back: true }); bracket(F, f, m + e * 2.3, .3, 41.35, 42.12, d, d + .85, trim); }
      F.fine(() => { const p = (e, t) => f(m + e, 41.05 + Math.sin(t) * .75, d + .2 + (1 - Math.cos(t)) * 1.55); for (const e of [-2.9, -1, 1, 2.9]) for (let i = 0; i < 7; i++) s.rod(p(e, i / 7 * 2.2), p(e, (i + 1) / 7 * 2.2), .06, red, 6); for (const t of [.5, 1.1, 1.65, 2.2]) s.rod(p(-3, t), p(3, t), .045, red, 6); }); }
  }
}

// The gable to Burrard Street
function gable(F, W, s) {
  const { g0, g1, m, v0, vs, side: SH, tip, dz } = W, f = south(v0), k = 3.9, line = [[g0, SH], [m - k, SH], [m, tip], [m + k, SH], [g1, SH]], low = line.map(([x, z]) => [x, z - .3]), REC = .13, zT = row(W, 4)[1], balcony = W === N;
  const cols = [m - 3.15, m, m + 3.15], bays = [flat(m - 3.15, .8, 43.3, zT + .06), ogive(m, 1.4, 43.3, zT - .02, 1.4, 7), flat(m + 3.15, .8, 43.3, zT + .06)], list = [0, 1, 2, 3, 4].flatMap((i) => { const [lo, hi] = row(W, i), door = balcony && (i === 2 || i === 4); return cols.map((x, j) => ({ m: x, w: j === 1 ? 2.3 : 1.24, lo: j === 1 && door ? lo - .75 : lo, hi, k: j === 1 ? 'T' : 't', bare: j === 1 && door })); });
  if (F.far) face(F, f, g0, g1, 42.1, low, list); else {
    wall(F, f, g0, g1, 42.1, low, bays.map((o) => [o, 0]), brick); bays.forEach((o, j) => { mould(F, f, o, [[0, 0], [0, -REC]], brick); const own = list.filter((q) => q.m === cols[j]); face(F, f, o.m - o.w, o.m + o.w, 43.3, j === 1 ? zT + .02 : o.spring, own, { d: -REC }); F.quad(f(o.m - o.w, 43.3, 0), f(o.m + o.w, 43.3, 0), f(o.m + o.w, 43.3, -REC), f(o.m - o.w, 43.3, -REC), brick);
      if (j === 1) fill(F, f, o, -REC, old, { from: o.spring }); own.slice(1).forEach((q, i) => reeds(F, f, q.m, q.w + .1, own[i].hi + .3, q.lo - .3, -REC, j === 1 ? 11 : 6)); if (j !== 1) F.shape(f, [[o.m - .14, zT + .08], [o.m + .14, zT + .08], [o.m + .21, zT + .62], [o.m - .21, zT + .62]], 0, .09, cream); });
    ring(F, f, bays[1], .03, .36, 0, .07, dark); F.shape(f, [[m - .15, zT + 1.4], [m + .15, zT + 1.4], [m + .25, zT + 2.1], [m - .25, zT + 2.1]], 0, .16, cream); F.fine(() => { for (let i = -5; i <= 5; i++) { const x = i * .24, h = Math.sqrt(Math.max(0, 1.36 * 1.36 - x * x)); F.rect(f, m + x - .025, zT, m + x + .025, zT + h - .05, -REC + .05, dark); } });
  }
  chequer(F, f, [[g0, m - 3.97], [m - 2.33, m - 1.78], [m + 1.78, m + 2.33], [m + 3.97, g1]], zT - .36); coping(F, f, line); arcade(F, f, line); bigCross(F, f, m, SH - 1.35, 2, 0, { w: .22, arm: .6 });
  // its sides, over the corners that are cut back and on over the roof
  const end = v0 + 6.2; for (const [g, u, x0, x1] of [[west(g0), g0, -end, -v0], [east(g1), g1, v0, end]]) {
    const w = u === g0 ? -1 : 1, z0 = 42.1, mine = balcony ? [1, 2, 3, 4].map((i) => { const [lo, hi] = row(W, i); return { m: w * (v0 + 2), w: 1.24, lo, hi, k: 't', key: i === 4 }; }).filter((o) => o.lo > 48) : [], cut = w * vs, a0 = Math.min(w * v0, cut), a1 = Math.max(w * v0, cut);
    face(F, g, a0, a1, z0, SH - .3, mine); F.rect(g, Math.min(cut, w * end), W.eave - .1, Math.max(cut, w * end), SH - .3, 0, brick); const l = [[x0, SH], [x1, SH]]; coping(F, g, l); arcade(F, g, l); if (balcony) chequer(F, g, gaps(a0, a1, mine.filter((o) => o.key)), zT - .36);
    const o = u === g0 ? 1 : -1, q = [pt(u + o * .42, v0 + .4, W.eave), pt(u + o * .42, end, W.eave), pt(u + o * .42, end, SH - .3), pt(u + o * .42, v0 + .4, SH - .3)]; F.quad(...(o > 0 ? q : q.reverse()), brick); const e = north(end); F.rect(e, Math.min(-u, -u - o * .42), W.eave, Math.max(-u, -u - o * .42), SH, 0, brick);
  }
  { const r = north(v0 + .42), l = low.map(([x, z]) => [-x, z]).reverse(); wall(F, r, -g1, -g0, W.eave, l, [], brick); }
  // the corners beside it: full to the street up to a stone loggia, then set back
  const zl = 47.48 + dz * .3, land = 46.35 + dz * .3, fs = south(vs);
  for (const [a, b, u, w, g] of [[W.u0, g0, W.u0, -1, west(W.u0)], [g1, W.u1, W.u1, 1, east(W.u1)]]) {
    F.rect(f, a, 42.1, b, land - .3, 0, brick); const c0 = Math.min(w * v0, w * vs), c1 = Math.max(w * v0, w * vs), l = [{ m: w * (v0 + 2.05), w: 1.15, lo: row(W, 0)[0], hi: row(W, 0)[1] }]; face(F, g, c0, c1, 42.1, land - .3, balcony ? l : []); striped(F, g, c0, c1, W.foot, W === N ? 39.05 : 36.7, [{ m: w * (v0 + 2.05), w: 1.1, lo: 39.3, hi: 41.2 }]);
    // the loggia: a parapet of stone with blind arches, stepped blocks under its corner
    for (const [h, x0, x1, corner] of [[f, a, b, u === W.u0 ? a : b], [g, c0, c1, w * v0]]) { if (x1 - x0 < .5) continue; F.block(h, x0, land - .3, x1, zl, -.3, .09, trim, { back: true, ends: false }).block(h, x0, zl - .02, x1, zl + .14, -.36, .16, cream, { back: true, ends: false }); if (F.far) continue; const n = Math.max(3, Math.round((x1 - x0 - .7) / .55)), p = (x1 - x0 - .75) / n, from = corner === x0 ? x0 + .6 : x0 + .15; for (let i = 0; i < n; i++) { const o = ogive(from + (i + .5) * p, p / 2 - .06, land + .02, land + .7, p / 2 - .06, 3); fill(F, h, o, .14, carved); mould(F, h, o, [[.05, .09], [.05, .17], [0, .17], [0, .14]], cream); } const e = corner === x0 ? 1 : -1; for (let i = 0; i < 4; i++) { const y = land - .3 - i * .42, L = .85 - i * .18; F.block(h, e > 0 ? corner : corner - L, y - .42, e > 0 ? corner + L : corner, y, 0, .09, trim, NO); } }
    F.flat([pt(a, v0, land), pt(b, v0, land), pt(b, vs, land), pt(a, vs, land)], grey); F.rect(fs, a, land, b, W.eave + .1, 0, brick); F.rect(fs, a, W.eave - .82, b, W.eave - .34, .06, cream); chequer(F, fs, [[a, b]], row(W, 3)[1] - .4); belt(F, [pt(a, vs), pt(b, vs)], row(W, 4)[0] - .44);
  }
  if (!F.far) F.fine(() => { for (let x = W.u0 + .3; x < W.u1; x += .42) F.rect(f, x, 43.02, x + .09, 43.24, .05, dark); });
  // ground floor: an arch of several rings in the middle, narrow windows beside it
  const gate = ogive(m, 1.35, 38.3, 39.92, 1.35, 8), low1 = [-5.3, -3.3, 3.3, 5.25].map((e) => ({ m: m + e, w: 1.04, lo: 39.02, hi: 40.88 })); striped(F, f, W.u0, W.u1, W.foot, W === N ? 39.05 : 36.7, low1); { const o = ogive(m, 1.85, 38.05, 39.92, 1.85, 8); fill(F, f, o, .05, old, { from: 38.05 }); if (!F.far) { ring(F, f, gate, .34, .5, .05, .16, buff2, 38.05); ring(F, f, gate, .16, .32, .05, .12, dark, 38.05); ring(F, f, gate, 0, .14, .05, .1, buff2, 38.05); } win(F, f, { m, w: 2.3, lo: 38.7, hi: 41, k: 'c', arch: true }, .06); }
  if (balcony) for (const i of [2, 4]) { // iron balconies on stone brackets
    const z = row(W, i)[0] - .85, o = 1.5, a = m - 2.25, b = m + 2.25; F.block(f, a, z - .24, b, z, 0, o, cream, NO); if (F.far) { F.rect(f, a, z, b, z + 1.05, o - .05, { ...verdigris, finish: 11 }); continue; } F.block(f, a - .07, z - .1, b + .07, z + .02, 0, o + .08, cream, NO); for (const e of [-1, 1]) bracket(F, f, m + e * 1.95, .36, z - 1.45, z - .24, 0, 1.25, cream);
    const R = [[south(v0 - o + .06), a, b], [west(a), -v0, -v0 + o - .06], [east(b), v0 - o + .06, v0]]; for (const [h, x0, x1] of R) { F.bar(h, x0, z + 1.02, x1, z + 1.08, -.03, .03, verdigris).bar(h, x0, z + .1, x1, z + .14, -.02, .02, verdigris); F.fine(() => { const n = Math.round((x1 - x0) / .13); for (let j = 0; j <= n; j++) { const x = x0 + (x1 - x0) * j / n; F.rect(h, x - .012, z + .12, x + .012, z + 1.04, 0, verdigris); } }); }
  }
}
const buff2 = { c: '#a48768', r: .92 };

// eaves with a copper gutter, a strip of red tiles behind it and the flat roof
function roof(F, W) {
  const { u0, u1, g0, g1, vs, v1, eave: z } = W, P = F.far ? [[0, z - .36], [.62, z - .3], [.68, z], [.5, z + .04]] : [[0, z - .36], [.5, z - .34], [.52, z - .28], [.6, z - .24], [.62, z - .06], [.72, z - .03], [.72, z + .04], [.5, z + .06]];
  const n = W === N, [sa, sb] = STAIR, paths = [[[g1, vs], [u1, vs], [u1, n ? sa : v1]], n ? [[u1, sb], [u1, v1]] : [[u0, v1], [u0, sb]], [[u0, n ? v1 : sa], [u0, vs], [g0, vs]]].map((l) => l.map((p) => pt(...p))); for (const p of paths) { F.cornice(p, P.slice(0, 2), soffit, { closed: false }).cornice(p, P.slice(1), copper, { closed: false }).cornice(p, [[.55, z + .05], [-1, z + 1.05]], tile, { closed: false }); }
  F.cornice([pt(u1, v1), pt(u0, v1)], [[0, z - .2], [.12, z - .1], [.12, z + 1.05], [-1.1, z + 1.05]], grey, { closed: false }); F.flat([pt(u0 + 1, vs + 1, z + 1), pt(u1 - 1, vs + 1, z + 1), pt(u1 - 1, v1 - .9, z + 1), pt(u0 + 1, v1 - .9, z + 1)], tar); F.flat([pt(g0, W.v0 + .3, z + .9), pt(g1, W.v0 + .3, z + .9), pt(g1, vs + 1.2, z + .9), pt(g0, vs + 1.2, z + .9)], tar);
}
const box = (F, u0, v0, u1, v1, z0, z1, st, top = tar) => F.prism([pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)], z0, z1, st, top);

function wing(F, s, W) {
  const n = W === N, outer = n ? east(W.u1) : west(W.u0), so = n ? 1 : -1, [sa, sb] = STAIR, end = W.v1;
  gable(F, W, s); roof(F, W); stairs(F, W, outer, so, s);
  // the outer side, before and behind the stair hall
  const more = n ? [] : [20.2, 23.2, 26.2], near = n ? [] : [-43.4], top = [...TOP, ...near.map((v) => [v, .95, 's'])], back = [...BACK.ones, ...more];
  const pair = (v) => [v - .72, v + .72]; long(F, W, outer, so, W.vs, sa, { ones: [...near, ...FRONT.ones, ...pair(-16.6)], twins: FRONT.twins, top }); long(F, W, outer, so, sb, end, { ones: [...pair(-3.1), ...back], twins: BACK.twins, top: [...top, ...more.map((v) => [v, 1.2, 's'])] });
  // stone frame of the wide window over the balcony of eight corbels: three windows in it
  for (const h of [outer, n ? west(W.u0) : east(W.u1)]) { const e = h === outer ? so : -so, m = -29.65 * e, [lo, hi] = row(W, 4); for (const [x, w, k] of [[-2.24, .6, 's'], [0, 2.5, 'p'], [2.24, .6, 's']]) { win(F, h, { m: m + x, w, lo, hi: hi + .05, k, bare: true, on: true }, .05); } oriel(F, W, h, m); }
  { const q = (v) => v * so, a = Math.min(q(-18.9), q(-15)), b = Math.max(q(-18.9), q(-15)); gallery(F, outer, a, b, row(W, 3)[1] + .55, q(-18.9)); const c = Math.min(q(-4.7), q(-1.1)), d = Math.max(q(-4.7), q(-1.1)); gallery(F, outer, c, d, 49.35, q(-1.1)); }
  // the inner side: in front of the middle building, and behind it in the back court
  const inner = n ? west(W.u0) : east(W.u1), si = -so; long(F, W, inner, si, W.vs, -14.9, { ones: FRONT.ones.slice(0, 5).concat(-19.68), twins: FRONT.twins, top: TOP.slice(0, 4) });
  if (n) { const g = west(25.4), z = W.eave + .1; long(F, W, west(W.u0), si, 1.5, 4.4, { ones: [], twins: [], top: [] }); long(F, W, g, si, 4.4, end, { ones: [6.5, 9.8, 13.1, 16.4], twins: [], top: [[6.5, 1.2, 's'], [9.8, 1.2, 's'], [13.1, 1.2, 's'], [16.4, 1.2, 's']], checks: false }); F.rect(south(4.4), 25.4, W.foot, W.u0, z, 0, brick).flat([pt(25.4, 4.4, z), pt(27.4, 4.4, z), pt(27.4, end, z), pt(25.4, end, z)], tar).rect(north(end), -W.u0, W.foot, -25.4, z, 0, brick); }
  else long(F, W, inner, si, 1.2, end, { ones: [4.2, 7.4, 10.6, 13.8, 17, 20.2, 23.4, 26.6], twins: [], top: [4.2, 7.4, 10.6, 13.8, 17, 20.2, 23.4, 26.6].map((v) => [v, 1.2, 's']), checks: false });
  F.rect(inner, Math.min(-14.9 * si, (n ? 1.5 : 1.2) * si), W.foot, Math.max(-14.9 * si, (n ? 1.5 : 1.2) * si), W.eave + .1, 0, brick);
  // the back
  const r = north(end), cols = [3.2, 6.9, 10.6].map((x) => -W.u1 + x), L = n ? [] : [0, 1, 2, 3, 4].flatMap((i) => cols.map((m) => ({ m, w: 1.15, lo: row(W, i)[0], hi: row(W, i)[1] }))).filter((o) => o.lo > 50); face(F, r, -W.u1, -W.u0, W.foot, W.eave + .1, L);
  if (n) { const b = [28.45, 39.4], q = [north(25.25), west(28.45), east(39.4)]; face(F, q[0], -b[1], -b[0], 36.2, 64, [0, 1, 2, 3, 4].flatMap((i) => [-36.5, -33.9, -31.3].map((m) => ({ m, w: 1.15, lo: row(W, i)[0], hi: row(W, i)[1] })))); F.rect(q[1], -25.25, 36.2, -end, 64, 0, brick); face(F, q[2], end, 25.25, 36.2, 64, [0, 1, 2, 3, 4].map((i) => ({ m: 22.2, w: 1.15, lo: row(W, i)[0], hi: row(W, i)[1] }))); F.rect(south(end), b[0], W.eave, b[1], 64, 0, brick).flat([pt(b[0], end, 64), pt(b[1], end, 64), pt(b[1], 25.25, 64), pt(b[0], 25.25, 64)], tar); F.cornice([pt(b[0], end), pt(b[1], end), pt(b[1], 25.25), pt(b[0], 25.25)], [[0, 63.6], [.14, 63.7], [.14, 64.1], [-.3, 64.1]], trim); }
  // belts round everything they reach
  const T = (l) => table(F, l.map((p) => pt(...p))), B = (l) => belt(F, l.map((p) => pt(...p)), row(W, 4)[0] - .44), o0 = W.u0, o1 = W.u1, e = n ? 41.25 : -47.6, front = [[o0, W.v0], [o1, W.v0]];
  if (n) { T([[o0, -14.9], ...front, [o1, sa], [e, sa], [e, sb], [o1, sb], [o1, end]]); B([[o1, W.vs], [o1, -18.9]]); B([[o1, sb], [o1, end]]); B([[o0, -14.9], [o0, W.vs]]); } else { T([[o0, end], [o0, sb], [e, sb], [e, sa], [o0, sa], ...front, [o1, -14.9]]); B([[o0, end], [o0, sb]]); B([[o0, -18.9], [o0, W.vs]]); B([[o1, W.vs], [o1, -14.9]]); }
  // on the roof
  if (n) { box(F, 28, -4, 32, -.6, W.eave + .8, 65.1, grey); box(F, 35.6, -4.4, 38.6, 1.2, W.eave + .8, 63.7, grey); } else { box(F, -44.3, -35.3, -36.6, -15.4, W.eave + .8, 65.2, { c: '#b9bab6', r: .7 }); if (!F.far) for (const [h, a, b] of [[west(-44.3), 15.4, 35.3], [east(-36.6), -35.3, -15.4], [south(-35.3), -44.3, -36.6]]) { const n = Math.round((b - a) / 1.65), w = (b - a) / n; for (let i = 0; i < n; i++) F.rect(h, a + i * w + .07, 63.05, a + (i + 1) * w - .07, 64.75, .05, { c: '#33434c', r: .09, m: .2, glow: i % 4 === 1 ? .2 : 0 }); F.block(h, a - .3, 64.95, b + .3, 65.25, 0, .5, trim, NO); } box(F, -41, -5.2, -33.4, -.8, W.eave + .8, 70.4, brick); box(F, -39.3, 2.4, -36.2, 6.8, W.eave + .8, 63.5, grey); if (!F.far) coping(F, south(-5.2), [[-41, 70.7], [-33.4, 70.7]], { t: .3, inn: 4.4, out: .1 }); }
}
// The burst of rods on the pole behind the south gable: it is the star of the hospital's December lights
export const STAR = [-39.6, -43.2, 70.25];
function star(F, s) { if (F.far) return; const c = pt(...STAR), silver = { c: '#c9ccd0', r: .4, m: .4 }; F.fine(() => { s.rod(pt(STAR[0], STAR[1], 62), c, .07, { c: '#d9dadb', r: .5 }, 8); for (let i = 0; i < 46; i++) { const y = 1 - (i + .5) / 46 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, l = 3.3; s.rod(c, [c[0] + Math.cos(a) * r * l, c[1] + Math.sin(a) * r * l, c[2] + y * l], .016, silver, 3); } }); }

export function base(s) {
  for (const W of [N, S]) { s.solid([[W.u0, W.v0], [W.u1, W.v0], [W.u1, W.v1], [W.u0, W.v1]].map((p) => pt(...p)), 62); const f = south(W.v0); wash(s, [[sheetOn(f, W.u0 + .3, 42.9, W.u1 - .3, 47, .3), 10, 4, [W.m - 4.8, W.m + 4.8].map((x) => ({ at: f(x, 38.6, 1.8), c: '#ffd7a0', power: .1 }))]]); }
  const o = east(41.25); s.lamp(...pt(43, -9.85), 41.1, 2.7, { reach: 9, power: .9, glow: false }); s.sparks([-11.6, -8.1].map((v) => o(v, 41, 1)), { c: '#ffdca8', size: .5, power: .6 });
}
const at = (u, v, z) => [...pt(u, v), z], make = (place, r, draw) => ({ at: place, r, far(s) { const F = new Front(s, 'main'); F.far = true; draw(F, s); F.done(); }, near(s) { const F = new Front(s, 'main'); draw(F, s); F.done(); }, fine(s) { const F = new Front(s, 'fine'); draw(F, s); F.done(); } });
export const parts = [make(at(34, -13, 48), 34, (F, s) => wing(F, s, N)), make(at(-40, -8, 48), 40, (F, s) => { wing(F, s, S); star(F, s); })];
