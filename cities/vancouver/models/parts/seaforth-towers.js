// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Seaforth Armoury: the two round towers with their slate cones, and the round turret at the corner that carries the flagpole.
// Source: two openly licensed photos and the laser scan of 2016, see seaforth-parts.js.
// Estimated: the shape of the bird on the weather vane, and the carving in the small gable on the cone.
// 3D made with: Claude Opus 5.6
import { FOOT, between, both, carved, iron, joint, lathe, leaf, ledge, make, mould, ogive, pt, slate, silver, turned, white, win } from './seaforth-parts.js';

const A = Math.PI / 180, TURN = -1.32 * A;
export const NORTH = [-22.7, 23.95], SOUTH = [-19.9, -4.15], POLE = [-22.0, 10.4];
// A round wall from the ground up. wins: [middle in degrees from the east, half width, foot, head, how many panes]
function drum(F, c, r, z, wins, id) {
  const holes = wins.map(([m, w, z0, z1]) => { const e = Math.asin(w / r); return [m * A - e, m * A + e, z0, z1]; }); turned(F, c, [[r, FOOT], [r, z]], white, { sides: 48, holes });
  wins.forEach(([, w, z0, z1, o], i) => { const [p, q] = holes[i].map((a) => pt(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r)); win(F, between(p, q), [0, z0, 2 * w, z1, o], id + i); });
  if (!F.far) F.fine(() => { for (let y = Math.ceil(FOOT / .45) * .45; y < z - .1; y += .45) turned(F, c, [[r + .01, y - .007], [r + .01, y + .007]], joint, { sides: 48, holes }); });
}
function cone(F, c, r, z, tip) { const p = pt(...c); lathe(F, p, [[r + .02, z - .03], [r + .04, z + .02], [.03, tip]], slate, { sides: 26, turn: .1 }); turned(F, c, [[r - .34, z - .34], [r - .2, z - .3], [r - .16, z - .2], [r + .03, z - .14], [r + .03, z]], ledge, { sides: 48 }); }
function big(F) {
  const o = { cols: 2, rows: 4, lit: .5 }; drum(F, NORTH, 2.09, 19.35, [[141, .28, 17.2, 18.65, o], [186, .29, 17.1, 18.65, o]], 91); cone(F, NORTH, 2.38, 19.57, 23.4); if (F.far) return;
  // the small pointed gable on the cone over the southern window
  const a = 191 * A, t = Math.PI / 2 + a + TURN, c = pt(NORTH[0] + Math.cos(a) * 2.2, NORTH[1] + Math.sin(a) * 2.2), f = Object.assign((x, z, d = 0) => [c[0] + Math.cos(t) * x + Math.sin(t) * d, c[1] + Math.sin(t) * x - Math.cos(t) * d, z], { a: t }), g = ogive(0, .42, 19.5, 19.62, .78, 6), w = [[-.62, 19.5], [.62, 19.5], [.56, 19.75], [.36, 20.2], [0, 20.62], [-.36, 20.2], [-.56, 19.75]];
  F.shape(f, w, -1.3, .1, ledge); mould(F, f, g, [[.1, .1], [.1, .17], [.02, .17], [0, .1]], ledge, { n: 6 }); lathe(F, f(0, 0, .02), [[.03, 20.55], [.09, 20.66], [.09, 20.76], [.02, 20.9]], ledge, { sides: 7 });
  F.fine(() => { for (let i = 0; i < 7; i++) leaf(F, f, 0, 19.62, Math.PI * (.08 + .84 * i / 6), .36 + .16 * Math.sin(Math.PI * i / 6), .07, .11, .05, carved); lathe(F, f(0, 0, .12), [[.02, 19.55], [.09, 19.62], [.02, 19.7]], carved, { sides: 7 }); vane(F); });
}
function vane(F) {
  const p = pt(...NORTH), a = 100 * A, f = (x, z, d = 0) => [p[0] + Math.cos(a) * x + Math.sin(a) * d, p[1] + Math.sin(a) * x - Math.cos(a) * d, z]; lathe(F, p, [[.1, 23.3], [.05, 23.5], [.09, 23.62], [.02, 23.75], [.02, 25.36]], iron, { sides: 6 });
  both(F, f, [[-.03, 24.05], [.1, 24.12], [.12, 24.3], [.32, 24.42], [.36, 24.6], [.26, 24.78], [.2, 24.55], [.04, 24.6], [-.1, 24.78], [-.14, 24.98], [-.24, 24.95], [-.3, 24.86], [-.2, 24.82], [-.2, 24.5], [-.1, 24.3]], -.015, .015, iron); for (const x of [-.09, .09]) both(F, f, [[x - .015, 25.12], [x + .015, 25.12], [x + .015, 25.3], [x - .015, 25.3]], -.012, .012, iron); both(F, f, [[-.1, 25.1], [.1, 25.1], [.1, 25.14], [-.1, 25.14]], -.012, .012, iron);
}
function small(F) { drum(F, SOUTH, 2.36, 15.62, [[101.5, .27, 11.2, 11.65, { cols: 2, rows: 1 }]], 121); cone(F, SOUTH, 2.55, 15.85, 19.74); if (!F.far) lathe(F, pt(...SOUTH), [[.1, 19.66], [.05, 19.85], [.1, 19.95], [.02, 20.1], [.012, 20.6]], iron, { sides: 6 }); }
// the turret grows out of the corner in rings, and a silver cap like an onion holds the pole
function turret(F) {
  const c = POLE, n = { sides: 28 }; if (F.far) { turned(F, c, [[.02, 16.35], [.64, 17.15], [.64, 20.2]], white, n); turned(F, c, [[1.0, 20.25], [.5, 20.7], [.6, 21.3], [.08, 22.1], [.05, 26.3]], silver, n); return; }
  turned(F, c, [[.02, 16.32], [.16, 16.4], [.3, 16.52], [.32, 16.62], [.3, 16.68], [.46, 16.78], [.5, 16.9], [.48, 16.95], [.62, 17.05], [.7, 17.14], [.7, 17.26], [.62, 17.32], [.61, 18.88], [.7, 18.95], [.72, 19.06], [.7, 19.14], [.62, 19.2], [.61, 20.12], [.7, 20.2]], white, n); turned(F, c, [[.7, 20.18], [.98, 20.27], [1.02, 20.34], [.98, 20.42], [.62, 20.52], [.5, 20.66], [.48, 20.86], [.6, 21.12], [.6, 21.34], [.42, 21.58], [.24, 21.72], [.22, 21.8], [.28, 21.86], [.2, 21.96], [.1, 22.1], [.075, 22.2], [.045, 26.25]], silver, n); lathe(F, pt(...c), [[.045, 26.25], [.09, 26.32], [.02, 26.42]], silver, { sides: 7 });
}
export function base(s) { s.flag('canada', ...pt(...POLE), 26.1, 1.7); for (const [c, r, z] of [[NORTH, 2.09, 19], [SOUTH, 2.36, 15.6]]) s.solid(Array.from({ length: 12 }, (_, i) => pt(c[0] + Math.cos(i * 30 * A) * r, c[1] + Math.sin(i * 30 * A) * r)), z); }
export const parts = [make([...pt(...NORTH), 17], 7, big), make([...pt(...POLE), 20], 6, turret), make([...pt(...SOUTH), 14], 6, small)];
