// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A-maze-ing Laughter: fourteen bronze men who laugh, each in a pose of its own. Yue Minjun, 2009, brought here by the Vancouver Biennale and
// since 2012 here to stay. Shown as it looks from the public square by a decision of the project (see CREDITS.md, "Public artworks"): the
// work belongs to the artist and isn't covered by this project's licence. 'laughter' in PLAIN puts plain rounded pillars in its place.
// Places and heights: federal laser scan. Poses: photos on Wikimedia Commons (Xicotencatl 2013, GoToVan 2012 and 2016, Joe Mabel, and others).
// Which pose stands where and which way it looks is partly guessed. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { hand } from '../../../src/world/figure.js';

export const PLAIN = [];
const { sin, cos, hypot, max, abs } = Math, B = { both: true }, bronze = { c: '#4d382c', r: .3, m: .72 }, tint = aged('#50392d', '#8a7160', '#1b120e', .75);

export const at = { x: -1520.9, y: 335.4, radius: 12 };

// The same laughing head on all of them: eyes shut, cheeks pushed up, the mouth wide open. The middle between the ears is the origin
function laughing() {
  const q = new Sculpt({ k: .012, cell: .0092 }), k = (v) => ({ k: v });
  q.ball([0, -.012, .028], [.098, .108, .098]).ball([0, .02, -.04], [.09, .078, .088], k(.05)).limb([[-.045, .05, -.105, .03], [0, .066, -.112, .032], [.045, .05, -.105, .03]], k(.03));
  // the edge of the short hair
  q.press([[0, .088, .088], [.03, .086, .087], [.062, .066, .078], [.078, .046, .05], [.086, .04, .015], [.092, .024, -.02]], .009, .006, { ...B, on: true });
  // brow drawn together, cheeks, eyelids
  q.ball([.03, .082, .047], [.026, .02, .024], { ...B, k: .012 }).limb([[.012, .094, .03, .010], [.036, .092, .042, .010], [.066, .068, .034, .010]], { ...B, k: .01 }).press([[0, .1, .066], [0, .104, .03]], .012, .004, { on: true });
  q.ball([.056, .066, -.026], [.034, .032, .028], { ...B, k: .014 }).ball([.041, .084, .012], [.024, .017, .0145], { ...B, k: .006 }).press([[.016, .1, .003], [.040, .1, -.002], [.068, .075, .004]], .006, .007, { ...B, on: true });
  // nose
  q.limb([[0, .092, .026, .012], [0, .112, -.006, .015], [0, .122, -.024, .019]], k(.01)).ball([.021, .108, -.027], [.014, .016, .012], { ...B, k: .007 }).ball([.012, .115, -.040], [.007, .008, .006], { ...B, cut: true, k: .004 });
  // the fold from the nose round the mouth, the open mouth with its lips and the upper teeth
  q.limb([[.018, .096, -.043, .017], [0, .104, -.045, .017]], { ...B, k: .012 }).press([[.026, .108, -.022], [.052, .088, -.042], [.066, .066, -.072], [.058, .058, -.104]], .010, .008, { ...B, on: true });
  q.limb([[-.056, .070, -.052, .008], [-.03, .098, -.0585, .009], [0, .108, -.060, .0095], [.03, .098, -.0585, .009], [.056, .070, -.052, .008]], k(.008)).limb([[-.058, .068, -.056, .009], [-.047, .076, -.09, .011], [-.021, .090, -.111, .012], [.021, .090, -.111, .012], [.047, .076, -.09, .011], [.058, .068, -.056, .009]], k(.008));
  q.ball([0, .086, -.080], [.046, .040, .023], { cut: true, k: .006 }).limb([[-.034, .080, -.066, .009], [0, .096, -.069, .009], [.034, .080, -.066, .009]], k(.002));
  // ears that stand out
  q.ball([.108, -.012, .0], [.016, .027, .042], { ...B, k: .008, turn: [-.45, 0, 0] }).ball([.118, .002, .006], [.011, .014, .023], { ...B, cut: true, k: .008 }).ball([.106, -.002, -.034], [.010, .013, .015], { ...B, k: .008 });
  return q;
}

// A bare right foot: the ankle is the origin, y towards the toes
function foot() { const q = new Sculpt({ k: .014, cell: .0145 }); q.limb([[0, -.03, -.045, .036], [0, .05, -.05, .036], [.004, .11, -.062, .032]], { k: .02 }).limb([[0, 0, 0, .042], [0, .01, -.03, .044]], { k: .02 }); [[-.03, .175, .0155], [-.009, .172, .0125], [.009, .165, .0115], [.026, .153, .011], [.041, .138, .0105]].forEach(([x, y, r]) => q.limb([[x * .75, .10, -.064, r + .006], [x, y, -.077, r]], { k: .006 })); return q.part((x, y, z) => z + .09, [-.1, -.1, -.2], [.1, .25, -.08], { cut: true, k: .004 }); }

const minus = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), size = (v) => hypot(...v), unit = (v) => v.map((c) => c / (size(v) || 1));
// the elbow or knee between two ends, `towards` says to which side it points
function bend(a, c, l, m, towards) { const v = minus(c, a), d = Math.min(size(v), (l + m) * .998), u = unit(v), t = (l * l - m * m + d * d) / (2 * d), h = Math.sqrt(max(l * l - t * t, 0)), s = towards[0] * u[0] + towards[1] * u[1] + towards[2] * u[2], w = unit(plus(towards, u, -s)); return plus(plus(a, u, t), w, h); }

// One figure 1.8 m tall before scaling. lean and side: how far the upper body bends to the front and to its right, in radians. hips: [x, y, z].
// feet: right and left, [x, y, turn]. arms: right and left, [wrist, where the elbow points, along the fingers, way the palm looks, curl], in the frame of the
// upper body, or as seen from the ground with `free`. head: [way it looks, up]
function figure({ lean = 0, side = 0, hips = [0, 0, .86], feet = [[.1, .02, .15], [-.1, .02, -.15]], arms, free = false, head = [[0, 1, -.1], [0, .1, 1]], neck = [0, .035, 0] }, H, F, hands) {
  const s = new Sculpt({ k: .022, cell: .0305 }), up = unit([sin(side), sin(lean) * cos(side), cos(lean) * cos(side)]), front = unit([0, cos(lean), -sin(lean)]), right = [front[1] * up[2] - front[2] * up[1], front[2] * up[0] - front[0] * up[2], front[0] * up[1] - front[1] * up[0]];
  const to = ([x, y, z]) => [0, 1, 2].map((i) => hips[i] + right[i] * x + front[i] * y + up[i] * z), way = ([x, y, z]) => [0, 1, 2].map((i) => right[i] * x + front[i] * y + up[i] * z), parts = [s];
  // trousers, low on the hips, full of creases
  feet.forEach(([x, y, t], i) => { const e = i ? -1 : 1, a = [hips[0] + e * .095, hips[1], hips[2] - .05], b = [x, y, .15], k = bend(a, b, .345, .335, [e * .15 + sin(t) * .5, 1, 0]); s.limb([[...a, .108], [...k, .090], [b[0], b[1], b[2], .086], [x, y - .01, .08, .094]], { k: .03 });
    for (const [z, g, v] of [[.13, .07, .1], [-.03, -.05, .1], [-.14, .04, .1], [-.225, -.03, .1], [.02, .04, -.1], [-.10, -.04, -.1], [-.21, .03, -.1]]) { const t = z > 0 ? minus(a, k) : minus(b, k), m = plus(k, t, abs(z) / (z > 0 ? .345 : .335)); s.press([plus(m, [-.08, v * .5, g * e]), plus(m, [0, v, 0]), plus(m, [.08, v * .5, -g * e])], .045, .012, { on: true }); }
    s.part((X, Y, Z) => Z - .085 - .012 * sin(X * 40 + i), [x - .15, y - .15, -.05], [x + .15, y + .15, .1], { cut: true, k: .008 }); parts.push({ part: F, o: [x, y + .005, .088], front: [sin(t), cos(t), 0], up: [0, 0, 1], mirror: i === 1 }); });
  s.in(hips, front, up, 1, () => { s.limb([[0, 0, -.03, .125], [0, 0, .045, .118]], { oval: [1.4, .94], k: .03, cloth: [6, .012, 0, 0] }).limb([[0, 0, .03, .131], [0, 0, .056, .131]], { oval: [1.4, .96], k: .006 }).press([[-.17, 0, .012], [-.12, .1, .012], [0, .13, .008], [.12, .1, .012], [.17, 0, .012]], .022, .012, { on: true }).press([[-.17, 0, .012], [-.12, -.1, .014], [0, -.13, .016], [.12, -.1, .014], [.17, 0, .012]], .022, .012, { on: true });
    // belly, ribs and chest, back
    s.limb([[0, 0, .06, .118], [0, .006, .2, .126], [0, 0, .36, .150], [0, -.012, .455, .12]], { oval: [1.42, .84], k: .02 }).ball([.08, .078, .372], [.09, .05, .066], { ...B, k: .03 }).ball([.09, -.085, .37], [.085, .042, .1], { ...B, k: .04 }).ball([.195, -.01, .43], [.078, .078, .078], { ...B, k: .06 });
    const on = { on: true }, two = { ...B, on: true }; s.press([[0, .13, .43], [0, .12, .1]], .026, .014, on).press([[.02, .125, .30], [.09, .115, .29], [.16, .08, .33]], .022, .015, two).press([[.02, .11, .235], [.1, .09, .23]], .018, .009, two).press([[.02, .11, .165], [.1, .09, .16]], .018, .009, two).press([[0, -.13, .44], [0, -.11, .08]], .03, .016, on).press([[.03, -.12, .25], [.13, -.08, .2]], .022, .011, two); });
  const top = to([0, .01, .47]), skull = plus(to([0, 0, .47]), way([neck[0], neck[1] + .045, neck[2] + .17])); s.limb([[...top, .07], [...skull, .07]], { k: .04 });
  arms.forEach(([w, elbow, along, palm, curl = .3], i) => { const e = i ? -1 : 1, a = to([e * .215, -.005, .43]), b = free ? w : to(w), k = bend(a, b, .265, .25, free ? elbow : way(elbow)); s.limb([[...a, .076], ...[.45].map((t) => [...plus(a, minus(k, a), t), .069]), [...k, .056]], { k: .03 }).limb([[...k, .056], [...plus(k, minus(b, k), .3), .059], [...b, .043]], { k: .012 });
    let q = hands.get(curl); if (!q) { q = new Sculpt({ k: .012, cell: .0125 }); hand(q, { turn: 1, curl, spread: curl < .2 ? .2 : .1, thumb: 1 }); hands.set(curl, q); } parts.push({ part: q, o: plus(b, unit(free ? along : way(along)), .015), front: free ? palm : way(palm), up: free ? along : way(along), s: 1.45, mirror: i === 1 }); });
  parts.push({ part: H, o: skull, front: head[0], up: head[1], s: 1.8 }); return { parts, style: bronze, tint };
}

// The poses, seen from the figure itself: x to its right, y to the front, z up
const pair = ([x, y, z], [a, b, c], [d, e, f], [g, h, i], curl) => [[[x, y, z], [a, b, c], [d, e, f], [g, h, i], curl], [[-x, y, z], [-a, b, c], [-d, e, f], [-g, h, i], curl]], down = [[0, 1, -.45], [0, .4, 1]];
const POSES = {
  ears: { arms: pair([.37, .1, .55], [.6, -.2, -1], [.12, .1, 1], [-.1, 1, .1], .1) },
  horns: { lean: -.06, arms: pair([.13, .02, .84], [1, .25, .2], [-.12, .15, 1], [-.5, -1, 0], .5), feet: [[.1, .03, .3], [-.1, -.02, -.2]] },
  knees: { lean: .8, hips: [0, -.16, .8], free: true, feet: [[.14, .02, .25], [-.14, .02, -.25]], arms: pair([.17, .15, .52], [1, .1, .1], [.05, .35, -1], [-.2, -1, -.3], .45), head: [[0, 1, .05], [0, -.05, 1]], neck: [0, .1, 0] },
  reads: { lean: .1, arms: [[[.02, .36, .26], [.6, -.3, -1], [-.5, .9, .1], [0, .1, 1], .35], [[-.12, .30, .22], [-.6, -.3, -1], [.4, .9, .15], [0, -.1, 1], .3]], head: down, neck: [0, .06, 0] },
  belt: { lean: .16, arms: pair([.24, .24, .03], [1, -.5, .1], [-.25, .8, -.5], [0, -.3, -1], .3) },
  behind: { lean: .3, side: .06, arms: pair([.08, -.19, .1], [1, -.3, 0], [-1, -.1, -.15], [0, -1, 0], .4), feet: [[.12, .1, .2], [-.09, -.07, -.3]], head: [[.2, 1, -.35], [0, .35, 1]], neck: [0, .06, 0] },
  cheeks: { lean: -.04, arms: pair([.235, .12, .47], [1, .35, -.6], [-.1, 0, 1], [-1, .1, 0], .12), head: [[-.3, 1, -.05], [0, .05, 1]] },
  whispers: { lean: .5, hips: [0, -.08, .85], arms: [[[.13, .27, .40], [1, .1, -.6], [-.45, .3, 1], [-.8, -.6, .1], .3], [[-.2, .28, -.02], [-1, -.3, .3], [.1, .3, -1], [.2, -1, 0], .3]], head: [[.35, 1, 0], [0, 0, 1]], neck: [0, .09, 0] },
  hugs: { lean: .22, arms: [[[-.07, .2, .37], [1, .5, -.8], [-1, .12, .3], [-.1, -1, 0], .3], [[.07, .24, .31], [-1, .5, -.8], [1, .12, .2], [.1, -1, 0], .3]], head: [[-.25, 1, -.2], [0, .2, 1]] },
  bows: { lean: .95, hips: [0, -.12, .84], arms: pair([.33, -.36, .3], [.6, -.3, .5], [.35, -1, 0], [0, 0, 1], .15), head: [[0, 1, .2], [0, -.2, 1]], neck: [0, .12, -.02] },
  brow: { lean: .12, side: -.08, arms: [[[.16, .24, .62], [1, .3, -.3], [-.9, .1, .5], [-.1, -1, 0], .2], [[-.2, -.14, .08], [-1, -.5, .2], [.8, -.2, -.3], [0, 1, 0], .3]], head: [[.2, 1, -.1], [.1, .1, 1]] },
  belly: { lean: .36, hips: [0, -.05, .86], arms: [[[.11, .2, .2], [1, -.2, -.1], [-1, .2, -.1], [0, -1, 0], .25], [[-.11, .22, .12], [-1, -.2, -.1], [1, .2, 0], [0, -1, 0], .25]], head: [[-.15, 1, -.3], [0, .3, 1]], neck: [0, .07, 0], feet: [[.12, .06, .3], [-.11, -.03, -.15]] },
  back: { lean: .2, arms: pair([.12, -.2, .05], [1, -.4, .1], [-.7, -.2, -.6], [0, -1, .2], .6), head: [[.3, 1, -.2], [0, .2, 1]] },
  open: { lean: -.1, arms: pair([.42, .24, .2], [.5, -.7, -.7], [.35, 1, .25], [-.3, -.1, 1], .15), head: [[0, 1, .12], [0, -.12, 1]], feet: [[.13, .02, .3], [-.13, .02, -.3]] },
};

// Place, pose, and the way it looks in degrees from east
const STAND = [[-1522.8, 339.7, 'open', 200], [-1519.1, 339.4, 'whispers', 250], [-1524.7, 338.2, 'cheeks', -60], [-1517.4, 337.9, 'hugs', 225], [-1520.6, 337.1, 'back', 135], [-1526, 336.7, 'behind', 20], [-1515.8, 336.5, 'belly', 215],
  [-1525.9, 334.7, 'brow', -20], [-1521.9, 334.5, 'belt', -45], [-1517.5, 333, 'reads', 40], [-1524.8, 332.2, 'bows', 60], [-1515.8, 332.2, 'horns', -55], [-1520.3, 331.4, 'ears', -45], [-1522.4, 331.3, 'knees', -25]];

export function build(s) {
  const list = STAND.map(([x, y, pose, turn]) => ({ x, y, pose, a: turn * Math.PI / 180, z: s.height([x, y]) - .01 }));
  // nobody walks through their legs
  for (const { x, y, z } of list) s.solid(Array.from({ length: 6 }, (_, i) => [x + .36 * cos(i * 1.047), y + .36 * sin(i * 1.047)]), z + 2.4);
  if (PLAIN.includes('laughter')) { for (const { x, y, z } of list) s.kit.cyl(.36, .36, 2.2, 16, bronze, x, z + 1.1, -y).ball(.36, bronze, x, z + 2.2, -y, 16); return; }
  const H = laughing(), F = foot(), hands = new Map(); statues(s, [at.x, at.y], list.map(({ x, y, z, pose, a }) => ({ ...figure(POSES[pose], H, F, hands), at: [x, y, z], a, s: 1.5 })), { reach: 260, fine: 30 });
}
