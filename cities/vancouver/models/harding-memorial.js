// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Harding Memorial in Stanley Park, granite and bronze, unveiled in 1925 where the president of the United States had spoken in 1923.
// Charles Marega (1871 to 1939); his copyright has ended in Canada. Shapes: photos on Wikimedia Commons (an autochrome of 1926, a print of
// 1927 and a photo of 2007). Place, direction, length and height: federal laser scan; the position in the city's list is 220 m away.
// Guessed: the depth of the basin, the curve of the seat, the backs, the terrace wall towards the slope. 3D made with: Claude Opus 5.6
import { Sculpt, aged, statues } from '../../../src/world/sculpt.js';
import { FINISH } from '../../../src/world/site.js';
import { footing, place, stack } from '../../../src/world/plinth.js';
import { face, hand, shoe } from '../../../src/world/figure.js';
import { Front, frame } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';

const granite = { c: '#9d9b95', r: .86, finish: FINISH.concrete }, footed = { c: '#8b8881', r: .92, finish: FINISH.ashlar }, joint = { c: '#85837d', r: .9 }, paved = { c: '#8f877b', r: .92, finish: FINISH.slabs }, water = { water: true, c: '#2c3a36', r: .08 }, dark = { c: '#41392c', r: .45, m: .5 }, bronze = { c: '#3a3d38', r: .45, m: .5 }, tint = aged('#33332d', '#6d9486', '#141512', 1), hedge = { c: '#26381a', r: .95 };
const X = -888.1, Y = 1609.7, pt = place(X, Y, -1, 0), B = { both: true }, { sin, cos, abs } = Math;      // the front of the main block; it looks west over the lawn

export const at = { x: X - 1.5, y: Y, radius: 10 };

export function build(s) {
  const lawn = s.height(pt(0, 6.2)), T = lawn + .45, z = (h) => T + h, sq = (u0, u1, v0, v1, h) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => pt(u, v, h));
  // the terrace with three wide steps
  s.clear([[-6.4, -2.4], [-6.4, 4.25], [-5.1, 4.25], [-5.1, 5.3], [5.1, 5.3], [5.1, 4.25], [6.4, 4.25], [6.4, -2.4]].map(([u, v]) => pt(u, v, 0).slice(0, 2)));      // no further than the terrace and its steps lie
  s.steps(pt(-5.1, 5.3, null), pt(5.1, 5.3, null), pt(-5.1, 4.25, T), pt(5.1, 4.25, T), granite, { rise: .15, under: .5 });
  s.ground(sq(-6.4, 6.4, 1.62, 4.25, T), paved, { under: 2.2 }).ground(sq(-6.4, -2.45, -2.4, 1.62, T), paved, { under: 2.2 }).ground(sq(2.45, 6.4, -2.4, 1.62, T), paved, { under: 2.2 }).ground(sq(-2.45, 2.45, -2.4, 0, T), paved, { under: 2.2 });
  footing(s, [[5.1, 4.25], [6.4, 4.25], [6.4, -2.4], [-6.4, -2.4], [-6.4, 4.25], [-5.1, 4.25]].map(([u, v]) => pt(u, v, T)), footed, { lip: .05 }); for (const e of [-1, 1]) { const q = [pt(e * 5.1, 5.3, s.height(pt(e * 5.1, 5.3))), pt(e * 5.1, 4.25, T)]; footing(s, e > 0 ? q : q.reverse(), granite, { solid: false }); }      // the slope behind lies up to 2 m lower
  // the basin in front of the block, bowed forward, with a low rim
  const bow = Array.from({ length: 13 }, (_, i) => { const u = (i / 12 - .5) * 3.7; return [u, 1.0 + cos(u / 1.85 * 1.15) * .62]; }), rim = [[-2.45, .14], [-2.45, .78], [-1.95, .78], ...bow.slice(1, -1), [1.95, .78], [2.45, .78], [2.45, .14]];
  s.ground([...rim, [2.45, 0], [-2.45, 0]].map(([u, v]) => pt(u, v, T - .12)), water); for (const e of [-1, 1]) s.ground([[e * 2.45, .78], [e * 2.45, 1.62], [0, 1.62], ...(e > 0 ? bow.slice(6, -1) : bow.slice(1, 7).reverse()), [e * 1.95, .78]].map(([u, v]) => pt(u, v, T)), paved, { under: .4 });
  s.coping(rim.map(([u, v]) => pt(u, v, T)), .17, .28, granite, { sink: .4 });
  // the block: a long base, two wings with the president's words, and between them the panel with his portrait
  stack(s, pt, 0, -.75, [[z(-.6), 4.55, 1.5], [z(.52), 4.55, 1.5], [z(.52), 4.5, 1.45], [z(.80), 4.5, 1.45]], granite); stack(s, pt, 0, -.98, [[z(.80), 4.24, .84], [z(2.16), 4.24, .84]], granite);
  for (const e of [-1, 1]) stack(s, pt, e * 1.66, -.4, [[z(.80), .92, .36], [z(2.16), .92, .36]], granite); stack(s, pt, 0, -.44, [[z(.80), 1.12, .28], [z(2.1), 1.12, .28]], granite);
  // seat and wall bend forward to the end piers, where the eagles sit
  for (const e of [-1, 1]) {
    const arc = (r0, r1, v0) => Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 1.5; return [e * (2.9 + sin(t) * r0), v0 + (1 - cos(t)) * r1]; }), order = (l) => (e > 0 ? l : [...l].reverse()).map(([u, v]) => pt(u, v, T)), back = [[e * 2.25, -1.15], ...arc(2.75, 4.1, -1.15)], seat = [[e * 2.25, -.8], ...arc(2.4, 3.75, -.8)];
    s.coping(order(back), .98, .26, granite, { sink: .9 }).coping(order(seat), .38, .34, granite, { sink: .1 }).coping(order(seat).map((p) => [p[0], p[1], p[2] + .38]), .07, .46, granite, { sink: 0, solid: false }); s.solid(order([[e * 2.4, -1.62], ...arc(3.25, 4.4, -1.62).slice(0, 7)]), z(1.25), false);
    stack(s, pt, e * 5.72, 3.55, [[z(-1.5), 1.15, 1.75], [z(.16), 1.15, 1.75], [z(.16), .95, 1.0], [z(1.18), .95, 1.0]].map(([h, w, d]) => [h, w, d]), granite);
  }
  const green = [1, -1].map(clipped); statues(s, pt(0, 0), green.map((parts) => ({ parts, at: pt(0, 0, T), a: pt.angle, s: 1, style: hedge, tint: aged('#38521f', '#4c6a28', '#141d0a', .9) })), { reach: 160, fine: 26, coarse: 3 });
  const L = [1, -1].map((m) => ({ parts: woman(m), at: pt(-m * .83, -.28, z(.80)), a: pt.angle, s: 1.265, style: bronze, tint })); L.push({ parts: garland(), at: pt(0, -.12, z(.80)), a: pt.angle, s: 1.265, style: bronze, tint });
  const bird = eagle(); for (const e of [-1, 1]) L.push({ parts: bird, at: pt(e * 5.05, 3.9, z(.0)), a: pt.angle + e * -.5, s: 1, style: bronze, tint });
  statues(s, pt(0, 0), L, { reach: 200, fine: 34, coarse: 2.8 });
  visited(s, pt(0, 0), 55, [(d) => {
    const F = new Front(d), f = frame(pt(-.56, -.3), pt(.56, -.3)); letters(F, f, 'HARDING', (f.l - textWidth('HARDING', .085)) / 2, z(1.30), .085, .012, dark, 1.4);
    for (const e of [-1, 1]) { const q = frame(pt(e * 1.66 - .46, -.22), pt(e * 1.66 + .46, -.22)); for (let i = 0; i < 17; i++) F.rect(q, .1 + (i % 5 === 0 ? .08 : 0), z(2.0 - i * .062), .82 - (i % 4 === 3 ? .2 : (i % 3) * .03), z(2.014 - i * .062), .003, joint); }
    F.rect(frame(pt(-2.275, 0), pt(2.275, 0)), 0, z(.515), 4.55, z(.525), .004, joint); F.done();
  }]);
}

// One of the two women. m = 1 stands on the left for whoever looks at them; the other is her mirror image
export function woman(m) {
  const s = new Sculpt({ k: .022, cell: .0165 }), h = new Sculpt({ k: .02, cell: .0078 }), M = ([x, ...r]) => [x * m, ...r], P = (l) => l.map(M);
  s.limb(P([[0, -.01, .98, .135], [.01, 0, .55, .155], [.01, .0, .07, .175]]), { oval: [1.12, .82], folds: [15, .017, m > 0 ? 0 : 2, .5 * m] }).part((x, y, z) => z - .035, [-.3, -.3, -.2], [.3, .3, .06], { cut: true, k: .01 }).limb(P([[-.06, .06, .86, .075], [-.075, .115, .52, .058], [-.08, .10, .15, .05]]), { k: .05 });
  s.in(M([-.085, .10, .088]), M([-.2, 1, 0]), [0, 0, 1], .92, (q) => shoe(q, { turn: -m })); s.in(M([.09, .06, .088]), M([.3, 1, 0]), [0, 0, 1], .92, (q) => shoe(q, { turn: m }));
  // the tunic falls over the belt and ends at the hip
  s.limb(P([[0, 0, .93, .150], [0, .004, 1.10, .122], [0, .008, 1.28, .136], [0, -.012, 1.415, .098]]), { oval: [1.2, .84], folds: [13, .010, 1, 0], k: .015 })
    .limb(P([[-.19, -.02, .90, .012], [-.12, .115, .885, .012], [.0, .14, .90, .012], [.12, .115, .885, .012], [.19, -.02, .90, .012]]), { k: .012 }).press(P([[-.16, .06, 1.115], [0, .125, 1.105], [.16, .06, 1.115]]), .014, .012).ball([.068, .092, 1.285], [.06, .052, .06], { ...B, k: .045 });
  s.limb([[-.13, .055, 1.44, .012], [-.05, .115, 1.395, .013], [.05, .115, 1.395, .013], [.13, .055, 1.44, .012]], { k: .012 }).ball([.145, -.015, 1.42], [.062, .06, .052], { ...B, k: .05 });
  // the outer hand rests on a tall shield, the inner one holds the garland
  s.limb(P([[.19, -.015, 1.40, .050], [.255, -.02, 1.14, .041], [.30, .06, .945, .028]]), { k: .03 }).limb(P([[-.19, -.01, 1.40, .050], [-.30, .06, 1.20, .041], [-.44, .13, 1.115, .028]]), { k: .03 });
  h.in(M([.305, .07, .925]), M([.5, .2, -1]), M([-.05, .9, -.45]), .95, (q) => hand(q, { turn: m, curl: .3, spread: .06 })); h.in(M([-.455, .135, 1.115]), [0, .25, -1], M([-1, .15, 0]), .95, (q) => hand(q, { turn: -m, curl: .45, spread: .05 }));
  s.ball(M([.30, .085, .475]), [.215, .034, .465], { turn: [-.62 * m, .04, 0], k: .008 }).in(M([.30, .085, .475]), M([.58, .81, 0]), [0, 0, 1], 1, (q) => {
    q.limb(Array.from({ length: 29 }, (_, i) => [sin(i * Math.PI / 14) * .195, .012, cos(i * Math.PI / 14) * .435, .013]), { k: .006 }).press([[-.18, .03, .13], [0, .04, .13], [.18, .03, .13]], .012, -.006); if (m > 0) q.press([[0, .04, .40], [0, .04, .13]], .012, -.006).press([[-.18, .03, -.12], [0, .04, -.12], [.18, .03, -.12]], .012, -.006); else for (let i = -3; i < 4; i++) q.press([[i * .05, .037, .12], [i * .045, .036, -.40 + abs(i) * .05]], .014, -.006); });
  // the head is turned to the other woman; hair in waves with a roll all round
  h.in([-.012 * m, .008, 1.655], M([-1, .55, .02]), [0, 0, 1], .97, (q) => {
    q.limb([[0, -.045, .03, .092], [0, -.015, .06, .09]], { cloth: [22, .010, 1.4, 1.1] }).ball([0, .10, -.03], [.078, .062, .098], { cut: true, k: .012 }); face(q, { neck: .13, jaw: .9, nose: .9 });
    q.limb([[-.092, -.02, -.03, .024], [-.088, .035, .03, .024], [-.05, .072, .075, .023], [0, .085, .088, .021], [.05, .072, .075, .023], [.088, .035, .03, .024], [.092, -.02, -.03, .024]], { k: .014, cloth: [30, .009, 1.8, .8] }).ball([0, -.125, -.005], [.055, .05, .055], { k: .015 }).limb([[-.085, -.03, -.03, .025], [0, -.09, -.055, .034], [.085, -.03, -.03, .025]], { k: .02, cloth: [30, .008, 1] });
  });
  return [s, h];
}

// a clipped hedge behind the bent wall, on the side e of the block; x is minus u
function clipped(e) {
  const line = [[-e * 2.4, -1.62], ...Array.from({ length: 7 }, (_, i) => { const t = i / 8 * 1.5; return [-e * (2.9 + sin(t) * 3.25), -1.62 + (1 - cos(t)) * 4.4]; })], { max, min, hypot } = Math, xs = line.map((p) => p[0]), n = (x, y, z) => sin(x * 23 + 2.1 * sin(z * 13 + y * 9)) * sin(z * 21 + 1.7 * sin(y * 19 + x * 11)) * .5 + sin(x * 47 + z * 31 + 2 * sin(y * 41)) * sin(z * 53 - x * 29 + y * 37) * .5;
  const off = (x, y) => { let d = 9; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); d = min(d, hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return d; };
  return new Sculpt({ k: .02, cell: .06 }).part((x, y, z) => { const b = off(x, y) - .17 + z * .03, c = abs(z - .55) - .63; return (hypot(max(b, 0), max(c, 0)) + min(0, max(b, c)) - .08 + .035 * n(x, y, z) + .025 * sin(x * 3.1 + y * 2) * sin(z * 2.7 + 1)) * .5; }, [min(...xs) - .35, -1.95, -.2], [max(...xs) + .35, 1.6, 1.4]);
}

// laurel leaves on a cord between their hands, hanging over the panel, and the president's profile on it
export function garland() {
  const s = new Sculpt({ k: .008, cell: .0095 }), n = 22; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, x = t * .27, z = 1.075 - (1 - t * t) * .045; for (const [a, b] of [[.05, .022], [-.05, .018], [.01, -.012]]) s.ball([x, .005 + b, z + a * .45], [.034, .010, .016], { turn: [0, 0, (i % 2 ? .6 : -.5) + a * 6], k: .004 }); }
  s.in([.0, -.135, .74], [.96, .1, 0], [0, 0, 1], .9, (q) => { q.limb([[0, -.045, .025, .086], [0, -.02, .05, .088]], { cloth: [26, .006, 1.4, 1.1], k: .01 }).ball([0, .10, -.02], [.09, .062, .09], { cut: true, k: .012 }); face(q, { neck: .06, age: 1 }); });
  return s;
}

// an eagle upright with folded wings, its head turned to the side
export function eagle() {
  const s = new Sculpt({ k: .03, cell: .0145 }); s.limb([[0, -.10, .22, .13], [0, -.02, .50, .19], [0, .03, .76, .15], [0, .03, .93, .085]], { k: .05, cloth: [16, .010, 0, .4] });
  for (const e of [1, -1]) { const w = [[e * .15, .02, .88, .06], [e * .215, .03, .70, .15], [e * .215, -.03, .42, .15], [e * .15, -.10, .12, .08]]; s.limb(w, { flat: [[e, .55, 0], .32], k: .02 }); const on = ([x, y, z, r], o, l = z) => [x + e * (.876 * r * .34 - .48 * o), y + .48 * r * .34 + .876 * o, l];
    for (let i = 0; i < 5; i++) { const o = (i - 2) * .048; s.press([on(w[1], o, .66 - i * .015), on(w[2], o), on(w[3], o * .5, .14)], .012, .012); } for (let i = 0; i < 4; i++) s.press([-.12, 0, .12].map((o) => on(w[1], o, .82 - i * .065 - abs(o) * .3)), .013, .009); }
  s.limb([[0, -.14, .20, .09], [0, -.2, .03, .10]], { flat: [[0, 1, .2], .3], k: .03 }).limb([[.08, .05, .28, .085], [.09, .08, .10, .045]], { ...B, k: .03, cloth: [20, .008, 0] }); for (const u of [-.035, 0, .035]) s.limb([[.09 + u * .4, .08, .05, .025], [.09 + u, .16, .035, .02], [.09 + u * 1.3, .21, .012, .010]], { ...B, k: .012 });
  s.in([0, .06, 1.02], [.8, .6, .0], [0, 0, 1], 1, (q) => q.ball([0, 0, 0], [.068, .10, .072]).limb([[0, .07, .012, .034], [0, .13, .006, .026], [0, .158, -.022, .012]], { k: .012 }).ball([.05, .045, .015], [.012, .014, .01], { ...B, cut: true, k: .008 }).limb([[.045, .02, .04, .012], [.045, .075, .03, .012]], { ...B, k: .012 })); return s;
}
