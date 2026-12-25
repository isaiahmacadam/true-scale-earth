// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The top of a terrace wall is straight where the scan behind it was confused, see src/city/tops.js and tools/check-stairs.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { tops } from '../src/city/tops.js'; import { waves } from '../tools/check-stairs.mjs';

const line = (n) => Array.from({ length: n }, (_, i) => [i, 0]), long = (p) => p.map(([x]) => x);

test('a dip and a hump in a wall go, its slope and its ends stay', () => {
  const p = line(60), z = p.map(([x]) => 10 + x * .05 - (x > 20 && x < 27 ? .6 : 0) + (x > 42 && x < 46 ? .2 : 0)), t = tops(p, z);
  assert.ok(waves(z, long(p)).length > 0); assert.equal(waves(t, long(p)).length, 0); assert.equal(t[0], z[0]); assert.equal(t.at(-1), z.at(-1));
  for (const [i, [x]] of p.entries()) assert.ok(Math.abs(t[i] - (10 + x * .05)) < .35, `${t[i]} at ${x} m`);
});
test('a wall with a real step keeps it, and none gets much lower than it should be', () => {
  const p = line(60), z = p.map(([x]) => (x < 30 ? 10 : 12) + (x > 10 && x < 14 ? .9 : 0)), t = tops(p, z);
  assert.ok(Math.abs(t[20] - 10) < .16 && Math.abs(t[45] - 12) < .16); for (const [i, v] of t.entries()) assert.ok(v >= z[i] - .2501);
});
test('the check sees a dip and leaves an even slope alone', () => {
  assert.equal(waves(line(40).map(([x]) => x * .1), long(line(40))).length, 0); const [o] = waves(line(40).map(([x]) => (x > 17 && x < 23 ? -.5 : 0)), long(line(40))); assert.ok(o.i > 17 && o.i < 23 && o.h === .5);
});
test('a parapet stands above the ground behind, so its top may run straight across a hump of half a metre', () => {
  const p = line(60), z = p.map(([x]) => 10 + (x > 25 && x < 31 ? .5 : 0)); assert.equal(waves(tops(p, z), long(p), .2).length, 1); assert.equal(waves(tops(p, z, .6), long(p), .2).length, 0);
});
