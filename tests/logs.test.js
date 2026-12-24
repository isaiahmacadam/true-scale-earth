// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { logModels } from '../src/world/logs.js';

// A sawn end that faces inward isn't drawn, and the log looks hollow
test('both sawn ends of every beach log face outward', () => {
  for (const [name, g] of Object.entries(logModels())) {
    const p = g.attributes.position, m = g.index, ends = [0, 0];
    for (let i = 0; i < m.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => m.getX(i + k)).map((j) => [p.getX(j), p.getY(j), p.getZ(j)]), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.abs(n[2]) > .8 * Math.hypot(...n)) ends[a[2] > 0 ? 1 : 0] += n[2] / 2;
    }
    assert.ok(ends[0] < -.1 && ends[1] > .1, `${name}: near end ${ends[0].toFixed(2)}, far end ${ends[1].toFixed(2)}`);
  }
});
