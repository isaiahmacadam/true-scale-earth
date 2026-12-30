// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DRY, SUNK, ashore, deck, joined, open, plate } from '../src/world/wharf.js';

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

test('a wide gangway on the skew has its whole landing, even between samples of the shoreline', () => {
  const poly = [[-10, -4], [10, -4], [10, 0], [-10, 0]];
  const gates = [[0, -.7, 0, 12, 0, 3.2], [6, -.7, 8, 12, 0, 2.4]];
  const edges = open(poly, water, 3, { gates });
  const front = edges.filter(([a, b]) => a[1] === 0 && b[1] === 0);
  assert.equal(front.length, 3);
  for (const [x, y, u, v, , width] of gates) {
    const l = Math.hypot(u - x, v - y);
    for (const [a, b] of front) for (const p of [a, b]) for (const back of [0, .24]) {
      const across = ((p[0] - x) * (v - y) - (p[1] - back - y) * (u - x)) / l;
      assert.ok(Math.abs(across) >= width / 2, `curb at ${p} on the landing`);
    }
  }
  assert.ok(front.some(([a, b]) => Math.min(a[0], b[0]) < 3 && Math.max(a[0], b[0]) > 3));
  assert.equal(edges.filter(([a, b]) => a[1] === -4 && b[1] === -4).length, 1);
});

test('the cut for a gangway leaves the long sides of its approach guarded', () => {
  const poly = [[-1, -30], [1, -30], [1, 0], [-1, 0]];
  const gates = [[0, -.7, 0, 12, 0, 1.5]];
  const edges = open(poly, water, 3, { gates });
  for (const x of [-1, 1]) assert.ok(edges.some(([a, b]) => a[0] === x && b[0] === x && Math.max(a[1], b[1]) > -2));
});

test('the inside face alone reaches the plate and the guard ends at the frame', () => {
  // The outside edge is 1.10 m from the head, beyond the 95 cm landing.
  // The inside of the 24 cm kerb is still on it, 86 cm from the head.
  const poly = [[-10, -4], [10, -4], [10, 0], [-10, 0]];
  const edges = open(poly, water, 3, { gates: [[0, -1.1, 0, 12, 0, 3.2]] });
  const front = edges.filter(([a, b]) => a[1] === 0 && b[1] === 0);
  assert.equal(front.length, 2);
  const ends = front.flatMap(([a, b]) => [a[0], b[0]]).sort((a, b) => a - b);
  assert.ok(Math.abs(ends[1] + 1.67) < .001 && Math.abs(ends[2] - 1.67) < .001);
});

test('a timber quay meets the paving all along its side, even on a slope', () => {
  const h = ([, y]) => 3.8 + y * .025, site = { rails: [], ground(p) { this.walk = p; }, slab(p) { this.base = p; } };
  deck(site, walk, h, [[walk[0], walk[1]]]); plate(site, walk, (p) => h(p) - SUNK);
  assert.ok(site.walk.length > walk.length);
  for (const [i, p] of site.walk.entries()) {
    assert.equal(p[2], h(p)); assert.equal(site.base[i][2], h(p) - SUNK);
  }
  assert.deepEqual(site.rails, [0, 0, 4, 0, 3.8 + 1.1, 3.8 - .4]);
  deck(site, walk, 3.75, []); assert.deepEqual(site.walk, walk.map((p) => [...p, 3.75]));
});
