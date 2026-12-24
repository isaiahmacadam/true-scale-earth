// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The gangways of the marinas round False Creek and Coal Harbour. Where they lie was set by rule (pipeline/gangways.py) and is a guess;
// the quays and docks they join are from OpenStreetMap and the federal laser scan of 2016. 3D made with: Claude Opus 5.6
import { Front } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { gangway, slope } from '../../../src/world/gangway.js';
import data from './gangways.json' with { type: 'json' };

export const at = { x: -760, y: -1300, radius: 60 }, overGround = true, overQuay = true;
const WIDTH = 1.5, DOCK = .95, KERB = .15;
export function build(s) {
  const groups = new Map(); for (const [x, y, u, v, level] of data.ways) {
    const l = Math.hypot(u - x, v - y), corner = [-1, 1].map((d) => s.terrain.level(x - (v - y) / l * d * WIDTH / 2, y + (u - x) / l * d * WIDTH / 2)), g = s.terrain.level(x, y), high = Math.min(g + .08, Math.max(g, ...corner));      // over the higher corner of the quay
    const k = `${Math.round(x / 400)},${Math.round(y / 400)}`, a = [x, y, high + (level ? .02 : KERB + .02)], b = [u, v, DOCK + .05]; slope(s, a, b, WIDTH); if (!groups.has(k)) groups.set(k, []); groups.get(k).push([a, b]);
  }
  for (const list of groups.values()) { const m = [0, 1].map((i) => list.reduce((n, [a]) => n + a[i], 0) / list.length); visited(s, m, 450, list.map(([a, b]) => (d) => { const F = new Front(d); gangway(F, d, a, b, WIDTH); F.done(); })); }
}
