// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SURFACES, drawSurfaces } from '../src/core/surfaces.js';
import { LOOKED } from '../src/core/shared.js';

for (const size of [256, 512]) test(`the ${size} surface maps keep colour, roughness, two slopes and one shared pattern`, async () => {
  const draws = [], renderer = {
    getRenderTarget() { return this.target; },
    setRenderTarget(target, layer) { this.target = target; this.layer = layer; },
    compileAsync() {},
    render(scene) {
      const { texture } = this.target, { uniforms } = scene.children[0].material;
      draws.push({ texture, layer: this.layer, rough: uniforms.uRough?.value, strength: uniforms.uStrength?.value, pattern: uniforms.uPattern?.value, mip: texture.generateMipmaps && texture.mipmapsAutoUpdate });
    },
  };
  const { color, relief } = await drawSurfaces(renderer, size), n = SURFACES.length;
  assert.equal(color.format, THREE.RGBAFormat);
  assert.equal(color.colorSpace, THREE.SRGBColorSpace);
  assert.equal(relief.format, THREE.RGFormat);
  assert.equal(relief.colorSpace, THREE.NoColorSpace);
  for (const [map, count] of [[color, n], [relief, n + 1]]) {
    assert.deepEqual([map.image.width, map.image.height, map.image.depth], [size, size, count]);
    assert.equal(map.type, THREE.UnsignedByteType);
    assert.equal(map.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(map.anisotropy, 8);
    const writes = draws.filter((d) => d.texture === map);
    assert.deepEqual(writes.map((d) => d.layer), Array.from({ length: count }, (_, i) => i));
    assert.deepEqual(writes.filter((d) => d.mip).map((d) => d.layer), [count - 1]);
    if (map === color) assert.deepEqual(writes.map((d) => d.rough), SURFACES.map((s) => s[1]));
    else {
      assert.deepEqual(writes.filter((d) => d.pattern).map((d) => d.layer), [n]);
      assert.deepEqual(writes.slice(0, n).map((d) => d.strength), SURFACES.map((s) => s[2]));
    }
  }
  assert.equal(draws.length, 3 * n + 1);
  assert.ok(LOOKED.includes(`/ vec2(textureSize(uSurfN, 0).xy), ${n}.), 0.).r`));
});
