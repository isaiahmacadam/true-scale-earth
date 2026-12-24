// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { foot } from '../src/city/foot.js';
import { parse } from '../src/city/format.js';
import { Beach, beaches } from '../src/world/beach.js';
import { around } from './world.js';

const BEACHES = { 'English Bay': [-1600, 240, 15], 'Third Beach': [-2585, 2100, 10] };          // a spot on the sand, and how many logs lie within 150 m at least
for (const [name, [x0, y0, least]] of Object.entries(BEACHES)) {
  const { T, city } = await around({ x: x0, y: y0 }, []), top = (x, y) => T.surface(x, y, 20), logs = [];
  for (const t of city.tiles.values()) for (let i = 0; i < t.objs.length; i += 5) { const [x, y, z, , k] = t.objs.subarray(i, i + 5); if (k > 30 && k < 34 && Math.hypot(x - x0, y - y0) < 150) logs.push([x, y, z]); }

  test(`${name}: logs lie on the sand, neither buried nor in the air`, () => { assert.ok(logs.length >= least, `${logs.length} logs`); for (const [x, y, z] of logs) assert.ok(Math.abs(z - top(x, y)) < .12, `log at ${Math.round(x)}, ${Math.round(y)} is ${(z - top(x, y)).toFixed(2)} m off the sand`); });

  test(`${name}: its sand gives way under a float, and pavement does not`, () => { let sand = 0, hard = 0, wrong = 0; for (let x = x0 - 60; x < x0 + 120; x += 2) for (let y = y0 - 60; y < y0 + 60; y += 2) { const s = city.sand(x, y); if (s) { sand++; if (!city.soft(x, y)) wrong++; } else if (!city.soft(x, y)) hard++; } assert.ok(sand > 100 && hard > 100, `${sand} sand, ${hard} hard`); assert.ok(wrong < sand * .05, `${wrong} of ${sand} spots of sand are hard`); });

  test(`${name}: the beach runs down to the water without a step`, () => {
    for (let k = -4; k <= 4; k++) {
      const y = y0 + k * 12; let last = top(x0 + 10, y);
      for (let x = x0 + 10; x > x0 - 60; x -= .5) { const z = top(x, y); if (z < .5) break; assert.ok(Math.abs(z - last) < .25, `a step of ${(z - last).toFixed(2)} m at ${x}, ${y}`); last = z; }
    }
  });
}

const file = new URL('../public/data/vancouver/beaches.bin', import.meta.url);
test('beach grass grows in lawn and sand, never in a paved path', { skip: !existsSync(file) }, async () => {
  const { T, city } = await around({ x: -1300, y: -590 }, []), b = gunzipSync(readFileSync(file)), map = beaches(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), () => 1), beach = new Beach(new THREE.Scene(), city, T, map, { add() {} }), grown = [], tufts = beach.pools[0], put = tufts.put;
  tufts.put = function (x, y, ...more) { grown.push([x, y]); return put.call(this, x, y, ...more); }; for (const [x, y] of [[-1330, -530], [-1290, -600], [-1250, -660]]) beach.update(x, y, T.ground(x, y) + 2);
  assert.ok(grown.length > 60, `${grown.length} tufts`); for (const [x, y] of grown) { const m = foot(city.tiles, city.man, x, y); assert.ok([2, 4, 8, 9, 10, 32].includes(m), `a tuft in ground ${m} at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
});
