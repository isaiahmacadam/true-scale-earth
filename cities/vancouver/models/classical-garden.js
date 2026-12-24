// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The classical Chinese garden between Carrall Street and Columbia Street, 1986: white walls, halls and covered walks under dark tiled roofs around a pond,
// a pavilion on a hill of rocks, a second one that stands by the water in the public park next to it, and the park's own walk with green tiles. Outlines
// from the open map; walls, eaves, ridges and the peaks of both pavilions from the federal laser scan of 2016. Woodwork, railings, lattice windows, paving
// and colours: photos of 2007 to 2017, looked at only. The backs of the halls, the flat-roofed entrance house and every single rock are guesses, the
// lattices are simple patterns of our own. 3D made with: Claude Opus 5.6
import { st } from '../../../src/world/oldfront.js';
import { later } from '../../../src/world/later.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';
import { beside, hall, plot, skirt, tent, walk, wallsOf } from '../../../src/world/tiledroof.js';

export const at = { x: 1270, y: -548, radius: 72 };

const WHITE = st('#dcd9d0', { r: .9 }), WOOD = st('#5e2723', { r: .5 }), ROW = st('#a2442a', { r: .5 }), DOOR = st('#6d4a2f', { r: .6 }), STONE = st('#a9a69d', { r: .9 }), SLAB = st('#8f8c84', { r: .92, finish: FINISH.slabs }), PEBBLE = st('#8f8069', { r: .95 }), DARK = st('#4d5357', { r: .9 }), PALE = st('#b3ab98', { r: .95 }), GREY = st('#a8a498', { r: .9 }), LEAF = [st('#5d8a3c', { r: .7 }), st('#6f9a48', { r: .7 })];
const ROCK = [st('#8a8c8b', { r: .95 }), st('#74777a', { r: .95 }), st('#9b9992', { r: .95 })], INSIDE = st('#54422d', { r: .12, m: .3, glow: .32 }), PANE = st('#44504f', { r: .1, m: .4, glow: .1 }), LIGHT = st('#ffe3b0', { r: .5, glow: 1 });
const TILES = { tile: st('#43474a', { r: .55 }), ridge: st('#5b6063', { r: .7 }), soffit: st('#542622', { r: .7 }), gable: WHITE }, GREEN = { tile: st('#33695d', { r: .4 }), ridge: st('#28554a', { r: .45 }), soffit: st('#b3ae9f', { r: .9 }), gable: st('#b3ae9f', { r: .9 }) };
const FLOOR = 4.95, POND = 4.45;

const post = (F, x, y, z0, z1, r, m, n = 6) => { const p = (i) => [x + Math.cos(i / n * 2 * Math.PI) * r, y + Math.sin(i / n * 2 * Math.PI) * r]; for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); F.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], m); } };
// fretwork under the eaves and the leaning seat rail between two posts
function fret(D, f, u0, u1, z, m) { const n = Math.max(2, Math.round((u1 - u0) / .5)), w = (u1 - u0) / n, h = .42; for (const y of [z - h, z - h / 2, z - .04]) D.rect(f, u0, y, u1, y + .035, .02, m); for (let i = 0; i <= n; i++) D.rect(f, u0 + i * w - .017, i % 2 ? z - h / 2 : z - h, u0 + i * w + .017, z, .02, m); for (const u of [u0, u1 - .35]) D.rect(f, u, z - h * 1.7, u + .35, z - h * 1.62, .02, m); }
function rail(D, f, u0, u1, z, m) { for (const y of [.02, .22, .66]) D.rect(f, u0, z + y, u1, z + y + .05, .03, m); const n = Math.max(2, Math.round((u1 - u0) / .32)), w = (u1 - u0) / n; for (let i = 0; i <= n; i++) D.rect(f, u0 + i * w - .018, z, u0 + i * w + .018, z + .7, .03, m); for (let i = 1; i < n; i += 3) D.rect(f, u0 + i * w, z + .42, u0 + (i + 1) * w, z + .46, .032, m); }
// a window without glass in a white wall, filled with a lattice; `k` picks the pattern
function lattice(F, D, f, u, z, r, k, d) { F.rect(f, u - r, z - r, u + r, z + r, d, PANE); if (!D) return; for (const [a, b, c, e] of [[-r, -r, r, -r + .07], [-r, r - .07, r, r], [-r, -r, -r + .07, r], [r - .07, -r, r, r]]) D.rect(f, u + a, z + b, u + c, z + e, d + .04, DARK);
  if (k % 3 === 0) for (let i = 1; i < 5; i++) { const q = -r + 2 * r * i / 5; D.rect(f, u + q - .02, z - r, u + q + .02, z + r, d + .03, WHITE).rect(f, u - r, z + q - .02, u + r, z + q + .02, d + .03, WHITE); }
  else for (let i = -3; i < 4; i++) { const q = i * r / 2, s = (x, y, x1, y1) => { const l = Math.hypot(x1 - x, y1 - y), a = (y1 - y) / l * .022, b = (x1 - x) / l * .022; D.quad(f(u + x + a, z + y - b, d + .03), f(u + x1 + a, z + y1 - b, d + .03), f(u + x1 - a, z + y1 + b, d + .03), f(u + x - a, z + y + b, d + .03), WHITE); }; const lo = Math.max(-r, q - r), hi = Math.min(r, q + r); s(lo, lo - q, hi, hi - q); if (k % 3 === 2) s(lo, q - lo, hi, q - hi); } }
// the white wall with a little roof of tiles
function white(F, D, path, foot, top, { windows = 0 } = {}) {
  for (let i = 0; i + 1 < path.length; i++) { const f = frame(path[i], path[i + 1]), l = f.l; F.block(f, -.15, foot - .6, l + .15, top - .35, -.15, .15, WHITE, { back: true, top: false, under: false }); F.block(f, -.17, foot - .6, l + .17, foot + .45, -.18, .18, STONE, { back: true, under: false });
    for (const e of [1, -1]) { const q = [f(-.25, top - .38, .42 * e), f(l + .25, top - .38, .42 * e), f(l + .25, top, 0), f(-.25, top, 0)]; F.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), TILES.tile).quad(f(-.25, top - .46, .42 * e), f(l + .25, top - .46, .42 * e), f(l + .25, top - .38, .42 * e), f(-.25, top - .38, .42 * e), TILES.ridge); } F.quad(f(l + .25, top - .46, .42), f(-.25, top - .46, .42), f(-.25, top - .46, -.42), f(l + .25, top - .46, -.42), WHITE); F.block(f, -.2, top - .05, l + .2, top + .1, -.08, .08, TILES.ridge, { back: true, under: false });
    if (D) for (let u = .1; u < l; u += .34) for (const e of [1, -1]) D.quad(f(u - .05, top - .33, .42 * e), f(u + .05, top - .33, .42 * e), f(u + .05, top + .04, 0), f(u - .05, top + .04, 0), TILES.tile);
    if (windows) for (let u = windows / 2; u < l; u += windows) { const k = Math.floor(u + i * 3); lattice(F, D, f, u, foot + 1.9, .42, k, .16); lattice(F, D, (a, b, c = 0) => f(2 * u - a, b, -c), u, foot + 1.9, .42, k, .16); } }
}
// a hill or a bank of rocks: every stone a crooked block of seven corners, hollowed out
function rock(F, x, y, z, r, h, id, plain) { const n = plain ? 4 : 7, lv = plain ? [[0, 1.05], [1, .5]] : [[0, 1], [.35, 1.12], [.7, .82], [1, .4]], p = (i, k) => { const j = i % n, a = j / n * 2 * Math.PI + rnd(id, 1), q = r * lv[k][1] * (.68 + .55 * rnd(id, j, k)); return [x + Math.cos(a) * q, y + Math.sin(a) * q, z + h * lv[k][0] * (.86 + .28 * rnd(id, j, k, 2))]; }, m = ROCK[id % 3]; for (let k = 0; k + 1 < lv.length; k++) for (let i = 0; i < n; i++) F.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), rnd(id, i, k, 4) < .3 ? ROCK[1] : m); const c = [x, y, z + h * 1.02]; for (let i = 0; i < n; i++) F.tri(p(i, lv.length - 1), p(i + 1, lv.length - 1), c, m); }

// --- the covered walks: a path, eaves, ridge, half the width of the roof, and which side has a white wall (-1 right, 0 in the middle, 1 left, null none)
const WALKS = [[[[1258.7, -529.6], [1256.2, -537], [1258.3, -543.2], [1258.2, -548], [1257, -554.6], [1253.6, -557.2], [1252.8, -562]], 7.95, 8.75, 2.35, 0], [[[1250.6, -572.2], [1250.8, -575.9], [1237.6, -575.6], [1233, -573.9], [1232.8, -556.9]], 7.95, 8.75, 1.94, null], [[[1219.4, -566.8], [1219.3, -575.4]], 8.1, 9.3, 1.75, null], [[[1249.4, -538.6], [1256.4, -538.4]], 7.8, 8.6, 1.9, null]];
function walks(F, D, s) {
  WALKS.forEach(([path, z0, z1, w, wall], j) => {
    walk(F, D, path, w, z0, z1, TILES); const e = w - .75, sides = [beside(path, e), beside(path, -e)], [l, r] = [beside(path, e + .2), beside(path, -e - .2)];
    for (let i = 0; i + 1 < path.length; i++) {
      F.quad([...r[i], FLOOR], [...r[i + 1], FLOOR], [...l[i + 1], FLOOR], [...l[i], FLOOR], SLAB); for (const f of [frame(r[i], r[i + 1]), frame(l[i + 1], l[i])]) F.rect(f, 0, FLOOR - .28, f.l, FLOOR, 0, WHITE).rect(f, .5, 3.6, f.l - .5, FLOOR - .28, -.7, STONE);
      sides.forEach((q, k) => { const f = k ? frame(q[i], q[i + 1]) : frame(q[i + 1], q[i]), n = Math.max(1, Math.round(f.l / 2.5)), c = f.l / n; for (let u = 0; u <= n; u++) { if (u === n && i + 2 < path.length && k || !u && i + 2 < path.length && !k) continue; const p = f(u * c, 0); post(F, p[0], p[1], FLOOR, z0 + .1, .085, WOOD, D ? 8 : 4); } if (D) for (let u = 0; u < n; u++) { fret(D, f, u * c + .08, (u + 1) * c - .08, z0 + .02, WOOD); if (rnd(j, i, k, u) < .72) rail(D, f, u * c + .08, (u + 1) * c - .08, FLOOR + .05, j ? ROW : WOOD); } });
      if (wall === 0) { const f = frame(path[i], path[i + 1]), moon = i === 2; if (!moon) { F.block(f, 0, FLOOR, f.l, z0 + .35, -.11, .11, WHITE, { back: true, top: false, under: false }); const n = Math.max(1, Math.round(f.l / 2.6)); for (let u = 0; u < n; u++) for (const g of [f, (a, b, d = 0) => f(f.l - a, b, -d)]) lattice(F, D, g, (g === f ? u + .5 : n - u - .5) * f.l / n, FLOOR + 1.65, .43, u + i, .12); }
        else { const m = f.l / 2, R = 1.05, zc = FLOOR + 1.12, N = D ? 20 : 10, P = (t, d) => f(m + Math.cos(t) * R, zc + Math.sin(t) * R, d), Q = (t, d) => { const c = Math.cos(t), v = Math.sin(t), k = Math.min(Math.abs(m / (c || 1e-6)), Math.abs((v > 0 ? z0 + .35 - zc : zc - FLOOR) / (v || 1e-6))); return f(m + c * k, zc + v * k, d); }; for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI; F.quad(P(a, .11), Q(a, .11), Q(b, .11), P(b, .11), WHITE).quad(Q(a, -.11), P(a, -.11), P(b, -.11), Q(b, -.11), WHITE).quad(P(a, .11), P(b, .11), P(b, -.11), P(a, -.11), DARK); } } }
    }
  });
}

// --- the halls: corner, direction, width, length of the plot under the eaves, eaves, ridge, hips, and what the four sides are made of
const T = Math.PI / 2, HALLS = [
  [plot([1215.3, -555], -.02, 12.9, 13), 8.75, 11.85, 3.1, 'wldl'],                                                    // the main hall by the courtyard
  [plot([1249.9, -541.2], T, 11.6, 11.9), 8.75, 10.15, 2.9, 'wdww'],                                                    // the maple hall, ridge from west to east
  [plot([1233.4, -567.4], T, 11.3, 16.4), 8.45, 10.1, 2.8, 'wlwd'],                                                    // the scholar's study
  [plot([1248.4, -572.4], .02, 9.6, 10.2), 8.35, 9.95, 2.5, 'oooo']];                                                  // the hall over the water
function halls(F, D) {
  HALLS.forEach(([P, z0, zr, gi, sides], j) => {
    hall(F, D, P, 0, z0, zr, { gi, lift: j === 3 ? .9 : .6, m: TILES, step: .36 }); const e = 1.25, b = [[e, e], [P.W - e, e], [P.W - e, P.L - e], [e, P.L - e]].map(([u, v]) => P(u, v, FLOOR + .12)); F.flat(b, SLAB);
    wallsOf(P, e).forEach((f, i) => {
      const n = Math.max(2, Math.round(f.l / 2.7)), w = f.l / n, z = FLOOR + .12, top = z0 - .2, kind = sides[i]; F.rect(f, -.1, 3.7, f.l + .1, z, .1, kind === 'o' ? WHITE : STONE); F.quad(f(-.1, z, .1), f(f.l + .1, z, .1), f(f.l, z, 0), f(0, z, 0), STONE);
      for (let k = 0; k < n; k++) { const p = f(k * w, 0); post(F, p[0], p[1], z, top + .2, .12, WOOD, D ? 8 : 5); } F.block(f, 0, top - .16, f.l, top + .22, -.08, .08, WOOD, { back: true });
      if (kind === 'w') { F.rect(f, 0, z, f.l, top, -.12, WHITE); for (let k = 0; k < n; k++) if ((k + j) % 2) lattice(F, D, f, (k + .5) * w, z + 1.7, .5, k + i, -.11); return; }
      if (kind === 'o') { if (D) for (let k = 0; k < n; k++) { fret(D, f, k * w + .12, (k + 1) * w - .12, top - .16, WOOD); if (k !== n >> 1 || i % 2) rail(D, f, k * w + .12, (k + 1) * w - .12, z + .05, ROW); } return; }
      // doors and windows of wooden lattice with light behind them
      for (let k = 0; k < n; k++) { const door = kind === 'd' && k === n >> 1, lo = door ? z : z + .85; F.rect(f, k * w, z, (k + 1) * w, lo, -.12, WHITE).rect(f, k * w, lo, (k + 1) * w, top, -.12, INSIDE); if (!D) continue; const c = 4, q = (w - .24) / c; for (let i = 0; i < c; i++) { const u = k * w + .12 + i * q; for (const [a, b2, g, h] of [[0, lo, .06, top], [q - .06, lo, q, top]]) D.rect(f, u + a, b2, u + g, h, -.06, DOOR); for (let y = lo + (door ? .8 : .05); y < top - .3; y += .3) D.rect(f, u, y, u + q, y + .035, -.07, DOOR); D.rect(f, u + q / 2 - .017, lo, u + q / 2 + .017, top, -.07, DOOR); if (door) D.rect(f, u, lo, u + q, lo + .75, -.065, DOOR); } fret(D, f, k * w + .12, (k + 1) * w - .12, top - .16, WOOD); }
    });
    if (sides === 'oooo') { const c = P(P.W / 2, P.L / 2, z0 - .5); F.flat([[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]].map(([x, y]) => [c[0] + x, c[1] + y, z0 - .45]), LIGHT, false); }
  });
  // the entrance house on Carrall Street: a flat roof behind a skirt of tiles, and a lower front
  const P = plot([1222.2, -540.4], .02, 16.6, 11.4); skirt(F, D, P, 0, 2, 8.5, 9.7, .4, TILES, { step: .36 }); wallsOf(P, 1).forEach((f, i) => { F.rect(f, 0, 3.8, f.l, 9, 0, WHITE).rect(f, 0, 3.8, f.l, FLOOR + .3, .04, STONE); if (i === 0 || i === 2) for (let k = 0; k < 4; k++) lattice(F, D, f, (k + .5) * f.l / 4, 6.8, .55, k, .03); }); wallsOf(P, 2).forEach((f) => { F.rect(f, 0, 9.6, f.l, 11.35, 0, WHITE); F.block(f, -.1, 11.2, f.l + .1, 11.45, -.3, .15, TILES.ridge); }); F.flat([[2, 2], [P.W - 2, 2], [P.W - 2, P.L - 2], [2, P.L - 2]].map(([u, v]) => P(u, v, 11.3)), GREY);
  const Q = plot([1215.6, -540.2], .02, 7.6, 9.4); skirt(F, D, Q, 0, 2.6, 8, 8.95, .5, TILES, { step: .36 }); F.flat([[2.6, 2.6], [Q.W - 2.6, 2.6], [Q.W - 2.6, Q.L - 2.6], [2.6, Q.L - 2.6]].map(([u, v]) => Q(u, v, 8.94)), GREY); wallsOf(Q, 1).forEach((f, i) => { F.rect(f, 0, 3.6, f.l, 8.1, 0, WHITE).rect(f, 0, 3.6, f.l, FLOOR + .1, .04, STONE); if (i !== 3) return; const m = f.l / 2; F.rect(f, m - 1.3, 4.5, m + 1.3, 7.2, .03, INSIDE); F.block(f, m - 1.7, 7.35, m + 1.7, 7.6, 0, .9, TILES.tile); if (D) for (const u of [-1.3, -.65, 0, .65, 1.3]) D.rect(f, m + u - .05, 4.5, m + u + .05, 7.2, .08, DOOR); });
}

// --- the two pavilions
function pavilion(F, D, [x, y], R, n, a, z, eave, peak, lift) {
  tent(F, D, [x, y], R, n, a, eave, peak, lift, TILES); const p = (r) => Array.from({ length: n }, (_, i) => [x + Math.cos(a + i / n * 2 * Math.PI) * r, y + Math.sin(a + i / n * 2 * Math.PI) * r]), o = p(R * .72), b = p(R * .8); F.prism(b, z - .9, z, WHITE, SLAB);
  o.forEach((q, i) => { post(F, q[0], q[1], z, eave + .25, .1, WOOD, D ? 8 : 5); const f = frame(q, o[(i + 1) % n]); F.block(f, 0, eave - .12, f.l, eave + .14, -.05, .05, WOOD, { back: true }); if (D) fret(D, f, .1, f.l - .1, eave - .12, WOOD); if (i) { F.block(f, .1, z, f.l - .1, z + .42, -.12, .12, WHITE, { back: true }); if (D) rail(D, f, .1, f.l - .1, z + .42, ROW); } }); F.flat(p(.35).map((q) => [...q, eave - .1]), LIGHT, false);
}
function pavilions(F, D) { pavilion(F, D, [1238.6, -550.9], 3.3, 6, .5, 7.1, 9.95, 12.3, .75); pavilion(F, D, [1287.1, -558.4], 3.35, 6, .2, 5.7, 8.3, 10.05, .75); }

// --- rocks: the hill under the first pavilion, the banks of the pond, a few standing stones in the courtyards
const BANK = [[1246, -571.6], [1243, -566], [1242.2, -559], [1246, -553], [1251, -547.8], [1262, -546.2], [1266.5, -549], [1271.5, -546.8], [1274.5, -542], [1282, -539.5], [1290.6, -541], [1289.6, -546], [1296, -551.6], [1303, -551.4], [1303.5, -559], [1293.5, -567], [1284, -566.6], [1274, -567], [1268, -568.8], [1261, -570]];
function rocks(F, D) {
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .6 + i * .155, top = 6.3 - Math.max(0, r - 1.9) * .62, h = top - 4.3 + rnd(i, 6) * .4; rock(F, 1238.6 + Math.cos(a) * r, -550.9 + Math.sin(a) * r, 4.2, 1.05 + rnd(i, 7) * .5, h, i + 1, !D); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; rock(F, 1287.1 + Math.cos(a) * 2.75, -558.4 + Math.sin(a) * 2.75, 4, .75 + rnd(i, 8) * .3, .85 + rnd(i, 9) * .35, i + 40, !D); }
  BANK.forEach((p, i) => { const q = BANK[(i + 1) % BANK.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.7); for (let k = 0; k < n; k++) { const t = (k + .3 + .4 * rnd(i, k, 1)) / n, x = p[0] + (q[0] - p[0]) * t + rnd(i, k, 2) * .8 - .4, y = p[1] + (q[1] - p[1]) * t + rnd(i, k, 3) * .8 - .4; if (rnd(i, k, 4) < .2 || Math.hypot(x - 1253, y + 567) < 6.6 && y < -562) continue; const big = rnd(i, k, 5); if (big > (D ? .55 : .8) || D) rock(big > .55 || !D ? F : D, x, y, 3.8, .45 + big * .45, .75 + big * .8, i * 20 + k + 60, !D); } });
  for (const [x, y, r, h, k] of [[1246.6, -545.2, .5, 2.1, 7], [1252.4, -543.6, .6, 1.5, 8], [1253.4, -545.4, .5, 1.1, 9], [1240.6, -545.4, .7, 1.2, 11], [1225.5, -572.5, .5, 1.9, 12], [1228, -574, .6, 1.1, 13], [1222.8, -557, .4, 1.2, 14], [1236.4, -560.6, .7, 1.3, 15]]) rock(F, x, y, 4.4, r, h, k + 300, !D);
}
// the courtyard paved with pebbles: dark and pale eight-sided fields in a brown ground; and the leaves on the pond
const YARD = [[1238.5, -541.5], [1256, -541.6], [1255.4, -546.6], [1250.5, -547.2], [1246, -549.8], [1243.2, -546.8], [1238.5, -546]], inYard = (x, y) => YARD.reduce((c, a, i) => { const b = YARD[(i + 1) % YARD.length]; return (a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !c : c; }, false);
function ground(F, D, s) {
  F.flat(YARD.map((p) => [...p, s.height(p) + .06]), PEBBLE); const o = (x, y, r, z, n, a = Math.PI / 8) => Array.from({ length: n }, (_, i) => [x + Math.cos(a + i / n * 2 * Math.PI) * r, y + Math.sin(a + i / n * 2 * Math.PI) * r, z]);
  if (D) for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const x = 1239.4 + i * 1.12, y = -542.2 - j * 1.12; if (![[.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([a, b]) => inYard(x + a, y + b))) continue; D.flat(o(x, y, .56, s.height([x, y]) + .08, 8), (i + j) % 2 ? DARK : PALE); }
  for (let i = 0; i < (D ? 210 : 0); i++) { const [cx, cy, r] = [[1279, -545, 5.5], [1277, -562, 5], [1268, -555, 4], [1300, -556, 3.5], [1248.6, -558, 2.2]][i % 5], a = i * 2.39, q = Math.sqrt(rnd(i, 21)) * r; D.flat(o(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .8, .22 + rnd(i, 22) * .2, POND + .03 + (i % 7) * .002, 6), LEAF[i % 2]); }
}

// --- the park next door: a walk with flat roofs edged in green tiles, a hall by the water
const GO = [[1296.6, -531.2], [1328, -530.9]];
function park(F, D) {
  const flat = (P, z0, z1, d) => { skirt(F, D, P, 0, d, z0, z1, .15, GREEN, { step: .4, deep: .9, n: 6 }); F.flat([[d, d], [P.W - d, d], [P.W - d, P.L - d], [d, P.L - d]].map(([u, v]) => P(u, v, z1 - .01)), GREY).flat([[.8, .8], [P.W - .8, .8], [P.W - .8, P.L - .8], [.8, P.L - .8]].map(([u, v]) => P(u, v, z0 - .29)), GREEN.soffit, false); };
  const legs = (path, z, foot, every = 3) => { for (let i = 0; i + 1 < path.length; i++) { const f = frame(path[i], path[i + 1]), n = Math.max(1, Math.round(f.l / every)); for (let k = 0; k <= n; k++) { const p = f(f.l * k / n, 0); post(F, p[0], p[1], foot, z, .17, GREY, D ? 10 : 5); } F.block(f, -.15, z - .3, f.l + .15, z, -.14, .14, GREY, { back: true }); } };
  flat(plot([1292.4, -531], .008, 4.3, 21.2), 8.35, 9.2, 1.1); flat(plot([1296.5, -531.4], -.005, 31.4, 4), 8.35, 9.18, 1.1); flat(plot([1309.4, -537], -.005, 9, 5.8), 8.35, 9.16, 1.1); flat(plot([1318.2, -538.5], -.005, 9.8, 7.3), 8.35, 9.14, 1.1);
  legs([[1296, -511], [1296, -530.8], [1309.8, -531]], 8.2, 4.4); legs([[1309.8, -531], [1309.8, -541.4], [1318, -541.5], [1318.6, -538.1], [1327.4, -538.1]], 8.2, 4.4); F.prism([[1314, -534.6], [1317, -534.6], [1317, -532.4], [1314, -532.4]], 9.1, 10.6, PANE, GREY);
  hall(F, D, plot([1318.6, -542.4], T, 7.4, 10), 0, 8.5, 10.4, { gi: 2, lift: .3, m: GREEN, step: .4 }); F.block(frame([1310, -541.7], [1318.4, -541.8]), 0, 3.4, 8.4, 4.75, -.3, .2, STONE, { back: true }); if (D) rail(D, frame([1310, -541.6], [1318.4, -541.7]), .2, 8.2, 4.75, GREY);
  // white walls behind the walk
  for (const [a, b] of [[[1292.9, -510], [1292.9, -527]], [[1296.6, -527.9], [1327.6, -528.1]]]) F.block(frame(a, b), 0, 3.9, Math.hypot(a[0] - b[0], a[1] - b[1]), 8.3, -.12, .12, WHITE, { back: true }); if (D) for (let k = 0; k < 6; k++) { const f = frame([1327.6, -528.1], [1296.6, -527.9]); lattice(D, D, f, 3 + k * 5, 6.4, .5, k, .13); lattice(D, D, (u, z, d = 0) => f(6 + k * 10 - u, z, -d), 3 + k * 5, 6.4, .5, k, .13); }
}
const OUTER = [[[[1231, -577.5], [1251.8, -578.1]], 4.5, 9.65, 0], [[[1218, -566.6], [1217.9, -577.1], [1231, -577.5], [1231.1, -567.2]], 4.5, 9.65, 0], [[[1263.4, -529.6], [1277.6, -529.9]], 4.6, 9.2, 4.5], [[[1281.2, -529.9], [1292.6, -530.4]], 4.6, 9.2, 4.5], [[[1216, -555], [1216.1, -556.4], [1218.4, -556.4]], 4.3, 9.4, 0], [[[1252, -578.4], [1252, -585], [1264, -585], [1268, -584.6], [1287, -585.4]], 4.3, 7.7, 0], [[[1289.6, -586.6], [1339, -588], [1339, -572], [1335.3, -572], [1335.2, -565.4]], 4.3, 7.7, 5.5]];
const outer = (F, D) => { for (const [p, a, b, w] of OUTER) white(F, D, p, a, b, { windows: w }); };

const tone = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2).concat(1);

// the edge of the pond, from the map: shrubs stay on its dry side
const EDGE = [[1243.1, -571.7], [1238.7, -567.3], [1238.9, -560.2], [1242.2, -558.1], [1247.1, -551.6], [1245.1, -546.8], [1253.2, -546.6], [1260.9, -545.1], [1266.2, -548.6], [1271.8, -547.2], [1274.6, -543.3], [1274.1, -538.5], [1283.3, -538.7], [1292.0, -540.7], [1289.8, -546.0], [1296.9, -552.2], [1302.8, -550.6], [1308.2, -547.5], [1308.6, -545.7], [1309.9, -544.3], [1312.6, -543.8], [1317.6, -544.1], [1325.6, -545.3], [1325.8, -550.5], [1323.6, -551.5], [1323.1, -555.6], [1321.0, -556.3], [1318.1, -550.7], [1308.6, -551.8], [1305.0, -553.4], [1305.7, -557.4], [1308.7, -559.9], [1301.0, -564.7], [1292.2, -568.5], [1286.2, -567.0], [1275.6, -566.9], [1272.1, -566.3], [1268.7, -568.9], [1262.5, -570.3], [1259.6, -570.0], [1248.4, -571.3], [1246.2, -572.4]];
const wet = (x, y) => { let w = false; EDGE.forEach(([a, b], i) => { const [c, d] = EDGE[(i + 1) % EDGE.length]; if ((b > y) !== (d > y) && x < a + (y - b) / (d - b) * (c - a)) w = !w; const l = Math.hypot(c - a, d - b), t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l / l)); if (Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t) < .5) w = w || 1; }); return w; };

export function build(s) {
  const part = (x, y, r, make, z = 7) => ({ at: [x, y, z], r, far: (q) => { const F = new Front(q); make(F, null, s); F.done(); }, near: (q) => { const F = new Front(q); make(F, new Front({ raw() {} }), s); F.done(); }, fine: (q) => { const D = new Front(q); make(new Front({ raw() {} }), D, s); D.done(); } });
  later(s, [part(1234, -552, 32, halls), part(1243, -555, 28, walks), part(1262, -555, 28, pavilions), part(1262, -556, 32, rocks), part(1262, -552, 40, ground), part(1311, -528, 24, park), part(1276, -562, 65, outer)], { size: 3, spread: 45 });
  for (const [p, , top] of OUTER) s.solid(p, top, false); for (const [P, , , , k] of HALLS.slice(0, 3)) s.solid([[1.3, 1.3], [P.W - 1.3, 1.3], [P.W - 1.3, P.L - 1.3], [1.3, P.L - 1.3]].map(([u, v]) => P(u, v, 0).slice(0, 2)), 9); s.solid([[1216.6, -539.2], [1238, -539.2], [1238, -530], [1216.6, -531]], 9);
  s.solid([[1292.9, -510], [1292.9, -527]], 8.3, false); s.solid([[1296.6, -527.9], [1327.6, -528.1]], 8.3, false);
  // azaleas, junipers and bamboo between the rocks
  BANK.forEach(([x, y], i) => { for (let k = 0; k < 2; k++) { const a = rnd(i, k, 31) * 6.3, q = 1.6 + rnd(i, k, 32), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; if (!wet(px, py) && Math.hypot(px - 1253, py + 567) > 6.5 && Math.hypot(px - 1287, py + 558) > 3) s.shrub(px, py, 4.5, .55 + rnd(i, k, 33) * .5, .6 + rnd(i, k, 34) * .7, tone(['#56753a', '#6f7f3c', '#3f6238', '#8d4a34'][(i + k) % 4])); } });
  for (const [x, y, r, h, c] of [[1241.4, -546.4, .8, 1.1, '#4c6e38'], [1251.8, -545.2, .9, 1, '#5f7c3c'], [1254.6, -543, .6, 1.4, '#3f6238'], [1235.6, -546.5, 1, 1.4, '#4c6e38'], [1235, -558.5, 1, 1.5, '#6d8a45'], [1224.2, -571.2, .5, 2.6, '#7c9a4a'], [1225, -571.8, .5, 2.3, '#86a452'], [1229.4, -571, .5, 2.5, '#7c9a4a'], [1284.4, -561.6, .8, 1.9, '#8fa050'], [1290, -561, .9, 1.6, '#7f9448']]) s.shrub(x, y, 4.5, r, h, tone(c));
  for (const [x, y, z] of [[1253.2, -567.2, 7.8], [1287.1, -558.4, 8], [1238.6, -550.9, 9.6], [1258.2, -545.5, 7.8], [1256.6, -554.6, 7.8], [1240, -575.6, 7.8], [1214.8, -535.5, 7.2], [1314, -533, 8]]) s.lamp(x, y, z, z - 4.9, { reach: 7, power: .8, glow: false });
}
