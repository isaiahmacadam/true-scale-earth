// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury from the north: dormers, the great chimney, the square tower with its balcony, the wing with its own stepped gable, and all slate roofs.
// Source: two openly licensed photos and the laser scan of 2016, see seaforth-parts.js.
// Estimated: everything east of the wing except the outline, the heights and the second chimney.
// 3D made with: Claude Opus 5.6
import { balustrade } from '../../../../src/world/classical.js';
import { FRONT, MID, REAR } from './seaforth-gable.js';
import { FOOT, NO, R, between, blue, carved, cartouche, dark, down, drop, east, face, flat, iron, joint, knee, lathe, ledge, make, mould, north, ogive, pane, parapet, pipe, pt, reveal, rib, slate, south, stair, tar, thick, tin, west, white, worn } from './seaforth-parts.js';

// the main roof: its slope and ridge; every other roof runs into it
const RIDGE = 28.1, FALL = 1.33, V = 37.65, SOUTH = 28.69, EAVE = RIDGE - FALL * (V - MID), back = (z) => MID + (RIDGE - z) / FALL;
// the wing: its ridge runs north; the corner to the street is cut off above the balcony and has a roof of its own
const WING = { u: -5.46, z: 27.9, fall: 1.3176, v: 40.65, w: -10.85, e: .3 }, TOWER = { u: -13.05, z: 18.6 }, FLAT = 26.55, HIP = 23.75, CUT = [[-10.1, 40.65], [-10.85, 39.8]];
const f = north(V), g = north(WING.v), b = north(38.2);
const lamp = { c: '#ffd9a0', r: .5, glow: 1.5 };

function dormer(F, u) {
  const x = -u, z = 23.1, tip = 24.62, w = 1.08, run = (y) => -(V - back(y)); F.shape(f, [[x - w, z], [x + w, z], [x, tip]], -.25, .07, white);
  for (const e of [-1, 1]) { const q = [f(x, tip, .07), f(x, tip, run(tip) - .1), f(x + e * w, z, run(z) - .1), f(x + e * w, z, .07)], c = [f(x + e * .8, EAVE, 0), f(x + e * .8, z, 0), f(x + e * .8, z, run(z))]; F.quad(...(e > 0 ? q.reverse() : q), slate); F.tri(...(e > 0 ? [c[0], c[2], c[1]] : c), slate); if (F.far) continue; rib(F, f, [[x + e * w, z + .03], [x, tip + .03]], .16, .07, .16, ledge); }
  if (F.far) return; F.block(f, x - w, z - .06, x + w, z + .08, 0, .13, ledge, { back: false }); lathe(F, f(x, 0, .02), [[.06, tip], [.05, tip + .1], [.12, tip + .2], [.1, tip + .28], [.02, tip + .36]], ledge, { sides: 7 });
}
function main(F) {
  const D = [12.73, 19.9], o = { cols: 2, rows: 4 }, sq = { cols: 2, rows: 3 }, top = [[-WING.w, EAVE]]; for (const x of D) top.push([x - .8, EAVE], [x - .8, 23.1], [x + .8, 23.1], [x + .8, EAVE]); top.push([-FRONT, EAVE]);
  face(F, f, -WING.w, -FRONT, FOOT, top, [...D.map((x) => [x - .45, 20.85, x + .45, 22.75, { cols: 2, rows: 4 }]), [19.45, 16.87, 20.3, 19.1, o], [20.15, 13.95, 21.05, 15.35, sq], [20.27, 11.18, 21.0, 12.6, { ...sq, bars: true }], [13.05, 16.9, 13.75, 19.15, o], [13.05, 13.95, 13.75, 15.35, sq], [13.05, 11.9, 13.75, 12.6, { cols: 2, rows: 2 }]], 11);
  for (const x of D) dormer(F, -x); if (F.far) return;
  // gutter, the ledge like battlements, and the pipes
  for (const [p, q] of [[-WING.w, D[0] - .85], [D[0] + .85, 14.95], [17.0, D[1] - .85], [D[1] + .85, -FRONT + .1]]) F.block(f, p, EAVE - .1, q, EAVE + .06, 0, .16, dark, { back: false });
  const z = 20.1, y = 20.32; rib(F, f, [[18.75, z], [19.05, z], [19.05, y], [19.5, y], [19.5, z], [19.95, z], [19.95, y], [20.45, y], [20.45, z], [20.95, z], [20.95, y], [21.45, y], [21.45, z], [-FRONT, z]], .13, 0, .07, ledge, { chamfer: .02 });
  down(F, f, [[22.1, EAVE], [22.1, FOOT]]); down(F, f, [[18.95, EAVE], [18.95, 20.0], [22.05, 19.1]]); down(F, f, [[13.95, EAVE], [13.95, FOOT]]); down(F, f, [[12.05, EAVE], [12.05, 18.4]]); down(F, f, [[12.24, 17.95], [12.24, 16.8], [13.9, 16.2]]); F.block(f, 12.02, 17.95, 12.46, 18.4, 0, .3, pipe, NO);
}
// The chimney on the street side: a broad breast that narrows in slopes, a tall shaft, and a white metal lid with two outlets
function chimney(F) {
  const line = [[14.2, FOOT], [14.2, 21.7], [14.95, 22.6], [17.0, 22.9], [18.72, 21.8], [18.72, 16.95], [19.65, 16.15], [19.65, FOOT]], sq = { cols: 2, rows: 3 }; face(F, b, 14.2, 19.65, FOOT, line.slice(1, -1), [[17.25, 13.95, 18.1, 15.4, sq], [16.9, 10.85, 17.6, 12.55, { ...sq, bars: true }], [17.75, 10.85, 18.45, 12.55, { ...sq, bars: true }]], 21); thick(F, b, line, .9, worn, { back: false });
  stack(F, [-17.0, 36.5, -14.95, 38.0], 22.3);
}
function stack(F, [u0, v0, u1, v1], z) {
  const p = R(u0, v0, u1, v1); F.prism(p, z, 28.6, white); F.cornice(p, F.far ? [[0, 28.5], [.3, 28.95], [-.35, 29.3]] : [[0, 27.95], [.07, 28.0], [.07, 28.16], [0, 28.2]], ledge); if (!F.far) { F.cornice(p, [[0, 28.45], [.08, 28.5], [.1, 28.66], [.2, 28.76], [.3, 28.88], [.3, 28.95]], ledge); F.cornice(p, [[.3, 28.95], [.33, 28.96], [.33, 29.02], [-.3, 29.3]], tin); }
  const m = (u0 + u1) / 2, n = (v0 + v1) / 2; F.flat(R(u0 + .2, v0 + .2, u1 - .2, v1 - .2).map((q) => [...q, 29.27]), tin); F.prism(R(m - .62, n - .35, m - .1, n + .35), 29.2, 29.62, tin); F.prism(R(m + .05, n - .4, m + .72, n + .4), 29.2, 29.8, tin);
}
// The wall of the wing and of the square tower towards the north, one plane of concrete
function wing(F) {
  const n = 14, m = -WING.u, line = stair(m, 27.5, n, 8, F.far ? 2 : 5), w0 = -WING.e, l = [...line], k = l.at(-1); l[0] = [w0, l[0][1]]; const top = [...l, [k[0], HIP], [-CUT[0][0], HIP], [-CUT[0][0], 21.1], [-WING.w, 20.0], [-WING.w, TOWER.z], [-TOWER.u, TOWER.z]], tall = { cols: 3, rows: 5 }, W = (u0, z0, u1, z1, o) => [-u1, z0, -u0, z1, o];
  face(F, g, w0, -TOWER.u, FOOT, top, [W(-5.93, 21.5, -4.98, 23.4), W(-3.9, 21.5, -2.9, 23.4), W(-8.8, 21.5, -8.25, 22.9, { cols: 2, rows: 3 }), ...[-7.1, -4.3, -1.5].flatMap((u) => [W(u - .65, 16.95, u + .65, 19.7, tall), W(u - .65, 12.9, u + .65, 15.35, { cols: 3, rows: 4 })]), W(-4.85, 16.15, -3.7, 16.5, { cols: 1, rows: 2 })], 31, [[flat(m, .075, 26.1, 27.1), 0]]);
  F.rect(g, m - .075, 26.1, m + .075, 27.1, -.3, pane(0, 1)); reveal(F, g, [m - .075, 26.1, m + .075, 27.1], -.3, white, worn); thick(F, g, line, .45); knee(F, g, w0, 27.5 - drop(n), -1, .45);
  // the cut corner over the balcony with its window towards the street
  const c = between(pt(...CUT[0]), pt(...CUT[1])), s = west(WING.w); F.rect(c, 0, 21.1, c.l, HIP, 0, white); F.tri(pt(WING.w, WING.v, 20.0), pt(...CUT[1], 21.1), pt(...CUT[0], 21.1), white); face(F, s, -CUT[1][1], -V, TOWER.z, HIP, [[-39.35, 21.35, -38.8, 22.7, { cols: 2, rows: 3, lit: .5 }]], 41); F.tri(s(-WING.v, TOWER.z), s(-CUT[1][1], TOWER.z), s(-CUT[1][1], 21.1), white).tri(s(-WING.v, TOWER.z), s(-CUT[1][1], 21.1), s(-WING.v, 20.0), white);
  F.cornice([[k[0] > 0 ? -k[0] : 0, WING.v], ...CUT, [WING.w, V]].map((p) => pt(...p)), F.far ? [[0, HIP - .1], [.14, HIP]] : [[0, HIP - .16], [.08, HIP - .12], [.16, HIP], [.16, HIP + .06]], dark, { closed: false }); const r = east(WING.e); F.rect(r, V, FOOT, WING.v, WING.z - WING.fall * (WING.e - WING.u), 0, white);
}
function balcony(F) {
  const w = west(TOWER.u), v0 = -WING.v, v1 = -V, m = -39.25, door = [-40.15, FOOT, -38.35, 12.2], d = -.35; face(F, w, v0, v1, FOOT, TOWER.z, [[-39.55, 17.25, -38.93, 18.1, { cols: 2, rows: 2 }]], 51, [[flat(m, .9, FOOT, 12.2), 0]]); reveal(F, w, door, d, white, worn); F.rect(w, ...door, d, blue);
  const line = [[WING.w, WING.v], [TOWER.u, WING.v], [TOWER.u, V]].map((p) => pt(...p)), y = TOWER.z, h = 19.8; F.cornice(line, F.far ? [[0, y - .15], [.12, y + .05], [.12, y + .2], [-.3, y + .2]] : [[0, y - .15], [.05, y - .12], [.07, y], [.12, y + .04], [.12, y + .18], [0, y + .2], [-.3, y + .2]], ledge, { closed: false }); F.flat(R(TOWER.u, V, WING.w, WING.v).map((p) => [...p, y + .1]), tar);
  // turned balusters between square posts, and a shield under a raised top towards the street
  const k = { t: .24, every: .3 }, z0 = y + .2, P = [-39.85, -38.7]; for (const [q, x0, x1] of [[w, v0 + .3, P[0]], [w, P[1], v1 - .2], [g, -WING.w, -TOWER.u - .3]]) balustrade(F, q, x0, x1, z0, h, -.14, ledge, k);
  for (const [q, x] of [[w, v0 + .01], [w, v1 - .27]]) F.block(q, x, z0, x + .28, h, -.27, -.01, ledge, { back: true }); F.block(w, P[0], z0, P[1], 20.12, -.3, .02, ledge, { back: true }).block(w, P[0] - .05, 20.12, P[1] + .05, 20.25, -.35, .08, worn, { back: true }); if (F.far) return;
  cartouche(F, w, (P[0] + P[1]) / 2, z0 + .08, 20.05, .8, .02, { out: .08, trim: carved, carved, hollow: joint });
  // the double door under its round moulding, with a lantern over it
  mould(F, w, ogive(m, .98, FOOT, 12.3, .98, 9), [[.12, 0], [.12, .05], [0, .05], [0, 0]], white, { n: 9 }); for (const [p, q] of [[door[0] + .04, m - .02], [m + .02, door[2] - .04]]) { F.block(w, p, 9.98, q, 12.17, d, d + .06, blue, NO); F.fine(() => { for (const z of [10.35, 11.75]) F.block(w, p === m + .02 ? q - .62 : p, z, p === m + .02 ? q : p + .62, z + .07, d + .06, d + .075, iron, NO); F.block(w, p === m + .02 ? p + .07 : q - .1, 10.9, p === m + .02 ? p + .1 : q - .07, 11.2, d + .06, d + .12, iron, NO); }); }
  F.fine(() => { const y1 = 12.8, c = w(m, 0, .2); F.block(w, m - .03, y1 - .06, m + .03, y1, 0, .22, iron, NO); lathe(F, c, [[.05, 12.28], [.11, 12.34], [.12, 12.66]], lamp, { sides: 6 }); lathe(F, c, [[.15, 12.66], [.13, 12.7], [.03, 12.8]], iron, { sides: 6 }); for (const [x0, x1, z] of [[-40.05, -39.75, 13.65], [-39.75, -38.75, 13.85], [-38.75, -38.45, 13.65]]) F.block(w, x0, z, x1, z + .05, 0, .03, white, { back: false }); });
}
// north of the ridge every slope is cut where it meets another one
function roofs(F) {
  const P = (l, st = slate) => F.flat(l.map((p) => pt(...p)), st), { u, z, fall, v, w, e } = WING, a = FRONT + .4, c = REAR - .4, x = v - .4, low = z - fall * (e - u), side = (y) => (z - y) / fall; P([[a, SOUTH - .15, RIDGE - FALL * (MID - SOUTH + .15)], [c, SOUTH - .15, RIDGE - FALL * (MID - SOUTH + .15)], [c, MID, RIDGE], [a, MID, RIDGE]]); P([[a, MID, RIDGE], [c, MID, RIDGE], [c, V + .1, EAVE - .13], [a, V + .1, EAVE - .13]]);
  P([[u, back(z), z], [u, x, z], [e + .1, x, low - .13], [e + .1, V, low - .13], [u + side(EAVE), V, EAVE]]); P([[u, back(z), z], [u - side(FLAT), back(FLAT), FLAT], [u - side(FLAT), x, FLAT], [u, x, z]]); const y = -9.6, t = 39.4, h = [y, t, FLAT];
  P([[y, back(FLAT), FLAT], [u - side(FLAT) + .1, back(FLAT), FLAT], [u - side(FLAT) + .1, x, FLAT - .02], [y, t, FLAT]], tar); P([[y, back(FLAT), FLAT], h, [w - .1, 39.8, HIP], [w - .1, back(HIP), HIP]]); P([h, [-10.13, v + .1, HIP], [w - .1, 39.8, HIP]]); P([h, [-6.4, t, FLAT], [-6.4, x, 24.75], [-8.75, x, 24.75], [-8.75, v + .1, HIP], [-10.13, v + .1, HIP]]);
  // the ridges: grey metal, on the wing and round its flat top a white strip
  const r = south(MID), q = east(u); if (F.far) return; F.block(r, a, RIDGE - .1, c, RIDGE + .05, -.1, .1, dark, { back: true }); F.block(q, back(z), z - .08, x, z + .1, -.12, .12, tin, { back: true }); F.block(west(y), -t, FLAT - .03, -back(FLAT), FLAT + .08, -.06, .06, tin, { back: true }); F.block(north(t), 6.4, FLAT - .03, -y, FLAT + .08, -.06, .06, tin, { back: true }); lathe(F, pt(y, t), [[.3, FLAT - .1], [.22, FLAT + .15], [.02, 27.15]], slate, { sides: 6 });
}
// the same wall east of the wing, and the low building in front of it
function yard(F) {
  const X = -REAR, sq = { cols: 2, rows: 3 }; face(F, f, X, -WING.e, FOOT, EAVE, [...[-11.6, -9.4, -2.4].flatMap((x) => [[x - .45, 18.6, x + .45, 20.6, { cols: 2, rows: 4 }]])], 61); stack(F, [5.5, 36.2, 7.2, 38.0], 16.4); if (!F.far) F.block(f, X, EAVE - .1, -WING.e, EAVE + .06, 0, .16, dark, { back: false });
  const n = north(40.8), e = east(13.5), z = 17.35; face(F, n, -13.5, -WING.e, FOOT, z, [-12.1, -9.4, -6.7, -4.0, -1.6].flatMap((x) => [[x - .5, 13.3, x + .5, 15.2], [x - .45, 10.9, x + .45, 12.4, { ...sq, bars: true }]]), 71); face(F, e, V, 40.8, FOOT, z, [[38.7, 13.3, 39.7, 15.2]], 81); parapet(F, n, -13.5, -WING.e, z, 16.45); parapet(F, e, V, 40.8, z, 16.45, [], { ends: false }); F.rect(south(V), REAR, FOOT, 13.5, z, 0, white); F.flat(R(.3, V, 13.5, 40.8).map((p) => [...p, 16.45]), tar);
}
export const parts = [make([...pt(-18, 38), 18], 8, (F) => { main(F); chimney(F); }), make([...pt(-7, 40), 18], 9, (F) => { wing(F); balcony(F); }), make([...pt(7, 39), 17], 9, yard), make([...pt(-5, 35), 24], 19, roofs)];
