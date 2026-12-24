// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where a beach meets the land there is no slit: whoever walks from the grass or the walk onto the sand never drops to the seabed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around } from './world.js';

const beaches = JSON.parse(readFileSync(new URL('../cities/vancouver/people.json', import.meta.url))).scenes.filter((s) => s.what === 'beach');

test('the sand of every beach with people on it joins the land without a hole', async () => {
  for (const b of beaches) {
    const { T, sky } = await around({ x: b.at[0], y: b.at[1] }, [], 60), c = Math.cos(b.a), s = Math.sin(b.a); let walked = 0;
    for (let v = -b.wide; v <= b.wide; v += 1) { let was = null; for (let u = -20; u < 40; u += .25) { const x = b.at[0] + u * c - v * s, y = b.at[1] + u * s + v * c, z = T.surface(x, y, 9); if (was !== null) assert.ok(was - z < .8, `${b.name}: ${(was - z).toFixed(1)} m down at ${x.toFixed(1)}, ${y.toFixed(1)}`); if (z < sky.sea) break; if (T.shore(x, y) !== null) walked++; was = z; } }
    assert.ok(walked > 200, `${b.name}: ${walked} steps on sand`);
  }
});
