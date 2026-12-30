// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { textureUnits } from '../tools/texture-units.mjs';

test('the speed check counts active samplers once per program and catches a second upload', () => {
  class Card {
    getActiveUniform(program, i) { return program[i]; }
    getUniformLocation() { return {}; }
    uniform1i() {}
    uniform1iv() {}
  }
  Object.assign(Card.prototype, { SAMPLER_2D_ARRAY: 1, SAMPLER_2D_SHADOW: 2 });
  const page = { WebGL2RenderingContext: Card }, gl = new Card();
  runInNewContext(`(${textureUnits})()`, page);
  const program = [{ type: 1, name: 'sky', size: 1 }, { type: 2, name: 'shadows[0]', size: 2 }, { type: 3, name: 'level', size: 1 }];
  for (const p of [program, program, [...program]]) for (let i = 0; i < p.length; i++) gl.getActiveUniform(p, i);
  gl.uniform1i(gl.getUniformLocation(program, 'level'), 30);
  assert.equal(page.texturePeak.count, 3);
  const sky = gl.getUniformLocation(program, 'sky');
  gl.uniform1i(sky, 0);
  gl.uniform1iv(gl.getUniformLocation(program, 'shadows[0]'), new Int32Array([14, 15]));
  assert.equal(page.texturePeak.count, 16);
  gl.uniform1i(sky, 16);
  assert.equal(page.texturePeak.count, 17);
  assert.deepEqual([...page.texturePeak.names], ['sky', 'shadows[0]']);
});
