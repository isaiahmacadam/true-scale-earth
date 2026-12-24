// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Search: a woman of bronze on a park bench by the Coal Harbour seawall, going through her bag for the glasses that sit on her head. J. Seward Johnson Jr., 1975;
// the work belongs to the artist's heirs and isn't covered by this project's licence. Place: OpenStreetMap. The Park Board's gardener often puts fresh roses in her hands, so in the growing season she has some. Pose: two photos on Flickr, from the front.
// Guessed: which way the bench looks, and her back. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { place, stack } from '../../../src/world/plinth.js';
import { face, hand, shoe } from '../../../src/world/figure.js';
import { plates } from '../../../src/world/plates.js';
import { visited } from '../../../src/world/later.js';

export const PLAIN = [];                              // 'search'
export const at = { x: -935.2, y: 938.6, radius: 4 };
const B = { both: true }, bronze = { c: '#4b4a3e', r: .46, m: .5 }, tint = aged('#454338', '#7d8a72', '#1e1f1a', .85), wood = { c: '#4e4335', r: .8 }, roses = ['#c23a5e', '#e08aa0', '#d8c4b4'].map((c) => ({ c, r: .8 })), leaf = { c: '#3c5a26', r: .9 }, iron = { c: '#15171a', r: .5, m: .4 }, { abs, cos, sin, PI, max } = Math;

export function woman() {
  const s = new Sculpt({ k: .022, cell: .0135 }), knit = [9, .012, .7, .5], drape = [7, .012, .4, .8];
  // hips and the trunk, leaning a little over the bag
  s.ball([0, .02, .545], [.20, .17, .125], { k: .04 }).limb([[0, .0, .58, .135], [0, .005, .74, .122], [0, .035, .90, .135], [0, .03, 1.00, .10]], { oval: [1.22, .86], k: .04, cloth: [8, .006, .5] }).ball([0, .092, .885], [.150, .070, .095], { k: .07 }).limb([[0, .10, .80, .105], [0, .085, .70, .110]], { oval: [1.3, .8], k: .05, cloth: [9, .009, .6, .4] }).limb([[0, .02, 1.02, .062], [0, .045, 1.12, .052]], { k: .035 });
  // the skirt over both thighs, falling from the knees in folds and hanging down at the sides
  s.limb([[.10, .06, .53, .10], [.085, .28, .535, .092], [.065, .47, .515, .082]], { ...B, k: .035 }).limb([[0, .14, .56, .105], [0, .30, .555, .098], [0, .47, .525, .085]], { flat: [[0, 0, 1], .72], k: .05 }).ball([0, .47, .53], [.15, .085, .07], { k: .05 });
  s.limb([[0, .46, .50, .098], [0, .49, .40, .110], [0, .48, .295, .125]], { oval: [1.45, .62], folds: [13, .012, .3, 2], k: .055 }).limb([[.165, .16, .47, .085], [.165, .30, .42, .115], [.150, .44, .39, .115]], { ...B, flat: [[1, .1, 0], .34], k: .035, cloth: [10, .012, 3, 3] });
  // buttons down the front, a small collar
  for (let i = 0; i < 6; i++) s.ball(s.onto([0, .19, .965 - i * .048]), .010, { k: .003 }); s.press([[.0, .17, .98], [.004, .175, .72]], .006, .004, { on: true }).limb([[.012, .085, 1.03, .012], [.055, .078, 1.045, .017], [.070, .02, 1.075, .014]], { ...B, k: .008, flat: [[0, 1, .4], .5] });
  s.part((x, y, z) => z - .285 - .018 * sin(x * 17 + y * 9), [-.4, .1, .1], [.4, .75, .32], { cut: true, k: .008 }).ball([0, .485, .27], [.13, .05, .05], { cut: true, k: .01 });
  // legs crossed below the knees, flat shoes
  s.limb([[.065, .45, .46, .055], [.035, .475, .30, .056], [-.03, .50, .12, .035], [-.035, .495, .075, .036]], { k: .02 }).limb([[-.065, .47, .46, .055], [.01, .545, .30, .055], [.075, .61, .125, .035], [.085, .605, .08, .036]], { k: .012 });
  s.in([-.035, .49, .087], [-.25, 1, 0], [0, 0, 1], .92, (q) => shoe(q, { turn: 1, wide: .88 })); s.in([.085, .60, .087], [.32, 1, 0], [0, 0, 1], .92, (q) => shoe(q, { turn: -1, wide: .88 }));
  // arms in short sleeves
  s.limb([[.165, .01, .955, .062], [.205, .04, .83, .056]], { ...B, k: .03, cloth: knit }).limb([[.20, .04, .84, .046], [.218, .085, .735, .043], [.155, .24, .69, .037], [.095, .325, .69, .027]], { k: .018 }).limb([[-.20, .04, .84, .046], [-.222, .09, .745, .043], [-.175, .25, .735, .037], [-.115, .345, .75, .027]], { k: .018 });
  // the cardigan round her shoulders, its empty sleeves hanging
  s.limb([[.055, -.035, 1.06, .045], [.145, -.045, 1.005, .068], [.222, -.025, .90, .070], [.238, .02, .74, .062], [.232, .04, .58, .062], [.215, .04, .45, .05]], { ...B, k: .022, cloth: knit }).limb([[0, -.07, 1.05, .075], [0, -.115, .90, .125], [0, -.12, .70, .135], [0, -.10, .54, .13]], { oval: [1.45, .52], k: .035, folds: [9, .010, .4, 1] });
  s.limb([[.06, .035, 1.065, .022], [.112, .085, .985, .020], [.165, .10, .86, .019], [.175, .115, .70, .018]], { ...B, k: .012, flat: [[1, -.4, 0], .6] });
  // the bag, knitted and wide open, a purse sticking out of it
  s.ball([-.03, .37, .625], [.128, .080, .085], { k: .014 }).ball([-.03, .375, .705], [.095, .052, .055], { cut: true, k: .012 }); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; s.ball([-.03 + cos(a) * .112, .372 + sin(a) * .066, .682 + .008 * (i % 2)], [.019, .017, .015], { k: .008 }); } for (let j = 0; j < 4; j++) s.press(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [-.03 + cos(a) * .14, .37 + sin(a) * .10, .58 + j * .027]; }), .008, .005, { on: true });
  s.block([.035, .345, .73], [.045, .010, .062], { turn: [.2, .15, -.2], round: .01, k: .005 });
  const h = new Sculpt({ k: .018, cell: .0068 });
  h.in([.088, .338, .692], [-.25, .2, 1], [-.75, .65, .12], .94, (q) => hand(q, { turn: 1, curl: .42, spread: .1, thumb: .8 })); h.in([-.108, .355, .748], [.5, -.7, .1], [.55, .25, -.75], .94, (q) => hand(q, { turn: -1, curl: .38, spread: .12, thumb: .7 }));
  h.in([0, .075, 1.215], [-.55, 1, -.36], [-.06, .30, 1], .97, (q) => {
    // short curls, thick all round, the glasses pushed up into them
    q.limb([[0, -.045, .03, .088], [0, -.02, .062, .088]], { k: .01 }); for (let i = 0; i < 46; i++) { const u = 1 - (i + .5) / 46 * 1.55, t = i * 2.39996, r = Math.sqrt(1 - u * u), x = cos(t) * r, y = sin(t) * r; if (y > .30 && u < .52) continue; if (u < -.25 && y > -.1) continue; q.ball([x * .098, -.030 + y * .104, .040 + u * .100], [.027, .027, .025], { k: .010 }); }
    face(q, { neck: .10, jaw: .9, age: .5 }); q.ball([.0, .102, -.062], [.018, .005, .006], { k: .005 });
    for (const e of [-1, 1]) { const n = 14, ring = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI; return [e * .040 + cos(a) * .031, .072 - sin(a) * .015, .128 + sin(a) * .026, .0052]; }); q.limb(ring, { k: .003 }).ball([e * .040, .068, .126], [.029, .010, .024], { k: .003, turn: [0, .5, 0] }).limb([[e * .072, .070, .130, .005], [e * .100, -.01, .085, .005]], { k: .003 }); } q.limb([[-.010, .076, .130, .005], [.010, .076, .130, .005]], { k: .003 });
  });
  return [s, h];
}

export function build(s) {
  const pt = place(at.x, at.y, .81, -.58), g = s.height([at.x, at.y]), z = (h) => g + h, box = (d, u0, u1, v0, v1, h0, h1, style, lean = 0) => { const q = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], P = ([u, v], h, o) => pt(u, v - o, z(h)); for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; d.panel(P(a, h0, 0), P(b, h0, 0), P(b, h1, lean), P(a, h1, lean), style); } d.panel(...q.map((p) => P(p, h1, lean)), style); d.panel(...[...q].reverse().map((p) => P(p, h0, 0)), style); };
  s.solid([[-1.2, -.3], [1.2, -.3], [1.2, .24], [-1.2, .24]].map(([u, v]) => pt(u, v)), z(.45));
  visited(s, [at.x, at.y], 160, [(d) => {
    for (let i = 0; i < 5; i++) box(d, -1.2, 1.2, -.20 + i * .085, -.13 + i * .085, .405, .435, wood); for (const h of [.58, .74]) box(d, -1.2, 1.2, -.262 - (h - .5) * .22, -.236 - (h - .5) * .22, h, h + .09, wood, .02);
    for (const u of [-1.08, 1.08]) { const w = .022, leg = (a, b, r = .024) => { const [v0, h0] = a, [v1, h1] = b, l = Math.hypot(v1 - v0, h1 - h0), x = -(h1 - h0) / l * r, y = (v1 - v0) / l * r, q = [[v0 - x, h0 - y], [v1 - x, h1 - y], [v1 + x, h1 + y], [v0 + x, h0 + y]], L = q.map(([v, h]) => pt(u - w, v, z(h))), R = q.map(([v, h]) => pt(u + w, v, z(h))); d.panel(L[3], L[2], L[1], L[0], iron); d.panel(...R, iron); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; d.panel(R[n], R[k], L[k], L[n], iron); } };
      for (const line of [[[-.22, .385], [.20, .385], [.235, .34], [.215, .20], [.27, .03], [.32, .0]], [[-.32, .86], [-.255, .52], [-.215, .36], [-.20, .20], [-.27, .03], [-.33, .0]]]) for (let i = 0; i + 1 < line.length; i++) leg(line[i], line[i + 1]); }
  }]);
  visited(s, [at.x, at.y], 60, [(d) => { const P = plates(d, (p) => p); [[0, 0, 0], [.045, .02, -.012], [-.04, .025, -.008], [.01, .05, -.02], [-.02, -.035, -.014], [.04, -.03, -.02]].forEach(([u, v, h], i) => { const p = [-.665 + u, .27 + v, .80 + h]; P.cap(pt(p[0], p[1], z(p[2])), [.027, .027, .022], roses[i % 3], { m: 9, n: 5 }); P.cap(pt(p[0], p[1], z(p[2] + .012)), [.014, .014, .014], roses[(i + 1) % 3], { m: 7, n: 4 }); P.plate([[p[0] + u * .5, p[1] + v * .5, p[2] - .02], [p[0] + u + .01, p[1] + v, p[2] - .012], [p[0] + u * 1.7 + .01, p[1] + v * 1.7, p[2] - .03]].map(([a, b, c]) => pt(a, b, z(c))), [.012, .03, .004], [0, 0, 1], leaf, { m: 2 }); }); }]);
  if (PLAIN.includes('search')) { stack(s, pt, -.62, .0, [[z(.44), .4, .3], [z(1.3), .3, .25]], { c: '#8f8c86', r: .9 }); return; }
  statues(s, [at.x, at.y], [{ parts: woman(), at: pt(-.62, -.10, g), a: pt.angle, s: 1, style: bronze, tint }], { reach: 150, fine: 22, coarse: 2.8 });
}
