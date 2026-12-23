// Vancouver City Hall, 1936 (architects Townley and Matheson): white-grey stepped tower with a red clock on four sides, white
// light lines along the roof edges, both porches, the north steps and the statue of Captain Vancouver.
// Measured in the federal laser scan (Lower Mainland 2016, tiles marked 2018) to about 10 cm: outline, every roof and parapet (56.2,
// 56.9, 59.9, 62.6, 69.0, 83.5, 85.5 and 87.6 m above sea level), roof boxes, flagpole (102.2 m), terrace and steps, statue.
// Worked out from a photo of 2011 set against the scan: storeys of 3.13 m, window strips, clock 4 m across at 81.95 m.
// Read from photos (Wikimedia Commons, 2010 to 2018): materials, south recess, doors, bands of leaves and zigzags.
// Guessed: the west and east ends, the middle of the north porch, light wells drawn as planting. The city's arms over the south
// door are a plain shield and the relief is our own drawing. Left out: the hourly light show, an artwork. The north steps are
// drawn open, although they are closed for building work in December 2026. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { U } from '../../../src/core/shared.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';

const stone = { c: '#bfbdb4', r: .88, finish: FINISH.slabs, glow: .010 }, plain = { c: '#c2c0b7', r: .86, glow: .010 }, trim = { c: '#cfcdc3', r: .8 }, carved = { c: '#8f8d83', r: .92 }, foot = { c: '#85857f', r: .75, finish: FINISH.slabs }, granite = { c: '#8e8f8b', r: .6 };
const metal = { c: '#1e2023', r: .45, m: .4 }, rib = { c: '#2b2e32', r: .4, m: .5 }, gravel = { c: '#8b8982', r: .95 }, letter = { c: '#5e5d56', r: .95 }, bronze = { c: '#4a3821', r: .4, m: .5 }, step = { c: '#a5a39a', r: .9 }, hedge = { c: '#2f4427', r: 1 }, lawn = { c: '#4d6b30', r: 1, finish: FINISH.meadow }, paved = { c: '#a3a097', r: .9, finish: FINISH.slabs };
const line = { c: '#eceff0', r: .4, glow: .9 }, red = { c: '#c9200f', r: .5, glow: .8 }, lamp = { c: '#ffdca6', r: .4, glow: 1.3 }, dark = { c: '#3b3f3e', r: .5, m: .55 }, steel = { c: '#b8bbbb', r: .35, m: .7 };
const panes = [{ c: '#75674a', r: .08, m: .4, glow: .55 }, { c: '#59656b', r: .06, m: .45 }, { c: '#6b777c', r: .06, m: .45 }, { c: '#485257', r: .07, m: .5 }], door = { c: '#57482f', r: .1, m: .35, glow: 1 };

// plan: u runs east and v north along the building, which is turned by not quite one degree
const C = [509.6, -2636], A = -.97665 * Math.PI / 180, K = Math.cos(A), S = Math.sin(A), pt = (u, v, z) => { const p = [C[0] + u * K - v * S, C[1] + u * S + v * K]; if (z !== undefined) p.push(z); return p; };
const wall = (a, b) => frame(pt(...a), pt(...b)), box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], out = (p) => p.map((q) => pt(...q)), G = 42.2, TOPS = 79.56, H = 3.13;
const seq = (from, step, n) => Array.from({ length: n }, (_, i) => from + i * step);

export const at = { x: 509.6, y: -2630, radius: 62 };

export function build(s) {
  const F = new Front(s), fine = []; wings(s, F, fine); upper(s, F, fine); tower(s, F, fine); south(s, F, fine); north(s, F, fine); F.done(); clocks(s); flag(s); terrace(s); captain(s);
  near(s, C, 420, (d) => { const E = new Front(d); for (const f of fine) f(E); E.done(); });
}

// A wall from u0 to u1 with upright strips of windows. Every strip is one tall opening: window, black panel, window, and so on.
// `top` is the head of the uppermost window, `n` the number of storeys, `low` where the strip ends.
function strips(F, fine, f, u0, u1, z0, z1, mids, { top, n, low, w = 1.25, wall: st = stone, id = 0, lit = .3, deep = .42 } = {}) {
  let x = u0; const foot_ = low ?? top - (n - 1) * H - 2.05;
  for (const m of mids) {
    const a = m - w / 2, b = m + w / 2; F.rect(f, x, z0, a, z1, 0, st).hole(f, a, z0, b, z1, [a, foot_, b, top], deep, { wall: st, side: plain }); x = b;
    for (let k = 0; k < n; k++) {
      const t = top - k * H, sill = Math.max(foot_, t - 2.05), under = Math.max(foot_, t - H); if (t <= foot_) break; F.rect(f, a, sill, b, t, -deep, pick(panes, lit, id, Math.round(m * 9), k)); const mid = (sill + t) / 2;
      F.bar(f, a, sill, a + .09, t, -deep, -deep + .07, metal).bar(f, b - .09, sill, b, t, -deep, -deep + .07, metal).bar(f, a, mid - .05, b, mid + .05, -deep, -deep + .08, metal).bar(f, a, t - .09, b, t, -deep, -deep + .07, metal);
      if (sill > under) F.rect(f, a, under, b, sill, -deep + .1, metal); if (sill - under > .3) { F.block(f, a, sill - .07, b, sill, -deep, -deep + .16, rib, { ends: false }); fine.push((E) => panel(E, f, a, b, under, sill, -deep + .1)); }
    }
  } F.rect(f, x, z0, u1, z1, 0, st);
}
// upright ribs with a zigzag of three chevrons in the middle, cast in black metal
function panel(E, f, a, b, z0, z1, d) {
  const w = b - a, m = (a + b) / 2, h = z1 - z0; for (const t of [.1, .22, .78, .9]) E.rect(f, a + w * t - .025, z0 + .04, a + w * t + .025, z1 - .09, d + .04, rib);
  for (let i = 0; i < 3; i++) { const z = z0 + h * (.12 + i * .2), e = w * .22; for (const [p, q] of [[m - e, m], [m, m + e]]) { const l = p < m - .01, y0 = l ? z : z + h * .22, y1 = l ? z + h * .22 : z; E.quad(f(p, y0, d + .04), f(q, y1, d + .04), f(q, y1 + .07, d + .04), f(p, y0 + .07, d + .04), rib); } }
}
// The carved band under a roof edge: leaves in fans, and zigzags between them
function carve(E, f, u0, u1, z) {
  const n = Math.max(1, Math.round((u1 - u0) / .62)), w = (u1 - u0) / n, d = .035; E.rect(f, u0, z - .05, u1, z, d, carved).rect(f, u0, z + .5, u1, z + .54, d, carved);
  for (let i = 0; i < n; i++) { const m = u0 + (i + .5) * w; if (i % 2) for (let k = 0; k < 2; k++) { const y = z + .08 + k * .19; E.quad(f(m - w * .45, y, d), f(m, y + .15, d), f(m, y + .22, d), f(m - w * .45, y + .07, d), carved).quad(f(m, y + .15, d), f(m + w * .45, y, d), f(m + w * .45, y + .07, d), f(m, y + .22, d), carved); } else for (const [a, l] of [[-.95, .3], [-.45, .38], [0, .42], [.45, .38], [.95, .3]]) { const x = Math.sin(a), y = Math.cos(a), P = (r, o) => f(m + x * r + y * o, z + .05 + y * r - x * o, d); E.quad(P(.05, 0), P(l * .6, .045), P(l, 0), P(l * .6, -.045), carved); } }
}
// The top of a wall that follows `poly`: fine mouldings, a parapet that is open at the back, and the light line at its edge
function edge(F, fine, poly, top, deck, { closed = true, band = true, thick = .4 } = {}) {
  const p = out(poly), o = { closed }; F.cornice(p, [[0, top - .2], [.05, top - .17], [.05, top], [-thick, top], [-thick, deck - .1]], trim, o); F.cornice(p, [[.05, top - .1], [.13, top - .1], [.13, top - .01], [.05, top - .01]], line, o);
  if (band) fine.push((E) => p.forEach((a, i) => { if (!closed && i === p.length - 1) return; const f = frame(a, p[(i + 1) % p.length]); if (f.l > .9) carve(E, f, .12, f.l - .12, top - .85); }));
}
// letters as strokes on a grid 4 wide and 6 high
const ABC = { V: [[0, 6, 2, 0, 4, 6]], A: [[0, 0, 2, 6, 4, 0], [.8, 2.2, 3.2, 2.2]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], C: [[4, 5, 3, 6, 1.2, 6, 0, 4.6, 0, 1.4, 1.2, 0, 3, 0, 4, 1]], O: [[1.2, 0, 0, 1.4, 0, 4.6, 1.2, 6, 2.8, 6, 4, 4.6, 4, 1.4, 2.8, 0, 1.2, 0]], U: [[0, 6, 0, 1.4, 1.2, 0, 2.8, 0, 4, 1.4, 4, 6]], E: [[3.6, 6, 0, 6, 0, 0, 3.6, 0], [0, 3.1, 2.8, 3.1]], R: [[0, 0, 0, 6, 2.8, 6, 3.8, 5.2, 3.8, 3.8, 2.8, 3, 0, 3], [2, 3, 4, 0]], I: [[2, 0, 2, 6]], T: [[0, 6, 4, 6], [2, 6, 2, 0]], Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]], H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], L: [[0, 6, 0, 0, 3.4, 0]], 1: [[1, 4.8, 2, 6, 2, 0]], 8: [[1, 3.1, .3, 4.4, 1, 6, 3, 6, 3.7, 4.4, 3, 3.1, 1, 3.1, 0, 1.6, 1, 0, 3, 0, 4, 1.6, 3, 3.1]], 6: [[3.6, 5.4, 2.6, 6, 1, 5.6, 0, 3, 0, 1.2, 1, 0, 3, 0, 4, 1.2, 4, 2.2, 3, 3.3, 1, 3.3, 0, 2.2]], 9: [[.4, .6, 1.4, 0, 3, .4, 4, 3, 4, 4.8, 3, 6, 1, 6, 0, 4.8, 0, 3.8, 1, 2.7, 3, 2.7, 4, 3.8]], 3: [[.2, 5.2, 1.2, 6, 3, 6, 3.8, 4.8, 3, 3.2, 1.6, 3.2], [3, 3.2, 4, 1.8, 3, 0, 1, 0, 0, .8]] };
function words(E, f, mid, z, h, text, d, st, w = .1) {
  const k = h / 6, adv = h * .92; let x = mid - text.length * adv / 2 + adv * .14; for (const c of text) { for (const l of ABC[c] || []) for (let i = 0; i + 3 < l.length; i += 2) { const [a, b, p, q] = [l[i] * k, l[i + 1] * k, l[i + 2] * k, l[i + 3] * k], L = Math.hypot(p - a, q - b), nx = -(q - b) / L * h * w / 2, ny = (p - a) / L * h * w / 2; E.quad(f(x + a - nx, z + b - ny, d), f(x + p - nx, z + q - ny, d), f(x + p + nx, z + q + ny, d), f(x + a + nx, z + b + ny, d), st); } x += adv; }
}

// The lowest wings, with stepped corners. Strips of three storeys over a foot of darker granite with small cellar windows.
const WEST = [[-8.1, 11.8], [-15.3, 11.8], [-15.3, 15.5], [-30.05, 15.5], [-30.05, 12.1], [-34.6, 12.1], [-34.6, 7.55], [-38.4, 7.55], [-38.4, -6.9], [-34.9, -6.9], [-34.9, -11.45], [-30.6, -11.45], [-30.6, -15], [-15.6, -15], [-15.6, -12.4], [-8.05, -12.4]], EAST = [[7.4, -12.25], [14.8, -12.25], [14.8, -15.3], [30.15, -15.3], [30.15, -12.15], [34.6, -12.15], [34.6, -9.04], [38.45, -9.04], [38.45, 6.9], [34.9, 6.9], [34.9, 11.45], [31, 11.45], [31, 14.95], [15.1, 14.95], [15.1, 11.35], [7.95, 11.35]];
const SOUTH = [[-8.05, -18.3], [-3.75, -18.3], [-2.95, -17.2], [-2.95, -15.9], [2.55, -15.9], [2.55, -17.2], [3.35, -18.3], [7.4, -18.3]], NORTH = [[7.95, 18.2], [-8.1, 18.2]];
function low(F, fine, f, z1, mids, id, { w = 1.25, n = 3, base = 44.55 } = {}) {
  strips(F, fine, f, 0, f.l, base, z1, mids, { top: 54.45, n, low: 46.14, w, id }); F.rect(f, -.1, G - 2.4, f.l + .1, base - .25, .1, foot).quad(f(-.1, base - .25, .1), f(f.l + .1, base - .25, .1), f(f.l, base, 0), f(0, base, 0), foot); for (const m of mids) F.rect(f, m - w / 2, 43.35, m + w / 2, 44.05, .11, panes[2]).bar(f, m - w / 2, 43.68, m + w / 2, 43.74, .11, .14, metal);
}
function wings(s, F, fine) {
  for (const [chain, e] of [[WEST, 1], [EAST, 2]]) {
    for (let i = 0; i < chain.length - 1; i++) { const f = wall(chain[i], chain[i + 1]), m = f.l / 2, n = f.l > 13 ? f.l > 14.8 ? 7 : 6 : f.l > 7 ? 3 : 1; low(F, fine, f, 56.2, seq(m - (n - 1) * .88, 1.76, n), e * 20 + i, { w: f.l < 3 ? .9 : 1.25 }); }
    edge(F, fine, chain, 56.2, 54.9, { closed: false });
  }
  F.flat(out([...WEST, ...SOUTH.slice(0, 2), ...SOUTH.slice(-2), ...EAST, ...NORTH]).map((p) => [...p, 54.9]), gravel); s.solid(out([...WEST, ...SOUTH, ...EAST, ...NORTH]), 56.2);
  // the west door under a flat stone hood, a guess
  const f = wall([-38.4, 3], [-38.4, -.6]); F.block(f, .3, 43, 3.3, 45.95, .11, .16, bronze).rect(f, .5, 43.1, 1.75, 45.7, .17, door).rect(f, 1.85, 43.1, 3.1, 45.7, .17, door).block(f, -.1, 46, 3.7, 46.3, 0, 1.3, trim);
}

// Two higher steps on each side of the tower
function upper(s, F, fine) {
  for (const [f, mids, id] of [[wall([-30.2, -7.6], [-16, -7.6]), seq(2.9, 1.82, 6), 60], [wall([16.2, -7.6], [30, -7.6]), seq(1.2, 1.78, 6), 61], [wall([30, 7.05], [16.2, 7.05]), seq(3.8, 1.78, 6), 62], [wall([-16, 7.05], [-30.2, 7.05]), seq(2.2, 1.82, 6), 63], [wall([-30.2, 7.05], [-30.2, -7.6]), seq(2.9, 1.77, 6), 64], [wall([30, -7.6], [30, 7.05]), seq(2.9, 1.77, 6), 65]]) strips(F, fine, f, 0, f.l, 54.8, 62.6, mids, { top: 60.7, n: 2, low: 55.5, w: 1.4, id });
  for (const [f, mids, id] of [[wall([-16, -7.6], [-8, -7.6]), seq(1.6, 1.83, 4), 70], [wall([8, -7.6], [16.2, -7.6]), seq(1.25, 1.76, 4), 71], [wall([16.2, 7.05], [8, 7.05]), seq(1.65, 1.76, 4), 72], [wall([-8, 7.05], [-16, 7.05]), seq(.95, 1.83, 4), 73]]) strips(F, fine, f, 0, f.l, 54.8, 69, mids, { top: 66.95, n: 4, low: 55.6, w: 1.35, id });
  for (const e of [-1, 1]) { const u = e < 0 ? -16 : 16.2, f = e < 0 ? wall([u, 7.05], [u, -7.6]) : wall([u, -7.6], [u, 7.05]); strips(F, fine, f, 0, f.l, 61, 69, seq(2.9, 1.77, 6), { top: 66.95, n: 2, low: 62.75, id: 74 + e, w: 1.25 }); }
  for (const [b, top, deck] of [[box(-30.2, -7.6, 30, 7.05), 62.6, 61.25], [box(-16, -7.6, 16.2, 7.05), 69, 67.6]]) {
    const [a, , c] = b, in_ = top < 65 ? [-16, 16.2] : [-8, 8]; edge(F, fine, [[in_[0], c[1]], [a[0], c[1]], a, [in_[0], a[1]]], top, deck, { closed: false }); edge(F, fine, [[in_[1], a[1]], [c[0], a[1]], c, [in_[1], c[1]]], top, deck, { closed: false }); F.flat(out(b).map((p) => [...p, deck]), gravel); s.solid(out(b), top);
  }
  for (const [a, b, c, d, z0, z] of [[-34, -2.8, -32, 1, 54.9, 56.25], [-14, -4.6, -12.2, -3, 67.6, 68.8], [-27.5, -2.6, -25.6, .3, 61.25, 62.6]]) F.prism(out(box(a, b, c, d)), z0, z, plain, gravel);      // small boxes seen in the scan
}

// The tower: broad middle fronts that stand a little forward and higher, four lower corners, a box set back on top
const MID = [-2.88, -1.1, .68, 2.46];
function tower(s, F, fine) {
  const X = [[-5.45, -10.4], [5.45, -10.4], [5.45, -7.65], [8.25, -7.65], [8.25, 7.8], [5.45, 7.8], [5.45, 10.05], [-5.45, 10.05], [-5.45, 7.8], [-8.25, 7.8], [-8.25, -7.65], [-5.45, -7.65]], z0 = 54.8;
  X.forEach((a, i) => { const f = wall(a, X[(i + 1) % 12]), m = f.l / 2; if (i % 6 === 0) strips(F, fine, f, 0, f.l, z0, 85.5, i ? MID.map((u) => m - u).reverse() : MID.map((u) => u + m), { top: TOPS, n: 8, low: 56.9, w: 1.16, id: 80 + i, lit: .4 }); else if (i % 6 === 3) strips(F, fine, f, 0, f.l, z0, 85.5, seq(m - 5.3, 2.12, 6), { top: TOPS, n: 8, low: 56.9, w: 1.16, id: 80 + i, lit: .4 }); else F.rect(f, 0, z0, f.l, 85.5, 0, stone); });
  edge(F, fine, X, 85.5, 84.9); F.flat(out(X).map((p) => [...p, 84.9]), gravel);
  for (const [u, v, a] of [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]]) {      // corners, one column of windows on each side
    const lo = [u * 5.45, v < 0 ? -10.1 : 9.8], c = [u * 8, lo[1]], hi = [u * 8, v < 0 ? -7.65 : 7.8], run = a === 0 ? [hi, c, lo] : a === 1 ? [lo, c, hi] : a === 2 ? [hi, c, lo] : [lo, c, hi];
    for (let i = 0; i < 2; i++) { const f = wall(run[i], run[i + 1]), long = Math.abs(run[i][0] - run[i + 1][0]) > 1, m = f.l / 2; let z = 54.8; for (let k = 6; k >= 0; k--) { const t = TOPS - k * H; F.hole(f, 0, z, f.l, k ? t + .1 : 83.5, [m - .53, t - 1.95, m + .53, t], .3, { wall: stone, side: plain, pane: pick(panes, .35, a, i, k) }).bars(f, [m - .53, t - 1.95, m + .53, t], 1, 2, -.3, .09, metal); F.block(f, m - .62, t - 2.07, m + .62, t - 1.95, 0, .08, trim); z = t + .1; } }
    edge(F, fine, run, 83.5, 83, { closed: false, thick: .3 }); F.flat(out([lo, c, hi, [u * 5.45, hi[1]]]).map((p) => [...p, 83]), gravel);
  }
  const T = box(-6.1, -8.4, 6.2, 7.9); for (const f of T.map((a, i) => wall(a, T[(i + 1) % 4]))) F.rect(f, 0, 82.9, f.l, 87.6, 0, stone); edge(F, fine, T, 87.6, 86.3, { band: false, thick: .3 }); F.flat(out(T).map((p) => [...p, 86.3]), gravel);
  for (const [a, b, c, d, z] of [[-2.4, -7.2, 3.6, .2, 89.3], [1.75, -7.15, 3.55, -4.9, 90.45], [-3.2, 3.5, -1, 5.6, 88.4]]) F.prism(out(box(a, b, c, d)), 86.3, z, plain, gravel); s.solid(out(X), 85.5); s.solid(out(T), 87.6);
}

// 12th Avenue: a recess two storeys high with chamfered sides, bronze doors, a relief and three windows, lettering above
function south(s, F, fine) {
  const top = 56.9, P = SOUTH, FL = 44.95, M = -.2; edge(F, fine, [[-8.05, -10.45], P[0], P[7], [7.4, -10.45]], top, 54.9, { closed: false });
  low(F, fine, wall([-8.05, -12.4], P[0]), top, [1.9, 4], 90, { w: 1 }); low(F, fine, wall(P[7], [7.4, -12.25]), top, [1.9, 4], 91, { w: 1 }); for (const e of [-1, 1]) { const f = e < 0 ? wall([-8.05, -10.4], [-8.05, -12.4]) : wall([7.4, -12.25], [7.4, -10.4]); F.rect(f, 0, 54.9, f.l, top, 0, stone); }
  low(F, fine, wall(P[0], P[1]), top, [2.15], 92); low(F, fine, wall(P[6], P[7]), top, [1.95], 93); const front = wall(P[1], P[6]), back = wall(P[3], P[4]), B = back.l, mid = B / 2; F.rect(front, 0, 53.9, front.l, top, 0, stone);
  for (const [i, j] of [[1, 2], [2, 3], [4, 5], [5, 6]]) { const f = wall(P[i], P[j]); F.rect(f, 0, G, f.l, 48.2, .02, foot).rect(f, 0, 48.2, f.l, 53.9, 0, plain); } F.flat(out(P.slice(1, 7)).map((p) => [...p, 53.9]), plain, false);
  strips(F, fine, back, 0, B, 49.1, 53.9, [mid - 1.72, mid, mid + 1.72], { top: 53.6, n: 2, low: 49.5, w: 1.15, id: 94, lit: .7, wall: plain, deep: .3 }); F.rect(back, 0, 47.7, B, 49.1, .1, granite).rect(back, 0, FL - .1, B, 47.7, 0, foot);
  F.block(back, mid - 2.45, 47.45, mid + 2.45, 47.7, 0, .16, metal); for (let i = 0; i < 4; i++) { const a = mid - 2.36 + i * 1.18; F.block(back, a, FL, a + 1.16, 47.45, 0, .1, bronze).rect(back, a + .16, FL + .3, a + 1, 47.25, .11, door).bar(back, a + .55, FL + .3, a + .61, 47.25, .11, .15, bronze).bar(back, a + .16, FL + 1.35, a + 1, FL + 1.42, .11, .15, bronze); }
  for (const e of [-1, 1]) { const f = e < 0 ? wall(P[1], P[2]) : wall(P[5], P[6]), m = f.l / 2; s.rod([...f(m, 51.6, .3)], [...f(m, 48.2, .32)], .02, metal, 5); for (const [z, h, r, st] of [[47.1, 1, .17, lamp], [48.15, .12, .24, metal], [47, .12, .2, metal]]) { const p = f(m, z + h / 2, .32); s.kit.cyl(r, r, h, 6, st, p[0], p[2], -p[1]); } }
  fine.push((E) => {      // letters and the relief: mountains, water, trees, a plain shield and the two dates
    words(E, front, front.l / 2, 55.2, .5, 'VANCOUVER CITY HALL', .02, letter, .13); const d = .115, z = 47.75; words(E, back, mid - 1.45, z + .3, .3, '1886', d, letter); words(E, back, mid + 1.45, z + .3, .3, '1936', d, letter);
    E.shape(back, [[mid - .3, z + .95], [mid - .3, z + .5], [mid, z + .15], [mid + .3, z + .5], [mid + .3, z + .95]], .1, .15, granite); for (const e of [-1, 1]) { const P2 = (x, y) => [mid + e * x, z + y]; for (const [x, h] of [[.8, 1.05], [1.25, 1.2], [1.75, 1.02]]) E.shape(back, [P2(x - .32, .72), P2(x + .32, .72), P2(x, h)], .1, .125, carved); for (let k = 0; k < 3; k++) E.rect(back, Math.min(mid + e * .5, mid + e * 2), z + .08 + k * .07, Math.max(mid + e * .5, mid + e * 2), z + .1 + k * .07, d, letter); for (const y of [.2, .5, .8]) E.shape(back, [P2(2.12, y), P2(2.62, y), P2(2.37, y + .45)], .1, .13, carved); }
  });
  // five steps up to the doors; planting in front of the wings, where the scan has light wells
  s.steps(pt(-3.7, -20.3, 44.2), pt(3.3, -20.3, 44.2), pt(-3.7, -18.7, FL), pt(3.3, -18.7, FL), step, { rise: .15 }); s.ground([[-3.7, -18.7], [3.3, -18.7], [3.3, -18.2], [2.55, -17.1], [2.55, -15.9], [-2.95, -15.9], [-2.95, -17.1], [-3.7, -18.2]].map((p) => pt(...p, FL)), paved);
  for (const u of [-3.5, 3.1]) s.railing([pt(u, -20.2, 44.2), pt(u, -18.8, FL)], .9, dark, 1.4); for (const [a, b] of [[-15.5, -8.2], [7.6, 14.7]]) { const r = box(a, -14.9, b, -12.5); F.prism(out(r), G - 2, 43.9, granite, lawn); for (let i = 0; i < 4; i++) { const p = pt(a + .95 + i * 1.75, -13.8); s.kit.add(new THREE.SphereGeometry(1, 9, 6).scale(1.05, .75, .8), hedge, p[0], 44.25, -p[1], 0, A, 0); } s.solid(out(r), 43.9); }
}

// The grander side towards downtown: a taller block with three strips over the doors, and a flight of steps to a landing
function north(s, F, fine) {
  const top = 56.9, IN = [[4.95, 9.8], [4.95, 18.35], [-5, 18.35], [-5, 9.8]], L = 44.3; low(F, fine, wall([7.95, 11.35], [7.95, 18.2]), top, [1.8, 3.6, 5.4], 100, { w: 1.1 }); low(F, fine, wall([-8.1, 18.2], [-8.1, 11.8]), top, [1.2, 3, 4.8], 101, { w: 1.1 }); low(F, fine, wall([7.95, 18.2], [4.95, 18.2]), top, [1.5], 102); low(F, fine, wall([-5, 18.2], [-8.1, 18.2]), top, [1.55], 103);
  for (const [a, b] of [[[7.95, 9.8], [7.95, 11.35]], [[-8.1, 11.8], [-8.1, 9.8]]]) { const f = wall(a, b); F.rect(f, 0, 54.9, f.l, top, 0, stone); } edge(F, fine, [[7.95, 9.8], [7.95, 18.2], [4.95, 18.2]], top, 54.9, { closed: false }); edge(F, fine, [[-5, 18.2], [-8.1, 18.2], [-8.1, 9.8]], top, 54.9, { closed: false });
  const f = wall(IN[1], IN[2]), m = f.l / 2, mids = [m - 1.9, m, m + 1.9]; strips(F, fine, f, 0, f.l, 47.9, 59.9, mids, { top: 57.4, n: 3, low: 48.6, w: 1.3, id: 104, lit: .55, deep: .6 }); F.rect(f, -.1, G - 1, f.l + .1, 47.5, .1, foot).quad(f(-.1, 47.5, .1), f(f.l + .1, 47.5, .1), f(f.l, 47.9, 0), f(0, 47.9, 0), foot);
  // its sides: whole above the roofs beside it, lower down only the 15 cm that stand out
  for (const [a, b] of [[0, 1], [2, 3]]) { const w = wall(IN[a], IN[b]); F.rect(w, 0, 54.8, w.l, 59.9, 0, stone).rect(w, a ? 0 : w.l - .25, G - 1, a ? .25 : w.l, 54.8, 0, stone); } edge(F, fine, IN, 59.9, 58, { closed: false }); F.flat(out(IN).map((p) => [...p, 58]), gravel); s.solid(out(IN), 59.9);
  F.block(f, m - 3, 47.05, m + 3, 47.35, .1, 1.1, trim); for (let i = 0; i < 3; i++) { const a = m - 2.7 + i * 1.8; F.block(f, a, L, a + 1.75, 47.05, .1, .2, bronze).rect(f, a + .18, L + .25, a + .83, 46.85, .21, door).rect(f, a + .92, L + .25, a + 1.57, 46.85, .21, door); } for (const e of [-3.6, 3.6]) { const p = f(m + e, 46.6, .3); s.kit.box(.3, 1, .3, lamp, p[0], p[2], -p[1], 0, A, 0); }
  // steps down to the terrace between two granite blocks, with rails
  s.ground(out(box(-4.3, 18.3, 4.3, 20.4)).map((p) => [...p, L]), paved); s.steps(pt(-4.3, 23.1, 42.85), pt(4.3, 23.1, 42.85), pt(-4.3, 20.4, L), pt(4.3, 20.4, L), step, { rise: .16 }); for (const [a, b] of [[-5.1, -4.3], [4.3, 5.1]]) { const r = out(box(a, 18.3, b, 21.6)); F.prism(r, G - .4, 45, granite); s.solid(r, 45); } for (const u of [-1.5, 1.5]) s.railing([pt(u, 22.9, 42.95), pt(u, 20.5, L)], .9, dark, 1.3);
}

// Twelve red bars and two hands straight on the stone, on all four sides. The hands show the time of day in the game.
function clocks(s) {
  const Z = 81.95, faces = [[-.2, -10.4, -Math.PI / 2], [8.25, .07, 0], [0, 10.05, Math.PI / 2], [-8.25, .07, Math.PI]].map(([u, v, a]) => { const f = frame(pt(u, v), pt(u - Math.sin(a), v + Math.cos(a))); return { f, a: a + A }; });
  for (const { f, a } of faces) for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, p = f(Math.sin(t) * 1.68, Z + Math.cos(t) * 1.68, .09), g = new THREE.BoxGeometry(.2, .62, .14); g.rotateZ(-t); s.kit.add(g, red, p[0], p[2], -p[1], 0, a + Math.PI / 2, 0); }
  const hand = (l, w) => { const g = new THREE.BoxGeometry(w, l, .07); g.translate(0, l / 2 - .28, 0); return g; }, M = new THREE.Matrix4(), T = new THREE.Matrix4(), dir = faces.map(({ f, a }, i) => ({ p: [f(0, Z, .2), f(0, Z, .29)], a: a + Math.PI / 2 }));
  const sets = [[1.0, .17], [1.5, .12]].map(([l, w], k) => { s.part((kit) => kit.add(hand(l, w), red)); const m = s.extra.pop(), n = new THREE.InstancedMesh(m.geometry, m.material, 4); n.castShadow = false; s.extra.push(n); return n; }); let was = -1;
  const show = (h) => { sets.forEach((n, k) => { const t = k ? h % 1 * Math.PI * 2 : h % 12 / 12 * Math.PI * 2; dir.forEach(({ p, a }, i) => n.setMatrixAt(i, M.makeRotationY(a).multiply(T.makeRotationZ(-t)).setPosition(p[k][0], p[k][2], -p[k][1]))); n.instanceMatrix.needsUpdate = true; if (was < 0) n.computeBoundingSphere(); }); was = h; };
  // the red light that the clocks throw on the stone at night
  const pos = [], col = []; for (const { f } of faces) for (let i = 0; i < 32; i++) for (let j = 0; j < 5; j++) { const at = (a, k) => { const r = [0, .9, 1.7, 2.4, 3.1, 3.9][k], t = a * Math.PI / 16, p = f(Math.sin(t) * r, Z + Math.cos(t) * r, .03); return { p: [p[0], p[2], -p[1]], c: [.1, .13, .2, .1, .03, 0][k] }; }, q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j)]; if (Math.max(...q.map((o) => o.p[1])) > 85.45) continue; for (const o of q) { pos.push(...o.p); col.push(o.c, o.c * .05, o.c * .02); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const halo = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); halo.renderOrder = 2; s.extra.push(halo); s.moving.push(() => { const n = U.uNight.value; halo.visible = n > .05; halo.material.opacity = n; });
  show(10.15); s.moving.push((dt, w) => { if (w.hour !== undefined && Math.abs(w.hour - was) > .01) show(w.hour); });
}

// The flagpole on the roof, with Canada's flag
function flag(s) {
  const p = pt(-.2, -.6), white = { c: '#f2f1ec', r: .85 }, cloth = { c: '#c8202c', r: .85 }, L = 4.6, W = 2.3; s.rod([...p, 86.3], [...p, 102.1], .075, white, 8); s.kit.ball(.16, steel, p[0], 102.15, -p[1], 8);
  const leaf = [[0, -.44], [.03, -.2], [.27, -.23], [.23, -.12], [.45, .07], [.39, .11], [.43, .26], [.29, .23], [.26, .29], [.13, .16], [.18, .39], [.09, .35], [0, .5]], half = [...leaf, ...leaf.slice(1, -1).reverse().map(([x, y]) => [-x, y])].reverse(), wave = (x) => Math.sin(x * 1.7) * .2 * Math.min(1, x);
  const m = s.part((k) => { const add = (pos, st) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add(g, st); }, quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], sheet = (a, b, st) => { for (let i = 0; i < 4; i++) { const x = a + (b - a) * i / 4, y = a + (b - a) * (i + 1) / 4, q = [[x, 0, wave(x)], [y, 0, wave(y)], [y, W, wave(y)], [x, W, wave(x)]]; add([...quad(...q), ...quad(...[...q].reverse())], st); } };
    sheet(0, L / 4, cloth); sheet(L / 4, L * .75, white); sheet(L * .75, L, cloth); for (const e of [1, -1]) add(THREE.ShapeUtils.triangulateShape(half.map((q) => new THREE.Vector2(...q)), []).flatMap((t) => (e > 0 ? t : [...t].reverse()).flatMap((i) => { const x = L / 2 + half[i][0] * W * .85; return [x, W / 2 + half[i][1] * W * .85, wave(x) + e * .03]; })), cloth); });
  m.position.set(p[0], 99.6, -p[1]); let time = 0; s.moving.push((dt, v) => { const near_ = Math.hypot(v.x - p[0], v.y - p[1]) < 1200; m.visible = near_; if (near_) { time += dt; m.rotation.y = .3 + Math.sin(time * .5) * .2 + Math.sin(time * 1.7) * .05; } });
}

// The north edge of the terrace: a wall over four metres high, planting along it, and the broad steps in two flights
function terrace(s) {
  // corners without a height take that of the ground they join
  const meet = (p, st) => s.ground(p.map(([u, v, z]) => [...pt(u, v), z]), st), T = 42.82, B = 38.5, E = 37.4, W = [-36, 28], a = -4.4, b = 4.9, g = (r, z, st) => s.ground(out(r).map((p) => [...p, z]), st), wallAt = { c: '#9d9b92', r: .9, finish: FINISH.concrete };
  for (const [u0, u1] of [[W[0], a], [b, W[1]]]) { meet([[u0, E, T], [u1, E, T], [u1, 33.2], [u0, 33.2]], lawn); meet([[u0, E, B], [u1, E, B], [u1, 47], [u0, 47]], lawn); const n = Math.round((u1 - u0) / 3); for (let i = 0; i < n; i++) { const x = u0 + (i + .5) * (u1 - u0) / n, p = pt(x, 36.2), h = .8 + rnd(i, Math.round(u0)) * .3; s.kit.add(new THREE.SphereGeometry(1, 9, 6).scale(1.65, h, .85), hedge, p[0], T + h * .45, -p[1], 0, A, 0); } s.coping([pt(u0, E - .1, T), pt(u1, E - .1, T)], .35, .4, trim); }
  meet([[a, 36, T], [b, 36, T], [b, 30.4], [a, 30.4]], paved); s.steps(pt(a, 39.7, 40.9), pt(b, 39.7, 40.9), pt(a, 36, T), pt(b, 36, T), step, { rise: .16 }); g(box(a, 39.7, b, 41.4), 40.9, paved); s.steps(pt(a, 46.2, B), pt(b, 46.2, B), pt(a, 41.4, 40.9), pt(b, 41.4, 40.9), step, { rise: .16 }); meet([[a, 46.2, B], [b, 46.2, B], [b, 48.5], [a, 48.5]], paved);
  for (const u of [a - .05, b + .05]) { s.coping([pt(u, 36, T), pt(u, 39.7, 40.9), pt(u, 41.4, 40.9), pt(u, 46.2, B)], .5, .5, granite); s.railing([pt(u, 36, T + .5), pt(u, 39.7, 41.4), pt(u, 41.4, 41.4), pt(u, 46.2, B + .5)], .6, dark, 1.8); }
  s.railing([pt(.25, 36.1, T), pt(.25, 39.7, 40.9)], .95, dark, 1.8); s.railing([pt(.25, 41.4, 40.9), pt(.25, 46.1, B)], .95, dark, 1.8); s.ledges(wallAt, 36);
}

// Captain Vancouver on a granite block: right arm out over the harbour, a half-open scroll in the left hand. After Charles Marega, 1936.
function captain(s) {
  const skin = { c: '#35332f', r: .55, m: .45 }, q = pt(.3, 32.8), z0 = 42.82, Z = 44.95, k = s.kit;
  const R = (x, y, z) => [q[0] + x, Z + z, -(q[1] + y)], ring = (x, y, z, a, b, n = 14) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return R(x + Math.cos(t) * a, y + Math.sin(t) * b, z); }), body = (rows, n) => k.loft(rows.map((r) => ring(...r, n)), skin, { closed: true, caps: true });
  for (const [h0, h1, w] of [[0, .22, 1.15], [.22, .4, 1], [.4, 1.9, .82], [1.9, 2.13, .9]]) s.prism([[q[0] - w, q[1] - w], [q[0] + w, q[1] - w], [q[0] + w, q[1] + w], [q[0] - w, q[1] + w]], z0 + h0, z0 + h1, granite); s.solid([[q[0] - 1, q[1] - 1], [q[0] + 1, q[1] - 1], [q[0] + 1, q[1] + 1], [q[0] - 1, q[1] + 1]], Z);
  k.box(.95, .08, .8, skin, q[0], Z + .04, -q[1]); for (const [x, y] of [[.17, .1], [-.17, -.04]]) { body([[x, y + .08, .07, .1, .19], [x, y + .05, .17, .08, .13], [x, y, .3, .085, .09], [x, y - .01, .55, .115, .125], [x, y + .01, .76, .095, .105], [x * .95, y, 1, .14, .15], [x * .75, y * .4, 1.3, .17, .18]], 10); }
  body([[0, -.03, 1.22, .28, .2], [0, 0, 1.42, .26, .2], [0, .02, 1.6, .29, .22], [0, .01, 1.82, .34, .22], [0, 0, 1.98, .3, .17], [0, 0, 2.06, .12, .11]]); body([[0, .01, 2.02, .1, .1], [0, .02, 2.1, .085, .09], [0, .05, 2.14, .085, .1], [0, .05, 2.2, .118, .125], [0, .05, 2.29, .132, .135], [0, .045, 2.37, .126, .128], [0, .02, 2.45, .09, .11], [0, 0, 2.48, .04, .05]], 14);
  body([[0, -.05, 2.1, .1, .07], [0, -.05, 2.2, .155, .11], [0, -.04, 2.32, .162, .13], [0, -.01, 2.43, .135, .135], [0, 0, 2.5, .07, .09]], 14); k.rod(R(0, -.12, 2.2), R(0, -.17, 1.92), .04, skin, 7); for (const e of [-1, 1]) for (const [z, r] of [[2.2, .036], [2.27, .036]]) k.rod(R(e * .15, -.07, z), R(e * .15, .05, z), r, skin, 8);      // tied hair with rolled curls over the ears
  k.box(.03, .075, .05, skin, ...R(0, .185, 2.275), -.25); for (const e of [-1, 1]) k.box(.07, .018, .03, skin, ...R(e * .05, .168, 2.325)); k.box(.06, .012, .02, skin, ...R(0, .168, 2.21)); body([[0, .15, 1.72, .05, .06], [0, .17, 1.86, .09, .06], [0, .12, 1.99, .11, .08], [0, .06, 2.06, .1, .09]], 10);
  // the long coat, open in front
  const coat = (r) => Array.from({ length: 15 }, (_, i) => { const t = Math.PI * (.68 + i / 14 * 1.64); return R(Math.cos(t) * r[1], Math.sin(t) * r[2] + r[3], r[0]); }); k.loft([[2, .27, .18, 0], [1.8, .37, .25, 0], [1.5, .32, .26, 0], [1.25, .36, .31, -.03], [.95, .43, .37, -.06], [.62, .5, .42, -.09]].map(coat), skin); k.loft([[2, .25, .16, 0], [1.8, .35, .23, 0], [1.5, .3, .24, 0], [1.25, .34, .29, -.03], [.95, .41, .35, -.06], [.62, .48, .4, -.09]].map(coat).reverse(), skin);
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) k.box(.1, .025, .02, skin, ...R(e * .15, .235, 1.42 + i * .08));
  const limb = (p, r) => { for (let i = 0; i < p.length - 1; i++) k.rod(R(...p[i]), R(...p[i + 1]), r[i], skin, 9); p.forEach((c, i) => k.ball(r[Math.min(i, r.length - 1)] * 1.02, skin, ...R(...c), 9)); };
  limb([[.33, 0, 1.88], [.66, .1, 1.95], [.98, .22, 2.12]], [.1, .078]); k.rod(R(.93, .2, 2.1), R(1.0, .23, 2.13), .1, skin, 9); limb([[1.05, .25, 2.16], [1.2, .31, 2.26]], [.035]); limb([[-.33, 0, 1.88], [-.45, .02, 1.56], [-.42, .2, 1.32]], [.1, .078]); k.ball(.07, skin, ...R(-.41, .25, 1.28), 8);
  k.rod(R(-.55, .27, 1.33), R(-.27, .29, 1.33), .05, skin, 8); k.rod(R(-.57, .33, .98), R(-.29, .35, .98), .045, skin, 8); s.panel([q[0] - .56, q[1] + .3, Z + .98], [q[0] - .28, q[1] + .32, Z + .98], [q[0] - .28, q[1] + .28, Z + 1.33], [q[0] - .56, q[1] + .26, Z + 1.33], skin);
}
