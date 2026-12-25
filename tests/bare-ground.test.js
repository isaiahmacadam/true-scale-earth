// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ground that a model lays takes the mapped ground away. A strip whose surface was forgotten carries feet and wheels, but nothing is
// drawn there and the sea shows through: behind the granite steps at Olympic Village it did. `null` says that this is meant.
// Models that only lie on top of the mapped ground (overQuay) take nothing away.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { landOf } from '../tools/rock.mjs'; import { Site } from '../src/world/site.js';

const root = new URL('..', import.meta.url), data = new URL('public/data/vancouver/', root), raw = gunzipSync(readFileSync(new URL('terrain.bin', data)));
const land = landOf(parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), JSON.parse(readFileSync(new URL('city.json', data))), data);
class Watched extends Site {
  bare = new Set();
  tri(a, b, c, style, under) { if (style === undefined) this.bare.add(`${a[0].toFixed(0)}, ${a[1].toFixed(0)}`); return super.tri(a, b, c, style, under); }
}

test('a strip without a surface is found', () => {
  const s = new Watched(land), stone = { c: '#888888', r: .9 }, rows = [0, 4].map((y) => [0, 2, 4].map((x) => [x, y, 5]));
  s.run(rows, [stone]); assert.equal(s.bare.size > 0, true);
  const t = new Watched(land); t.run(rows, stone); t.run(rows, [stone, null]); assert.equal(t.bare.size, 0);
});

test('every piece of ground a model lays has a surface, or says that it has none', async () => {
  const wrong = [];
  for (const name of JSON.parse(readFileSync(new URL('cities/vancouver/landmarks.json', root)))._models.files) { const { build, overQuay } = await import(`../cities/vancouver/models/${name}.js`), s = new Watched(land); build(s); if (!overQuay && s.bare.size) wrong.push(`${name}: ${[...s.bare].slice(0, 4).join(' | ')}`); }
  assert.deepEqual(wrong, []);
});
