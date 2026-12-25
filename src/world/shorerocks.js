// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Rock at the foot of a quay that a hand-made model builds: the same worn boulders with the same wet, weedy stone as on the map's own
// shores (edges.js, grain.js), and the slope they lie on. Drawn as copies, so it is never ground: the map keeps its wall behind them.
// Source: own design. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { shoreStone } from './edges.js';
import { TONES } from './grain.js';
import { Kit } from './kit.js';

const NEAR = 45, FINE = 150, some = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };      // m, up to here a large stone has its fine shape, further off the plain one; and how many of a slope count as large
const tone = (n, pale) => `#${new THREE.Color(...TONES[Math.floor(some(n) * TONES.length)].slice(0, 3).map((v) => Math.min(1, v * .78 * pale))).getHexString()}`;

// list: [x, y, z of the slope there, length in metres], of which a quarter lies in the slope
// `pale`: how light the stone is, 1 as on the city's shores
// The largest are fine up close. The others, half a metre and less, are plain from the start: 800 fine ones were as heavy as a whole landmark.
export function shoreRocks(s, list, pale = 1) {
  const large = [...list].sort((p, q) => q[3] - p[3]), small = large.splice(FINE);
  [large, small.filter((_, i) => i % 2), small.filter((_, i) => i % 2 < 1)].forEach((l, k) => {      // each is an order for the graphics card, and turned and stretched one shape looks like many
    if (!l.length) return; const seed = [3, 12, 33][k], made = s.instances(shoreStone(seed, k ? 1 : 2), l.map(([x, y, z, d], i) => ({ x, y, z, a: some(i + k * 700) * 6.283, s: [d * (.85 + .3 * some(i + 11)), d * (.62 + .36 * some(i + 23)), d * (.85 + .3 * some(i + 37))], tone: tone(i * 3 + k, pale) })), { stone: true });
    if (!k) made.simpler(shoreStone(seed, 1), [0, 1].map((q) => l.reduce((n, p) => n + p[q], 0) / l.length), NEAR);
  });
}

// The slope below them. at(u, t): a point, u from 0 to 1 along the wall and t from its foot down into the water; n, m: squares each way
export function shoreSlope(s, at, n, m) {
  const pos = [], idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, y, z] = at(i / n, j / m), q = j && j < m ? (some(i * 7.3 + j * 131) - .5) * .28 : 0; pos.push(x + q, z + q, -y + q * .7); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(...((i + j) % 2 ? [a, c, b, b, c, d] : [a, c, d, a, d, b])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY((m >> 1) * (n + 1) + (n >> 1)) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
  const k = new Kit(); k.add(g, { c: '#45433f', r: .97, paint: 1 }); s.instances(k.build(), [{ x: 0, y: 0, z: 0 }], { stone: true });
}
