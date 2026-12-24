// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The parish hall beside St. Paul's Anglican Church, at the lane off Jervis Street: a long house under white plaster that was extended in 1929 and partly rebuilt in 1959,
// with a front of dark brick and pale stone, which we take to be of 1929.
// Measured: roofs, walls and chimneys from the laser scan of 2016; the front and the side to the lane, with every window, from one photo whose camera was worked out, to about 10 cm.
// Estimated: the left half of the front as a mirror of the right one, the side to the church, the back, what is lit at night.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame, pick, rnd } from '../../../src/world/front.js';
import { fill, mould, ogive, rib, wall } from '../../../src/world/gothic.js';
import { BASE, NO, back, beam, doorRed, dim, iron, jervis, lane, lead, make, pendrell, pt, slope, tiles } from './jervis-parts.js';

const brick = { c: '#4a372f', r: .85, finish: FINISH.clinker }, soldier = { c: '#3f302a', r: .85 }, stone = { c: '#d3cfc2', r: .85 }, mossy = { c: '#8d9077', r: .95 }, coping = { c: '#c3c9cb', r: .5, m: .1 }, plaster = { c: '#cdccc6', r: .92 }, foot = { c: '#77746c', r: .95 }, sashes = { c: '#dad7cd', r: .6 };
const roof = tiles('#5f5a52', 'u'), pent = tiles('#5f5a52', 'v'), eaves = { c: '#4a4a48', r: .7 }, soffit = { c: '#bdbab0', r: .9 }, zinc = { c: '#8b9ba3', r: .5, m: .2 }, tar = { c: '#77766f', r: 1 }, red = { c: '#5b332a', r: .9, finish: FINISH.brick }, cap = { c: '#a29d92', r: .95 }, board = { c: '#34201f', r: .6 }, paper = { c: '#dedcd4', r: .8 };
const DARK = ['#2c3335', '#353c3b', '#262d30'].map((c) => ({ c, r: .1, m: .12 })), WARM = [{ c: '#7c6d50', r: .1, glow: .16 }, { c: '#8f836a', r: .16, glow: .13 }], CURTAIN = { c: '#a8a393', r: .4 }, pane = (...k) => rnd(...k, 5) < .3 ? pick(WARM, .5, ...k) : pick(DARK, .33, ...k);
const Z0 = -.6, MID = 20.75, U = 16.16, W0 = 12.95, W1 = 28.5, TOPS = 9.86;

// frame, glass and small diamonds of lead in one light; `peak`: its head is slightly pointed
function light(F, f, a, z0, b, z1, d, id, { peak = 0, diamonds = true } = {}) {
  const e = .065, m = (a + b) / 2, st = pane(id, Math.round(a * 9), Math.round(z0 * 9)); if (F.far) return F.rect(f, a, z0, b, z1, d, st);
  F.rect(f, a, z0, b, z1, d - .05, sashes); if (peak) { const h = z1 - e - peak; F.rect(f, a + e, z0 + e, b - e, h, d - .03, st).quad(f(a + e, h, d - .03), f(b - e, h, d - .03), f(b - e - .07, h + peak * .62, d - .03), f(a + e + .07, h + peak * .62, d - .03), st).tri(f(a + e + .07, h + peak * .62, d - .03), f(b - e - .07, h + peak * .62, d - .03), f(m, z1 - e, d - .03), st); } else F.rect(f, a + e, z0 + e, b - e, z1 - e, d - .03, st);
  if (diamonds) F.fine(() => { const g = .13, k = 1.35, x0 = a + e, x1 = b - e, y0 = z0 + e, y1 = z1 - e - peak * .7; for (const s of [1, -1]) for (let c = -40; c < 40; c++) { const at = (y) => m + c * g + s * (y - y0) / k, y = (x) => y0 + (x - m - c * g) * k * s, lo = Math.max(y0, Math.min(y(x0), y(x1))), hi = Math.min(y1, Math.max(y(x0), y(x1))); if (hi - lo < .02) continue; F.quad(f(at(lo) - .005, lo, d - .024), f(at(lo) + .005, lo, d - .024), f(at(hi) + .005, hi, d - .024), f(at(hi) - .005, hi, d - .024), lead); } }); return F;
}
// long and short stones at the sides of an opening, as teeth over the brick
function teeth(F, f, u0, u1, z0, z1, d = 0) { if (F.far) return; const n = Math.max(2, Math.round((z1 - z0) / .3)), h = (z1 - z0) / n; for (let i = 0; i < n; i += 2) for (const [a, b] of [[u0 - .1, u0], [u1, u1 + .1]]) F.block(f, a, z0 + i * h, b, z0 + i * h + h, d, d + .025, stone, NO); }
// an opening with a stone frame round `n` upright lights
function lights(F, f, m, half, z0, z1, n, id, { d = 0, w = .13, curtain = false } = {}) {
  const e = d - .2, g = (2 * half - w * 2 - (n - 1) * .13) / n; F.rect(f, m - half, z0, m + half, z1, e - .06, stone); if (F.far) { F.rect(f, m - half + w, z0 + w, m + half - w, z1 - w, d + .01, DARK[id % 3]); return [m - half, z0, m + half, z1]; }
  F.block(f, m - half, z0, m - half + w, z1, e, d + .025, stone, NO).block(f, m + half - w, z0, m + half, z1, e, d + .025, stone, NO).block(f, m - half + w, z1 - w, m + half - w, z1, e, d + .025, stone, NO).block(f, m - half + w, z0, m + half - w, z0 + w, e, d + .04, stone, NO);
  for (let i = 0; i < n; i++) { const a = m - half + w + i * (g + .13); if (i) F.block(f, a - .13, z0 + w, a, z1 - w, e, d - .06, stone, NO); if (curtain && i % 2 === 0) F.rect(f, a, z0 + w, a + g, z1 - w, e - .02, sashes).rect(f, a + .06, z0 + w + .06, a + g - .06, z1 - w - .06, e - .01, CURTAIN); else light(F, f, a, z0 + w, a + g, z1 - w, e + .02, id + i); }
  teeth(F, f, m - half, m + half, z0, z1, d); return [m - half, z0, m + half, z1];
}
// one of the two tall bays of the front: blind panels, six leaded lights, plain panels and a low window, all in one frame of pale stone
const COLS = [[-1.12, -.445], [-.335, .335], [.445, 1.12]];
function bay(F, f, m) {
  const lo = 1.45, hi = 9.28, d = -.28, r = (z0, z1, out) => F.block(f, m - 1.28, z0, m + 1.28, z1, d, out, stone, NO); F.rect(f, m - 1.28, lo, m + 1.28, hi, d, stone);
  if (F.far) { for (const [a, b] of COLS) { F.rect(f, m + a, 5.35, m + b, 7.6, .01, DARK[0]); F.rect(f, m + a, 1.65, m + b, 2.55, .01, DARK[1]); } return; }
  for (const [a, b] of [[-1.28, -1.12], [-.445, -.335], [.335, .445], [1.12, 1.28]]) F.block(f, m + a, lo, m + b, hi, d, Math.abs(a + b) > 2 ? .02 : -.05, stone, { back: false, top: false, under: false });
  r(lo, 1.6, .05); r(2.62, 2.8, -.02); r(2.8, 2.92, .07); r(4.87, 5.06, -.02); r(5.06, 5.17, .08); r(5.17, 5.32, -.04); r(6.42, 6.55, -.08); r(7.65, 7.8, -.02); r(7.8, 7.9, .09); r(9.1, hi, .02);
  COLS.forEach(([a, b], i) => { const x0 = m + a, x1 = m + b, c = (x0 + x1) / 2; F.rect(f, x0, 2.92, x1, 4.87, -.1, stone).rect(f, x0, 7.9, x1, 9.1, -.1, stone); for (const s of [-1, 1]) { const e = s < 0 ? x0 : x1, q = [f(e, 8.84, -.055), f(c, 9.04, -.055), f(c, 9.1, -.055), f(e, 9.1, -.055)], k = [f(e, 8.84, -.1), f(c, 9.04, -.1), f(c, 9.04, -.055), f(e, 8.84, -.055)]; F.quad(...(s < 0 ? q : q.reverse()), stone).quad(...(s < 0 ? k : k.reverse()), stone); }
    light(F, f, x0, 6.55, x1, 7.65, -.17, 3 + i, { peak: .2 }); light(F, f, x0, 5.32, x1, 6.42, -.17, 9 + i); if (i === 1) light(F, f, x0, 1.6, x1, 2.62, -.17, 14 + i, { diamonds: false }); else F.rect(f, x0, 1.6, x1, 2.62, -.2, sashes).rect(f, x0 + .06, 1.66, x1 - .06, 2.56, -.19, CURTAIN); });
  F.fine(() => { for (let i = 0; i < 9; i++) { const a = m - 1.2 + i * .27 + rnd(i, 3) * .1; F.rect(f, a, 7.86, a + .1 + rnd(i, 4) * .16, 7.905, .092, mossy); } }); teeth(F, f, m - 1.28, m + 1.28, lo, hi);
}
// sash windows in the plaster: two sashes with six panes each, a sill
function sash(F, f, m, w, lo, hi, id) { const a = m - w / 2, b = m + w / 2, d = -.17, st = pane(id, Math.round(m * 5), Math.round(lo * 5)); if (F.far) return F.rect(f, a, lo, b, hi, .02, st); for (const q of [[f(a, lo, 0), f(a, lo, d), f(a, hi, d), f(a, hi, 0)], [f(b, lo, d), f(b, lo, 0), f(b, hi, 0), f(b, hi, d)], [f(a, hi, d), f(b, hi, d), f(b, hi, 0), f(a, hi, 0)], [f(a, lo, 0), f(b, lo, 0), f(b, lo, d), f(a, lo, d)]]) F.quad(...q, plaster);
  F.rect(f, a, lo, b, hi, d, sashes).rect(f, a + .07, lo + .08, b - .07, (lo + hi) / 2 - .03, d + .01, st).rect(f, a + .07, (lo + hi) / 2 + .03, b - .07, hi - .07, d + .015, st).block(f, a - .1, lo - .13, b + .1, lo, d, .1, plaster, NO); return F.fine(() => { for (const [y0, y1] of [[lo + .08, (lo + hi) / 2 - .03], [(lo + hi) / 2 + .03, hi - .07]]) { for (const k of [1, 2]) F.rect(f, a + (b - a) * k / 3 - .012, y0, a + (b - a) * k / 3 + .012, y1, d + .024, sashes); F.rect(f, a + .07, (y0 + y1) / 2 - .012, b - .07, (y0 + y1) / 2 + .012, d + .024, sashes); } }); }
// a wall with square holes in it: [u0, z0, u1, z1]
function cut(F, f, u0, u1, z0, top, holes, st, d = 0) { return wall(F, f, u0, u1, z0, top, holes.map(([a, b, c, e]) => [{ m: (a + c) / 2, w: (c - a) / 2, sill: b, spring: e, h: 0, n: 1, R: 1, flat: true }, 0]), st, d); }

function front(F) {
  const f = jervis(U), g = jervis(U + .15), bays = [MID - 4.82, MID + 4.82], tooth = [18.3, 23.2], win = [MID - 1.2, 6.85, MID + 1.2, 8.26]; for (const m of bays) bay(F, f, m);
  cut(F, f, W0, tooth[0], Z0, TOPS, [[bays[0] - 1.28, 1.45, bays[0] + 1.28, 9.28]], brick); cut(F, f, tooth[1], W1, Z0, TOPS, [[bays[1] - 1.28, 1.45, bays[1] + 1.28, 9.28]], brick);
  cut(F, g, tooth[0], tooth[1], Z0, [[tooth[0], TOPS], [MID - 1.42, TOPS], [MID, 11.24], [MID + 1.42, TOPS], [tooth[1], TOPS]], [win], brick); for (const [v, w] of [[tooth[0], pendrell(tooth[0])], [tooth[1], lane(tooth[1])]]) v < MID ? F.rect(w, U, Z0, U + .15, TOPS, 0, brick) : F.rect(w, -U - .15, Z0, -U, TOPS, 0, brick);
  lights(F, g, MID, 1.2, 6.85, 8.26, 3, 40); { const z = 9.88; F.block(g, MID - .22, z, MID + .22, z + .74, 0, .05, stone, NO).block(g, MID - .27, z - .07, MID + .27, z, 0, .1, stone, NO); if (!F.far) F.rect(g, MID - .09, z + .1, MID + .09, z + .52, .055, soldier).tri(g(MID - .09, z + .52, .055), g(MID + .09, z + .52, .055), g(MID, z + .62, .055), soldier); teeth(F, g, MID - .22, MID + .22, z, z + .6); }
  // the edge of the roof: a string of stone, brick on end, a metal cover that follows the small gable
  for (const [a, b] of [[W0, bays[0] - 1.6], [bays[0] + 1.6, tooth[0]], [tooth[1], bays[1] - 1.6], [bays[1] + 1.6, W1]]) F.block(f, a, 9.36, b, 9.44, 0, .05, stone, NO);
  const line = [[tooth[0] - .02, TOPS], [MID - 1.42, TOPS], [MID, 11.24], [MID + 1.42, TOPS], [tooth[1] + .02, TOPS]], strip = (w, p, q, d0, d1) => { const h = .11; F.quad(w(...p, d1), w(...q, d1), w(q[0], q[1] + h, d1), w(p[0], p[1] + h, d1), coping).quad(w(p[0], p[1] + h, d1), w(q[0], q[1] + h, d1), w(q[0], q[1] + h, d0), w(p[0], p[1] + h, d0), coping).quad(w(...q, d0), w(...p, d0), w(p[0], p[1] + h, d0), w(q[0], q[1] + h, d0), coping).quad(w(...p, d0), w(...q, d0), w(...q, d1), w(...p, d1), coping); };
  for (let i = 0; i < 4; i++) strip(g, line[i], line[i + 1], -.4, .1); strip(f, [W0 - .08, TOPS], [tooth[0], TOPS], -.25, .08); strip(f, [tooth[1], TOPS], [W1 + .08, TOPS], -.25, .08);
  F.quad(g(MID - 1.42, 9, -.3), g(MID - 1.42, TOPS, -.3), g(MID + 1.42, TOPS, -.3), g(MID + 1.42, 9, -.3), brick); for (const [w, a, b] of [[jervis(U - .25), W0, W1]]) F.quad(w(b, 9.1), w(a, 9.1), w(a, TOPS), w(b, TOPS), brick); F.tri(g(MID + 1.42, TOPS, -.3), g(MID - 1.42, TOPS, -.3), g(MID, 11.24, -.3), brick);
  // a low roof behind the front, with a ridge that runs from the small gable to the hall
  F.flat([pt(12.5, W0, 9.15), pt(U - .2, W0, 9.15), pt(U - .2, W1, 9.15), pt(12.5, W1, 9.15)], tar); slope(F, [[12.5, MID], [U - .15, MID], [U - .15, MID - 2], [12.5, MID - 2]], (u, v) => 10.95 - .95 * (MID - v), pent, { under: null }); slope(F, [[12.5, MID], [U - .15, MID], [U - .15, MID + 2], [12.5, MID + 2]], (u, v) => 10.95 - .95 * (v - MID), pent, { under: null });
  // both returns, with two windows of two lights
  for (const [w, e, m] of [[lane(W1), -1, -14.02], [pendrell(W0), 1, 14.02]]) { const a = e < 0 ? -U : 12.4, b = e < 0 ? -12.4 : U; cut(F, w, a, b, Z0, TOPS, [[m - 1.04, 5.18, m + 1.04, 6.74], [m - 1.04, 1.44, m + 1.04, 2.95]], brick); lights(F, w, m, 1.04, 5.18, 6.74, 2, 50 + e); lights(F, w, m, 1.04, 1.44, 2.95, 2, 60 + e, { curtain: true }); strip(w, [a, TOPS], [b, TOPS], -.25, .08); F.block(w, a, 9.36, b, 9.44, 0, .05, stone, NO); F.quad(w(b, 9.1, -.25), w(a, 9.1, -.25), w(a, TOPS, -.25), w(b, TOPS, -.25), brick); F.rect(back(12.4), e < 0 ? -W1 : -W0 - .3, 9, e < 0 ? -W1 + .3 : -W0, TOPS, 0, brick); }
  F.fine(() => F.s.rod(pt(12.25, 28.68, 8.6), pt(12.25, 28.68, .3), .06, eaves, 7));
}

// the porch with its cut corners
const BOW = [[U, MID - 2.45], [17.05, MID - 2.45], [17.9, MID - 1.6], [17.9, MID + 1.6], [17.05, MID + 2.45], [U, MID + 2.45]];
function porch(F) {
  const T = 6.2, walls = BOW.slice(1).map((b, i) => { const f = frame(pt(...BOW[i]), pt(...b)); const g = (x, z, d = 0) => f(x, z + BASE, d); g.l = f.l; return g; }), door = ogive(1.6, .96, .4, 2.7, 1.194, F.far ? 2 : 8);
  walls.forEach((f, i) => { const c = f.l / 2, slot = i === 1 || i === 3; if (i === 2) wall(F, f, 0, f.l, Z0, T, [[door, .2]], brick); else if (slot) { cut(F, f, 0, f.l, Z0, T, [[c - .4, 2.62, c + .4, 4.02]], brick); lights(F, f, c, .4, 2.62, 4.02, 1, 70 + i, { w: .19 }); } else F.rect(f, 0, Z0, f.l, T, 0, brick);
    if (!F.far) { F.rect(f, 0, T - .25, f.l, T - .02, .004, soldier); F.fine(() => { for (let x = .04; x < f.l; x += .077) F.rect(f, x, T - .25, x + .008, T - .02, .007, { c: '#7d776c', r: 1 }); }); } });
  const line = BOW.map((p) => pt(...p)), up = (p) => p.map(([o, z]) => [o, z + BASE]); F.cornice(line, up([[0, 4.72], [.07, 4.75], [.07, 5.06], [0, 5.1]]), stone, { closed: false }); F.cornice(line, up([[0, T], [.1, T + .02], [.12, T + .12], [.02, T + .22], [-.3, T + .22]]), mossy, { closed: false }); F.cornice([...line].reverse(), up([[.3, 5.6], [.3, T + .22]]), brick, { closed: false }); F.flat(BOW.map(([u, v]) => pt(u, v, 5.62)), tar);
  if (!F.far) { const f = walls[2]; F.block(f, .05, 5.35, .25, 5.9, 0, .02, dim, NO); F.block(walls[3], .2, 1.3, 1, 2.08, 0, .05, board, NO); F.fine(() => { for (const [x, z] of [[.25, 1.68], [.78, 1.72]]) F.rect(walls[3], x, z, x + .17, z + .27, .055, paper); }); }
  entrance(F, walls[2], door);
}
function entrance(F, f, o) {
  if (F.far) { mould(F, f, o, [[.27, .02], [0, .02]], stone); fill(F, f, o, .015, doorRed); return; }
  const d = -.42, t = -.2, H = 2.66; mould(F, f, o, [[.27, 0], [.27, .035], [.04, .035], [-.04, -.05], [-.09, -.05], [t, d]], stone); teeth(F, f, o.m - 1.23, o.m + 1.23, .4, 2.72, 0); F.block(f, o.m - 1.3, .3, o.m - .7, .62, -.4, .08, stone, NO).block(f, o.m + .7, .3, o.m + 1.3, .62, -.4, .08, stone, NO); F.quad(f(o.m - 1, .4, .1), f(o.m + 1, .4, .1), f(o.m + 1, .4, d), f(o.m - 1, .4, d), foot);
  fill(F, f, o, d, sashes, { t, from: H }); F.rect(f, o.m - .76, .4, o.m + .76, H, d + .01, doorRed); F.block(f, o.m - .76, H, o.m + .76, H + .17, d, d + .09, stone, NO); const glass = { c: '#8b7f63', r: .12, glow: .17 }, inner = { ...o }; fill(F, f, inner, d + .015, glass, { t: t - .09, from: H + .17 });
  F.fine(() => { for (const x of [-.45, -.15, .15, .45]) F.bar(f, o.m + x - .025, H + .17, o.m + x + .025, o.spring + Math.sqrt(Math.max(0, (o.R - .29) ** 2 - (Math.abs(x) + o.R - .96) ** 2)), d, d + .05, sashes); F.rect(f, o.m - .02, .45, o.m + .02, H, d + .02, paper).rect(f, o.m + .06, 1.3, o.m + .1, 1.62, d + .06, iron).rect(f, o.m - .6, 1.62, o.m - .14, 2.12, d + .018, paper); for (let i = 0; i < 5; i++) F.rect(f, o.m - .54 + .03 * (i % 2), 2.02 - i * .08, o.m - .2 - .03 * (i % 2), 2.035 - i * .08, d + .022, dim); F.block(f, o.m - .1, 4.3, o.m + .1, 4.44, 0, .18, sashes, NO).block(f, o.m - .07, 4.22, o.m + .07, 4.3, .03, .16, { c: '#efe2bd', r: .4, glow: 1.3 }, NO); });
}

// the old church behind the front: white plaster over a grey foot, and the taller part at the back
const main = (u, v) => 13.5 - .52 * Math.max(0, 18.9 - v, v - 22.8), tall = (u, v) => 14.8 - .585 * Math.abs(v - 19.83), skirt = (u) => 9.2 + .77 * (u + 18.55);
function hall(F) {
  const under = .12, top = (h, list) => list.map((v) => [v, h(0, v) - under]);
  { const f = jervis(12.6), gable = top(main, [12.95, 18.9, 22.8, 28.4]); wall(F, f, 12.95, 28.4, 9.1, gable, [], plaster); const m = 20.85; for (let i = 0; i < 3; i++) { const a = m - .84 + i * .57; light(F, f, a, 11.1, a + .54, 11.68, .05, 80 + i, { diamonds: false }); light(F, f, a, 11.7, a + .54, 12, .05, 84 + i, { diamonds: false }); } F.block(f, m - .92, 11, m + .92, 11.08, 0, .1, sashes, NO); }
  slope(F, [[-7, 12.5], [12.98, 12.5], [12.98, 18.9], [-7, 18.9]], main, roof, { under: soffit }); slope(F, [[-7, 18.9], [12.98, 18.9], [12.98, 22.8], [-7, 22.8]], main, roof, { under: null }); slope(F, [[-7, 22.8], [12.98, 22.8], [12.98, 29.12], [-7, 29.12]], main, roof, { under: soffit });
  slope(F, [[-16.15, 10.02], [-6.85, 10.02], [-6.85, 19.83], [-16.15, 19.83]], tall, roof, { under: soffit }); slope(F, [[-16.15, 19.83], [-6.85, 19.83], [-6.85, 29.5], [-16.15, 29.5]], tall, roof, { under: soffit }); slope(F, [[-19.3, 11.15], [-15.95, 11.15], [-15.95, 29.45], [-19.3, 29.45]], (u) => skirt(u), pent, { under: soffit });
  // boards along the edges of the roofs, gutters, chimneys
  const edge = (u, list, h, e) => { for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]]; beam(F, [u, a, h(0, a) - .2], [0, b - a, h(0, b) - h(0, a)], [e * .05, 0, 0], [0, 0, .22], i % 2 || list.length < 4 ? eaves : eaves); } }; edge(12.98, [12.5, 18.9, 22.8, 29.12], main, 1); edge(-6.85, [10.02, 19.83, 29.5], tall, 1); edge(-16.15, [10.02, 19.83, 29.5], tall, -1);
  for (const [u0, u1, v, z] of [[-7, 12.98, 29.12, main(0, 29.12)], [-7, 12.98, 12.38, main(0, 12.5)], [-16.15, -6.85, 29.5, tall(0, 29.5)], [-16.15, -6.85, 9.9, tall(0, 10.02)]]) beam(F, [u0, v, z - .16], [u1 - u0, 0, 0], [0, .12, 0], [0, 0, .15], eaves); beam(F, [-19.42, 11.15, skirt(-19.3) - .16], [.12, 0, 0], [0, 18.3, 0], [0, 0, .15], eaves);
  for (const u of [6.2, -3.3]) { beam(F, [u - .42, 27.7, 10], [.84, 0, 0], [0, .72, 0], [0, 0, 3.35], red); beam(F, [u - .47, 27.65, 13.35], [.94, 0, 0], [0, .82, 0], [0, 0, .12], cap); beam(F, [u - .24, 27.88, 13.47], [.48, 0, 0], [0, .36, 0], [0, 0, .42], cap); beam(F, [u - .29, 27.83, 13.89], [.58, 0, 0], [0, .46, 0], [0, 0, .07], cap); }
  F.fine(() => { for (const u of [5.65, .35, -6.4]) { F.s.rod(pt(u, 29.1, main(0, 29.12) - .1), pt(u, 28.5, 9.85), .045, zinc, 6); F.s.rod(pt(u, 28.5, 9.85), pt(u, 28.5, .4), .045, zinc, 6); } });
  // walls: the lane, the back, the side towards the church
  const grey = 3.08, tallWin = [[9.75, 1.27], [6.45, 1.25], [2.62, 1.3], [-.9, 1.28], [-4.1, 1.35]].map(([u, w]) => [u, w, 5.47, 7.7]), wallOf = (f, a, b, z, list, e) => { cut(F, f, a, b, grey, z, list.map(([u, w, lo, hi]) => [e * u - w / 2, lo, e * u + w / 2, hi]), plaster); list.forEach(([u, w, lo, hi], i) => sash(F, f, e * u, w, lo, hi, 90 + i)); F.rect(f, a, Z0, b, grey, .02, foot).quad(f(a, grey, .02), f(b, grey, .02), f(b, grey, 0), f(a, grey, 0), foot); };
  { const f = lane(28.4); wallOf(f, -12.4, 7, 10.25, tallWin, -1); if (!F.far) for (const [a, b] of [[8.6, 10.5], [6.07, 7.02], [1.5, 3.39], [-.97, 0], [-4.16, -3.43]]) { F.rect(f, -b, 1, -a, 2.55, .03, dim); F.block(f, -b - .05, .92, -a + .05, 1, .02, .08, foot, NO); if (b - a > 1.2) F.fine(() => { for (let i = 1; i < 4; i++) F.rect(f, -b + (b - a) * i / 4 - .02, 1, -b + (b - a) * i / 4 + .02, 2.55, .036, foot); }); } }
  { const f = lane(29), list = [[-8.4, 1.05, 5.75, 7.9], ...[-10.85, -13.65, -16.5].flatMap((u) => [[u, 1, 7.3, 8.55], [u, 1, 4.45, 5.75]])]; wallOf(f, 7, 16.05, 9.2, list.filter((q) => q[0] > -15), -1); { const top = [[16.05, 9.2], [16.05, 11], [18.9, skirt(-18.9) - .1]]; cut(F, f, 16.05, 18.9, grey, top.slice(1), list.filter((q) => q[0] < -15).map(([u, w, lo, hi]) => [-u - w / 2, lo, -u + w / 2, hi]), plaster); for (const [u, w, lo, hi] of list) if (u < -15) sash(F, f, -u, w, lo, hi, 95); F.rect(f, 16.05, Z0, 18.9, grey, .02, foot); } F.rect(jervis(-7), 28.4, Z0, 29, 10, 0, plaster); if (!F.far) F.block(f, 10.3, .95, 11.4, 3.25, 0, .04, sashes, NO).rect(f, 10.38, .95, 11.32, 3.17, .045, dim); }
  { const f = back(-18.9), list = [27.2, 24, 20.6, 17.2, 13.8].flatMap((v) => [[v, 1.1, 6.6, 8.1], [v, 1.1, 3.7, 5.3]]); wallOf(f, -29, -11.6, skirt(-18.9) - .1, list, -1); }
  { const g = back(-16); wall(F, g, -29, -10.4, 8.5, top(tall, [29, 19.83, 10.4]).map(([v, z]) => [-v, z]), [], plaster); F.rect(g, -11.6, Z0, -10.4, 8.5, 0, plaster); for (const [a, b] of [[29, 25.9], [11.6, 13.76]]) { const w = jervis(-16), t = [w(a, tall(0, a) - .1), w(b, tall(0, b) - .1), w(b, 11.08), w(a, 11.08)]; F.quad(...(b > a ? t : t.reverse()), plaster); } const e = jervis(-7); wall(F, e, 10.4, 29, 9.2, top(tall, [10.4, 19.83, 29]), [], plaster); F.rect(e, 10.4, Z0, 12.95, 9.2, 0, plaster); }
  { wallOf(pendrell(12.95), -7, 12.4, 10.25, tallWin.slice(0, 4), 1); wallOf(pendrell(10.4), -16, -7, 9, [[-9, 1, 6.9, 8.4], [-12, 1, 6.9, 8.4], [-14.6, .9, 6.9, 8.4]], 1); wallOf(pendrell(11.6), -18.9, -16, [[-18.9, skirt(-18.9) - .1], [-16, skirt(-16) - .1]], [], 1); }
}

export function base(s) {
  const o = (l, z) => s.solid(l.map(([u, v]) => pt(u, v)), z + BASE); o([[-18.9, 11.6], [-16, 11.6], [-16, 10.4], [-7, 10.4], [-7, 12.95], [U, 12.95], ...BOW, [U, W1], [12.4, W1], [12.4, 28.4], [-7, 28.4], [-7, 29], [-18.9, 29]], 9.1);
  s.lamp(...pt(18.3, MID), 4.26 + BASE, 3.8, { reach: 8, power: .6, glow: false });
}
export const parts = [make([...pt(-1, 20, 6)], 23, (F) => { front(F); porch(F); hall(F); })];
