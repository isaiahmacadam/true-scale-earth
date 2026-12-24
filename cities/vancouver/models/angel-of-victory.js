// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Angel of Victory in front of Waterfront Station: Coeur de Lion MacCarthy (1881 to 1979), 1921, put up by the Canadian Pacific Railway for its workers who
// died in the war. An angel lifts a fallen soldier to heaven. Shapes: Wikimedia Commons, category "Angel of Victory, Vancouver", and for the backs "Angel of
// Victory, Montreal", which is a cast of the same figure (public art list of the City, no. 24). There the wreath is whole, here a few leaves are left of it.
// Place, height of the pedestal, and 4.6 m at least up to the wing: federal laser scan (maps have it 30 m off). Guessed: how thick the pedestal is.
// The work isn't covered by this project's licence, see CREDITS.md. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { place, stack } from '../../../src/world/plinth.js';
import { face, hand, shoe } from '../../../src/world/figure.js';

export const PLAIN = [];                              // 'angel' puts a plain block in its place
export const at = { x: 697, y: 72.1, radius: 4 };
const granite = { c: '#a3a099', r: .86, finish: FINISH.concrete }, bronze = { c: '#39403a', r: .46, m: .45 }, tint = aged('#343933', '#6a9284', '#151715', .95), plate = { c: '#4a3b30', r: .5, m: .4 }, SIZE = .92, TOP = 1.6;
const { sin, cos, atan2, hypot, exp, min, max } = Math, B = { both: true }, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// x is to the figures' right, so to the left for whoever stands before them; y comes forward. One unit is a metre of a living person.
export function soldier() {
  const s = new Sculpt({ k: .02, cell: .0165 }), h = new Sculpt({ k: .02, cell: .0078 }), wool = [9, .010, .7, .5];
  h.in([.305, -.05, .665], [.10, .62, -.78], [0, .78, .62], 1, (q) => shoe(q, { turn: 1 })).in([.205, .012, .645], [-.05, .62, -.78], [0, .78, .62], 1, (q) => shoe(q, { turn: -1 }));
  // the jacket with its skirt, belt, straps and pouches
  s.limb([[.262, .015, 1.62, .150], [.288, .05, 1.80, .140], [.340, .085, 2.00, .158], [.415, .055, 2.17, .118]], { oval: [1.2, .86], k: .02, cloth: [7, .008, .4, .4] }).limb([[.268, .02, 1.70, .158], [.255, .02, 1.50, .190]], { oval: [1.12, .84], folds: [6, .008, 1, 0], k: .012 }).part((x, y, z) => z - 1.535 - .05 * (x - .26), [-.1, -.3, 1.2], [.6, .35, 1.6], { cut: true, k: .006 });
  // trousers, puttees wound round the shins, boots that hang down
  for (const [a, b, c, d, e] of [[[.315, 0, 1.62], [.345, .035, 1.34], [.34, .02, 1.10], [.33, -.02, .92], [.31, -.045, .72]], [[.195, .03, 1.62], [.175, .085, 1.34], [.178, .06, 1.10], [.19, .035, .92], [.205, .015, .70]]]) {
    s.limb([[...a, .108], [...b, .096], [...c, .073]], { k: .03, cloth: wool }).limb([[...c, .069], [...d, .067], [...e, .046]], { k: .006 });
    for (let i = 0; i < 9; i++) { const t = i / 9, p = t < .47 ? mixed(c, d, t / .47) : mixed(d, e, (t - .47) / .53), r = t < .47 ? .071 - t * .006 : .070 - (t - .47) * .040; s.limb([[p[0], p[1], p[2] + .012, r + .004], [p[0], p[1], p[2] - .004, r + .001]], { k: .003 }); }
  }
  s.press([[.262, .19, 1.52], [.29, .20, 1.78], [.345, .235, 2.0], [.40, .165, 2.17]], .010, .008).limb([[.283, .045, 1.80, .152], [.281, .042, 1.765, .153]], { oval: [1.2, .86], k: .003 });
  for (const [x, y, z] of [[.42, .20, 2.06], [.36, .225, 2.04], [.27, .215, 2.03], [.21, .185, 2.01], [.40, .19, 1.92], [.345, .212, 1.905], [.245, .20, 1.90], [.19, .17, 1.885]]) s.block([x, y, z], [.031, .024, .036], { round: .010, k: .004 }).ball([x, y + .024, z - .006], .007, { k: .002 });
  s.limb([[.50, .07, 2.20, .026], [.43, .185, 2.10, .024], [.37, .20, 1.84, .022]], { flat: [[.1, 1, .3], .3], k: .004 }).limb([[.30, .13, 2.20, .026], [.25, .195, 2.08, .024], [.22, .175, 1.84, .022]], { flat: [[-.2, 1, .3], .3], k: .004 }).limb([[.52, .06, 2.17, .018], [.36, .225, 1.96, .017], [.14, .165, 1.74, .017], [.06, .12, 1.70, .016]], { flat: [[0, 1, .2], .35], k: .003 });
  s.block([.055, .10, 1.60], [.105, .052, .105], { turn: [.45, 0, .12], round: .022, k: .006 }).block([.057, .115, 1.645], [.11, .054, .058], { turn: [.45, 0, .12], round: .02, k: .004 }).ball([.468, .09, 1.58], [.072, .05, .088], { k: .006 }).limb([[.468, .10, 1.66, .02], [.44, .11, 1.80, .015]], { k: .005 }).block([.50, -.13, 2.0], [.13, .075, .165], { turn: [-.2, .1, -.25], round: .03, k: .008 });
  // his right arm hangs, the left one lies behind the angel
  s.ball([.535, .035, 2.12], [.085, .08, .08], { k: .05 }).limb([[.555, .035, 2.11, .072], [.655, .045, 1.88, .063], [.70, .07, 1.73, .059]], { k: .03, cloth: wool }).limb([[.70, .07, 1.73, .059], [.745, .11, 1.545, .050]], { k: .02, cloth: wool }).limb([[.738, .105, 1.575, .054], [.75, .115, 1.53, .054]], { k: .003 }).limb([[.27, .01, 2.18, .07], [.10, -.10, 2.05, .058], [-.02, -.2, 1.86, .05]], { k: .03 });
  h.in([.758, .125, 1.475], [-.15, .80, .58], [.30, .42, -.86], 1.02, (q) => hand(q, { turn: 1, curl: .34, spread: .10, thumb: .8 }));
  // the head has fallen back, the eyes are closed
  s.limb([[.36, .13, 2.215, .028], [.46, .10, 2.265, .03], [.52, .015, 2.24, .03], [.44, -.05, 2.27, .03], [.33, .0, 2.25, .028], [.34, .11, 2.215, .028]], { k: .012 });
  h.limb([[.415, .055, 2.19, .064], [.45, .045, 2.28, .060], [.492, .02, 2.355, .054]], { k: .03 }).in([.522, .0, 2.405], [.12, .52, .85], [.60, -.56, .40], 1.02, (q) => { q.limb([[0, -.045, .025, .090], [0, -.02, .052, .091]], { cloth: [26, .013, 1.4, 1.1] }).ball([0, .10, -.022], [.082, .064, .098], { cut: true, k: .012 }); face(q, { neck: false }); q.limb([[.076, .024, .035, .011], [.078, .02, .0, .010]], { ...B, k: .01 }).ball([.031, .083, .003], [.016, .010, .010], { ...B, k: .004 }); });
  return [s, h];
}

export function angel() {
  const s = new Sculpt({ k: .022, cell: .0165 }), h = new Sculpt({ k: .02, cell: .0078 }), f = [.72, .69], l = [-.69, .72], on = (c, a, b, z) => [c[0] + f[0] * a + l[0] * b, c[1] + f[1] * a + l[1] * b, z];
  // the long robe is blown back round her legs; below it her bare feet
  s.limb([[-.24, -.09, 1.05, .205], [-.22, -.03, 1.35, .190], [-.14, .01, 1.72, .168], [-.05, .0, 2.12, .122]], { folds: [12, .020, .4, 1.5], k: .02 }).limb([[-.44, -.19, 1.07, .115], [-.43, -.15, 1.40, .125], [-.29, -.08, 1.90, .090], [-.18, .0, 2.12, .05]], { folds: [7, .018, 0, 2], k: .06 });
  // behind her the cloth of the base runs on upwards as far as her shoulders
  s.limb([[-.06, -.13, 1.08, .105], [-.13, -.21, 1.32, .110], [-.17, -.20, 1.68, .100], [-.13, -.13, 2.06, .080], [-.08, -.10, 2.40, .050]], { folds: [9, .016, 0, 3], k: .04 });
  s.part((x, y, z) => z - 1.03 - .022 * sin(x * 21) - .02 * sin(y * 17 + 1), [-.75, -.5, .7], [.3, .5, 1.12], { cut: true, k: .012 }).limb([[-.06, -.12, .96, .10], [-.12, -.20, 1.25, .108]], { folds: [9, .016, 0, 3], k: .03 });
  for (const [x, y, z, t] of [[-.02, .06, .87, 1], [-.29, .085, .85, -1]]) { s.limb([[x - .01, y - .06, 1.15, .056], [x, y - .02, z + .09, .043], [x, y, z, .034]], { k: .02 }); h.in([x, y, z], [t * .12, .52, -.85], [0, .85, .52], 1, (q) => { q.limb([[0, -.03, -.035, .030], [0, .03, -.032, .034], [.002 * t, .085, -.045, .032], [.002 * t, .125, -.052, .024]], { flat: [[0, 0, 1], .85], k: .02 }).ball([0, -.035, -.045], [.028, .032, .028], { k: .015 }); for (let i = 0; i < 5; i++) q.limb([[(-.034 + i * .017) * -t, .135 - i * .006, -.056, .012 - i * .001], [(-.037 + i * .0185) * -t, .168 - i * .009, -.060, .0115 - i * .0013]], { k: .004 }); }); }
  // the tunic falls over the belt in a frill
  s.limb([[-.055, 0, 2.06, .178], [-.03, 0, 2.20, .136]], { folds: [16, .013, 0, 3], k: .008 }).limb([[-.025, 0, 2.215, .138], [-.02, 0, 2.245, .138]], { k: .003 }).limb([[-.02, 0, 2.25, .126], [0, .005, 2.42, .138], [.015, 0, 2.56, .088]], { folds: [14, .006, 1, 2], k: .012 });
  s.ball(on([0, 0], .085, .055, 2.41), [.062, .062, .062], { k: .04 }).ball(on([0, 0], .085, -.055, 2.41), [.062, .062, .062], { k: .04 }).limb([[...on([.01, 0], -.02, .145, 2.545), .062], [...on([.01, 0], -.02, -.145, 2.535), .062]], { k: .04 });
  // her left arm lifts a small wreath, the right one holds him round the body; the cloak falls from the shoulder
  s.limb([[...on([0, 0], -.02, .165, 2.56), .060], [-.165, .145, 2.80, .050], [-.17, .15, 2.94, .044]], { k: .025 }).limb([[-.17, .15, 2.94, .044], [-.10, .16, 3.08, .041], [-.03, .17, 3.215, .028]], { k: .02 }).limb([[.13, -.10, 2.54, .056], [.33, -.24, 2.28, .048], [.42, -.23, 2.10, .044]], { k: .025 }).limb([[.42, -.23, 2.10, .044], [.515, -.06, 1.93, .034], [.50, .02, 1.90, .028]], { k: .02 });
  h.in([-.018, .172, 3.245], [.6, .75, -.25], [.55, .1, .8], .95, (q) => hand(q, { turn: -1, curl: .55, spread: .08, thumb: .6 })).in([.495, .045, 1.895], [-.86, .1, .1], [-.18, .96, -.05], .95, (q) => hand(q, { turn: -1, curl: .30, spread: .08 }));
  for (let i = 0; i < 11; i++) { const a = i * 2.4, p = [.055 + sin(a) * .035, .18 + cos(a * 1.3) * .03, 3.33 + (i % 4) * .012], q = [p[0] + sin(a) * .05 + .02, p[1] + cos(a) * .035, p[2] + cos(a * 1.7) * .045]; h.limb([[...p, .006], [...mixed(p, q, .5), .015], [...q, .003]], { flat: [[cos(a), .3, -sin(a)], .35], k: .004 }); }
  s.limb([[-.09, .11, 2.60, .070], [-.21, .06, 2.50, .085], [-.29, -.02, 2.24, .080], [-.30, -.04, 2.00, .045]], { k: .02, cloth: [11, .016, 2, -1] }).limb([[-.12, .13, 2.55, .045], [-.22, .13, 2.36, .05], [-.27, .08, 2.12, .03]], { k: .015, cloth: [13, .012, 2, 0] });
  // she looks down at him; waves of hair, a knot behind, leaves in it
  s.limb([[.015, .0, 2.56, .060], [.085, .035, 2.67, .050]], { k: .03 });
  h.in([.135, .06, 2.735], [.76, .42, -.50], [.42, .22, .87], .98, (q) => {
    q.limb([[0, -.04, .025, .096], [0, -.015, .055, .094]], { cloth: [24, .012, 1.8, 1.4] }).ball([0, .105, -.022], [.078, .062, .092], { cut: true, k: .012 }); face(q, { neck: .10, jaw: .92, nose: 1.1 }); q.limb([[.0, .083, .085, .020], [.05, .058, .062, .024], [.078, .02, .022, .024], [.066, -.04, -.03, .026]], { ...B, k: .012, cloth: [34, .008, 2, 2] }).ball([0, -.125, .0], [.046, .044, .046], { k: .02 });
    for (let i = 0; i < 6; i++) { const a = .25 + i * .3; q.limb([[sin(a) * .085, cos(a) * .085, .075, .006], [sin(a + .22) * .108, cos(a + .22) * .100, .098, .014], [sin(a + .40) * .110, cos(a + .40) * .10, .115, .003]], { ...B, flat: [[sin(a), cos(a), .4], .35], k: .004 }); }
  });
  return [s, h];
}

// One wing, spread along the direction `e`. top: its front edge from the shoulder to the tip, tips: where the long feathers end, [outward, up]
function wing(root, e, top, tips) {
  const s = new Sculpt({ k: .008, cell: .0145 }), n = [-e[1], e[0], 0], P = ([a, u], off = 0) => [root[0] + e[0] * a + n[0] * off, root[1] + e[1] * a + n[1] * off, root[2] + u], along = (t) => { const q = t * (top.length - 1), i = min(top.length - 2, Math.floor(q)); return mixed(top[i], top[i + 1], q - i); };
  s.limb(top.map((p, i) => [...P(p), [.062, .052, .038, .016][i]]), { k: .02 });
  // the wing itself, a thin slab, so that no light comes through between the feathers
  const edge = [...top, ...tips.map((q) => { const o = top[1]; return mixed(o, q, .84); })], span = max(...tips.flat().map(Math.abs), ...top.flat().map(Math.abs)) + .05;
  s.part((x, y, z) => { const dx = x - root[0], dy = y - root[1], a = dx * e[0] + dy * e[1], u = z - root[2], o = Math.abs(dx * n[0] + dy * n[1]) - .012; let d = 1e9, inside = false; for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) { const [ax, ay] = edge[j], bx = edge[i][0] - ax, by = edge[i][1] - ay, k = max(0, min(1, ((a - ax) * bx + (u - ay) * by) / (bx * bx + by * by))); d = min(d, hypot(a - ax - bx * k, u - ay - by * k)); if ((ay > u) !== (edge[i][1] > u) && a < bx * (u - ay) / by + ax) inside = !inside; } return max(inside ? -d : d, o); }, root.map((v, i) => v - (i < 2 ? Math.abs(e[i]) * span + .05 : span)), root.map((v, i) => v + (i < 2 ? Math.abs(e[i]) * span + .05 : span)), { k: .004 });
  for (const [share, count, wide, off] of [[1, tips.length * 2 - 3, .050, 0], [.66, tips.length + 4, .048, .020], [.38, tips.length + 4, .044, .034]]) for (let i = 0; i < count; i++) {
    const t = i / (count - 1), q = t * (tips.length - 1), j = min(tips.length - 2, Math.floor(q)), a = along(1 - t * .96), b = mixed(a, mixed(tips[j], tips[j + 1], q - j), share); for (const side of off ? [off, -off] : [i % 2 ? .008 : -.008]) { const m = mixed(a, b, .55); s.limb([[...P(a, side), .030], [...P(m, side * 1.1), wide], [...P(b, side * .8), wide * .70]], { flat: [n, .34], k: .004 }); s.press([P(a, side + Math.sign(side) * .012), P(b, side + Math.sign(side) * .010)], .005, -.0035); }
  } return s;
}
// the cloth that carries them, spreading over the base
function cloth() {
  const s = new Sculpt({ k: .03, cell: .019 }), mid = (z) => [.02 - .10 * min(1, z / 1.2), -.10 * min(1, z / .7)], R = (z) => .088 + .50 * exp(-z / .17) + .05 * max(0, z - .7);
  return s.part((x, y, z) => { const [a, b] = mid(z), u = x - a, v = y - b, w = atan2(v, u), r = R(max(z, 0)); return max((hypot(u, v) - r * (1 + .24 * (1 - 2 * Math.abs(sin(w * 5 + .9 * sin(w * 2 + 1) + z * .7)) ** 1.4))) * .36, -z - .01, z - 1.3); }, [-.86, -.86, -.02], [.86, .86, 1.3]);
}

export function build(s) {
  const pt = place(at.x, at.y, -.71, -.70), g = s.height([at.x, at.y]), z = (h) => g + h;
  stack(s, pt, 0, 0, [[z(-.4), 2.04, 1.94], [z(.13), 2.04, 1.94], [z(.13), 1.82, 1.72], [z(.27), 1.82, 1.72], [z(.29), 1.66, 1.56], [z(TOP - .02), 1.63, 1.53], [z(TOP), 1.60, 1.50]], granite);
  stack(s, pt, 0, .78, [[z(.42), 1.12, .09], [z(1.30), 1.12, .09]], plate, { solid: false }); stack(s, pt, 0, .783, [[z(.46), 1.04, .096], [z(1.26), 1.04, .096]], { c: '#3c3028', r: .55, m: .35 }, { solid: false });
  if (PLAIN.includes('angel')) { stack(s, pt, 0, 0, [[z(TOP), .8, .8], [z(4.5), .5, .5]], granite); return; }
  stack(s, pt, 0, 0, [[z(TOP), 1.24, 1.24], [z(TOP + .04), 1.22, 1.22]], bronze, { solid: false }); s.solid([[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]].map(([u, v]) => pt(u, v)), z(4.4));
  const right = wing([.02, -.12, 2.56], [.42, -.91], [[0, 0], [.20, .16], [.46, .30], [.80, .47]], [[.83, .43], [.83, .24], [.76, .10], [.66, -.03], [.56, -.13], [.48, -.25], [.41, -.38], [.33, -.53], [.20, -.62]]);
  const left = wing([-.14, -.06, 2.56], [-.985, -.17], [[0, 0], [.08, .32], [.24, .62], [.50, .90]], [[.55, .84], [.66, .64], [.71, .44], [.71, .25], [.68, .05], [.62, -.12], [.53, -.27], [.42, -.38], [.26, -.44]]);
  const base = pt(0, 0, z(TOP + .03)); statues(s, [at.x, at.y], [soldier(), angel(), [right], [left], [cloth()]].map((parts) => ({ parts, at: base, a: pt.angle, s: SIZE, style: bronze, tint })), { reach: 260, fine: 36, coarse: 2.8 });
}
export const all = () => ({ parts: [...soldier(), ...angel(), wing([.02, -.12, 2.56], [.42, -.91], [[0, 0], [.20, .16], [.46, .30], [.80, .47]], [[.83, .43], [.83, .24], [.76, .10], [.66, -.03], [.56, -.13], [.48, -.25], [.41, -.38], [.33, -.53], [.20, -.62]]), wing([-.14, -.06, 2.56], [-.985, -.17], [[0, 0], [.08, .32], [.24, .62], [.50, .90]], [[.55, .84], [.66, .64], [.71, .44], [.71, .25], [.68, .05], [.62, -.12], [.53, -.27], [.42, -.38], [.26, -.44]]), cloth()], style: bronze, tint });
