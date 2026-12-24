// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A forest is closed: from above you see treetops, not the ground between them, and ferns grow only on its floor.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js'; import { Solid } from '../src/world/solid.js'; import { Skyline } from '../src/world/skyline.js';

const dir = new URL('../public/data/vancouver/', import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, dir))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

test('the treetops of the big park close over its woods', () => {
  const man = JSON.parse(readFileSync(new URL('city.json', dir))), { tree, meta: { w, treecell = 2 } } = raw('maps.bin'), [x0, y0] = man.extent, n = w * 2 / treecell | 0;
  for (const [name, a, b, c, d] of [['west of the causeway', -1950, 2050, -1700, 2450], ['east of the causeway', -1500, 2350, -1250, 2750]]) {
    let all = 0, under = 0; for (let y = b; y < d; y += treecell) for (let x = a; x < c; x += treecell) { all++; if (tree[((y - y0) / treecell | 0) * n + ((x - x0) / treecell | 0)] > 16) under++; }
    assert.ok(under / all > .85, `${name}: ${(under / all * 100).toFixed(0)}% under trees`);
  }
});

test('treetops at 4 m are read at the right place', () => {
  const w = 128, h = 128, tree = new Uint8Array(64 * 64); tree[10 * 64 + 20] = 30 << 2;
  const s = new Skyline({ ground: () => 0 }, { roof: new Uint8Array(w * h), tree, meta: { w, h, cell: 2, treecell: 4 } }, { extent: [0, 0, 256, 256], water: [] });
  assert.deepEqual([s.stands(20 * w + 40), s.stands(21 * w + 41), s.stands(22 * w + 40), s.stands(20 * w + 39)], [30, 30, 0, 0]);
});

test('ferns ask for the floor of a forest, half a metre at a time', () => {
  const wood = new Uint8Array(80000), k = 100 * 800 + 201; wood[k >> 3] |= 1 << (k & 7);
  const city = Object.assign(Object.create(Solid.prototype), { man: { grid: [-400, 0], tile: 400 }, tiles: new Map([['0_0', { wood }], ['1_0', {}]]) });
  assert.equal(city.wood(-400 + 100.7, 50.2), true); assert.equal(city.wood(-400 + 101.2, 50.2), false); assert.equal(city.wood(10, 10), false); assert.equal(city.wood(900, 10), false);
});
