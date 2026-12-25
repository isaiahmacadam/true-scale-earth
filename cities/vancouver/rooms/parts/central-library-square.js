// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground in front of both ends of the library's passage. At Robson Street a terrace of brick rises gently to the passage, and curved steps
// lead from it down to a round square. At Georgia Street the paving runs level up to the glass.
// Measured (2016 laser scan): the curve of the steps, their upper and lower edge, every height. From photos: steps of pale stone with thin
// handrails, lanterns on posts along them. Estimated: how many rails and posts, and where exactly they stand.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { FIRST, FLOOR, FOOT, IN, PORTALS, RING, arc, oval } from './central-library-plan.js';

const brick = { c: '#a98f7d', r: .88, finish: FINISH.herring }, step = { c: '#a99f92', r: .9, finish: FINISH.sandstone }, rail = { c: '#2b3233', r: .45, m: .4 }, wall = { c: '#ad937c', r: .92, finish: FINISH.sandstone };
const C = [321.2, -595.4], at = (deg, r) => [C[0] + Math.cos(deg * Math.PI / 180) * r, C[1] + Math.sin(deg * Math.PI / 180) * r];
// the steps from the curved wall to where they run out in the sidewalk of Homer Street: [degrees, r and height of the lower edge, of the upper edge]
const STEPS = [[13, 20, 23.14, 25.9, 25.6], [20, 22.1, 23.38, 27, 25.52], [30, 23.3, 23.46, 28, 25.5], [40, 24.4, 23.55, 28.6, 25.42], [50, 25.3, 23.66, 28.9, 25.3], [60, 26, 23.8, 29, 25.14], [70, 26.4, 23.88, 28.6, 24.96], [80, 26.6, 23.97, 28.1, 24.68], [88, 26.7, 24.03, 27.4, 24.4]];
const slope = (x) => 25.6 + Math.max(0, Math.min(1, (x - 344) / 34)) * (FLOOR - 25.6);

export function square(s, F, post) {
  const top = STEPS.map(([a, , , r, z]) => [...at(a, r), z]), foot = STEPS.map(([a, r, z]) => [...at(a, r), z]), last = RING.length - 1;
  // the terrace: from the steps, along the oval wall, to the passage, and back along the curved wall
  const oval_ = []; for (let i = 21; i <= last; i++) { const p = oval(RING[i], .05); oval_.push([...p, slope(p[0])]); } const curve = []; for (let i = FIRST; i > .5; i--) { const p = arc(IN - .05, i); curve.push([...p, slope(p[0])]); }
  const door = PORTALS[0].map((p) => [...p, FLOOR]); s.ground([...top, ...oval_, ...door, ...curve.slice(1)], brick);
  // the steps, and the rim of the round square below them
  for (let i = 1; i < STEPS.length; i++) s.steps(foot[i - 1], foot[i], top[i - 1], top[i], step, { rise: .165 });
  s.ground([...STEPS.map(([a]) => at(a, 15)), ...[...foot].reverse()], brick);      // in one piece: laid from step to step it had a fold along every seam
  { const [a, b] = [foot[0], top[0]]; s.coping([[a[0], a[1], b[2] - .2], b], .35, .5, wall, { sink: 3 }); }
  for (const deg of [18, 32, 46, 60]) { const k = STEPS.findIndex((q) => q[0] > deg), [p, q] = [STEPS[k - 1], STEPS[k]], t = (deg - p[0]) / (q[0] - p[0]), m = p.map((v, j) => v + (q[j] - v) * t), a = [...at(deg, m[1] - .35), m[2]], b = [...at(deg, m[3] + .3), m[4]], up = (e, h) => [e[0], e[1], e[2] + h]; for (const o of [-.5, .5]) { const e = at(deg + 90, .3), d = [(e[0] - C[0]) * o, (e[1] - C[1]) * o], [x, y] = [a, b].map((v) => [v[0] + d[0], v[1] + d[1], v[2]]); s.rod(up(x, .9), up(y, .9), .022, rail, 6).rod(x, up(x, .9), .02, rail, 5).rod(y, up(y, .9), .02, rail, 5); } }
  for (const deg of [25, 39, 53, 67]) { const k = STEPS.findIndex((q) => q[0] > deg), q = STEPS[k], p = at(deg, 23 - (deg < 30 ? 1.5 : 0)); post(...p, q[2] - .02); }
  // the apron at Georgia Street
  const [a, b] = PORTALS[1], by = (i, d) => oval(RING[i], d); s.ground([[...a, FLOOR], [...b, FLOOR], [...by(1, .05), FOOT[1]], [...by(2, .05), FOOT[2]], by(2, 2.4), [438.6, -524]], brick);
  // and a band of brick round the rest of the library, from the foot of the columns to the sidewalk
  for (let i = 2; i < 20; i++) s.ground([[...by(i, .05), FOOT[i]], [...by(i + 1, .05), FOOT[i + 1]], by(i + 1, 2.4), by(i, 2.4)], brick);
}
