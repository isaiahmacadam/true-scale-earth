// Fabric roofs hung between pairs of masts, such as the sails of Canada Place. Measured from the LiDAR.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch } from '../core/shared.js';

// `first`: how low the outer side of the first sail comes down. `stays`: [length, height] of the cables from each mast out to the deck edge.
export function tents({ ridges, peak, sag, valley, eave, first = valley, stays = null, base = 24 }) {
  const NS = 28, NT = 8, pos = [], idx = [], poles = [], cables = [], mix = (a, b, t) => a + (b - a) * t;
  ridges.forEach((r, k) => {
    const other = ridges[k + 1] || ridges[k - 1], sign = ridges[k + 1] ? 1 : -1, hx = (other[0] - r[0]) / 2 * sign, hy = (other[1] - r[1]) / 2 * sign;
    const rows = []; for (let j = -NT; j <= NT; j++) { const t = j / NT, a = Math.abs(t), row = []; for (let i = 0; i <= NS; i++) {
      const u = i / NS * 2 - 1, inset = 1 - .13 * a ** .8, s = (u * inset + 1) / 2, e = Math.abs(u), dale = k === 0 && t < 0 ? first : valley, top = sag + (peak - sag) * e ** 2.9, low = dale - (dale - Math.min(dale, eave)) * e ** 2.2, z = mix(low, top, (1 - a) ** 1.45); row.push([mix(r[0], r[2], s) + hx * t, mix(r[1], r[3], s) + hy * t, z]); } rows.push(row); }
    const b = pos.length / 3; for (const row of rows) for (const [x, y, z] of row) pos.push(x, z, -y); const n = NS + 1; for (let j = 0; j < NT * 2; j++) for (let i = 0; i < NS; i++) { const a = b + j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
    const L = Math.hypot(r[2] - r[0], r[3] - r[1]), ux = (r[2] - r[0]) / L, uy = (r[3] - r[1]) / L, line = (a, b, w, n = 5) => { const A = new THREE.Vector3(a[0], a[2], -a[1]), B = new THREE.Vector3(b[0], b[2], -b[1]), c = new THREE.CylinderGeometry(w, w, A.distanceTo(B), n, 1, true); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); c.translate(...A.add(B).multiplyScalar(.5).toArray()); return c; };
    for (const [x, y, e] of [[r[0], r[1], -1], [r[2], r[3], 1]]) {
      const h = peak + 2.6 - base, c = new THREE.CylinderGeometry(.36, .62, h, 14); c.translate(x, base + h / 2, -y); poles.push(c); if (!stays) continue; const cap = new THREE.CylinderGeometry(.5, .5, 1.1, 10); cap.translate(x, peak + 1.2, -y); poles.push(cap);
      for (const o of [-2.6, -2.1, 2.1, 2.6]) cables.push(line([x + ux * e * .4, y + uy * e * .4, peak + 1.4], [x + ux * e * stays[0] - uy * o, y + uy * e * stays[0] + ux * o, stays[1]], .045));
      const n = ridges[k + 1]; if (n) { const [p, q] = e < 0 ? [n[0], n[1]] : [n[2], n[3]]; cables.push(line([x, y, peak + 1.6], [p, q, peak + 1.6], .035)); }
    }
    // the dark scalloped cable that runs along each ridge
    if (stays) for (let i = 0; i < NS; i++) { const at = (i) => { const u = i / NS * 2 - 1; return [mix(r[0], r[2], i / NS), mix(r[1], r[3], i / NS), sag + (peak - sag) * Math.abs(u) ** 2.9 + .05]; }; cables.push(line(at(i), at(i + 1), .09)); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const cloth = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: .72, side: THREE.DoubleSide }), { key: 'cloth', shadowAt: 'vW + vec3(0., 9., 0.)', fColor: `occ = 1.; occS = .6; vec3 tn_ = normalize(cross(dFdx(vW), dFdy(vW))); emi = diffuseColor.rgb * uSunCol * .07 * max(uSun.y, 0.) * (1. - uCover);
      if (uNight > 0.) { float t_ = uTime * .02 + dot(vW.xz, vec2(.0046, .0089)) * 1.6; vec3 hue_ = mix(vec3(.80, .92, 1.25), .5 + .62 * cos(6.283 * (vec3(0., .33, .67) + t_)), .62 * smoothstep(-.2, .5, sin(t_ * .9)));      // floodlights at the foot of the masts, in one slowly changing colour that wanders from sail to sail
      float up_ = clamp((vW.y - 28.) / 27., 0., 1.); emi += hue_ * uNight * (.16 + 1.05 * exp(-up_ * 4.2) + .30 * up_ * up_) * (.75 + .25 * vnoise(vW.xz * .09)); } diffuseColor.rgb *= .92 + .08 * smoothstep(.0, .04, abs(fract(vW.y * .22) - .5));` })), mast = new THREE.Mesh(mergeGeometries(poles), patch(new THREE.MeshStandardMaterial({ color: '#e8e8e4', roughness: .5 }), { key: 'mast', shadowAt: 'vW + vec3(0., 9., 0.)' }));
  const wires = cables.length ? new THREE.Mesh(mergeGeometries(cables), patch(new THREE.MeshStandardMaterial({ color: '#4a5054', roughness: .5, metalness: .4 }), { key: 'mast', shadowAt: 'vW + vec3(0., 9., 0.)' })) : null, o = new THREE.Group(); for (const m of [cloth, mast, wires].filter(Boolean)) { m.castShadow = m.receiveShadow = true; o.add(m); } return o;
}
