// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { corners } from './glsl.js';

test('a part of a shader that only counts under a condition is never dropped without a word', () => {
  const pool = (text) => { const g = new THREE.BoxGeometry(), material = { onBeforeCompile(s) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${text}\n`); } }; return { g, m: { material, instanceMatrix: { array: new THREE.Matrix4().toArray() } } }; };
  const up = (text) => corners(pool(text))(0, 0).y; assert.equal(up('transformed.y += 1.;'), 1.5); assert.equal(up('#ifdef USE_INSTANCING\ntransformed.y += 1.;\n#endif'), 1.5, 'the things of a Pool are always instances');
  for (const guard of ['#ifdef USE_COLOR', '#ifndef USE_COLOR', '#if defined(USE_COLOR)', '#ifdef USE_INSTANCING\ntransformed.y += 2.;\n#else']) assert.throws(() => up(`${guard}\ntransformed.y += 1.;\n#endif`), /# (if|else)/, guard);
});
