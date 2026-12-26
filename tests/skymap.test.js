// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { SkyMap } from '../src/world/skymap.js'; import { U } from '../src/core/shared.js';

// a graphics card that only writes down what is painted where
const setUp = () => { const done = [], r = { autoClear: true, to: null, getRenderTarget() { return this.to; }, setRenderTarget(t) { this.to = t; }, render() { done.push(this.to); } }, sky = new SkyMap(r, 512); sky.whole(0); done.length = 0;
  return { sky, done, ride: (seconds, fps) => { done.length = 0; let most = 0, maps = 0; for (let i = 0; i < seconds * fps; i++) { const n = done.length; if (sky.update(i / fps, 1 / fps)) maps++; most = Math.max(most, done.length - n); } const soft = done.filter((t) => t.width === 64).length; return { blocks: done.length - soft, soft, most, maps }; } }; };

test('a block of clouds in each picture, never more than sixty in a second, and half as many soft maps', () => {
  for (const [fps, blocks] of [[30, 300], [60, 600], [120, 600]]) { const r = setUp().ride(10, fps); assert.ok(Math.abs(r.blocks - blocks) <= 6 && Math.abs(r.soft - blocks / 2) <= 6, `${fps}: ${r.blocks} blocks, ${r.soft} soft maps`); assert.equal(r.maps, Math.floor(r.blocks / 81)); assert.equal(r.most, fps > 60 ? 1 : 2); }
});
test('no picture reads the soft map that is painted in it, but for a sky painted all at once', () => {
  const { sky, done } = setUp(); for (let i = 0; i < 400; i++) { done.length = 0; sky.update(i / 60, 1 / 60); assert.ok(!done.some((t) => t.texture === U.uSkySoft.value), 'picture ' + i); }
  sky.stale = true; done.length = 0; sky.update(9, 1 / 60); assert.equal(done.at(-1).texture, U.uSkySoft.value, 'after a jump the new one counts at once');
});
test('while time stands still, the next sky is still painted', () => { const { sky } = setUp(); let n = 1; while (!sky.update(5, 0)) n++; assert.equal(n, 81); });

test('both skies share a texture and the unfinished layer stays out of the blend', () => {
  const { sky } = setUp(), writes = [];
  sky.r.setRenderTarget = (t, layer) => { if (t === sky.maps) writes.push([layer, t.texture.mipmapsAutoUpdate]); };
  const blend = () => U.uSkyMix.value.toArray();
  assert.equal(U.uSky.value.image.depth, 3);
  assert.deepEqual(blend(), [0, 1, 1]);
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, next = (a + 2) % 3;
    for (let i = 1; i <= 4; i++) {
      sky.update(i, 0, 2);
      assert.deepEqual(writes.pop(), [next, i === 4]);
      assert.deepEqual(blend(), i < 4 ? [a, b, i / 4] : [b, next, 0]);
    }
  }
  sky.resize(256); sky.update(0);
  assert.deepEqual(writes, [[0, false], [1, true]]);
  assert.equal(U.uSky.value.image.width, 256);
  assert.deepEqual(blend(), [0, 1, 1]);
});

test('the colour and transparency match the old two-picture blend through swaps and a jump', () => {
  const { sky } = setUp(), layers = [], sample = (t) => new THREE.Vector4(t, t * t, 1 - t, t / 16);
  sky.go = (mat, target, layer) => { if (target === sky.maps) layers[layer] = sample(mat.uniforms.uWhen.value); };
  const read = () => {
    const { x, y, z } = U.uSkyMix.value;
    return new THREE.Vector4().lerpVectors(layers[x], layers[y], z);
  };
  sky.whole(0);
  let a = sample(0), b = sample(0);
  for (const t of [1, 3, 6, 10]) {
    for (let i = 1; i <= 4; i++) {
      sky.update(t, 0, 2);
      assert.deepEqual(read(), a.clone().multiplyScalar(1 - i / 4).addScaledVector(b, i / 4));
    }
    a = b; b = sample(t);
  }
  sky.update(11, 0, 2);
  sky.stale = true; sky.update(14);
  assert.deepEqual(read(), sample(14));
});
