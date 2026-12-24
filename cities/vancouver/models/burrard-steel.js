// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The steel of Burrard Bridge: the arched truss over the main span and the deep trusses below the road on either side of it.
// Measured in the 2016 federal laser scan: planes and frames of the truss, its struts and slanting ties, the width of its beams.
// Laced faces, cross bars, gussets, portals: photos on Wikimedia Commons, looked at 2026-12-24: "Burrard ne approach.jpg", 2008,
// "Burrard Bridge from the east.jpg", Ymblanter, 2019, "Burrard Street Bridge May 2011.jpg", Matthew Grapengieser. Guessed: the
// crosses and the deep beams below the road, their sizes, how many panels the side spans have. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front } from '../../../src/world/front.js';
import { Steelwork, add, domes, heads, minus, unit } from '../../../src/world/lattice.js';

const steel = { c: '#6b7875', r: .6, finish: FINISH.steel }, bars = { c: '#74817c', r: .6, finish: FINISH.steel }, under = { c: '#5b6666', r: .7, finish: FINISH.steel }, thin = { c: '#65716f', r: .65, finish: FINISH.steel }, head = { c: '#7c8985', r: .55 };
export const PLANE = 9.93, FRAMES = [[20.6, 39.7], [29.65, 43], [38.7, 45], [47.75, 45.8], [56.8, 45.9], [65.85, 45.7], [74.9, 44.9], [83.95, 42.8], [93, 39.9]];      // metres along the bridge, top of the beam above the sea
const SPANS = [[4.2, -62.4], [-62.4, -115.2], [108.95, 174.4], [174.4, 227.7]], SIDE = 7.6, HALVES = 8, UP = [0, 0, 1];

// at: P(t, o, z) along the bridge, across it and up; D(t): height of the road; U and W: the directions along and across
export function steelwork({ P, D, U, W }) {
  const jobs = [], job = (t, make) => jobs.push([t, make]), mix = (a, b, k) => a + (b - a) * k;
  const beam = (t, a, b, side, w, d, st, how) => job(t, (B) => B.beam(a, b, side, w, d, st, { bars, ...how })), box = (t, a, b, side, w, d, st = thin) => job(t, (B) => B.box(a, b, side, w, d, st));
  // a pair of plates that joins beams, on both sides of a plane, corners [t, z]
  const gusset = (t, o, apart, poly, gap = .24) => job(t, (B) => { for (const k of [-1, 1]) { const p = poly.map(([a, z]) => P(a, o + k * apart / 2, z)), n = [W[0] * k, W[1] * k, 0]; B.sheet(p, steel, .024, true); if (B.rivets && gap) { const m = p.reduce((q, v) => add(q, v, 1 / p.length), [0, 0, 0]); p.forEach((v, i) => { const e = (q) => add(add(q, minus(m, q), .09), n, .014); B.row(e(v), e(p[(i + 1) % p.length]), n, gap); }); } } });
  // what carries the road: a deep beam across, its ends that hold the sidewalk, and long beams on top of it
  const floor = (t, o, edge) => {
    box(t, P(t, -o, D(t) - 2.12), P(t, o, D(t) - 2.12), UP, 1.3, .36, under); job(t, (B) => { for (const e of [-1, 1]) { const q = [[o, -1.45], [edge, -1.45], [edge, -1.9], [o, -2.75]].map(([a, z]) => P(t, e * a, D(t) + z)); if (B.far) B.box(P(t, e * o, D(t) - 1.9), P(t, e * edge, D(t) - 1.7), UP, .8, .3, under); else B.sheet(q, under, .05).box(q[3], q[2], U, .32, .05, under); } });
  };
  const long = (a, b, o) => { for (let i = -3; i <= 3; i++) box((a + b) / 2, P(a, o * i / 3.6, D(a) - 1.7), P(b, o * i / 3.6, D(b) - 1.7), W, .26, .56, under); };

  // --- the arched truss ---------------------------------------------------------------------------------------------------
  const F = FRAMES, last = F.length - 1, line = [[12.7, 31.55], ...F.map(([t, z]) => [t, z - .4]), [100.5, 31.5]], arch = (t) => { let i = 1; while (i < line.length - 1 && line[i][0] < t) i++; const [a, b] = [line[i - 1], line[i]]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); };
  for (const o of [-PLANE, PLANE]) {
    for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]]; beam((a[0] + b[0]) / 2, P(a[0], o, a[1]), P(b[0], o, b[1]), W, 1.3, .8, steel, { lace: ['plate', 'x'], pitch: .95, bar: .085, edge: .16, studs: 0 }); }
    F.forEach(([t, z], i) => {
      beam(t, P(t, o, D(t) - 1.4), P(t, o, z - .75), W, .54, .46, steel, { pitch: .43, studs: 10 });
      gusset(t, o, .6, [[t - 1, arch(t - 1) - .3], [t - .55, z - 2], [t + .55, z - 2], [t + 1, arch(t + 1) - .3]].map(([a, h]) => [a, h])); gusset(t, o, .6, [[t - .85, D(t) - .1], [t + .85, D(t) - .1], [t + .42, D(t) + 1.15], [t - .42, D(t) + 1.15]]);
      const d = i < 4 ? 1 : i > 4 ? -1 : 0; if (d) { const n = F[i + d][0]; beam((t + n) / 2, P(n, o, D(n) - .1), P(t, o, z - .6), W, .48, .4, steel, { pitch: .42, studs: 6 }); }
      // rows of rivets along the edges of the posts, where one walks past
      job(t, (B) => { if (B.rivets) for (const k of [-1, 1]) for (const e of [-1, 1]) B.row(P(t + e * .18, o + k * .286, D(t) + 1.2), P(t + e * .18, o + k * .286, D(t) + 6.4), [W[0] * k, W[1] * k, 0], .24); });
    });
    for (let i = 0; i < last; i++) beam((F[i][0] + F[i + 1][0]) / 2, P(F[i][0], o, D(F[i][0]) - 2.3), P(F[i + 1][0], o, D(F[i + 1][0]) - 2.3), W, .8, .7, under, { lace: ['plate', 'ties'], bars: under, pitch: .7, studs: 0 });
  }
  F.forEach(([t, z], i) => {
    const side = PLANE - .3, end = i === 0 ? -1 : i === last ? 1 : 0; floor(t, PLANE, 13.05);
    if (end) {      // a portal: a deep beam that leans with the last post, rounded off into it on both sides
      const foot = i ? line.at(-1) : line[0], v = unit([foot[0] - t, foot[1] - z + .4]), at = (o, d, k = 0) => P(t + v[0] * d - v[1] * k * end, o, z - .4 + v[1] * d + v[0] * k * end); box(t, at(-side, .95), at(side, .95), minus(at(0, 1), at(0, 0)), 1.55, .5, steel);
      job(t, (B) => { for (const e of [-1, 1]) for (const k of [-.2, .2]) B.sheet([at(e * side, 1.7, k), ...Array.from({ length: 9 }, (_, n) => { const a = n / 8 * Math.PI / 2; return at(e * (side - 2.7 * (1 - Math.sin(a))), 1.7 + 2.3 * (1 - Math.cos(a)), k); })], steel); });
    } else {      // a laced beam across the top, a plain one below it, and three crosses between them
      const low = 38.6, top = z - .85; beam(t, P(t, -side, z - .4), P(t, side, z - .4), UP, .8, .42, steel, { pitch: .62, bar: .07, edge: .12, studs: 0 }); box(t, P(t, -side, low), P(t, side, low), UP, .3, .34, steel);
      for (let n = 0; n < 3; n++) { const a = mix(-side, side, n / 3), b = mix(-side, side, (n + 1) / 3); box(t, P(t - .05, a, low), P(t - .05, b, top), UP, .13, .07); box(t, P(t + .05, a, top), P(t + .05, b, low), UP, .13, .07); }
    }
    // crosses that lie on top of the truss, each over two panels
    if (i < last && i % 2 === 0) { const n = F[i + 2]; for (const k of [-1, 1]) for (const [a, b, q] of [[F[i], F[i + 1], -1], [F[i + 1], n, 0]]) beam((a[0] + b[0]) / 2, P(a[0], k * q * PLANE, a[1] - .5 - (k > 0) * .02), P(b[0], k * (q + 1) * PLANE, b[1] - .5 - (k > 0) * .02), W, .34, .24, steel, { lace: [null, 'x'], pitch: .36, bar: .05, edge: .07, studs: 0 }); }
    if (i < last) { const n = F[i + 1], m = (t + n[0]) / 2; box(m, P(t, 0, z - .5), P(n[0], 0, n[1] - .5), W, .24, .24); floor(m, PLANE, 13.05); long(t, n[0], PLANE); for (const k of [-1, 1]) box(m, P(t, k * PLANE, D(t) - 2.85), P(n[0], -k * PLANE, D(n[0]) - 2.85), W, .22, .16, under); }
  });
  for (const [a, b] of [[12.7, 20.6], [93, 100.5]]) { long(a, b, PLANE); for (const o of [-PLANE, PLANE]) box((a + b) / 2, P(a, o, D(a) - 2.3), P(b, o, D(b) - 2.3), W, .8, .7, under); }

  // --- the trusses below the road, on both sides of the gateways ----------------------------------------------------------
  for (const [a, b] of SPANS) {
    const da = D(a), db = D(b), T = (i) => mix(a, b, i / HALVES), R = (i) => mix(da, db, i / HALVES), hi = (i, o) => P(T(i), o, R(i) - 3.1), lo = (i, o) => P(T(i), o, R(i) - 13.2);
    for (const o of [-SIDE, SIDE]) for (let i = 0; i <= HALVES; i++) {
      const even = i % 2 === 0, t = T(i); if (even) beam(t, lo(i, o), hi(i, o), W, .5, .44, steel, { pitch: .66, bar: .075, studs: 0 }); else box(t, lo(i, o), hi(i, o), W, .3, .22, steel); if (even) gusset(t, o, .64, [[t - 1.1, R(i) - 13.3], [t + 1.1, R(i) - 13.3], [t + .7, R(i) - 11.9], [t - .7, R(i) - 11.9]], 0); else gusset(t, o, .64, [[t - 1.1, R(i) - 3], [t - .7, R(i) - 4.4], [t + .7, R(i) - 4.4], [t + 1.1, R(i) - 3]], 0);
      if (i === HALVES) continue; const m = T(i + .5); beam(m, hi(i, o), hi(i + 1, o), W, .62, .6, steel, { lace: ['plate', 'z'], pitch: .62, studs: 0 }); beam(m, lo(i, o), lo(i + 1, o), W, .7, .62, steel, { lace: ['plate', 'ties'], pitch: .7, studs: 0 });
      beam(m, even ? lo(i, o) : hi(i, o), even ? hi(i + 1, o) : lo(i + 1, o), W, .56, .44, steel, { pitch: .74, bar: .08, studs: 0 });
    }
    for (let i = 0; i <= HALVES; i++) {
      const t = T(i), even = i % 2 === 0; if (i || a < -9 || a > 113) floor(t, SIDE, 12.1); beam(t, lo(i, -SIDE), lo(i, SIDE), UP, even ? .56 : .4, .34, steel, { pitch: .8, bar: .07, studs: 0 }); if (even) for (const k of [-1, 1]) box(t, add(lo(i, k * SIDE), U, k * .06), add(hi(i, -k * SIDE), U, k * .06), UP, .2, .1);
      if (i === HALVES) continue; const m = T(i + .5); floor(m, SIDE, 12.1); long(t, T(i + 1), SIDE * 1.3); const q = even ? -1 : 0; for (const k of [-1, 1]) beam(m, add(lo(i, k * q * SIDE), UP, -.12 - (k > 0) * .03), add(lo(i + 1, k * (q + 1) * SIDE), UP, -.12 - (k > 0) * .03), W, .38, .22, steel, { lace: [null, 'z'], pitch: .5, studs: 0 });
    }
  }

  // jobs along the bridge: how is 'far' for closed boxes, 'near' for laced beams, 'fine' for the rivets
  return jobs.map(([t, make]) => ({ t, put: (site, how) => { const G = new Front(site), R = heads(), B = new Steelwork(G, { far: how === 'far', rivets: how === 'fine' ? R : null }); G.mute = how === 'fine'; make(B); G.done(); if (R.index.length) site.kit.add(domes(R), head); } }));
}
