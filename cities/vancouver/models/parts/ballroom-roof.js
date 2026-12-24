// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ballroom at 868 Granville Street behind its front: flat roofs, the raised roof over the dance floor with its fan house, side walls, the wall on the lane.
// Measured: outline, all roof heights and the raised part, from the laser scan of 2016.
// Estimated: everything on the wall towards the lane, which no open photo shows: plain painted brick with two doors, two gates and rain pipes.
// Source: the laser scan of 2016 and the City's building outlines, see docs/OLD-BUILDINGS.md.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { BASE, EAST, NO, REAR, WEST, back, iron, left, make, pt, render, right, shade, tar } from './ballroom-parts.js';

const grey = { c: '#8c8f8f', r: .7 }, metal = { c: '#9a9fa0', r: .5, m: .3 }, pale = { c: '#b9b2a2', r: .85, finish: FINISH.painted }, STEP = -15.7, lane = back(REAR), box = (F, a, b, c, d, z0, z1, st, top = st) => F.prism([[a, c], [b, c], [b, d], [a, d]].map(([x, y]) => pt(x, y)), BASE + z0, BASE + z1, st, top);
const A = [14.1, 12.85], B = [13.65, 12.95], at = ([p, q], d) => p + (q - p) * (d + .4) / (REAR + .4);
function draw(F, s) {
  const q = (x0, x1, h) => F.quad([...pt(x0, -.3), BASE + h[0]], [...pt(x1, -.3), BASE + h[0]], [...pt(x1, REAR), BASE + at(h, REAR)], [...pt(x0, REAR), BASE + at(h, REAR)], tar); q(WEST, STEP, A); q(STEP, EAST, B); const w = right(STEP), e = right(EAST), l = left(WEST), g = Math.min(s.height(pt(WEST, REAR)), s.height(pt(EAST, REAR))) - BASE - .5;
  F.quad(w(.4, B[0]), w(-REAR, B[1]), w(-REAR, Math.max(A[1], B[1])), w(.4, A[0]), grey); const E = .22; F.quad(e(0, g), e(-REAR, g), e(-REAR, B[1] + E), e(0, B[0] + E), render).quad(l(REAR, g), l(0, g), l(0, A[0] + E), l(REAR, A[1] + E), render); F.rect(lane, -EAST, g, -STEP, B[1] + E, 0, render).rect(lane, -STEP, g, -WEST, A[1] + E, 0, render);
  // a low edge round the roof
  F.quad(left(EAST - .3)(REAR, B[1]), left(EAST - .3)(-.4, B[0]), left(EAST - .3)(-.4, B[0] + E), left(EAST - .3)(REAR, B[1] + E), grey).quad(right(WEST + .3)(.4, A[0]), right(WEST + .3)(-REAR, A[1]), right(WEST + .3)(-REAR, A[1] + E), right(WEST + .3)(.4, A[0] + E), grey); for (const [x, h] of [[EAST - .3, B], [WEST, A]]) F.quad([...pt(x, -.4), BASE + h[0] + E], [...pt(x + .3, -.4), BASE + h[0] + E], [...pt(x + .3, REAR), BASE + h[1] + E], [...pt(x, REAR), BASE + h[1] + E], shade);
  for (const [a, b, h] of [[STEP, EAST, B[1]], [WEST, STEP, A[1]]]) F.block(back(REAR + .3), -b, h - .1, -a, h + E, 0, .3, shade, { back: true });
  box(F, -7.8, 7, -25, -14.5, 12.9, 14.5, grey, tar); box(F, -4, -.8, -17, -14.51, 14.45, 17.1, grey, metal); { const x = EAST + .02; box(F, x, x + 1.75, -10.5, -.4, g, 15.6, pale, tar); }      // the hotel beside it begins further along on the map, its wall is drawn to the ballroom here
  if (F.far) return;
  F.fine(() => {
    const slats = back(-17); for (let i = 0; i < 9; i++) F.block(slats, 1.15, 14.9 + i * .22, 3.65, 14.97 + i * .22, 0, .07, metal, NO); for (const [x, d, r, h] of [[9.5, -9, .16, .9], [12, -20, .22, .7], [-11, -12, .16, 1], [-10, -28, .22, .8], [3, -30, .16, .9], [16, -28, .18, .8]]) { const z = at(B, d); F.s.rod([...pt(x, d), BASE + z], [...pt(x, d), BASE + z + h], r, metal, 8); F.s.rod([...pt(x, d), BASE + z + h], [...pt(x, d), BASE + z + h + .12], r * 1.6, metal, 8); }
    box(F, 9.6, 11.4, -15.4, -13.8, 13.3, 14.5, metal); box(F, 14, 16.6, -14, -12.2, 13.3, 14.7, metal); const land = (x) => s.height(pt(x, REAR - .3)) - BASE;
    for (const [x, w2, h, st] of [[-14, .55, 2.1, iron], [-9.5, 1.6, 2.9, grey], [4, .55, 2.1, iron], [12.5, 1.5, 2.8, grey]]) { const z = land(-x) + .05; F.block(lane, x - w2 - .1, z - .3, x + w2 + .1, z + h + .12, 0, .05, shade, NO).rect(lane, x - w2, z, x + w2, z + h, .06, st); } for (const x of [-18, -2, 8, 18]) F.s.rod(lane(x, land(-x)), lane(x, 12.6), .06, metal, 6);
  });
}
export const base = (s) => { s.solid([[WEST, REAR], [EAST, REAR], [EAST, -.35], [WEST, -.35]].map((p) => pt(...p)), BASE + 13.6); const p = lane(4, 3.4, .35); s.lamp(p[0], p[1], p[2], 2.6, { reach: 6, power: .4, glow: false }); };
export const parts = [make([...pt(0, -18), 36], 30, draw)];
