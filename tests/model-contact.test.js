// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Rider } from '../src/play/rider.js';
import { Solid } from '../src/world/solid.js';
import { Shell } from '../src/world/skin.js';
import { enter } from '../src/world/inside.js';
import { around } from './world.js';

test('a model supplies upright panels, leaving the arcade, the gate and the parkade open', () => {
  const city = new Solid({ extent: [0, 0, 400, 400], tile: 400 }), ground = { surface: () => 0 };
  city.decks = null;
  const site = new Shell(ground);
  const panel = (s, a, b, low) => s.panel([12, a, low], [12, b, low], [12, b, 20], [12, a, 20], {});
  city.addPanels(site.exterior((s) => { panel(s, 0, 5, 0); panel(s, 5, 12, 4); panel(s, 16, 21, 0); }));
  panel(site, 12, 16, 0);      // a door drawn later, not a permanent wall
  const rider = new Rider(city, ground), hits = (y) => rider.collide(11.9, y, .34)[0] < 0;
  assert.ok(hits(3) && hits(18));
  assert.ok(!hits(8) && !hits(14));
  rider.floor = 5; assert.ok(hits(8) && !hits(14));
  assert.deepEqual([...city.wallsNear(12, 3)], [], 'no change to the walls used by people');
  city.high = true; assert.ok(hits(3) && hits(8), 'the gull and drone still see model panels');
  city.high = false;
  const pass = (x, y) => [x, y], close = enter(city, { floors: [] }, {
    at: pass, own: pass, gate: [[0, -1], [24, -1], [24, 6], [0, 6]], walls: [], doors: [], floors: [],
  }, 'room');
  assert.ok(!hits(3) && hits(18));
  close(); assert.ok(hits(3), 'the same panel closes again after the room leaves');
});

test('approach large panels of the real landmarks on wheels and on foot, including long frames', async () => {
  const targets = [
    ['convention-centre', 361.93, 441.91, 360.7, 439.17, 15.07],
    ['electra', -319.55, -383.75, -317.21, -381.87, 37.41],
    ['the-post', 473.81, -461.31, 475.92, -459.18, 29.52],
    ['vancouver-house', -741.2, -1067.64, -738.82, -1069.47, 13.7],
    ['butterfly', -402.6, -320.6, -400.05, -322.18, 41.24],
  ];
  const { T, city } = await around(() => false, targets.map(([name]) => name));
  for (const [name, x, y, X, Y, h] of targets) for (const dt of [1 / 60, .1]) for (const walk of [true, false]) {
    const r = new Rider(city, T), a = Math.atan2(Y - y, X - x), c = Math.cos(a), s = Math.sin(a);
    const v = (walk ? 40 : 100) / 3.6, z = T.surface(x, y, h + .6);
    Object.assign(r, { x, y, z, a, v, walk, floor: z, base: z, limit: 100, pace: 40, wx: v * c, wy: v * s });
    for (let t = 0; t < .4; t += dt) {
      r.update(dt, { go: 1, turn: 0 });
      assert.ok((r.x - X) * c + (r.y - Y) * s < 0 && !r.lost, name);
    }
  }
});
