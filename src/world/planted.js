// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Garden plants that hand-made places set themselves, at a spot and a height of their own: windmill palms and round shrubs.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';

const leaf = [{ c: '#3e5c2f', r: .9 }, { c: '#54703a', r: .9 }, { c: '#6d7a45', r: .9 }], bark = { c: '#6b5a45', r: 1 };
// a windmill palm: a hairy trunk and a round head of folded fans
export function palm(s, x, y, z, h, id) {
  const lean = .12 * Math.sin(id * 2.4), c = [x + lean, y - lean, z + h]; s.rod([x, y, z - .1], c, .13, bark, 7); s.walls.push(x - .1, y, x + .1, y, z + h);
  for (let i = 0; i < 26; i++) { const a = i * 2.39996 + id, t = i / 25, up = 1.15 - t * 1.75, l = .75, d = [Math.cos(a) * Math.cos(up), Math.sin(a) * Math.cos(up), Math.sin(up)], m = [c[0] + d[0] * l, c[1] + d[1] * l, c[2] + d[2] * l], w = [-Math.sin(a), Math.cos(a), 0], g = leaf[i % 3 === 0 ? 1 : 0]; s.rod(c, m, .012, g, 3, true);
    for (let k = 0; k < 9; k++) { const b = (k - 4) * .3, e = (o, r, y) => [0, 1, 2].map((j) => m[j] + (d[j] * Math.cos(o) + w[j] * Math.sin(o)) * r + (j === 2 ? y : 0)); s.raw([m, e(b - .15, .5, .03), e(b, .78, -.16), m, e(b, .78, -.16), e(b + .15, .5, .03)].flatMap(([x, y, z]) => [x, z, -y]), g); } }
}
// a round shrub of a few lumps
export function bush(s, x, y, z, r, id) { for (let i = 0; i < 4; i++) { const k = Math.abs(Math.sin(id * 7.3 + i * 3.1)), a = i * 1.7 + id, d = i ? r * .5 : 0, q = i ? .5 + k * .2 : .75; s.kit.add(new THREE.IcosahedronGeometry(1, 1).scale(r * q, r * q * (.7 + k * .5), r * q), leaf[(id + i) % 3], x + Math.cos(a) * d, z + r * (.3 + k * .25), -y + Math.sin(a) * d, k, k * 6, 0); } }
