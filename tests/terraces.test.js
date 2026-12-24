// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a street edge or a parking deck ends at a wall, the game shows a wall and not a mound of grass (pipeline/terraces.py).
import test from 'node:test'; import assert from 'node:assert/strict';
import { around } from './world.js';
test('beside the rail yard at the waterfront station the upper level is flat right up to its wall', async () => {
  const { T } = await around({ x: 745, y: 80 }, [], 60);
  for (const [from, to] of [[[732, 70], [764, 70]], [[728, 90], [765, 90]], [[716, 98], [748, 104]]]) {
    const n = 80, z = Array.from({ length: n + 1 }, (_, i) => T.surface(from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n, 99)), on = z.filter((h) => h > 7 && h < 12);
    assert.ok(z[0] > 12.5 && z[n] < 6.5, `two levels, ${z[0].toFixed(1)} and ${z[n].toFixed(1)}`); assert.ok(on.length <= 1, `a slope between ${from} and ${to}: ${on.map((h) => h.toFixed(1))}`);
  }
});
