// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heritage Hall at street level: the entrance on Main Street under its round copper hood, the raised beds on both sides, and the light after dark.
// Source: one openly licensed photo of 2010 shows the side of the hood with its columns, the laser scan of 2016 its height and the beds, see hall-parts.js.
// Estimated: the doors, the light over them, the carving under the hood, the plants, and the lanterns beside the door.
// 3D made with: Claude Opus 5.6
import { cartouche, column } from '../../../../src/world/classical.js';
import { arc, fill, mould, segment } from '../../../../src/world/gothic.js';
import { DOOR } from './hall-walls.js';
import { BACK, NO, carved, copper, frame, from, garland, iron, joint, lathe, make, north, pt, reveal, rnd, stone, trim, west, wood, brass } from './hall-parts.js';

const f = from(west(BACK), DOOR), G = 51.12, OUT = 1.15, W = 1.72, SPRING = 57.1, RISE = 1.32, o = segment(0, 1.78, SPRING - .2, SPRING, RISE - .28, 9), lamp = { c: '#ffd9a0', r: .5, glow: 1.6 }, soil = { c: '#3a2f25', r: .98 }, step = { c: '#8b8a84', r: .9 }, glassy = { c: '#6b5a3c', r: .12, glow: .5 };
function hood(F) {
  // four columns on pedestals carry two blocks of stone, and these the hood
  for (const e of [-1, 1]) { const m = e * 2.05; F.block(f, m - .34, G - .3, m + .34, 52.72, 0, OUT - .06, stone, NO).block(f, m - .39, 52.55, m + .39, 52.74, 0, OUT, trim, NO).block(f, m - .39, G - .3, m + .39, G + .25, 0, OUT, trim, NO); column(F, f, m, OUT - .36, 52.74, 56.5, .24, trim, { flutes: 0, capital: .52 }); F.block(f, m - .25, 52.74, m + .25, 56.5, 0, .14, trim, NO); F.block(f, m - .34, 56.5, m + .34, 57.0, 0, OUT - .06, stone, { back: true }).block(f, m - .42, 57.0, m + .42, SPRING + .08, 0, OUT + .03, trim, { back: true }); }
  // the hood: a round ledge in front, copper on top, a coffered underside
  const p = [[.62, OUT], [.62, OUT + .12], [.5, OUT + .16], [.34, OUT + .1], [.3, OUT], [.04, OUT], [0, OUT - .05], [0, 0]]; mould(F, f, o, F.far ? [[.62, OUT + .12], [0, OUT], [0, 0]] : p, trim, { foot: SPRING, n: F.far ? 4 : 9 }); mould(F, f, o, [[.66, 0], [.66, OUT + .16], [.6, OUT + .16]], copper, { foot: SPRING, n: F.far ? 4 : 9 }); 
  fill(F, f, o, .03, stone, { from: 56.44 }); if (F.far) return; cartouche(F, f, 0, 56.8, 57.95, 1.5, .03, { out: .16, trim, carved, hollow: joint }); garland(F, f, -1.55, -.8, 57.35, .16, .03); garland(F, f, .8, 1.55, 57.35, .16, .03);
  F.fine(() => { for (let i = 1; i < 10; i++) { const l = arc(o, .02, 5), [x, z] = l[i] || l.at(-1); if (i % 2) lathe(F, f(x, 0, OUT * .5), [[.02, z - .02], [.09, z + .03], [.02, z + .06]], carved, { sides: 7 }); } });
}
function door(F) {
  const d = -.5, a = -W, b = W, top = 56.4; reveal(F, f, [a, G - .05, b, top], d, trim, step); F.block(f, a, 55.05, b, 55.3, d, d + .2, trim, NO); for (const x of [-1, 1]) F.block(f, x * 1.28 - .12, G, x * 1.28 + .12, top, d, d + .2, trim, NO);
  F.rect(f, a, 55.3, b, top, d + .02, glassy); for (const x of [-.42, .42]) F.bar(f, x - .03, 55.3, x + .03, top, d, d + .12, frame); for (const [x0, x1] of [[a, -1.4], [1.4, b]]) F.rect(f, x0, G, x1, 55.05, d + .02, glassy);
  // two leaves of dark wood with glass in their upper halves
  for (const [x0, x1, e] of [[-1.16, -.015, -1], [.015, 1.16, 1]]) { F.block(f, x0, G + .02, x1, 55.02, d, d + .1, wood, NO).rect(f, x0 + .2, G + 1.35, x1 - .2, 54.75, d + .102, glassy); if (F.far) continue; F.block(f, x0 + .2, G + .3, x1 - .2, G + 1.1, d + .1, d + .125, wood, NO); for (const z of [52.95, 53.9]) F.bar(f, x0 + .2, z - .025, x1 - .2, z + .025, d + .1, d + .125, wood); F.block(f, e < 0 ? x1 - .13 : x0 + .07, G + .85, e < 0 ? x1 - .07 : x0 + .13, G + 1.5, d + .1, d + .17, brass, NO); }
  F.block(f, -W, G - .3, W, G + .02, d, .35, step, NO); if (F.far) return;
  for (const e of [-1, 1]) F.fine(() => { const x = e * 1.52, z = 54.2, y = .25; F.block(f, x - .03, z + .3, x + .03, z + .36, 0, y, iron, NO); lathe(F, f(x, 0, y), [[.02, z - .3], [.09, z - .22], [.13, z + .18]], lamp, { sides: 6 }); lathe(F, f(x, 0, y), [[.16, z + .18], [.14, z + .24], [.03, z + .4], [.01, z + .5]], iron, { sides: 6 }); });
}
// The raised beds in the corners beside the entrance, behind low walls of the same stone
export const BEDS = [[-13.55, 2.55, BACK, 6.4], [-13.55, -7.9, BACK, -4.05]];
function beds(F) { for (const [u0, v0, u1, v1] of BEDS) { const w = from(west(u0), 0), z = 51.72; for (const [q, a, b] of [[w, -v1, -v0], [v0 > 0 ? null : north(v1), -u1, -u0], [v0 > 0 ? { s: 1 } : null, u0, u1]]) { if (!q) continue; const g = q.s ? (x, y, d = 0) => pt(x, v0 - d, y) : q; F.rect(g, a, 49.8, b, z - .12, 0, stone).block(g, a - .04, z - .12, b + .04, z, -.3, .05, trim, { back: true }); } F.flat([[u0 + .2, v0 + .1], [u1, v0 + .1], [u1, v1 - .1], [u0 + .2, v1 - .1]].map((p) => [...pt(...p), z - .1]), soil); } }
export function base(s) {
  const R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => pt(...p)); for (const q of BEDS) s.solid(R(...q), 51.72);
  for (const e of [-1, 1]) s.solid([[2.05 - .36, 0], [2.05 + .36, 0], [2.05 + .36, OUT], [2.05 - .36, OUT]].map(([x, d]) => f(e * x, 0, d).slice(0, 2)), 57);
  // evergreen shrubs in the beds, lower ones in front
  BEDS.forEach(([u0, v0, u1, v1], k) => { for (let i = 0; i < 13; i++) { const back = i < 6, n = back ? 6 : 7, j = back ? i : i - 6, r = (back ? .42 : .3) + .1 * rnd(k, i), p = pt(back ? u1 - .55 - .25 * rnd(k, i, 1) : u0 + .55 + .3 * rnd(k, i, 1), v0 + .45 + (v1 - v0 - .9) * (j + .3 + .4 * rnd(k, i, 2)) / n); s.shrub(...p, 51.6, r, back ? .75 + .35 * rnd(k, i, 3) : .4 + .15 * rnd(k, i, 3), i % 5 === 1 ? [.09, .05, .03, 1] : i % 3 ? undefined : [.05, .10, .035, 1]); } });
}
export const parts = [make([...pt(BACK, -DOOR), 55], 4, (F) => { hood(F); door(F); }), make([...pt(-12.5, -.7), 51], 9, beds)];
