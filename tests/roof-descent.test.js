// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { around } from './world.js';
import { Rider } from '../src/play/rider.js';
import { VEHICLES } from '../src/play/vehicles.js';
import { lift } from '../src/play/hover.js';

test('the helicopter settles above a lower roof without bouncing back into the air', async () => {
  const x = 477.2, y = -447.2, { city, T, sky } = await around(() => false, ['the-post']);
  const r = new Rider(city, T), top = sky.top(x, y);
  const lower = city.roof(x, y, top + 1);
  assert.ok(lower > T.ground(x, y) && lower < top - 2, 'both levels are present');
  Object.assign(r, { sky, spec: VEHICLES.helicopter, x, y, z: top + 14 });
  const f = lift(r);
  Object.assign(f, { up: true, ground: false, gas: .5, power: 1, hold: r.z });
  const keys = { go: -1, turn: 0, side: 0, pitch: 0 };
  for (let i = 0; i < 1200; i++) {
    r.update(1 / 60, keys);
    assert.ok(!r.lost, 'no rescue during the descent');
  }
  assert.ok(!f.up && f.ground && Math.abs(r.z - top) < 1, String([r.z, top]));
});
