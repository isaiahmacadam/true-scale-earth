// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Buildings from a kilometre and more away: one box for each part of a building, with the walls, windows and roof colour of the real one
// (core/materials.js draws both). A box takes 44 bytes, a building some thousands, and from there you can't tell them apart.
import * as THREE from 'three';
import { inFrame } from './small.js';

export const FULL = 1400, SLACK = 150;                   // m, within the first a tile gets its real buildings, beyond both together it gives them back

let unit = null;
function box() {
  if (unit) return unit; const p = [], n = [], idx = []; const face = (a, b, c, d, m) => { const k = p.length / 3; for (const v of [a, b, c, d]) { p.push(...v); n.push(...m); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }, h = .5;
  face([-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h], [0, 0, 1]); face([h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h], [1, 0, 0]); face([h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h], [0, 0, -1]); face([-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h], [-1, 0, 0]); face([-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h], [0, 1, 0]);
  return unit = { position: new THREE.Float32BufferAttribute(p, 3), normal: new THREE.Float32BufferAttribute(n, 3), index: new THREE.BufferAttribute(new Uint16Array(idx), 1) };
}

const PARTS = [['at', Float32Array], ['dim', Float32Array], ['sty', Uint8Array], ['tint', Uint8Array], ['lid', Uint8Array]], WIDE = 9;      // tiles along one side of a square

// The boxes of the tiles that show them, drawn in squares of WIDE by WIDE tiles.
export class Boxes {
  constructor(scene, mat) { this.scene = scene; this.mat = mat; this.squares = new Map(); }
  square(t) { const k = `${Math.floor(t.ref.i / WIDE)},${Math.floor(t.ref.j / WIDE)}`; let q = this.squares.get(k); if (!q) this.squares.set(k, q = { tiles: new Set(), mesh: null, old: false }); return q; }
  put(t, on) { const q = this.square(t); if (q.tiles.has(t) === on) return; on ? q.tiles.add(t) : q.tiles.delete(t); q.old = true; }
  update() { for (const q of this.squares.values()) if (q.old) { q.old = false; if (q.mesh) { this.scene.remove(q.mesh); q.mesh.geometry.dispose(); } q.mesh = this.mesh([...q.tiles].filter((t) => t.boxes?.at.length)); } }
  mesh(tiles) {
    if (!tiles.length) return null; const n = tiles.reduce((s, t) => s + t.boxes.at.length, 0), all = {}; for (const [k, Kind] of PARTS) all[k] = new Kind(n); let o = 0;
    for (const { boxes: b, at: [x, y] } of tiles) { for (const [k] of PARTS) all[k].set(b[k], o); for (let i = o; i < o + b.at.length; i += 4) { all.at[i] += x; all.at[i + 2] -= y; } o += b.at.length; }
    const m = blockMesh(all, this.mat); this.scene.add(m); return m;
  }
}

function blockMesh({ at, dim, sty, tint, lid }, mat) {
  const g = new THREE.InstancedBufferGeometry(), b = box(), n = at.length / 4, bb = g.boundingBox = new THREE.Box3(), v = new THREE.Vector3(); g.setAttribute('position', b.position); g.setAttribute('normal', b.normal); g.setIndex(b.index); g.instanceCount = n;
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('dim', new THREE.InstancedBufferAttribute(dim, 4)); g.setAttribute('sty', new THREE.InstancedBufferAttribute(sty, 4)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 4)); g.setAttribute('lid', new THREE.InstancedBufferAttribute(lid, 4));
  for (let i = 0; i < n * 4; i += 4) { const r = Math.hypot(dim[i], dim[i + 2]) / 2; bb.expandByPoint(v.set(at[i] - r, at[i + 1], at[i + 2] - r)).expandByPoint(v.set(at[i] + r, at[i + 1] + dim[i + 1], at[i + 2] + r)); }
  g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.onBeforeRender = (r, s, camera) => { g.instanceCount = inFrame(m, camera) ? n : 0; }; return m;
}
