// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Queen Victoria Memorial Drinking Fountain opposite the rowing club in Stanley Park, granite and bronze, paid for by schoolchildren and
// unveiled in 1906. Design: James Blomfield (1879 to 1951); his copyright has ended in Canada. Shape: a photo of 2022 on Wikimedia Commons
// (Dietmar Rabich). Place and width: both end stones stand in the federal laser scan. Guessed: everything behind the seat. The fountain
// is dry in the photo, so no water runs here. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { footing, hewn, place, stack } from '../../../src/world/plinth.js';
import { face } from '../../../src/world/figure.js';
import { Front, frame } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';

const rock = { c: '#8e8b83', r: .95, finish: FINISH.concrete }, granite = { c: '#a19e96', r: .88, finish: FINISH.concrete }, joint = { c: '#85837c', r: .9 }, worn = { c: '#6f6961', r: .97 }, hedge = { c: '#3c5216', r: .95 }, bronze = { c: '#4d4a40', r: .5, m: .45 }, tint = aged('#4a4538', '#6f8a7c', '#1d1a15', 1), gold = { c: '#8d7d5c', r: .5, m: .5 };
const X = -941.75, Y = 1402, FX = .384, FY = -.923, pt = place(X, Y, FX, FY), { sin, cos, abs, max, hypot } = Math;

export const at = { x: X, y: Y, radius: 9 };

export function build(s) {
  // from the kerb four worn steps go up to the end stones, and three of granite between them to the seat
  const foot = s.height(pt(0, 2.25)), R = .152, z = (n) => foot + n * R, P = z(7), deep = .33, front = 1.98, top = front - 4 * deep, sq = (u0, u1, v0, v1, h) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => pt(u, v, h));
  s.clear(sq(-3.6, 3.6, -1.45, front, 0).map((p) => p.slice(0, 2)));
  s.steps(pt(-3.45, front, z(0)), pt(3.45, front, z(0)), pt(-3.45, top, z(4)), pt(3.45, top, z(4)), worn, { rise: R, under: .5 });
  s.ground(sq(-3.45, 3.45, .3, top, z(4)), worn, { under: .5 });
  for (const e of [-1, 1]) s.ground([[2.55, .3], [3.6, .3], [3.6, -1.45], [2, -1.45], [2, -1.2], [2.55, -1]].map(([u, v]) => pt(e * u, v, z(4))), worn, { under: .5 }).ground([[3.45, .3], [3.6, .3], [3.6, top], [3.45, top]].map(([u, v]) => pt(e * u, v, z(4))), worn).ground([pt(e * 3.45, top, z(4)), pt(e * 3.6, top, z(4)), pt(e * 3.6, front, z(0)), pt(e * 3.45, front, z(0))], worn);
  s.ground(sq(-2, 2, -1.45, -1.2, z(4)), worn, { under: .5 }); footing(s, [[3.6, front, z(0)], [3.6, top, z(4)], [3.6, -1.45, z(4)], [-3.6, -1.45, z(4)], [-3.6, top, z(4)], [-3.6, front, z(0)]].map((q) => pt(...q)), worn, { solid: false });      // the lawn behind lies lower
  s.steps(pt(-2.55, .3, z(4)), pt(2.55, .3, z(4)), pt(-2.55, .3 - 3 * .3, P), pt(2.55, .3 - 3 * .3, P), granite, { rise: R, under: .5 }); s.ground([[-2.55, -.6], [2.55, -.6], [2.5, -1], [2.1, -1.2], [-2.1, -1.2], [-2.5, -1]].map(([u, v]) => pt(u, v, P)), granite, { under: .5 });
  for (const [a, b] of [-1, 1].map((e) => [[e * 3.525, front, z(0)], [e * 3.525, top, z(4)]])) s.coping([pt(...a), pt(...b)], .02, .15, worn, { solid: false, sink: .7 });
  stack(s, pt, 0, -1.02, [[z(3), 1.34, .66], [P - .1, 1.34, .66]], granite);      // below the tall stone
  visited(s, pt(0, 0), 320, [(d) => hewn(d, pt, 0, -1.02, P - .2, P + 2.6, [1.3, .62], [1.06, .5], rock, { seed: 3, cell: .06, deep: .011 }), ...[-1, 1].map((e) => (d) => hewn(d, pt, e * 2.9, .02, z(4) - .2, z(4) + 1.72, [.78, .72], [.68, .62], rock, { seed: 5 + e, cell: .06, deep: .011 }))], { solid: true });
  // the wall behind and the seat along it, turning forward to the end stones
  for (const e of [-1, 1]) {
    const line = [[.6, -1.2], [2.1, -1.2], [2.48, -.98], [2.62, -.35]].map(([u, v]) => [e * u, v]), wall = e > 0 ? line : [...line].reverse();
    s.coping(wall.map(([u, v]) => pt(u, v, P)), 1.02, .2, granite, { sink: 1.2 }); const seat = [[.6, -.93], [2.0, -.93], [2.26, -.78], [2.36, -.35]].map(([u, v]) => [e * u, v]), cut = e > 0 ? seat : [...seat].reverse(); s.coping(cut.map(([u, v]) => pt(u, v, P)), .4, .36, granite, { sink: .4 }); s.coping(cut.map(([u, v]) => pt(u, v + .01, P + .4)), .06, .42, granite, { sink: 0, solid: false });
  }
  statues(s, pt(0, 0), [{ parts: relief(), at: pt(0, -.72, P + .52), a: pt.angle, s: 1, style: bronze, tint }], { reach: 160, fine: 30, coarse: 3 });
  // clipped yews to both sides
  const yew = clipped(); statues(s, pt(0, 0), [-1, 1].map((e) => { const p = pt(e * 5.0, -1.3); s.solid([[-1.5, -.36], [1.5, -.36], [1.5, .36], [-1.5, .36]].map(([u, v]) => pt(e * 5.0 + u, -1.3 + v)), s.height(p) + 1.45); return { parts: yew, at: [...p, s.height(p) - .15], a: pt.angle + (e > 0 ? 0 : Math.PI), s: 1, style: hedge, tint: aged('#46601c', '#5d7a2a', '#16200a', .9) }; }), { reach: 160, fine: 24, coarse: 3 });
  visited(s, pt(0, 0), 50, [(d) => {
    const F = new Front(d), f = frame(pt(-.5, -.655), pt(.5, -.655)); ['IN MEMORY OF', 'VICTORIA', 'THE GOOD', 'ERECTED BY THE', 'SCHOOL CHILDREN', 'OF VANCOUVER'].forEach((t, i) => letters(F, f, t, (f.l - textWidth(t, .055)) / 2, P + 1.42 - i * .085, .055, 0, gold, .9));
    for (const e of [-1, 1]) { const q = frame(pt(e * 2.9 - .19, .4), pt(e * 2.9 + .19, .4)), g = z(4) + .72; F.block(q, 0, g + .12, .38, g + .5, -.08, .0, bronze); for (let k = 0; k < 4; k++) F.block(q, .03 + k * .045, g + .12 - (k + 1) * .032, .35 - k * .045, g + .12 - k * .032, -.08, 0, bronze); F.rect(q, .17, g + .1, .21, g + .44, .012, gold); F.rect(q, .08, g + .26, .3, g + .3, .012, gold); }
    F.done();
  }]);
}

// a clipped hedge three metres long, its face all small tufts
function clipped() {
  const h = new Sculpt({ k: .02, cell: .036 }), n = (x, y, z) => sin(x * 31 + 2.1 * sin(z * 17 + y * 9)) * sin(z * 29 + 1.7 * sin(y * 23 + x * 11)) * .5 + sin(x * 67 + z * 41 + 2 * sin(y * 53)) * sin(z * 73 - x * 37 + y * 47) * .5;
  return h.part((x, y, z) => { const a = abs(x) - 1.42, b = abs(y) - .28 + z * .03, c = abs(z - .7) - .78; return (hypot(max(a, 0), max(b, 0), max(c, 0)) + Math.min(0, max(a, b, c)) - .09 + .030 * n(x, y, z) + .03 * sin(x * 3.1) * sin(z * 2.7 + 1)) * .5; }, [-1.6, -.45, -.2], [1.6, .45, 1.65]);
}

// the bronze on the middle stone: a tablet with a round portrait, a lion's head, and the basin below it. The tablet's back is y = 0
export function relief() {
  const s = new Sculpt({ k: .012, cell: .0125 }), B = { both: true }, disc = (x, y, z, R, y0, y1) => max(hypot(x, z - 1.42) - R, y - y1, y0 - y);
  s.block([0, 0, .86], [.36, .05, .5], { round: .008 }).part((x, y, z) => disc(x, y, z, .27, -.05, .058), [-.3, -.06, 1.12], [.3, .07, 1.72], { k: .02 }).limb([[.36, .01, 1.30, .05], [.44, .01, 1.36, .035], [.42, .01, 1.28, .03]], { ...B, k: .02 }).limb([[-.38, .035, .40, .03], [.38, .035, .40, .03]], { k: .01 });
  s.limb(Array.from({ length: 25 }, (_, i) => [sin(i * Math.PI / 12) * .245, .06, 1.42 + cos(i * Math.PI / 12) * .245, .018]), { k: .006 }).limb([[.33, .05, .46, .012], [.33, .05, 1.2, .012]], { ...B, k: .005 });
  // the queen in profile, with a veil and a small crown, looking to her right
  s.in([.0, .035, 1.45], [1, .12, 0], [0, 0, 1], .92, (q) => { q.ball([0, -.05, .02], [.08, .11, .11], { k: .01 }); face(q, { neck: .1 }); q.limb([[0, -.03, -.13, .07], [0, -.05, -.2, .13]], { oval: [.7, 1.1], k: .03 }).limb([[0, -.06, .1, .06], [0, -.14, -.02, .06], [0, -.15, -.18, .06]], { k: .03, folds: [9, .006] }).limb([[0, .02, .14, .03], [0, -.06, .15, .03]], { k: .01 }); });
  // lion's head with a flowing mane
  s.limb([[0, .03, .56, .14], [0, .045, .59, .135]], { flat: [[0, 1, 0], .5], cloth: [22, .018, 1.6], k: .02 });  s.limb([[.09, .05, .50, .05], [.22, .05, .47, .045], [.30, .05, .43, .03]], { ...B, k: .03, cloth: [22, .016, .6] }).ball([0, .05, .54], [.13, .07, .13], { k: .03 }).ball([0, .11, .53], [.075, .07, .08], { k: .03 }).ball([0, .17, .505], [.048, .04, .038], { k: .02 }).ball([.034, .165, .55], [.016, .02, .012], { ...B, cut: true, k: .008 }).limb([[0, .16, .56, .014], [0, .20, .528, .02]], { k: .01 }).ball([.085, .08, .62], [.03, .02, .03], { ...B, k: .012 }).ball([0, .205, .485], [.026, .03, .014], { cut: true, k: .006 });
  // half a bowl with a broad rim, running down into a scroll
  s.part((x, y, z) => { const t = max(0, (.36 - z) / .42), r = .40 * (1 - t ** 1.7) + .02 + .008 * sin(Math.atan2(x, y) * 16) * (1 - t); return max(hypot(x, y * 1.05) - r, z - .36, -.12 - z, -.05 - y) * .7; }, [-.45, -.06, -.14], [.45, .45, .38], { k: .01 }).part((x, y, z) => max(hypot(x / .34, (y - .02) / .32, (z - .37) / .13) * .13 - .13, .056 - y), [-.36, .02, .22], [.36, .36, .5], { cut: true, k: .008 });
  s.limb(Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - .5) * Math.PI; return [sin(a) * .42, cos(a) * .40, .35, .026]; }), { k: .008 }).ball([0, .05, -.12], [.045, .045, .06], { k: .03 });
  return s;
}
