// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A footbridge over the water begins on one shore and ends on the other: whoever walks its middle line never stands above open water.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Network } from '../src/life/network.js';
import { around, man } from './world.js'; import { Rider } from '../src/play/rider.js';

const file = gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url))), net = new Network(parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)));
const bridges = [
  ['the Canoe Bridge', [[950, -1393], [1008, -1394.3]], ['canoe-bridge', 'canoe-bridge-landing']],
  ['the seawall bridge of False Creek North on foot', [[2, -1511], [-.3, -1513.2], [-7.1, -1519.9], [-15.6, -1523.7], [-34.6, -1523.6], [-43.7, -1521.9], [-50.7, -1515.5], [-53, -1513.3], [-55, -1511.4]]],
  ['the same bridge by bike', [[-3, -1505.9], [-4.9, -1508.4], [-11.4, -1515.5], [-20.3, -1517.9], [-39.4, -1517.7], [-46.7, -1511.7], [-48.9, -1509.4], [-51, -1507.2]]]];

test('a footbridge over the water reaches the land at both ends', async () => {
  for (const [name, line, models = []] of bridges) {
    const { T, sky } = await around({ x: line[0][0], y: line[0][1] }, models, 70); let was = null, over = 0;
    for (let k = 1; k < line.length; k++) {
      const [x0, y0] = line[k - 1], [x1, y1] = line[k], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, z = T.surface(x, y, 30), here = `${name}, ${x.toFixed(1)}, ${y.toFixed(1)}`;
        assert.ok(z > sky.sea + 1, `${here}: only the water`); assert.ok(was === null || Math.abs(z - was) < .35, `${here}: a step of ${(z - was).toFixed(2)} m`);
        if (T.ground(x, y) < sky.sea) over++; was = z;
      }
    }
    assert.ok(over > 20, `${name}: ${over / 2} m over the water`);
  }
});

test('nothing stands across the ends of a footbridge', async () => {
  for (const [name, line, models = []] of bridges) for (const way of [line, [...line].reverse()]) {
    const { T, city } = await around({ x: way[0][0], y: way[0][1] }, models, 70), S = man.tile; city.parked = 0;
    city.near = (x, y, r) => [...city.tiles.values()].filter((t) => x > t.x - r && x < t.x + S + r && y > t.y - r && y < t.y + S + r);
    const r = new Rider(city, T); r.walk = true; r.place(way[0][0], way[0][1], way[1]); let i = 1, t = 0, stuck = 0; const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    while (i < way.length && t < 90) {
      const [gx, gy] = way[i]; if (Math.hypot(gx - r.x, gy - r.y) < 1.2) { i++; continue; }
      r.a += Math.max(-.1, Math.min(.1, wrap(Math.atan2(gy - r.y, gx - r.x) - r.a))); r.update(1 / 60, { go: 1, turn: 0, sharp: 0 }); t += 1 / 60;
      stuck = r.v < .4 && t > 3 ? stuck + 1 / 60 : 0; assert.ok(stuck < 1.5 && !r.lost, `${name}: stopped at ${r.x.toFixed(1)}, ${r.y.toFixed(1)}`);
    }
    assert.equal(i, way.length, `${name}: did not arrive`);
  }
});
