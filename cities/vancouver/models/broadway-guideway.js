// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The new track of the Millennium Line between VCC-Clark Station and Great Northern Way: it comes in on a guideway above the ground,
// goes down between two retaining walls and into the tunnel below Broadway. 3D made with: Claude Opus 5.6
// Track lines, the retaining walls with the tunnel mouth at their west end, and where the bridge begins: OpenStreetMap, 2026-12. About 700 m
// of guideway on 21 columns, the tunnel mouth north of the art university: Daily Hive, "broadway-subway-skytrain-elevated-guideway-construction".
// All rails lie and test trains run since May 2026, passengers are expected in late 2027: Daily Hive, "Broadway Subway ... train testing".
// So the track is here, and no train with passengers on it. Everything newer than the laser scan of 2016 has no measured heights.
// Guesses: all heights (pipeline/12_rail.py tells how they follow from the walls and the paths below), the shape of the beam and the columns,
// where exactly each column stands, the earth on top of the tunnel, colours and the fence.
import data from './skytrain-new.json' with { type: 'json' };
import { layTrack, trackFence, tunnelMouth } from '../../../src/world/railcar.js';

const concrete = { c: '#b5b3ad', r: .9 }, wall = { c: '#a9a7a1', r: .92 }, earth = { c: '#8b8576', r: 1 }, gravel = { c: '#8a8780', r: 1 };
const MOUTH = 22, LAND = 98, SPAN = 33, FIRST = 146;         // metres from the first point of the track: tunnel mouth, where the bridge begins, from one column to the next, the first one
const SIDE = 2.1, BED = .75, BEAM = 1.9;                    // from the outer track to the edge, from the rail down to the slab, and how deep the beam is

export function build(s) {
  const [north, south, siding] = ['north', 'south', 'siding'].map((n) => data.idle[`Broadway, ${n}`]);
  const rows = (q) => { const o = []; for (let i = 0; i < q.p.length; i += 3) o.push([q.p[i], q.p[i + 1], q.p[i + 2], false]); return o; }, N = rows(north), S = rows(south); for (const r of [N, S, rows(siding)]) layTrack(s, r);
  const near = (list, [x, y]) => { let best = null, d = 1e9; for (let i = 0; i < list.length - 1; i++) { const [a, b] = [list[i], list[i + 1]], u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v))), p = [a[0] + u * t, a[1] + v * t], e = Math.hypot(p[0] - x, p[1] - y); if (e < d) { d = e; best = p; } } return best; };
  // both edges of the slab, every 5 m: [left x, left y, right x, right y, height of the slab, metres from the start]
  const cut = N.map((p, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(N.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = -(b[1] - a[1]) / l, v = (b[0] - a[0]) / l, q = near(S, p); return { l: [p[0] + u * SIDE, p[1] + v * SIDE], r: [q[0] - u * SIDE, q[1] - v * SIDE], z: p[2] - BED, d: i * north.step, m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], a: Math.atan2(-u, v) }; });
  const at = (d) => { const f = Math.min(d / north.step, cut.length - 1.001), i = Math.floor(f), t = f - i, [A, B] = [cut[i], cut[i + 1]], w = (p, q) => p + (q - p) * t; return { l: [w(A.l[0], B.l[0]), w(A.l[1], B.l[1])], r: [w(A.r[0], B.r[0]), w(A.r[1], B.r[1])], z: w(A.z, B.z), d, m: [w(A.m[0], B.m[0]), w(A.m[1], B.m[1])], a: A.a }; };
  const part = (a, b) => [at(a), ...cut.filter((c) => c.d > a + .5 && c.d < b - .5), at(b)], level = (p) => s.terrain.level(...p);

  // between the walls: the ground is open from the mouth to where the bridge begins
  const open = part(MOUTH, LAND); s.run(open.map((c) => [[...c.r, c.z], [...c.l, c.z]]), gravel);
  for (const [k, e] of [['l', 1], ['r', -1]]) {
    const off = (c, t) => { const w = Math.hypot(c.l[0] - c.r[0], c.l[1] - c.r[1]), u = (c.l[0] - c.r[0]) / w * e, v = (c.l[1] - c.r[1]) / w * e; return [c[k][0] + u * t, c[k][1] + v * t]; }, top = (c) => Math.max(level(off(c, .6)) + .15, c.z) + 1;
    for (let i = 0; i < open.length - 1; i++) { const [a, b] = [open[i], open[i + 1]], P = (c, t, z) => [...off(c, t), z], face = (p, q, r, o) => e > 0 ? s.panel(p, q, r, o, wall) : s.panel(o, r, q, p, wall);
      face(P(a, 0, a.z - .3), P(b, 0, b.z - .3), P(b, 0, top(b)), P(a, 0, top(a))); face(P(a, 0, top(a)), P(b, 0, top(b)), P(b, .4, top(b)), P(a, .4, top(a))); face(P(b, .4, Math.min(b.z, level(off(b, .4))) - .3), P(a, .4, Math.min(a.z, level(off(a, .4))) - .3), P(a, .4, top(a)), P(b, .4, top(b))); s.solid([off(a, .2), off(b, .2)], Math.max(top(a), top(b)), false); }
    trackFence(s, open.map((c) => off(c, .2)), { h: 1.5, foot: (x, y) => { let best = open[0], d = 1e9; for (const c of open) { const w = Math.hypot(off(c, .2)[0] - x, off(c, .2)[1] - y); if (w < d) { d = w; best = c; } } return top(best); } });
  }
  // the tunnel mouth, and the earth on top of the tunnel, which lies a little higher than the land
  const m = at(MOUTH), w = Math.hypot(m.l[0] - m.r[0], m.l[1] - m.r[1]), gap = (w - 1.2) / 2, rail = m.z + BED, lid = rail + 5.1; tunnelMouth(s, [...m.m, rail], m.a, [[gap / 2 + .3, gap - .3], [-gap / 2 - .3, gap - .3]], { top: 6.1, side: .75, style: wall });
  { const c = Math.cos(m.a), n = Math.sin(m.a), P = (d, t, z) => [m.m[0] + c * d - n * t, m.m[1] + n * d + c * t, z], half = w / 2 + .4, row = (d, z) => [P(d, -half - 5, null), P(d, -half, z), P(d, half, z), P(d, half + 5, null)]; const low = (d) => level(P(d, 0, 0)) + .15;
    s.run([-.3, -12, -26, -42].map((d, i) => row(d, lid + (low(d) - lid) * [0, .15, .6, 1][i])).reverse(), earth, { step: 6 }); s.ledges(earth, -1); trackFence(s, [P(.35, half, 0), P(.35, -half, 0)].map(([x, y]) => [x, y]), { h: 1.2, foot: () => rail + 6.1 }); }

  // the guideway: a slab with low walls on one deep beam
  const high = part(LAND, cut.at(-1).d); for (let i = 0; i < high.length - 1; i++) {
    const [a, b] = [high[i], high[i + 1]], P = (c, t, z) => [c.r[0] + (c.l[0] - c.r[0]) * t, c.r[1] + (c.l[1] - c.r[1]) * t, z];
    const ring = (c) => { const k = .18 / Math.hypot(c.l[0] - c.r[0], c.l[1] - c.r[1]), z = c.z; return [[k, z], [k, z + 1.05], [0, z + 1.05], [0, z - .4], [.26, z - .7], [.32, z - BEAM], [.68, z - BEAM], [.74, z - .7], [1, z - .4], [1, z + 1.05], [1 - k, z + 1.05], [1 - k, z]].map(([t, h]) => P(c, t, h)); }, A = ring(a), B = ring(b);
    for (let q = 0; q < A.length; q++) { const r = (q + 1) % A.length; s.panel(A[r], A[q], B[q], B[r], q === A.length - 1 ? gravel : concrete); } if (!i) s.raw([4, 5, 6, 4, 6, 7, 3, 4, 7, 3, 7, 8].flatMap((q) => { const [x, y, z] = A[q]; return [x, z, -y]; }), concrete);
  }
  for (let d = FIRST; d < cut.at(-1).d - 4; d += SPAN) {
    const c = at(d), g = level(c.m), z = c.z - BEAM, f = Math.cos(c.a), n = Math.sin(c.a), box = (l, t) => [[l, t], [-l, t], [-l, -t], [l, -t]].map(([u, v]) => [c.m[0] + f * u - n * v, c.m[1] + n * u + f * v]);
    s.prism(box(.75, 1.05), g - .4, z - 1.3, concrete, { solid: true }); const low = box(.75, 1.05), up = box(.95, 2.1); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; s.panel([...low[q], z - 1.3], [...low[r], z - 1.3], [...up[r], z - .35], [...up[q], z - .35], concrete); } s.prism(up, z - .35, z, concrete);
  }
}
