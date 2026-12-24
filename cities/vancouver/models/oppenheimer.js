// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// David Oppenheimer, second mayor of Vancouver, in bronze at the English Bay entrance of Stanley Park. Charles Marega, 1911; he died in 1939, his
// copyright has ended. Place and height: federal laser scan. Shape: a photo on Flickr (8567, seen from the front left). Guessed: the back,
// and the lower part of the pedestal. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { place, stack } from '../../../src/world/plinth.js';
import { face } from '../../../src/world/figure.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: -1819.2, y: 652.4, radius: 5 };
const granite = { c: '#9d9a94', r: .86, finish: FINISH.concrete }, bronze = { c: '#46594f', r: .52, m: .4 }, tint = aged('#3d4c43', '#7fa595', '#1c2521', 1), plate = { c: '#45392c', r: .5, m: .45 }, B = { both: true }, { abs, max } = Math;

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

export function build(s) {
  const pt = place(at.x, at.y, .82, -.57), g = s.height([at.x, at.y]), z = (h) => g + h, S = 1.42, TOP = 2.16;
  stack(s, pt, 0, 0, [[z(-.3), 1.60], [z(.20), 1.60], [z(.20), 1.30], [z(.42), 1.30], [z(.46), 1.24], [z(.54), 1.02], [z(.60), .98], [z(1.72), .90], [z(1.74), .96], [z(1.80), 1.0], [z(1.88), 1.14], [z(1.98), 1.14], [z(2.03), .92], [z(2.10), .62], [z(TOP), .60]], granite);
  visited(s, [at.x, at.y], 120, [(d) => { stack(d, pt, 0, .455, [[z(.92), .62, .05], [z(1.46), .60, .05]], plate, { solid: false }); }]);
  statues(s, [at.x, at.y], [{ parts: bust(), at: pt(0, .02, z(TOP + .755 * S)), a: pt.angle, s: S, style: bronze, tint }], { reach: 200, fine: 26, coarse: 2.8 });
}
