// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Kit } from '../src/world/kit.js';
import { traffic } from '../tools/traffic-depth.mjs';
import { vehicleDepth } from '../tools/vehicle-depth.mjs';

test('a depth tie is dangerous when the farther panel is drawn last', () => {
  function panels(backFirst) {
    const k = new Kit();
    for (const z of backFirst ? [0, .009] : [.009, 0]) {
      k.loft([0, 1].map(y => [[0, y, z], [1, y, z]]), { c: z ? '#123' : '#fee' }, { keep: true });
    }
    const g = k.build();
    // Isolate draw order from the normal Kit overlap protection.
    for (let i = 0; i < g.attributes.kit.count; i++) g.attributes.kit.setX(i, .5);
    return vehicleDepth(g, { from: 30, to: 100, survey: true });
  }
  const safe = panels(true), unsafe = panels(false);
  assert.ok(safe.hits.length && unsafe.hits.length);
  assert.equal(safe.late.length, 0);
  assert.ok(unsafe.late.some(h => h.distance === 100));
});

test('car and bus glass, paint and trim keep their order on both sides of the detail switch', () => {
  for (const [name, g, options] of traffic()) {
    const { exact, reverse, late } = vehicleDepth(g, { ...options, survey: true });
    const faults = [...exact, ...reverse, ...late];
    assert.equal(faults.length, 0, name + ' ' + JSON.stringify(faults.slice(0, 2)));
  }
});
