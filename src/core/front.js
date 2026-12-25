// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Walls first. In a street most of the city stands behind the nearest walls, and colouring a dot (light, shade, wear, wet) is what takes the time.
// So before anything is coloured, the big walls and the ground near the viewer are drawn once without colour: only how far away they are. Whatever lies behind them
// is then left out dot by dot. A little further back than they really are, so that the walls themselves still pass. The picture stays the same.
import * as THREE from 'three';
import { holes } from './order.js';
import { OFF, away, first, pixel, upTo } from '../world/small.js';

export const NEAR = 800, BIG = 3;      // metres: how far such walls stand at most, and how large a part of a hand-made building has to be
const plain = (side) => new THREE.MeshBasicMaterial({ side, colorWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const eye = new THREE.Vector3(), ball = new THREE.Sphere(), M = new THREE.Matrix4(), frustum = new THREE.Frustum();
function lay(r, scene, camera, m, mat) { m.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, m.matrixWorld); r.renderBufferDirect(camera, scene, m.geometry, mat, m, null); }

export class Front extends THREE.Mesh {
  // `batches`: walls and streets of the city in large buffers, see world/batch.js. Hand-made buildings come with add(). The object itself has nothing to draw: it is first in line
  constructor(batches) {
    super(new THREE.BoxGeometry(), plain(THREE.FrontSide)); first(this.geometry, 0); this.both = plain(THREE.DoubleSide); this.batches = batches; this.models = []; this.renderOrder = -1000; this.frustumCulled = false; this.name = 'front'; this.near = NEAR; this.big = BIG; this.close = (p) => p.box.distanceToPoint(eye) < this.near;
  }
  add(group) { for (const m of group.children) if (m.isMesh && !m.isInstancedMesh && m.castShadow && m.geometry.userData.steps && !m.material.transparent && !holes(m.material)) this.models.push(m); }
  onBeforeRender(r, scene, camera) {
    eye.setFromMatrixPosition(camera.matrixWorld); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); const dot = pixel(r, camera);
    // Never what this camera doesn't show itself: three.js has not handed its corners to the graphics card then, connects none of them, and remembers that. It stood
    // as black shards across buildings for good, because the start draws a few things alone at first (only() in warm.js)
    for (const b of this.batches) for (const s of b.shelves) { if (!s.visible || !s.layers.test(camera.layers)) continue; s.pick(camera, this.close); if (s._multiDrawCount) lay(r, scene, camera, s, this.material); }
    for (const m of this.models) {
      if (!m.visible || !m.parent?.visible || !m.parent.parent || !m.layers.test(camera.layers)) continue; const g = m.geometry; ball.copy(g.boundingSphere).applyMatrix4(m.matrixWorld); if (ball.distanceToPoint(eye) > this.near || !frustum.intersectsSphere(ball)) continue;
      if (m.userData.hid || away(m, camera) * dot > OFF) continue;      // it may be hidden behind houses (behind.js), or stand there in its simpler shape, which lies up to a cube further back (afar.js). Right after a jump to another place it may even have nothing else yet, and no steps: packed.js is bringing the full one
      const { steps } = g.userData, n = steps ? upTo(steps, this.big) : 0; if (!n) continue; first(g, n); lay(r, scene, camera, m, m.material.side === THREE.DoubleSide ? this.both : this.material);
    }
  }
}
