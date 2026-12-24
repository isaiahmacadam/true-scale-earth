// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Balconies of the apartment towers and walk-ups, and the steel canopies of the warehouses. Each tile has one list of them, made once when you first come near, and every balcony is
// a floor slab with a railing. Further off than FAR the wall itself shows them, see `terrace` in core/materials.js.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { slim } from './slim.js';

export const FAR = 270, NEAR = 70, SHADOW = 90, STEP = 9;      // metres; numbers per balcony: x, y, z, angle, width, kind, red, green, blue
export const DEPTH = 1.55;

// one metre wide along z, standing out along x. Only faces that can be seen: nothing against the wall.
function model(solid, full) {
  const k = new Kit(), slab = { c: '#ffffff', r: .85, paint: 1 }, rail = solid ? { c: '#d9d9d9', r: .85, paint: 1 } : { c: '#647c81', r: .08, m: .4 }, cap = solid ? slab : { c: '#8d979a', r: .4, m: .6 };
  const quad = (s, ...p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); k.add(g, s); };
  const D = DEPTH, a = -.13, b = .07, t = 1.1, e = .5, i = .06;
  quad(slab, [D, a, e], [D, a, -e], [D, b, -e], [D, b, e]); quad(slab, [0, a, -e], [D, a, -e], [D, a, e], [0, a, e]); quad(slab, [0, b, e], [D, b, e], [D, b, -e], [0, b, -e]);
  for (const s of [1, -1]) { const p = [[0, a, s * e], [D, a, s * e], [D, b, s * e], [0, b, s * e]]; quad(slab, ...(s > 0 ? p : p.reverse())); }
  const F = D - .02, z = .499, sides = [[[F, z], [F, -z]], [[0, z], [F, z]], [[F, -z], [0, -z]]];
  for (const [[x0, z0], [x1, z1]] of sides) { quad(rail, [x0, b, z0], [x1, b, z1], [x1, t, z1], [x0, t, z0]); if (full) quad(rail, [x1 - (x1 > 0) * .04, b, z1], [x0 - (x0 > 0) * .04, b, z0], [x0 - (x0 > 0) * .04, t, z0], [x1 - (x1 > 0) * .04, t, z1]); }
  if (full) quad(cap, [F - i, t, z], [F + .01, t, z], [F + .01, t, -z], [F - i, t, -z]);
  return k.build();
}

// a canopy over a loading dock, one metre wide too: a steel deck on beams, hung from rods. Drawn from below as well.
function canopy(full) {
  const k = new Kit(), steel = { c: '#ffffff', r: .6, m: .3, paint: 1 }, D = 2.7, e = .5;
  const quad = (...p) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); k.add(g, steel); };
  quad([D, 0, e], [D, 0, -e], [D, .28, -e], [D, .28, e]); quad([0, .1, -e], [D, 0, -e], [D, 0, e], [0, .1, e]); quad([0, .38, e], [D, .28, e], [D, .28, -e], [0, .38, -e]);
  for (const s of [1, -1]) { const p = [[0, .1, s * e], [D, 0, s * e], [D, .28, s * e], [0, .38, s * e]]; quad(...(s > 0 ? p : p.reverse())); }
  if (full) for (const z of [-.33, 0, .33]) { const w = .006, a = [D - .4, .3, z], b = [0, 1.9, z]; for (const s of [1, -1]) { const p = [[a[0], a[1], z + s * w], [a[0], a[1] + .07, z + s * w], [b[0], b[1] + .07, z + s * w], [b[0], b[1], z + s * w]]; quad(...(s > 0 ? p : p.reverse())); } }
  return k.build();
}

export class Balconies {
  constructor(mat) { this.mat = mat; this.shape = [[model(0, false), model(0, true)], [model(1, false), model(1, true)], [canopy(false), canopy(true)]].map((two) => two.map((g) => slim(g))); }
  update(city, x, y, reach = 1) {
    const up = city.eye?.[2] || 0; for (const t of city.tiles.values()) {
      if (!t.balc?.length) continue; const d = Math.hypot(city.dist(t.ref, x, y), up); if (d < FAR * reach) t.terraces ||= this.build(t);
      for (const m of t.terraces || []) { m.visible = d < FAR * reach; m.castShadow = d < SHADOW; m.geometry = m.userData.shapes[+(d < NEAR)]; }
    }
  }
  build(t) {
    const all = t.balc, out = [], M = new THREE.Matrix4(), c = new THREE.Color(); for (const kind of [0, 1, 2]) {
      const at = []; for (let i = 0; i < all.length; i += STEP) if (all[i + 5] === kind) at.push(i); if (!at.length) continue;
      const tone = new THREE.InstancedBufferAttribute(new Float32Array(at.length * 4), 4), shapes = this.shape[kind].map((s) => { const g = new THREE.BufferGeometry(); g.setIndex(s.index); for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); g.setAttribute('tone', tone); g.boundingSphere = s.boundingSphere; return g; });
      const m = new THREE.InstancedMesh(shapes[0], this.mat, at.length); at.forEach((i, n) => { M.makeRotationY(all[i + 3]).scale(new THREE.Vector3(1, 1, all[i + 4])).setPosition(all[i], all[i + 2], -all[i + 1]); m.setMatrixAt(n, M); c.setRGB(all[i + 6] / 255, all[i + 7] / 255, all[i + 8] / 255, THREE.SRGBColorSpace); tone.setXYZW(n, c.r, c.g, c.b, 1); });
      m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.shapes = shapes; t.group.add(m); out.push(m);
    }
    return out;
  }
}
