// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { onlySeen } from '../src/core/seen.js';

// Two cities, the same changes to both: one is worked out by three.js, one by us. Whatever is switched on has to stand in the same place, to the last bit
test('what is switched on stands where three.js puts it, also after it was switched off for a while', () => {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, make = () => { const all = [new THREE.Scene()]; return all; }, A = make(), B = make(); onlySeen(B[0]);
  const both = (f) => { f(A); f(B); }, some = () => 1 + Math.floor(r() * (A.length - 1)); let hidden = 0, checked = 0;
  for (let i = 1; i < 160; i++) { const under = Math.floor(r() * r() * i), kind = r(), at = [r() * 9, r() * 9, r() * 9]; both((l) => { const o = kind < .06 ? new THREE.PerspectiveCamera() : new THREE.Group(); o.position.set(...at); o.rotation.y = at[0]; l[under].add(o); l.push(o); }); }
  for (let turn = 0; turn < 300; turn++) {
    for (let k = 0; k < 4; k++) {
      const i = some(), what = r(), v = [r() * 9, r() * 9, r() * 9], j = Math.floor(r() * i);
      both((l) => {
        const o = l[i]; if (what < .4) o.visible = !o.visible; else if (what < .6) o.position.set(...v); else if (what < .7) o.scale.setScalar(.5 + v[0]); else if (what < .8) { o.matrixAutoUpdate = false; o.matrix.makeTranslation(...v); o.matrixWorldNeedsUpdate = true; } else if (what < .9) o.matrixAutoUpdate = true;
        else if (what < .95) { let p = l[j]; while (p && p !== o) p = p.parent; if (!p) { l[j].add(o); o.matrixWorldNeedsUpdate = true; } } else o.updateWorldMatrix(true, false);
      });
    }
    both((l) => l[0].updateMatrixWorld()); const on = (o) => !o || o.visible && on(o.parent);
    A.forEach((a, i) => { const b = B[i]; if (!on(a)) { hidden++; return; } checked++; assert.deepEqual(b.matrixWorld.elements, a.matrixWorld.elements, `turn ${turn}, thing ${i}`); if (a.isCamera) assert.deepEqual(b.matrixWorldInverse.elements, a.matrixWorldInverse.elements); });
  }
  assert.ok(hidden > 5000 && checked > 5000, `${hidden} switched off, ${checked} on`);
});
