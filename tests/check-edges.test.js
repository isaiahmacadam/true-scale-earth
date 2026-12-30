// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestOpen, openings } from '../tools/check-edges.mjs';

const drop = (x, y, d = .75) => ({ u: [x, y], d, deep: 3, on: 'water' });
const east = drop(1, 0), north = drop(0, 1);
const wall = (x) => ({ ax: x, ay: -1, bx: x, by: 1, top: 4, bot: 3 });
const city = (walls = [], objs = [], scales) => ({ wallsNear: () => walls, near: () => [{ objs, scales }] });

test('a wall must be between the feet and the drop it guards', () => {
  for (const x of [-.84, .95]) assert.equal(nearestOpen(city([wall(x)]), 0, 0, 3, [east]).behind, x < 0);
  const W = city([wall(.25)]);
  assert.equal(nearestOpen(W, 0, 0, 3, [east]), null);
  for (const falls of [[east, north], [north, east]]) assert.equal(nearestOpen(W, 0, 0, 3, falls).u, north.u);
});

test('a short rotated panel protects only its own length, even on a diagonal', () => {
  const panel = (x) => city([], [x, 0, 3, 0, 17], [-.3]);
  for (const x of [-.2, 1]) assert.equal(nearestOpen(panel(x), 0, 0, 3, [east]).behind, x < 0);
  assert.equal(nearestOpen(panel(.5), 0, 0, 3, [east]), null);
  const diagonal = drop(Math.SQRT1_2, Math.SQRT1_2, 1);
  assert.equal(nearestOpen(panel(.5), 0, 0, 3, [diagonal]).u, diagonal.u);
  const turned = city([], [.4, .4, 3, Math.PI / 4, 17], [-.3]);
  assert.equal(nearestOpen(turned, 0, 0, 3, [diagonal]), null);
  assert.equal(nearestOpen(turned, 0, 0, 3, [east]).u, east.u);
});

test('a missing two-metre panel is visible beside its neighbours and a wall behind the walk', () => {
  const west = drop(-1, 0);
  const check = (posts) => {
    const W = city([wall(.84)], posts.flatMap((y) => [-.2, y, 3, 0, 17]));
    const cells = [];
    for (const y of [-.5, .5]) {
      const f = nearestOpen(W, 0, y, 3, [west, drop(-Math.SQRT1_2, Math.sign(y) * Math.SQRT1_2)]);
      if (f) cells.push({ x: 0, y, z: 3, kind: 'paved', on: f.on, deep: f.deep });
    }
    return openings(cells);
  };
  assert.deepEqual(check([-2, 0, 2]), []);
  assert.equal(check([-2, 2])[0].long, 2);
});

test('a gap beside an open bank is separate from the ground outside the railing', () => {
  const W = city([], [.5, -2, 3, 0, 17, .5, 2, 3, 0, 17]);
  const cells = [];
  for (const x of [0, 1]) for (const y of [-2.5, -1.5, -.5, .5, 1.5, 2.5]) {
    const f = nearestOpen(W, x, y, 3, [drop(1, 0, 1.5 - x)]);
    if (f) cells.push({ x, y, z: 3, kind: 'soft', ...f });
  }
  const spots = openings(cells);
  assert.deepEqual(spots.filter((o) => !o.behind).map((o) => o.cells.sort(([a, b], [c, d]) => a - c || b - d)), [[[0, -.5], [0, .5], [1, -.5], [1, .5]]]);
  assert.equal(spots.filter((o) => o.behind).length, 2);
});
