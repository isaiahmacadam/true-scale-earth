// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { parse } from '../src/city/format.js';
import { Terrain } from '../src/city/terrain.js';
import { lay } from '../src/city/tile.worker.js';
import { joined, markings } from '../src/city/markings.js';
import { groundMaterial } from '../src/core/materials.js';
import { Pieces } from '../src/world/batch.js';
import { rule } from './glsl.js';

const read = (file) => readFileSync(new URL('../public/data/vancouver/' + file, import.meta.url));
const raw = (file) => parse(Uint8Array.from(gunzipSync(read(file + '.bin'))).buffer);
const { extent } = JSON.parse(read('city.json')), terrain = new Terrain(raw('terrain'), extent);
await globalThis.onmessage({ data: { init: { terrain: terrain.parts(), extent } } });
const shader = { ...THREE.ShaderLib.standard, uniforms: {}, batching: true };
groundMaterial().onBeforeCompile(shader);
const source = shader.fragmentShader;
const fn = (name, ...args) => rule(source.match(new RegExp('float ' + name + '\\([^]*?\\n}'))[0] + 'return ' + name + '(' + args.join() + ');', ...args);
const stripe = fn('stripe', 'p', 'dir', 'halfSize', 'round', 'pixel', 'alongPixel'), street = fn('onStreet', 'm', 'deck', 'bike', 'dz');

function drawing(tile) {
  const { paint } = lay(raw('tiles/' + tile), true, false);
  // Only gravel, tree pits and footpaths still have triangles above the ground.
  for (let i = 0; i < paint.mat.length; i += 4) assert.ok([2, 3, 4].includes(paint.mat[i]), 'separate paint mesh in ' + tile);
  return paint.strokes;
}
function at(data, x, y, m) {
  const h = data[100 * Math.floor(y / 4) + Math.floor(x / 4)];
  let value = 0;
  for (let j = 0; j < (h & 255); j++) {
    const i = 4 * ((h & 255) === 1 ? h >> 8 : data[(h >> 8) * 4 + j]), [a, b, dx, dy, l, w, flags] = data.subarray(i, i + 7);
    if ((flags & 15) || !street(m, !!(flags & 16), !!(flags & 32), m === 17 ? 0 : -6)) continue;
    const round = flags & ((x - a) * dx + (y - b) * dy < 0 ? 64 : 128);
    value = Math.max(value, stripe([x - a, y - b], [dx, dy], [l, w], round, .001, .001));
  }
  return value;
}

test('the ground shader colours the road itself, with no depth of its own', () => {
  assert.match(source, /#define ROAD_MARKINGS/);
  assert.match(shader.vertexShader, /vInk = [^;]*texelFetch\(batchingTexture/);
  assert.match(source, /onStreet\(m, deck,/);
  assert.match(source, /alpha = arrowArea\(/);
  assert.match(source, /paint_ = markings\(/);
  const shade = rule('return ' + source.match(/col \*= (mix\(1\., mix\(road_[^;]+)/)[1] + ';', 'road_', 'uWet', 'hard', 'pud', 'paint_');
  assert.equal(shade(true, 1, 1, 1, 1), .7);
  assert.ok(Math.abs(shade(true, 1, 1, 0, 0) - .21) < .0001);
  assert.match(source, /markings\(p, dist, [^;]*col, r\);/);
  assert.match(source, /alpha = stripe\(/);
  assert.doesNotMatch(source.slice(source.indexOf('float markings('), source.indexOf('#endif', source.indexOf('float markings('))), /gl_FragDepth|discard/);
  assert.equal(street(12, false, true, .15), 1); // lowered kerb
  assert.equal(street(6, true, true, .1), 1);
  assert.equal(street(6, true, true, -6), 0);
  // At a bridge end a stripe continues at grade on the deck. A separate
  // street below a bridge must never leave its lines on top.
  assert.equal(street(17, false, false, .1), 1);
  assert.equal(street(17, false, false, 5), 0);
  for (const m of [26, 27, 28, 29, 30]) assert.equal(street(m, false, false, 0), 1);
  for (const m of [18, 19, 24]) assert.equal(street(m, false, true, .15), 1);
  assert.equal(street(0, true, true, .1), 1);
  assert.equal(street(0, true, true, -5), 0);
  assert.equal(stripe([1.5, 0], [1, 0], [1.5, .055], false, .02, .6), .5);
});

test('the full 100 mm of the Homer line across the seam, including the two corners once a kerb higher', () => {
  const a = drawing('6_2'), b = drawing('6_3'), south = joined(a.data, [b.edges[1]]), north = joined(b.data, [a.edges[7]]);
  for (let j = -400; j <= 400; j++) {
    const u = j < 0 ? 16.48 : 62.54, v = j < 0 ? 17.18 : 65.24, len = Math.hypot(u, v);
    for (const r of [-.051, -.049, 0, .049, .051]) {
      const x = 177.82 + (u * j / 100 - v * r) / len, y = (v * j / 100 + u * r) / len;
      assert.equal(y < 0 ? at(south, x, y + 400, 0) : at(north, x, y, 0), +(Math.abs(r) < .05), [j, r].join());
    }
  }
});

test('the white edge above Stanley Park Drive stays on the deck, all 110 mm of it, never on the street below', () => {
  const { data } = drawing('3_11');
  const x = (342.76 + 325.54) / 2, y = (176.76 + 203.76) / 2, len = Math.hypot(17.22, 27), dx = -17.22 / len, dy = 27 / len;
  for (let j = -35; j <= 35; j++) {
    const u = x + dx * j / 10, v = y + dy * j / 10;
    assert.ok(terrain.deck(u - 1400, v + 2300) > 5.5);
    for (const r of [-.06, -.05, 0, .05, .06]) {
      const a = u + dy * r, b = v - dx * r;
      assert.equal(at(data, a, b, 17), +(Math.abs(r) < .055));
      assert.equal(at(data, a, b, 0), 0);
    }
  }
});

test('an entire bike symbol reaches the adjoining tile and survives a change of detail', () => {
  const { data, edges } = markings({ markn: [2], markk: [34], mark: [19990, 500, 19990, 600] }, () => 0);
  const other = joined(null, [edges[5]]), head = other[200], i = (head >> 8) * 4;
  assert.equal(head & 255, 1);
  assert.ok(Math.abs(other[i] + .2) < .0001 && Math.abs(other[i + 5] - .6) < .0001);
  const table = new Float32Array([1, 2, 3, 4, 5, 6, 7, 8]), p = new Pieces(new THREE.BufferGeometry(), groundMaterial(), table, []);
  p.markings(0, 1, 0, 0, data); p.markings(1, 1, 400, 0, other);
  for (let k = 0; k < 2; k++) {
    const image = p._matricesTexture.image, row = image.width * 4, a = image.data, start = a[row + 6] * 4;
    assert.deepEqual(a.subarray(0, 8), table);
    assert.equal(a[row + 4], 400);
    assert.deepEqual(a.subarray(start, start + other.length), other);
    p.markings(0, 1, 0, 0, null);
  }
  p.markings(1, 1, 400, 0, null);
  assert.equal(p._matricesTexture.image.height, 1);
});

test('every kind has its own colour and width, and a deck line can end on a road', () => {
  for (const [code, width, colour] of [[0, .11, 0], [1, .11, 0], [2, .11, 1], [3, .6, 0], [4, .2, 0], [5, .11, 1], [6, .45, 0], [9, .18, 0],
    [32, .1, 0], [33, .1, 1], [34, 1.2, 5], [35, 2.7, 7], [36, .4, 0], [37, 1.2, 6], [38, 1.5, 7], [48, .1, 0]]) {
    const all = [];
    markings({ markn: [2], markk: [code], mark: [500, 500, 1100, 500] }, () => 3, () => null, (_, a) => all.push(a));
    assert.ok(all.length, 'missing kind ' + code);
    assert.equal(all[0][5] * 2, width); assert.equal(all[0][6] & 31, colour); assert.equal(all[0][7], 3);
    if (code === 9) assert.equal(all[1][6], 8);
  }
});

test('City puts neighbouring strokes into both ground copies and takes them out again', async () => {
  const hooks = registerHooks({
    resolve: (s, c, next) => s.endsWith('?worker') ? { url: 'data:text/javascript,export default class {}', shortCircuit: true } : next(s, c),
  });
  const { City } = await import('../src/world/city.js'); hooks.deregister();
  const city = Object.assign(Object.create(City.prototype), { tiles: new Map(), man: { tile: 400 }, groundRange: 650, eye: [200, 200, 0] });
  function tile(i, drawing) {
    const near = new Pieces(new THREE.BufferGeometry(), groundMaterial(), new Float32Array(4), []);
    const light = { markings(data) { this.data = data; } };
    const parts = Array.from({ length: 33 }, () => ({ box: new THREE.Box3() }));
    const ground = { near, light, parts, drawing, shared: null };
    const t = { ref: { i, j: 0, cx: 200 + 400 * i, cy: 200 }, at: [i * 400, 0], group: { userData: { ground } } };
    city.tiles.set(i + '_0', t); city.roadEdges(t, true); return t;
  }
  const b = tile(1, null), a = tile(0, markings({ markn: [2], markk: [32], mark: [19999, 500, 19999, 600] }, () => 0));
  const { near, light } = b.group.userData.ground;
  city.detail(b);
  assert.ok(near.visible && !light.visible);
  const q = near.ink.get(0).strokes;
  assert.equal(at(q, .01, 11, 0), 1);
  city.eye = [600, 200, 800]; city.detail(b);
  assert.ok(!near.visible && light.visible);
  assert.equal(light.data, q);
  a.group.remove = () => {};
  city.thin(a);
  assert.ok(!light.data && !near.ink.size);
});

test('white over a green crossing has a green edge, and wet paint gets the whole coverage', () => {
  const tail = source.slice(source.indexOf('col = mix(col, vec3(.035'), source.indexOf('\n}', source.indexOf('float markings(')));
  const coverage = rule(tail, 'col', 'green', 'cover', 'colour', 'tone_', 'r');
  assert.equal(coverage([0, 0, 0], 0, .25, 0, 1, 0), .25);
  assert.equal(coverage([0, 0, 0], 1, .25, 0, 1, 0), 1);
  const colour = rule(tail.replace('return cover;', 'return col;'), 'col', 'green', 'cover', 'colour', 'tone_', 'r');
  const [r, g] = colour([0, 0, 0], 1, .25, 0, 1, 0);
  assert.ok(g > r + .15);
});

test('one phone pixel sweeps across a stop bar and dash without a hard edge', () => {
  const footprint = fn('footprint', 'dx', 'dy', 'n');
  for (const dist of [40, 60]) {
    const pitch = dist * dist * Math.tan(31 * Math.PI / 180) / (390 * 1.65), pixel = footprint([0, 0], [0, pitch], [0, 1]);
    const light = [];
    for (let j = 0; j < 20; j++) {
      let sum = 0;
      for (let i = -3; i <= 3; i++) {
        const d = (i + j / 20) * pitch;
        sum += dist === 40 ? stripe([0, d], [1, 0], [1.6, .225], false, pixel, .04) : stripe([d, 0], [1, 0], [1.5, .055], false, .06, pixel);
      }
      light.push(sum);
    }
    assert.ok(Math.min(...light) > Math.max(...light) * .95);
  }
  for (const code of [1, 17]) {
    const list = [];
    markings({ markn: [2], markk: [code], mark: [0, 0, 900, 0] }, () => 0, () => 6, (_, m) => list.push(m));
    assert.deepEqual(list.map(([x, , , , l]) => [x, l]), [[1.5, 1.5], [10.5, 1.5]]);
  }
});

test('the complete arrowhead keeps its area over a grid of phone pixels', () => {
  const area = rule(source.slice(source.indexOf('float footprint('), source.indexOf('float onStreet(')) +
    'return arrowArea(a - p, b - p, c - p, dx, dy);', 'a', 'b', 'c', 'p', 'dx', 'dy');
  // A point on the base splits the pixel in half. Then sweep the whole head,
  // including outside its outline, with the pixel grid at three different phases.
  const a = [-.32, 0], b = [.32, 0], c = [0, .95];
  assert.ok(Math.abs(area(a, b, c, [0, 0], [.1, 0], [0, .2]) - .5) < .00001);
  for (const dist of [20, 40, 60]) for (const phase of [0, .25, .5]) {
    const w = dist * Math.tan(31 * Math.PI / 180) / 390, h = w * dist / 1.65;
    let sum = 0;
    for (let i = -Math.ceil(1 / w); i <= Math.ceil(1 / w); i++) for (let j = -2; j <= Math.ceil(1 / h) + 2; j++) {
      sum += area(a, b, c, [(i + phase) * w, (j + phase) * h], [w, 0], [0, h]) * w * h;
    }
    assert.ok(Math.abs(sum - .64 * .95 / 2) < .0001, dist + ' m, area ' + sum);
  }
});

test('a busy cell shares its strokes with the next cell, also past the first four addresses', () => {
  const mark = [0, 1, 2, 3, 4, 5].flatMap((i) => [400, 500 + 5 * i, 800, 500 + 5 * i]);
  const { data } = markings({ markn: Array(6).fill(2), markk: Array(6).fill(0), mark }, () => 0);
  const refs = (h) => Array.from(data.slice((h >> 8) * 4, (h >> 8) * 4 + (h & 255)));
  const first = refs(data[202]), next = refs(data[203]);
  assert.equal(new Set(first).size, 6);
  assert.deepEqual(first, next);
  assert.equal(at(data, 14, 10.5, 0), 1);
  assert.match(source, /refs = inkAt\(start \+ address \+ j \/ 4/);
  assert.match(source, /address = int\(refs\[j % 4\]\)/);
});
