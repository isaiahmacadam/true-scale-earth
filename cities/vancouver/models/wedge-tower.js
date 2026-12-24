// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The wedge-shaped tower of 2010 between Cordova and Hastings, and the red letter on its mast above the brick block beside it.
// Outline: OpenStreetMap. Heights: federal laser scan of 2016 (roof 112 m and trellis 117 m above the street, top of the letter 67 m).
// 37 floors: en.wikipedia.org/wiki/Woodward's_43. Rounded ends, pale balcony slabs like stacked plates, steel lattice in strips before
// dark glass, two open garden floors, trees on the flared roof: photos from Wikimedia Commons, 2012 to 2016 (read 2026-12-23).
// Estimated: sizes of strips and slabs, which floors are open, the shops. The letter is our own, not the one of the old store. 3D made with: Claude Opus 5.6
import { Front, frame, pick, rnd } from '../../../src/world/front.js';
import { row } from '../../../src/world/groundfloor.js';
import { later } from '../../../src/world/later.js';

const steel = { c: '#8a4333', r: .7 }, slab = { c: '#c6c0b4', r: .8 }, dark = { c: '#2c3134', r: .5 }, green = [{ c: '#4c6a38', r: 1 }, { c: '#637d40', r: 1 }, { c: '#3f5c33', r: 1 }], bark = { c: '#5a4a3a', r: .95 };
const PANES = [{ c: '#42331f', r: .1, m: .4, glow: .8 }, { c: '#24303a', r: .06, m: .6 }, { c: '#2d3a45', r: .06, m: .6 }, { c: '#1d272f', r: .06, m: .62 }], RED = { c: '#c81f1c', r: .45, glow: .25 }, IRON = { c: '#7d8386', r: .55, m: .4 };
const G = 7.6, FIRST = G + 6.5, FLOORS = 36, H = (119.5 - FIRST) / FLOORS, OPEN = [9, 27];
// corner, how round it is, and whether balconies wrap it
const CORNERS = [[900.4, -159, 4.5, 1], [956.1, -216.4, 6, 1], [957.2, -175.5, 1.2, 0]];
const STREET = [['SOUP', '', 'RECORDS', 'BREAD', 'YARN', '', 'BIKES', 'TEA'], ['', 'NOODLES', 'KEYS', 'GATE', 'PLANTS'], ['COFFEE', 'SHOES', '', 'STAMPS', 'GATE', 'BOOKS', '']];
export const at = { x: 945, y: -200, radius: 75 };

// the outline as points with the way out, whether a balcony is there, and metres along
function outline() {
  const out = []; let s = 0;
  CORNERS.forEach(([x, y, r, wrap], i) => {
    const p = CORNERS[(i + 2) % 3], n = CORNERS[(i + 1) % 3], u = [p[0] - x, p[1] - y], v = [n[0] - x, n[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v), a = [u[0] / lu, u[1] / lu], b = [v[0] / lv, v[1] / lv], half = Math.acos(a[0] * b[0] + a[1] * b[1]) / 2, m = [a[0] + b[0], a[1] + b[1]], lm = Math.hypot(...m), c = [x + m[0] / lm * r / Math.sin(half), y + m[1] / lm * r / Math.sin(half)];
    const from = Math.atan2(-a[0] * 0 + (y + a[1] * r / Math.tan(half)) - c[1], x + a[0] * r / Math.tan(half) - c[0]); let to = Math.atan2(y + b[1] * r / Math.tan(half) - c[1], x + b[0] * r / Math.tan(half) - c[0]); while (to < from) to += Math.PI * 2;
    const k = wrap ? 9 : 3; for (let j = 0; j <= k; j++) { const t = from + (to - from) * j / k; out.push({ x: c[0] + Math.cos(t) * r, y: c[1] + Math.sin(t) * r, nx: Math.cos(t), ny: Math.sin(t), wrap }); }
  });
  // straight sides in bays of about 3 m
  const full = []; out.forEach((p, i) => { const q = out[(i + 1) % out.length], l = Math.hypot(q.x - p.x, q.y - p.y), n = l > 5 ? Math.round(l / 2.9) : 1, a = [(q.y - p.y) / l, -(q.x - p.x) / l]; for (let j = 0; j < n; j++) full.push({ x: p.x + (q.x - p.x) * j / n, y: p.y + (q.y - p.y) * j / n, nx: n > 1 ? a[0] : p.nx, ny: n > 1 ? a[1] : p.ny, side: n > 1 ? j : -1, n, wrap: n > 1 ? 0 : p.wrap }); });
  return full;
}

const off = (p, d, z) => [p.x + p.nx * d, p.y + p.ny * d, z], P = outline(), N = P.length;

export function build(s) {
  s.solid(P.map((p) => [p.x, p.y]), 119); mast(s);
  later(s, [{ at: [932, -186, 60], r: 60, far: (site) => tower(site, false), near: (site) => tower(site, true), fine() {} }]);
}

// close: with rails, undersides and the whole lattice. Otherwise what is left of it from 200 m away
function tower(s, close) {
  const F = new Front(s);
  for (let i = 0; i < N; i++) {
    const p = P[i], q = P[(i + 1) % N], f = frame([p.x, p.y], [q.x, q.y]), round = p.wrap, strip = p.side >= 0 && p.side % 3 !== 2 && p.side < p.n;
    F.block(f, 0, FIRST - .9, f.l, FIRST, -.4, .1, dark, { ends: false }); if (p.side < 0) F.rect(f, 0, G - 1.5, f.l, FIRST, -.4, PANES[1]); if (p.side < 0 && i % 2 === 0) F.block(f, 0, G - 1.5, .5, FIRST - .9, -.4, .1, steel);
    if (!close && strip) F.rect(f, .12, FIRST, .4, FIRST + FLOORS * H, .55, steel).rect(f, f.l - .4, FIRST, f.l - .12, FIRST + FLOORS * H, .55, steel);
    const run = !close && p.side >= 0 && p.side % 3 === 0 ? frame([p.x, p.y], [P[(i + Math.min(3, p.n - p.side)) % N].x, P[(i + Math.min(3, p.n - p.side)) % N].y]) : null;      // three bays at once
    for (let k = 0; k < FLOORS; k++) {
      const z = FIRST + k * H, open = OPEN.some((o) => k === o || k === o + 1), back = open && round ? -3 : -.02, id = [i, k];
      if (open && round) { if (OPEN.includes(k)) F.quad(off(p, -3, z), off(q, -3, z), off(q, -3, z + 2 * H), off(p, -3, z + 2 * H), PANES[2]); if (OPEN.includes(k)) { if (!P[(i + N - 1) % N].wrap) F.quad(off(p, 0, z), off(p, -3, z), off(p, -3, z + 2 * H), off(p, 0, z + 2 * H), PANES[2]); if (!q.wrap) F.quad(off(q, -3, z), off(q, 0, z), off(q, 0, z + 2 * H), off(q, -3, z + 2 * H), PANES[2]); } } else F.rect(f, 0, z, f.l, z + H, back, pick(PANES, .3, ...id));
      const d = round ? 1.3 : .16, gap = open && round && !OPEN.includes(k); if (gap) continue;                      // floor edge, wider where it is a balcony
      if (run) F.rect(run, 0, z, run.l, z + .3, .16, slab).rect(run, .12, z + .05, Math.min(run.l, f.l * 2) - .12, z + .32, .56, steel); if (!close && !round) continue;
      const a = off(p, d, z), b = off(q, d, z), a1 = off(p, d, z + .3), b1 = off(q, d, z + .3), a0 = off(p, round ? -.1 : 0, z), b0 = off(q, round ? -.1 : 0, z); F.quad(a, b, b1, a1, slab); if (round) (close ? F.quad(a0, b0, b, a, slab) : F).quad(a1, b1, [b0[0], b0[1], z + .3], [a0[0], a0[1], z + .3], slab);
      if (round) { if (close) F.quad(off(p, 1.25, z + .3), off(q, 1.25, z + .3), off(q, 1.25, z + .36), off(p, 1.25, z + .36), dark).quad(off(p, 1.25, z + 1.3), off(q, 1.25, z + 1.3), off(q, 1.25, z + 1.38), off(p, 1.25, z + 1.38), dark); if (open) { for (let g = 0; g < (close ? 2 : 1); g++) { const t = .25 + .5 * g, h = .7 + 1.3 * rnd(i, k, g), x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; s.kit.ball(h * .7, green[g], x + p.nx * .3, z + .3 + h * .6, -(y + p.ny * .3), 6); } } }
      else {
        F.rect(f, f.l / 2 - .04, z + .3, f.l / 2 + .04, z + H, .02, dark);
        if (strip) { const o = .55; for (const u of [.12, f.l - .3]) F.rect(f, u, z, u + .18, z + H, o, steel).quad(f(u, z, .16), f(u, z, o), f(u, z + H, o), f(u, z + H, .16), steel); F.rect(f, .12, z + .05, f.l - .12, z + .32, o + .01, steel); for (let j = 1; j < 4; j++) F.rect(f, .3, z + .32 + (H - .4) * j / 4, f.l - .3, z + .4 + (H - .4) * j / 4, o - .02, steel); F.rect(f, f.l / 2 - .05, z + .3, f.l / 2 + .05, z + H, o - .03, steel); }
      }
    }
  }
  // shops and lobbies in red frames along the three straight sides
  if (close) STREET.forEach((names, k) => { const a = P.filter((p) => p.side === 0)[k], b = P[(P.indexOf(a) + a.n) % N], d = (p) => [p.x - a.nx * .4, p.y - a.ny * .4]; row(F, s, frame(d(a), d(b)), FIRST - .9, names, { wall: steel, bar: dark, sign: slab, high: 3.8, ends: 2.6, deep: 2.6, id: 40 + k * 20 }); });
  else P.forEach((p, i) => { if (p.side >= 0) { const q = P[(i + 1) % N], f = frame([p.x, p.y], [q.x, q.y]); F.rect(f, 0, G - 1.5, f.l, FIRST, -.4, PANES[1]); if (p.side % 2 === 0) F.block(f, 0, G - 1.5, .5, FIRST - .9, -.4, .1, steel); } });
  // the roof, and the trellis that leans out over the edge with a row of trees behind it
  const T = FIRST + FLOORS * H; F.flat(P.map((p) => [p.x, p.y, T]), { c: '#8f8d87', r: .95 });
  for (let i = 0; i < N; i++) {
    const p = P[i], q = P[(i + 1) % N], l = Math.hypot(q.x - p.x, q.y - p.y), bars = Math.max(1, Math.round(l / (close ? .95 : 2))), at = (t, d, z) => { const a = off(p, d, z), b = off(q, d, z); return a.map((v, k) => v + (b[k] - v) * t); };
    F.quad(at(0, .02, T), at(1, .02, T), at(1, .02, T + 1.1), at(0, .02, T + 1.1), slab);
    for (const [d, z, h] of [[.5, 1.1, .35], [1.5, 3, .22], [2.6, 5, .45]]) F.quad(at(0, d, T + z), at(1, d, T + z), at(1, d, T + z + h), at(0, d, T + z + h), steel); F.quad(at(0, 1.1, T + 5.45), at(1, 1.1, T + 5.45), at(1, 2.6, T + 5.45), at(0, 2.6, T + 5.45), steel);
    for (let k = 0; k < bars; k++) { const t = (k + .5) / bars, w = (close ? .08 : .14) / l; F.quad(at(t - w, .5, T + 1.1), at(t + w, .5, T + 1.1), at(t + w, 2.6, T + 5), at(t - w, 2.6, T + 5), steel); }
    if (p.side >= 0 && p.side % 2 === 0) { const h = 7 + 2 * rnd(i, 3), [x, y] = at(.5, -2.2, 0); if (!close) { s.kit.ball(1.7, green[i % 3], x, T + h - 1.8, -y, 5); continue; } s.rod([x, y, T], [x, y, T + 2.6], .09, bark, 5); for (let k = 0; k < 3; k++) s.kit.ball(1.1 + .3 * rnd(i, k), green[k], x + (rnd(i, k, 1) - .5) * 1.1, T + 2.6 + k * (h - 3.4) / 2, -(y + (rnd(i, k, 2) - .5) * 1.1), 6); }
  }
  F.prism([[935, -188], [946, -188], [946, -178], [935, -178]], T - .1, T + 7, { c: '#8e9291', r: .85 }, { c: '#7d7b76', r: .95 });
  F.done();
}

// the mast: four legs that lean together, and a letter with rows of bulbs
function mast(s) {
  const F = new Front(s);
  const X = 990.5, Y = -255, Z0 = 46.6, Z1 = 67.2, half = (z) => 2.3 - 1.7 * (z - Z0) / (Z1 - Z0), leg = (k, z) => { const h = half(z); return [X + (k === 0 || k === 3 ? -h : h), Y + (k < 2 ? -h : h), z]; }, lv = Array.from({ length: 8 }, (_, i) => Z0 + (Z1 - Z0) * (1 - (1 - i / 7) ** 1.25));
  for (let k = 0; k < 4; k++) { s.rod(leg(k, Z0 - .1), leg(k, Z1), .14, IRON, 4); for (let i = 0; i < 7; i++) { s.rod(leg(k, lv[i]), leg((k + 1) % 4, lv[i + 1]), .06, IRON, 4).rod(leg((k + 1) % 4, lv[i]), leg(k, lv[i + 1]), .06, IRON, 4).rod(leg(k, lv[i + 1]), leg((k + 1) % 4, lv[i + 1]), .07, IRON, 4); } }
  for (const [x, y] of [[-2.2, 0], [2.2, 0]]) { s.box(X + x, Y + y, Z1 - 2.2, 2.4, 1.3, .1, IRON); s.railing([[X + x - 1.2, Y - .65, Z1 - 2.1], [X + x + 1.2, Y - .65, Z1 - 2.1], [X + x + 1.2, Y + .65, Z1 - 2.1], [X + x - 1.2, Y + .65, Z1 - 2.1]], 1, IRON, 1.2); }
  const a = Math.PI / 180 * -20, g = frame([X - 4 * Math.cos(a), Y - 4 * Math.sin(a)], [X + 4 * Math.cos(a), Y + 4 * Math.sin(a)]), z = Z1 + .2, V = [[0, 7.4], [1.75, 7.4], [4, 2.5], [6.25, 7.4], [8, 7.4], [4.8, 0], [3.2, 0]].map(([u, h]) => [u, z + h]); F.shape(g, V, -.55, .55, RED); s.rod([X, Y, Z1 - .4], [X, Y, z + .3], .3, IRON, 8); s.rod(g(.9, z + 7.4, 0), g(7.1, z + 7.4, 0), .06, IRON, 4);
  F.shape((u, y, d) => g(8 - u, y, -d), V.map(([u, h]) => [8 - u, h]), .551, .552, RED);
  const bulbs = []; for (const e of [-1, 1]) for (let k = 0; k <= 13; k++) for (const o of [-.55, 0, .55]) { const t = k / 13, u = 4 + e * (.25 + 2.95 * t + o), h = z + .75 + 6.2 * t; for (const d of [-.62, .62]) bulbs.push(g(u, h, d)); }
  s.sparks(bulbs, { c: '#ff6a52', size: .55, power: 1.2 }); F.done();
}
