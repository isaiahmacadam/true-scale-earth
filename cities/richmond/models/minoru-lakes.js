// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Minoru Lakes in Minoru Park: the four wooden boardwalks over the water, and the boulders along the east shore. 3D made with: Claude Opus 5.6
// The middle line of every boardwalk and the shore: OpenStreetMap by way of Overture Maps, release 2026-12-16. Heights: the ground at
// both ends, from the provincial laser scan of 2024.
// From a photo on Wikimedia Commons by EHuang55, 2023-06-24, https://commons.wikimedia.org/wiki/File:Minoru_Park_Richmond.jpg: grey
// planks between low beams on dark piles, a wider platform with red chairs, a row of round pale boulders at the water. The older photo
// by Wpcpey, 2018-07-21, https://commons.wikimedia.org/wiki/File:Minoru_Park_Pond_201807.jpg, shows the shore before it was rebuilt.
// Guesses: all colours, how wide the boardwalks are, how many piles there are, where each boulder lies, which platform has the chairs.
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { every, mix } from '../../../src/world/station.js';

export const at = { x: -412, y: 296, radius: 72 };

const beam = { c: '#8f8371', r: .9 }, pile = { c: '#5a5147', r: .95 }, red = { c: '#a83b2e', r: .7 }, stones = ['#8f8e89', '#9d9a92', '#7c7b77', '#a8a399'].map((c) => ({ c, r: .95 }));
const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
// every boardwalk as corners of its middle line, with the height of the planks
const WALKS = [
  { w: 3.4, line: [[-431.9, 262.4, .78], [-431.8, 253.1, .95], [-432.7, 243.3, 1.24], [-434.9, 235.3, 1.4], [-435.6, 233.4, 1.46]] },
  { w: 4.4, line: [[-400.6, 306.1, 1.42], [-412.9, 306, 1.42]] }, { w: 4.4, line: [[-411.6, 302.7, 1.415], [-429.6, 302.5, 1.36]] },
  { w: 3.4, line: [[-398, 353.7, 1.26], [-417.4, 352.6, 1.42], [-424.9, 350.4, 1.45]] },
  { w: 3.4, line: [[-388.6, 244.4, 1.35], [-396.6, 238.6, 1.35]] },
];

export function build(s) { for (const w of WALKS) boardwalk(s, w); chairs(s); boulders(s); }

function boardwalk(s, { w, line }) {
  // where the line bends, both pieces meet on the same slanting edge
  const n = line.length, dir = (i) => { const a = line[Math.max(0, i)], b = line[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const side = line.map((p, i) => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(n - 2, i)), t = [a[0] + b[0], a[1] + b[1]], L = Math.hypot(...t), k = w / 2 / Math.max(.6, (t[0] * a[0] + t[1] * a[1]) / L); return [1, -1].map((e) => [p[0] - t[1] / L * k * e, p[1] + t[0] / L * k * e, p[2]]); });
  for (let i = 0; i < n - 1; i++) {
    const [l0, r0] = side[i], [l1, r1] = side[i + 1], a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = dir(i), run = Math.atan2(d[0], -d[1]), planks = { c: '#a39a8c', r: .9, finish: FINISH.strips, run: ((run % Math.PI) + Math.PI) % Math.PI };
    s.slab([r0, r1, l1, l0], .16, { top: planks, edge: beam, under: pile }); const g = (b[2] - a[2]) / L, sx = d[0] * g, sy = d[1] * g; s.floors.push({ poly: [r0, r1, l1, l0].map(([x, y]) => [x, y]), z: Math.max(a[2], b[2]), slope: [sx, sy, a[2] - sx * a[0] - sy * a[1]] });
    // a low beam along either edge, and piles with a cross beam every three metres
    for (const [p, q, e] of [[l0, l1, -1], [r0, r1, 1]]) { const o = ([x, y, z], h) => [x + d[1] * -e * .1, y + d[0] * e * .1, z + h]; s.slab(e > 0 ? [o(p, .2), o(q, .2), [q[0], q[1], q[2] + .2], [p[0], p[1], p[2] + .2]].map((v, k, l) => l[k]).reverse() : [o(p, .2), o(q, .2), [q[0], q[1], q[2] + .2], [p[0], p[1], p[2] + .2]], .2, { top: beam }); }
    for (const t of every(.8, L - .8, 3)) { const x = a[0] + d[0] * t, y = a[1] + d[1] * t, z = mix(a[2], b[2], t / L); s.box(x, y, z - .42, .2, w - .1, .27, pile, Math.atan2(d[1], d[0])); for (const e of [-1, 1]) { const u = e * (w / 2 - .3); s.rod([x - d[1] * u, y + d[0] * u, z - 1.9], [x - d[1] * u, y + d[0] * u, z - .4], .13, pile, 7); } }
  }
}
// four chairs side by side at the edge of the wide platform, looking over the south lake
function chairs(s) {
  for (let i = 0; i < 4; i++) { const x = -424.6 + i * 1.15, y = 301.6, z = 1.39; s.box(x, y, z + .4, .6, .55, .05, red); s.slab([[x - .3, y + .2, z + .45], [x + .3, y + .2, z + .45], [x + .3, y + .42, z + 1.0], [x - .3, y + .42, z + 1.0]], .04, { top: red }); for (const e of [-.29, .29]) { s.box(x + e, y, z + .62, .06, .62, .04, red); s.box(x + e, y - .26, z, .05, .05, .62, red); s.box(x + e, y + .28, z, .05, .05, .7, red); } }
}
const SHORE = [[[-402, 268], [-402.1, 290.8], [-402.4, 300.9]], [[-402.8, 309.2], [-404.5, 321], [-404.6, 335.1], [-401.4, 347.5]]];
function boulders(s) {
  let k = 0; for (const line of SHORE) for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = .3; t < L; t += .55 + rnd(k, 3) ** 2 * 1.3, k++) {
    const r = .26 + rnd(k, 1) ** 2 * .42, x = mix(a[0], b[0], t / L) - .15 - rnd(k, 2) * .75, y = mix(a[1], b[1], t / L), z = Math.max(.3, s.terrain.ground(x, y)), g = new THREE.IcosahedronGeometry(1, 1).scale(r * (1 + rnd(k, 4) * .45), r * (.62 + rnd(k, 5) * .25), r); s.kit.take(g, stones[Math.floor(rnd(k, 6) * 4)], x, Math.min(1.25, z + r * .3), -y, (rnd(k, 7) - .5) * .5, rnd(k, 8) * 6.28, (rnd(k, 9) - .5) * .5); } }
}
