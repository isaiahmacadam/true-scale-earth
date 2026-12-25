// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Water birds glide down onto the water, they never drop the last bit in a single picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';
import { settle } from '../src/world/swell.js';
import { SeaLife } from '../src/life/sealife.js';

const place = JSON.parse(readFileSync(new URL('../cities/vancouver/wildlife.json', import.meta.url))), STEP = 1 / 30;

test('every flock that is sent off lands again without a drop', async () => {
  const [x, y] = [-1650, 400], { T, city, sky } = await around({ x, y }, [], 200); city.near = () => [...city.tiles.values()]; city.version = 1; settle(sky);
  const L = new SeaLife({ city, terrain: T, sky }, place), me = { x, y, z: T.surface(x, y, 99), v: 0 }, when = { hour: 13, month: 1 }, was = new Map(); let down = 0, most = 0;
  for (let i = 0; i < 90 / STEP; i++) {
    L.update(STEP, me, when);
    if (i === 60) for (const f of L.birds.flocks) for (const b of f.birds) L.birds.off(b, f, [b.x - 5, b.y, 0, 0]);
    for (const b of L.birds.list) { const w = was.get(b); if (w?.state === 'fly' && b.state !== 'fly') { down++; most = Math.max(most, w.z - b.z); } was.set(b, { state: b.state, z: b.z }); }
  }
  assert.ok(down > 5, `only ${down} landed`); assert.ok(most < .12, `a bird drops ${most.toFixed(2)} m in one picture`);
});
