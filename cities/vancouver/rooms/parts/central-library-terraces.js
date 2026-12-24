// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands outside the curved wall of the Central Library: planted terraces that step down to Robson Street, and the free end of the wall,
// an open pylon of three arches with galleries behind it.
// Measured (2016 laser scan): where every terrace begins and ends, and how high it lies. From photos: the arches, the open galleries.
// Estimated: windows, planting, the shops at the sidewalk and their names, which are made up.
// 3D made with: Claude Opus 5.6
import { frame, pick } from '../../../../src/world/front.js';
import { row } from '../../../../src/world/groundfloor.js';
import { FIRST, FLOOR, HUB, IN, OUT, ROOF, arc, bend } from './central-library-plan.js';
import { DECKS, HEADS, THICK } from './central-library-wall.js';

// from the wall outwards: inner and outer radius, first and last angle, height
const STEPS = [[0, 4, -101, -67, 38.4], [3, 7.5, -99, -69, 42.6], [7.5, 10.5, -97, -72, 37], [10.5, 15, -94, -75, 31.6], [15, 17, -92, -79, 27.2]], STOREY = 3.9;
const SHOPS = [['SHELF LIFE'], ['NOODLE OF CONTENTS'], ['THE LAST CHAPTER']], on = (r, deg) => [HUB[0] + Math.cos(deg * Math.PI / 180) * r, HUB[1] + Math.sin(deg * Math.PI / 180) * r];

export function terraces(s, F, fine, { stone, dark, trim, panes, roof, green }) {
  const g = (p) => s.terrain.ground(...p);
  STEPS.forEach(([r0, r1, a, b, z], k) => {
    const last = k === STEPS.length - 1, n = last ? 3 : Math.round((b - a) * Math.PI / 180 * (OUT + r1) / 3.4), q = [], p = []; for (let i = 0; i <= n; i++) { const e = a + (b - a) * i / n; q.push(on(OUT + r1, e)); p.push(on(OUT + r0, e)); }
    const plan = [...q, ...[...p].reverse()]; s.solid(plan, z); F.flat(plan.map((c) => [...c, z - .3]), k && !last ? green : roof);
    // a face goes down to the terrace in front of it, or to the ground: one row of windows for each storey, a plain foot below
    const face = (f, deg, id) => {
      const next = STEPS.filter(([i, , c, d], j) => j > k && i <= r1 + .1 && deg > c && deg < d).map((t) => t[4]), foot = next.length ? Math.max(...next) - .3 : Math.min(g(f(0, 0, .5)), g(f(f.l, 0, .5))); let h = z;
      for (; h - STOREY > foot - .2; h -= STOREY) { const w = [Math.min(.6, f.l * .2), h - 3.3, f.l - Math.min(.6, f.l * .2), h - 1.1]; if (f.l < 1.6) break; F.hole(f, 0, h - STOREY, f.l, h, w, .4, { wall: stone, side: dark, pane: pick(panes, .45, id, h, k) }); fine.push([f, w, -.4, 2, 2]); F.block(f, w[0] - .1, w[1] - .14, w[2] + .1, w[1], 0, .12, trim, { back: false }); }
      F.rect(f, 0, foot - 2, f.l, h, 0, stone); F.quad(f(0, z, 0), f(f.l, z, 0), f(f.l, z, -.35), f(0, z, -.35), trim).quad(f(f.l, z - .3, -.35), f(0, z - .3, -.35), f(0, z, -.35), f(f.l, z, -.35), stone);
    };
    for (const [f, deg] of [[frame(p[0], q[0]), a - .5], [frame(q[n], p[n]), b + .5]]) face(f, deg, 7);
    if (last) { q.slice(1).forEach((e, i) => { const f = frame(q[i], e); row(F, s, f, z, SHOPS[i], { wall: stone, ends: .7, high: 3, deep: 1.7, id: 610 + i * 7, sign: { c: '#2b2723', r: .5 } }); F.quad(f(0, z, 0), f(f.l, z, 0), f(f.l, z, -.35), f(0, z, -.35), trim); }); return; }
    for (let i = 0; i < n; i++) { const f = frame(q[i], q[i + 1]); face(f, a + (b - a) * (i + .5) / n, i); if (k) for (const u of [.2, .5, .8]) { const [x, y] = f(f.l * u, 0, -.85), t = Math.sin(i * 5.1 + u * 17 + k); s.shrub(x, y, z - .3, .55 + t * .12, .75 + t * .2); } }
  });
}

// The free end of the wall: galleries that are open to both sides behind bays 0 to FIRST, and the pylon of three arches that closes them
export function pylon(s, F, fine, { stone, dark, trim, panes, glass, rail }) {
  const f = frame(arc(IN, 0), arc(OUT, 0)), back = frame(arc(OUT, 0), arc(IN, 0)), r = f.l / 2 - .6, foot = s.terrain.ground(...f(1, 0, .5)) - 1, cuts = [foot, 36.8, 46.1, ROOF];
  for (let i = 0; i < 3; i++) { const h = [.6, i ? cuts[i] + .02 : foot, f.l - .6, cuts[i + 1] - 1.3 - r]; F.arch(f, 0, cuts[i], f.l, cuts[i + 1], h, .7, { wall: stone, side: dark, d: .35, n: 9 }).arch(back, 0, cuts[i], f.l, cuts[i + 1], h, 0, { wall: stone, d: .35, n: 9 }); if (i) F.block(f, -.05, cuts[i] - .5, f.l + .05, cuts[i], .35, .5, trim, { back: false }); }
  F.flat([f(-.02, ROOF, .35), f(f.l, ROOF, .35), f(f.l, ROOF, -.4), f(-.02, ROOF, -.4)], trim);
  for (const u of [0, f.l - .6]) s.solid([f(u, 0, .35), f(u + .6, 0, .35), f(u + .6, 0, -.35), f(u, 0, -.35)].map((q) => q.slice(0, 2)), ROOF);
  for (let i = 0; i < FIRST; i++) {
    const c = [arc(IN + THICK, i), arc(IN + THICK, i + 1), arc(OUT - .1, i + 1), arc(OUT - .1, i)], w = frame(c[2], c[3]), e = frame(arc(IN, i + 1), arc(IN, i)), x = [1.5, e.l - 1.5];
    DECKS.forEach((d, k) => {
      const z = FLOOR + d, plate = c.map((q) => [...q, z]); F.flat(plate, trim).flat(plate.map(([x, y]) => [x, y, z - .35]), stone, false); if (k < 2) { const h = [.8, z + .9, w.l - .8, z + 6.4]; F.hole(w, 0, z, w.l, FLOOR + DECKS[k + 1] - .35, h, .2, { wall: stone, side: dark, pane: pick(panes, .8, i, k, 51), d: .9 }); fine.push([w, h, .7, 3, 3]); }
      s.panel(e(x[0], z + .08, -.45), e(x[1], z + .08, -.45), e(x[1], z + 1.02, -.45), e(x[0], z + 1.02, -.45), glass, s.glass); F.block(e, x[0], z + 1.02, x[1], z + 1.08, -.49, -.42, rail, { back: true, ends: false });
    });
  }
}
