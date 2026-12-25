// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where everything is, worked out before each picture. The city holds some three thousand things, and more than half of them are switched off at any time: finer or plainer versions of a
// building, whatever is too far away. three.js works those out as well. Here they wait until they are switched on again, and what they missed until then is remembered with the first of them.
import { Object3D } from 'three';

const plain = Object3D.prototype.updateMatrixWorld;
function place(o, force) {
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate === true) { if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); }
    o.matrixWorldNeedsUpdate = false; force = true;
  }
  const { children } = o; for (let i = 0; i < children.length; i++) { const c = children[i]; if (!c.visible) { if (force) c.matrixWorldNeedsUpdate = true; } else if (c.updateMatrixWorld === plain) place(c, force); else c.updateMatrixWorld(force); }
}
// only for the whole scene before a picture: whoever asks a single thing where it is still gets a full answer
export const onlySeen = (scene) => { scene.updateMatrixWorld = (force) => place(scene, force); return scene; };
