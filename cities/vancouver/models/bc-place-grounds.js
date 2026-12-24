// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground round BC Place: a lower plaza under the raised walkway, the retaining wall of the viaduct's ramp north of it, and
// walls, steps and an upper terrace on the west side. The map has only slopes there, because its height grid blends the street
// and the plaza over several metres. Heights: 2016 federal laser scan. Lines of the walls: where the scan drops from one level
// to the other. Estimated: that the walls stand upright, their parapets, and the steps. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';

const paving = { c: '#a8a39a', r: .92, finish: FINISH.slabs }, path = { c: '#7d7a75', r: .95 }, conc = { c: '#a19888', r: .9, finish: FINISH.concrete }, pale = { c: '#b9b4a8', r: .85, finish: FINISH.concrete }, rail = { c: '#2f7f76', r: .4, m: .4 };
const C = [654.07, -878.9], RAD = Math.PI / 180;
const polar = (a, r, z = null) => [C[0] + Math.cos(a * RAD) * r, C[1] + Math.sin(a * RAD) * r, z];
export const at = { x: 660, y: -800, radius: 110 };
// the walkway is free underneath between these angles
export const lowered = (x, y) => { const a = Math.atan2(y - C[1], x - C[0]) / RAD; return a > 34 && a < 112; };

// The lower plaza under the walkway: [angle, inner edge, outer edge]. It runs on to the outer edge at the height of the street there.
const RING = [[34, 114.5, 147], [40, 114.8, 147], [46, 115.8, 147], [51, 116.7, 149], [56, 117.6, 141], [61, 117.8, 137], [66, 117.8, 137.5], [71, 117, 143], [76, 115.2, 142], [81, 113, 141], [86, 110, 139], [91, 107.3, 134], [96, 104.5, 134], [101, 101.6, 134], [106, 99, 134], [112, 97, 128]];
// The ramp up to the viaduct: foot of the wall, then the wall itself, from west to east
const RAMP = [[[654, -702], [657, -690]], [[659.5, -706.5], [664.2, -698]], [[666.5, -712], [672, -705]], [[674, -719], [680, -712]], [[681, -725], [687, -718.5]], [[688, -732], [693.5, -725]], [[694, -739], [700, -731.5]], [[701, -743.6], [705, -735.5]], [[707.5, -746.8], [711.5, -738.6]], [[725, -746], [725, -740.6]], [[734, -746], [734, -740.6]], [[744, -745], [742, -738]], [[751, -741], [748, -734]]];
// The west side: street, wall, back of the terrace
const WEST = [[[522.6, -897.3], [527, -896.6], [539, -894.8]], [[523, -903], [528, -903], [538.3, -901.5]], [[523, -906], [528.2, -906], [539.2, -906]], [[522.6, -914], [528.2, -914], [541.4, -914]], [[522, -917], [528.2, -917], [542.4, -917]], [[521.6, -919.6], [528.4, -919.6], [534.6, -920]], [[521, -926], [529, -926], [536.6, -926]], [[520.6, -933], [530, -933], [539.6, -933]]], TERRACE = 9.8;
// The street side of the west gate block: outer line, then the block
const LANE = [[[524, -831], [531, -834]], [[518, -837], [534.8, -842.9]], [[513, -845], [529.8, -851.9]], [[511, -855], [525.6, -861.4]], [[510.5, -865], [522.6, -871.3]], [[511, -875], [521, -881.2]], [[513, -885], [520.8, -889]], [[517, -894], [521, -897.5]]];

// how high one stands at a place beside the stadium, with the levels that this file builds
export const standing = (s, x, y) => {
  const a = Math.atan2(y - C[1], x - C[0]) / RAD, k = RING.findIndex((q) => q[0] >= a), h = (p) => p[0] > 690 && p[0] < 709 && p[1] < -738 ? Math.min(s.height(p), 6.3) : s.height(p), mix = (p, q, t) => p + (q - p) * t;
  if (k > 0) { const [p, q] = [RING[k - 1], RING[k]], r = mix(p[2], q[2], (a - p[0]) / (q[0] - p[0])); if (Math.hypot(x - C[0], y - C[1]) < r) return h(polar(a, r).slice(0, 2)); }
  const j = x < 540 ? LANE.findIndex(([o]) => o[1] <= y) : -1; if (j > 0) { const [p, q] = [LANE[j - 1][0], LANE[j][0]], t = (y - p[1]) / (q[1] - p[1]); return s.height([mix(p[0], q[0], t), y]) + .1; }
  return s.height([x, y]);
};

// more rows in between, so that the edges follow the street
const fine = (rows, n) => rows.flatMap((a, i) => { const b = rows[i + 1]; return b ? Array.from({ length: n }, (_, k) => a.map((p, j) => Array.isArray(p) ? p.map((v, q) => v + (b[j][q] - v) * k / n) : p + (b[j] - p) * k / n)) : [a]; });

export function build(s) {
  const h = (p) => s.height(p), flat = (p) => p[0] > 690 && p[0] < 709 && p[1] < -738 ? Math.min(h(p), 6.3) : h(p), mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  // both ends of the lower plaza run out into the mapped ground
  const N = 8, row = (a, r0, r1, z) => Array.from({ length: N + 1 }, (_, i) => polar(a, r0 + (r1 - r0) * i / N, z));
  s.run([row(27, 114.5, 147, null), ...fine(RING, 4).map(([a, r0, r1]) => row(a, r0, r1, flat(polar(a, r1)))), row(118, 97, 128, null)], paving, { step: 2 });
  for (const poly of [[[688, -732], [694, -739, 6.1], [701, -743.6, 6.3], polar(71, 143, 6.3), polar(76, 142)], [polar(71, 143, 6.3), [701, -743.6, 6.3], [707.5, -746.8], [709, -749.6], polar(66, 137.5)]]) s.ground(poly, paving);

  // a wall between two levels: the lower ground, the strips above it, and a parapet with a rail
  const across = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const ramp = fine(RAMP, 3), end = (i) => !i || i === ramp.length - 1, top = ramp.map(([a, b], i) => { const n = across(a, b), o = (d) => [b[0] + n[0] * d, b[1] + n[1] * d], z = h(o(5.4)); return !end(i) ? [0, .9, 3.9, 5.4].map((d) => [...o(d), d < 5 ? z : null]) : [0, .9, 3.9, 5.4].map((d) => [...o(d), null]); });
  s.run(ramp.map(([a, b], i) => [[...a, flat(a)], [...b, end(i) ? null : flat(a) + .05]]), paving); s.run(top.slice(0, 25), [pale, path, paving]); s.run(top.slice(24), [pale, paving, paving]);
  const last = WEST.length - 1, wall = WEST.map(([a, b], i) => [b[0], b[1], i === last ? null : TERRACE]), foot = WEST.map(([a, b], i) => [a, [b[0], b[1], i === last ? null : h(a) + .05]]), back = WEST.map(([, , c], i) => [c[0], c[1], i === last ? null : TERRACE]);
  s.run(foot.slice(0, 3), paving); s.run(foot.slice(3), paving); s.run([0, 1, 2].map((i) => [wall[i], back[i]]), paving); s.run(wall.slice(3).map((w, i) => [w, back[i + 3]]), paving);
  const up = [[531.4, -914, TERRACE], [531.4, -906, TERRACE]]; s.steps(WEST[3][0], WEST[2][0], up[0], up[1], pale); s.run([[up[1], back[2]], [up[0], back[3]]], paving);
  s.run(fine(LANE, 4).map(([a, b], i) => [a, mid(a, b, .5), b].map((p, k) => [p[0], p[1], i ? h(a) + k * .05 : null])), paving);
  s.ledges(conc);

  for (const line of [top.slice(1, -1).map((r) => r[0]), wall.slice(0, 3), wall.slice(3)]) { s.coping(line, .45, .35, pale); s.railing(line.map((p) => { const z = h(p); return [p[0], p[1], z + .4]; }), .75, rail); }
  for (const y of [-907.4, -910, -912.6]) { const a = [523.2, y], z = h(a); s.railing([[a[0], a[1], z + .1], [531.4, y, TERRACE]], 1, rail, 2); }
}
