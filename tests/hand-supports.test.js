// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { shaft, pile } from '../src/city/columns.js';
import { Shell } from '../src/world/skin.js';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';

const man = { grid: [0, 0], tile: 400, extent: [0, 0, 800, 800] };
const T = { surface: () => 0 };

test('hand-built supports follow the taper, leave the way under a platform clear and allow an exit', () => {
  const city = new Solid(man), site = new Shell(T);
  const ring = (x, w, z) => [[x - w, 19, z], [x + w, 19, z], [x + w, 21, z], [x - w, 21, z]];
  city.addPanels(site.exterior((s) => {
    shaft(s, ring(400, .6, 3), ring(402, .3, 13));
    pile(s, [395, 20, 0], [395, 20, 5], .14, 9);
  }));
  assert.ok(!city.atWall(400, 20, 1));
  assert.ok(city.atWall(400, 20, 3));
  assert.ok(!city.atWall(400, 20, 11));
  assert.ok(city.atWall(402, 20, 11));
  assert.ok(!city.atWall(402, 20, 13));
  assert.equal([...city.wallsNear(400, 20)].length, 0);
  const r = new Rider(city, T); Object.assign(r, { x: 395, y: 20, z: 0, base: 0, floor: 0 });
  assert.deepEqual(r.collide(395, 20, .34), [0, 0]);
  assert.ok(r.collide(394.7, 20, .34)[0] < 0);
  assert.ok(!site.exterior(() => {}).shafts);
});
