// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { CityMap } from '../src/ui/map.js';

test('the small map is drawn again when something on it has shifted, and not otherwise', () => {
  let drawn = 0; const g = new Proxy({}, { get: (_, k) => k === 'drawImage' ? () => { drawn++; } : () => {}, set: () => true }), cv = { width: 200, getContext: () => g }, m = Object.assign(Object.create(CityMap.prototype), { man: { finds: [] }, found: new Set(), berths: [{ kind: 'motorboat', x: 30, y: 30 }], x0: 0, y1: 0, k: .5, c: { getContext: () => g } });
  const now = (x, y, a) => { const n = drawn; m.mini(cv, x, y, a); return drawn - n; }; assert.equal(now(0, 0, 0), 1); assert.equal(now(0, 0, 0), 0); assert.equal(now(.4, 0, 0), 0, 'a fifth of a dot'); assert.equal(now(.6, 0, 0), 1, 'steps add up'); assert.equal(now(.6, 0, .004), 1, 'a turn shows at the rim');
  m.berths[0].x += 1; assert.equal(now(.6, 0, .004), 1, 'a boat moved'); m.found.add(1); assert.equal(now(.6, 0, .004), 1); m.walk = { colour: '#fff', p: [[0, 0]] }; assert.equal(now(.6, 0, .004), 1); m.walk = null; assert.equal(now(.6, 0, .004), 1); m.ground([]); assert.equal(now(.6, 0, .004), 1, 'new ground on it'); assert.equal(now(.6, 0, .004), 0);
});
