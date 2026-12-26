// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { FINISH, Site } from '../src/world/site.js';

const code = (material) => { const s = { ...THREE.ShaderLib.standard, uniforms: {} }; material.onBeforeCompile(s); return s.fragmentShader; }, square = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]];
// Graphics chips skip what is hidden behind something else, unless the material can leave out dots by itself. One `discard` in
// the material of all landmarks made every wall behind a wall cost as much as one in sight.
test('only railings with bars may leave out dots, and they have a material of their own', () => {
  const s = new Site({ ground: () => 0 }); s.panel(...square, { c: '#888' }); s.panel(...square, { c: '#888', finish: FINISH.bars }, s.lace);
  const [walls, bars] = s.finish().children.map((m) => code(m.material)); assert.ok(!walls.includes('discard'), 'walls'); assert.ok(bars.includes('discard'), 'bars');
});
// Glass drawn twice puts the nearest pane on top, which only shows up close. On a phone it was 23 orders too many.
test('glass is drawn once from far away, and twice up close', () => {
  const s = new Site({ ground: () => 0 }); s.panel(...square, { c: '#888' }, s.glass); const m = s.finish().children[0], from = (x) => { const c = new THREE.PerspectiveCamera(); c.position.x = x; c.updateMatrixWorld(); m.updateMatrixWorld(); m.onBeforeRender({ domElement: { height: 800 } }, null, c, m.geometry); return m.material.forceSinglePass; };
  assert.equal(m.material.forceSinglePass, true); assert.equal(from(20), false); assert.equal(from(900), true); assert.equal(from(20), false);
});

test('tent hems, step sides, chairs, marina gables and tarps are single panels even when seen from behind', async () => {
  const { around } = await import('./world.js'), { T } = await around(() => false, []), { whole } = await import('../src/world/later.js');
  for (const name of ['jack-poole-plaza', 'drake-landing', 'olympic-boardwalk', 'boathouses-coal-harbour', 'boathouses-mosquito-creek']) {
    const s = new Site(T), panel = s.panel; let last, count = 0;
    // A second panel in reverse order covers the same four corners but can split along the other diagonal.
    s.panel = function (a, b, c, d, style, target) {
      const corners = [a, b, c, d].map((p) => p.map(Math.fround).join()), key = [...corners].sort().join('|');
      if (new Set(corners).size === 4 && key === last?.key) assert.ok(last.diagonal.includes(corners[0]), name + ' splits the same panel both ways at ' + a);
      last = { key, diagonal: [corners[0], corners[2]] }; count++;
      return panel.call(this, a, b, c, d, style, target);
    };
    (await import('../cities/vancouver/models/' + name + '.js')).build(s); whole(s); assert.ok(count > 0, name);
  }
});
