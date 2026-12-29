// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import assert from 'node:assert/strict';
import test from 'node:test';
import { build as building } from '../cities/vancouver/models/convention-centre.js';
import { build as promenade } from '../cities/vancouver/models/convention-centre-grounds.js';
import { EAST } from '../cities/vancouver/models/convention-centre-harbour.js';
import { Rider } from '../src/play/rider.js';
import { Site } from '../src/world/site.js';
import { Solid } from '../src/world/solid.js';

test('paving below the glass meets the promenade without exposing the higher terrain beneath it', () => {
  const land = () => 9.37, s = new Site({ ground: land, level: land });
  const panel = s.panel, walls = [];
  s.panel = function (a, b, c, d, ...args) {
    if (Math.hypot(a[0] - 486, a[1] - 525) < .01 && Math.abs(a[2] - 9.2) < .01 && d[2] > a[2] + .03) walls.push(d);
    return panel.call(this, a, b, c, d, ...args);
  };
  promenade(s);
  assert.deepEqual(walls, []);
  for (const y of [524.95, 525.05]) assert.ok(Math.abs(s.land.at(486, y, 10, 0) - 9.2) < .02);
});

test('a rider passes under the upper glass while the column, shop and glass itself stay solid', () => {
  const T = { ground: () => 9.37, level: () => 9.37, surface: () => 9.2 };
  const s = new Site(T), city = new Solid({ extent: [0, 0, 800, 800], tile: 400 });
  city.decks = null;
  city.addPanels(s.exterior(building));
  city.addWalls(Float32Array.from(s.walls), 'model', 0);
  city.addWalls(Float32Array.from(s.rails), 'model', 2);
  const r = new Rider(city, T);
  function blocked(x, y, z) {
    r.floor = r.z = r.base = r.own = z;
    return Math.hypot(...r.collide(x, y, .34)) > .01;
  }
  assert.ok(!blocked(485.15, 525.65, 9.2));
  assert.ok(blocked(485.15, 525.65, 18.05));
  assert.ok(blocked(482.6, 523.9, 9.5));
  assert.ok(blocked(480.3, 521.86, 9.5));
  const [x, y] = EAST(98, -1.1);
  assert.ok(blocked(x, y, 12.7));
});
