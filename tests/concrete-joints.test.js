// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShaderLib } from 'three';
import { groundMaterial } from '../src/core/materials.js';

test('concrete on bridge faces and curbs keeps one set of horizontal joints', () => {
  const shader = { ...ShaderLib.standard, uniforms: {} };
  groundMaterial().onBeforeCompile(shader);
  const laid = shader.fragmentShader.match(/bool laid = ([^;]+);/)[1];
  for (const m of [12, 14]) assert.match(laid, new RegExp('\\bm == ' + m + '\\b'), 'exclude the rotated second copy of the concrete joints');
});
