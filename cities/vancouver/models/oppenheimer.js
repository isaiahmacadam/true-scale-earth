// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// David Oppenheimer, second mayor of Vancouver, in bronze at the English Bay entrance of Stanley Park. Charles Marega, 1911; he died in 1939, his
// copyright has ended. Place and height: federal laser scan. Bust, pedestal and lettering: Wikimedia Commons, category "Bust of David Oppenheimer, Stanley
// Park". Guessed: the back. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { place, stack } from '../../../src/world/plinth.js';
import { face } from '../../../src/world/figure.js';
import { Front, frame } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: -1819.2, y: 652.4, radius: 5 };
const granite = { c: '#9d9a94', r: .86, finish: FINISH.concrete }, bronze = { c: '#46594f', r: .52, m: .4 }, tint = aged('#3d4c43', '#7fa595', '#1c2521', 1), plate = { c: '#2f2c28', r: .5, m: .45 }, B = { both: true }, { abs, max } = Math;

export function bust() {
  const s = new Sculpt({ k: .02, cell: .0125 }), wool = [9, .010, .9, .5];
  // the body, cut off across the upper arms and rounded off below the chest
  s.limb([[0, .0, -.60, .10], [0, .01, -.50, .155], [0, .0, -.36, .182], [0, -.01, -.24, .165]], { oval: [1.28, .82], k: .03, cloth: [6, .008, .6, .3] }).ball([.19, -.035, -.245], [.10, .09, .09], { ...B, k: .07 }).limb([[.21, -.035, -.24, .092], [.245, -.02, -.36, .085]], { ...B, k: .04, cloth: wool }).limb([[0, -.03, -.20, .10], [0, -.03, -.13, .075]], { k: .05 }).limb([[0, -.03, -.16, .066], [0, -.01, .0, .058]], { k: .03 });
  s.block([.40, 0, -.30], [.11, .3, .40], { ...B, cut: true, turn: [0, .28, 0], round: .02, k: .012 }).block([.30, 0, -.62], [.22, .3, .16], { ...B, cut: true, turn: [0, -.72, 0], round: .03, k: .03 });
  const body = [...s.parts], form = (x, y, z) => s.at(x, y, z, body), lo = [-.32, -.02, -.66], hi = [.32, .3, -.06];
  // waistcoat, coat with broad lapels, a badge on the left one
  s.sheet(form, [[0, -.60], [.12, -.60], [.12, -.18], [.055, -.16], [0, -.30]], .008, lo, hi, { round: .006 }); s.press([[0, .19, -.30], [0, .19, -.58]], .006, .005, { on: true }); for (let i = 0; i < 4; i++) s.ball([-.014, .158 + .004 * i, -.34 - i * .055], .0085, { k: .003 });
  s.sheet(form, [[.075, -.12], [.062, -.32], [.085, -.60], [.34, -.62], [.34, -.05], [.09, -.05]], .020, [-.34, -.3, -.66], hi, { round: .009 }).sheet(form, [[.055, -.10], [.05, -.28], [.078, -.47], [.135, -.36], [.158, -.26], [.112, -.245], [.140, -.205], [.105, -.10]], .036, lo, hi, { round: .008 }).ball([-.115, .135, -.285], [.017, .014, .017], { k: .004 });
  s.limb([[-.080, .025, -.115, .024], [-.075, -.07, -.10, .03], [0, -.115, -.095, .032], [.075, -.07, -.10, .03], [.080, .025, -.115, .024]], { k: .012 }).limb([[-.050, .055, -.115, .020], [-.04, -.03, -.11, .035], [.04, -.03, -.11, .035], [.050, .055, -.115, .020]], { k: .012 });
  s.press([[-.16, .1, -.30], [-.20, .08, -.44], [-.17, .1, -.56]], .022, .010, { on: true }).press([[.17, .1, -.33], [.15, .12, -.48], [.18, .1, -.58]], .022, .010, { on: true });
  // the bow, its ends hanging
  s.limb([[0, .092, -.128, .014], [.036, .098, -.114, .021], [.066, .084, -.122, .013]], { ...B, k: .006 }).ball([0, .104, -.128], [.016, .014, .016], { k: .004 }).limb([[.006, .106, -.14, .011], [.026, .130, -.205, .016]], { ...B, k: .005 });
  // the foot, a block of bronze
  s.limb([[0, -.035, -.60, .085], [0, -.035, -.70, .082]], { flat: [[0, 1, 0], .8], square: true, k: .02 }).block([0, -.03, -.735], [.125, .105, .022], { round: .006, k: .006 });
  const h = new Sculpt({ k: .02, cell: .0068 });
  h.in([0, .018, .058], [-.22, 1, .02], [0, -.02, 1], 1, (q) => {
    q.limb([[0, -.040, .018, .090], [0, -.026, .052, .091]], { cloth: [13, .010, .8, .8] }).ball([0, .108, .020], [.082, .060, .092], { cut: true, k: .012 }); for (let i = 0; i < 6; i++) { const x = -.06 + i * .024; q.limb([[x * 1.05, .040 - abs(x) * .5, .108 - abs(x) * .35, .015], [x * 1.1 + .008, .0, .138 - abs(x) * .45, .019], [x * 1.15, -.05, .132 - abs(x) * .4, .015]], { k: .009 }); } face(q, { neck: .12, jaw: 1.06, nose: 1.15, brow: 1.5, age: 1 });
    q.limb([[.076, .008, .035, .014], [.077, .014, -.005, .012], [.066, .028, -.05, .014]], { ...B, k: .012, cloth: [16, .006, 1] });
    // short beard round the chin, the moustache over it
    q.limb([[.062, .036, -.060, .013], [.046, .060, -.094, .019], [.0, .083, -.112, .024]], { ...B, k: .014, cloth: [18, .007, .6, .4] }).limb([[0, .092, -.086, .015], [0, .089, -.118, .022], [0, .078, -.145, .012]], { k: .012, cloth: [18, .007, .3] }).limb([[.002, .102, -.043, .010], [.026, .094, -.050, .0125], [.048, .078, -.070, .009], [.054, .070, -.084, .004]], { ...B, k: .006, cloth: [20, .004, 2] });
    q.limb([[.008, .096, .034, .009], [.036, .088, .036, .011], [.060, .062, .024, .008]], { ...B, k: .006 }).press([[.006, .10, .045], [.008, .094, .066]], .006, .003, B);
  });
  return [s, h];
}

// Stone with a step cut out of each upright corner. rows: [height, width, how deep the step goes]
function notched(s, pt, rows, style, top = true) {
  const R = rows.map(([z, w, n]) => { const h = w / 2, i = h - n; return [[-i, h], [i, h], [i, i], [h, i], [h, -i], [i, -i], [i, -h], [-i, -h], [-i, -i], [-h, -i], [-h, i], [-i, i]].map(([u, v]) => pt(u, v, z)); });
  for (let j = 0; j + 1 < R.length; j++) for (let k = 0; k < 12; k++) { const n = (k + 1) % 12; s.panel(R[j][k], R[j][n], R[j + 1][n], R[j + 1][k], style); }
  if (top) { const [a, b, c, d, e, f, g, h, i, l, m, n] = R.at(-1); for (const q of [[a, b, c, n], [n, c, f, i], [i, f, g, h], [c, d, e, f], [m, n, i, l]]) s.panel(...q, style); }
}

export function build(s) {
  const pt = place(at.x, at.y, .82, -.57), g = s.height([at.x, at.y]), z = (h) => g + h, S = 1.18, TOP = 2.42, foot = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [z(.68 + .34 * t), .92 + .26 * (1 - t) ** 2.4, .045 + .03 * (1 - t)]; });
  stack(s, pt, 0, 0, [[z(-.3), 3.1], [z(.10), 3.1]], granite); for (const [w, h] of [[1.92, .36], [1.50, .60]]) s.solid([[-w / 2, -w / 2], [w / 2, -w / 2], [w / 2, w / 2], [-w / 2, w / 2]].map(([u, v]) => pt(u, v)), z(h)); s.solid([[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([u, v]) => pt(u, v)), z(TOP));
  notched(s, pt, [[z(.10), 1.92, .16], [z(.35), 1.92, .16], [z(.36), 1.90, .16]], granite); notched(s, pt, [[z(.36), 1.50, .15], [z(.59), 1.50, .15], [z(.60), 1.48, .15]], granite);
  // on each side a sloping stone in front of the shaft
  for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const q = (u, v, h) => pt(a * u - b * v, b * u + a * v, z(h)), W = .56, U = .50; s.panel(q(-W, .80, .36), q(W, .80, .36), q(W, .80, .44), q(-W, .80, .44), granite); s.panel(q(-W, .80, .44), q(W, .80, .44), q(U, .585, .61), q(-U, .585, .61), granite); s.panel(q(W, .80, .36), q(W, .5, .36), q(W, .585, .61), q(W, .80, .44), granite); s.panel(q(-W, .5, .36), q(-W, .80, .36), q(-W, .80, .44), q(-W, .585, .61), granite); }
  // the shaft, spreading at the foot in a curve, and its cap
  notched(s, pt, [[z(.60), 1.18, .075], ...foot, [z(1.5), .80, .045], [z(2.04), .68, .045], [z(2.07), .70, .045], [z(2.12), .79, .05], [z(2.15), .87, .055], [z(2.26), .87, .055], [z(2.28), .80, .055], [z(2.30), .66, .04], [z(2.37), .58, .02], [z(TOP), .46, .01]], granite);
  visited(s, [at.x, at.y], 60, [(d) => {
    const D = new Front(d), wide = (h) => (h > 1.5 ? .80 - .12 * (h - 1.5) / .54 : .92 - .12 * (h - 1.02) / .48) / 2; for (const [t, h, size] of [['DAVID', 1.74, .072], ['OPPENHEIMER', 1.63, .072], ['1834-1897', 1.55, .045], ['MAYOR', 1.45, .058], ['OF', 1.375, .042], ['VANCOUVER', 1.28, .062], ['1888', 1.20, .045], ['1889', 1.12, .045], ['1890', 1.04, .045], ['1891', .96, .045]]) { const f = frame(pt(-.35, wide(h) + .004), pt(.35, wide(h) + .004)); letters(D, f, t, (f.l - textWidth(t, size)) / 2, z(h), size, 0, plate, 1.35); } D.done();
  }]);
  statues(s, [at.x, at.y], [{ parts: bust(), at: pt(0, .02, z(TOP + .755 * S)), a: pt.angle, s: S, style: bronze, tint }], { reach: 200, fine: 26, coarse: 2.8 });
}
