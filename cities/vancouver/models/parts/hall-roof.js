// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The slate roofs of Heritage Hall: the hipped roof of the hall, and the two pavilions with their gables, steep roofs, crests of leaves and pointed finials.
// Source: two openly licensed photos and the laser scan of 2016 (heights and slopes), see hall-parts.js. The slates of 2021 to 2023 as in the photo of 2026.
// Estimated: the sides of the pavilions that face the hall and the neighbour.
// 3D made with: Claude Opus 5.6
import { fill, mould, ogive, rib, wall } from '../../../../src/world/gothic.js';
import { spire } from './hall-tower.js';
import { END, NE, REAR, SW, brick, copper, dark, east, frame, from, iron, lathe, leaf, make, north, pane, plain, pt, roll, scales, slate, south, square, stone, trim, verd, west } from './hall-parts.js';

const FLATS = Math.PI / 2 - 1.39 * Math.PI / 180, long = { ...slate, run: FLATS };      // rows that lie level on the slopes to the east and west
const TOP = 70.1, EAVE = 62.96, A = [-3.4, 4.9], B = [-3.4, -7];
function hipped(F) {
  const q = (l) => l.map(([u, v, z]) => pt(u, v, z)), NW = [-11.1, 11.75, EAVE], NEc = [4.3, 11.75, EAVE], SWc = [-11.1, END, 62.75], a = [...A, TOP], b = [...B, TOP], e1 = [REAR, 6.2, 64.24], e2 = [REAR, -12.86, 64.24], e3 = [REAR, END, 62.75];
  F.tri(...q([NEc, NW, a]), slate).quad(...q([NW, SWc, b, a]), long).quad(...q([a, b, e2, e1]), long).tri(...q([a, e1, [4.3, 6.2, EAVE]]), long).tri(...q([a, [4.3, 6.2, EAVE], NEc]), long).tri(...q([SWc, e3, b]), slate).tri(...q([e3, e2, b]), slate);
  F.quad(...q([[-11.4, END, 62.9], [-11.4, END + .3, 62.9], [-11.4, END + .3, 63.25], [-11.4, END, 63.25]]), plain); F.block(south(END), -10, 62.6, REAR, 63.3, -.3, 0, plain, { back: true }); if (F.far) return;
  F.fine(() => { for (const [p, r] of [[NW, a], [NEc, a], [SWc, b], [e2, b], [a, b]]) { const [P, R] = q([p, r]); P[2] += .03; R[2] += .03; F.s.rod(P, R, .055, dark, 5); } });
  for (const [u, v] of [A, B]) { const c = pt(u, v); lathe(F, c, [[.34, TOP - .12], [.36, TOP + .02], [.2, TOP + .16], [.13, TOP + .36], [.14, TOP + .58], [.3, TOP + .7], [.32, TOP + .8], [.2, TOP + .86], [.2, TOP + .92], [.02, TOP + 1.5]], verd, { sides: 10 }); }
}
const front = (f, h) => [f, h];
// A pavilion: a low wall round its top, a gable with a half-round window to the street, and a steep roof with a crest, a small dome and an obelisk. fronts: [wall counted from its middle, half its width]
function pavilion(F, { u, v, h, k }, faces) {
  const Z0 = 62.95, Z1 = 64.02, c = square(u, v, h, k); F.flat(square(u, v, h - .1, k - .1).map((p) => [...p, Z1]), copper);
  for (const [f, w, street] of faces) {
    if (street) continue; F.rect(f, -w, Z0, w, Z1, 0, brick); for (const [a, b] of [[-w, -w + .7], [w - .7, w]]) F.block(f, a, Z0, b, Z1, 0, .06, stone, { back: false, under: false }); F.block(f, -w, Z0, w, Z0 + .14, 0, .05, trim, { back: false, under: false, ends: false }).block(f, -w - .06, Z1 - .12, w + .06, Z1 + .06, -.3, .12, trim, { back: true });
  }
  for (const [f, w] of faces.filter((q) => q[2])) gable(F, f, w);
  const d = Math.min(h, k), R = [2.25, 1.2], z = [Z1, 68.85], e = spire(F, u, v, z, R, R[0], scales); crest(F, u, v, z[1], R[1]); void d; void e; void c;
}
function gable(F, f, w) {
  const Z0 = 62.95, Z1 = 64.02, foot = 64.0, tip = 65.78, r = 2.52, o = ogive(0, 1.02, 63.0, 63.66, 1.02, 8);
  for (const e of [-1, 1]) { const [a, b] = e < 0 ? [-w, -r + .42] : [r - .42, w]; F.block(f, a, Z0, b, Z1 - .1, -.3, .1, stone, { back: true }).block(f, a - .07, Z1 - .1, b + .07, Z1 + .08, -.3, .18, trim, { back: true }); }
  const line = [[-r + .42, foot], [-r + .42, foot + .3], [0, tip - .12], [r - .42, foot + .3], [r - .42, foot]]; wall(F, f, -r + .42, r - .42, Z0, line.slice(1, 4), [[o, 0]], brick, -.06);
  mould(F, f, o, F.far ? [[.36, .02], [0, .02], [0, -.34]] : [[.36, -.06], [.36, .02], [.3, .05], [.06, .05], [0, .02], [0, -.34]], trim); fill(F, f, o, -.34, pane(.2, f(0, 0)[0] * 7, 5)); for (const x of [-.36, .28]) F.bar(f, x, 63, x + .08, 64.6, -.34, -.24, frame); F.bar(f, -1.02, 63.62, 1.02, 63.7, -.34, -.25, frame); F.shape(f, [[-.12, 64.62], [.12, 64.62], [.17, 65.12], [-.17, 65.12]], .0, .12, trim);
  // the ledge that climbs to the tip, and the copper roof behind it
  const L = [[-r - .12, foot - .02], [0, tip], [r + .12, foot - .02]], prof = F.far ? [[0, .32]] : [[-.12, .2], [0, .34], [.09, .4]]; for (const [t, d] of prof) rib(F, f, L.map(([x, z]) => [x, z + t - .06]), .14, -.06, d, trim);
  const roof = L.map(([x, z]) => [x, z + .12]); for (let i = 0; i < 2; i++) { const [a, b] = [roof[i], roof[i + 1]]; F.quad(f(...a, .42), f(...b, .42), f(...b, -1.3), f(...a, -1.3), copper); } F.tri(f(-r, foot, -1.0), f(0, foot, -1.0), f(0, tip, -1.0), copper).tri(f(0, foot, -1.0), f(r, foot, -1.0), f(0, tip, -1.0), copper);
  if (F.far) return F.rect(f, -1.85, 63.78, 1.85, 63.84, .3, iron); F.fine(() => { for (const e of [-1, 1]) leaf(F, f, e * .5, 65.12, e > 0 ? -.35 : Math.PI + .35, .5, .07, -.05, .05, trim); });
  // the iron railing: two rails, thin bars and crosses with a ring
  const d = .32; for (const z of [63.06, 63.78]) F.bar(f, -1.9, z, 1.9, z + .05, d - .02, d + .02, iron);
  F.fine(() => { for (let i = 0; i <= 5; i++) { const x = -1.9 + i * .76; F.block(f, x - .02, 62.96, x + .02, 63.84, d - .02, d + .02, iron, { back: true }); if (i === 5) break; const a = x + .02, b = x + .74, m = (a + b) / 2; rib(F, f, [[a, 63.11], [b, 63.78]], .025, d - .012, d + .012, iron); rib(F, f, [[a, 63.78], [b, 63.11]], .025, d - .012, d + .012, iron); rib(F, f, Array.from({ length: 10 }, (_, j) => [m + Math.cos(j / 10 * Math.PI * 2) * .15, 63.445 + Math.sin(j / 10 * Math.PI * 2) * .15]), .025, d - .012, d + .014, iron, { closed: true }); } });
}
// the band of curled leaves round the top of a steep roof, the dome and the obelisk with its ball
function crest(F, u, v, z, w) {
  const c = square(u, v, w); F.cornice(c, F.far ? [[.02, z - .2], [.16, z + .1], [.16, z + .3], [-.1, z + .4]] : [[.03, z - .26], [.06, z - .1], [.13, z - .04], [.13, z + .06], [.06, z + .1], [.06, z + .26], [.16, z + .32], [.16, z + .38], [-.15, z + .42]], dark);
  const at = pt(u, v), q = Math.SQRT2, turn = Math.PI / 4 - 1.39 * Math.PI / 180, four = (l, st) => { for (let i = 0; i < l.length - 1; i++) for (let j = 0; j < 4; j++) { const p = (r, k) => [at[0] + Math.cos(turn + k * Math.PI / 2) * r * q, at[1] + Math.sin(turn + k * Math.PI / 2) * r * q]; F.quad([...p(l[i][0], j), l[i][1]], [...p(l[i][0], j + 1), l[i][1]], [...p(l[i + 1][0], j + 1), l[i + 1][1]], [...p(l[i + 1][0], j), l[i + 1][1]], st); } };
  four(F.far ? [[1.1, z + .4], [.45, z + 1.9]] : [[1.12, z + .4], [1.1, z + .62], [1.02, z + .95], [.88, z + 1.3], [.68, z + 1.62], [.45, z + 1.88], [.36, z + 1.96]], copper); four([[.5, z + 1.96], [.5, z + 2.28], [.36, z + 2.36]], verd); four([[.32, z + 2.36], [.12, z + 3.56], [.02, z + 3.6]], verd); F.flat(square(u, v, .5).map((p) => [...p, z + 1.96]), verd, false); lathe(F, at, [[.05, z + 3.56], [.14, z + 3.66], [.17, z + 3.8], [.14, z + 3.93], [.01, z + 4.0]], verd, { sides: 8 });
  F.fine(() => { for (const f of [from(north(v + w), -u), from(west(u - w), -v), from(south(v - w), u), from(east(u + w), v)]) { for (let i = -3; i <= 3; i++) { const x = i * .38, y = z + .34; roll(F, f, x, y + .1, .1, .02, .26, dark, 1, { turns: 1, n: 7 }); leaf(F, f, x, y - .3, Math.PI / 2, .34, .09, .07, .07, dark); } for (let i = -1; i <= 1; i++) roll(F, f, i * .3, z + 2.12, .1, w * 0 + (.5 - w), .56 - w, verd, 1, { turns: 1, n: 8, back: false }); } });
}
const NEW = [[from(north(NE.v + NE.k), -NE.u), NE.h, true], [from(west(NE.u - NE.h), -NE.v), NE.k], [from(south(NE.v - NE.k), NE.u), NE.h], [from(east(NE.u + NE.h), NE.v), NE.k]], SWW = [[from(north(SW.v + SW.k), -SW.u), SW.h], [from(west(SW.u - SW.h), -SW.v), SW.k, true], [from(south(SW.v - SW.k), SW.u), SW.h], [from(east(SW.u + SW.h), SW.v), SW.k]];
export const parts = [make([...pt(-3.5, -1), 66], 13, hipped), make([...pt(NE.u, NE.v), 67], 6, (F) => pavilion(F, NE, NEW)), make([...pt(SW.u, SW.v), 67], 6, (F) => pavilion(F, SW, SWW))];
