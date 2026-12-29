// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The stair hall of Killarney Manor, seen through the tall window over the door: landings with white iron railings, red carpet, six lamps under the ceiling.
// Source: what the photo by night shows through the window (see killarney-parts.js): the landings, the lyres in their railings, the lamps, one flight on the right.
// Estimated: how deep the hall is and how its flights run. Nobody can go in.
// 3D made with: Claude Opus 5.6
import { lathe } from '../../../../src/world/classical.js';
import { DOOR, LANDING as L, NO, P, SILL, STEP, iron, on, pt, rod, trim } from './killarney-parts.js';
import { lyre } from './killarney-walls.js';

const cream = { c: '#8a6433', r: .9, glow: 1 }, side = { ...cream, glow: .62 }, low = { ...cream, glow: .38 }, carpet = { c: '#4a1a1d', r: .95, glow: .12 }, floor = { c: '#6b4a2c', r: .7, glow: .4 }, leaf = { c: '#7a5b34', r: .8, glow: .6 };
export const bulb = { c: '#ffd9a0', r: .4, glow: 1.5 };
// What one sees through it: landings right behind the panes, white iron railings with lyres, a flight with a red runner, six lamps under the ceiling
const V0 = 13.6, V1 = DOOR - .26, W = 2.45, STOREYS = [13.55, 16.3, 19.05], LANDINGS = [SILL, SILL + 2 * STEP + .03, SILL + 4 * STEP + .3];
export function hall(F) {
  if (F.far) return; const box = (u0, v0, u1, v1, z0, z1, st, top = st) => F.prism(on([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), z0, z1, st, top, true);
  for (const [i, w] of [P.wall([W, V0], [-W, V0]), P.wall([W, V1], [W, V0]), P.wall([-W, V0], [-W, V1])].entries()) F.rect(w, 0, L, w.l, 21.3, 0, i ? side : cream);      // the wall opposite the window is the brightest
  F.flat(on([[-W, V0], [W, V0], [W, V1], [-W, V1]]).map((p) => [...p, 21.3]), side, false).flat(on([[-W, V0], [W, V0], [W, V1], [-W, V1]]).map((p) => [...p, L]), floor);
  for (const z of STOREYS) { box(-W, V0, W, V0 + 1.5, z - .25, z, low, carpet); const w = P.wall([W, V0], [-W, V0]); for (const m of [1.2, 3.7]) F.block(w, m - .45, z, m + .45, z + 2.05, 0, .05, leaf, NO); }
  LANDINGS.forEach((z, k) => {
    box(-W, V1 - 1.15, W, V1, z - .2, z - .01, low, carpet); const next = STOREYS[k + 1], a = [V1 - 1.15, z], b = [V0 + 1.5, next]; if (next) { for (const [u0, u1, up, st] of [[-W, -W + 1.1, 0, carpet], [-W, -W + 1.1, -.24, low]]) { const q = [[u0, a[0], a[1] + up], [u1, a[0], a[1] + up], [u1, b[0], b[1] + up], [u0, b[0], b[1] + up]].map(([u, v, h]) => [...pt(u, v), h]); F.flat(q, st, up === 0); } rod(F, [...pt(-W + 1.1, a[0]), a[1] + .9], [...pt(-W + 1.1, b[0]), b[1] + .9], .025, trim, 5); F.fine(() => { for (let i = 0; i <= 14; i++) { const t = i / 14, p = pt(-W + 1.1, a[0] + (b[0] - a[0]) * t), h = a[1] + (b[1] - a[1]) * t; rod(F, [...p, h], [...p, h + .9], .008, trim, 3); } }); }
    rail(F, V1 - .12, z, .9); rail(F, V0 + 1.5, STOREYS[k], .9);
  });
  const c = pt(0, 16.3), z = 17.95; rod(F, [...c, 21.3], [...c, z + .35], .014, iron, 4); for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + .3, p = [c[0] + Math.cos(t) * .5, c[1] + Math.sin(t) * .5]; rod(F, [...c, z + .3], [...p, z + .12], .01, iron, 4); lathe(F, p, [[.05, z - .05], [.11, z + .06], [.07, z + .2], [.02, z + .24]], bulb, { sides: 8 }); }
}
function rail(F, v, z, h) {
  const e = W - 1.12 - (v < 18 ? 0 : -1.05), at = (u, y, d = 0) => [...pt(u, v + d), y]; F.fine(() => { rod(F, at(-e, z + h), at(W - .05, z + h), .02, trim, 5); rod(F, at(-e, z + .08), at(W - .05, z + .08), .012, trim, 4); for (let u = -e; u < W; u += .115) { const near = [-.93, 0, .93].some((m) => Math.abs(u - m) < .19); if (!near) rod(F, at(u, z + .08), at(u, z + h), .007, trim, 3); } for (const m of [-.93, 0, .93]) lyre(F, (u, y) => at(m + u, y), z + .08, z + h, trim, .17, .009); });
}
