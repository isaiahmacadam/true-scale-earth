// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene } from 'three';
import { underfoot, rims, lawnMasks } from '../src/city/seams.js';
import { Lawn } from '../src/world/lawn.js';
import { U } from '../src/core/shared.js';
import { TURF } from '../src/world/turf.js';
import { Litter } from '../src/world/litter.js';
import { BANDS } from '../src/world/grime.js';

// The same lawn between two paths, moved by half a metre. Neither path should take the middle of the lawn with it.
function strip(width, offset, paving, litter) {
  const p = [], a = [], ind = [], y = 200 + offset;
  function band(lo, hi, m) {
    const k = p.length / 3;
    for (const [x, v] of [[190, lo], [210, lo], [210, hi], [190, hi]]) { p.push(x, .15, -v); a.push(m, 0, 0, 0); }
    ind.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  band(196, y - width / 2, 0); band(y - width / 2, y + width / 2, 2); band(y + width / 2, 205, paving);
  const args = [p, a, ind].map((a) => ({ a, n: a.length })), [foot, rise] = underfoot(...args, () => .15);
  const tile = { foot, rise, trees: [], objs: [] }; tile.rim = rims(foot, ...args); tile.masks = lawnMasks(foot, ...args);
  const city = { trees: { litter }, man: { grid: [0, 0], tile: 400 }, tiles: new Map([['0_0', tile]]), near: () => [tile] };
  const l = new Lawn(new Scene(), city, { built: [], ground: () => 0, deck: () => null });
  if (!litter) U.uLitter.value = { image: { data: new Uint8Array(256 * 256 * 4 * BANDS) } };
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

// Read the four samples around a root as the shader does, including the far corner of the next metre.
function grows(x, y) {
  const u = x - 72 - .125, v = y - 72 - .125, i = Math.floor(u), j = Math.floor(v);
  const d = U.uLitter.value.image.data, k = ((256 * 5 + j) * 256 + i) * 4;
  const a = Math.floor((u - i) * 4), b = Math.floor((v - j) * 4);
  for (const p of [a, a + 1]) for (const q of [b, b + 1]) {
    const bit = q === 4 ? 20 + p : p === 4 ? 16 + q : 4 * q + p;
    if (!(d[k + (bit >> 3)] >> (bit & 7) & 1)) return false;
  }
  return true;
}

test('roots on both sides of a metre boundary agree with the ground, including the diagonal neighbour', () => {
  for (const offset of [0, .5]) {
    strip(.45, offset, 8);
    for (const x of [199.98, 200.02, 200.56]) for (const dy of [-.3, -.04, .04, .3]) assert.equal(grows(x, 200 + offset + dy), Math.abs(dy) < .1);
  }
});

test('a wall, a floor and new built ground cut only their part out of the lawn', () => {
  const { city, terrain, wear } = strip(1.05, 0, 1);
  const poly = [[201, 199], [202, 199], [202, 201], [201, 201]];
  city.walls = new Map([['12,12', [{ kind: 0, ax: 200, ay: 199, bx: 200, by: 201 }]]]);
  city.built = [[200, 199, 200, 201]];
  terrain.floors = [{ poly, x0: 201, y0: 199, x1: 202, y1: 201 }];
  terrain.land = { at: (x) => x >= 203 && x < 204 ? 1 : null };
  terrain.built.push([201, 199, 202, 201], [203, 199, 204, 201]);
  assert.ok(grows(200, 200) && grows(201.5, 200) && grows(203.5, 200));
  let frames = 0; while (!wear.update(200, 200)) assert.ok(++frames < 150);
  for (const x of [200, 201.5, 203.5]) assert.ok(!grows(x, 200));
  for (const x of [199.5, 200.5, 202.5]) assert.ok(grows(x, 200));
});

test('a path laid on top of grass keeps its own quarters bare', () => {
  const p = { a: [0, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1] }, a = { a: [2, 0, 0, 0] }, i = { a: [0, 1, 2, 0, 2, 3], n: 6 };
  const foot = new Uint8Array(160000).fill(255); foot[0] = 2;
  const way = [[0, 0], [.5, 0], [.5, 1], [0, 1]];
  assert.deepEqual([...lawnMasks(foot, p, a, i, [way])], [0, 0xcccc]);
});

test('switching to Low clears the extra squares, switching back restores them', () => {
  const litter = new Litter(false); litter.map.image.data[12] = 19;
  const l = strip(.45, 0, 8, litter), camera = new PerspectiveCamera(), level = U.uLevel.value;
  camera.position.set(200, 1.6, -200);
  try {
    for (const q of [1, 0, 1]) {
      U.uLevel.value = q; l.update(camera, 165, q ? 1 : .53);
      assert.equal(l.here.length > 0, !!q);
      assert.equal(!!l.wear.grass, !!q);
      assert.equal(litter.map.image.height, 256 * (5 + q));
      assert.equal(U.uLitter.value, litter.map);
      assert.equal(litter.map.image.data[12], 19, 'leaves survive a change of level');
    }
  } finally { U.uLevel.value = level; }
});

test('an empty mask away from paving keeps the old wear on the ground and still rejects roots', () => {
  const l = strip(4, 0, 8);
  l.terrain.built = [[199, 199, 201, 201]];
  l.terrain.land = { at: () => 1 };
  let frames = 0; while (!l.wear.update(200, 200)) assert.ok(++frames < 150);
  assert.equal(l.wear.hard[128 * 256 + 128], 0);
  assert.ok(!grows(200, 200));
  assert.match(TURF, /edge.x = mix\(edge.x, local, smoothstep\(0\., \.125, t.r\)\)/);
  assert.match(TURF, /uQuarters && grass < 1\. \? vec3\(\.9/);
});

test('paving over the lawn wins in either drawing order', () => {
  const p = { a: [0, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1, 0, .1, 0, .5, .1, 0, .5, .1, -1, 0, .1, -1] };
  const foot = new Uint8Array(160000).fill(255); foot[0] = 2;
  const grass = [0, 1, 2, 0, 2, 3], path = [4, 5, 6, 4, 6, 7];
  for (const m of [0, 1, 8, 12]) for (const order of [[...grass, ...path], [...path, ...grass]]) {
    const mat = new Uint8Array(32).fill(2); mat.fill(m, 16);
    assert.deepEqual([...lawnMasks(foot, p, { a: mat }, { a: order, n: order.length })], [0, 0xcccc]);
  }
});

test('choosing a higher level on a phone keeps the smaller lawn map', () => {
  const level = U.uLevel.value, map = U.uLitter.value, litter = new Litter(false);
  const city = { trees: { litter }, man: { grid: [0, 0], tile: 400 }, tiles: new Map(), near: () => [] };
  const l = new Lawn(new Scene(), city, { built: [], ground: () => 0, deck: () => null }, true);
  try {
    U.uLevel.value = 2; l.update(new PerspectiveCamera(), 165, 1.3);
    assert.ok(!l.fine && !l.wear.grass);
    assert.equal(litter.map.image.height, 256 * 5);
  } finally { U.uLevel.value = level; U.uLitter.value = map; }
});

test('a bank keeps the grass above the shore and loses it where the shore rises through it', () => {
  const foot = new Uint8Array(160000).fill(255); foot[0] = 2;
  const grass = [0, 1, 2, 0, 2, 3], shore = [4, 5, 6, 4, 6, 7];
  for (const m of [31, 32, 14]) for (const order of [[...grass, ...shore], [...shore, ...grass]]) {
    const mat = new Uint8Array(32).fill(2); mat.fill(m, 16);
    for (const [l, r, mask] of [[1, 1, 65535], [2, 2, 0], [3, 3, 0], [1, 3, 0x3333]]) {
      const p = { a: [0, 2, 0, 1, 2, 0, 1, 2, -1, 0, 2, -1, 0, l, 0, 1, r, 0, 1, r, -1, 0, l, -1] };
      assert.deepEqual([...lawnMasks(foot, p, { a: mat }, { a: order, n: order.length })], mask === 65535 ? [] : [0, mask]);
    }
  }
});

test('a narrow raised curb between four grass samples still blocks the root between them', () => {
  const foot = new Uint8Array(160000).fill(255); foot[0] = 2;
  const mat = new Uint8Array(32).fill(2); mat.fill(12, 16);
  const p = { a: [0, 2, 0, 1, 2, 0, 1, 2, -1, 0, 2, -1, .2, 2.01, 0, .3, 2.01, 0, .3, 2.01, -1, .2, 2.01, -1] };
  const masks = lawnMasks(foot, p, { a: mat }, { a: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7], n: 12 });
  assert.equal(masks[0], 0);
  assert.notEqual(masks[1] & 0x33, 0x33);
  assert.equal(masks[1] & 0xcccc, 0xcccc);
});

test('the gutter below the lawn keeps roots back from the top of the curb', () => {
  const foot = new Uint8Array(160000).fill(255); foot[0] = 2;
  const p = [], mat = [], idx = [];
  function strip(x, end, height, material) {
    const k = p.length / 3;
    for (const [a, b] of [[x, 0], [end, 0], [end, 1], [x, 1]]) { p.push(a, height, -b); mat.push(material, 0, 0, 0); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  strip(0, 1, .15, 2);
  strip(.04, .30, .018, 12);
  strip(.30, .46, .162, 12);
  assert.deepEqual([...lawnMasks(foot, { a: p }, { a: mat }, { a: idx, n: idx.length })], [0, 0xcccc]);
});
