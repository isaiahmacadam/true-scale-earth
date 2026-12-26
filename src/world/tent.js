// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Fabric roofs hung between pairs of masts, such as the sails of Canada Place. Measured from the LiDAR, details from photos (2005, 2008, 2022).
import * as THREE from 'three';
import { guardSheet } from './small.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch } from '../core/shared.js';

// Two colours for the floodlights in a festive season, see world/festive.js, and how much of them: 0 is every other night
export const FEAST = { uFeast: { value: 0 }, uFeastA: { value: new THREE.Color() }, uFeastB: { value: new THREE.Color() } };

const mix = (a, b, t) => a + (b - a) * t, V = (p) => new THREE.Vector3(p[0], p[2], -p[1]);
// a cable or a tube from a to b, r wide at a and q at b
function line(a, b, r, sides = 5, q = r) { const A = V(a), B = V(b), c = new THREE.CylinderGeometry(q, r, A.distanceTo(B), sides, 1, true); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return c.translate(...A.add(B).multiplyScalar(.5).toArray()); }

// `first`: how low the outer side of the first sail comes down. `stays`: [length, height] of the cables from each mast out to the deck edge.
// `sweep`: how far the free edge of a sail swings in from its mast, in metres.
export function tents({ ridges, peak, sag, valley, eave, first = valley, stays = null, base = 24, sweep = 4.6 }) {
  const NS = 40, NT = 10, pos = [], sail = [], idx = [], poles = [], cables = [];
  ridges.forEach((r, k) => {
    const other = ridges[k + 1] || ridges[k - 1], sign = ridges[k + 1] ? 1 : -1, hx = (other[0] - r[0]) / 2 * sign, hy = (other[1] - r[1]) / 2 * sign, L = Math.hypot(r[2] - r[0], r[3] - r[1]), ux = (r[2] - r[0]) / L, uy = (r[3] - r[1]) / L;
    const at = (u, t) => {      // u from one mast (-1) to the other (1), t across to the neighbours
      const a = Math.abs(t), e = Math.abs(u), s = (u * (1 - 2 * sweep / L * Math.sin(Math.PI * .88 * a ** .7)) + 1) / 2, dale = k === 0 && t < 0 ? first : valley, top = sag + (peak - sag) * e ** 2.9, low = dale - (dale - Math.min(dale, eave)) * e ** 3.4;
      return [mix(r[0], r[2], s) + hx * t, mix(r[1], r[3], s) + hy * t, mix(low, top, (1 - a) ** (1.45 + .75 * e ** 6))];
    }, col = (i) => { const u = i / NS * 2 - 1; return Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.35); }, b = pos.length / 3, n = NS + 1;      // more columns towards the masts, where the cloth bends most
    const lamps = [[r[0], r[1]], [r[2], r[3]]].flatMap(([x, y]) => [[x, y], [x + hx, y + hy], [x - hx, y - hy]]);
    for (let j = -NT; j <= NT; j++) for (let i = 0; i <= NS; i++) { const p = at(col(i), j / NT); pos.push(p[0], p[2], -p[1]); sail.push(i / NS * L, Math.min(...lamps.map(([x, y]) => Math.hypot(p[0] - x, p[1] - y, p[2] - base))), k + j / NT / 2); }
    for (let j = 0; j < NT * 2; j++) for (let i = 0; i < NS; i++) { const a = b + j * n + i; idx.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); }
    for (const [x, y, e] of [[r[0], r[1], -1], [r[2], r[3], 1]]) {
      // a white steel tube that gets thinner near its head, with collars and lugs where the cables meet
      const o = [[.72, 0], [.72, .5], [.6, .55], [.6, (peak - base) * .72], [.44, peak - base + .4], [.44, peak - base + 2.1], [.3, peak - base + 2.3], [.3, peak - base + 2.7], [0, peak - base + 2.7]], m = new THREE.LatheGeometry(o.map(([w, h]) => new THREE.Vector2(w, h)), 16); poles.push(m.toNonIndexed().translate(x, base, -y));
      for (const h of [-1.3, .5, 1.7]) poles.push(new THREE.CylinderGeometry(.56, .56, .22, 14).toNonIndexed().translate(x, peak + h, -y)); if (!stays) continue;
      const turn = Math.atan2(uy, ux); for (const [h, w] of [[1.15, 1.9], [-.35, 1.7]]) poles.push(new THREE.BoxGeometry(w, .5, .16).toNonIndexed().rotateY(turn).translate(x, peak + h, -y), new THREE.BoxGeometry(.16, .42, w * .8).toNonIndexed().rotateY(turn).translate(x, peak + h, -y));
      for (const o of [-2.6, -2.25, 2.25, 2.6]) { const foot = [x + ux * e * stays[0] - uy * o, y + uy * e * stays[0] + ux * o, stays[1]], head = [x + ux * e * .6 - uy * o * .12, y + uy * e * .6 + ux * o * .12, peak + 1.1]; cables.push(line(head, foot, .042)); cables.push(line(foot, foot.map((v, i) => mix(v, head[i], .055)), .085, 6)); }
    }
    if (!stays) return;      // the dark rope of rings along the ridge, and a thin seam round the free edges
    const N = Math.round(L / .95), ridge = (i) => { const p = at(i / N * 2 - 1, 0); p[2] += .07; return p; }; for (let i = 0; i < N; i++) { const a = ridge(i), b = ridge(i + 1); cables.push(line(a, b, .16, 5, .07)); }
    for (const u of [-1, 1]) for (let j = -NT; j < NT; j++) poles.push(line(at(u, j / NT), at(u, (j + 1) / NT), .06, 5).toNonIndexed());
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('sail', new THREE.Float32BufferAttribute(sail, 3)); g.setIndex(idx); g.computeVertexNormals();
  const cloth = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: .72, side: THREE.DoubleSide }), { key: 'cloth', uniforms: FEAST, shadowAt: 'vW + vec3(0., 9., 0.)', vPars: 'attribute vec3 sail; varying vec3 vSail;', vMain: 'vSail = sail;', fPars: 'varying vec3 vSail; uniform float uFeast; uniform vec3 uFeastA, uFeastB;', fColor: `occ = 1.; occS = .6; emi = diffuseColor.rgb * uSunCol * .07 * max(uSun.y, 0.) * (1. - uCover);
      if (uNight > 0.) { float t_ = uTime * .02 + dot(vW.xz, vec2(.0046, .0089)) * 1.6; vec3 hue_ = mix(vec3(.80, .95, 1.22), .5 + .62 * cos(6.283 * (vec3(0., .33, .67) + t_)), .62 * smoothstep(-.2, .5, sin(t_ * .9)));      // floodlights at the foot of the masts, in one slowly changing colour that wanders from sail to sail
      if (uFeast > 0.) hue_ = mix(hue_, mix(uFeastA, uFeastB, smoothstep(-.35, .35, cos(3.1416 * (vSail.z + uTime * .008)))) * .45, uFeast);      // one sail in one colour, the next in the other, and in two minutes they have changed places
      emi += hue_ * uNight * (.085 + 1.9 / (1. + pow(vSail.y / 6.5, 2.2))) * (.8 + .2 * vnoise(vW.xz * .09)); }
      float s_ = vSail.x / 2.95, w_ = fwidth(s_); diffuseColor.rgb *= 1. - .10 * (1. - smoothstep(.014, .03 + w_, abs(fract(s_) - .5))) * (1. - smoothstep(.2, .6, w_));` }));      // the seams between the widths of cloth
  const mast = new THREE.Mesh(mergeGeometries(poles), patch(new THREE.MeshStandardMaterial({ color: '#e8e8e4', roughness: .5 }), { key: 'mast', shadowAt: 'vW + vec3(0., 9., 0.)', fColor: `emi += vec3(.80, .92, 1.1) * uNight * .55 * exp(-max(vW.y - ${base.toFixed(1)}, 0.) / 8.);` }));
  cloth.onBeforeShadow = guardSheet;
  const wires = cables.length ? new THREE.Mesh(mergeGeometries(cables), patch(new THREE.MeshStandardMaterial({ color: '#4a5054', roughness: .5, metalness: .4 }), { key: 'wire', shadowAt: 'vW + vec3(0., 9., 0.)' })) : null, o = new THREE.Group(); for (const m of [cloth, mast, wires].filter(Boolean)) { m.castShadow = m.receiveShadow = true; o.add(m); } return o;
}
