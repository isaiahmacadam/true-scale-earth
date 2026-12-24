// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The clouds in the sky and their shadows on the ground belong together: every lit surface asks for them, near or far.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { COMMON, patch } from '../src/core/shared.js';

const built = (hooks) => { const m = patch(new THREE.MeshStandardMaterial(), { key: 'test', ...hooks }), s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); return s.fragmentShader; };

test('the shadow of a cloud falls on the city and on the far mountains alike, once', () => {
  for (const hooks of [{}, { noCityShadow: true }]) { const lit = built(hooks).replace(COMMON, ''); assert.equal(lit.split('cloudShade(vW)').length - 1, 1, JSON.stringify(hooks)); }
});

// the same sum as haze() in shared.js: how much air lies between two heights, against the same way along the ground
const air = (eye, spot) => { const a = Math.max(eye, 0) / 900, x = Math.max(spot, 0) / 900 - a; return Math.exp(-a) * (Math.abs(x) < .001 ? 1 : (1 - Math.exp(-x)) / x); };
test('haze lies low: from a plane you look through less of it, and it is the same in both directions', () => {
  assert.ok(COMMON.includes('dens = uHaze * exp(-a) * (abs(x) < .001 ? 1. : (1. - exp(-x)) / x)'), 'haze() changed: change the sum here too');
  assert.equal(air(0, 0), 1); assert.ok(Math.abs(air(300, 0) - air(0, 300)) < 1e-9); assert.ok(Math.abs(air(200, 200.5) - air(200, 202)) < .002, 'no step where the ways are nearly level');
  let last = 1; for (const h of [50, 200, 500, 900, 1500]) { const now = air(h, 0); assert.ok(now < last); last = now; }
});
