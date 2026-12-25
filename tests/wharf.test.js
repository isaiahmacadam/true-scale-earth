// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DRY, SUNK, ashore, joined, open } from '../src/world/wharf.js';

const water = () => -3, walk = [[0, 0], [4, 0], [4, 20], [0, 20]], place = [[-5, 20], [12, 20], [12, 34], [-5, 34]], list = [[3.5, walk], [3.4, place]];
const long = (edges) => edges.reduce((n, [a, b]) => n + Math.hypot(b[0] - a[0], b[1] - a[1]), 0);

test('no railing runs across the way from one pier to the next', () => {
  const alone = open(walk, water, 3.5), both = open(walk, joined(water, list, walk), 3.5), next = open(place, joined(water, list, place), 3.4);
  assert.ok(Math.abs(long(alone) - 48) < 1, `${long(alone)}`); assert.ok(Math.abs(long(both) - 44) < 1, `${long(both)}`); assert.ok(Math.abs(long(next) - (62 - 4)) < 1.7, `${long(next)}`);
  assert.ok(!next.some(([a, b]) => a[1] === 20 && b[1] === 20 && Math.min(a[0], b[0]) < 2 && Math.max(a[0], b[0]) > 2), 'the middle of the way is open');
  assert.ok(Math.abs(long(open(walk, joined(water, [[3.5, walk], [1.2, place]], walk), 3.5)) - 48) < 1, 'a deck two metres lower is no way on');
});
test('two piers at the same height never share a piece of deck', () => {
  const { wharves } = JSON.parse(readFileSync(new URL('../cities/vancouver/models/wharves.json', import.meta.url))), on = (P, x, y) => { let odd = false; P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % P.length]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) odd = !odd; }); return odd; }, twice = [];
  for (const [i, [z, P]] of wharves.entries()) for (const [h, Q] of wharves.slice(i + 1)) { if (Math.abs(z - h) >= .35) continue; const [a, b, c, d] = [Math.max, Math.min].flatMap((far, k) => [0, 1].map((n) => far(...[P, Q].map((R) => (k ? Math.max : Math.min)(...R.map((p) => p[n]))))));
    let n = 0; for (let x = a + .25; x < c; x += .5) for (let y = b + .25; y < d; y += .5) if (on(P, x, y) && on(Q, x, y)) n++; if (n > 4) twice.push(`${Math.round((a + c) / 2)},${Math.round((b + d) / 2)}: ${n / 4} m2`); }
  assert.ok(wharves.length > 40); assert.deepEqual(twice, []);
});
test('a pier that is the boardwalk of a quay on the map lies below the paving there, one over the water does not', () => {
  const quay = () => 3.35, half = (x) => (x < 2 ? 3.35 : -3); assert.equal(ashore(walk, quay, 3.52), 1); assert.equal(ashore(walk, water, 3.5), 0); assert.ok(Math.abs(ashore(walk, half, 3.52) - .5) < .1 && .5 < DRY); assert.ok(SUNK > .1);
});
