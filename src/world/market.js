// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Shop streets with round awnings and goods on the sidewalk, as in Vancouver's Chinatown, and banks with giant columns. Adds its words to
// oldfront.js; docs/OLD-STREETS.md lists them.
// 3D made with: Claude Opus 5.6
import { EXTRA, st } from './oldfront.js';
import { rnd } from './front.js';
import { hand, write as words } from './oldshops.js';

const HANDS = ['bold', 'heavy', 'black', 'serif', 'narrow'];      // plain lettering that reads from across the street

const cloth = (c) => st(c, { r: .95 }), WOOD = st('#8a6b48', { r: .95 }), RED = st('#8f2a22', { r: .8 }), GREEN = st('#2d5c43', { r: .8 }), STEEL = st('#5f6566', { r: .5, m: .4 }), CRATE = ['#d9d4c6', '#b9a27a', '#3f6f8a', '#c7c2b2'].map((c) => cloth(c));
const FRESH = ['#4f7032', '#6d8440', '#b8652c', '#9c372c', '#c4a044', '#5f7a48', '#6d4060', '#c4bb98'].map((c) => cloth(c)), DRY = ['#b98d56', '#8a5a34', '#d6bd8a', '#6b4a36', '#c9a26a', '#a8482f', '#cbb79b'].map((c) => cloth(c)), CARD = ['#f4e23c', '#f06aa8', '#8fe05a', '#ffffff', '#ff9a3c'].map((c) => st(c, { r: .8, glow: .05 }));

// L.tub: one entry for each shop from left to right. { c: colour of the round awning, or none, t: words on it, ink: their colour,
// s: colour of the loose cloth below, box: a flat board instead, in this colour, p: share of the width, goods: 1 fresh, 2 dried }
const OUT = 1.15, FAR = 1.95, SHAPE = [[0, 1], [.62, .9], [.78, .76], [.9, .55], [.97, .3], [1, 0]];      // side view of a round awning: how high, how far out
EXTRA.tub = (F, D, f, u0, u1, z, g, L, id) => {
  const all = L.tub.reduce((n, q) => n + (q.p || 1), 0); let u = u0 + .06;
  L.tub.forEach((q, i) => {
    const w = (u1 - u0 - .12) * (q.p || 1) / all, a = u + .03, c = u + w - .03, m = (a + c) / 2, top = g + (L.n ? .3 : .05), H = Math.min(1.5, Math.max(.75, top - z - 2.75)), low = top - H, S = D ? SHAPE : [SHAPE[0], SHAPE[1], SHAPE[5]], n = S.length - 1; u += w;
    const write = (map, y, h, d) => { if (D && q.t) words(D, [map(a + .2, y - h / 2, d), map(c - .2, y - h / 2, d), map(c - .2, y + h / 2, d), map(a + .2, y + h / 2, d)], hand(q.t, 'other').say, q.ink || '#f3e6c8', { font: HANDS[Math.floor(rnd(id, i, 91) * HANDS.length)], lit: 1, type: 'grocery' }); };
    if (q.c) {
      const A = cloth(q.c), P = (k) => [low + H * S[k][0], .1 + OUT * S[k][1]], out = (y) => .1 + OUT * (1 - (y - low) / H / SHAPE[1][0] * (1 - SHAPE[1][1]));      // the words stand on the lower part, which is flat
      F.rect(f, a, low - .05, c, low + .12, OUT + .1, A);
      for (let k = 0; k < n; k++) { const [y, d] = P(k), [t, e] = P(k + 1); F.quad(f(a, y, d), f(c, y, d), f(c, t, e), f(a, t, e), A).tri(f(a, low, .08), f(a, y, d), f(a, t, e), A).tri(f(c, low, .08), f(c, t, e), f(c, y, d), A); }
      F.quad(f(a, low, OUT + .1), f(a, low, .08), f(c, low, .08), f(c, low, OUT + .1), A); write((x, y, d) => f(x, y, out(y) + d), low + H * .32, Math.min(.62, H * .42), .025);
    } else if (q.box) { const B = st(q.box, { r: .5, glow: .06 }); F.block(f, a, low + .1, c, top, .06, .32, B, { ends: true, under: true }); write(f, (low + .1 + top) / 2, Math.min(.6, H * .5), .34); }
    if (q.s) {
      const S = cloth(q.s), y = low + (q.c ? 0 : .08), d = q.c ? OUT + .1 : .1, e = y - (FAR - d) * .42; F.quad(f(a, e, FAR), f(c, e, FAR), f(c, y, d), f(a, y, d), S).quad(f(a, y - .02, d), f(c, y - .02, d), f(c, e - .02, FAR), f(a, e - .02, FAR), S).rect(f, a, e - .2, c, e, FAR, S).rect((x, h, o) => f(-x, h, -o), -c, e - .2, -a, e, -FAR + .02, S);
      if (D) for (const x of [a + .06, c - .06]) D.quad(f(x - .015, y - .7, .1), f(x + .015, y - .7, .1), f(x + .015, e - .05, FAR - .05), f(x - .015, e - .05, FAR - .05), STEEL);
    }
    if (q.goods && D) stall(D, f, a + .15, c - .15, z, q.goods, L, id * 31 + i);
  });
};

// Two steps of crates in front of the window, on a painted table, with a gap to walk in, and price cards.
function stall(D, f, a, c, z, kind, L, id) {
  const gap = c - a > 3.4 ? 1.3 : 1, side = rnd(id, 1) < .5, parts = c - a > 3.4 ? [[a, (a + c - gap) / 2], [(a + c + gap) / 2, c]] : side ? [[a + gap, c]] : [[a, c - gap]], paint = [RED, GREEN, WOOD][Math.floor(rnd(id, 2) * 3)], G = kind > 1 ? DRY : FRESH;
  for (const [x0, x1] of parts) {
    if (x1 - x0 < .7) continue; const foot = L.fall ? Math.min(z, L.fall((x0 + x1) / 2)) - .16 : z - .16, n = Math.max(1, Math.round((x1 - x0) / .48)), w = (x1 - x0) / n;
    for (const [h, d0, d1] of [[.86, .3, .78], [.62, .78, 1.28]]) {
      D.block(f, x0, foot + h - .1, x1, foot + h, d0, d1, paint, { ends: true, under: true }); for (const x of [x0 + .04, x1 - .04]) D.block(f, x - .035, foot, x + .035, foot + h - .1, d1 - .09, d1 - .02, paint, { ends: true });
      for (let i = 0; i < n; i++) { const x = x0 + i * w, r = (k) => rnd(id, i, Math.round(h * 100), k), y = foot + h, t = .13 + r(3) * .06, C = CRATE[Math.floor(r(4) * 4)], food = G[Math.floor(r(5) * G.length)]; D.block(f, x + .02, y, x + w - .02, y + t, d0 + .03, d1 - .03, C, { ends: true }); D.block(f, x + .05, y + t, x + w - .05, y + t + .06 + r(6) * .07, d0 + .07, d1 - .07, food, { ends: true }); if (r(7) < .6) D.rect(f, x + w * .3, y + t + .1, x + w * .3 + .16, y + t + .3, d0 + .12, CARD[Math.floor(r(8) * CARD.length)]); }
    }
  }
}

// b.giant = [wall, radius, [where along it, ...], foot, top, 1 for one beam above them all, otherwise one for each pair]: round stone
// columns through several floors
EXTRA.giant = (F, D, wall, b) => {
  const [w, r, at, y0, y1] = b.giant, f = wall(w), L = [].concat(b.l)[0], S = st(L.t, { r: .85 }), J = st(L.c, { r: .9 }), n = F.far ? 6 : 14, o = .3, drums = F.far ? 1 : Math.round((y1 - y0 - 1.6) / .62), z = b.z[1], P = (u, k, R, y) => { const t = k / n * Math.PI * 1.5 - Math.PI / 4; return f(u - Math.cos(t) * R, y, o + Math.sin(t) * R); };
  const pipe = (u, a, c, R, style) => { for (let k = 0; k < n; k++) F.quad(P(u, k, R, a), P(u, k + 1, R, a), P(u, k + 1, R, c), P(u, k, R, c), style); };
  for (const u of at) {
    const a = z + y0 + .7, c = z + y1 - .75, h = (c - a) / drums; for (let k = 0; k < drums; k++) { pipe(u, a + k * h, a + (k + 1) * h - (F.far ? 0 : .07), r, S); if (!F.far) pipe(u, a + (k + 1) * h - .07, a + (k + 1) * h, r - .06, J); }
    F.block(f, u - r - .16, b.z[0] - .4, u + r + .16, z + y0 + .45, 0, o + r + .16, S, { ends: true }).block(f, u - r - .08, z + y0 + .45, u + r + .08, z + y0 + .7, 0, o + r + .08, S, { ends: true }).block(f, u - r - .06, c, u + r + .06, c + .3, 0, o + r + .06, S, { ends: true, under: true }).block(f, u - r - .2, c + .3, u + r + .2, z + y1, 0, o + r + .2, S, { ends: true, under: true });
  }
  for (let i = 0, step = b.giant[5] ? at.length - 1 : 1; i + step < at.length; i += step + 1) F.block(f, Math.max(.02, at[i] - r - .25), z + y1, Math.min(f.l - .02, at[i + step] + r + .25), z + y1 + 1.15, 0, o + r + .12, S, { ends: true, under: true });
};
