// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A planted bed for a hand-made place: low leafy plants and flowering ones, every leaf and petal a small blade.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { blades, leafMaterial } from './undergrowth.js';

const chance = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, FAR = { value: 90 };
let LEAF = null, PLANT = null, FLOWER = null;
// a dome of oval leaves, a metre wide and high
function plant() { const l = []; for (let i = 0; i < 46; i++) { const t = (i + .5) / 46, a = i * 2.39996, r = chance(i, 1), d = Math.sqrt(t) * .4, up = .92 * Math.sqrt(1 - t * .92) * (.78 + .22 * r); l.push({ a: a + (r - .5), len: .2 + .1 * r, wide: .062 + .022 * r, rise: .1 + .1 * chance(i, 2) - t * .06, sag: .12, segs: 2, k: 1, from: [Math.cos(a) * d, up, Math.sin(a) * d] }); } return blades(l); }
// the blooms on such a plant: nine, each of two rounds of petals
function flower() { const l = []; for (let i = 0; i < 9; i++) { const a = i * 2.39996 + .5, d = Math.sqrt((i + .3) / 9) * .42, up = .95 * Math.sqrt(1 - (d / .5) ** 2 * .7) + .06 * chance(i, 4); for (let p = 0; p < 10; p++) { const inner = p > 5; l.push({ a: p * (inner ? 1.5708 : 1.0472) + i, len: inner ? .05 : .085, wide: inner ? .03 : .042, rise: inner ? .07 : .05, sag: .03, segs: 2, k: 1, from: [Math.cos(a) * d, up, Math.sin(a) * d] }); } } return blades(l); }

// list: [[x, y, z, width, height, green, bloom]], the colours as [r, g, b] in linear light, no bloom for a plant without flowers
export function bed(list) {
  LEAF ||= leafMaterial(FAR); const all = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  for (const [shape, l, tint] of [[PLANT ||= plant(), list, 5], [FLOWER ||= flower(), list.filter((p) => p[6]), 6]]) {
    if (!l.length) continue; const g = shape.clone(), tone = new Float32Array(l.length * 4), m = new THREE.InstancedMesh(g, LEAF, l.length); l.forEach((p, i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(p[0], p[2], -p[1]), Q.setFromAxisAngle(UP, p[0] * 7 + p[1] * 3), new THREE.Vector3(p[3], p[4], p[3]))); tone.set([...p[tint], 1], i * 4); });
    g.setAttribute('tone', new THREE.InstancedBufferAttribute(tone, 4)); m.computeBoundingSphere(); m.receiveShadow = true; all.add(m);
  }
  return all;
}
