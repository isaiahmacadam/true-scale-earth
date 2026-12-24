// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a street edge or a parking deck ends at a wall, the game shows a wall and not a mound of grass (pipeline/terraces.py).
import test from 'node:test'; import assert from 'node:assert/strict';
import { around } from './world.js';
import { Terrain } from '../src/city/terrain.js';
test('beside the rail yard at the waterfront station the upper level is flat right up to its wall', async () => {
  const { T } = await around({ x: 745, y: 80 }, [], 60);
  for (const [from, to] of [[[732, 70], [764, 70]], [[728, 90], [765, 90]], [[716, 98], [748, 104]]]) {
    const n = 80, z = Array.from({ length: n + 1 }, (_, i) => T.surface(from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n, 99)), on = z.filter((h) => h > 7 && h < 12);
    assert.ok(z[0] > 12.5 && z[n] < 6.5, `two levels, ${z[0].toFixed(1)} and ${z[n].toFixed(1)}`); assert.ok(on.length <= 1, `a slope between ${from} and ${to}: ${on.map((h) => h.toFixed(1))}`);
  }
});

test('nobody is lifted on to a wall or a bridge from the ground beside it', () => {
  const beside = (deck) => Object.assign(Object.create(Terrain.prototype), { floors: [], ground: () => 5, level: () => 5, rideable: () => true, deck: () => deck }).surface(0, 0, 5 + .6);      // a rider asks 60 cm above the wheels
  assert.equal(beside(6.1), 5, 'an edge of 1.1 m carries whoever stands below it'); assert.equal(beside(5.5), 5.5, 'the end of a ramp is out of reach');
});

test('the wall of a terrace stands without a gap where the terrace itself falls steeply', async () => {
  const { T, city } = await around({ x: -262, y: -2377 }, [], 30), walls = [...new Set([...city.walls.values()].flat())]; let falls = 0; const open = [];
  const away = (x, y, w) => { const u = w.bx - w.ax, v = w.by - w.ay, k = Math.max(0, Math.min(1, ((x - w.ax) * u + (y - w.ay) * v) / (u * u + v * v || 1))); return Math.hypot(w.ax + u * k - x, w.ay + v * k - y); };
  for (let y = -2386; y < -2368; y += .5) for (let x = -272; x < -252; x += .5) for (const q of [[x + 1, y], [x, y + 1]]) {
    if (Math.abs(T.surface(x, y, 99) - T.surface(...q, 99)) < 2) continue; falls++; if (!walls.some((w) => away((x + q[0]) / 2, (y + q[1]) / 2, w) < 1.8)) open.push([x, y]);
  }
  assert.ok(falls > 20, `${falls} places where it goes down`); assert.ok(open.length === 0, `no wall at ${open.join(' and ')}`);
});
