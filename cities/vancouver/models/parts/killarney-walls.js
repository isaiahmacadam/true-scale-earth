// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The walls of Killarney Manor with their windows and corner balconies, the cornice, the roofs and the storey that was set on top.
// Source: outline and heights from the laser scan of 2016. The court towards Point Grey Road and the northern ends of both wings are measured in photos (see killarney-parts.js).
// Estimated: the windows towards Bayswater Street, Tatlow Park and West 2nd Avenue, which repeat those of the front, the back door, and the walls of the top storey.
// 3D made with: Claude Opus 5.6
import { DOOR, EDGE, FOOT, LAST, NO, RIM, ROOF, ROUND, ROWS, SLABS, SOFFIT, WALL, alu, band, black, brick, deck, flat, frame, gap, inset, iron, make, on, opening, P, pane, plinth, pt, reveal, rim, rod, side, siding, smooth, tar, trim, twice, wall, white, window } from './killarney-parts.js';

const Q = Math.SQRT1_2, UP = [1, 2, 3];
// Metres along a wall, eastern version: [kind, from, to, hoods over the rows]. The first two are measured, the others repeat them
const FRONT = [['pair', 2.74, 4.62], ['pair', 6.78, 8.62], ['triple', 10.72, 13.84, [1, 3]]], NORTH = [['triple', 3.75, 6.77, UP]], COURT = [['triple', 1.4, 4.4, [1, 3]], ['pair', 6.1, 7.95], ['pair', 10.2, 12.05]];
const SIDES = [[0, [['pair', 2.2, 4.05], ['pair', 6.1, 7.95], ['triple', 9.4, 12.4, [1, 3]]]], [1, [['triple', 1.8, 4.8, UP], ['pair', 7.2, 9.05], ['pair', 11, 12.85]]], [2, [['pair', 2, 3.85], ['triple', 6.2, 9.2, UP], ['pair', 11.6, 13.45]]], [6, COURT], [7, [['pair', 2.9, 4.75]]], [8, COURT.map(([k, a, b, h]) => [k, 14.1 - b, 14.1 - a, h])], [12, [['pair', 2.4, 4.25], ['triple', 6.9, 9.9, UP], ['pair', 12.6, 14.45]]], [13, NORTH], [14, FRONT]];
const SLIM = ['pair', 15.88, 17], NOOK = { north: [9.62, 99], front: [0, 1.7], z: 21.7 };      // the narrow windows beside the stair; the corner that is cut out behind the balconies
const list = (i, span, e) => (SIDES.find(([k]) => k === i)?.[1] || []).flatMap(([kind, a, b, hoods = []]) => [...UP.map((r) => [kind, ...span(a, b), r, hoods.includes(r)]), i === 13 ? null : ['low', ...span((a + b) / 2 - .92, (a + b) / 2 + .92), 0]].filter(Boolean)).concat(i === 14 ? UP.map((r) => [SLIM[0], ...span(SLIM[1], SLIM[2]), r]) : []);

function face(F, f, wins, id, holes = []) {
  wall(F, f, 0, f.l, FOOT, 22.5, [...(F.far ? [] : wins.map(opening)), ...holes], white); wins.forEach((w, k) => window(F, f, w, id * 40 + k)); if (!F.far) F.rect(f, 0, FOOT, f.l, 11.3 - (id === 14 || id === 13 || id === 16 || id === 17 ? .75 : 0), .012, plinth);
}
const nook = (i, f, span) => { const [a, b] = NOOK[i === 13 ? 'north' : 'front'], [p, q] = span(a, Math.min(b, f.l)); return [flat((p + q) / 2, (q - p) / 2, SLABS[0], NOOK.z), 0]; };
const walls = (keys) => (F) => { for (const i of keys) twice(i, (f, span, e) => face(F, f, list(i, span, e), e > 0 ? i : LAST - i, i > 12 ? [nook(i, f, span)] : [])); };

// The balconies: seen from above a strip with round ends round the corner of the wing, and the space behind it that is cut out of the corner
const A = [15.96, 32.13], B = [15.96, 31.84], C = [13.91, 29.79], D = [12.78, 30.92], K = [13.98, 32.13], OUT = .62, ENDS = [16.42, 12.2];
function strip(out) {      // the outer edge of the slab, from the north side round the corner
  const l = [ENDS[0] - K[0], (K[0] - ENDS[1]) / Q], bow = (x) => out * Math.sqrt(Math.max(0, 1 - ((OUT + .2 - Math.min(x, OUT + .2)) / (OUT + .2)) ** 2)), xs = [0, .04, .14, .3, .52, .82]; return [...xs.map((x) => [ENDS[0] - x, K[1] + bow(x)]), [K[0] - out * Math.tan(Math.PI / 8), K[1] + out], ...xs.toReversed().map((x) => { const t = l[1] - x, o = bow(x); return [K[0] - (t + o) * Q, K[1] - (t - o) * Q]; })];
}
function balconies(F, s) {
  for (const e of [1, -1]) {
    const m = (l) => on(l.map(([u, v]) => [e * u, v])), W = (a, b) => e > 0 ? P.wall(a, b) : P.wall([-b[0], b[1]], [-a[0], a[1]]), back = W(B, C), right = W(C, D), left = W(A, B), lo = SLABS[0] - .45, hole = [A, K, D, C, B];
    for (const w of [back, right, left]) F.rect(w, 0, lo, w.l, NOOK.z, 0, smooth); F.flat(m(hole).map((p) => [...p, NOOK.z]), smooth, false);
    for (const z of SLABS) {
      const o = strip(OUT), base = [[ENDS[1], ENDS[1] + 18.15], K, [ENDS[0], K[1]]], poly = m([...o, ...base]); F.flat(poly.map((p) => [...p, z]), deck).flat(poly.map((p) => [...p, z - .45]), smooth, false).flat(m(hole).map((p) => [...p, z]), deck).flat(m(hole).map((p) => [...p, z - .45]), smooth, false);
      for (let i = 1; i < o.length; i++) { const w = W(o[i - 1], o[i]); F.rect(w, 0, z - .36, w.l, z + .02, 0, black).rect(w, 0, z - .45, w.l, z - .36, 0, smooth); }
      // the glass door, two leaves in a frame of aluminium
      const [a, b] = e > 0 ? [.3, 2.62] : [back.l - 2.62, back.l - .3], g = [a, z + .06, b, z + 2.08], h = (a + b) / 2, id = z * 10 + e; F.rect(back, ...g, .05, pane(id, 1)); if (F.far) { F.block(back, a - .1, z, b + .1, z + .9, 1.95, 1.97, gap, NO); continue; }
      F.rect(back, h, g[1], b, g[3], .056, pane(id, 2)); for (const q of [[a - .05, g[1], a, g[3] + .05], [b, g[1], b + .05, g[3] + .05], [h - .035, g[1], h + .035, g[3]], [a, g[3], b, g[3] + .05], [a, z, b, g[1]]]) F.bar(back, ...q, .0, .1, alu);
      // the railing of thin bars, with a lyre in the middle of both halves
      F.fine(() => {
        const l = strip(OUT - .06).map(([u, v]) => pt(e * u, v)), at = (p, h) => [...p, z + h]; let rest = .06; for (let i = 1; i < l.length; i++) {
          const [p, q] = [l[i - 1], l[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), long = L > .9; rod(F, at(p, .98), at(q, .98), .017, iron, 4); rod(F, at(p, .1), at(q, .1), .01, iron, 4);
          for (; rest < L; rest += .135) { const t = rest / L, x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; if (!long || Math.abs(rest - L / 2) > .16) rod(F, at(x, .1), at(x, .98), .007, iron, 3); } rest -= L;
          if (long) lyre(F, (u, h) => at([p[0] + (q[0] - p[0]) * (.5 + u / L), p[1] + (q[1] - p[1]) * (.5 + u / L)], h), .1, .98, iron);
        }
      });
    }
  }
}
// A lyre of thin iron between two rails: two curls that lean on each other. at(u, h): a place in its plane
export function lyre(F, at, h0, h1, st, w = .15, r = .007) {
  const h = h1 - h0, half = [[.02, .02], [.5, .12], [.95, .3], [.8, .5], [.35, .68], [.2, .82], [.45, .95], [.8, .9], [.75, .78]].map(([u, z]) => [u * w, h0 + z * h]); for (const e of [-1, 1]) for (let i = 1; i < half.length; i++) rod(F, at(e * half[i - 1][0], half[i - 1][1]), at(e * half[i][0], half[i][1]), r, st, 3); rod(F, at(0, h0), at(0, h0 + h * .7), r, st, 3);
}

function crown(F) {
  const p = on(EDGE), z = RIM; F.cornice(p, F.far ? [[0, 22.42], [.42, 22.52], [.42, z], [-.2, z], [-.2, ROOF - .02]] : [[0, 22.36], [.05, 22.39], [.09, 22.47], [.36, 22.5], [.36, 22.55], [.42, 22.56], [.42, 22.62]], smooth); if (!F.far) F.cornice(p, [[.42, 22.62], [.44, 22.64], [.44, 22.78], [.4, z], [-.2, z], [-.2, ROOF - .02]], rim);
  F.flat(inset(p, .15).map((q) => [...q, ROOF]), tar);
  // the round front of the canopy, with a fine groove, and its underside
  const arc = EDGE.filter(([u, v]) => v > 21 && Math.abs(u) < 3.6 && Math.abs(Math.hypot(u, v - ROUND.v) - (ROUND.r - .42)) < .2);
  for (let i = 1; i < arc.length; i++) { const w = P.wall(arc[i - 1], arc[i]); F.rect(w, 0, SOFFIT, w.l, 22.5, 0, smooth); if (!F.far) F.rect(w, 0, 21.9, w.l, 21.925, .012, gap); }
  F.flat(on([...arc, [-DOOR + 18.146, DOOR], [DOOR - 18.146, DOOR]]).map((q) => [...q, SOFFIT]), smooth, false);
}

// The storey on top: measured are its outline and height, and from the front its round middle with a ribbed underside
const TOP = 24.86, HALF = [[3, 8.6], [7.6, 8.9], [17.5, 18.7], [17.5, 19.7], [14.7, 23], [12, 23], [8.7, 19.7], [3.2, 19.4]], CAP = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * 3.1, 18 + Math.sin(i * Math.PI / 12) * 3.1]);
function upstairs(F) {
  const o = on([...HALF, ...HALF.map(([u, v]) => [-u, v]).reverse()]), w = inset(o, .55); F.prism(o, 24.5, TOP, band, tar, true); w.forEach((a, i) => {
    const f = frame(a, w[(i + 1) % w.length]); F.rect(f, 0, ROOF - .02, f.l, 24.52, 0, siding); if (f.l < 2) return; const n = Math.max(1, Math.floor(f.l / 3.4)); for (let k = 0; k < n; k++) { const m = f.l * (k + .5) / n, q = [m - .8, 22.95, m + .8, 24.2]; F.rect(f, ...q, .05, pane(i, k, 77)); if (!F.far) for (const b of [[q[0] - .05, q[1], q[0], q[3]], [q[2], q[1], q[2] + .05, q[3]], [m - .03, q[1], m + .03, q[3]], [q[0] - .05, q[3], q[2] + .05, q[3] + .06], [q[0] - .05, q[1] - .06, q[2] + .05, q[1]]]) F.bar(f, ...b, 0, .1, trim); }
  });
  F.prism(on(CAP), 24.44, TOP + .06, band, tar).flat(on(CAP).map((p) => [...p, 24.44]), siding, false); F.prism(on([[-2.5, 9.2], [1.5, 9.2], [1.5, 11.5], [-2.5, 11.5]]), TOP - .05, 26.75, siding, tar);
  F.fine(() => { for (const [u, v, h, r] of [[-15, -20, .7, .1], [14, -22, .6, .12], [6, -8, .8, .15], [-5, -14, .6, .1], [18, 26, .5, .1], [-19, 27, .6, .12], [-9, 6, .7, .1]]) { const p = pt(u, v); F.s.rod([...p, ROOF - .05], [...p, ROOF + h], r, alu, 8); } });
}

// the back door in the southern notch
function rear(F) { const f = side(LAST + 1), m = f.l / 2, id = 91, g = 10.9; face(F, f, UP.map((r) => ['pair', m - .92, m + .92, r]), id); F.block(f, m - .62, g, m + .62, g + 2.25, 0, .06, trim, NO).rect(f, m - .5, g + .05, m + .5, g + 2.12, .075, pane(id)).block(f, m - 1.2, g + 2.45, m + 1.2, g + 2.6, 0, 1, smooth, { back: true }); }

export function base(s) { s.solid(on(WALL), ROOF); }
export const parts = [
  make([...pt(9, 25), 16], 14, walls([14])), make([...pt(0, 26), 16], 28, (F, s) => { walls([12, 13])(F); balconies(F, s); }), make([...pt(0, 4), 16], 27, (F) => { walls([6, 7, 8, 9, 10, 11])(F); }), make([...pt(0, -24), 16], 30, (F) => { walls([0, 1, 2, 3, 4, 5])(F); rear(F); }), make([...pt(0, 0), 23], 40, (F) => { crown(F); upstairs(F); }),
];
export const blocks = [[on(inset(WALL, .3)), 9.5, 22.6]];
