// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// King Edward VII Memorial Fountain beside the Art Gallery, on the Hornby Street side: given by the Daughters of the Empire in 1912 for the forecourt of
// the courthouse, taken down in 1966, here since 1983. Charles Marega; he died in 1939, his copyright has ended. Place and height: federal laser scan of
// 2016. Proportions measured in the photo of 1912 on Wikimedia Commons (category "King Edward VII fountain"), the epitaph read off a photo there of 2013
// ("King Edward VII Fountain in Vancouver in 2013"). Guessed: that the epitaph is on the back, the rest of the back, that nothing but the forecourt has
// changed since 1912, and the words on the small plates, which are left out. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { place, stack } from '../../../src/world/plinth.js';
import { Front, frame } from '../../../src/world/front.js';
import { face } from '../../../src/world/figure.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: 26.1, y: -152.6, radius: 4 };
const { PI, cos, sin, max, min } = Math, stone = { c: '#a5a28c', r: .88 }, pale = { c: '#bfb9aa', r: .84 }, step = { c: '#8b877c', r: .92 }, lime = { c: '#a89e8b', r: .88 }, worn = aged('#a89e8b', '#b8b0a0', '#6e6555', .5), dark = { c: '#4b473f', r: .9 };
const bronze = { c: '#5b5443', r: .5, m: .45 }, tint = aged('#4e4838', '#6f8b7d', '#231f18', .8);

// the king's portrait, looking to his right, on a plate between two strips of oak leaves; the middle is the origin
function portrait() {
  const s = new Sculpt({ k: .01, cell: .0105 }), box = (u, w, h, y) => (x, q, v) => max(Math.abs(x - u) - w, Math.abs(v) - h, q - y, -.02 - q); s.part(box(0, .335, .265, .008), [-.36, -.02, -.29], [.36, .02, .29]);
  for (const e of [-1, 1]) { for (const u of [.18, .33]) s.limb([[e * u, .012, -.26, .010], [e * u, .012, .26, .010]], { k: .004 }); for (let i = 0; i < 9; i++) { const h = -.22 + i * .055, o = i % 2 ? .03 : -.03; s.limb([[e * .255, .006, h - .02, .008], [e * .255 + o, .014, h + .012, .021], [e * .255 + o * 1.7, .008, h + .034, .008]], { k: .006 }); } }
  for (const h of [-.262, .262]) s.limb([[-.33, .012, h, .010], [.33, .012, h, .010]], { k: .004 });
  s.in([0, .008, .045], [1, .1, 0], [0, 0, 1], .98, (q) => { q.ball([0, -.05, .03], [.076, .108, .105], { k: .01 }); face(q, { neck: .1 }); q.limb([[0, -.03, -.12, .066], [0, -.05, -.2, .12]], { oval: [.7, 1.1], k: .03 }).limb([[0, .06, -.075, .034], [0, .045, -.13, .03]], { k: .02, folds: [16, .003] }).limb([[-.02, .085, -.045, .011], [0, .092, -.04, .012], [.02, .085, -.045, .011]], { k: .01 }); });
  return s;
}
// the shield over it, with a rolled edge and a crown
function crest() {
  const s = new Sculpt({ k: .02, cell: .012 }), edge = [[0, .20], [.10, .185], [.145, .13], [.13, .04], [.135, -.06], [.09, -.16], [0, -.22]]; s.ball([0, .0, .0], [.125, .05, .19], { square: .4 }).ball([0, .035, .02], [.085, .035, .11], { k: .01 });
  for (let i = 0; i + 1 < edge.length; i++) s.limb([[edge[i][0], .03, edge[i][1], .024], [edge[i + 1][0], .03, edge[i + 1][1], .024]], { both: true, k: .012 }); s.ball([0, .04, .235], [.06, .035, .03], { k: .015 }).ball([.045, .04, .215], [.025, .025, .022], { both: true, k: .012 });
  return s;
}
function lion() {
  const s = new Sculpt({ k: .014, cell: .0095 }); s.ball([0, .02, .005], [.13, .05, .145]).ball([0, .05, .012], [.085, .06, .095], { k: .02 }).ball([0, .098, -.030], [.050, .042, .040], { k: .018 }).limb([[0, .092, .050, .024], [0, .134, -.004, .021]], { k: .012 }).ball([.036, .096, .030], [.017, .010, .009], { both: true, cut: true, k: .008 }).limb([[.010, .104, .056, .012], [.060, .078, .052, .013]], { both: true, k: .010 });
  s.ball([.020, .132, -.026], [.019, .015, .014], { both: true, k: .008 }).ball([0, .134, -.054], [.024, .03, .012], { cut: true, k: .008 }).ball([0, .112, -.076], [.026, .022, .014], { k: .010 }).ball([.082, .058, .088], [.022, .016, .024], { both: true, k: .012 });
  for (const [n, r, y, w, q] of [[13, .100, .055, .022, 0], [15, .138, .026, .025, .2]]) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + q, b = a + (cos(a) > 0 ? -.26 : .26), long = sin(a) < -.2 ? 1.32 : 1.12; s.limb([[cos(a) * r * .74, y + .006, sin(a) * r * .82, w * .8], [cos(a) * r, y, sin(a) * r * 1.05, w], [cos(b) * r * long, y - .026, sin(b) * r * long * 1.08, w * .5]], { k: .010 }); }
  return s;
}

const F = .5;                                        // the front of the two piers
function stonework(s, pt, z) {
  const n = 32;
  const lathe = (u, v, rows, style, { from = 0, to = 2 * PI, m = 20, flute = 0, deep = 1 } = {}) => { const P = rows.map(([h, r]) => Array.from({ length: m + 1 }, (_, i) => { const t = from + (to - from) * i / m, q = r * (1 - flute * (i % 2)); return pt(u + cos(t) * q, v + sin(t) * q * deep, z(h)); })); for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < m; i++) s.panel(P[j][i + 1], P[j][i], P[j + 1][i], P[j + 1][i + 1], style); };
  // two steps with straight ends, swelling out in the middle
  const swell = (t) => { const k = 1 - Math.abs(t), q = min(1, k / .24); return k <= 0 ? 0 : q * q * (3 - 2 * q) * (1 - .42 * t * t); };
  for (const [w, front, back, wide, far, lo, hi] of [[2.42, F + .42, -.68, 1.52, .55, -.3, .15], [1.86, F + .16, F - .62, 1.18, .44, .10, .30]]) {
    const line = (o, h) => [[-w - o, back], ...Array.from({ length: n + 1 }, (_, i) => { const u = -wide + 2 * wide * i / n; return [u, front + far * swell(u / wide) + o]; }), [w + o, back]].flatMap(([u, v], i, all) => i === 0 ? [pt(u, v, z(h)), pt(u, front + o, z(h))] : i === all.length - 1 ? [pt(u, front + o, z(h)), pt(u, v, z(h))] : [pt(u, v, z(h))]);
    const rows = [line(-.05, lo), line(-.05, hi - .07), line(0, hi - .055), line(0, hi - .012), line(-.012, hi)], top = rows.at(-1); rows.slice(1).forEach((r, k) => { for (let i = 0; i + 1 < r.length; i++) s.panel(rows[k][i + 1], rows[k][i], r[i], r[i + 1], step); });
    const m = top.map((p) => p.slice(0, 2)), mid = pt(0, (front + back) / 2, z(hi)); for (let i = 0; i + 1 < top.length; i++) s.raw([top[i], top[i + 1], mid].flatMap(([x, y, h]) => [x, h, -y]), step); s.raw([top.at(-1), top[0], mid].flatMap(([x, y, h]) => [x, h, -y]), step); s.solid(m, z(hi));
  }
  // the low wall with an inner column on each side, the piers that stand forward of it with a column in front and one behind, and the beams over them
  const B = F - .80, col = (u, v, h, r) => { stack(s, pt, u, v, [[z(h), r * 2.5, r * 2.5], [z(h + .06), r * 2.5, r * 2.5]], pale, { solid: false }); lathe(u, v, [[h + .06, r * 1.2], [h + .09, r * 1.26], [h + .12, r * 1.2], [h + .14, r * 1.05], [h + .17, r], [h + .55, r], [2.24, r * .84], [2.25, r * .94], [2.27, r * .94], [2.28, r * .84], [2.34, r * .84], [2.385, r * 1.16]], pale); stack(s, pt, u, v, [[z(2.385), r * 2.44, r * 2.44], [z(2.43), r * 2.44, r * 2.44]], pale, { solid: false }); };
  stack(s, pt, 0, B, [[z(.05), 2.72, .46], [z(.80), 2.72, .46], [z(.815), 2.74, .50], [z(.93), 2.74, .50]], stone);
  stack(s, pt, 0, B, [[z(2.43), 2.60, .30], [z(2.55), 2.60, .30], [z(2.555), 2.60, .33], [z(2.67), 2.60, .33], [z(2.69), 2.60, .40], [z(2.72), 2.60, .44], [z(2.76), 2.60, .44]], pale, { solid: false });
  for (const e of [-1, 1]) {
    const u = e * 1.64, m = F - .53; stack(s, pt, u, m, [[z(.05), .58, 1.06], [z(.74), .58, 1.06], [z(.76), .54, 1.02], [z(1.0), .54, 1.02]], stone);
    col(u, F - .27, 1.0, .165); col(u, B, 1.0, .165); col(e * .90, B, .93, .15);
    stack(s, pt, u, m, [[z(2.43), .36, .84], [z(2.54), .36, .84], [z(2.545), .39, .87], [z(2.63), .39, .87], [z(2.65), .46, .94], [z(2.69), .52, 1.0], [z(2.73), .70, 1.18], [z(2.76), .74, 1.22], [z(2.80), .74, 1.22], [z(2.83), .60, 1.08]], pale, { solid: false });
  }
  // the pier in the middle
  const P = F - .42, body = .62, c = P - body / 2; stack(s, pt, 0, c, [[z(.05), 1.38, body + .08], [z(.98), 1.38, body + .08], [z(1.0), 1.27, body], [z(2.70), 1.27, body], [z(2.71), 1.31, body + .04], [z(2.74), 1.31, body + .04], [z(2.75), 1.27, body], [z(2.98), 1.27, body], [z(3.0), 1.33, body + .06], [z(3.06), 1.38, body + .11], [z(3.10), 1.62, body + .35], [z(3.17), 1.66, body + .39], [z(3.23), 1.74, body + .47], [z(3.27), 1.74, body + .47], [z(3.31), 1.5, body + .2]], pale);
  // the fluted bowl on its drum
  const half = { from: 0, to: PI, deep: .86 }; lathe(0, P, [[.28, .34], [.33, .34], [.34, .27], [.53, .27]], stone, { ...half, m: 24 }); lathe(0, P, [[.53, .27], [.56, .34], [.62, .44], [.72, .525], [.84, .57], [.87, .575]], pale, { ...half, m: 52, flute: .045 });
  lathe(0, P, [[.87, .575], [.88, .60], [.93, .61], [.95, .585], [1.0, .575], [1.04, .60], [1.07, .625], [1.11, .625], [1.115, .54]], stone, { ...half, m: 28 }); lathe(0, P, [[1.115, .54], [.98, .50], [.90, .0]], dark, { ...half, m: 24 }); s.solid(Array.from({ length: 11 }, (_, i) => pt(cos(i / 10 * PI) * .62, P + sin(i / 10 * PI) * .54)), z(1.11));
}
export function build(s) {
  const pt = place(at.x, at.y, -.64, .768), g = s.height([at.x, at.y]), z = (h) => g + h, P = F - .42;
  visited(s, [at.x, at.y], 300, [(d) => stonework(d, pt, z)], { solid: true });
  statues(s, [at.x, at.y], [{ parts: portrait(), at: pt(0, P + .012, z(2.25)), a: pt.angle, s: 1, style: bronze, tint }, { parts: lion(), at: pt(0, P, z(1.40)), a: pt.angle, s: 1, style: lime, tint: worn }, { parts: crest(), at: pt(0, P, z(3.0)), a: pt.angle, s: 1, style: lime, tint: worn }], { reach: 160, fine: 18, coarse: 2.6 });
  visited(s, [at.x, at.y], 45, [(d) => {
    const D = new Front(d), metal = { c: '#4a4538', r: .5, m: .45 }, f = frame(pt(-.635, P + .004), pt(.635, P + .004)); letters(D, f, 'EDWARD VII.', (f.l - textWidth('EDWARD VII.', .095)) / 2, z(1.82), .095, 0, metal, 1.1); D.done();
    // the epitaph on the back of the pier, cut into the stone
    const C = new Front(d), b = frame(pt(.635, P - .62 - .003), pt(-.635, P - .62 - .003)), carved = { c: '#7d776a', r: .95 }; for (const [t, h, size] of [['IN', 2.50, .062], ['MEMORY OF', 2.40, .062], ['EDWARD VII.', 2.28, .078], ['NOT MONUMENTAL STONE PRESERVES OUR FAME', 2.14, .036], ['NOR SKY-ASPIRING PYRAMIDS OUR NAME', 2.06, .036], ['THE MEMORY OF HIM FOR WHOM THIS STANDS', 1.98, .036], ['SHALL OUTLIVE MARBLE AND DEFACERS HANDS.', 1.90, .036]]) letters(C, b, t, (b.l - textWidth(t, size)) / 2, z(h), size, 0, carved, .9); letters(C, b, 'SHAKESPEARE', b.l - .12 - textWidth('SHAKESPEARE', .028), z(1.83), .028, 0, carved, .9); C.done();
    for (const [u, w] of [[-.30, .10], [0, .33], [.30, .10]]) stack(d, pt, u, P, [[z(1.63), w, .03], [z(1.73), w, .03]], metal, { solid: false });
  }]);
}
export { portrait, lion, crest };
