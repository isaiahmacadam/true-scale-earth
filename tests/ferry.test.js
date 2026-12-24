// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { Crossing } from '../src/life/ferry.js';

const line = [[0, 0], [100, 0], [600, 200], [1600, 2600], [1700, 2650]], c = new Crossing({ line, top: 5.9, every: 900, from: 6, to: 1 }), o = {}, p = {};

test('both ferries leave from opposite berths, pass halfway and arrive in time', () => {
  assert.ok(c.time < 780, `the crossing takes ${c.time.toFixed(0)} s, a boat leaves every 900 s`);
  c.place(0, 6, o); c.place(1, 6, p); assert.deepEqual([o.x, o.y, p.x, p.y], [0, 0, 1700, 2650]);
  c.place(0, 6 + c.time / 7200, o); c.place(1, 6 + c.time / 7200, p); assert.ok(Math.hypot(o.x - p.x, o.y - p.y) < 1);
  c.place(0, 6 + 850 / 3600, o); assert.ok(Math.hypot(o.x - 1700, o.y - 2650) < 1e-6 && o.v === 0);
});
test('a ferry never jumps or turns on the spot, all day and through the night', () => {
  let was = null; for (let t = 0; t < 86400; t += 5) { const q = c.place(0, (t / 3600 + 5.5) % 24, {}); if (was) { assert.ok(Math.hypot(q.x - was.x, q.y - was.y) < 5.9 * 5 + .5, `jump at ${t}`); const d = q.a - was.a; assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < .2, `turn at ${t}`); } was = q; }
});
