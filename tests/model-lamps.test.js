// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every light of a hand-made model has a place, a height, a reach and a strength. One number too many in a call once took the height
// from the lamps of five houses at the water: they lit nothing, and nobody saw it by day.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { Site } from '../src/world/site.js';

test('the lamps of all hand-made models have numbers that make sense', async () => {
  const data = new URL('../public/data/vancouver/', import.meta.url), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data))), T = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data);
  let n = 0; for (const name of JSON.parse(readFileSync(new URL('../cities/vancouver/landmarks.json', import.meta.url)))._models.files) {
    const s = new Site(T); (await import(`../cities/vancouver/models/${name}.js`)).build(s);
    for (const l of s.lamps) { n++; assert.ok([l.x, l.y, l.z, l.h, l.reach, l.power].every(Number.isFinite) && l.h >= 0 && l.h < 60 && l.reach > 0 && l.reach < 80, `${name}: ${JSON.stringify(l)}`); }
  }
  assert.ok(n > 500, `${n} lamps`);
});
