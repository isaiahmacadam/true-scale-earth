// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A faceted sphere on struts, for landmarks such as Science World. Radius and centre come from the LiDAR.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch } from '../core/shared.js';

export function dome(x, y, top, base) {
  const r = (top - base) * .5 * .93, cy = top - r, g = new THREE.IcosahedronGeometry(r, 5), p = g.attributes.position, parts = [], seen = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) { a.fromBufferAttribute(p, i + k); b.fromBufferAttribute(p, i + (k + 1) % 3); const key = [a, b].map((v) => v.toArray().map((n) => n.toFixed(1)).join()).sort().join('|'); if (seen.has(key)) continue; seen.add(key); const L = a.distanceTo(b), c = new THREE.CylinderGeometry(.07, .07, L, 5, 1, true); c.applyQuaternion(q.setFromUnitVectors(up, b.clone().sub(a).normalize())); const m = a.clone().add(b).multiplyScalar(.5 * 1.012); c.translate(m.x, m.y, m.z); parts.push(c); }
  const skin = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ color: '#cfd6da', metalness: .85, roughness: .22, flatShading: true }), { key: 'dome', fColor: 'float id_ = h21(floor(vW.xz * 1.7) + floor(vW.y * 1.7)); rough_ = .16 + id_ * .16; occ = occS = 1.; emi = vec3(.55, .7, 1.) * uNight * .10;' })); const frame = new THREE.Mesh(mergeGeometries(parts), patch(new THREE.MeshStandardMaterial({ color: '#e9ecee', roughness: .5 }), { key: 'domef', fColor: 'emi = vec3(1.) * uNight * step(.93, h21(floor(vW.xz * 2.) + vW.y)) * 1.5;' })); const o = new THREE.Group(); o.add(skin, frame); o.position.set(x, cy, -y); skin.castShadow = true; return o;
}
