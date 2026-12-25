// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hedges, grass with its flowers, shop signs, birds, the far shore and the mountains come only once the ride has begun. On Apple's cards the first of each held the picture then (see warm.js).
// So one tiny piece with each of these surfaces is here from the start. Nobody ever sees it: it is there to be prepared with everything else.
import * as THREE from 'three';
import { surfaces } from './gardens.js'; import { flowerMaterial } from './blooms.js'; import { textMaterial } from './shopsigns.js'; import { bodyMaterial } from './diver.js'; import { LAND } from './birds.js'; import { FOWL } from './animals.js'; import { Lawn } from './lawn.js'; import { landMaterial } from './across.js'; import { material } from './mountains.js';
export function soon(scene) {
  const g = new THREE.Group(), one = new THREE.PlaneGeometry(.01, .01); g.visible = false; one.deleteAttribute('uv');
  for (const m of [...surfaces(), bodyMaterial(LAND), bodyMaterial(FOWL)]) g.add(new THREE.InstancedMesh(one, m, 1)); for (const m of [Lawn.surface(), flowerMaterial({ value: 1 }), textMaterial(null), landMaterial(null, [0, 0, 1, 1]), material(null, { w: 1, h: 1, step: 1, area: [0, 0] })]) g.add(new THREE.Mesh(one, m));
  for (const m of g.children) { m.receiveShadow = true; m.raycast = () => {}; } scene.add(g); return g;
}
