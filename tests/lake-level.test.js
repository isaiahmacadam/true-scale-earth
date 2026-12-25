// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A lake whose bed lies lower than the sea: everything floats on the water that is drawn, not at the height of the sea below it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { world, pilot, flyFor } from '../tools/check-flight.mjs';

const cities = readdirSync(new URL('../public/data/', import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory() && ['city.json', 'terrain.bin', 'maps.bin', 'far.bin'].every((f) => existsSync(new URL(`../public/data/${d.name}/${f}`, import.meta.url)))).map((d) => d.name);
for (const city of cities) test(`${city}: the water of every lake stands as high as it is drawn, and a plane that hits it hard floats on it again`, async () => {
  const w = await world(city), { sky } = w;
  for (const l of sky.lakes) {
    const at = []; for (let x = l.b[0]; x < l.b[2]; x += 9) for (let y = l.b[1]; y < l.b[3]; y += 9) if (sky.lake(x, y, [l]) !== null) { assert.equal(sky.water(x, y), l.z, `${x}, ${y}`); let open = !sky.deck(x, y); for (let k = 0; k < 12; k++) for (const d of [20, 45]) { const u = x + Math.cos(k * .5236) * d, v = y + Math.sin(k * .5236) * d; if (sky.lake(u, v, [l]) === null || sky.top(u, v) > l.z + .5) open = false; } if (open) at.push([x, y]); }
    for (let k = 0; k < Math.min(8, at.length); k++) {
      const [x, y] = at[Math.floor(k / 8 * at.length)], r = pilot(w, x, y, k, l.z + 14); r.v = 50; r.fl.hold = null; r.fl.vz = -18; r.fl.ask = -.4; let still = 0;
      flyFor(r, 40, (t) => ({ pitch: t < 1 ? -1 : 0, go: t < 1 ? 0 : -1 }), (t, q) => { still = !q.fl.up && !q.fl.body && Math.abs(q.v) < .5 ? still + 1 : 0; return still > 60; });
      const wet = sky.water(r.x, r.y); if (!still || wet === null || r.fl.ground) continue; assert.ok(Math.abs(r.z - wet) < .3, `${r.x.toFixed()}, ${r.y.toFixed()}: ${(r.z - wet).toFixed(2)} m off the water`);
    }
  }
});
