// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync } from 'node:fs'; import { sketch } from '../tools/sketch.mjs';
const dir = 'public/data/vancouver';
test('the loading picture is small and complete', { skip: !existsSync(dir) }, async () => {
  const s = await sketch(dir); assert.ok(JSON.stringify(s).length < 200000, 'under 200 KB before it is packed');
  for (const k of ['name', 'sea', 'from', 'aim', 'at', 'coast', 'roads', 'houses']) assert.ok(s[k] !== undefined, k);
  assert.ok(s.coast.length && s.roads.length > 50 && s.houses.length > 500); assert.ok(!/null|NaN/.test(JSON.stringify(s)));
});
