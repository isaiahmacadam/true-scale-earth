// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { waves } from '../src/world/ruffle.js';

// Player report: "it's looking like a pixelated grid". Eight waves in three directions cross like woven cloth.
test('the small waves run in many directions, so that they never cross as a grid', () => {
  for (const [layer, slope] of [[[211, 4, 26, .0022], .0022], [[37.3, 4, 27, .0085], .0085], [[7.7, 4, 36, .012], .012]]) {
    const w = waves(layer, .1), total = w.reduce((s, v) => s + v.s ** 2 / 2, 0); assert.ok(Math.abs(total / slope - 1) < 1e-6, 'as steep as asked');
    const fan = new Float64Array(18); for (const v of w) { assert.ok(Number.isInteger(v.i) && Number.isInteger(v.j), 'repeats without a seam'); const a = Math.atan2(v.j, v.i); fan[Math.floor(((a + Math.PI * 2) % Math.PI) / Math.PI * 18) % 18] += v.s ** 2 / 2 / total; }
    assert.ok(Math.max(...fan) < .3, `at most 30% of the slope within 10 degrees, here ${(Math.max(...fan) * 100).toFixed(0)}%`); assert.ok(fan.filter((v) => v > .015).length >= 7, 'spread over at least 70 degrees');
  }
});
