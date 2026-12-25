// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The entrance to Granville Island on Anderson Street, on the ground: the sidewalk on the right between the road and the columns of
// the bridge, planted soil on the left, lawn with a low timber edge below the willows on the right, and yellow posts where the path
// crosses. The plants themselves are in ../../greenery.json, the bridge in ../granville-bridge.js.
// Source: photo of 2010 by Geoff Peters, https://commons.wikimedia.org/wiki/File:Granville_Island_Sign_(4720461608).jpg. The edge of the
// road is the map's, four lanes wide (../../lanes.json). How deep the beds are is read from the photo and the laser scan of 2018, by eye. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';

// t runs along the bridge from downtown to the south-west, o across it, as in granville-bridge.js
const at = (t, o) => [-728.081 - .70408 * t + .71012 * o, -1177.93 - .71012 * t - .70408 * o], line = (...l) => l.map((p) => at(...p));
const paving = { c: '#8f8a81', r: .92, finish: FINISH.slabs }, soil = { c: '#3d3526', r: 1 }, lawn = { c: '#4d6b30', r: 1, finish: FINISH.meadow }, timber = { c: '#6e5a43', r: .95, finish: FINISH.boards }, yellow = { c: '#dba023', r: .6 };
const left = (t) => -7.56 + .04 * (t - 570.67), right = (t) => 5.18 + .04 * (t - 570.33);      // the edges of the road
const WIDE = 3.36, WALKS = [[580.4, 627.6], [630.1, 663]];      // the sidewalk: from the first column to the path that crosses, and on towards the corner
export const walks = WALKS.map(([a, b]) => line([a, right(a)], [b, right(b)], [b, right(b) + WIDE], [a, right(a) + WIDE]));

// Laid a little above the mapped ground, in squares small enough to follow it. a, b: from where to where along the bridge; from, to: its two edges
const LIFT = .04, STEP = 1.4;
function lay(s, a, b, from, to, style) {
  const n = Math.ceil((b - a) / STEP), m = Math.ceil((to(a) - from(a)) / STEP), p = (i, j) => { const t = a + (b - a) * i / n, q = at(t, from(t) + (to(t) - from(t)) * j / m); return [...q, s.height(q) + LIFT]; };
  s.run(Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => p(i, j))), style);
}

export function entrance(s) {
  for (const [a, b] of WALKS) lay(s, a, b, (t) => right(t) + .02, (t) => right(t) + WIDE, paving);
  for (const [a, b, deep] of [[590.4, 608.2, 3.2], [612.9, 626.3, 4.2], [635.9, 654.4, 5.3]]) lay(s, a, b, (t) => left(t) - deep - .8, (t) => left(t) - .02, soil);
  for (const [a, b, deep] of [[590, 608.4, 4.6], [612.8, 626.9, 9.3], [636, 654.4, 4.3]]) { const front = (t) => right(t) + WIDE; lay(s, a, b, front, (t) => front(t) + deep, lawn); s.coping(line([a, front(a) + .12], [b, front(b) + .12]), .26, .2, timber); }
  for (const o of [right(630.6) + .55, right(630.6) + 1.5]) { const [x, y] = at(630.9, o), z = s.height([x, y]); s.rod([x, y, z - .1], [x, y, z + .95], .085, yellow, 9); s.solid([[x - .09, y - .09], [x + .09, y - .09], [x + .09, y + .09], [x - .09, y + .09]], z + .95); }
}
