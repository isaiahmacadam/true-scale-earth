// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { Shot } from '../src/intro/shots.js';
import { TRAFFIC } from '../src/settings.js';

const L = { name: 'a bend', seconds: 10, path: [{ at: [0, 0, 2], to: [50, 0, 2] }, { at: [10, 0, 2], to: [50, 10, 2] }, { at: [40, 30, 6], to: [50, 80, 2], fov: 40 }] };
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('a shot starts at its first point, ends at its last and stays there', () => {
  const s = new Shot(L); assert.ok(apart(s.view(0).at, [0, 0, 2]) < 1e-6); for (const t of [10, 99]) { assert.ok(apart(s.view(t).at, [40, 30, 6]) < 1e-6); assert.ok(Math.abs(s.view(t).fov - 40) < 1e-6); }
});
test('the camera keeps one speed, however its points are spread', () => {
  const s = new Shot(L), far = []; for (let t = 1; t <= 9; t += .5) far.push(apart(s.view(t).at, s.view(t - .5).at)); assert.ok(Math.max(...far) < Math.min(...far) * 1.5, far.map((v) => v.toFixed(2)).join(' '));
});
test('a path of one point is refused', () => assert.throws(() => new Shot({ name: 'x', path: [L.path[0]] })));
test('a shot asks only for traffic that the settings know, or its streets stay empty', () => {
  for (const s of JSON.parse(readFileSync(new URL('../cities/vancouver/shots.json', import.meta.url))).shots) assert.ok(!s.traffic || s.traffic in TRAFFIC, `${s.name}: ${s.traffic}`);
});

test('each title screen path has a unique name, a duration, known weather and a view all along it', () => {
  for (const city of readdirSync(new URL('../cities/', import.meta.url))) {
    const file = new URL(`../cities/${city}/shots.json`, import.meta.url); if (!existsSync(file)) continue;
    const { shots } = JSON.parse(readFileSync(file)), names = new Set();
    for (const s of shots) {
      assert.ok(!names.has(s.name), s.name); names.add(s.name); assert.ok(s.seconds > 0, s.name);
      assert.ok(!s.weather || ['clear', 'cloudy', 'fog', 'rain'].includes(s.weather), s.name);
      assert.ok(s.title && s.path, `${s.name}: the title screen needs a path`);
      const shot = new Shot(s);
      for (const t of [0, s.seconds / 2, s.seconds]) {
        const { at, to, fov } = shot.view(t); for (const v of [...at, ...to, fov]) assert.ok(Number.isFinite(v), s.name);
      }
    }
  }
});
