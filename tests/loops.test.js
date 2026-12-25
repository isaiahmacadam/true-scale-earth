// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every loop in a shader, as a Mac gets it: see core/order.js for what a wrong one costs there.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs'; import * as THREE from 'three';
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }, configurable: true });
const load = (f) => import('../src/' + f), { count } = await load('core/order.js'), { facadeMaterial, groundMaterial, paintMaterial } = await load('core/materials.js'), { shopMaterial } = await load('world/shops.js'), { waterMaterial } = await load('world/water.js');
const sure = /^for ?\( ?(int|uint) (\w+) ?= ?[^;]+; ?\2 ?<=? ?(-?\d+u?|[A-Z][A-Z_]*|\$\{[\w.]+\}); ?(\2 ?\+\+|\+\+ ?\2) ?\)/, loops = (text) => [...text.replace(/\s+/g, ' ').matchAll(/\bfor ?\( ?(int|uint|float) .{0,160}/g)].map((m) => m[0]), unsure = (text) => loops(text).filter((l) => !sure.test(l));

test('a loop is only sure when it counts up by one to a fixed number', () => {
  for (const bad of ['for (int i = 0; i < many; i++) {', 'for (int i = 2; i >= 0; i--) {', 'for (int i = 0; i < 8; i += 2) {', 'for (float k = 1.; k < 8.; k++) {', 'for (int i = 0; i < 8 && on; i++) {', 'for (int i = 0; i < 8; i++, t += .1) {']) assert.equal(unsure(bad).length, 1, bad);
  assert.deepEqual(unsure(count('i', 'most', 34)), []); assert.equal(count('k', 'parts + 1', 9, 1), 'for (int k = 1; k < 9; k++) { if (k >= parts + 1) break;');
});
test('every loop in our own shaders is sure', () => {
  let n = 0; for (const f of readdirSync(new URL('../src', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js'))) { if (f.endsWith('order.js')) continue; const text = readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'); n += loops(text).length; assert.deepEqual(unsure(text), [], f); } assert.ok(n > 60, `${n} loops`);
});
test('and so is every loop of a finished surface, also those that three.js brings along', () => {
  const whole = (t) => { while (/^[ \t]*#include <(\w+)>/m.test(t)) t = t.replace(/^[ \t]*#include <(\w+)>/gm, (m, k) => THREE.ShaderChunk[k]); return t; };
  for (const m of [groundMaterial(), facadeMaterial(), facadeMaterial(true), paintMaterial(), shopMaterial(), ...['sea', 'fine', 'lake'].map((k) => waterMaterial(k))]) {
    const s = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: m.fragmentShader || THREE.ShaderLib.standard.fragmentShader }; if (m.isMeshStandardMaterial) m.onBeforeCompile(s);
    const text = whole(s.fragmentShader).replace(/\/\/.*/g, ''); assert.ok(loops(text).length > 5); assert.deepEqual(unsure(text), []); assert.ok(!/\bwhile ?\(|\bdo ?\{/.test(text));
  }
});
