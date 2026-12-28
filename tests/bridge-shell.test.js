// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Build the plain bridge without a landmark. A hand-built bridge must not mask faults in the shared shapes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { Terrain } from '../src/city/terrain.js';
import { single } from '../src/city/coarse.js';
import { lay } from '../src/city/tile.worker.js';
import { markings } from '../src/city/markings.js';

const read = (name) => readFileSync(new URL(`../public/data/vancouver/${name}`, import.meta.url));
const raw = (name) => parse(Uint8Array.from(gunzipSync(read(name + '.bin'))).buffer);
const { extent } = JSON.parse(read('city.json')), T = new Terrain(raw('terrain'), extent), tile = raw('tiles/3_11');
await globalThis.onmessage({ data: { init: { terrain: T.parts(), extent } } });
const { ground } = lay(tile, true), { pos, mat, nor } = ground;
const idx = single(ground.idx, pos.length / 3);
const point = (a, i) => [a[i * 3] + tile.meta.x, -a[i * 3 + 2] + tile.meta.y, a[i * 3 + 1]];
const near = ([x, y]) => Math.hypot(x + 1070, y - 2493) < 22;
const triangles = [];
for (let j = 0; j < idx.length; j += 3) {
  const i = idx[j], m = mat[i * 4];
  if ((m === 14 || m === 17) && near(point(pos, i))) triangles.push({ m, up: nor[i * 4 + 1], p: Array.from(idx.subarray(j, j + 3), (k) => point(pos, k)) });
}

test('the supports under Stanley Park Drive have different front and back faces', () => {
  const walls = triangles.filter(({ m, up, p }) => m === 14 && !up && p.some((q) => q[2] < 3));
  assert.ok(walls.length > 8);
  const seen = new Map();
  for (const { p } of walls) {
    const key = p.map((q) => q.join()).sort().join('|');
    const side = p.map((q) => q.join()).join('|');
    if (seen.has(key)) assert.equal(side, seen.get(key), 'opposing triangles occupy the same plane');
    seen.set(key, side);
  }
});

test('the parapets have an inside and an outside, including where the deck narrows', () => {
  const sides = triangles.filter(({ m, up, p }) => m === 14 && !up && p.some((q) => q[2] > 6.55));
  assert.ok(sides.length > 10);
  const faces = sides.map(({ p }) => p.map((q) => q.join()).sort().join('|'));
  assert.equal(new Set(faces).size, faces.length);
});

test('one girder depth over the trail, including between neighbouring floor samples', () => {
  const depths = [];
  for (const { up, m, p } of triangles) if (up < -110 && m === 14) {
    for (const [x, y, z] of p) {
      if (Math.hypot(x + 1070, y - 2493) > 5) continue;
      depths.push(T.deck(x, y) - z);
    }
  }
  assert.ok(depths.length > 20);
  assert.ok(Math.max(...depths) - Math.min(...depths) < .02);
});

test('after a bend the curb at the opposite end still reaches the parapet', () => {
  // Points inside the narrow top faces, on both returns that were lost when only the first curb was drawn.
  for (const [name, samples] of [
    ['9_1', [[1179.964, -1385.139], [1179.868, -1387.887], [1179.742, -1391.453], [1179.699, -1392.653]]],
    ['12_15', [[2457.67, 4214.485], [2457.073, 4214.827], [2456.96, 4214.84]]],
  ]) {
    const d = raw('tiles/' + name), top = lay(d, true).ground;
    for (const [x, y] of samples) {
      const z = T.deck(x, y) + .15;
      let covered = false;
      for (let i = 0; i < top.idx.length; i += 3) {
        const a = top.idx[i];
        if (top.mat[4 * a] !== 14 || top.nor[4 * a + 1] < 110 || Math.abs(top.pos[3 * a + 1] - z) > .1) continue;
        const p = Array.from(top.idx.subarray(i, i + 3), (k) => [top.pos[3 * k] + d.meta.x - x, d.meta.y - top.pos[3 * k + 2] - y]);
        if (p.every(([u, v], j) => u * p[(j + 1) % 3][1] > v * p[(j + 1) % 3][0])) { covered = true; break; }
      }
      assert.ok(covered, 'missing curb at ' + [x, y]);
    }
  }
});

test('a dash on a deck is three metres even when the points along it do not divide three', () => {
  const dashes = [];
  markings({ markn: [3], markk: [17], mark: [500, 500, 620, 500, 1190, 500] }, () => 0, () => 6, (_, [x, y, dx, , a, , flags, z]) => {
    assert.deepEqual([y, dx, z, flags & 16], [10, 1, 6, 16]);
    dashes.push([x - a, x + a]);
  });
  dashes.sort((p, q) => p[0] - q[0]); assert.deepEqual(dashes.map((r) => r.map((v) => +v.toFixed(3))), [[10, 13], [19, 22]], 'each dash is one stroke, not split where two pieces meet');
  // A bend may split one dash into strokes that touch.
  const runs = [];
  for (const [from, to] of dashes) {
    if (runs.length && from - runs.at(-1)[1] < .001) runs.at(-1)[1] = to; else runs.push([from, to]);
  }
  assert.deepEqual(runs.map((r) => r.map((v) => +v.toFixed(3))), [[10, 13], [19, 22]]);
});

test('exposed support ends close even on a tile boundary with no matching neighbour', () => {
  const d = { ...tile, dedgen: [2, 2], dedgek: [3, 3], dedge: [500, 500, 700, 500, 0, 1000, 200, 1000] };
  const { pos, mat, idx } = lay(d, true).ground;
  const ends = new Set();
  for (let i = 0; i < idx.length; i += 3) {
    const p = Array.from(idx.slice(i, i + 3), (v) => [pos[3 * v], -pos[3 * v + 2]]);
    if (mat[4 * idx[i]] === 14 && p.every(([x]) => x === p[0][0]) && Math.abs(Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])) - .36) < .001) ends.add(p[0][0]);
  }
  assert.deepEqual([...ends].sort((a, b) => a - b), [0, 4, 10, 14]);
});

test('the parapet follows a sloping deck without subdividing straight level runs', async () => {
  const { profile } = await import('../src/city/bridge.js');
  const flat = () => 1, arch = (x) => 1 + Math.min(x, 6 - x) * .04, line = [[0, 0], [6, 0]];
  assert.deepEqual(profile(line, flat, flat), line);
  for (const [top, base] of [[arch, flat], [flat, arch]]) assert.deepEqual(profile(line, top, base), [[0, 0], [2, 0], [4, 0], [6, 0]]);
});

test('previously closed edges stay closed across a dip and a short return', () => {
  for (const [name, x, y, X, Y] of [
    ['9_1', 1179.95333, -1384.32, 1180.1, -1380.16],
    ['5_2', -563.16, -993.06, -561, -995.66],
    ['7_2', 320.66, -1047.7, 319.84, -1049.02],
  ]) {
    const d = raw('tiles/' + name), { railSeg } = lay(d, true);
    for (let j = 0; j <= 40; j++) {
      const u = x + (X - x) * j / 40, v = y + (Y - y) * j / 40;
      let nearest = Infinity;
      for (let i = 0; i < railSeg.length; i += 6) {
        const a = railSeg[i], b = railSeg[i + 1], dx = railSeg[i + 2] - a, dy = railSeg[i + 3] - b;
        const t = Math.min(1, Math.max(0, ((u - a) * dx + (v - b) * dy) / (dx * dx + dy * dy || 1)));
        nearest = Math.min(nearest, Math.hypot(u - a - t * dx, v - b - t * dy));
      }
      assert.ok(nearest < .01, `gap at ${u}, ${v} in ${name}`);
    }
  }
});

test('the underside lip covers the exposed edge and stops two centimetres inside the deck', () => {
  const x = -1070 - tile.meta.x, y = 2493 - tile.meta.y;
  const d = { ...tile, dedgen: [2], dedgek: [0], dedge: [(x - 1) * 50, y * 50, (x + 1) * 50, y * 50] };
  const { pos, mat, nor } = lay(d, true).ground;
  const edge = [];
  for (let i = 0; i < pos.length / 3; i++) {
    if (mat[4 * i] !== 14 || nor[4 * i + 1] > -120 || Math.abs(Math.abs(pos[3 * i] - x) - 1) > .001) continue;
    const v = -pos[3 * i + 2] - y;
    if (Math.abs(v) < .15) edge.push(Math.round(v * 100));
  }
  assert.deepEqual(edge.sort((a, b) => a - b), [-2, -2, 12, 12]);
});
