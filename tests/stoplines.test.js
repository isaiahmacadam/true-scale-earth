// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { Network } from '../src/life/network.js';
import { stopLine } from '../tools/check-stoplines.mjs';

test('white stop lines count on streets and bridges, green cycleway blocks do not', () => {
  for (const deck of [0, 16]) {
    assert.equal(stopLine(6 + deck), true);
    assert.equal(stopLine(38 + deck), false);
  }
});

test('a short approach can use its line where no traffic can enter from behind', () => {
  const stop = (side) => {
    const rec = [0, 1, 300, 300, 1, 150, 1, 150, 300, 50, 0, 2], pts = [0, 0, 21, 0];
    rec.push(1, 3, 300, 300, 1, 150, 1, 150, 300, 50, 0, 2); pts.push(21, 0, 21, 40);
    if (side) { rec.push(2, 0, 300, 300, 1, 150, 1, 150, 300, 50, 0, 2); pts.push(0, 40, 0, 0); }
    const net = new Network({ meta: { unit: 1, stop: .2 }, nodes: [0, 0, 21, 0, 0, 40, 21, 40], signals: [21, 0, 0], ctrl: [-1, 0, -1, -1],
      pts, rec: new Uint16Array(rec), stop: [80, 0, 0, 0], wnodes: [], wpts: [], wrec: [] });
    return net.edges[0].stop;
  };
  assert.equal(stop(false), 4.4);
  assert.equal(stop(true), 21 - 3.8 - 4.6);      // the car still needs room behind the previous junction
});
