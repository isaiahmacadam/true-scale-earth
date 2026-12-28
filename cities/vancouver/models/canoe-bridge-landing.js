// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The boardwalk on piles between the east end of the Canoe Bridge and the path on the point, over the pebble beach and the end of the lawn.
// It is a model of its own because the mapped ground goes on below it (overQuay), while the bridge has nothing but water.
// Its line: OpenStreetMap, a path on a bridge. Its height, its width of 5.3 m, nearly twice that of the
// bridge's floor, and where its railing ends: federal laser scan 2016. The railing of galvanized steel, the thick timber beside it and
// the dark planks: photo of 2024 named in olympic-steps.js, looked at only. Guessed: piles, how far the posts stand apart. 3D made with: Claude Opus 5.6, GPT-6.3 Astra (support contact)
import { pile as support } from '../../../src/city/columns.js';
import { FINISH } from '../../../src/world/site.js';
import { HALF, L, P, END, edge, planks } from './canoe-bridge.js';

export const at = { x: 1012, y: -1394.5, radius: 15 }, overQuay = true;
const pile = { c: '#5d5144', r: .95 }, zinc = { c: '#9aa1a5', r: .48, m: .55 }, wood = { c: '#4e453c', r: .95, finish: FINISH.boards }, LINK = 18.9, WIDE = 2.65, RAIL = 13.6;      // m: length, half the width, and how far the railing goes

// a railing from a to b, [along, across], that leans out over the edge: a thick timber on the floor, galvanized plates outside it, each with an arm that holds the round hand rail, and cables
function railing(s, a, b, z) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (t, out, h) => P(a[0] + d[0] * t + d[1] * out, a[1] + d[1] * t - d[0] * out, z + h), n = Math.max(1, Math.round(l / 1.6));      // the outside lies to the right of the way from a to b
  s.panel(at(l, -.24, 0), at(0, -.24, 0), at(0, -.24, .22), at(l, -.24, .22), wood).panel(at(0, 0, 0), at(l, 0, 0), at(l, 0, .22), at(0, 0, .22), wood).panel(at(0, 0, .22), at(l, 0, .22), at(l, -.24, .22), at(0, -.24, .22), wood);
  for (const [t, u] of [[0, l], [l, 0]]) { const f = [at(t, -.24, 0), at(t, 0, 0), at(t, 0, .22), at(t, -.24, .22)]; s.panel(...(t < u ? f : [f[1], f[0], f[3], f[2]]), wood); }
  for (let i = 0; i <= n; i++) for (const o of [-.03, .03]) { const t = Math.min(l - .04, Math.max(.04, l * i / n)) + o; s.rod(at(t, .03, -.25), at(t, .13, 1.02), .035, zinc, 4).rod(at(t, -.08, 1.05), at(t, .28, 1.0), .03, zinc, 4); }
  s.rod(at(0, .24, 1.06), at(l, .24, 1.06), .042, zinc, 9); for (let k = 2; k < 8; k++) s.rod(at(0, .03 + .0125 * k, .125 * k), at(l, .03 + .0125 * k, .125 * k), .005, zinc, 3);
  const [p, q] = [at(0, 0, 0), at(l, 0, 0)]; s.rails.push(p[0], p[1], q[0], q[1], z + 1.06, z - .4);
}

export function build(s) {
  const z = END - .02;
  for (let i = 0; i < 6; i++) {
    const a = L + LINK * i / 6, b = L + LINK * (i + 1) / 6, y = i < 5 ? z : z + .1, u = i ? a : a + .16;      // the last one comes up to the path
    s.run([[P(u, -WIDE, z), P(u, WIDE, z)], [P(b, -WIDE, y), P(b, WIDE, y)]], [planks], { step: 4, under: .3 });
    for (const v of [1, -1]) {
      const f = [P(u, WIDE * v, z - .3), P(b, WIDE * v, y - .3), P(b, WIDE * v, y), P(u, WIDE * v, z)]; s.panel(...(v > 0 ? f.reverse() : f), edge);
      if (i < 4) { const foot = P(b, 2.05 * v, 0), cap = P(b, 2.05 * v, z - .3); s.rod(foot, cap, .14, pile, 9); support(s, foot, cap, .14, 9); }
    }
    if (i % 2 === 0) { const [x, k] = P((a + b) / 2, 2.2 * (i ? 1 : -1), 0); s.lamp(x, k, z + 1.9, 1.9, { reach: 5, power: .22, glow: false }); }
    if (!i) s.panel(P(u, WIDE, z - .3), P(u, -WIDE, z - .3), P(u, -WIDE, z), P(u, WIDE, z), edge);
    if (i > 4) s.panel(P(b, WIDE, y - .3), P(b, -WIDE, y - .3), P(b, -WIDE, y), P(b, WIDE, y), edge);
    if (i < 4) s.rod(P(b, -WIDE, z - .4), P(b, WIDE, z - .4), .12, pile, 6);
  }
  // along both sides, and across beside the end of the bridge, which is narrower
  const from = L + .16; railing(s, [from, -WIDE], [L + RAIL, -WIDE], z); railing(s, [L + RAIL, WIDE], [from, WIDE], z); railing(s, [from, -HALF - .5], [from, -WIDE], z); railing(s, [from, WIDE], [from, HALF + .5], z);
}
