// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The front garden of Killarney Manor: the path from Point Grey Road between two gate posts, the wall of granite along the street, beds beside the path,
// two evergreen magnolias beside the door. The shrubs stand in cities/vancouver/greenery.json.
// Source: path, posts, wall and trees measured in photos of the front (see killarney-parts.js).
// Estimated: the wall beyond about eight metres from the gate.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { P, make, on, pt, rnd } from './killarney-parts.js';
import { FEET } from './killarney-entrance.js';
import { words } from './hotels-parts.js';

const stone = { c: '#6f6e69', r: .95, finish: FINISH.rubble }, coping = { c: '#76756e', r: .95, finish: FINISH.rough }, path = { c: '#5f5b53', r: .95, finish: FINISH.pebble }, soil = { c: '#3a2e24', r: 1 }, slope = { c: '#77756d', r: .95 }, paint = { c: '#cfcfcb', r: .8 }, letter = { c: '#d6d6d2', r: .7 };
const EAST = 1.6, WEST = -1.33, FRONT = 47.98, BACK = 47.58, TOP = 10.41, POSTS = [[1.6, 2.55, 'KILLARNEY'], [-2.25, -1.33, '2890']], RUNS = [[2.55, 29.3], [-28.75, -2.25]];      // the two posts with their names, the wall on both sides of them
const TREES = [[5.6, 25.4, 6, 2.1, 36, 1.4], [-5.2, 24.9, 5.8, 2.1, 36, 1.4], [12.2, 34.6, 4.6, 2, 29, 0], [-10.4, 34.4, 6.4, 2.6, 29, 0]];      // u, v, height, crown, species, how deep its foot is sunk so that the leaves begin near the ground: two evergreen magnolias beside the door, two maples before the wings

const bow = (u) => 47.78 + .32 * (1 - ((u - (EAST + WEST) / 2) / ((EAST - WEST) / 2)) ** 2), N = 6, across = (v, z, more = 0) => Array.from({ length: N + 1 }, (_, i) => { const u = EAST + (WEST - EAST) * i / N; return [...pt(u, (typeof v === 'function' ? v(u) : v) + more), z]; });
export const LINE = [46, 43.5, 41, 38.5, 36, 33.5, 31, 28.5, 26, 24.4];      // v of the cross-sections of the path

// one wall or post after the other: rubble below, a coping of long rough stones, and pyramids with the names on the posts
function street(F) {
  for (const [a, b] of RUNS) {
    F.prism(on([[a, BACK], [b, BACK], [b, FRONT], [a, FRONT]]), 8.4, TOP - .3, stone); const n = F.far ? 1 : Math.round((b - a) / 1.9); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n + (i ? .008 : 0), q = a + (b - a) * (i + 1) / n - (i < n - 1 ? .008 : 0), k = F.far ? 0 : rnd(i, a * 10) * .025; F.prism(on([[p, BACK - .07], [q, BACK - .07], [q, FRONT + .07 + k], [p, FRONT + .07 + k]]), TOP - .3, TOP - k, coping, coping, true); }
  }
  for (const [a, b, name] of POSTS) {
    const m = (a + b) / 2, h = (b - a) / 2, c = (FRONT + BACK) / 2 - .02, box = (r) => on([[m - r, c - r], [m + r, c - r], [m + r, c + r], [m - r, c + r]]), low = box(h - .02), cap = box(h + .04), tip = [...pt(m, c), 10.9]; F.prism(low, 8.4, 10.33, stone); F.prism(cap, 10.33, 10.62, coping, coping, true); cap.forEach((p, i) => F.tri([...p, 10.62], [...cap[(i + 1) % 4], 10.62], tip, slope));
    if (F.far) continue; const f = P.wall([b + .04, c + h + .04], [a - .04, c + h + .04]); F.fine(() => words(F, f, name, f.l / 2, 10.42, .13, .012, letter));
  }
}
export function base(s) {
  // the path: up one white step from the sidewalk, between the posts, to the steps at the door
  const rows = [across(bow, 9.29), ...LINE.map((v) => across(v, null))]; s.run(rows, path); const last = rows.at(-1), feet = [];
  for (const q of FEET) { const u = q[0]; if (u <= EAST + .4 && u >= WEST - .6) feet.push([...pt(...q), null]); } s.ground([...last, ...feet.reverse()], path);
  for (const u of [EAST, WEST]) { const a = pt(u, 47.9), b = pt(u, LINE[0]), z = s.height(b); s.panel([...a, 8.9], [...b, z - .3], [...b, z], [...a, 9.29], coping); }      // the side of the path where it rises to the step
  const foot = across(bow, 9.1, .24), top = across(bow, 9.29); for (let i = 0; i < N; i++) s.steps(foot[i], foot[i + 1], top[i], top[i + 1], paint, { rise: .2 }); s.run([[...across(49.3, null)], foot], path);
  for (const [a, b] of [[EAST, 3.7], [-3.6, WEST]]) s.run(LINE.slice(0, 7).map((v) => [[...pt(b, v), null], [...pt(a, v), null]]), soil);
  for (const [a, b] of RUNS) s.solid(on([[a, BACK], [b, BACK], [b, FRONT], [a, FRONT]]), TOP); for (const [a, b] of POSTS) s.solid(on([[a, BACK - .25], [b, BACK - .25], [b, FRONT + .2], [a, FRONT + .2]]), 10.8);
  for (const [u, v, h, r, k, sunk] of TREES) s.tree(...pt(u, v), h, r, k << 8, s.height(pt(u, v)) - sunk);
}
export const parts = [make([...pt(0, 38), 11], 32, street)];
