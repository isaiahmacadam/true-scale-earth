// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A wall light can be built between the last live step and the first still picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { U } from '../src/core/shared.js';
import { wash } from '../src/world/wash.js';

test('a newly loaded wall light stays dark until night, including after a camera jump', () => {
  const s = { extra: [], moving: [] }, night = U.uNight.value;
  try {
    U.uNight.value = 0;
    const light = wash(s, [[(x, z) => [x, 0, z], 1, 1, [{ at: [.5, -1, .5], c: '#fff3d9', power: .08 }]]]);
    assert.ok(light.geometry.attributes.color.getX(0) > 0);
    assert.equal(light.visible, false);
    for (const n of [0, .5, 1]) {
      U.uNight.value = n;
      for (const move of s.moving) move();
      assert.equal(light.visible, n > 0);
      assert.equal(light.material.color.r, n);
      assert.equal(light.material.opacity, n);
    }
    U.uNight.value = 0;
    light.userData.settle();
    assert.equal(light.visible, false);
  } finally { U.uNight.value = night; }
});
