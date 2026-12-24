// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The neon signs of Granville Street between Robson and Nelson, beside those of the two theatres (theatres.js). Which signs hang there, their
// shape, colour and place come from photos: the narrow boxes at 881, the row of boxes at 855 and the red line under the cornice at 929 from 2025
// and 2026, the tall script at 919, the arcade at 906, the round pizza sign and the two signs of the hotels at 1006 and 1018 from 2024 and 2025, the arrow at 838
// from 2012. The words are our own, most of them those of the shops below. The walls are where the 2016 federal laser scan has them.
// Estimated: all sizes, judged against storeys and doors in the photos. The arcade is closed and its sign is dark today; here it still flickers.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { frame, Front } from '../../../src/world/front.js';
import { textWidth, written } from '../../../src/world/oldfront.js';
import { bent, channel, edge, GLYPHS, tubes } from '../../../src/world/neon.js';
import { sheetOn, wash } from '../../../src/world/wash.js';

export const at = { x: -60, y: -510, radius: 230 };

// u in metres along the street from Robson towards Drake, v across it: the west side is at about -18, the east side at about +5
const A = [82, -368], D = [-.69702, -.71705], N = [.71705, -.69702], P = (u, v) => [A[0] + D[0] * u + N[0] * v, A[1] + D[1] * u + N[1] * v];
// a wall seen from the street, x to the right from its left end
const west = (u0, u1, v) => frame(P(u1, v), P(u0, v)), east = (u0, u1, v) => frame(P(u0, v), P(u1, v));
// a sign that stands out from a wall at x, from d0 to d1, `thick` across: its two faces, each with x to the right as you read it
function blade(f, x, d0, d1, thick) { const p = (s, d) => f(x + s, 0, d).slice(0, 2), t = thick / 2, l = d1 - d0; return [Object.assign(frame(p(-t, d0), p(-t, d1)), { out: (d) => d - d0, l }), Object.assign(frame(p(t, d1), p(t, d0)), { out: (d) => d1 - d, l })]; }
// a figure on both faces: points [d, z], measured from the wall
const both = (faces, draw) => faces.forEach((g, i) => draw(g, (l) => l.map(([d, z]) => [g.out(d), z]), i));

const black = { c: '#17181b', r: .5, m: .2 }, iron = { c: '#2a2c2f', r: .55, m: .5 }, steel = { c: '#6d7175', r: .45, m: .6 }, white = { c: '#f2f1ec', r: .5, glow: .9 }, cream = { c: '#efe6cf', r: .7 }, red = { c: '#a3131c', r: .5 }, wine = { c: '#571427', r: .5 }, orange = { c: '#d9591f', r: .55 }, gold = { c: '#e9b52a', r: .55 }, navy = { c: '#1d2748', r: .5 }, plum = { c: '#54224f', r: .5 }, ash = { c: '#4a4744', r: .8 }, slate = { c: '#1c2024', r: .85 }, scarlet = { c: '#b30d13', r: .45 }, sky = { c: '#cfe4f2', r: .6 }, field = { c: '#8e1218', r: .5 };
const HOT = '#ff2a22', AMBER = '#ffae2e', PALE = '#fff0d8', ICE = '#7fe3ff', BLUE = '#3f7dff', GREEN = '#46ff9a', EMBER = '#ff6a1f', SUN = '#ffcf2a';

const smooth = (p, n = 6) => new THREE.SplineCurve(p.map(([x, y]) => new THREE.Vector2(x, y))).getPoints((p.length - 1) * n).map((q) => [q.x, q.y]);
const ring = (x, z, r, n = 28, a = 0, b = 2) => Array.from({ length: n + (b - a < 2 ? 1 : 0) }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI; return [x + Math.cos(t) * r, z + Math.sin(t) * r]; });
const oval = (x0, z0, x1, z1) => { const r = (x1 - x0) / 2, x = x0 + r; return [...ring(x, z0 + r, r, 9, 1, 2), ...ring(x, z1 - r, r, 9, 0, 1)]; };

// Handwriting in one line, in units of the height of a small letter: [how far to the next letter, lines]
const HAND = {
  h: [.98, [[[-.2, .18], [.12, .8], [.42, 1.75], [.42, 2.3], [.24, 2.35], [.13, 1.8], [.08, .9], [.06, .02]], [[.07, .3], [.3, .88], [.52, .98], [.6, .7], [.58, .25], [.7, .04], [.92, .2]]]],
  u: [1.06, [[[-.08, .2], [.08, .95], [.06, .4], [.16, .05], [.38, .06], [.58, .45], [.66, .95], [.62, .4], [.7, .06], [.96, .22]]]],
  f: [.74, [[[-.12, .2], [.2, .75], [.5, 1.7], [.5, 2.25], [.32, 2.32], [.2, 1.7], [.14, .4], [.1, -.6], [.2, -.95], [.36, -.7], [.3, .05], [.2, .3], [.42, .3], [.62, .22]]]],
  l: [.6, [[[-.12, .2], [.2, .8], [.44, 1.75], [.42, 2.3], [.25, 2.35], [.15, 1.7], [.13, .5], [.22, .08], [.5, .22]]]],
  e: [.8, [[[-.1, .22], [.2, .4], [.48, .72], [.38, .98], [.16, .85], [.08, .45], [.2, .08], [.45, .04], [.85, .42]]]],
};
function hand(t, x, z, h, lean = .16) { const out = []; for (const c of t) { const [w, l] = HAND[c]; for (const p of l) out.push(smooth(p.map(([a, b]) => [x + (a + b * lean) * h, z + b * h]), 4)); x += w * h; } return out; }

export function build(s) {
  const F = new Front(s), runs = [], sheets = [];
  const line = (f, p, d, look, o) => runs.push({ p: p.map(([x, z]) => f(x, z, d)), r: .024, glow: .24, ...look, ...o });
  // large letters cut from sheet metal, with a tube along their edge: one word from left to right around x, or one letter below the other
  const cut = (f, c, x, z, w, h, { paint, tube, look }) => { const g = GLYPHS.plain[c]; channel(F, f, g, x, z, w, h, 0, .05, paint); if (tube) for (const e of edge(f, g, x, z, w, h, .09, h * .055, { c: tube, r: Math.max(.014, h * .022), glow: h * .24, ...look })) runs.push(e); };
  const across = (f, t, x, z, w, h, o) => { const s = (c) => w * (c === 'I' || c === "'" ? .5 : c === ' ' ? .7 : 1.22), l = [...t].reduce((a, c) => a + s(c), 0); let u = x - l / 2; for (const c of t) { if (c !== ' ') cut(f, c, u + (s(c) - w) / 2, z, w, h, o); u += s(c); } };
  const down = (f, t, x, top, w, h, gap, o) => { let z = top; for (const c of t) { if (c !== ' ') { cut(f, c, x - w / 2, z - h, w, h, o); z -= h + gap; } else z -= h * .45; } };
  const slab = (faces, p, style) => { const g = faces[0]; F.shape(g, p.map(([d, z]) => [g.out(d), z]), -faces.thick, 0, style); const b = faces[1]; const q = THREE.ShapeUtils.triangulateShape(p.map(([x, y]) => new THREE.Vector2(x, y)), []); for (const t of q) { const c = t.map((i) => b(b.out(p[i][0]), p[i][1], 0)), l = t.map((i) => [b.out(p[i][0]), p[i][1]]), turn = (l[1][0] - l[0][0]) * (l[2][1] - l[0][1]) - (l[1][1] - l[0][1]) * (l[2][0] - l[0][0]); F.tri(...(turn > 0 ? c : [c[0], c[2], c[1]]), style); } };
  const sign = (f, x, d0, d1, thick, p, style) => { const g = blade(f, x, d0, d1, thick); g.thick = thick; slab(g, p, style); return g; };
  const arm = (f, x, z, d0, d1, w = .1) => F.block(f, x - w / 2, z, x + w / 2, z + w, d0, d1, iron, { back: false });

  { // 838: a bowling sign over the sidewalk, an arrow that swings back to the door
    const f = east(62.3, 108.7, 6.55), x = 4.2, top = [[.45, 34.05], [3.9, 34.05], [4.35, 35.05], [.0, 35.05]].map(([d, z]) => [d + .4, z]), g = sign(f, x, .3, 5.3, .3, top, plum); arm(f, x, 35.05, 0, 4.9);
    slab(g, [[.5, 33.1], [5.2, 33.1], [5.2, 34.05], [.5, 34.05]], gold); const bow = [[.35, 32.55], [.95, 33.2], [.95, 32.92], [2.4, 32.6], [4, 32.62], [5.2, 32.9], [5.05, 32.25], [3.9, 32.02], [2.3, 32], [.95, 32.3], [.95, 32]]; slab(g, bow, navy);
    both(g, (w, m) => { across(w, "ADMIRAL'S", w.out(2.6), 34.27, .32, .56, { paint: gold, tube: '#ffd890' }); across(w, 'BOWLING + BILLIARDS', w.out(2.87), 33.34, .2, .46, { paint: navy, tube: BLUE }); line(w, m([...bow, bow[0]]), .06, { c: PALE, r: .016, glow: .14, beat: ['chase', .7, 0] });
      for (let i = 0, k = 0; i < 4; i++) for (let j = 0; j <= i; j++, k++) line(w, m(ring(3 + (j - i / 2) * .3, 31.15 + i * .24, .075, 14)), .08, { c: SUN, r: .015, glow: .13, closed: true, beat: ['chase', .5, -i * .25] }); });
    slab(g, [[3, 30.95], [3.75, 32.04], [2.25, 32.04]], navy);
  }
  { // 855: ten boxes in three steps, with a white tube round each, and a small sign that stands out
    const f = west(69.3, 114.7, -17.7), b = 1.28; let x = 9; F.block(f, 7.6, 32.5, 24.6, 36.6, 0, .16, ash, { back: true });
    for (const [t, z] of [['THE', 34.9], ['FIDGET', 34.05], ['ROOM', 33.2]]) { const n = t === 'THE' ? 1 : t.length; F.block(f, x, z, x + n * b, z + b, .16, .3, black, { back: false }); const [h, w, s] = n === 1 ? [.36, .27, .33] : [.72, .56, b]; [...t].forEach((c, i) => channel(F, f, GLYPHS.plain[c], x + (b - t.length / n * s) / 2 + i * s + (s - w) / 2, z + (b - h) / 2, w, h, .3, .34, white));
      line(f, [[x, z], [x + n * b, z], [x + n * b, z + b], [x, z + b]], .34, { c: ICE, r: .035, glow: .3, closed: true }); for (let i = 1; i < n; i++) line(f, [[x + i * b, z], [x + i * b, z + b]], .34, { c: ICE, r: .035, glow: .3 }); x += n * b; }
    const g = sign(f, 2.2, .5, 2.6, .24, [[.5, 35.6], [2.6, 35.6], [2.6, 37.4], [.5, 37.4]], black); arm(f, 2.2, 36.9, 0, .5); arm(f, 2.2, 36, 0, .5);
    both(g, (w) => { ['FID', 'GET', 'ROOM'].forEach((t, i) => across(w, t, 1.05, 36.86 - i * .56, .28, .4, { paint: white })); for (const z of [36.2, 36.78]) F.rect(w, .08, z, 2.02, z + .03, .02, white); });
  }
  { // 881: five dark boxes above each other, a white letter on every side
    const f = west(114.7, 130.3, -17.6), x = 14.2; F.block(f, x - .35, 30.4, x + .35, 43.6, 0, .55, slate, { back: true });
    [...'PERIL'].forEach((c, i) => { const z = 41.4 - i * 2.45, g = sign(f, x, .55, 2.75, .8, [[.55, z], [2.75, z], [2.75, z + 2.1], [.55, z + 2.1]], black); both(g, (w) => { const q = c === 'I' ? .4 : .55; channel(F, w, GLYPHS.plain[c], .55, z + .4, 1.1, 1.3, 0, .1, white); line(w, [[.1, z + .1], [2.1, z + .1], [2.1, z + 2], [.1, z + 2]], .03, { c: HOT, r: .014, glow: q, power: .55, closed: true }); }); });
  }
  { // 919: one word in red handwriting, as high as the house, on a dark ribbed wall
    const f = west(182.3, 189, -18.85), W = f.l, z0 = 31.3, z1 = 38.7; F.block(f, .1, z0, W - .1, z1, .02, .35, slate, { back: true }); for (const [a, b, c, d] of [[.1, z0, .4, z1], [W - .4, z0, W - .1, z1], [.1, z1 - .3, W - .1, z1]]) F.block(f, a, b, c, d, .35, .45, steel, { back: false }); for (let x = .7; x < W - .5; x += .3) F.rect(f, x, z0, x + .05, z1 - .3, .36, black);
    const S = smooth([[2.42, 33.6], [2.95, 35.3], [3.8, 36.9], [4.72, 38.4], [4.62, 39.3], [3.9, 39.35], [2.5, 38.2], [1.35, 36.6], [1.3, 35.2], [2.05, 33.7], [2.3, 32.3], [1.75, 31.62], [.95, 31.75], [.72, 32.5], [1.15, 33.2], [1.75, 33.3]], 6), rest = hand('huffle', 2.5, 32.05, .76);
    // three tubes side by side in the large letter, two in the small ones, on a red ground
    const wide = (p, e) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * e, q[1] + (b[0] - a[0]) / l * e]; }), band = (p, e, d) => { const a = wide(p, e), b = wide(p, -e); for (let i = 0; i < p.length - 1; i++) F.quad(f(...b[i], d), f(...b[i + 1], d), f(...a[i + 1], d), f(...a[i], d), scarlet).quad(f(...b[i + 1], d - .03), f(...b[i], d - .03), f(...a[i], d - .03), f(...a[i + 1], d - .03), scarlet); };
    band(S, .2, .55); for (const e of [-.11, 0, .11]) line(f, wide(S, e), .62, { c: HOT, r: .03, glow: .3, power: 1.2, dyed: true }); for (const p of rest) { band(p, .1, .5); for (const e of [-.045, .045]) line(f, wide(p, e), .57, { c: HOT, r: .024, glow: .26, power: 1.1, dyed: true }); }
    const lamps = []; for (let i = 0; i < S.length; i += 9) lamps.push({ at: f(...S[i], .95), c: HOT, power: .16 }); for (let i = 0; i < 5; i++) lamps.push({ at: f(2.8 + i * .85, 33, .95), c: HOT, power: .16 }); sheets.push([sheetOn(f, .4, z0, W - .4, z1 - .3, .4), 10, 12, lamps]);
  }
  { // 929 to 955: a red line under the cornice of the pale brick block
    const f = west(213.1, 252.1, -19.65); for (let x = .5; x < f.l - 1; x += 4.8) line(f, [[x, 46.2], [Math.min(f.l - .5, x + 4.7), 46.2]], .22, { c: HOT, r: .03, glow: .6 });
    const lamps = []; for (let x = 1; x < f.l; x += 2) lamps.push({ at: f(x, 46.4, .7), c: '#ff4a58', power: .32 }); sheets.push([sheetOn(f, .2, 41, f.l - .2, 46.9, .07), 24, 6, lamps]);
  }
  { // 874: a tall red shield with one letter below the other. The restaurant is gone, the sign stayed
    const f = east(108.7, 123.5, 6.55), x = 6.4, p = [...ring(1.55, 41.5, .95, 10, 0, 1), [.6, 33.6], [1.1, 32.9], [1.55, 32.2], [2, 32.9], [2.5, 33.6]], g = sign(f, x, .6, 2.5, .3, p, field); for (const z of [34.2, 38, 41.4]) arm(f, x, z, 0, .62);
    both(g, (w, m) => { down(w, 'CREPE ESCAPE', .95, 42.05, .5, .58, .11, { paint: cream, tube: '#ff5a4a' }); for (const e of [.1, .2]) line(w, m(p.map(([d, z]) => [1.55 + (d - 1.55) * (1 - e), z + (z > 41 ? -(z - 41) * e * .6 : z < 33.6 ? .1 * e / .1 : 0)])), .06, { c: HOT, r: .018, glow: .18, closed: true }); });
  }
  { // 906: the arcade, a board with a wavy rim on posts over a low house
    const f = east(182.3, 189.6, 5.55), x = 3.6, a = 32.6, b = 35.7, l = 5.6, d0 = .4, wave = []; for (let i = 0; i <= 7; i++) wave.push([d0 + .2 + i * (l - .4) / 7, a + (i % 2 ? .16 : 0)]); for (let i = 1; i < 4; i++) wave.push([d0 + l - (i % 2 ? .05 : .2), a + i * (b - a) / 4]); for (let i = 7; i >= 0; i--) wave.push([d0 + .2 + i * (l - .4) / 7, b - (i % 2 ? .16 : 0)]); for (let i = 3; i > 0; i--) wave.push([d0 + (i % 2 ? .05 : .2), a + i * (b - a) / 4]);
    const g = sign(f, x, d0, d0 + l, .5, [[d0 + .1, a + .1], [d0 + l - .1, a + .1], [d0 + l - .1, b - .1], [d0 + .1, b - .1]], field); F.block(f, x - .12, 30.6, x + .12, 36.6, .1, .34, iron); arm(f, x, 36.3, .3, d0 + l - .6, .12); for (const d of [1.6, 4.6]) F.block(f, x - .03, b - .1, x + .03, 36.3, d, d + .06, iron);
    both(g, (w, m) => { across(w, 'PIXELAND', l / 2, a + 2.08, .5, .68, { paint: sky, tube: BLUE }); across(w, 'ARCADE', l / 2, a + .92, .66, .96, { paint: orange, tube: EMBER }); across(w, 'GAMES - MORE GAMES', l / 2, a + .42, .17, .27, { paint: gold }); line(w, m([...wave, wave[0]]), .06, { c: GREEN, r: .022, glow: .22, beat: ['worn', 1, 0] }); });
    for (let i = 0; i < 12; i++) runs.push({ p: ring(0, 0, .07, 6).map(([u, z]) => f(x + u, a + .04 + z, d0 + .4 + i * .43)), c: PALE, r: .035, glow: .16, closed: true, beat: ['chase', .8, -i / 3] });
  }
  { // 1005, at the corner of Nelson: a round pizza sign whose battery is nearly empty
    const f = west(330.3, 360.1, -19.35), x = 27.6, c = 1.75, z = 31.9, r = 1.25, g = sign(f, x, .5, 3, .4, ring(c, z, r, 26), wine); arm(f, x, z - .5, 0, .62, .2); arm(f, x, z + .4, 0, .62, .2);
    both(g, (w, m) => { const o = w.out(c), arch = (t, h, R, up) => { const W = textWidth(t, h), q = (u, v) => { const k = (u - W / 2) / R * (up ? 1 : -1), e = up ? R + v - h / 2 : R - v + h / 2; return up ? [o + Math.sin(k) * e, z + Math.cos(k) * e] : [o - Math.sin(k) * e, z - Math.cos(k) * e]; }; for (const p of written(t, h)) { const n = bent(p, 1).map(([u, v]) => q(u, v)); for (let i = 0; i < p.length - 1; i++) { const [s0, s1] = [q(...p[i]), q(...p[i + 1])], L = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) || 1, ax = (s1[0] - s0[0]) / L * .03, ay = (s1[1] - s0[1]) / L * .03; F.quad(w(s0[0] - ax + ay, s0[1] - ay - ax, .02), w(s1[0] + ax + ay, s1[1] + ay - ax, .02), w(s1[0] + ax - ay, s1[1] + ay + ax, .02), w(s0[0] - ax - ay, s0[1] - ay + ax, .02), cream); } line(w, n, .07, { c: PALE, r: .012, glow: .1 }); } };
      arch('LOW BATTERY', .27, 1, true); arch('PIZZA', .3, .98, false); F.shape(w, ring(o, z, .7, 22), 0, .03, orange); F.block(w, o - .45, z - .22, o + .37, z + .22, .03, .06, black, { back: false }); F.rect(w, o + .37, z - .09, o + .46, z + .09, .05, black);
      line(w, [[o - .42, z - .19], [o + .34, z - .19], [o + .34, z + .19], [o - .42, z + .19]], .1, { c: PALE, r: .014, glow: .12, closed: true }); line(w, [[o - .32, z - .1], [o - .32, z + .1]], .1, { c: HOT, r: .04, glow: .2, beat: ['blink', .6, 0] }); line(w, ring(o, z, .72, 24), .08, { c: SUN, r: .016, glow: .16, closed: true }); });
    line(blade(f, x, .5, 3, .4)[0], ring(1.25, z, r + .12, 22, .82, 1.95), -.2, { c: AMBER, r: .02, glow: .2 });
  }
  { // 1006: the hotel at the corner of Nelson, white letters down four storeys
    const f = east(330.6, 345.7, 4.25), x = 1.1, g = sign(f, x, .5, 1.9, .3, [[.5, 33.4], [1.9, 33.4], [1.9, 45.2], [.5, 45.2]], black); for (const z of [34.2, 37.8, 41.2, 44.6]) arm(f, x, z, 0, .52);
    for (let u = 1; u < f.l; u += 1.7) { F.block(f, u - .16, 47.75, u + .16, 47.98, -.1, .22, iron); line(f, [[u - .12, 47.86], [u + .12, 47.86]], .26, { c: PALE, r: .07, glow: .75 }); }
    both(g, (w, m) => { down(w, 'BELLHOP', .7, 44.8, .78, 1.14, .42, { paint: cream, tube: PALE }); line(w, m([[.58, 33.5], [1.82, 33.5], [1.82, 45.1], [.58, 45.1]]), .05, { c: PALE, r: .014, glow: .12, power: .6, closed: true }); });
  }
  { // 1018: the hostel. A sun that looks over a cloud, as it does here on most days
    const f = east(345.7, 359.6, 3.95), x = 8.2, z = 40.1, c = 2, g = sign(f, x, .5, 3.5, .3, ring(c, z, 1.45, 28), field); arm(f, x, z - .3, 0, .62, .14); arm(f, x, 35.2, 0, 1.4, .1);
    const lamps = []; for (let i = 0; i < 9; i++) lamps.push({ at: f(x, 31.8 + i * 1.1, 1), c: HOT, power: .24 }); sheets.push([sheetOn(f, .15, 30.6, f.l - .15, 41.2, .06), 18, 14, lamps]);
    slab(g, oval(1.42, 31.6, 2.58, 38.8), red); both(g, (w, m) => { const o = w.out(c), T = (l) => l.map(([a, b]) => [o + a, z + b]); F.shape(w, ring(o, z + .1, .74, 20), 0, .04, gold); F.shape(w, T([[-1.05, -.6], [1.05, -.6], [1.2, -.36], [1, -.1], [.68, -.08], [.5, .16], [.12, .2], [-.14, -.02], [-.5, .08], [-.8, -.1], [-1.15, -.3]]), .04, .1, sky);
      line(w, T(ring(0, .1, .76, 20, .02, 1.02)), .1, { c: SUN, r: .024, glow: .26 }); for (let i = 0; i < 9; i++) { const t = (.02 + i / 8) * Math.PI; line(w, T([[Math.cos(t) * .9, .1 + Math.sin(t) * .9], [Math.cos(t) * 1.16, .1 + Math.sin(t) * 1.16]]), .1, { c: SUN, r: .022, glow: .22, beat: ['chase', .5, -i / 9] }); }
      line(w, T(smooth([[-1.05, -.6], [1.05, -.6], [1.2, -.36], [1, -.1], [.68, -.08], [.5, .16], [.12, .2], [-.14, -.02], [-.5, .08], [-.8, -.1], [-1.15, -.3], [-1.05, -.6]], 2)), .16, { c: ICE, r: .02, glow: .2 }); line(w, T(ring(0, 0, 1.38, 30)), .06, { c: HOT, r: .024, glow: .26, closed: true });
      down(w, 'SOME SUN', o, 38.3, .52, .66, .2, { paint: cream, tube: SUN }); line(w, m(oval(1.5, 31.68, 2.5, 38.72)), .06, { c: HOT, r: .018, glow: .2, closed: true }); });
  }
  F.done(); tubes(s, runs); wash(s, sheets, { veil: .6 });
}
