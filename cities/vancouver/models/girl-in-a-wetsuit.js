// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Girl in a Wetsuit: a life-size bronze on a boulder off the seawall, with the mask pushed up on her forehead and fins on her feet. Elek Imredy,
// 1972. Shown as it looks from the public path by a decision of the project (see CREDITS.md, "Public artworks"): the work belongs to the artist's
// heirs and isn't covered by this project's licence. 'wetsuit' in PLAIN puts a plain shape in its place. The boulder's outline and height, and that of
// her head: federal laser scan. Pose: photos on Wikimedia Commons (Dietmar Rabich 2022, and others). Guessed: her back and the far side of the
// boulder. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { face, hand } from '../../../src/world/figure.js';
import { FINISH } from '../../../src/world/site.js';
import * as THREE from 'three';

export const PLAIN = [];
const { sin, max, min, abs, hypot } = Math, B = { both: true }, bronze = { c: '#4f7f74', r: .5, m: .45 }, rock = { c: '#8f8878', r: .95, finish: FINISH.concrete }, green = aged('#3f6b62', '#7fae9c', '#1d3230', 1);

export const at = { x: -353.9, y: 2004.3, radius: 5 };

// Seated: the spot she sits on is the origin, y is where her legs point, her left hand (-x) rests on the stone, the right one on her knee
export function girl() {
  const s = new Sculpt({ k: .02, cell: .0125 }), h = new Sculpt({ k: .015, cell: .0054 }), on = { on: true };
  // hips and upper body, turned a little to her left, a slim waist
  s.ball([0, .0, .095], [.165, .135, .11], { k: .05 }).limb([[0, 0, .12, .118], [0, -.018, .26, .098], [-.004, -.012, .38, .112], [-.004, -.03, .50, .10]], { oval: [1.12, .88], k: .04 });
  s.in([-.004, -.02, .4], [-.55, .83, .06], [0, -.06, 1], 1, (q) => { q.ball([.058, .05, .012], [.066, .052, .068], { ...B, k: .05 }).ball([.115, -.005, .095], [.075, .062, .055], { ...B, k: .05 }).ball([.07, -.06, .04], [.075, .04, .09], { ...B, k: .04 }).limb([[0, -.01, .12, .055], [0, .004, .2, .049]], { k: .035 }).press([[.062, .02, .17], [.045, .07, .12], [0, .10, .04], [-.045, .07, .12], [-.062, .02, .17]], .012, .006, on).press([[0, .10, .04], [0, .1, -.18]], .010, .004, on); });
  // legs: the left one in front of the viewer, the right knee drawn up
  s.limb([[-.075, .04, .098, .092], [-.10, .24, .13, .083], [-.105, .455, .165, .062]], { k: .03 }).limb([[-.105, .455, .165, .062], [-.09, .56, .06, .062], [-.05, .80, -.185, .038], [-.045, .85, -.22, .038]], { k: .02 });
  s.limb([[.08, .04, .11, .092], [.095, .21, .27, .082], [.10, .36, .43, .062]], { k: .03 }).limb([[.10, .36, .43, .062], [.095, .43, .30, .062], [.075, .575, .02, .038], [.07, .60, -.05, .040]], { k: .02 });
  // fins: a shoe with a wide ribbed blade
  for (const [p, d, e] of [[[-.045, .84, -.21], [.10, .82, -.56], -1], [[.07, .60, -.045], [-.02, .85, -.5], 1]]) s.in(p, d, [d[0] * .5, .55, .83], 1, (q) => {
    q.limb([[0, -.03, -.03, .042], [0, .10, -.035, .046]], { oval: [1.1, 1], k: .02 }).limb([[0, .10, -.045, .056], [0, .24, -.05, .085], [0, .36, -.055, .098]], { flat: [[0, 0, 1], .13], k: .012, square: true });
    for (const x of [-1, 0, 1]) q.limb([[x * .035, .08, -.036, .011], [x * .078, .35, -.047, .008]], { k: .006 });
  });
  // arms: one straight down to the stone, one over the knee
  s.limb([[-.128, -.088, .505, .052], [-.185, -.165, .29, .043], [-.19, -.215, .06, .031]], { k: .03 }); s.limb([[.115, .075, .505, .052], [.185, .235, .36, .044]], { k: .03 }).limb([[.185, .235, .36, .044], [.15, .345, .44, .038], [.105, .435, .445, .030]], { k: .01 });
  h.in([-.19, -.22, .035], [.25, .75, -.55], [-.25, -.5, -.75], .93, (q) => hand(q, { turn: -1, curl: .12, spread: .07, thumb: .5 })); h.in([.10, .445, .435], [-.1, -.8, -.45], [-.1, .45, -.9], .93, (q) => hand(q, { turn: 1, curl: .1, spread: .05, thumb: .4 }));
  // the wetsuit: hem of the jacket, open collar, seam down the front, cuffs
  s.limb([[0, .0, .155, .126], [0, 0, .172, .122]], { oval: [1.16, .98], k: .006 });
  // head: hair pulled back into a tail, the mask up on the forehead, eyes on the shore
  h.in([-.015, .012, .715], [-.16, 1, 0], [0, .02, 1], .94, (q) => {
    q.limb([[0, -.03, .035, .093], [0, -.02, .05, .092]], { k: .012, cloth: [16, .004, .2, 1.6] }).ball([0, .098, .0], [.08, .06, .088], { cut: true, k: .01 }); face(q, { neck: .10, jaw: .7, nose: .3, brow: .2 }); q.ball([.036, .05, -.046], [.026, .026, .042], { ...B, k: .03 }).ball([0, .07, -.09], [.018, .02, .02], { k: .02 }).limb([[-.017, .089, -.0605, .0045], [0, .1, -.061, .0062], [.017, .089, -.0605, .0045]], { k: .006 }); q.limb([[.072, .03, .045, .018], [.077, .01, .02, .014]], { ...B, k: .014 });
    q.limb([[0, -.10, .0, .034], [0, -.128, -.05, .030], [0, -.118, -.13, .022], [0, -.10, -.19, .012]], { k: .02, cloth: [18, .005, .5, .5] }).ball([0, -.108, -.004], [.03, .022, .02], { k: .008 });
    // the mask with its glass, and the strap round the back of her head
    q.limb([[-.038, .098, .098, .033], [0, .108, .102, .035], [.038, .098, .098, .033]], { flat: [[0, .45, .9], .42], k: .008, square: true }).limb([[-.036, .104, .112, .025], [0, .115, .116, .026], [.036, .104, .112, .025]], { flat: [[0, .45, .9], .3], cut: true, k: .004 });
    q.press([[-.07, .05, .085], [-.095, -.01, .055], [-.07, -.08, .035], [0, -.115, .03], [.07, -.08, .035], [.095, -.01, .055], [.07, .05, .085]], .009, -.005, on);
  });
  return { parts: [s, h], style: bronze, tint: green };
}

// The boulder in the same frame, 1.9 m from its top to the mean level of the sea
const C = new THREE.Color(), [sand, rust, moss, black, shell] = ['#8d8067', '#9a6238', '#59633a', '#2c2f26', '#a39f90'].map((c) => new THREE.Color(c));
export function boulder() {
  const s = new Sculpt({ k: .25, cell: .07, even: true }), wave = (x, y, z) => .5 * sin(x * 3.1 + 1.7 * sin(y * 2.3 + z)) + .3 * sin(y * 5.3 + z * 3.7 + 2 * sin(x * 2.9)) + .2 * sin(z * 9 + x * 7 + 1.3 * sin(y * 8));
  const e = (x, y, z) => { const a = (x + .1) / 1.72, b = (y - .28) / 1.95, c = (z + 1.75) / 1.76, r = hypot(a, b, c); return (r - 1) * 1.5; };
  // steep behind her, a long slope where her legs lie, and a flat place to sit on
  s.part((x, y, z) => max(e(x, y, z), (-y - 1.02 + z * .22) * .9, (z + .02 + max(y - .25, 0) * .43 + max(-y - .12, 0) * .28 + abs(x) * .10) * .9, z < -1.2 ? hypot(max(abs(x) - 1.35, 0), max(abs(y - .3) - 1.4, 0)) - .35 : -9) + .035 * wave(x, y, z) * min(1, .15 + hypot(x, y - .2) * .9), [-2, -1.8, -3.4], [2, 2.5, .1]);
  const tint = (o, up, x, y, z) => { const n = wave(x * 1.3, y * 1.3, z * 1.3) * .5 + .5, m = wave(x * 6, y * 6, z * 6) * .5 + .5, w = (v) => max(0, min(1, v)); return C.copy(sand).lerp(rust, w((-y - .2) * 1.2) * w(z + 1.5) * n).lerp(moss, w((y - .1) * 1.3) * w(1.3 - n) * w(up * 1.5)).lerp(black, w((-.55 - z + n * .5) * 2.2) * .85).lerp(shell, w((-1.05 - z + n * .4) * 2.5) * w(m * 1.5) * .8).lerp(black, w((-1.75 - z) * 2.5) * .9).multiplyScalar((.55 + .45 * o) * (.86 + .28 * m)); };
  return { parts: s, style: rock, tint };
}

export function build(s) {
  const z = 1.93, a = 2.72, list = [{ ...boulder(), at: [-353.9, 2004.05, z], a }]; if (PLAIN.includes('wetsuit')) s.kit.cyl(.26, .2, .85, 14, bronze, -353.9, z + .4, -2004.05); else list.push({ ...girl(), at: [-353.9, 2004.05, z + .015], a, s: 1.03 });
  statues(s, [at.x, at.y], list, { reach: 420, fine: 48 });
}
