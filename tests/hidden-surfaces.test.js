import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { FINISH, Site } from '../src/world/site.js';

const code = (material) => { const s = { ...THREE.ShaderLib.standard, uniforms: {} }; material.onBeforeCompile(s); return s.fragmentShader; }, square = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]];
// Graphics chips skip what is hidden behind something else, unless the material can leave out dots by itself. One `discard` in
// the material of all landmarks made every wall behind a wall cost as much as one in sight.
test('only railings with bars may leave out dots, and they have a material of their own', () => {
  const s = new Site({ ground: () => 0 }); s.panel(...square, { c: '#888' }); s.panel(...square, { c: '#888', finish: FINISH.bars }, s.lace);
  const [walls, bars] = s.finish().children.map((m) => code(m.material)); assert.ok(!walls.includes('discard'), 'walls'); assert.ok(bars.includes('discard'), 'bars');
});
