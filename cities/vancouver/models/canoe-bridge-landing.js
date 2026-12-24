// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The boardwalk on piles between the east end of the Canoe Bridge and the path on the point, over the boulders and the end of the lawn.
// It is a model of its own because the mapped ground goes on below it (overQuay), while the bridge has nothing but water.
// Its line: OpenStreetMap, a path on a bridge. Its height: the bridge's end and the path, federal laser scan 2016. Guessed: planks, piles and
// railing. 3D made with: Claude Opus 5.6
import { HALF, L, P, END, edge, planks } from './canoe-bridge.js';

export const at = { x: 1012, y: -1394.5, radius: 14 }, overQuay = true;
const pile = { c: '#6b5c48', r: .95 }, dark = { c: '#33383b', r: .5, m: .5 }, LINK = 18.9;

export function build(s) {
  for (let i = 0; i < 6; i++) {
    const a = L + LINK * i / 6, b = L + LINK * (i + 1) / 6, z = END - .02, y = i < 5 ? z : z + .1, u = i ? a : a + .16;      // the last one comes up to the path
    s.run([[P(u, -HALF, z), P(u, HALF, z)], [P(b, -HALF, y), P(b, HALF, y)]], [planks], { step: 4, under: .3 });
    for (const v of [1, -1]) {
      const f = [P(u, HALF * v, z - .3), P(b, HALF * v, y - .3), P(b, HALF * v, y), P(u, HALF * v, z)]; s.panel(...(v > 0 ? f.reverse() : f), edge); if (i > 4) continue;
      if (i < 4) s.rod(P(b, 1.2 * v, 0), P(b, 1.2 * v, z - .3), .13, pile, 9);
      for (const q of i ? [b] : [u + .1, b]) s.rod(P(q, (HALF - .07) * v, z), P(q, (HALF - .07) * v, z + 1.06), .028, dark, 6);
      s.rod(P(u, (HALF - .07) * v, z + 1.06), P(b, (HALF - .07) * v, z + 1.06), .032, dark, 7); for (let k = 1; k < 7; k++) s.rod(P(u, (HALF - .07) * v, z + .14 * k), P(b, (HALF - .07) * v, z + .14 * k), .005, dark, 3);
      const [p, e] = [P(u, (HALF - .07) * v, 0), P(b, (HALF - .07) * v, 0)]; s.rails.push(p[0], p[1], e[0], e[1], z + 1.06, z - .4);
    }
    if (i % 2 === 0) { const [x, k] = P((a + b) / 2, 1.2 * (i ? 1 : -1), 0); s.lamp(x, k, z + 1.9, 1.9, { reach: 5, power: .22, glow: false }); }
    if (i > 4) s.panel(P(b, HALF, y - .3), P(b, -HALF, y - .3), P(b, -HALF, y), P(b, HALF, y), edge);
    if (i < 4) s.rod(P(b, -HALF, z - .4), P(b, HALF, z - .4), .1, pile, 6);
  }
}
