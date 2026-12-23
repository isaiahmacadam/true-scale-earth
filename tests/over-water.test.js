// A footbridge over the water begins on one shore and ends on the other: whoever walks its middle line never stands above open water.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Network } from '../src/life/network.js';
import { around } from './world.js';

const file = gunzipSync(readFileSync(new URL('../public/data/vancouver/network.bin', import.meta.url))), net = new Network(parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)));
const bridges = [
  ['the Canoe Bridge', [[950, -1393], [1008, -1394.3]]],
  ['the seawall bridge of False Creek North on foot', [[2, -1511], [-.3, -1513.2], [-7.1, -1519.9], [-15.6, -1523.7], [-34.6, -1523.6], [-43.7, -1521.9], [-50.7, -1515.5], [-53, -1513.3], [-55, -1511.4]]],
  ['the same bridge by bike', [[-3, -1505.9], [-4.9, -1508.4], [-11.4, -1515.5], [-20.3, -1517.9], [-39.4, -1517.7], [-46.7, -1511.7], [-48.9, -1509.4], [-51, -1507.2]]]];

test('a footbridge over the water reaches the land at both ends', async () => {
  for (const [name, line] of bridges) {
    const { T, sky } = await around({ x: line[0][0], y: line[0][1] }, [], 70); let was = null, over = 0;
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
