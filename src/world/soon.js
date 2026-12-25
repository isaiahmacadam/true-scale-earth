// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Hedges, grass with its flowers, shop signs, birds, the far shore and the mountains come only once the ride has begun, and what grows or lies in forests, on beaches and in alleys once you get there. On Apple's cards the first of each held the picture then (see warm.js).
// So one tiny piece with each of these surfaces is here from the start. Nobody ever sees it: it is there to be prepared with everything else.
import * as THREE from 'three';
import { surfaces } from './gardens.js'; import { flowerMaterial } from './blooms.js'; import { textMaterial } from './shopsigns.js'; import { bodyMaterial } from './diver.js'; import { LAND } from './birds.js'; import { FOWL } from './animals.js'; import { Lawn } from './lawn.js'; import { landMaterial } from './across.js'; import { material } from './mountains.js';
import { leafMaterial, mossy } from './undergrowth.js'; import { material as climber } from './ivy.js'; import { flat } from './parks.js'; import { railingMaterial } from '../core/materials.js';
export async function soon(scene) {
  const g = new THREE.Group(), one = new THREE.PlaneGeometry(.01, .01), some = { value: 1 }; g.visible = false; one.deleteAttribute('uv');
  const add = (copies, single) => { for (const m of [...copies.map((m) => new THREE.InstancedMesh(one, m, 1)), ...single.map((m) => new THREE.Mesh(one, m))]) { m.receiveShadow = true; m.raycast = () => {}; g.add(m); } };
  add([...surfaces(), bodyMaterial(LAND), bodyMaterial(FOWL), leafMaterial(some), mossy()], [Lawn.surface(), flowerMaterial(some), textMaterial(null), landMaterial(null, [0, 0, 1, 1]), material(null, { w: 1, h: 1, step: 1, area: [0, 0] }), climber(), flat(), railingMaterial()]); scene.add(g);
  // nothing holds on to these parts directly, so that one that doesn't come can be asked for again (tools/again.mjs)
  await Promise.allSettled([import('./beach.js').then((m) => add([m.strandMaterial(some), m.logMaterial()], [])), import('./seawall.js').then((m) => add([], [m.seawallMaterial()])), import('./rough.js').then((m) => add([], [m.sprayMaterial(null)])), import('./ponds.js').then((m) => add([], [m.fallMaterial()])),
    import('./rabbits.js').then((m) => { add([bodyMaterial(m.RABBIT), m.footing()], []); const o = g.children.at(-2); o.castShadow = true; o.customDepthMaterial = m.rabbitShade(); }), import('./trails.js').then((m) => { const p = m.plateMaterial(); p.map = new THREE.DataTexture(new Uint8Array(4), 1, 1); add([m.imageMaterial(some)], [m.padMaterial(some), p]); })]); return g;
}
