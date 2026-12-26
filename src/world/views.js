// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Boats, cars, shrubs, trees and all else that stands in the city many times is kept in lists around you (Pool in scatter.js), and most of a list lies behind you or beside the
// picture. Of a list with many triangles only what is in the picture is drawn.
import * as THREE from 'three';
import { Pool } from './scatter.js';
import { covered } from '../core/cover.js';

const TURN = .04, MOVE = 1, FEW = 12e3;      // by how much the view turns (radians) or moves (m) before what it shows is picked anew, and with how many corner numbers together a list is worth it
// Takes a mesh out for good. Its shape shares lists with others: those stay, all else is given back
export function drop(scene, m, shared) { scene.remove(m); const g = m.geometry; m.instanceColor = g.attributes.tone || null; m.dispose(); m.instanceColor = null; if (shared) { g.index = null; g.attributes = {}; } g.dispose(); }

const eye = new THREE.Vector3(), dir = new THREE.Vector3(), clip = new THREE.Matrix4(), cone = new THREE.Frustum(), planes = cone.planes;
// Of a pool with many things only those in the picture are drawn: they are copied into a second list, which is drawn instead. The full list stays as it is for its owner and for the shadows.
// A pool that throws no shadow leaves the scene meanwhile: nothing draws its full list, and three.js would still send it to the graphics card at every change.
class View {
  constructor(p, scene) {
    this.p = p; const g = this.g = new THREE.BufferGeometry(); g.setIndex(p.g.index); for (const k in p.g.attributes) if (k !== 'tone') g.setAttribute(k, p.g.attributes[k]); if (!p.g.boundingSphere) p.g.computeBoundingSphere(); g.boundingSphere = p.g.boundingSphere; this.size = p.g.boundingSphere.center.length() + p.g.boundingSphere.radius;
    const m = this.m = new THREE.InstancedMesh(g, p.m.material, 0); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = p.m.receiveShadow; m.renderOrder = p.m.renderOrder; this.room = 0; if (p.covers) covered(m); scene.add(m); this.own = p.m.onAfterShadow; p.m.onAfterShadow = () => { p.m.count = 0; };
  }
  // Whether it throws one may change with the graphics level: the hanging twigs of a willow do on High and not on Low
  stand(scene) { const { m } = this.p; if (m.castShadow === !!m.parent) return; if (m.castShadow) scene.add(m); else scene.remove(m); }
  // has something in the full list changed since the last look?
  stale() { const { instanceMatrix: a } = this.p.m, b = this.p.tone; return a !== this.a || a.version !== this.va || b.version !== this.vb; }
  pick() {
    this.a = this.p.m.instanceMatrix; this.va = this.a.version; this.vb = this.p.tone.version;
    const { p, m, g, size } = this, e = p.m.instanceMatrix.array, t = p.tone.array; if (this.room < p.n) { this.room = Math.min(p.cap, Math.ceil(p.n * 1.3)); const list = (k) => new THREE.InstancedBufferAttribute(new Float32Array(this.room * k), k).setUsage(THREE.DynamicDrawUsage), tone = g.attributes.tone; if (tone) { m.instanceColor = tone; m.dispose(); m.instanceColor = null; } m.instanceMatrix = list(16); g.setAttribute('tone', list(4)); }
    const E = m.instanceMatrix.array, T = g.attributes.tone.array; let n = 0; for (let i = 0; i < p.n; i++) {
      const o = i * 16, x = e[o + 12], y = e[o + 13], z = e[o + 14], r = size * Math.max(Math.hypot(e[o], e[o + 1], e[o + 2]), Math.hypot(e[o + 4], e[o + 5], e[o + 6]), Math.hypot(e[o + 8], e[o + 9], e[o + 10])) + MOVE + .4 + Math.hypot(x - eye.x, z - eye.z) * TURN * 1.3; let in_ = true;
      for (let q = 0; q < 4 && in_; q++) { const { normal: N, constant: c } = planes[q]; in_ = N.x * x + N.y * y + N.z * z + c > -r; } if (!in_) continue; for (let q = 0; q < 16; q++) E[n * 16 + q] = e[o + q]; for (let q = 0; q < 4; q++) T[n * 4 + q] = t[i * 4 + q]; n++;
    }
    m.count = n; for (const [a, k] of [[m.instanceMatrix, 16], [g.attributes.tone, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; }
  }
  show() { const { p, m, g } = this; g.setDrawRange(p.g.drawRange.start, p.g.drawRange.count); p.m.count = 0; m.visible = p.m.visible && m.count > 0; m.material = p.m.material; }
  end(scene) { drop(scene, this.m, true); if (!this.p.m.parent) scene.add(this.p.m); this.p.m.onAfterShadow = this.own; this.p.m.count = this.p.n; }
}

export class Views {
  constructor(scene) { this.scene = scene; this.views = new Map(); this.seen = new THREE.Vector3(); this.eye = new THREE.Vector3(1e9, 0, 0); }
  // before every picture, once everything stands where it belongs
  update(camera) {
    const { scene, views } = this; camera.getWorldDirection(dir); eye.setFromMatrixPosition(camera.matrixWorld); const turned = dir.distanceTo(this.seen) > TURN || eye.distanceTo(this.eye) > MOVE || this.fov !== camera.fov + camera.aspect * 1e3; if (turned) { this.seen.copy(dir); this.eye.copy(eye); this.fov = camera.fov + camera.aspect * 1e3; }
    let any = false; for (const p of Pool.all) {
      let v = views.get(p); v?.stand(scene); if (p.shadow) { p.m.count = 0; if (v) v.m.visible = false; continue; }      // on Ultra the usual trees only throw shadows
      if (!v) { if (p.n * (p.g.index?.count ?? 0) < FEW) continue; views.set(p, v = new View(p, scene)); v.stand(scene); }
      if (turned || v.stale()) { if (!any) { any = true; cone.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); } v.pick(); } v.show();
    }
  }
  // the list of a pool that is taken out of the city
  forget(p) { this.views.get(p)?.end(this.scene); this.views.delete(p); }
  end() { for (const v of this.views.values()) v.end(this.scene); this.views.clear(); }
}
