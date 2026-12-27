// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Use the places the rain test visits and the city's own trees, including those planted above street level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { Site } from '../src/world/site.js';
import { Litter } from '../src/world/litter.js';
import { Trees } from '../src/world/trees.js';

const data = name => JSON.parse(readFileSync(new URL('../cities/vancouver/' + name + '.json', import.meta.url)));
const { dry } = data('covered'), { rooms } = data('rooms');

test('every walk-in room has a stop on the covered route', () => {
  for (const { file } of rooms) assert.ok(dry.some(p => p.room === file), file);
});

test('the wind and ground find no leaves or petals at the covered stops', async () => {
  const { city, T } = await around((x, y, size) => dry.some(({ at: [a, b] }) => a >= x - 24 && a < x + size + 24 && b >= y - 24 && b < y + size + 24), []);
  for (const name of ['central-library', 'waterfront', 'city-square', 'broadway-cambie', 'convention-centre', 'granville-island-market']) {
    const site = new Site(T);
    (await import('../cities/vancouver/models/' + name + '.js')).build(site);
    city.addRoofs(new Float32Array(site.roofs), name);
    city.tiles.set(name, { trees: new Float32Array(site.planted.flatMap(([x, y, h, r, kind, z]) => [x, y, z, h, r, kind])) });
  }
  const litter = new Litter(), trees = Object.assign(Object.create(Trees.prototype), { city, litter, every: true });
  const found = [];
  for (const { name, at: [x, y, z] } of dry) {
    const near = [];
    for (const { trees: o } of city.tiles.values()) for (let i = 0; i < o.length; i += 6) if (Math.hypot(o[i] - x, o[i + 1] - y) < 24) near.push(...o.subarray(i, i + 6));
    city.near = () => [{ trees: near }];
    for (const day of [103, 321]) {
      trees.fell = null; litter.on(day);
      do { trees.fall(x, y, z ?? T.ground(x, y)); } while (trees.checking);
      if (!litter.full) continue;
      const i = Math.floor((x - litter.x) / 1.5) + 128, j = Math.floor((y - litter.y) / 1.5) + 128;
      for (const band of [0, 1]) if (litter.map.image.data[((j + 256 * band) * 256 + i) * 4 + 3]) found.push([name, day]);
    }
  }
  assert.deepEqual(found, []);
});
