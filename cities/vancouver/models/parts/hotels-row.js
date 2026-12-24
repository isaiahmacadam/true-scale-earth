// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The storeys above the shops of three hotels on Granville Street, all built in 1910 by the architects Parr & Fee: 1018, 1046 and 1060.
// White glazed brick, five wide windows on every floor, and under the roof a heavy cornice of sheet metal on scroll brackets, different on each of them.
// Measured: every window, ledge, bracket and cornice on the street, on photos of 2010 together with the laser scan of 2016, which also gave the roofs, side walls and light wells.
// The colours are those of 2018 to 2026. Painted words: their place and lettering as in the photos, the names are our own.
// Estimated: the depth of the mouldings, curtains and open windows, the walls to the lane.
// Source: open photos and the laser scan of 2016, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { roll } from '../../../../src/world/classical.js';
import { rnd } from '../../../../src/world/front.js';
import { NO, black, body, brown, caps, chicago, coal, cream, front, glass, glazed, loaf, make, moss, navy, north, pt, red, brick, sill, sooty, south, well, white, words, yellow } from './hotels-parts.js';

const main = front(), bays = (l) => l.map(([a, b]) => (a + b) / 2);
// the wall of one front with its windows: xs [left, right] of each column, rows [sill, head] from the bottom up
function storeys(F, x0, x1, z0, z1, xs, rows, { wall, frame, ledge = frame, id, lit = .3, open = 0, deep = .22, side = wall }) {
  const w = xs.reduce((n, [a, b]) => n + b - a, 0) / xs.length, m = bays(xs); F.grid(main, x0, x1, z0, z1, m, rows, { wall, panes: [null, null], w, deep, sill: side });
  m.forEach((u, i) => rows.forEach(([a, b], k) => { const o = [u - w / 2, a, u + w / 2, b], q = rnd(id, i, k, 8); glass(F, main, o[0], a, o[2], b, -deep, lit, id, i, k); chicago(F, main, o, -deep, frame, { open: q < open ? (q < open / 2 ? 1 : -1) * (.35 + q * 2) : 0 }); if (!F.far) F.block(main, o[0] - .1, a - .1, o[2] + .1, a, 0, .09, ledge, NO); }));
}

// ---- 1018: dark tapered pilasters that carry the cornice, three broad blocks between two of them
const G = { x: [15.24, 30.48], xs: [[16.05, 18.23], [18.99, 21.18], [21.93, 24.1], [24.85, 26.97], [27.7, 29.78]], rows: [[31.52, 33.4], [34.57, 36.43], [37.55, 39.41]], posts: [15.79, 18.61, 21.555, 24.475, 27.335, 30.05] };
function hostel(F, s) {
  const f = main, [a, b] = G.x; storeys(F, a, b, 31.24, 40.55, G.xs, G.rows, { wall: glazed, frame: navy, id: 18 }); F.block(f, a, 31.24, b, 31.46, 0, .16, navy, NO);
  F.rect(f, a, 40.5, b, 41.9, .04, navy); if (F.far) { loaf(F, f, a, b, [[0, 41.6], [1.1, 41.7], [1.45, 42.35], [0, 42.42]], navy); for (const x of G.posts) F.quad(f(x - .32, 39.32, .25), f(x + .32, 39.32, .25), f(x + .35, 41.85, .8), f(x - .35, 41.85, .8), navy); }
  else {
    loaf(F, f, a, b, [[.04, 40.5], [.12, 40.5], [.14, 40.6], [.07, 40.66], [.04, 40.66]], navy); loaf(F, f, a, b, [[.04, 41.16], [.09, 41.18], [.12, 41.28], [.22, 41.34], [.26, 41.44], [.04, 41.46]], navy);
    loaf(F, f, a, b, [[0, 41.84], [1.16, 41.84], [1.16, 41.9], [1.22, 41.9], [1.22, 42.08], [1.28, 42.1], [1.36, 42.2], [1.45, 42.27], [1.45, 42.35], [0, 42.43]], navy);
    G.posts.forEach((x, i) => { const w0 = .315, w1 = .345, z0 = 39.32, z1 = 41.28, n = i === 0 || i === 5; F.quad(f(x - w0, z0, .25), f(x + w0, z0, .25), f(x + w1, z1, .5), f(x - w1, z1, .5), navy).quad(f(x - w0, z0, 0), f(x + w0, z0, 0), f(x + w0, z0, .25), f(x - w0, z0, .25), navy).quad(f(x - w0, z0, 0), f(x - w0, z0, .25), f(x - w1, z1, .5), f(x - w1, z1, 0), navy).quad(f(x + w0, z0, .25), f(x + w0, z0, 0), f(x + w1, z1, 0), f(x + w1, z1, .5), navy);
      F.block(f, x - .4, z1, x + .4, z1 + .1, 0, .58, navy, NO); loaf(F, f, x - .3, x + .3, [[0, 41.38], [.5, 41.38], [.62, 41.5], [.78, 41.58], [.96, 41.6], [1.06, 41.66], [1.08, 41.74], [1.02, 41.83], [0, 41.85]], navy); if (n) F.block(f, x - .16, 31.46, x + .16, z0, 0, .09, navy, NO);
      F.fine(() => { const q = (u, z, d) => { const t = (z - z0) / (z1 - z0); return f(x + u, z, .25 + .25 * t + d); }; for (const [p, y, r, v] of [[-.26, z0 + .14, -.2, z1 - .14], [.2, z0 + .14, .26, z1 - .14], [-.2, z0 + .14, .2, z0 + .2], [-.2, z1 - .2, .2, z1 - .14]]) F.block(q, p, y, r, v, 0, .035, navy, NO); for (const e of [-1, 1]) roll(F, e > 0 ? south(x + .3) : north(x - .3), e * -.9, 41.7, .12, 0, .04, navy, e, { back: false, n: 10 }); });
      if (i < 5) { const y = G.posts[i + 1], m = (x + y) / 2; for (const k of [-.72, 0, .72]) { loaf(F, f, m + k - .27, m + k + .27, [[.04, 41.5], [1.02, 41.54], [1.02, 41.62], [1.1, 41.66], [1.1, 41.84], [.04, 41.84]], navy); } F.fine(() => { for (const k of [-.72, 0, .72]) F.block(f, m + k - .2, 41.68, m + k + .2, 41.8, 1.1, 1.13, navy, NO); F.block(f, x + .42, 40.76, y - .42, 41.08, .04, .07, navy, NO); }); } });
  }
  // the wall behind it, and the painted advertisement on its south side
  body(F, s, { x0: a, x1: b, crest: [[0, 42.4], [11.4, 42.0], [11.4, 41.4], [26.6, 40.9], [26.6, 41.05], [36.6, 40.8]], roofs: [[42.15, 41.65], [41.1, 40.6], [40.75, 40.5]], sides: [well, coal], inside: well, back: brick, low: 31.9, foot: 23.5, rows: G.rows, id: 118 });
  F.fine(() => { const w = south(b), c = 6.1, z = 38.6, disc = (r0, r1, st, n = 36) => { for (let i = 0; i < n; i++) { const P = (r, k) => w(c + Math.cos(k / n * Math.PI * 2) * r, z + Math.sin(k / n * Math.PI * 2) * r, .012); if (r0) F.quad(P(r0, i), P(r1, i), P(r1, i + 1), P(r0, i + 1), st); else F.tri(P(0, 0), P(r1, i), P(r1, i + 1), st); } }; 'BACKPACKERS'.split('').forEach((t, i) => caps(F, w, t, 1.35, 40.95 - i * .62, .47, .004, white, { w: .72, deep: .008 })); disc(2, 2.1, white); disc(1.42, 2, red); disc(0, 1.42, white); sun(F, w, c, z, 1.2, .062); arcWords(F, w, 'SOME SUN', c, z, 1.71, .36, .062, white); arcWords(F, w, 'GOOD BEDS', c, z, 1.71, .3, .062, white, false); });
}
export const gold = { c: '#d08a1e', r: .6 }, ember = { c: '#b8451c', r: .6 };
// a sun with twelve bent flames and a calm face
export function sun(F, f, x, z, r, d) {
  const p = (a, k) => [x + Math.cos(a) * r * k, z + Math.sin(a) * r * k], n = 12; F.shape(f, Array.from({ length: n * 4 }, (_, i) => { const k = i % 4, a = (i - (k === 2 ? .2 : 0)) / (n * 4) * Math.PI * 2; return p(a + (k === 2 ? .1 : 0), [.66, .74, 1, .7][k]); }), 0, d, gold); F.shape(f, Array.from({ length: 24 }, (_, i) => p(i / 12 * Math.PI, .56)), 0, d + .012, ember); F.shape(f, Array.from({ length: 24 }, (_, i) => p(i / 12 * Math.PI, .5)), 0, d + .024, gold);
  for (const e of [-1, 1]) F.block(f, x + e * r * .2 - r * .07, z + r * .1, x + e * r * .2 + r * .07, z + r * .15, 0, d + .036, ember, NO); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.2 + i * .1), b = a + Math.PI * .1; F.quad(f(...p(a, .3), d + .036), f(...p(b, .3), d + .036), f(...p(b, .24), d + .036), f(...p(a, .24), d + .036), ember); }
}
// words on a circle: over the top, or along the foot with `up` false
export function arcWords(F, f, t, x, z, r, h, d, st, up = true) { const step = h * .92 / r, n = t.length; for (let i = 0; i < n; i++) { if (t[i] === ' ') continue; const a = (i - (n - 1) / 2) * step * (up ? -1 : 1) + (up ? Math.PI / 2 : -Math.PI / 2), [c, s] = up ? [Math.sin(a), -Math.cos(a)] : [-Math.sin(a), Math.cos(a)], o = [x + Math.cos(a) * r, z + Math.sin(a) * r]; words(F, (u, v, e) => f(o[0] + u * c - (v - h / 2) * s, o[1] + u * s + (v - h / 2) * c, e), t[i], 0, 0, h, d, st, 1.7); } }

// ---- 1046: the richest cornice of the four, on great scrolls with spirals on both sides
const R = { x: [53.34, 68.58], xs: [[54.04, 56.19], [56.92, 59.1], [59.88, 62.04], [62.7, 64.88], [65.65, 67.86]], rows: [[30.5, 32.28], [33.62, 35.48], [36.77, 38.62], [39.86, 41.72]], posts: [53.66, 56.55, 59.49, 62.37, 65.26, 68.24] };
function scroll(F, f, x, w, st) {      // a great scroll bracket seen from its side: a hanging leaf, a neck, and a volute under the cornice
  const a = x - w / 2, b = x + w / 2; if (F.far) return loaf(F, f, a, b, [[0, 41.87], [.3, 41.95], [.34, 42.8], [1.25, 43.5], [1.2, 44.08], [0, 44.08]], st);
  loaf(F, f, a, b, [[0, 42.36], [.3, 42.36], [.36, 42.44], [.34, 42.6], [.3, 42.76], [.32, 42.95], [.42, 43.12], [.62, 43.22], [.8, 43.3], [1.0, 43.42], [1.2, 43.96], [1.2, 44.08], [0, 44.08]], st); F.block(f, a - .05, 43.98, b + .05, 44.09, 0, 1.3, st, NO).block(f, a - .04, 42.28, b + .04, 42.38, 0, .36, st, NO); loaf(F, f, a + .04, b - .04, [[0, 41.87], [.16, 41.87], [.28, 41.97], [.31, 42.1], [.25, 42.22], [.27, 42.3], [0, 42.3]], st);
  for (const e of [-1, 1]) { const g = e > 0 ? south(b) : north(a), u = (d) => -e * d; roll(F, g, u(.92), 43.66, .32, -w / 2, .05, st, e, { back: false, turns: 2.2, n: 16 }); roll(F, g, u(.2), 42.62, .15, -w / 2, .035, st, -e, { back: false, turns: 1.5, n: 10 }); }
  F.fine(() => { for (const k of [-.13, 0, .13]) loaf(F, f, x + k - .025, x + k + .025, [[.33, 42.6], [.36, 42.6], [.35, 42.95], [.46, 43.1], [.66, 43.2], [.66, 43.18], [.4, 43.1], [.3, 42.9]], st); });
}
function rigel(F, s) {
  const f = main, [a, b] = R.x; storeys(F, a, b, 30.45, 42.4, R.xs, R.rows, { wall: cream, frame: black, id: 46, open: .16 }); F.rect(f, a, 42.4, b, 44.1, .02, cream); for (const x of R.posts) scroll(F, f, x, .42, black);
  loaf(F, f, a - .3, b + .3, F.far ? [[-.35, 44.07], [1.35, 44.07], [1.65, 44.62], [-.35, 44.7]] : [[-.35, 44.07], [1.32, 44.07], [1.32, 44.13], [1.38, 44.13], [1.38, 44.3], [1.42, 44.33], [1.5, 44.42], [1.62, 44.5], [1.65, 44.56], [1.65, 44.65], [-.35, 44.72]], black, { back: true });
  if (!F.far) { loaf(F, f, a, b, [[.02, 42.38], [.1, 42.4], [.14, 42.5], [.06, 42.56], [.02, 42.56]], black); loaf(F, f, a, b, [[.02, 43.06], [.07, 43.08], [.1, 43.16], [.2, 43.22], [.24, 43.34], [.02, 43.36]], black); for (let i = 0; i < 5; i++) { const m = (R.posts[i] + R.posts[i + 1]) / 2; for (const k of [-.72, 0, .72]) loaf(F, f, m + k - .14, m + k + .14, [[.02, 43.4], [.3, 43.42], [.38, 43.5], [.42, 43.62], [.56, 43.7], [.86, 43.72], [1.02, 43.78], [1.08, 43.9], [1.04, 44.07], [.02, 44.07]], black); F.fine(() => F.block(f, R.posts[i] + .3, 42.66, R.posts[i + 1] - .3, 42.98, .02, .06, white, NO)); } }
  body(F, s, { x0: a, x1: b, crest: [[0, 44.62], [2.9, 44.6], [5.6, 43.72], [11.4, 43.4], [11.4, 42.4], [26.6, 41.2], [26.6, 40.95], [36.6, 40.75]], roofs: [[43.1, 42.75], [41.9, 40.7], [40.45, 40.1]], sides: [red, red], inside: well, back: red, low: 31.3, foot: 23.5, rows: R.rows, id: 146 });
  // painted names: two lines on the side towards the bridge of streets, an L on the other
  const n = north(a), q = south(b), d = .012; F.block(n, -6.35, 37.3, -.02, 43.35, 0, d, coal, NO).block(q, .5, 41.1, 4.75, 42.55, 0, d, coal, NO).block(q, .5, 36.2, 1.45, 41.1, 0, d, coal, NO); if (F.far) return; const put = (g, t, u, v, z, h) => { const n = [...t].reduce((q, c) => q + (c === 'I' ? .5 : 1), 0), w = (v - u) / (n + (t.length - 1) * .17); caps(F, g, t, (u + v) / 2, z, h, d, white, { w: w / h, gap: w / h * .17, deep: .012 }); };
  put(n, 'HOTEL', -6.0, -.5, 40.75, 2.05); put(n, 'RIGEL', -6.0, -.5, 37.75, 2.05); put(q, 'RIGEL', .72, 4.5, 41.33, 1); 'HOTEL'.split('').forEach((t, i) => put(q, t, .72, 1.24, 40.25 - i * .97, .74));
}

// ---- 1060: the plainest, dark brown sheet metal, and most of its old wooden windows still swing
const V = { x: [83.82, 99.06], xs: [[84.64, 86.73], [87.49, 89.6], [90.4, 92.49], [93.26, 95.38], [96.14, 98.27]], rows: [[31.03, 32.83], [33.92, 35.83], [36.94, 38.87], [39.85, 41.79]], posts: [84.1, 87.11, 90, 92.875, 95.76, 98.78] };
function vague(F, s) {
  const f = main, [a, b] = V.x; storeys(F, a, b, 30.95, 42.66, V.xs, V.rows, { wall: moss, frame: brown, id: 60, open: .3 }); F.rect(f, a, 42.64, b, 43.05, .06, brown);
  loaf(F, f, a - .06, b + .06, F.far ? [[-.3, 42.98], [1.02, 42.98], [1.3, 43.6], [-.3, 43.7]] : [[-.3, 42.98], [1, 42.98], [1, 43.04], [1.06, 43.04], [1.06, 43.26], [1.12, 43.3], [1.2, 43.42], [1.3, 43.5], [1.3, 43.62], [-.3, 43.72]], brown, { back: true }); if (!F.far) loaf(F, f, a, b, [[.02, 42.6], [.1, 42.62], [.13, 42.7], [.06, 42.74]], brown);
  V.posts.forEach((x, i) => { const w = i % 5 ? .23 : .17; loaf(F, f, x - w, x + w, F.far ? [[0, 41.5], [.7, 42.5], [.7, 42.98], [0, 42.98]] : [[0, 41.5], [.12, 41.5], [.2, 41.58], [.22, 41.72], [.16, 41.82], [.2, 41.95], [.34, 42.1], [.5, 42.18], [.62, 42.32], [.66, 42.5], [.62, 42.66], [.72, 42.74], [.72, 42.98], [0, 42.98]], brown); if (F.far) return; for (const e of [-1, 1]) roll(F, e > 0 ? south(x + w) : north(x - w), -e * .42, 42.42, .17, 0, .035, brown, e, { back: false, turns: 1.6, n: 10 }); if (i < 5) for (const k of [.18, .39, .61, .82]) { const m = x + (V.posts[i + 1] - x) * k; loaf(F, f, m - .13, m + .13, [[.06, 42.74], [.8, 42.78], [.86, 42.84], [.86, 42.98], [.06, 42.98]], brown); } });
  body(F, s, { x0: a, x1: b, crest: [[0, 43.5], [3, 43.45], [3, 43.05], [8, 42.85], [11.4, 42.7], [11.4, 42.4], [15, 42.3], [15, 41.95], [26.6, 41.6], [26.6, 41.4], [31, 41.3], [31, 40.95], [36.6, 40.85]], roofs: [[43.1, 42.4], [42.0, 41.2], [41.05, 40.55]], sides: [red, sooty], inside: yellow, back: brick, low: 31.0, foot: 23.5, rows: V.rows, id: 160 });
  const w = south(b); F.rect(w, 0, 41.5, 11.4, 42.7, .012, coal).rect(w, 0, 29, 11.4, 34.4, .012, brick); if (!F.far) F.rect(w, 0, 42.7, 3, 43.46, .012, coal).rect(w, 3, 42.7, 8, 42.86, .012, coal);
}
export const base = (s) => { for (const [x0, x1, z] of [[...G.x, 42], [...R.x, 44], [...V.x, 43]]) s.solid([[x0, 0], [x0, -36.6], [x1, -36.6], [x1, 0]].map((p) => pt(...p)), z); };
export const parts = [[G, hostel], [R, rigel], [V, vague]].map(([o, draw]) => make([...pt((o.x[0] + o.x[1]) / 2, -14), 36], 24, draw));
