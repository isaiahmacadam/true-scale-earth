// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { Site } from '../src/world/site.js';
import { rows } from '../src/world/oldfront.js';
import { frame } from '../src/world/front.js';

test('a lower wing keeps its outside walls and shares just one wall with the taller house', () => {
  const file = new URL('../cities/vancouver/models/hastings-street-homer.json', import.meta.url);
  const b = JSON.parse(readFileSync(file)).buildings.find(q => q.i === '2b66c325');
  const land = { ground: () => 11, level: () => 11 };
  const [{ list: [house] }] = rows(new Site(land), [b]);
  const [[outline]] = b.low;
  for (const shape of ['near', 'far']) {
    const s = new Site(land);
    house[shape](s);
    const mesh = new THREE.Mesh(s.kit.build(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    for (const i of [0, 1, 3]) {
      const f = frame(outline[i], outline[(i + 1) % outline.length]);
      const [x, y, z] = f(i ? f.l * .37 : 17.73, 16.62, -.5);
      const ray = new THREE.Raycaster(new THREE.Vector3(x, z, -y), new THREE.Vector3(Math.sin(f.a), 0, Math.cos(f.a)), .48, .52);
      assert.equal(ray.intersectObject(mesh).length, 1, `${shape} wall ${i}`);
    }
  }
});
