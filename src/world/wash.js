// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Coloured light that small lamps throw on a wall after dark, drawn as a soft glow over the stone. Knows nothing about any one building.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U } from '../core/shared.js';

// sheets: [[p, nu, nv, lamps, fade]], fade(a, b), if given, dims the light towards an edge, p(a, b) with a and b from 0 to 1 gives a place [x, y, z] just in front of the wall, counter-clockwise seen from outside.
// lamps: [{ at: [x, y, z], c: '#ffb14a', power }], power is how bright a wall one metre away gets. One drawing for all of them.
// veil: how far a strong light takes over the colour of the wall, from 0 to 1, as it does to the eye at night.
export function wash(s, sheets, { veil = 0 } = {}) {
  const pos = [], col = [], index = [], C = new THREE.Color(), minus = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  for (const [p, nu, nv, lamps, fade = () => 1] of sheets) {
    const start = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = i / nu, b = j / nv, q = p(a, b), e = .01, n = unit(cross(minus(p(Math.min(1, a + e), b), p(Math.max(0, a - e), b)), minus(p(a, Math.min(1, b + e)), p(a, Math.max(0, b - e))))), sum = [0, 0, 0];
      for (const l of lamps) { const d = minus(l.at, q), r = Math.hypot(...d), k = l.power * fade(a, b) * Math.max(0, (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) / r) / (r * r + .12); C.set(l.c); sum[0] += C.r * k; sum[1] += C.g * k; sum[2] += C.b * k; }
      pos.push(q[0], q[2], -q[1]); const lit = sum.map((v) => v / (1 + v)); col.push(...lit, veil * Math.min(1, Math.max(...lit) * 6));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = start + j * (nu + 1) + i, b = a + nu + 1; index.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(index);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false })); m.renderOrder = 2; s.extra.push(m);
  // A camera jump can build the light after the last live step. A still picture settles the scene without advancing time.
  m.visible = false;
  s.moving.push(m.userData.settle = () => { const n = U.uNight.value; m.visible = n > .05; m.material.opacity = n; m.material.color.setScalar(n); }); return m;
}
// a flat piece of a wall at depth d, and a piece of a round column on the point c
export const sheetOn = (f, u0, z0, u1, z1, d) => (a, b) => f(u0 + (u1 - u0) * a, z0 + (z1 - z0) * b, d);
export const round = (c, r, z0, z1, turn = 0, part = 1) => (a, b) => { const t = turn + a * part * Math.PI * 2, R = typeof r === 'function' ? r(b) : r; return [c[0] + Math.cos(t) * R, c[1] + Math.sin(t) * R, z0 + (z1 - z0) * b]; };
