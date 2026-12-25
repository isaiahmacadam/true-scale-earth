// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small machines on flat roofs (src/city/machines.js) and the check that looks for wrong ones (tools/check-machines.mjs)
import test from 'node:test'; import assert from 'node:assert/strict';
import { corners, lie, machines } from '../src/city/machines.js'; import { wrong } from '../tools/check-machines.mjs';

const turned = (R, a) => R.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]), chance = (id) => (n) => { const v = Math.sin(id * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
const HALL = [[0, 0], [60, 0], [60, 20], [30, 20], [30, 45], [0, 45]], TOWER = [[4, 4], [24, 4], [24, 24], [4, 24]], WELL = [[40, 6], [50, 6], [50, 14], [40, 14]];
const box = ([x, y, w, l, h, c, s]) => ({ at: corners(x, y, w, l, c, s), z0: 9.5, z1: 10 + h });

test('machines stand on their own roof, clear of its edge, of a hole and of a tower on it, whatever way the building lies', () => {
  let all = 0; for (let id = 0; id < 60; id++) {
    const a = id * .37, R = turned(HALL, a), T = turned(TOWER, a), W = turned(WELL, a), list = machines([R, W], [[T]], chance(id)); all += list.length;
    const parts = [{ rings: [R, W], z0: 0, z1: 10 }, { rings: [T], z0: 10, z1: 40 }]; for (const m of list) { assert.equal(wrong(box(m), parts), null); assert.ok(m[2] * 2 * m[3] * 2 < 9 && m[4] < 1.8, 'smaller than what the laser scan shows'); }
  }
  assert.ok(all > 150, `${all} machines on 60 roofs`);
});
test('the same roof has the same machines every time, and a small one has none', () => { assert.deepEqual(machines([HALL], [], chance(3)), machines([HALL], [], chance(3))); assert.equal(machines([TOWER.map(([x, y]) => [x / 2, y / 2])], [], chance(1)).length, 0); });
test('the longest walls say which way a machine lies, not a chamfered corner', () => { const R = turned([[0, 0], [30, 0], [36, 6], [36, 20], [0, 20]], .5); assert.ok(Math.abs(lie(R) - .5) < .01); });
test('the check sees a machine across the edge, in a tower, turned, and in the air', () => {
  const parts = [{ rings: [HALL], z0: 0, z1: 10 }, { rings: [TOWER], z0: 10, z1: 40 }], at = (x, y, a = 0, z0 = 9.5) => ({ at: corners(x, y, 1.5, 1, Math.cos(a), Math.sin(a)), z0, z1: z0 + 1.5 });
  assert.equal(wrong(at(40, 10), parts), null); assert.match(wrong(at(59.5, 10), parts), /edge/); assert.match(wrong(at(24, 12), parts), /higher/); assert.match(wrong(at(12, 12), parts), /higher/); assert.match(wrong(at(40, 10, .6), parts), /turned/); assert.match(wrong(at(40, 10, 0, 12), parts), /air/);
});
