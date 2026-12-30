// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gangways of the marinas round False Creek and Coal Harbour. Most are where the federal laser scan shows them
// (pipeline/gangways.py), the last few in the list are set by rule and a guess. The quays they start on are from OpenStreetMap. 3D made with: Claude Opus 5.6, GPT Astra 6.3
import { Front } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { gangway, slope, sideRail } from '../../../src/world/gangway.js';
import { on } from '../../../src/world/wharf.js';
import data from './gangways.json' with { type: 'json' };
import returns from './gangway-returns.json' with { type: 'json' };
import piers from './wharves.json' with { type: 'json' };

export const at = { x: -760, y: -1300, radius: 60 }, overGround = true, overQuay = true;
const DOCK = .95, KERB = .15;
export function build(s) {
  const groups = new Map(); for (const [x, y, u, v, level, wide = 1.5] of data.ways) {
    const pier = on(piers.wharves, (p, q) => s.terrain.level(p, q), x, y), l = Math.hypot(u - x, v - y), corner = [-1, 1].map((d) => s.terrain.level(x - (v - y) / l * d * wide / 2, y + (u - x) / l * d * wide / 2)), g = s.terrain.level(x, y), high = Math.min(g + .08, Math.max(g, ...corner));      // over the higher corner of the quay
    const k = `${Math.round(x / 400)},${Math.round(y / 400)}`, a = [x, y, pier === null ? high + (level ? .02 : KERB + .02) : pier + .02], b = [u, v, DOCK + .05]; slope(s, a, b, wide);
    const sides = [];
    for (const [p, q, tx, ty, angle] of returns.joins) if (x === p && y === q) {
      sides.push(sideRail(s, a, b, wide, [tx, ty, s.terrain.level(tx, ty) + KERB, angle]));
    }
    if (!groups.has(k)) groups.set(k, []); groups.get(k).push([a, b, wide, sides]);
  }
  for (const list of groups.values()) { const m = [0, 1].map((i) => list.reduce((n, [a]) => n + a[i], 0) / list.length); visited(s, m, 450, list.map(([a, b, wide, sides]) => (d) => { const F = new Front(d); gangway(F, d, a, b, wide, false, sides); F.done(); })); }
}
