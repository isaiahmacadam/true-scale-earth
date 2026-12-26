// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { tuck } from '../src/city/tuck.js';
import { readFault, noWorse } from '../tools/known-faults.mjs';
import { made } from '../tools/on-main.mjs';
import { compare, portion, profiles, sayBorder, splits } from '../tools/check-borders.mjs';

const size = 8, grid = [-10, 20];
// A strip across a tile for every pair of successive [north, height] points.
function tile(near, mid = near, extra = []) {
  const pos = [], mat = [];
  function mesh(points) {
    const idx = [];
    for (const [line, m] of [[points, 2], ...extra]) {
      for (let i = 1; i < line.length; i++) {
        const [a, h] = line[i - 1], [b, z] = line[i], k = pos.length / 3;
        pos.push(0, h, -a, size, h, -a, size, z, -b, 0, z, -b);
        for (let j = 0; j < 4; j++) mat.push(m, 0, 0, 0);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
    return new Uint32Array(idx);
  }
  const idx = mesh(near), simple = mesh(mid);
  return profiles(tuck({ idx, mid: simple, pos: new Float32Array(pos), mat: new Uint8Array(mat), nor: new Int8Array(mat.length) }), size);
}
const flat = (z) => [[0, z], [size, z]];
const check = (...tiles) => {
  const map = new Map(tiles.map((t, i) => [`${i % 2}_${i >> 1}`, t]));
  return compare(map, [[0, 0], [1, 0], [0, 1], [1, 1]].slice(0, tiles.length), { tile: size, grid });
};

test('a clean sloping border passes even with another cut on one side', () => {
  const r = check(tile([[0, 1], [3, 4], [8, 9]]), tile([[0, 1], [8, 9]]));
  assert.equal(r.borders, 1); assert.deepEqual(r.found, []);
});

test('a step names the tiles and the height of the packed ground', () => {
  const r = check(tile(flat(1)), tile(flat(1.101)));
  assert.equal(r.found.length, 4);
  const o = r.found[0];
  assert.deepEqual(o.tiles, ['0_0', '1_0']); assert.equal(o.cm, 100 * 52 / 512);
  assert.deepEqual([o.x, o.from, o.to], [-2, 20, 28]);
});

test('a gap at an extra cut on either side peaks between the common ends', () => {
  const a = tile(flat(0)), b = tile([[0, 0], [3.125, .125], [8, 0]]);
  for (const pair of [[a, b], [b, a]]) {
    const [o] = check(...pair).found;
    assert.equal(o.y, 23.125); assert.equal(o.cm, 12.5);
    assert.equal(o.from, 20.5); assert.equal(o.to, 27.22);
  }
});

test('both directions of the change from near to simpler ground count', () => {
  const t = tile([[0, 0], [2, .25], [8, 0]], flat(0));
  assert.deepEqual(check(t, t).found.map((o) => o.detail), ['near/mid', 'mid/near']);
});

test('four tiles can disagree across a corner even when each neighbour passes', () => {
  const r = check(...[0, .015, .015, .03].map((z) => tile(flat(z))));
  assert.equal(r.borders, 4); assert.equal(r.corners, 1); assert.equal(r.found.length, 1);
  const [o] = r.found;
  assert.deepEqual([o.axis, o.x, o.y, ...o.tiles], ['corner', -2, 28, '0_0', '1_1']);
});

test('a bridge is separate, including a sidewalk above paving that must still meet', () => {
  const under = (h) => tile(flat(h), flat(h), [[flat(7), 17], [flat(7.15), 1]]);
  assert.deepEqual(check(under(1), under(1)).found, []);
  assert.deepEqual(check(under(1), tile(flat(1))).found, []);
  assert.equal(check(under(1), under(1.25)).found[0].cm, 25);
});

test('a curb or a full riser closes a step, a short wall leaves part open', () => {
  const low = [0, 8, 0, 0, 1], high = [0, 8, .15, .15, 2];
  assert.deepEqual(splits([[0, 8, 0, 0, 0]], [high]), []);
  const wall = (end) => [[0, end, 0, 0, -1], [0, end, .15, .15, -1]];
  assert.deepEqual(splits([low, ...wall(8)], [high]), []);
  assert.equal(splits([low, ...wall(5)], [high])[0].from, 5);
});

test('a change of sign leaves two separate gaps, and exactly two centimetres passes', () => {
  const flat = [[0, 8, 0, 0, 1]];
  assert.deepEqual(splits(flat, [[0, 8, .02, .02, 2]]), []);
  const runs = splits(flat, [[0, 8, -.08, .08, 1]]);
  assert.deepEqual(runs.map((o) => [o.from, o.to]), [[0, 3], [5, 8]]);
});

test('the six jobs see each border and corner once, even with more jobs than tiles', () => {
  const all = [[0, 0], [1, 0], [0, 1], [1, 1]], ground = tile(flat(1));
  const parts = Array.from({ length: 6 }, (_, i) => {
    const { owners, ids } = portion(all, i, 6);
    return compare(new Map(ids.map((id) => [id, ground])), owners, { tile: size, grid });
  });
  assert.equal(parts.reduce((n, p) => n + p.borders, 0), 4);
  assert.equal(parts.reduce((n, p) => n + p.shared, 0), 1);
  assert.equal(parts.reduce((n, p) => n + p.coverage.metres, 0), 4 * size);
});

test('the comparison with main keeps the place, both tiles and the detail of each side', () => {
  const [o] = check(tile(flat(0)), tile(flat(.25))).found;
  const line = (changes) => 'WRONG ' + sayBorder('city', { ...o, ...changes });
  const known = Object.fromEntries([readFault(line())]);
  assert.ok(noWorse(line({ cm: 24 }), known));
  assert.deepEqual(made([line({ cm: 24 })], [line()]), []);
  for (const change of [{ cm: 26 }, { y: 27 }, { tiles: ['0_1', '1_1'] }, { detail: 'mid/near' }]) {
    assert.ok(!noWorse(line(change), known));
    assert.deepEqual(made([line(change)], [line()]), [line(change)]);
  }
});

test('three cuts on the same bent edge are not a wall, two upright faces are', () => {
  const base = [[0, 0, 0], [8, 0, 0], [8, 0, -8], [0, 0, -8]];
  function edge(points, triangles) {
    const pos = new Float32Array([...base, ...points].flat()), mat = new Uint8Array(pos.length / 3 * 4).fill(2);
    const idx = new Uint32Array([0, 1, 2, 0, 2, 3, ...triangles]);
    return profiles(tuck({ pos, mat, idx, mid: idx.slice(), nor: new Int8Array(mat.length) }), size)[0][1];
  }
  const bent = edge([[8, .25, -4]], [1, 2, 4]);
  const raised = [[0, 4, 0, .25, 2], [4, 8, .25, 0, 2]];
  assert.equal(splits(bent, raised).length, 1);
  const wall = edge([[8, .25, 0], [8, .25, -8]], [1, 2, 5, 1, 5, 4]);
  assert.deepEqual(splits(wall, [[0, 8, .25, .25, 2]]), []);
});
