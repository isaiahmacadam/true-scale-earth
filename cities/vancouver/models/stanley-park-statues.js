// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two bronzes at the entrance to Stanley Park. Robert Burns: George Anderson Lawson (1832 to 1904), a cast of the statue in Ayr, unveiled
// in 1928. Lord Stanley: Sydney March (1876 to 1968), unveiled in 1960. Both artists died before 1972, so their copyright has ended in
// Canada. Shapes: photos on Wikimedia Commons (Dietmar Rabich 2022, Daderot 2015, Bobanny 2006, Peter Buberel 2004, and a view of the
// entrance of 2018). Burns's place, height and base: federal laser scan. Lord Stanley stands where the scan
// has a slim thing 4.5 m high between the paths. Guessed: the backs of both. The scenes from three poems on Burns's pedestal are plain plates. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { hewn, place, stack } from '../../../src/world/plinth.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { bed } from '../../../src/world/bed.js';
import { visited } from '../../../src/world/later.js';
import { face, hand, shoe } from '../../../src/world/figure.js';
const { sin, abs, max } = Math, bronze = { c: '#4b5f59', r: .5, m: .45 }, green = aged('#3f4a45', '#7fa99b', '#1b211f', 1.1), B = { both: true };

const granite = { c: '#9c9a93', r: .85, finish: FINISH.concrete }, joint = { c: '#8d8c87', r: .9 }, plate = { c: '#5b4a35', r: .45, m: .6 }, gold = { c: '#a08a5e', r: .5, m: .5 };

export const at = { x: -1002, y: 1416, radius: 22 };

export function build(s) {
  const L = [], text = (F, f, t, z, h, d, style = gold) => letters(F, f, t, (f.l - textWidth(t, h)) / 2, z, h, d, style, .8);
  { // Burns: two wide steps, a flared foot, five courses of granite
    const pt = place(-990.3, 1401.3, -.05, -1), g = s.height([-990.3, 1399]) - .06, z = (h) => g + h, top = 4.02; stack(s, pt, 0, 0, [[z(-.5), 4.3], [z(.38), 4.3], [z(.42), 4.36], [z(.46), 4.3], [z(.46), 3.0], [z(.60), 2.9], [z(.68), 3.0], [z(.74), 2.9], [z(.74), 1.62], [z(.80), 1.45], [z(.95), 1.24], [z(top), .98]], granite);
    s.prism([[-.46, .46], [.46, .46], [.46, -.46], [-.46, -.46]].map(([u, v]) => pt(u, v)), z(top), z(top + .07), bronze); L.push({ ...burns(), at: pt(0, 0, z(top + .07)), a: pt.angle, s: 1.4 });
    visited(s, pt(0, 0), 60, [(d) => {
      const F = new Front(d), w = (h) => 1.24 - (h - .95) * .0847; for (const [i, j] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const p = (u, h, e) => { const v = w(h) / 2 + e; return pt(...(j ? [u * j, v * j] : [i * v, -u * i]), z(h)); }; for (const h of [1.52, 2.2, 2.82, 3.46]) F.quad(p(-w(h) / 2, h - .006, .002), p(w(h) / 2, h - .006, .002), p(w(h) / 2, h + .006, .002), p(-w(h) / 2, h + .006, .002), joint);
        for (const [a, b] of [[.95, 1.52], [2.2, 2.82], [3.46, 4.02]]) for (const e of [-1, 1]) F.quad(p(e * .35 - .005, a, .002), p(e * .35 + .005, a, .002), p(e * .33 + .005, b, .002), p(e * .33 - .005, b, .002), joint);
        const a = p(-.27, 2.26, .0), b = p(.27, 2.26, .0), f = frame(a, b); F.block(f, 0, z(2.24), f.l, z(2.78), -.05, .035, plate); if (j === 1) { text(F, f, 'ROBERT BURNS', z(2.62), .055, .037); text(F, f, '1759 1796', z(2.36), .055, .037); const q = frame(p(-.27, 1.8, 0), p(.27, 1.8, 0)); F.block(q, 0, z(1.8), q.l, z(2.14), -.05, .035, plate); for (let k = 0; k < 7; k++) F.rect(q, .05, z(1.85 + k * .037), q.l - .05 - (k ? 0 : .12), z(1.862 + k * .037), .037, gold); } }
      F.done();
    }]);
  }
  { // Lord Stanley: a single tall block on an island of flowers where the paths meet
    const X = -1013.2, Y = 1430.2, pt = place(X, Y, -.39, -.92), g = s.height([X, Y]), z = (h) => g + h; stack(s, pt, 0, 0, [[z(-.4), 1.16], [z(.3), 1.16], [z(.36), 1.1], [z(.36), .86], [z(2.42), .82]], granite);
    stack(s, pt, 0, -.02, [[z(2.42), .82, .84], [z(2.45), .82, .84], [z(2.49), .74, .76], [z(2.53), .74, .76], [z(2.55), .70, .72]], bronze, { solid: false }); L.push({ ...stanley(), at: pt(0, .1, z(2.545)), a: pt.angle, s: 1.02 });
    // roses and low plants round the pedestal
    visited(s, pt(0, 0), 70, [(d) => {
      const l = [], greens = [[.075, .15, .035], [.05, .105, .028], [.12, .17, .045]]; for (let i = 0; i < 125; i++) { const a = i * 2.39996, r = 1 + Math.sqrt(i / 125) * 1.95, u = Math.cos(a) * r * .76, v = Math.sin(a) * r * 1.2 + .3; if (Math.max(Math.abs(u), Math.abs(v)) < .74) continue; const q = pt(u, v), rose = i % 5 === 0; l.push([q[0], q[1], s.height(q) - .08, rose ? .5 + .2 * rnd(i) : .42 + rnd(i) * .2, rose ? .5 + .25 * rnd(i, 3) : .26 + .14 * rnd(i, 2), greens[i % 3], rose ? [.42, .02, .035] : null]); }
      d.extra.push(bed(l));
    }]);
    visited(s, pt(0, 0), 60, [(d) => { const F = new Front(d), f = frame(pt(-.42, .425), pt(.42, .425)); [['TO THE USE', .075], ['AND ENJOYMENT', .075], ['OF PEOPLE OF ALL', .06], ['COLOURS CREEDS', .06], ['AND CUSTOMS', .06], ['FOR ALL TIME', .06], ['LORD STANLEY', .065], ['1889', .065]].forEach(([t, h], i) => text(F, f, t, z(2.1 - i * .17), h, .012 - i * .002, joint)); F.done(); }]);
  }
  statues(s, [at.x, at.y], L, { reach: 260, fine: 45 });
}

export function burns() {
  const s = new Sculpt({ k: .02, cell: .016 });
  // the tails of the coat first, open in front, so that the legs stand free of them
  s.limb([[-.01, -.045, 1.10, .14], [-.02, -.075, .86, .16], [-.04, -.10, .60, .165]], { oval: [1.2, .72], folds: [9, .008, .4, 2] }).block([0, .16, .8], [.3, .185, .5], { cut: true, turn: [.1, 0, 0], k: .02 }).part((x, y, z) => z - .56, [-.4, -.4, .3], [.4, .3, .62], { cut: true, k: .01 });
  s.press([[-.02, -.20, 1.05], [-.04, -.225, .56]], .016, .02);
  // breeches and riding boots; the weight is on the left leg
  const knit = [8, .011, .7, -.6]; s.limb([[-.085, 0, .93, .098], [-.075, .02, .72, .080], [-.062, .035, .50, .058]], { k: .03, cloth: knit }).limb([[.085, .01, .93, .098], [.13, .055, .73, .080], [.175, .085, .51, .058]], { k: .03, cloth: knit }).limb([[0, 0, .98, .122], [0, 0, 1.08, .118]], { oval: [1.22, .88], k: .03 });
  for (const [k, f, a, d, t] of [[[-.062, .035], [-.055, 0], [-.052, -.015], [-.25, 1], -1], [[.175, .085], [.195, .045], [.215, .02], [.42, 1], 1]]) {
    s.limb([[...k, .47, .060], [(k[0] + f[0]) / 2, (k[1] + f[1]) / 2 - .012, .36, .067], [f[0], f[1], .24, .053], [...a, .09, .043]], { k: .006, cloth: [9, .008, .5, .5] }).limb([[k[0], k[1] - .002, .455, .068], [k[0], k[1] - .008, .395, .070]], { k: .003 }); s.in([...a, .087], [...d, 0], [0, 0, 1], 1, (q) => shoe(q, { turn: t }));
  }
  s.press([[0, .125, 1.0], [-.005, .125, .87]], .012, .007);
  // the body, then what lies over it: waistcoat with two points, coat cut away from the waist, wide lapels
  const n = s.parts.length; s.limb([[0, -.012, 1.04, .120], [0, -.005, 1.18, .136], [0, -.005, 1.33, .152], [0, -.02, 1.43, .115]], { oval: [1.2, .84], k: .02 }).ball([.158, -.02, 1.415], [.072, .07, .062], { ...B, k: .06 });
  const body = s.parts.slice(n), form = (x, y, z) => s.at(x, y, z, body), lo = [-.3, -.02, .9], hi = [.3, .3, 1.56];
  s.sheet(form, [[0, 1.02], [.055, .985], [.10, 1.03], [.4, 1.06], [.4, 1.6], [0, 1.6]], .012, lo, hi, { round: .008 }).press([[0, .165, 1.4], [0, .165, 1.02]], .006, .005); for (let i = 0; i < 6; i++) s.ball([-.016, .150 - abs(i - 3.4) * .0055, 1.055 + i * .05], .0085, { k: .003 });
  s.sheet(form, [[.105, 1.45], [.085, 1.12], [.12, 1.02], [.5, .98], [.5, 1.6], [.08, 1.6]], .026, [-.3, -.3, .9], hi, { round: .01 }).sheet(form, [[.03, 1.50], [.055, 1.30], [.092, 1.13], [.15, 1.20], [.182, 1.315], [.128, 1.325], [.155, 1.36], [.12, 1.50]], .043, lo, hi, { round: .008 });
  // the high collar, and the scarf tied at the throat
  s.limb([[-.088, .035, 1.485, .036], [-.084, -.05, 1.525, .038], [-.045, -.095, 1.54, .038], [.045, -.095, 1.54, .038], [.084, -.05, 1.525, .038], [.088, .035, 1.485, .036]], { k: .012 }).limb([[0, .0, 1.46, .068], [0, .01, 1.535, .062]], { k: .012, cloth: [22, .007, .3] }).limb([[-.008, .075, 1.485, .024], [.022, .125, 1.425, .030], [.03, .14, 1.385, .018]], { k: .008, cloth: [20, .006, 2] }).limb([[.008, .075, 1.485, .022], [-.026, .125, 1.43, .026], [-.034, .14, 1.395, .016]], { k: .006 }).ball([0, .088, 1.483], [.024, .018, .02], { k: .005 });
  // arms folded: the left forearm goes under, the right one over it, with the hand on the lapel
  const wool = [11, .010, .8, .6], sleeve = (up, low, k) => s.limb(up, { k: .03, cloth: wool }).limb(low, { k, cloth: wool });
  sleeve([[-.205, -.02, 1.415, .062], [-.275, .015, 1.28, .057], [-.29, .06, 1.17, .055]], [[-.29, .065, 1.17, .055], [-.12, .180, 1.125, .050], [.05, .200, 1.11, .041]], .012);
  sleeve([[.205, -.02, 1.415, .062], [.265, .015, 1.29, .057], [.265, .075, 1.19, .055]], [[.265, .08, 1.19, .055], [.12, .212, 1.225, .050], [.012, .222, 1.285, .041]], .012); s.limb([[.05, .222, 1.262, .049], [.02, .223, 1.281, .050]], { k: .003 });
  // the head has a finer skin of its own, turned a little to the right
  const h = new Sculpt({ k: .02, cell: .0072 });
  h.in([-.004, .224, 1.294], [.25, -1, .1], [-.75, -.12, .7], 1, (q) => hand(q, { turn: 1, curl: .42, spread: .07, thumb: .7 })); h.in([.075, .195, 1.112], [-.1, -1, .4], [1, -.1, .1], 1, (q) => hand(q, { turn: -1, curl: .35, spread: .04 }));
  h.in([0, .012, 1.668], [.2, 1, -.1], [0, .05, 1], 1, (q) => {
    q.limb([[0, -.045, .025, .092], [0, -.02, .056, .094]], { cloth: [26, .012, 1.4, 1.1] }).ball([0, .10, -.022], [.082, .062, .098], { cut: true, k: .012 }); face(q, { neck: .09, jaw: .95 });
    q.limb([[.078, .028, .04, .013], [.081, .022, .0, .013], [.072, .034, -.045, .009]], { ...B, k: .012, cloth: [40, .004, 1] }).limb([[0, -.07, -.02, .066], [0, -.066, -.07, .058]], { k: .02, cloth: [30, .009, 1.6, 1] });
    q.limb([[.055, .06, .078, .02], [.01, .083, .083, .019], [-.045, .072, .074, .017], [-.072, .045, .052, .013]], { k: .014, cloth: [40, .008, 2.4, 1] });
  });
  return { parts: [s, h], style: bronze, tint: green };
}

// Lord Stanley opens his arms to all who come: frock coat and waistcoat, a cloak laid over a stump behind him
export function stanley() {
  const s = new Sculpt({ k: .02, cell: .016 }), h = new Sculpt({ k: .02, cell: .0072 }), wool = [9, .012, .5, .4];
  // the cloak over the stump: long folds down to the plate and over its edge
  s.limb([[.10, -.24, -.10, .30], [0, -.24, .30, .23], [-.14, -.22, .62, .16]], { oval: [1.25, .62], folds: [11, .022, .6, 1.4] }).limb([[-.12, -.24, .66, .10], [-.30, -.20, .73, .115], [-.42, -.13, .70, .085]], { k: .05, cloth: [12, .02, 1, 1] }).limb([[-.40, -.14, .66, .08], [-.38, -.20, .30, .11], [-.36, -.22, -.06, .13]], { k: .06, folds: [7, .014, 0, 2] });
  // the skirt of the coat, cut open in front over the leg that steps forward
  s.limb([[0, -.01, 1.08, .125], [.01, -.01, .86, .168], [.03, .0, .60, .215]], { oval: [1.3, .92], folds: [8, .012, 1.2, .8], k: .03 }).part((x, y, z) => { const t = max(0, 1.1 - z); return max(x - .035 + t * .12, -x - .07 - t * .42, .02 - y) * .9; }, [-.45, -.02, .3], [.2, .45, 1.12], { cut: true, k: .012 }).part((x, y, z) => z - .565 - .02 * sin(x * 9), [-.5, -.4, .25], [.5, .4, .62], { cut: true, k: .008 });
  s.press([[0, -.13, 1.04], [.02, -.21, .57]], .016, .018);
  // trousers and shoes
  s.limb([[-.09, .02, .93, .098], [-.17, .125, .55, .070], [-.235, .15, .16, .058], [-.24, .15, .09, .062]], { k: .02, cloth: [7, .012, .6, -.7] }).limb([[.075, 0, .93, .098], [.07, .02, .52, .070], [.055, -.05, .15, .060], [.055, -.05, .09, .064]], { k: .02, cloth: [7, .012, -.6, -.6] }).press([[-.10, .115, .9], [-.18, .20, .55], [-.24, .21, .14]], .010, -.006).press([[.075, .09, .85], [.07, .095, .52], [.055, .015, .14]], .010, -.006);
  s.in([-.245, .16, .087], [-.32, 1, 0], [0, 0, 1], 1.05, (q) => shoe(q, { turn: -1 })); s.in([.055, -.045, .087], [.38, 1, 0], [0, 0, 1], 1.05, (q) => shoe(q, { turn: 1 }));
  // body, waistcoat, coat and lapels
  const n = s.parts.length; s.limb([[0, .0, 1.0, .130], [0, .012, 1.14, .142], [0, .004, 1.32, .156], [0, -.015, 1.43, .118]], { oval: [1.2, .86], k: .02 }).ball([.165, -.015, 1.42], [.072, .07, .062], { ...B, k: .06 });
  const body = s.parts.slice(n), form = (x, y, z) => s.at(x, y, z, body), lo = [-.3, -.02, .85], hi = [.3, .32, 1.57], opened = { round: .008 };
  s.sheet(form, [[0, .985], [.03, .965], [.13, 1.03], [.4, 1.06], [.4, 1.6], [0, 1.6]], .010, lo, hi, opened).press([[0, .175, 1.42], [0, .175, .98]], .006, .005); for (let i = 0; i < 6; i++) s.ball([-.014, .160 - abs(i - 2) * .0045, 1.01 + i * .058], .0085, { k: .003 });
  s.sheet(form, [[.10, 1.47], [.075, 1.22], [.085, 1.04], [.10, .94], [.5, .94], [.5, 1.6], [.08, 1.6]], .028, [-.3, -.3, .85], hi, opened).sheet(form, [[.045, 1.50], [.055, 1.36], [.080, 1.16], [.145, 1.25], [.168, 1.352], [.125, 1.36], [.150, 1.395], [.115, 1.50]], .042, lo, hi, opened);
  s.press([[.03, .172, 1.14], [-.035, .178, 1.17], [-.075, .165, 1.235]], .007, -.006); for (const z of [1.10, 1.17]) s.ball([.135, .145, z], [.014, .01, .014], { k: .003 });
  // stand-up collar and a broad tie with a pin
  s.limb([[-.082, .03, 1.485, .030], [-.08, -.05, 1.515, .032], [0, -.095, 1.53, .032], [.08, -.05, 1.515, .032], [.082, .03, 1.485, .030]], { k: .012 }).limb([[0, -.01, 1.47, .066], [0, -.004, 1.535, .061]], { k: .008 }).ball([0, .072, 1.488], [.026, .02, .021], { k: .006 }).limb([[0, .09, 1.475, .022], [0, .125, 1.42, .042], [0, .135, 1.38, .036]], { flat: [[0, 1, .3], .35], k: .008 }).ball([0, .142, 1.425], .008, { k: .002 });
  // both arms raised wide, the hands open
  s.limb([[.195, -.01, 1.42, .066], [.36, .05, 1.565, .060], [.44, .10, 1.70, .053], [.545, .15, 1.855, .043]], { k: .035, cloth: wool }).limb([[-.195, -.01, 1.42, .066], [-.38, .05, 1.525, .060], [-.48, .10, 1.65, .053], [-.60, .15, 1.815, .043]], { k: .035, cloth: wool });
  for (const [p, u, t] of [[[.56, .158, 1.875], [.75, .2, .62], 1], [[-.615, .158, 1.835], [-.75, .2, .62], -1]]) { h.limb([[p[0] - u[0] * .05, p[1] - .01, p[2] - .045, .034], [p[0] - u[0] * .01, p[1], p[2] - .01, .034]], { k: .004 }); h.in(p, [-u[0] * .7, .55, .75], u, 1.02, (q) => hand(q, { turn: t, curl: .16, spread: .16, thumb: 1.1 })); }
  // a high forehead, short hair, moustache and a full short beard
  h.in([0, .01, 1.668], [-.14, 1, .1], [0, -.04, 1], 1, (q) => {
    q.limb([[0, -.045, .02, .090], [0, -.032, .045, .089]], { cloth: [26, .006, 1.4, 1.1] }).ball([0, .10, .02], [.105, .085, .125], { cut: true, k: .015 }); face(q, { neck: .1, age: 1 });
    q.limb([[.078, .025, .02, .011], [.076, .026, -.03, .013], [.052, .05, -.078, .017]], { ...B, k: .014, cloth: [34, .006, .6] }).limb([[-.028, .072, -.092, .024], [0, .088, -.10, .027], [.028, .072, -.092, .024]], { k: .016, cloth: [34, .008, 0, .6] }).ball([0, .083, -.128], [.03, .024, .026], { k: .018 });
    q.limb([[.004, .102, -.044, .0085], [.026, .093, -.052, .0095], [.046, .076, -.066, .006]], { ...B, k: .008, cloth: [50, .004, 1.5] });
  });
  return { parts: [s, h], style: bronze, tint: green };
}
