// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Site } from '../src/world/site.js';
import { away } from '../src/world/raising.js';
import { ahead } from '../tools/ahead.mjs';
import { build } from '../cities/richmond/models/brighouse-station.js';

test('a phone resuming along either track or by the chapel loads the local models', async () => {
  const { at } = await ahead(new URL('../public/data/richmond', import.meta.url).pathname);
  for (const [x, y] of [[161, 187], [166, 252], [150, 998], [156, 998]]) {
    assert.equal(away(at['brighouse-station'], x, y), 0);
  }
  assert.equal(away(at['outdoor-stairs'], -525, 162), 0);
});

test('both long skylight bars meet every rib from the wave roof to the east wall', () => {
  const site = new Site({ ground: () => 1, level: () => 1, surface: () => 1, deck: () => 8.65 });
  const bars = [], ribs = [];
  const rod = site.rod.bind(site), slab = site.slab.bind(site);
  site.rod = (a, b, ...args) => {
    if (a[0] > 171.4 && a[0] < 174.95 && b[1] - a[1] > 50 && a[2] > 13) bars.push([a, b]);
    return rod(a, b, ...args);
  };
  site.slab = (points, depth, ...args) => {
    if (points[0][0] === 171.4 && points[1][0] === 174.95) ribs.push([points[0], points[1], depth]);
    return slab(points, depth, ...args);
  };
  build(site);
  assert.equal(bars.length, 2);
  assert.ok(ribs.length > 1);
  for (const [a, b] of bars) for (const [left, right, depth] of ribs) {
    const top = left[2] + (right[2] - left[2]) * (a[0] - left[0]) / (right[0] - left[0]);
    const z = a[2] + (b[2] - a[2]) * (left[1] - a[1]) / (b[1] - a[1]);
    assert.ok(z > top - depth && z < top, `bar at ${a[0]} misses rib at ${left[1]}`);
  }
});
