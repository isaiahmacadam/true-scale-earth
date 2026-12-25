// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Streets that have seen better days: how closed shops look, tags on blind walls, and what lies on the sidewalk. Adds its words to
// oldfront.js; docs/OLD-STREETS.md lists them. It shows a place as it is, with the belongings of people who live there. No person,
// no drug use and no crime is part of it, and nothing here can be broken, taken or kicked over.
// 3D made with: Claude Opus 5.6
import { EXTRA, WAYS, shopBays, shopOf, doorAt, st } from './oldfront.js';
import { rnd } from './front.js';
import { LEFT } from './left.js';

const one = (list, ...id) => list[Math.floor(rnd(...id) * list.length)], all = (o, ...c) => c.map((q) => st(q, o));
const STEEL = all({ r: .6, m: .25 }, '#8b8f90', '#7d8283', '#9a9a94', '#6f777b'), RIB = st('#5f6566', { r: .6, m: .3 }), GRILLE = st('#3a3f41', { r: .5, m: .5 }), WOOD = all({ r: .95 }, '#a08c69', '#8f7b5b', '#ab9a7a', '#847055', '#66757c', '#77746c'), WASH = st('#c9cbc4', { r: .8 });
const POSTER = all({ r: .9 }, '#d9d3c4', '#c7b04a', '#b0503f', '#4b6f86', '#c5cfcb', '#7a5a86', '#d8a88a'), INK = all({ r: .7 }, '#17181a', '#1b2a52', '#d8dcdc', '#7a2130', '#28513b', '#b9bec0');

// A tag: one line that loops along, thick and thin. It spells nothing.
export function tag(D, f, u, z, w, h, d, style, id) {
  const n = h > .8 ? 54 : 30, k = 2.5 + Math.floor(rnd(id, 31) * 5), p = rnd(id, 32) * 6, wide = .05 + rnd(id, 33) * .13, slant = (rnd(id, 34) - .4) * .5 * h, P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = t * k * Math.PI * 2 + p; const v = Math.sin(a) * (.3 + .2 * Math.sin(t * 9 + p)); return [u + w * (.09 + t * .82 + Math.cos(a) * wide) + slant * v, z + h * (.5 + v)]; });
  for (let i = 0; i < n; i++) { const a = [...P[i]], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = h * (.035 + .03 * Math.abs(Math.sin(i * .7 + p))), x = -(b[1] - a[1]) / l * q, y = (b[0] - a[0]) / l * q, e = .45 * q / l; a[0] -= (b[0] - a[0]) * e; a[1] -= (b[1] - a[1]) * e; D.quad(f(a[0] - x, a[1] - y, d), f(b[0] - x, b[1] - y, d), f(b[0] + x, b[1] + y, d), f(a[0] + x, a[1] + y, d), style); }
}

// L.shut: one letter for each shop window, from left to right, then again from the start. o open, r shutter down, t the same with a
// tag, h shutter halfway, g folding grille, w boarded up with old posters, p glass painted over. An open shop keeps the window with its
// door free: on some streets most shops are open and still have half of their front behind steel.
EXTRA.shut = (F, D, s, f, u0, u1, lo, z, top, L, id) => {
  const { n, pw, b, sign } = shopBays(L, u0, u1, top), hi = sign - .06, d = .1;
  for (let i = 0; i < n; i++) {
    const how = L.shut[i % L.shut.length], a = u0 + i * b + pw, c = a + b - pw, q = Math.abs(id) * 16 + i, U = L.shops && shopOf(L, i, n, id); if (how === 'o' || U && U.is !== 'vacant' && doorAt(i - U.i, U.n, id + U.k)) continue;
    if (how === 'g') { if (D) { const h = hi - z, w = c - a, m = Math.max(4, Math.round(w / .27)), g = w / m, r = Math.max(3, Math.round(h / .46)), v = h / r; for (let x = 0; x < m; x++) for (let y = 0; y < r; y++) { const t = .012, p = a + x * g, e = z + y * v, up = (x + y) % 2; D.quad(f(p, e + (up ? v : 0) - t * 1.6, d - .02), f(p + g, e + (up ? 0 : v) - t * 1.6, d - .02), f(p + g, e + (up ? 0 : v) + t * 1.6, d - .02), f(p, e + (up ? v : 0) + t * 1.6, d - .02), GRILLE); } for (let x = 0; x <= m; x += 2) D.rect(f, Math.max(a, a + x * g - .015), z + .03, Math.min(c, a + x * g + .015), hi, d, GRILLE); D.block(f, a, hi - .1, c, hi, 0, d + .02, GRILLE); } continue; }
    if (how === 'p') { F.rect(f, a, z + .5, c, sign - .8, D ? -.02 : d, WASH); continue; }
    if (how === 'w') {
      const m = Math.max(1, Math.round((c - a) / 1.22)), w = (c - a) / m; F.block(f, a, lo - .3, c, hi, 0, d, one(WOOD, q, 1)); if (!D) continue;
      for (let k = 0; k < m; k++) { D.rect(f, a + k * w + .015, z + .03, a + (k + 1) * w - .015, z + 2.42, d + .05, one(WOOD, q, k, 2)); for (let j = 0; j < 3; j++) { const x = a + k * w + .08 + rnd(q, k, j, 3) * (w - .62), y = z + .75 + j * .5 + rnd(q, k, j, 4) * .2, e = .3 + rnd(q, k, j, 5) * .18; if (rnd(q, k, j, 6) < .75) D.rect(f, x, y, x + e, y + e * 1.35, d + .1 + j * .015, one(POSTER, q, k, j)); } }
      if (!L.sprayed && rnd(q, 8) < .5) tag(D, f, a + .3, z + 1.2, (c - a) * .7, .9, d + .16, one(INK, q, 9), q); continue;
    }
    const from = how === 'h' ? z + 1.5 + rnd(q, 7) * .5 : lo - .3, skin = one(STEEL, q); F.block(f, a, from, c, hi, 0, d, skin); F.block(f, a, hi - .36, c, hi, d, d + .16, skin); if (!D) continue;
    for (let y = Math.max(from, z) + .1; y < hi - .4; y += .3) D.rect(f, a, y, c, y + .03, d + .015, RIB); if (how === 'h') D.block(f, a, from - .05, c, from + .03, d - .06, d + .04, RIB);
    if (!L.sprayed && (how === 't' || rnd(q, 14) < .4)) { tag(D, f, a + .25, z + .5, (c - a) * .75, 1.3, d + .05, one(INK, q, 10), q); if (rnd(q, 11) < .6) tag(D, f, a + (c - a) * .3, z + 1.7, (c - a) * .5, .7, d + .07, one(INK, q, 12), q + 7); }
  }
};

// b.tags: large ones on a wall: [wall, along it, height above the street, width, height], ... Where b.walk says that much lies on the
// sidewalk, small ones also stand on the piers between the shop windows, and blank walls have a few, some of them painted over.
// On the hardest blocks the paint at street level comes from rough-walls.json instead, see graffiti.js: finer, and much more of it.
const sprayed = EXTRA.sprayed = (b) => !!b.walk && Math.max(...sides(b).map((w) => w[1])) > .9;
EXTRA.tags = (F, D, f, i, b, id, L) => {
  b.tags?.forEach(([w, u, z, l, h], k) => { if (w === i && !(sprayed(b) && z < 4)) tag(F, f, u, b.z[1] + z, l, h, .06, one(INK, id, k, 13), id * 7 + k); }); if (!b.walk || b.s) return;
  const z = b.z[1], much = Math.max(...sides(b).map((w) => w[1])), wall = b.e[i], q = Math.abs(id) * 64 + i * 8;
  // the bare side wall above a lower neighbour: large ones just below the roof, seen from the whole street
  if (typeof wall === 'number' && b.z[2] - wall > 3.2 && f.l > 9) for (let k = 0; k < 2; k++) if (rnd(q, k, 15) < much * .55) { const w = 3.2 + rnd(q, k, 16) * 2.6; tag(F, f, (k ? f.l * .55 : 1) + rnd(q, k, 17) * Math.max(0, f.l * .45 - w - 1), b.z[2] - 2.1 - rnd(q, k, 18) * .5, w, 1.6, .06, one(INK, q, k, 19), q + k + 20); }
  if (wall === 'q') for (let u = 1.2, k = 0; u < f.l - 3; u += 2.4 + rnd(q, k, 1) * 5, k++) { if (rnd(q, k, 2) > much) continue; const w = 1.1 + rnd(q, k, 3) * 1.3, h = .7 + rnd(q, k, 4) * .5; if (rnd(q, k, 5) < .4) D.rect(f, u, z + .7, u + w, z + 1 + h, .03, one(WOOD, q, k, 6)); else if (!sprayed(b)) tag(D, f, u, z + .7, w, h, .05, one(INK, q, k, 7), q + k); }
  if (sprayed(b) || wall !== 'f' || Array.isArray(b.l) || L.kind === 'home' || L.arcade || L.fall) return; const { n, pw, b: w } = shopBays(L, 0, f.l, z + (L.g || 4.6));
  for (let k = 0; k <= n; k++) if (rnd(q, k, 8) < much * .5) tag(D, f, k * w + .07, z + .9 + rnd(q, k, 9) * .8, pw - .12, .22 + rnd(q, k, 10) * .16, .14, one(INK, q, k, 11), q + k + 40);
};

// b.walk: [how wide the sidewalk is, how much lies there from 0 to 1, before which wall], or a list of these. Without a wall it is the
// longest front that looks north or south.
const sides = (b) => Array.isArray(b.walk[0]) ? b.walk : [b.walk];

// What lies there. Each thing is put together round its own middle: x along the wall, y away from it, z up.
const BAG = all({ r: .3 }, '#1b1c1e', '#1b1c1e', '#24272a', '#c4c8c6', '#4f6d8c'), CLOTH = all({ r: 1 }, '#5b3f3a', '#3f4f63', '#75685a', '#7d3b3b', '#4d5a48', '#8a7f91', '#a08a62'), TARP = all({ r: .55 }, '#2f62a0', '#2f62a0', '#3c6b4a', '#c26a2c'), CARD = all({ r: .95 }, '#a9845a', '#b8946a', '#94704a'), CRATE = all({ r: .6 }, '#2f6aa0', '#a83c33', '#3d3f42', '#c9a13a'), WIRE = st('#9aa0a2', { r: .4, m: .6 }), TYRE = st('#1c1d1e', { r: .9 }), PAPER = all({ r: .9 }, '#d8d5cb', '#c9c2b0', '#b59b78', '#e3e2dc', '#a9b4b8'), SKIN = st('#cfcabd', { r: .95 });
const boxy = (D, q, x0, y0, z0, x1, y1, z1, s) => { const P = (x, y, z) => q(x, y, z), k = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; k.forEach(([a, b], i) => { const [c, e] = k[(i + 1) % 4]; D.quad(P(a, b, z0), P(c, e, z0), P(c, e, z1), P(a, b, z1), s); }); D.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), s); };
// a soft heap: rings that shrink towards the top, none of them even
const heap = (D, q, rx, ry, h, s, id, rings = [[1, 0], [1.04, .35], [.72, .8], [0, 1]], x = 0, y = 0) => { const n = 8, R = rings.map(([r, t], j) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, e = r * (.82 + .36 * rnd(id, i, j)); return q(x + Math.cos(a) * rx * e, y + Math.sin(a) * ry * e, h * t * (j > 1 && r ? .85 + .3 * rnd(id, i, j, 1) : 1)); })); for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; rings[j + 1][0] ? D.quad(R[j][i], R[j][k], R[j + 1][k], R[j + 1][i], s) : D.tri(R[j][i], R[j][k], R[j + 1][0], s); } };
const wheel = (s, q, x, z, r, y = 0) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, b = (i + 1) / 10 * 6.283; s.rod(q(x + Math.cos(a) * r, y, z + Math.sin(a) * r), q(x + Math.cos(b) * r, y, z + Math.sin(b) * r), .018, TYRE, 4); } };
const THINGS = {
  bags(D, s, q, id, much = 0) { const n = 1 + Math.floor(rnd(id, 1) * 3) + (much > .9 ? 1 : 0); for (let k = 0; k < n; k++) { const x = (k - n / 2) * .5, y = rnd(id, k, 2) * .25; heap(D, q, .27, .25, .42 + rnd(id, k, 3) * .14, one(BAG, id, k), id + k, [[.8, 0], [1.1, .35], [.7, .75], [.16, .92], [.3, 1.05], [0, 1.02]], x, y); } },
  blanket(D, s, q, id) { heap(D, q, .85, .42, .24, one(CLOTH, id, 1), id); heap(D, q, .3, .24, .3, one(CLOTH, id, 2), id + 3, undefined, .75, .05); },
  boxes(D, s, q, id) { const c = one(CARD, id), w = .5 + rnd(id, 1) * .2; boxy(D, q, -w, -.22, 0, 0, .22, .34, c); boxy(D, q, .06, -.2, 0, .5, .2, .26, one(CARD, id, 2)); D.quad(q(-.9, .3, .02), q(.2, .36, .02), q(.25, .95, .02), q(-.85, .9, .02), one(CARD, id, 3)); },
  tarp(D, s, q, id) { heap(D, q, 1.05, .5, .75, one(TARP, id), id, [[1.05, 0], [.98, .3], [.7, .8], [.3, .97], [0, 1]]); heap(D, q, .25, .22, .4, one(BAG, id, 2), id + 5, undefined, 1.35, .05); },
  crates(D, s, q, id) { for (let k = 0; k < 2 + (id & 1); k++) { const c = one(CRATE, id, k), x = k === 2 ? .15 : k * .37 - .2, z = k === 2 ? .29 : 0; boxy(D, q, x - .16, -.16, z, x + .16, .16, z + .28, c); boxy(D, q, x - .13, -.13, z + .1, x + .13, .13, z + .3, one(CLOTH, id, k)); } },
  mattress(D, s, q, id) { const w = .95, t = .19, c = SKIN, P = (x, y, z) => q(x, y - .42 + (1.35 - z) * .22, z); boxy(D, P, -w, 0, .02, w, t, 1.35, c); for (const z of [.4, .75, 1.1]) D.quad(P(-w, t + .012, z), P(w, t + .012, z), P(w, t + .012, z + .03), P(-w, t + .012, z + .03), CARD[2]); },
  suitcase(D, s, q, id) { const c = one(CLOTH, id); boxy(D, q, -.24, -.12, .05, .24, .12, .66, c); for (const x of [-.12, .12]) s.rod(q(x, -.1, .66), q(x, -.1, .95), .01, WIRE, 4); s.rod(q(-.12, -.1, .95), q(.12, -.1, .95), .014, TYRE, 4); heap(D, q, .24, .2, .36, one(BAG, id), id, undefined, .55, .02); },
  chair(D, s, q, id) { const c = one(CRATE, id); boxy(D, q, -.22, -.2, .42, .22, .2, .45, c); boxy(D, q, -.22, -.24, .55, .22, -.2, .84, c); for (const x of [-.22, .22]) { s.rod(q(x, .2, 0), q(x, -.22, .84), .012, WIRE, 4); s.rod(q(x, -.24, 0), q(x, .18, .44), .012, WIRE, 4); } },
  cart(D, s, q, id) {
    const T = [[-.44, -.27], [.44, -.24], [.44, .24], [-.44, .27]], z0 = .42, z1 = .98, B = T.map(([x, y]) => [x * .86, y * .84]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = i % 2 ? 4 : 7; for (const [p, z] of [[B, z0], [T, z1]]) s.rod(q(...p[i], z), q(...p[j], z), .011, WIRE, 4); for (let k = 0; k < m; k++) { const t = k / m, l = (p) => [p[i][0] + (p[j][0] - p[i][0]) * t, p[i][1] + (p[j][1] - p[i][1]) * t]; s.rod(q(...l(B), z0), q(...l(T), z1), .005, WIRE, 3); } }
    for (const z of [.6, .79]) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, t = (z - z0) / (z1 - z0), l = (k) => [B[k][0] + (T[k][0] - B[k][0]) * t, B[k][1] + (T[k][1] - B[k][1]) * t]; s.rod(q(...l(i), z), q(...l(j), z), .005, WIRE, 3); }
    s.rod(q(-.52, -.25, 1.04), q(-.52, .25, 1.04), .016, CRATE[1], 6); for (const y of [-.22, .22]) { s.rod(q(-.52, y, 1.04), q(-.4, y, .42), .012, WIRE, 4); s.rod(q(-.4, y, .2), q(.42, y, .16), .012, WIRE, 4); s.rod(q(-.38, y, .42), q(-.38, y, .1), .012, WIRE, 4); for (const x of [-.38, .4]) boxy(D, q, x - .055, y - .015, 0, x + .055, y + .015, .11, TYRE); }
    const up = (x, y, z) => q(x, y, z + .45); heap(D, up, .36, .2, .5, one(BAG, id, 4), id); heap(D, up, .26, .19, .82, one(id & 1 ? TARP : CLOTH, id, 5), id + 2, undefined, .08, 0);
  },
  bike(D, s, q, id) { const c = one(CRATE, id), p = (x, z) => q(x, -.3 + z * .12, z); for (const x of [-.5, .5]) wheel(s, (a, b, z) => p(a, z), x, .34, .33); for (const [a, b] of [[[-.5, .34], [-.12, .3]], [[-.12, .3], [-.22, .8]], [[-.2, .72], [.33, .74]], [[-.12, .3], [.36, .64]], [[-.5, .34], [-.2, .72]], [[.5, .34], [.32, .92]]]) s.rod(p(...a), p(...b), .017, c, 5); s.rod(p(-.32, .84), p(-.12, .84), .04, TYRE, 5); s.rod(p(.2, .96), p(.42, .92), .016, TYRE, 5); },
  tent(D, s, q, id) { const c = one(TARP, id), n = 10, A = (i, j) => { const a = i / n * 6.283, t = j / 4 * Math.PI / 2; return q(Math.cos(a) * Math.cos(t) ** .7 * 1.05, Math.sin(a) * Math.cos(t) ** .7 * .72 + .35, Math.sin(t) * 1.15); }; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) j < 3 ? D.quad(A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1), i === 2 && j < 2 ? CLOTH[2] : c) : D.tri(A(i, j), A(i + 1, j), A(i, 4), c); },
};
// half the width of the wide ones, and the ones that fit beside a door
const WIDE = { blanket: 1, tarp: 1.4, cart: .75, mattress: 1, bike: .85, tent: 1.1, boxes: .85, suitcase: .75 }, SMALL = ['bags', 'crates', 'chair', 'bags'];
// Tents only where the City reports them, on East Hastings from Abbott to Gore, and few: the long rows of 2022 are gone. Nowhere in Chinatown.
const TENTS = .6;
const OFTEN = ['bags', 'bags', 'blanket', 'boxes', 'cart', 'bags', 'tarp', 'crates', 'blanket', 'suitcase', 'chair', 'boxes', 'bike', 'bags', 'mattress', 'cart', 'tent'];
// and on the hardest blocks, where more of it is somebody's whole household
const MOST = ['bags', 'tarp', 'blanket', 'cart', 'bags', 'mattress', 'boxes', 'blanket', 'cart', 'bags', 'tarp', 'crates', 'suitcase', 'bags', 'bike', 'boxes', 'tent'];

// Where things stand along the walls of a building: in groups with gaps between them, never before a door, and within 1.6 m of the wall, on a narrow sidewalk 1.1 m, so that
// people have room. After every third group, or every second one on the hardest blocks, a place stays free where somebody can sit beside their things (`what`: seat). doors: points in front of which nothing may stand.
// Returns [{ x, y, a: the way that looks away from the wall, half: metres it needs to both sides along the wall, what, u, d, turn, seed, wall, walk: how wide the sidewalk is there }, ...]
export function belongings(b, id, doors = []) {
  return sides(b).flatMap(([walk, much, on], k) => {
    const w = along(b, on); if (!w) return []; const { l, at, t, p } = w, seed = Math.abs(id) * 8 + k, a = Math.atan2(-t[0], t[1]), out = [], put = (what, u, d, turn, r, half) => { const [x, y] = at(u, d); out.push({ x, y, a, half, what, u, d, turn, seed: r, wall: k, walk }); };
    const near = doors.map((o) => [(o[0] - p[0]) * t[0] + (o[1] - p[1]) * t[1], (o[0] - p[0]) * t[1] - (o[1] - p[1]) * t[0]]).filter((o) => Math.abs(o[1]) < 1), free = (u, w) => u > w && u < l - w && near.every((o) => Math.abs(o[0] - u) > w + .65);
    let edge = 0; for (let u = .5 + rnd(seed, 1), i = 0; u < l - .5; i++) {
      const group = (much > .9 ? .75 : .35) + 1.3 * rnd(seed, Math.floor(u / 7), 2), r = seed * 64 + i; let what = one(much > .9 ? MOST : OFTEN, r, 4), here = false; if (what === 'tent' && much < TENTS) what = 'blanket'; if (!free(u, WIDE[what] || .6)) what = one(SMALL, r, 11); const half = WIDE[what] || .6; u = Math.max(u, edge + half);
      if (rnd(r, 3) < much * group && free(u, half)) { here = true; edge = u + half; put(what, u, .62, (rnd(r, 5) - .5) * .25, r, half); if (walk > (much > .9 ? 4 : 4.7) && rnd(r, 6) < much * (much > .9 ? .6 : .4)) put(one(SMALL, r, 7), u + .3 * rnd(r, 8), 1.4, rnd(r, 9) * .5, r + 1, .6); }
      u += half + (much > .9 ? .35 + rnd(r, 10) * .6 : .55 + rnd(r, 10) * .9); if (here && rnd(r, 12) < (much > .9 ? .5 : .34)) { if (free(u + .15, .6)) { put('seat', u + .15, .45, 0, r, .6); edge = u + .75; } u += 1.3; }
    }
    return out;
  });
}
// the wall with number `on`, or the longest front that looks north or south: its length, where it begins, its direction, and a point u along it and d in front of it
function along(b, on) {
  const side = (i) => Math.hypot(b.o[i][0] - b.o[(i + 1) % b.o.length][0], b.o[i][1] - b.o[(i + 1) % b.o.length][1]), main = on ?? b.e.reduce((m, e, i) => e === 'f' && Math.abs(b.o[i][0] - b.o[(i + 1) % b.o.length][0]) > .85 * side(i) && (m < 0 || side(i) > side(m)) ? i : m, -1); if (main < 0) return null;
  const [p, q] = [b.o[main], b.o[(main + 1) % b.o.length]], l = side(main), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { l, p, t, at: (u, d) => [p[0] + t[0] * u + t[1] * d, p[1] + t[1] * u - t[0] * d] };
}
// Cups drift along the wall and the kerb. Paper, butts and dark spots are not drawn here: the ground does that by itself, see grime.js.
EXTRA.left = (D, s, b, id) => {
  const list = belongings(b, id, WAYS); LEFT.set(`${id} ${b.o[0]}`, list);
  sides(b).forEach(([walk, much, on], k) => {
    const w = along(b, on); if (!w) return; const { l, at } = w, seed = Math.abs(id) * 8 + k, spot = (u, d, a = 0) => { const c = Math.cos(a), k = Math.sin(a), g = s.height(at(u, d)); return (x, y, h) => [...at(u + x * c - y * k, d + x * k + y * c), g + h]; };
    for (const e of list) if (e.wall === k && e.what !== 'seat') THINGS[e.what](D, s, spot(e.u, e.d, e.turn), e.seed, much);
    // and around them what falls out of a bag: papers, wrappers, flat cartons
    for (const e of list) if (e.wall === k) for (let i = 0, n = 2 + Math.floor(rnd(e.seed, 31) * (much > .9 ? 10 : 6) * much); i < n; i++) { const q = .07 + rnd(e.seed, i, 32) ** 2 * .11, f = spot(e.u + (rnd(e.seed, i, 33) - .5) * 2.6, .12 + rnd(e.seed, i, 34) ** 1.4 * 1.7, rnd(e.seed, i, 35) * 6.3), z = .018 + i * .003; D.quad(f(-q, -q * .7, z), f(q, -q * .7, z), f(q, q * .7, z + .012), f(-q, q * .7, z), one(PAPER, e.seed, i, 36)); }
    for (let i = 0, n = Math.round(l * .45 * much); i < n; i++) { const d = rnd(seed, i, 1) < .5 ? .12 + rnd(seed, i, 2) ** 2 * 1.4 : walk - .25 - rnd(seed, i, 2) ** 2 * 1.2; boxy(D, spot(rnd(seed, i, 4) * l, d, rnd(seed, i, 3) * 6.3), -.055, -.035, 0, .055, .035, .06, one(PAPER, seed, i)); }
  });
};
