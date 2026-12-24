// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { ivy, ivyOn } from '../src/world/ivy.js'; import { frame } from '../src/world/front.js';

test('the climber is green in summer, red in October and bare in winter', () => {
  const [july, october, december, march] = [196, 290, 350, 75].map(ivyOn); assert.ok(july.leaf === 1 && july.red === 0); assert.ok(october.leaf === 1 && october.red > .95); assert.equal(december.leaf, 0); assert.equal(march.leaf, 0);
});
test('its sheets leave the windows free and lie in front of the wall', () => {
  const s = { moving: [], extra: [] }, f = frame([0, 0], [10, 0]), hole = [4, 2, 5, 4], g = ivy(s, [{ f, u0: 0, u1: 10, z0: 0, z1: 6, holes: [hole], cover: () => 1 }]).geometry, p = g.attributes.position, i = g.index; assert.equal(s.extra.length, 1); let sum = 0;
  for (let k = 0; k < i.count; k += 3) { const [a, b, c] = [0, 1, 2].map((n) => i.getX(k + n)), x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, z = (p.getY(a) + p.getY(b) + p.getY(c)) / 3; assert.ok(!(x > hole[0] && x < hole[2] && z > hole[1] && z < hole[3])); assert.ok(p.getZ(a) > .05); sum += ((p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a))) / 2; }
  assert.ok(Math.abs(sum - 2 * (60 - 2)) < .01, `${sum} m² facing out`);
});
