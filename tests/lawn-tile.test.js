// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Group } from 'three';
import { parse } from '../src/city/format.js';
import { lawn, paved } from '../src/city/foot.js';
import { U } from '../src/core/shared.js';
import { Wear } from '../src/world/lawn.js';
import { BANDS } from '../src/world/grime.js';
import { AROUND, Litter, WAYS } from '../src/world/litter.js';
import { Trails, read, lakesOf } from '../src/world/trails.js';
import { TURF } from '../src/world/turf.js';
import { FLOOR } from '../src/core/forest.js';
import { runGLSL } from './glsl.js';
import { allowsRoot, panels, topmost } from '../tools/check-paths.mjs';
import '../src/city/tile.worker.js';

// Run the actual worker in this thread. No graphics card is needed for the city's copy of the ground.
const hook = registerHooks({ resolve: (s, c, next) => s.endsWith('?worker') ? { url: 'data:text/javascript,export default class {}', shortCircuit: true } : next(s, c) });
const { City } = await import('../src/world/city.js'); hook.deregister();
const base = new URL('../public/data/vancouver/', import.meta.url), man = JSON.parse(readFileSync(new URL('city.json', base))), id = '-2_17';
const raw = gunzipSync(readFileSync(new URL('terrain.bin', base))), terrain = parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const send = globalThis.postMessage, get = globalThis.fetch;
async function load(fineGrass) {
  let tile;
  try {
    globalThis.postMessage = (o) => { if (o.id === id) tile = o; };
    globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
    await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, body: false, near: true, fineGrass } });
  } finally { globalThis.postMessage = send; globalThis.fetch = get; }
  assert.ok(tile && !tile.error, tile?.error);
  return tile;
}
await globalThis.onmessage({ data: { init: { terrain, extent: man.extent, sea: man.seaLevel } } });
const d = await load(true), t = { ref: {}, group: new Group(), trees: [], objs: [] };
const city = Object.assign(Object.create(City.prototype), { man, tiles: new Map([[id, t]]), floors: 0, near: () => [t], floor() {}, detail() {}, mats: {} });
city.exact(t, d);

test('the exact ground brings lawn edges to the city on computers and skips them on phones', async () => {
  assert.ok(d.masks instanceof Uint32Array && d.masks.length > 100);
  assert.equal(t.masks, d.masks);
  const phone = await load(false); assert.ok(!phone.masks); assert.deepEqual(phone.rim, d.rim);
});

test('roots on the west strip and its tile stop at paving, curbs and paths over the lawn', () => {
  const size = man.tile, n = size * 2, ground = topmost(d.ground, size, 2, true), over = panels(d.paint, size);
  const data = new Uint8Array(256 * 256 * 4 * BANDS), old = U.uLitter.value;
  let roots = 0, strip = 0, curbs = 0, paths = 0;
  try {
    U.uLitter.value = { image: { data } };
    for (const u of [0, size]) for (const v of [0, size]) {
      const wear = new Wear(city); wear.update(d.x + (u + size / 2) / 2, d.y + (v + size / 2) / 2);
      for (let j = v; j < v + size; j++) for (let i = u; i < u + size; i++) {
        const k = j * n + i, m = ground[k], x = d.x + (i + .5) / 2, y = d.y + (j + .5) / 2;
        if (m === 12) curbs++;
        if (over[k] && lawn(m)) paths++;
        if (!allowsRoot(data, wear, x, y)) continue;
        if (over[k] || paved(m)) assert.fail(`root at ${x}, ${y} on material ${m}, path panel ${over[k]}`);
        roots++;
        if (x > -3050 && x < -3046 && y > 4762 && y < 4765) strip++;
      }
    }
  } finally { U.uLitter.value = old; }
  assert.ok(roots > 1000 && strip && curbs && paths, JSON.stringify({ roots, strip, curbs, paths }));
});

test('a worn trail edge shows the same soil on a playing field as on a lawn', () => {
  const grass = [.07, .12, .03];
  const colour = (m, wear) => runGLSL(FLOOR + 'return col;', {
    m, col: grass, p: [0, 0], way_: [-.25, 0, 0], vnoise: () => .5, trailSoil: () => wear,
  });
  assert.deepEqual(colour(10, 0), grass);
  assert.notDeepEqual(colour(10, .7), grass);
  assert.deepEqual(colour(10, .7), colour(2, .7));
});

test('the trail cuts through the west lawn and leaves the railway gravel beside it bare', () => {
  const bytes = gunzipSync(readFileSync(new URL('trails.bin', base)));
  const trails = Object.assign(new Trails(), read(parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))), { lakes: lakesOf(man) });
  const l = new Litter(), wear = new Wear(city), x = -3050.75;
  l.trace = () => trails.trace(l); l.begin(x, 4765); l.end(); wear.update(x, 4765);
  const ground = topmost(d.ground, man.tile, 2, true), at = (y) => ground[Math.floor((y - d.y) * 2) * man.tile * 2 + Math.floor((x - d.x) * 2)];
  // Move the trail edge without changing the map, then vary how much bare soil shows outside it.
  const helpers = TURF.slice(TURF.indexOf('vec4 trailAt('), TURF.indexOf('vec3 paths(vec2 p, out'));
  const roots = TURF.split('vec3 t = paths(p, edge, grass);')[1].split('float pavingAt')[0].trim().slice(0, -1);
  const check = (y, soil, bend = .5, m = at(y), fine = true) => {
    const bands = fine ? BANDS : BANDS - 1, p = [x, y], grass = +allowsRoot(l.map.image.data, wear, x, y);
    const sample = (_, [u, v]) => {
      const a = l.x + (u - .5) * 2 * AROUND, b = l.y + (v * bands - 2.5) * 2 * AROUND;
      assert.ok(Math.hypot(x - a, y - b) < .001);
      return [(l.inside(a, b) + 4) / 8, 0, 0, 0];
    };
    const inputs = { p, m, vert: 0, uLitter: 0, uLitterAt: U.uLitterAt.value.toArray(), mod: (a, b) => a % b, float: Number,
      texture: sample, textureLod: sample, textureSize: () => [256, bands * 256], uQuarters: fine, grass, t: [-.125, 0, 0],
      hfbm: () => bend, hnoise: ([a]) => a === x * 3.3 || a === x * 13 ? soil : .5, fbm: () => .5, vnoise: () => .5 };
    return [m, grass, runGLSL(helpers + WAYS + 'return m;', inputs), runGLSL(helpers + roots, inputs)[0] < 0];
  };
  assert.deepEqual(check(4762.75, 0), [2, 1, 33, false]); // lawn under the trail
  assert.deepEqual(check(4762.75, 0, .5, 2, false), [2, 1, 33, false]); // the shorter map on Low and phones
  assert.deepEqual(check(4762.75, 0, .1), [2, 1, 2, true]);
  assert.deepEqual(check(4763.25, 0, .93), [2, 1, 33, false]);
  assert.deepEqual(check(4763.25, 1), [2, 1, 2, false]);  // worn margin
  assert.deepEqual(check(4763.25, 0), [2, 1, 2, true]);   // intact grass
  assert.deepEqual(check(4764.75, 0), [8, 0, 8, false]);  // railway
  assert.deepEqual(check(4762.75, 0, .5, 10), [10, 1, 33, false]); // playing field under the same trail
  assert.match(FLOOR, /trailSoil\(p, way_\.x\)/);
  l.trace = () => {}; l.end(); assert.equal(U.uLitterAt.value.w & 2, 0);
  l.trace = () => l.bank(x, 4764, x, 4770); l.end(); assert.equal(U.uLitterAt.value.w & 2, 2);
});
