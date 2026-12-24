// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The hotel of 1927 at 801 West Georgia Street: its plan, surfaces, windows and carved pieces, shared by the other georgia-*.js files.
// Source: nineteen openly licensed photos of 2011 to 2018, two of them solved for their camera, and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// Estimated: which curtains are drawn and which rooms are lit.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../../src/world/site.js';
import { rnd } from '../../../../src/world/front.js';
import { console as bracket, lathe, roll } from '../../../../src/world/classical.js';
import { rib } from '../../../../src/world/gothic.js';
import { NO, reveal } from './hotels-parts.js';

// x runs along Georgia Street from the left end to Howe Street, n into the block, z metres above the sea. IN: where the wing along Howe Street begins, BACK: how deep the wing along Georgia Street is
export const W = 36.7, H = 46.3, IN = 19.4, BACK = 17.4, T = 45.35 * Math.PI / 180, K = [140.2425, -144.632], c = Math.cos(T), s = Math.sin(T);
export const pt = (x, n) => { const o = W - x; return [K[0] - s * o + c * n, K[1] + c * o + s * n]; };
// walls: along the wall from left to right as one stands in front of it, height, metres out of it
export const georgia = Object.assign((u, z, d = 0) => [...pt(u, -d), z], { l: W, a: T - Math.PI / 2 }), howe = Object.assign((u, z, d = 0) => [...pt(W + d, u), z], { l: H, a: T }), left = (x = 0) => Object.assign((u, z, d = 0) => [...pt(x - d, -u), z], { a: T + Math.PI }), rear = (n) => Object.assign((u, z, d = 0) => [...pt(-u, n + d), z], { a: T + Math.PI / 2 }), inward = (n) => (u, z, d = 0) => [...pt(u, n - d), z];

export const brick = { c: '#9b8a74', r: .92, finish: FINISH.brick }, stone = { c: '#cbbd97', r: .7 }, field = { c: '#c6b791', r: .75, finish: FINISH.ashlar }, joint = { c: '#94876a', r: .85 }, shade = { c: '#a89a78', r: .85 }, sill = { c: '#c9bfa6', r: .75 }, frame = { c: '#1c1d1f', r: .5 }, iron = { c: '#17181a', r: .5, m: .3 }, marble = { c: '#2c2e33', r: .25 }, vein = { c: '#83878c', r: .3 }, granite = { c: '#83868a', r: .6, finish: FINISH.stone }, tar = { c: '#5d5c59', r: .97 }, pale = { c: '#a8a49a', r: .95 }, plain = { c: '#a3957c', r: .95 }, copper = { c: '#555a53', r: .7 }, metal = { c: '#8f9496', r: .5, m: .3 }, bronze = { c: '#7b6335', r: .42, m: .35 }, gold = { c: '#83703f', r: .45, m: .35 }, white = { c: '#f1ead9', r: .4, glow: .95 }, dark = { c: '#26262a', r: .6 };
const PANES = ['#1b2022', '#23282a', '#1f2426', '#2b3133'].map((c) => ({ c, r: .14, m: .12 })), WARM = [{ c: '#6b5233', r: .1, glow: .4 }, { c: '#7a603c', r: .1, glow: .55 }], LACE = ['#8b928e', '#9aa09a', '#7e8683', '#a5a698'].map((c) => ({ c, r: .3 })), LIT = { c: '#a39c89', r: .4, glow: .34 }, FOLD = { c: '#6f7571', r: .5 }, WARMFOLD = { c: '#857a64', r: .5, glow: .3 };
export const pane = (lit, ...k) => rnd(...k, 4) < lit ? WARM[rnd(...k, 6) < .5 ? 0 : 1] : PANES[Math.floor(rnd(...k, 7) * 3.999)];
export const fold = (lit) => lit ? WARMFOLD : FOLD;
export const lace = (lit, ...k) => rnd(...k, 4) < lit ? LIT : LACE[Math.floor(rnd(...k, 9) * 3.999)];

// The middles of the window columns, and the storeys as [sill, head]
export const COLS = { georgia: [2.74, 6.33, 9.95, 13.36, 16.76, 20.16, 23.56, 26.94, 30.5, 34.07], howe: [4.58, 8.07, 11.5, 14.98, 18.36, 21.75, 25.12, 28.5, 31.87, 35.3, 38.71, 42.1] };
export const ROWS = Array.from({ length: 8 }, (_, i) => [42.3 + i * 2.845, 44.05 + i * 2.845]), LOW = [39.36, 41.05], ATTIC = [65.24, 66.78], WIDE = .61;
// The middle part of pale stone, its six tall windows and seven fluted piers; the tall windows in the brick on both sides of it and the carved shields between them
export const MID = { georgia: [7.35, 29.35, 9.95, 26.94], howe: [12.38, 34.47, 14.98, 31.87] }, SIDE = { georgia: [4.54, 32.29], howe: [4.58, 9.79, 37.0, 42.1] }, SHIELDS = { georgia: [], howe: [7.19, 39.55] };

// A sash window of the rooms: glass, a lace curtain over the lower half or all of it, the black frame. d: depth of the pane
export function room(F, f, m, w, [z0, z1], d, lit, ...k) {
  const on = pane(lit, ...k), t = rnd(...k, 11), z = (z0 + z1) / 2, a = m - w, b = m + w; if (F.far) return F.rect(f, a, z0, b, z1, d, t < .6 ? on : lace(lit, ...k)).rect(f, a, z - .05, b, z + .05, d + .05, frame);
  if (t < .3) F.rect(f, a, z0, b, z1, d, on); else if (t < .75) F.rect(f, a, z0, b, z, d, lace(lit, ...k)).rect(f, a, z, b, z1, d, on); else F.rect(f, a, z0, b, z1, d, lace(lit, ...k));
  for (const [x0, y0, x1, y1] of [[a, z0, a + .08, z1], [b - .08, z0, b, z1], [a, z1 - .08, b, z1], [a, z0, b, z0 + .09]]) F.rect(f, x0, y0, x1, y1, d + .06, frame); F.block(f, a, z - .045, b, z + .045, d, d + .09, frame, { ends: false, back: false }); return F;
}
// a frame of stone round an opening: strips left, right and above it, t wide, with a raised outer edge
export function surround(F, f, m, w, z0, z1, t, st, out = .06, top = t) {
  const a = m - w, b = m + w; if (F.far) return F.rect(f, a - t, z0, a, z1 + top, out, st).rect(f, b, z0, b + t, z1 + top, out, st).rect(f, a, z1, b, z1 + top, out, st);
  F.block(f, a - t, z0, a, z1 + top, 0, out, st, { back: false, under: false }).block(f, b, z0, b + t, z1 + top, 0, out, st, { back: false, under: false }).block(f, a, z1, b, z1 + top, 0, out, st, { back: false, ends: false });
  return F.fine(() => { for (const q of [[a - t, z0, a - t + .07, z1 + top], [b + t - .07, z0, b + t, z1 + top], [a - t + .07, z1 + top - .07, b + t - .07, z1 + top], [a - .05, z0, a, z1], [b, z0, b + .05, z1], [a - .05, z1, b + .05, z1 + .05]]) F.block(f, ...q, out, out + .03, st, NO); });
}
// a level moulding on one wall from u0 to u1, its ends closed; profile: [out, z] from the bottom up
export function strip(F, f, u0, u1, profile, st) {
  const p = F.far ? [profile[0], profile.reduce((q, r) => r[0] > q[0] ? r : q), profile.at(-1)] : profile; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; F.quad(f(u0, a[1], a[0]), f(u1, a[1], a[0]), f(u1, b[1], b[0]), f(u0, b[1], b[0]), st); }
  cap(F, f, u0, p, st, false); return cap(F, f, u1, p, st, true);
}
export function cap(F, f, u, p, st, right) { const q = p.map(([x, y]) => new THREE.Vector2(x, y)); for (const t of THREE.ShapeUtils.triangulateShape(q, [])) { const [a, b, e] = t.map((i) => p[i]), ccw = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) > 0, v = [a, b, e].map(([d, z]) => f(u, z, d)); F.tri(...(ccw !== right ? v : [v[0], v[2], v[1]]), st); } return F; }
// the way mouldings run: from the back of the left side round both corners to the end of Howe Street
export const LINE = [[0, BACK], [0, 0], [W, 0], [W, H]].map((q) => pt(...q));
export function around(F, profile, st) { F.cornice(LINE, profile, st, { closed: false }); cap(F, left(), -BACK, profile, st, false); return cap(F, howe, H, profile, st, true); }

const oval = (m, z, rx, rz, n = 16) => Array.from({ length: n }, (_, i) => [m + Math.cos(i / n * Math.PI * 2) * rx, z + Math.sin(i / n * Math.PI * 2) * rz]);
const leaf = (F, f, x, z, a, l, w, d, e, st) => { const co = Math.cos(a), si = Math.sin(a), q = (i, j) => [x + co * i - si * j, z + si * i + co * j], tip = q(l, 0), foot = q(0, 0), u = q(l * .45, w), v = q(l * .45, -w), o = f(...q(l * .5, 0), d + e); for (const [g, h] of [[foot, v], [v, tip], [tip, u], [u, foot]]) F.tri(f(...g, d), f(...h, d), o, st); };
// a garland that hangs down from (x, z): leaves and berries that get smaller, `h` long
const drop = (F, f, x, z, h, d, st, e = 1) => { const n = 5; for (let i = 0; i < n; i++) { const y = z - h * (i + .2) / n, k = 1 - i * .13; leaf(F, f, x, y, -Math.PI / 2 - .7 * e, .17 * k, .055 * k, d, .06, st); leaf(F, f, x, y, -Math.PI / 2 + .7 * e, .15 * k, .05 * k, d, .06, st); } };
// under the lamps at night the carving is brighter than the wall behind it
const lit = { ...stone, glow: .035 }, litShade = { ...shade, glow: .02 }, vase = { c: '#b3a282', r: .8 };
// The carving above a window of the top floor: a plate with an oval shield between scrolls and garlands, a hood on small brackets under it, a scroll bracket in the middle
export function crest(F, f, m) {
  F.block(f, m - .92, 67.42, m + .92, 68.84, 0, .07, stone, NO); strip(F, f, m - 1.05, m + 1.05, [[0, 67.12], [.08, 67.14], [.1, 67.26], [.24, 67.3], [.26, 67.41], [.07, 67.47]], stone); if (F.far) return F.shape(f, oval(m, 68.1, .34, .42, 8), .07, .16, litShade);
  const d = .07; F.shape(f, oval(m, 68.12, .42, .5), d, .15, lit); F.fine(() => {
    rib(F, f, oval(m, 68.12, .36, .44), .09, .15, .21, lit, { closed: true }); F.shape(f, oval(m, 68.1, .29, .36, 12), .15, .165, litShade); lathe(F, f(m, 0, .1), [[.02, 67.8], [.2, 67.92], [.27, 68.08], [.24, 68.24], [.02, 68.36]], lit, { sides: 10 });
    bracket(F, f, m, .3, 66.98, 67.72, .07, .4, lit); F.block(f, m - .1, 68.55, m + .1, 69.0, d, .24, lit, NO).block(f, m - .15, 68.93, m + .15, 69.02, d, .27, lit, NO);
    for (const e of [-1, 1]) { roll(F, f, m + e * .5, 68.56, .13, d, .19, lit, e, { turns: 1, n: 8, back: false }); roll(F, f, m + e * .42, 67.6, .1, d, .17, lit, -e, { turns: 1, n: 8, back: false }); for (const [a, l] of [[.5, .3], [1.2, .24], [-.15, .3]]) leaf(F, f, m + e * .52, 68.58, e > 0 ? a : Math.PI - a, l, .07, d, .08, lit); drop(F, f, m + e * .78, 68.5, .85, d, lit, e); }
  }); return F;
}
// A stone vase full of flowers that stands on the ledge in front of the wall
export function basket(F, f, m, z) {
  F.block(f, m - .42, z, m + .42, z + .34, 0, .2, vase, NO); if (F.far) return F.shape(f, [[m - .2, z + .34], [m + .2, z + .34], [m + .46, z + 1.05], [m + .3, z + 1.4], [m - .3, z + 1.4], [m - .46, z + 1.05]], 0, .2, vase);
  const at = f(m, 0, .03); lathe(F, at, [[.35, z + .34], [.36, z + .42], [.17, z + .53], [.29, z + .62], [.35, z + .74], [.3, z + .88], [.45, z + 1.02], [.38, z + 1.28], [.02, z + 1.43]], vase, { sides: 11 });
  // the bunch: three rings of flowers, each with five petals, and leaves that hang over the rim
  F.fine(() => { for (let i = 0; i < 17; i++) { const r = i < 7 ? 0 : i < 13 ? 1 : 2, k = r ? r === 1 ? i - 7 : i - 13 : i, n = [7, 6, 4][r], a = Math.PI * (k + .5) / n, h = [1.05, 1.21, 1.36][r], R = [.46, .4, .22][r], x = m - Math.cos(a) * R, d = .03 + Math.sin(a) * R, P = (j, q, out) => { const b = j / 15 * Math.PI * 2 + i, u = Math.cos(b) * q; return f(x + u * Math.sin(a) - out * Math.cos(a), z + h + Math.sin(b) * q, d + u * Math.cos(a) + out * Math.sin(a)); }, rim = (j) => P(j, j % 3 ? .115 : .065, j % 3 ? .05 : .02), heart = P(0, 0, .01); for (let j = 0; j < 15; j++) F.tri(rim(j), rim(j + 1), heart, vase); } for (let i = 0; i < 8; i++) { const a = Math.PI * (i + .5) / 8, x = m - Math.cos(a) * .42, d = .03 + Math.sin(a) * .42; F.tri(f(x - .07 * Math.sin(a), z + 1.0, d - .07 * Math.cos(a)), f(x + .01, z + .8, d + .05), f(x + .07 * Math.sin(a), z + 1.0, d + .07 * Math.cos(a)), vase); } }); return F;
}
// the tall carved shield between two windows of Howe Street, with a basket on top and cloth hanging from both sides
export function shield(F, f, m) {
  F.shape(f, [[m - .1, 34.75], [m + .1, 34.75], [m + .47, 35.7], [m + .36, 36.9], [m - .36, 36.9], [m - .47, 35.7]], 0, .1, stone); if (F.far) return F; basketTop(F, f, m); return F.fine(() => {
    F.shape(f, [[m, 34.95], [m + .36, 35.72], [m + .27, 36.75], [m - .27, 36.75], [m - .36, 35.72]], .1, .15, sill); F.shape(f, oval(m, 35.85, .17, .27, 12), .15, .2, stone); for (const e of [-1, 1]) { const l = Array.from({ length: 7 }, (_, i) => [m + e * (.3 + i * .1), 36.75 - Math.sin(i / 6 * Math.PI) * .3]); rib(F, f, l, .13, 0, .11, stone); drop(F, f, m + e * .92, 36.8, .9, 0, stone, e); roll(F, f, m + e * .92, 36.84, .1, 0, .12, stone, e, { turns: 1, n: 8, back: false }); }
  });
}
function basketTop(F, f, m) { lathe(F, f(m, 0, 0), [[.2, 36.88], [.3, 36.95], [.14, 37.03], [.24, 37.16], [.31, 37.3], [.3, 37.5], [.16, 37.7], [.02, 37.76]], stone, { sides: 12 }); }
export { reveal, NO };
