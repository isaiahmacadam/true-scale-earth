// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { harbour } from '../src/world/person-harbour.js';
import { peopleMode } from '../src/world/figures.js';

test('only phones on the test site change, and the old address always wins', () => {
  for (const phone of [false, true]) for (const site of [false, true]) {
    assert.equal(peopleMode(phone, null, site), phone ? site ? 'light' : 'old' : 'desktop');
    assert.equal(peopleMode(phone, 'old', site), 'old');
  }
  assert.equal(peopleMode(true, 'light', false), 'old');
  assert.equal(peopleMode(true, 'light', true), 'light');
  assert.match(readFileSync('src/main.js', 'utf8'), /canStreamPeople: \(\) => playing && !spare && renderer.isWebGLRenderer/);
});

async function until(ready) {
  for (let i = 0; i < 1000 && !ready(); i++) await new Promise(r => setTimeout(r, 5));
  assert.ok(ready());
}

async function setup(t) {
  const uploads = [], canvas = new EventTarget(), renderer = {
    domElement: canvas,
    copyTextureToTexture(src, dst, box, at) { uploads.push([src.image.width, src.image.height, at.z]); },
    getContext() { return { getError: () => 0, NO_ERROR: 0, isContextLost: () => false }; },
  };
  t.mock.method(globalThis, 'fetch', async url => new Response(readFileSync('public/' + url.slice(2))));
  const h = await harbour(new Scene(), renderer, true);
  const list = Array.from({ length: 5 }, (_, n) => ({ n, d: 2 + n, seen: true, role: 'walk', clip: 'walk',
    build: 'average', v: 1.4, height: 1, grow: 1, phase: .2, draw: [[n, 0, 0, 0]] }));
  const draw = () => h.draw(list, { time: 1, temp: 15 }, 600, [2, 6], 11);
  return { h, list, draw, uploads, canvas };
}

test('phone jobs are serial, use small layers and never replace a person in sight', async t => {
  const { h, list, draw, uploads, canvas } = await setup(t);
  const { lib, batch } = h;
  const previous = globalThis.createImageBitmap;
  t.after(() => { if (previous) globalThis.createImageBitmap = previous; else delete globalThis.createImageBitmap; });
  let closed = 0;
  globalThis.createImageBitmap = async (blob, options) => ({
    width: options.resizeWidth, height: options.resizeHeight, close() { closed++; },
  });
  assert.deepEqual([lib.layers.image.width, lib.layers.image.height, lib.layers.image.depth], [256, 256, 3]);
  assert.equal(batch.table.image.data.byteLength, 10272);
  for (let i = 0; i < 12 && uploads.length < 3; i++) {
    assert.equal(draw().size, 0);
    assert.equal(draw().size, 0);
    assert.equal(lib.busy + Number(!!lib.loading), 1);
    await until(() => !lib.busy && !lib.loading);
  }
  assert.equal(closed, 3);
  assert.deepEqual(uploads, [[256, 256, 0], [256, 256, 1], [256, 256, 2]]);
  assert.equal(draw().size, 0);
  t.mock.method(lib, 'pump', () => {});
  for (const p of list) p.seen = false;
  draw();
  for (const p of list) p.seen = true;
  assert.deepEqual([...draw()], list.slice(0, 3));
  assert.deepEqual([h.near, h.mid], [1, 2]);
  const models = batch.slots.map(s => s.model);
  list[0].d = 75; list[3].d = 1;
  assert.deepEqual([...draw()], list.slice(0, 3));
  assert.ok(batch.slots.every((s, i) => s.model === models[i]));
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
