// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { underfoot, rims } from '../src/city/seams.js';
import { Lawn } from '../src/world/lawn.js';
import { U } from '../src/core/shared.js';
import { BANDS } from '../src/world/grime.js';

// The same lawn between two paths, moved by half a metre. Neither path should take the middle of the lawn with it.
function strip(width, offset, paving) {
  const p = [], a = [], ind = [], y = 200 + offset;
  function band(lo, hi, m) {
    const k = p.length / 3;
    for (const [x, v] of [[190, lo], [210, lo], [210, hi], [190, hi]]) { p.push(x, .15, -v); a.push(m, 0, 0, 0); }
    ind.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  band(196, y - width / 2, 0); band(y - width / 2, y + width / 2, 2); band(y + width / 2, 205, paving);
  const args = [p, a, ind].map((a) => ({ a, n: a.length })), [foot, rise] = underfoot(...args, () => .15);
  const tile = { foot, rise, trees: [], objs: [] }; tile.rim = rims(foot, ...args, tile);
  const city = { man: { grid: [0, 0], tile: 400 }, tiles: new Map([['0_0', tile]]), near: () => [tile] };
  const l = new Lawn(new Scene(), city, { built: [], ground: () => 0, deck: () => null });
  U.uLitter.value = { image: { data: new Uint8Array(256 * 256 * 4 * BANDS) } };
  l.wear.update(200, 200);
  return l;
}

for (const width of [.45, 1.05]) for (const offset of [0, .5]) test(`a ${width} m lawn at offset ${offset} keeps its middle and ends at the paving`, () => {
  for (const paving of [1, 8, 11]) {
    const l = strip(width, offset, paving), mid = 200 + offset;
    assert.ok(l.square(200, 200), 'a lawn between the centres still gets blades');
    assert.ok(l.wear.any, 'even when it is the only lawn on the map');
    const d = U.uLitter.value.image.data, row = (j) => {
      const i = ((5 * 256 + 128 + j) * 256 + 128) * 4;
      return d[i] | d[i + 1] << 8;
    };
    for (let j = -1; j <= 1; j++) for (let s = 0; s < 16; s++) {
      const y = 200 + j + ((s >> 2) + .5) / 4;
      assert.equal(row(j) >> s & 1, +(Math.abs(y - mid) < width / 2), `quarter at ${y}, paving ${paving}`);
    }
  }
});
