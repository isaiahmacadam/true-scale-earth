// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The steel of Granville Bridge (1954): seven spans of trusses below the road, curved like an arch over the water.
// Source of the places: 2016 federal laser scan (piers, lower edge, road). Which way the slanted beams run, closed boxes, rivets,
// joints: photos on Wikimedia Commons, looked at 2026-12-24: "Granville Street Bridge 2018.jpg", Wpcpey, "Underside of Granville Bridge
// from the Sandbar restaurant 01.jpg" and 02, Joe Mabel, 2010, "Granville Street Bridge from below.jpg", Ymblanter, 2019. Guessed: how
// deep the trusses are between the piers, the number of panels, crossed flat bars over the island, brackets, the lighter beams.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { Front } from '../../../../src/world/front.js';
import { Steelwork, add, domes, heads, minus, unit } from '../../../../src/world/lattice.js';

const steel = { c: '#a9afaa', r: .55, finish: FINISH.steel }, bars = { c: '#adb2ac', r: .55, finish: FINISH.steel }, light = { c: '#9da39e', r: .6, finish: FINISH.steel }, under = { c: '#626a69', r: .7, finish: FINISH.steel }, head = { c: '#b6bab4', r: .5 }, hole = { c: '#23282a', r: .9 };
export const PLANE = 9.1, EDGE = 15.5, FOOT = 13.7, HIGH = 2.45;      // metres: trusses and edge from the middle, the feet on the great piers above the sea, the upper beam below the road
// a span: from, to (metres along the bridge), how many panels, and how deep the truss hangs at each of them, counted from the great pier
const MAIN = [0, 14.8, 10.3, 7.75, 7.5, 7.4, 7.4, 7.6], SIDE = [0, 19.2, 14.8, 13.5];
export const SPANS = [
  { a: 154.5, b: 47.3, n: 12, deep: (i) => SIDE[i] ?? 12.1 }, { a: 154.5, b: 275.5, n: 14, deep: (i) => MAIN[Math.min(i, 14 - i)], wide: 9.4 }, { a: 275.5, b: 390.5, n: 12, deep: (i) => SIDE[i] ?? 12.6 },
  { a: 390.5, b: 422.5, n: 4, lace: true }, { a: 422.5, b: 486.5, n: 8, lace: true }, { a: 486.5, b: 515, n: 4, lace: true }, { a: 515, b: 585, n: 8, lace: true },
];
const FLAT = 12.6, GATE = 486.5;      // the crossbeam of a gateway stands here in place of a floor beam
// metres along the bridge where panel i of a span ends. Over the water the three panels beside each pier are wider than the others
export const place = ({ a, b, n, wide }, i) => { if (!wide) return a + (b - a) * i / n; const w = (b - a - 6 * wide) / (n - 6); return a + Math.min(i, 3) * wide + Math.max(0, Math.min(i, n - 3) - 3) * w + Math.max(0, i - n + 3) * wide; };
export const lower = (span, i, D) => { const d = span.deep?.(i) ?? FLAT; return d ? D(place(span, i)) - HIGH - d : FOOT; };

// at: P(t, o, z) along the bridge, across it and up; D(t): height of the road; U and W: the directions along and across
export function steelwork({ P, D, U, W }) {
  const jobs = [], UP = [0, 0, 1], job = (t, make) => jobs.push([t, make]), box = (t, a, b, side, w, d, st = light, how) => job(t, (B) => B.box(a, b, side, w, d, st, how)), near = (t, make) => job(t, (B) => { if (!B.far) make(B); });
  const beam = (t, a, b, side, w, d, st, how) => job(t, (B) => B.beam(a, b, side, w, d, st, { bars, studs: 0, ...how })), top = (t, o) => P(t, o, D(t) - HIGH);
  // oval openings in a closed beam, on the sides that look along the bridge
  const ovals = (t, a, b, d) => near(t, (B) => { const e = unit(minus(b, a)), l = Math.hypot(...minus(b, a)), s = W, u = [e[1] * s[2] - e[2] * s[1], e[2] * s[0] - e[0] * s[2], e[0] * s[1] - e[1] * s[0]], n = Math.max(2, Math.round(l / 2.6)); for (let k = 0; k < n; k++) for (const f of [-1, 1]) { const c = add(add(a, e, l * (k + .5) / n), u, f * (d / 2 + .006)), p = Array.from({ length: 8 }, (_, i) => { const q = i / 8 * Math.PI * 2; return add(add(c, e, Math.cos(q) * .2), s, Math.sin(q) * .12 * f); }); for (let i = 1; i < 7; i++) B.F.tri(p[0], p[i + 1], p[i], hole); } });
  // a pair of plates where beams meet, corners [t, z] in a plane across `o`, with rows of rivets on the outer one
  const gusset = (t, o, apart, poly) => near(t, (B) => { for (const k of [-1, 1]) {
    const p = poly.map(([a, z]) => P(a, o + k * apart / 2, z)), n = [W[0] * k, W[1] * k, 0]; B.sheet(p, steel, .03, true); if (!B.rivets || k * o < 0) continue;
    const m = p.reduce((q, v) => add(q, v, 1 / p.length), [0, 0, 0]); for (const inwards of [.1, .32, .55]) p.forEach((v, i) => { const e = (q) => add(add(q, minus(m, q), inwards), n, .018); B.row(e(v), e(p[(i + 1) % p.length]), n, .26); });
  } });
  // what carries the road at a panel point: a deep beam from truss to truss, and a bracket that tapers out to the edge
  const floor = (t) => {
    box(t, P(t, -PLANE, D(t) - 1.95), P(t, PLANE, D(t) - 1.95), UP, 1, .34, under);
    job(t, (B) => { for (const e of [-1, 1]) { const q = [[PLANE, -1.42], [EDGE, -1.42], [EDGE, -1.72], [PLANE, -2.62]].map(([o, z]) => P(t, e * o, D(t) + z)); if (B.far) B.box(P(t, e * PLANE, D(t) - 1.95), P(t, e * EDGE, D(t) - 1.55), UP, .6, .25, under); else B.sheet(q, under, .05).box(q[3], q[2], U, .34, .05, light); } });
  };

  // the height of the lower beam anywhere: straight from one point to the next
  const line = [...new Map(SPANS.flatMap((s) => Array.from({ length: s.n + 1 }, (_, i) => [place(s, i), lower(s, i, D)])).map((q) => [q[0].toFixed(1), q])).values()].sort((a, b) => a[0] - b[0]);
  const Z = (t) => { let i = 1; while (i < line.length - 1 && line[i][0] < t) i++; const [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }, seen = new Set(), first = (...k) => { const q = k.join(); if (seen.has(q)) return false; seen.add(q); return true; };

  for (const span of SPANS) {
    const { n, lace } = span, T = (i) => place(span, i), lo = (i, o) => P(T(i), o, lower(span, i, D)), hi = (i, o) => top(T(i), o), great = (i) => span.deep?.(i) === 0, heavy = !lace;
    // the points where slanted beams meet below: next to a great pier every one, then every second one
    const beside = (i) => Math.min(great(0) ? i : 9, great(n) ? n - i : 9), low = (i) => beside(i) < (span.wide ? 4 : 3) || i % 2 === (span.wide ? 1 : 0);
    for (const o of [-PLANE, PLANE]) {
      for (let i = 0; i <= n; i++) {
        const t = T(i), a = lo(i, o), b = hi(i, o), big = great(i), z = Z(t), r = D(t) - HIGH, s = (D(t + 1) - D(t - 1)) / 2; if (!first(t.toFixed(1), o)) continue;      // two spans meet here
        if (big || low(i) && heavy) { box(t, a, b, W, big ? 1.05 : .74, big ? 1.1 : .76, steel); ovals(t, a, b, big ? 1.1 : .76); } else if (low(i)) beam(t, a, b, W, .62, .56, steel, { pitch: .74, bar: .07 }); else beam(t, a, b, W, .4, .5, light, { lace: ['ties', 'ties'], pitch: .8, bars: light, edge: .1 });
        if (low(i)) gusset(t, o, heavy ? 1 : .8, big ? [[t - 1.2, z - .5], [t + 1.2, z - .5], [t + 1.6, Z(t + 1.6) + .7], [t + .7, z + 2.9], [t - .7, z + 2.9], [t - 1.6, Z(t - 1.6) + .7]] : [[t - 1.35, Z(t - 1.35) - .44], [t + 1.35, Z(t + 1.35) - .44], [t + 1.25, Z(t + 1.25) + .8], [t + .75, z + 1.8], [t - .75, z + 1.8], [t - 1.25, Z(t - 1.25) + .8]]);
        if (!low(i) || big || beside(i) < 3) gusset(t, o, heavy ? .96 : .8, [[t - 1.35, r + .3 - s * 1.35], [t - .85, r - 1.35], [t + .85, r - 1.35], [t + 1.35, r + .3 + s * 1.35]]);
      }
      for (let i = 0; i < n; i++) {
        const m = (T(i) + T(i + 1)) / 2, by = Math.min(beside(i), beside(i + 1)), w = heavy ? .86 : .7, from0 = great(0) && i < (span.wide ? 3 : 2), from1 = great(n) && i >= n - (span.wide ? 3 : 2);
        box(m, hi(i, o), hi(i + 1, o), W, w, .72, steel); near(m, (B) => B.box(add(hi(i, o), UP, .37), add(hi(i + 1, o), UP, .37), W, w + .24, .05, light)); box(m, lo(i, o), lo(i + 1, o), W, w, by < 3 ? 1 : .84, steel);
        const [p, q] = from0 ? [hi(i, o), lo(i + 1, o)] : from1 ? [lo(i, o), hi(i + 1, o)] : low(i) ? [lo(i, o), hi(i + 1, o)] : [hi(i, o), lo(i + 1, o)];
        if (heavy) { box(m, p, q, W, .74, .82, steel); ovals(m, p, q, .82); } else beam(m, p, q, W, .62, .54, steel, { pitch: .78, bar: .07 });
      }
    }
    // between the two trusses: a laced strut at every point below, crosses in every panel and a leaning cross at every second point
    for (let i = 0; i <= n; i++) {
      const t = T(i); if (first(t.toFixed(1))) {
        if (t !== GATE) floor(t); beam(t, lo(i, -PLANE), lo(i, PLANE), UP, .56, .4, steel, { lace: ['z', 'z'], pitch: .8, bar: .07 });
        if (low(i)) { const d = lower(span, i, D); if (D(t) - HIGH - d > 5) for (const k of [-1, 1]) box(t, add(lo(i, k * PLANE), U, k * .07), add(hi(i, -k * PLANE), U, k * .07), UP, .26, .12); if (great(i)) box(t, P(t, -PLANE, d + 7.4), P(t, PLANE, d + 7.4), UP, .4, .3, steel); }
      }
      if (i === n) continue; const m = (t + T(i + 1)) / 2; for (const k of [-1, 1]) beam(m, add(lo(i, -k * PLANE), UP, -.2 - (k > 0) * .05), add(lo(i + 1, k * PLANE), UP, -.2 - (k > 0) * .05), W, .3, .24, light, { lace: ['z', null], pitch: .8, bar: .06, edge: .08, bars: light });
      // the long beams under the road, and the crosses under the sidewalks
      for (const o of [-6.8, -4.1, -1.4, 1.4, 4.1, 6.8, 11.2, -11.2, 13.4, -13.4]) near(m, (B) => B.box(P(t, o, D(t) - 1.62), P(T(i + 1), o, D(T(i + 1)) - 1.62), W, .28, .34, under));
      for (const e of [-1, 1]) for (const [x, y] of [[PLANE + .3, EDGE - .5], [EDGE - .5, PLANE + .3]]) near(m, (B) => B.box(P(t, e * x, D(t) - 2.0 - (x < y) * .04), P(T(i + 1), e * y, D(T(i + 1)) - 2.0 - (x < y) * .04), W, .16, .1, light));
    }
  }
  // the cast shoes on the great piers
  for (const t of [154.5, 275.5]) for (const o of [-PLANE, PLANE]) job(t, (B) => { const c = (i, j, k, z) => P(t + i * k, o + j * k, z), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; r.forEach(([i, j], k) => { const [x, y] = r[(k + 1) % 4]; const f = [c(i, j, 1.35, 12.3), c(x, y, 1.35, 12.3), c(x, y, .72, FOOT - .2), c(i, j, .72, FOOT - .2)]; B.F.quad(...f, steel).quad(...f.toReversed(), steel); }); });

  // jobs along the bridge: how is 'far' for closed boxes, 'near' for the real beams, 'fine' for the rivets
  return jobs.map(([t, make]) => ({ t, put: (site, how) => { const G = new Front(site), R = heads(), B = new Steelwork(G, { far: how === 'far', rivets: how === 'fine' ? R : null }); G.mute = how === 'fine'; make(B); G.done(); if (R.index.length) site.kit.add(domes(R), head); } }));
}
