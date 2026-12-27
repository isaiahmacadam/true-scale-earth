// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { rig } from '../src/world/person-rig.js';
import { harbour } from '../src/world/person-harbour.js';
import { peopleMode, WEAR } from '../src/world/figures.js';

test('only phones on the test site change, and the old address always wins', () => {
  for (const phone of [false, true]) for (const site of [false, true]) {
    assert.equal(peopleMode(phone, null, site), phone ? site ? 'light' : 'old' : 'desktop');
    assert.equal(peopleMode(phone, 'old', site), 'old');
  }
  assert.equal(peopleMode(true, 'light', false), 'old');
  assert.equal(peopleMode(true, 'light', true), 'light');
  assert.match(readFileSync('src/main.js', 'utf8'), /canStreamPeople: \(\) => playing && !spare && renderer.isWebGLRenderer/);
});

test('the build sets TEST_SITE only with both website flags', async t => {
  const before = { SITE: process.env.SITE, TEST: process.env.TEST };
  t.after(() => {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });
  for (const site of ['0', '1']) for (const test of ['0', '1']) {
    process.env.SITE = site; process.env.TEST = test;
    const { default: config } = await import(`../vite.config.js?flags=${site}${test}`);
    assert.equal(config.define['import.meta.env.TEST_SITE'], site === '1' && test === '1');
  }
});

async function until(ready) {
  for (let i = 0; i < 1000 && !ready(); i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(ready());
}

async function setup(t) {
  const scene = new Scene(), camera = {}, compiled = [], uploads = [], canvas = new EventTarget(), renderer = {
    domElement: canvas, target: null,
    getRenderTarget() { return this.target; },
    setRenderTarget(target) { this.target = target; },
    async compileAsync(mesh, eye, target) {
      assert.equal(eye, camera); assert.equal(target, scene);
      compiled.push([mesh.material, this.target]);
    },
    copyTextureToTexture(src, dst, box, at) { uploads.push([src.image.width, src.image.height, at.z]); },
    getContext() { return { getError: () => 0x0502, NO_ERROR: 0, isContextLost: () => false }; },
  };
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync('public/' + url.slice(2))));
  // An older WebGL error from another draw must not shut the trial down.
  const h = await harbour(scene, renderer, true, camera);
  assert.deepEqual(compiled.map(c => c[0]), [h.batch.mesh.material, h.batch.mesh.customDepthMaterial]);
  assert.equal(compiled[0][1], null);
  assert.ok(compiled[1][1].isWebGLRenderTarget);
  assert.equal(renderer.target, null);
  const list = Array.from({ length: 8 }, (_, n) => ({ n, d: n < 2 ? 2 + n : 12 + n, seen: true, role: 'walk', clip: 'walk',
    build: 'average', v: 1.4, height: .98, grow: 1, phase: .2, body: [.98, 1, 1, 1],
    draw: [[n, 1, 2, 0], [0, 0, 0, 1], [.98, 1, 1, 1], [1, 2, 3, 4], [5, 6, 0, .5], [0, 0, 0, 0]] }));
  const draw = () => h.draw(list, { time: 1, temp: 15 }, 600, [5, 26], 11);
  return { h, list, draw, uploads, canvas };
}

test('phone jobs are serial and a visible walker gains detail in the same outfit as on computers', async t => {
  const { h, list, draw, uploads, canvas } = await setup(t);
  const { lib, batch } = h;
  const previous = globalThis.createImageBitmap;
  t.after(() => { if (previous) globalThis.createImageBitmap = previous; else delete globalThis.createImageBitmap; });
  let closed = 0;
  globalThis.createImageBitmap = async (blob, options) => ({
    width: options.resizeWidth, height: options.resizeHeight, close() { closed++; },
  });
  assert.deepEqual([lib.layers.image.width, lib.layers.image.height, lib.layers.image.depth], [256, 256, 8]);
  assert.equal(batch.table.image.data.byteLength, 68480);
  const p = list[0];
  p.d = 120;
  for (const q of list.slice(1)) q.seen = false;
  assert.equal(draw().size, 0);
  const chosen = h.states.get(p), outfit = structuredClone(p.draw);
  assert.deepEqual(outfit[3], chosen.person.looks[chosen.variant][2].slice(0, 4));
  p.d = 2;
  for (const q of list) q.seen = true;
  assert.equal(draw().size, 0);
  // A ready shape may now replace the plain one in sight. No turn away is needed.
  for (let i = 0; i < 40 && uploads.length < 8; i++) {
    draw(); draw();
    assert.equal(lib.busy + Number(!!lib.loading), 1);
    await until(() => !lib.busy && !lib.loading);
  }
  assert.equal(closed, 8);
  assert.deepEqual(uploads, list.map((_, i) => [256, 256, i]));
  const paused = t.mock.method(lib, 'pump', () => {});
  assert.deepEqual([...draw()], list);
  assert.deepEqual([h.near, h.mid], [2, 6]);
  const slot = batch.slots.find(s => s.owner === p);
  assert.equal(slot.variant, chosen.variant);
  const at = slot.row * 428 + 420, data = batch.table.image.data;
  assert.deepEqual([...data.slice(at, at + 4)], outfit[0]);
  assert.equal(data[at + 4], Math.fround(p.height));
  assert.equal(data[at + 6], lib.resident.get(chosen.id));
  p.d = 80;
  assert.ok(!draw().has(p));
  assert.equal(h.states.get(p), chosen);
  assert.deepEqual(p.draw, outfit);
  // Eight umbrellas and a pair of empty hands need seventeen rows. If only sixteen
  // are left, the last walker and their umbrella must both stay in the original crowd.
  p.d = 2;
  const last = { ...list.at(-1), n: 8, d: 24 };
  h.states.set(last, { ...h.states.get(list.at(-1)) });
  list.push(last);
  for (const q of list.slice(1)) Object.assign(q, { wear: WEAR.umbrella, clip: 'walkUmbrella' });
  paused.mock.restore();
  for (let i = 0; i < 5 && draw().size < 9; i++) await until(() => !lib.busy);
  assert.equal(draw().size, 9);
  assert.equal(batch.next, 17);
  assert.equal(batch.slots.length, 40);
  assert.equal(batch.geo.index.count, 80000);
  batch.slots.length = 16;
  assert.deepEqual([...draw()], list.slice(0, 8));
  assert.equal(batch.next, 15);
  let released = 0;
  for (const t of [lib.layers, batch.table, batch.geo]) t.addEventListener('dispose', () => released++);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(released, 3);
  assert.equal(draw().size, 0);
  assert.equal(lib.resident.size + lib.files.size, 0);
  assert.equal(batch.mesh.parent, null);
});

test('a late bitmap cannot repopulate a released phone array', async t => {
  const { h: { lib }, uploads } = await setup(t);
  let resolve, closed = false;
  const previous = globalThis.createImageBitmap;
  globalThis.createImageBitmap = () => new Promise(r => { resolve = r; });
  t.after(() => { if (previous) globalThis.createImageBitmap = previous; else delete globalThis.createImageBitmap; });
  lib.pictures.add(1);
  const job = lib.texture(1);
  await until(() => !!resolve);
  lib.close();
  resolve({ width: 256, height: 256, close() { closed = true; } });
  await job;
  assert.ok(closed);
  assert.equal(uploads.length + lib.resident.size, 0);
});

test('a cold phone skeleton takes several pictures and stays private until complete', async t => {
  const { h: { lib } } = await setup(t);
  const previous = globalThis.requestAnimationFrame, frames = [];
  globalThis.requestAnimationFrame = fn => frames.push(fn);
  t.after(() => { if (previous) globalThis.requestAnimationFrame = previous; else delete globalThis.requestAnimationFrame; });
  // Twelve joints at 0.125 ms each fit in one slice. The final slice finishes the tracks.
  let time = 0;
  t.mock.method(performance, 'now', () => time += .125);
  const key = 'female-child-01-motion';
  lib.need(key);
  lib.pump();
  await until(() => frames.length);
  let count = 0;
  while (frames.length && count < 50) {
    assert.equal(lib.need(key), null);
    lib.pump();
    assert.equal(lib.busy, 1);
    frames.shift()();
    count++;
    await Promise.resolve();
  }
  assert.equal(count, 4);
  await until(() => !lib.busy);
  const m = lib.need(key), person = JSON.parse(readFileSync('public/characters/catalog.json')).find(p => p.name + '-motion' === key);
  // The pose can use the cache immediately, without even reading the motion again.
  const expected = rig(structuredClone(m), person);
  Object.defineProperty(m, 'move', { get() { throw Error('rebuilt a prepared skeleton'); } });
  assert.deepEqual(rig(m, person), expected);

  lib.begin();
  lib.need('sports-female-02-motion');
  lib.pump();
  await until(() => frames.length);
  frames.shift()();
  await Promise.resolve();
  lib.close();
  frames.shift()();
  await until(() => !lib.busy);
  assert.equal(frames.length + lib.files.size + lib.cachedBytes, 0);
});
