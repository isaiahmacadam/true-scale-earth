// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the lower walk of the convention centre meets the seawall of Coal Harbour: the platform at the end of the ramp, and the slope
// of dark broken rock below the wall. Then the long seats between the seawall and its bike path. Outlines and heights: federal
// LiDAR 2016. Rock, wood and concrete of the seats: photos of 2022 to 2026. Guess: single stones, what grows behind the seats.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { R } from './convention-centre-bank.js';
import { edge, lowgrass, wall } from './convention-centre-finishes.js';

const rock = { c: '#514f4c', r: .97, finish: FINISH.crag }, N = null;
// the corner of the platform on the water side, and where it meets the wall of the seawall
export const CORNER = [151, 595.6, 3.42], MEETS = [150.3, 588.85, N];
// foot of the wall, 1.1 m above the water, and the line where the rock ends below it, from west to east
const FOOT = [[112, 590.2], [120, 588.8], [126, 587.7], [132, 587], [143, 586.7], [150.2, 588.6], [150.9, 595.7], [155, 595.5], [164.5, 597], [172, 600.2]];
const REACH = [[111, 597.5], [120, 597.5], [128, 596.8], [135, 596], [143, 596], [146.5, 598.5], [149, 601.5], [156, 602.5], [165, 602.8], [172, 602.5]], HIGH = [.9, 1.1, 1.1, 1.1, 1.05, .8, .5, .5, .45, .1], LOW = -.9;
const mix = (a, b, t) => a + (b - a) * t, some = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

export function shore(s, slab) {
  s.ground([MEETS, [157, 591, 3.42], [155, 595.3, 3.42], CORNER], slab);
  // the wall of the seawall with its parapet runs on to the platform: its mapped part ends 11 m short of it
  s.coping([[139.8, 586.5, N], [143, 586.6, N], [150.35, 588.95, N]], .6, .5, wall, { sink: 5.6 });
  const row = (i, t) => { const a = FOOT[i], b = REACH[i]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(HIGH[i], LOW, t ** .85)]; }, at = (u, t) => { const i = Math.min(FOOT.length - 2, Math.floor(u)), a = row(i, t), b = row(i + 1, t); return a.map((v, k) => mix(v, b[k], u - i)); };
  s.run(FOOT.map((_, i) => [0, .35, .7, 1].map((t) => row(i, t))), rock);
  // broken stones of 40 to 110 cm, no two alike, sunk a third into the slope
  let id = 0; for (let i = 0; i < FOOT.length - 1; i++) { const L = Math.hypot(FOOT[i + 1][0] - FOOT[i][0], FOOT[i + 1][1] - FOOT[i][1]) / 2 + Math.hypot(REACH[i + 1][0] - REACH[i][0], REACH[i + 1][1] - REACH[i][1]) / 2, W = Math.hypot(REACH[i][0] - FOOT[i][0], REACH[i][1] - FOOT[i][1]), n = Math.round(L * W * 1.9);
    for (let k = 0; k < n; k++) {
      id++; const [x, y, z] = at(i + (k + some(id, 1)) / n, .04 + .86 * some(id, 2)), r = .24 + .34 * some(id, 3) ** 2, g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const q = 1 + .5 * (some(Math.round(p.getX(v) * 9) + Math.round(p.getY(v) * 9) * 7 + Math.round(p.getZ(v) * 9) * 49, id) - .5); p.setXYZ(v, p.getX(v) * q, p.getY(v) * q, p.getZ(v) * q); }
      g.scale(r * (1 + .5 * some(id, 4)), r * (.6 + .3 * some(id, 5)), r); g.computeVertexNormals(); s.kit.add(g, rock, x, z + r * .18, -y, (some(id, 6) - .5) * .9, some(id, 7) * 6.28, (some(id, 8) - .5) * .9);
    } }
}

// Seats of cast concrete with dark wood, facing the harbour: from p, v to p, v (see R), and how deep the block is. The deep ones
// carry a strip of planting behind the back.
const SEATS = [[2, 32.6, 17.2, 27.4, 2.2], [20, 28.1, 26.2, 26.4, .95], [28.6, 25.5, 43.6, 22.8, 2.2], [48.2, 23.2, 51.8, 23.1, .95], [55.8, 22.2, 70.4, 22.3, 2], [73, 22.6, 80.4, 23.3, .95], [83, 23.6, 91, 24, 2], [92.5, 24.3, 101, 25.6, 2]];
const plank = { c: '#4a403b', r: .75 }, iron = { c: '#2a2d2f', r: .5, m: .4 };
export function seats(s) {
  for (const [p, v, q, w, deep] of SEATS) {
    const a = R(p, v), b = R(q, w), L = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-c[1], c[0]], turn = Math.atan2(c[1], c[0]), N_ = Math.max(1, Math.round(L / 5)), at = (d, o) => [a[0] + c[0] * d + n[0] * o, a[1] + c[1] * d + n[1] * o], half = deep / 2;
    // the blocks step down with the walk, 5 m long each, and one wooden seat with a slatted back stands on every block
    for (let k = 0; k < N_; k++) {
      const l = L / N_, d = (k + .5) * l, m = at(d, 0), z = Math.min(s.land.at(...at(k * l + .1, 0)) ?? 9, s.land.at(...at((k + 1) * l - .1, 0)) ?? 9), top = z + .5; s.box(...m, z - .25, l - .02, deep, .75, edge, turn);
      const back = half - .62; for (let j = 0; j < 4; j++) s.box(...at(d, half - .1 - j * .13), top, l - .5, .115, .05, plank, turn);
      const lean = (u, h, e) => { const [x, y] = at(d + u, back - e); return [x, y, top + h]; }; for (let u = -l / 2 + .33; u < l / 2 - .3; u += .15) s.panel(lean(u - .065, .06, 0), lean(u + .065, .06, 0), lean(u + .065, .56, .14), lean(u - .065, .56, .14), plank); s.panel(lean(-l / 2 + .25, .56, .11), lean(l / 2 - .25, .56, .11), lean(l / 2 - .25, .56, .19), lean(-l / 2 + .25, .56, .19), plank);
      for (const u of [-l / 2 + .4, 0, l / 2 - .4]) s.rod(lean(u, 0, .05), lean(u, .54, .19), .025, iron, 4);
      if (deep > 1.5) { const g = (u, e) => [...at(d + u, e), top + .02]; s.raw([g(-l / 2 + .15, -half + .15), g(l / 2 - .15, -half + .15), g(l / 2 - .15, back - .3), g(-l / 2 + .15, -half + .15), g(l / 2 - .15, back - .3), g(-l / 2 + .15, back - .3)].flatMap(([x, y, h]) => [x, h, -y]), lowgrass); const t = [[-l / 2 + .2, -half + .2], [l / 2 - .2, -half + .2], [l / 2 - .2, back - .35], [-l / 2 + .2, back - .35]].map(([u, e]) => g(u, e)); s.wild.push([t[0], t[1], t[2], lowgrass.c, .4], [t[0], t[2], t[3], lowgrass.c, .4]); }
    }
    s.solid([at(0, half), at(L, half), at(L, -half), at(0, -half)], (s.land.at(...at(L / 2, 0)) ?? 6) + 1.05);
  }
  // the white line along the bike path
  s.overlay([[4, 28.4], [12, 25.6], [20, 23.6], [30, 21.9], [40, 20.2], [50, 19.1], [60, 18.75], [70, 18.7], [82, 19.2]].map(([p, v]) => R(p, v).slice(0, 2)), .1, { c: '#d9d8d2', r: .8 });
}
