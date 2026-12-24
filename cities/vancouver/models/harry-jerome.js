// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Harry Jerome, sprinter from Vancouver, at the finish line: a bronze larger than life on a long block of pale granite, looking over the harbour's
// path near Brockton Point. Jack Harman, 1986. Shown as it looks from the public path by a decision of the project (see CREDITS.md, "Public artworks"):
// the work belongs to the artist's heirs and isn't covered by this project's licence. 'jerome' in PLAIN puts a plain shape in its place. Place, height and
// base: federal laser scan. Pose: photos on Wikimedia Commons (Dietmar Rabich 2022, and others). Guessed: his left arm and the words, left out.
// 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { place, stack } from '../../../src/world/plinth.js';
import { face, hand } from '../../../src/world/figure.js';

export const PLAIN = [];
const B = { both: true }, bronze = { c: '#3f4a44', r: .5, m: .45 }, tint = aged('#36403a', '#6d8278', '#171d1a', .8), granite = { c: '#b0ada6', r: .8 }, plate = { c: '#4b3d2c', r: .45, m: .6 };

export const at = { x: 142.8, y: 1514.8, radius: 5 };

// The ball of the foot he pushes off from is the origin, y the way he runs, x his right. A man of 1.8 m before scaling
export function sprinter() {
  const s = new Sculpt({ k: .025, cell: .0135 }), h = new Sculpt({ k: .018, cell: .0068 }), on = { on: true };
  // left leg: straight, up on its toes
  s.limb([[-.06, .37, .92, .092], [-.05, .245, .71, .092], [-.04, .10, .49, .066]], { k: .04 }).limb([[-.04, .10, .49, .060], [-.035, .035, .37, .070], [-.03, -.05, .16, .036]], { k: .03 }).ball([-.035, .165, .62], [.055, .05, .13], { k: .04 });
  s.limb([[-.03, -.058, .15, .037], [-.03, -.03, .075, .036], [-.03, .02, .03, .034], [-.03, .085, .018, .022]], { k: .025 }).limb([[-.05, .02, .026, .03], [-.05, .09, .015, .017]], { k: .012 });
  // right leg: the knee far ahead, the foot still behind him
  s.limb([[.085, .40, .93, .098], [.10, .50, .75, .092], [.10, .60, .575, .064]], { k: .04 }).limb([[.10, .60, .575, .062], [.095, .42, .60, .070], [.08, .13, .655, .036]], { k: .03 }).ball([.095, .43, .565], [.045, .13, .05], { k: .04 });
  s.limb([[.08, .115, .655, .038], [.078, .06, .63, .036], [.075, -.03, .565, .033], [.075, -.085, .52, .023]], { k: .025 });
  // hips, belly, chest thrown forward
  s.ball([0, .375, .97], [.155, .125, .13], { k: .05 }).ball([.07, .30, .95], [.085, .08, .10], { ...B, k: .05 }).limb([[0, .40, 1.0, .118], [0, .47, 1.13, .120], [0, .57, 1.29, .146], [0, .625, 1.42, .115]], { oval: [1.2, .9], k: .05 });
  s.in([0, .58, 1.33], [0, .9, -.38], [0, .38, .92], 1, (q) => { q.ball([.075, .085, .02], [.085, .05, .07], { ...B, k: .035 }).ball([.165, -.01, .12], [.072, .07, .072], { ...B, k: .06 }).ball([.085, -.09, .03], [.085, .04, .11], { ...B, k: .045 }).limb([[0, .0, .14, .06], [0, .03, .25, .056]], { k: .045 }); });
  // shorts with a slit at the side, the vest with its wide neck and arm holes
  // the legs of the shorts end in a straight hem: each is a cone cut off across the thigh
  const short = (a, b, r0, r1) => { const d = [0, 1, 2].map((i) => b[i] - a[i]), l = Math.hypot(...d), u = d.map((v) => v / l); s.part((x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]], t = p[0] * u[0] + p[1] * u[1] + p[2] * u[2], q = Math.hypot(p[0] - u[0] * t, p[1] - u[1] * t, p[2] - u[2] * t), g = Math.atan2(p[0], p[1]); return Math.max((q - r0 - (r1 - r0) * t / l - .007 * Math.sin(g * 6 + t * 9) * t / l) * .93, t - l, -t - .05); }, a.map((v, i) => Math.min(v, b[i]) - r1 * 1.1), a.map((v, i) => Math.max(v, b[i]) + r1 * 1.1), { k: .006 }); };
  short([-.068, .372, .925], [-.052, .262, .745], .112, .124); short([.088, .395, .93], [.10, .492, .765], .116, .126); s.limb([[0, .405, 1.03, .126], [0, .417, 1.06, .124]], { oval: [1.24, .96], k: .006 });
  s.in([0, .58, 1.33], [0, .9, -.38], [0, .38, .92], 1, (q) => { q.press([[.085, .0, .2], [.075, .08, .13], [0, .11, .07], [-.075, .08, .13], [-.085, .0, .2]], .016, .008, on).press([[-.09, .12, -.14], [.02, .13, -.18], [.1, .12, -.13]], .03, .007, on).press([[0, .13, .06], [0, .12, -.12]], .035, .008, on).press([[0, -.12, .12], [0, -.1, -.2]], .035, .010, on); });
  // both arms thrown back, the right one stretched out
  s.limb([[.175, .615, 1.455, .062], [.27, .42, 1.455, .056], [.33, .285, 1.44, .045]], { k: .04 }).limb([[.33, .285, 1.44, .046], [.35, .19, 1.43, .047], [.36, .01, 1.40, .028]], { k: .025 }).ball([.235, .49, 1.44], [.05, .09, .048], { k: .03 });
  s.limb([[-.175, .615, 1.455, .062], [-.30, .46, 1.37, .055], [-.375, .355, 1.30, .044]], { k: .04 }).limb([[-.375, .355, 1.30, .045], [-.36, .27, 1.26, .046], [-.29, .13, 1.17, .028]], { k: .025 });
  h.in([.362, -.005, 1.397], [-.2, -.2, -1], [.03, -1, -.05], 1, (q) => hand(q, { turn: 1, curl: .42, spread: .14, thumb: .8 })); h.in([-.285, .118, 1.162], [1, .3, -.2], [.35, -.85, -.42], 1, (q) => hand(q, { turn: -1, curl: .55, spread: .08, thumb: .6 }));
  // short hair, the face straight ahead
  h.in([0, .785, 1.625], [0, 1, .02], [0, .06, 1], 1.06, (q) => {
    q.limb([[0, -.045, .03, .091], [0, -.02, .054, .0915]], { k: .006, cloth: [22, .004, 1.4, 1.1] }).ball([0, .10, .0], [.085, .062, .095], { cut: true, k: .008 }); face(q, { neck: false, jaw: 1.05, nose: 1, brow: 1 }); q.limb([[.074, .03, .035, .014], [.078, .016, .01, .010]], { ...B, k: .012 });
  });
  s.limb([[0, .64, 1.45, .085], [0, .72, 1.535, .070], [0, .755, 1.60, .064]], { k: .04 }); return { parts: [s, h], style: bronze, tint };
}

export function build(s) {
  const pt = place(at.x, at.y, -.94, .34), g = s.height([at.x, at.y]), z = (h) => g + h, top = 1.05, a = pt.angle;
  // `pt` looks the way he runs: the block is long in that direction
  stack(s, pt, 0, 0, [[z(-.4), 1.22, 2.6], [z(top - .02), 1.22, 2.6], [z(top), 1.18, 2.56]], granite);
  s.panel(pt(.3, 1.312, z(.42)), pt(-.3, 1.312, z(.42)), pt(-.3, 1.312, z(.9)), pt(.3, 1.312, z(.9)), plate); s.panel(pt(-.3, 1.312, z(.42)), pt(.3, 1.312, z(.42)), pt(.3, 1.312, z(.9)), pt(-.3, 1.312, z(.9)), plate);
  if (PLAIN.includes('jerome')) { const p = pt(0, 0); s.kit.cyl(.34, .3, 2.1, 14, bronze, p[0], z(top + 1.05), -p[1]); return; }
  statues(s, [at.x, at.y], [{ ...sprinter(), at: pt(0, -.62, z(top - .014)), a, s: 1.2 }], { reach: 300, fine: 45 });
}
