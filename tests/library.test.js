// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The library's passage once had doors half under the ground, because the paving in it followed a smeared hill. Its floor is level, both ways in
// meet it without a step, and the windows round the building stand above the ground outside.
import test from 'node:test'; import assert from 'node:assert/strict';
import { around } from './world.js'; import { BAYS, FIRST, FLOOR, FOOT, IN, PORTALS, RING, arc, oval, sill } from '../cities/vancouver/rooms/parts/central-library-plan.js';

test('the paving of the library lies level at its doors', async () => {
  const { T } = await around({ x: 405, y: -545 }, ['central-library'], 60), at = (x, y, z) => T.surface(x, y, z);
  for (let i = FIRST + 1; i < BAYS; i++) for (const d of [1, 4]) { const [x, y] = arc(IN - d, i), z = at(x, y, FLOOR + 1); assert.ok(Math.abs(z - FLOOR) < .03, `the passage at bay ${i} lies at ${z}`); }
  for (const [a, b] of PORTALS) for (const o of [-1.5, 1.5]) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = m[0] + (b[1] - a[1]) / l * o, y = m[1] - (b[0] - a[0]) / l * o, z = at(x, y, FLOOR + 1); assert.ok(Math.abs(z - FLOOR) < .12, `the way in at ${x.toFixed(1)}, ${y.toFixed(1)} lies at ${z}`); }
  for (let i = 2; i < 19; i++) { const [x, y] = oval(RING[i], 1.4), z = at(x, y, FLOOR + 1.5); assert.ok(Math.abs(z - FOOT[i]) < .4, `the ground at column ${i} lies at ${z}, the column stands at ${FOOT[i]}`); assert.ok(sill(i) > z - .4 && sill(i) >= FLOOR); }
});
