// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { along, from, moments } from '../src/intro/film.js';
import { Shot } from '../src/intro/shots.js';

test('the shutter is open for its share of a picture, in even steps', () => {
  const m = moments(30, 30, .5, 8); assert.equal(m.length, 8); assert.equal(m[0], 1); assert.ok(m[7] < 1 + .5 / 30); assert.ok(Math.abs(m[7] - m[0] - 7 / 8 * .5 / 30) < 1e-9);
  assert.deepEqual(moments(3, 30, .5, 1), [.1]);
});
test('days jump and hours glide', () => {
  const d = [[0, 95], [3, 296]]; assert.equal(from(d, 0), 95); assert.equal(from(d, 2.9), 95); assert.equal(from(d, 3), 296);
  assert.equal(along([19, 21], 0), 19); assert.equal(along([19, 21], .5), 20); assert.equal(along([19, 21], 7), 21); assert.equal(along([9], .3), 9);
});
test('every shot of every city can be filmed', () => {
  for (const city of readdirSync(new URL('../cities/', import.meta.url))) {
    const file = new URL(`../cities/${city}/shots.json`, import.meta.url); if (!existsSync(file)) continue; const { shots } = JSON.parse(readFileSync(file)), names = new Set();
    for (const s of shots) { assert.ok(!names.has(s.name), s.name); names.add(s.name); assert.ok(s.seconds > 0, s.name); assert.ok(!s.weather || ['clear', 'cloudy', 'rain'].includes(s.weather), s.name); if (s.ride) assert.ok(s.line || s.from, s.name); else for (const v of [...new Shot(s).view(0).at, ...new Shot(s).view(s.seconds).to]) assert.ok(Number.isFinite(v), s.name); if (s.title) assert.ok(s.path, `${s.name}: the title screen needs a path`); }
  }
});
