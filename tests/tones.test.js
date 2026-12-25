// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The map of wall colours that mirrors read: a new tile sends its own corner of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { onto } from '../src/core/piece.js';
import { Tones } from '../src/world/tones.js';

test('a new tile sends its own corner of the map, as the map has it', () => {
  const t = new Tones({ ground: (x) => x / 10 }, [0, 0, 1600, 1600]), got = []; assert.equal(t.w, 200); onto({ copyTextureToTexture: (p, map, region, at) => got.push([p.image, at.x, at.y]) });
  t.add({ x: 400, y: 800, dabs: [4, 4, .5, .2, .9, 396, 44, .25, -.5, 0, -2000, 5, 1, 1, 1] }); t.add({ x: 0, y: 0, dabs: [] }); onto(null);
  assert.equal(got.length, 1); const [{ data, width, height }, x, y] = got[0]; assert.deepEqual([width, height, x, y], [50, 6, 50, 100]);
  for (let j = 0; j < height; j++) for (let i = 0; i < width * 4; i++) assert.equal(data[j * width * 4 + i], t.data[((y + j) * t.w + x) * 4 + i]); assert.equal(data[2], Math.floor(.9 * 255)); assert.equal(data[3], 40, 'the height of the ground stays');
});
