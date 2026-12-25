// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { ALIKE, together } from '../src/core/shared.js'; import { kitMaterial } from '../src/world/kit.js'; import '../src/world/scatter.js'; import '../src/world/marina.js'; import '../src/world/drive.js'; import { boatMaterial } from '../src/world/fleet.js'; import { clearGlass } from '../src/world/site.js';

const both = (m) => { const s = { uniforms: {}, defines: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(s); return s; };
const KINDS = ['bike', 'car', 'small', 'block', 'dog', 'moving', 'prop', 'marina', 'boat'], one = (key) => key === 'boat' ? boatMaterial() : kitMaterial({ key, slim: key !== 'dog' });
test('on Apple\'s cards all plain things share one text for their dots, so that only the first of them holds the picture', () => {
  together.on = true; try {
    const list = KINDS.map((k) => both(one(k))); for (const [i, s] of list.entries()) assert.equal(s.fragmentShader, list[0].fragmentShader, KINDS[i]);
    assert.ok(list[0].fragmentShader.includes(ALIKE)); const kind = (k) => list[KINDS.indexOf(k)].uniforms.uKind.value; assert.equal(kind('car'), 0); assert.equal(new Set(['moving', 'prop', 'marina', 'boat'].map(kind)).size, 4); assert.ok(kind('boat') > 0);
    for (const s of list) assert.match(s.vertexShader, /vOwn ?= ?vec4\(0\.\)/, 'nothing is handed on that was never set');
  } finally { together.on = false; }
});
test('on other cards a plain thing carries nothing of the others', () => { const plain = both(kitMaterial({ key: 'car', slim: true })).fragmentShader; assert.doesNotMatch(plain, /uKind|vOwn/); assert.match(both(boatMaterial()).fragmentShader, /cloth_/); assert.match(both(kitMaterial({ key: 'moving' })).fragmentShader, /emi \+= vOwn\.xyz/); });
test('thick and thin glass have one text', () => { const s = both(clearGlass()); assert.match(s.fragmentShader, /diffuseColor\.a \*= uThin/); assert.equal(s.uniforms.uThin.value, .3); });
