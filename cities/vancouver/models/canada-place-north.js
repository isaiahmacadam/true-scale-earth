// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The harbour end of Canada Place: a low hall under a rounded white roof, a terrace round it on the level above the deck, the stairs
// up to it, and the open deck at the tip. Outlines, terrace, stairs, trees and heights are read from the federal LiDAR (2016), the
// look from photos of the deck (Linsdell, May 2011) and of the terrace (Steinberger, June 2008). What is inside the hall is not shown.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, inset } from '../../../src/world/front.js';
import { shrubBody } from '../../../src/world/vines.js';

const plain = { c: '#e9eae7', r: .45 }, white = { c: '#e4e5e2', r: .5, finish: FINISH.panels }, under = { c: '#a9adad', r: .7 }, skin = { c: '#dfe1de', r: .38, m: .1 }, seam = { c: '#b9bdbc', r: .5 }, roof = { c: '#cfd0cb', r: .8 };
const panes = [{ c: '#54503f', r: .08, m: .35, glow: .7 }, { c: '#26333a', r: .06, m: .45 }, { c: '#2b3a42', r: .06, m: .45 }, { c: '#222e35', r: .06, m: .45 }], teal = { c: '#3fae90' }, back = { c: '#2b7567', r: .5, glow: .1 }, louvre = { c: '#c9cccb', r: .6, finish: FINISH.slats }, foot = { c: '#8a6350', r: .85, finish: FINISH.tiles };
const deck = { c: '#8f8a80', r: .92, finish: FINISH.slabs }, pebble = { c: '#8f8170', r: .95, finish: FINISH.concrete }, brick = { c: '#735a50', r: .92, finish: FINISH.herring }, step = { c: '#a4a39d', r: .9, finish: FINISH.concrete }, clay = { c: '#a0603f', r: .9 }, soil = { c: '#3a2f27', r: 1 }, leaf = { c: '#2f4427', r: 1 };

const DECK = 16.4, UP = 21.5, TOP = 24.9, RIM = 24.2;
// directions here: u along the pier towards the harbour, v across it from the east basin to the west
export const N = (u, v) => [780 + u * .88295 - v * .46947, 440 + u * .46947 + v * .88295];
const all = (p) => p.map(([u, v]) => N(u, v)), lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
// where the podium ends and the terrace begins, from the west side round the drum to the east side
export const PODIUM = [[23.4, 74.6], [23.4, 70.5], [31.3, 70.5], [31.3, 62.5], [28.7, 62.5], [28.7, 47.5], [38, 45.5], [44, 41], [46.8, 36], [46.8, 31], [44.7, 23.6], [40.4, 16.7], [34.6, 13.6], [34.6, 7.2]].map(([u, v]) => N(u, v));
// the edge of the roof: straight on two sides, round towards the harbour
const nose = [[143, 14.3], [145.5, 14.8], [147.8, 16.2], [149.5, 18.3], [150.4, 20.8], [150.5, 23.4], [149.8, 26], [148.3, 28.3], [146, 30.4], [143.2, 32]], ROOF = [[51, 14.3], [112, 14.3], ...nose, [133.4, 35.4], [67.5, 58.4]], ROUND = [1, 2 + nose.length];      // the sides between these two corners come down to the deck
const INNER = inset(ROOF, .86).slice(ROUND[0], ROUND[1] + 1);      // the terrace goes on as the floor inside the round end
const TERRACE = [[34.6, 4.1], [84.3, 4.3], [84.3, 9.3], [112, 9.3], ...INNER, [133.8, 42], [126, 44.6], [119.5, 50], [111.5, 52], [93.5, 57.7], [90, 61], [67.2, 66], [59.5, 67.4], [57.3, 60.5], [47.9, 64.3], [47.1, 69.6], [44.3, 66.8], [36, 67.5], [34.5, 74.4]];
const EDGE = [[880, 498.3], [963.5, 543.1], [967.2, 551.5], [963.7, 557.5], [957, 559], [860, 545.2]];

export function northGround(s) {
  // slabs of fine pebbles, a narrow line of brick at every joint, broad bands of brick towards the tip
  const line = (a, b, width, style = brick) => ({ line: [N(...a), N(...b)], width, style }), bands = [line([116, 8.6], [205, 8.6], 1.5), line([121, 49.5], [208, 19], 1.5), line([151, 22], [204, 11.5], 1.5), line([150, 26], [190, 26], 1.1), ...Array.from({ length: 27 }, (_, i) => line([121 + i * 3.1, 2], [121 + i * 3.1, 56], .32))];
  s.inlay(bands, () => s.ground(EDGE.map((p) => [...p, DECK]), pebble, { under: 1 }));
  s.ground([...all(TERRACE), ...PODIUM].map((p) => [...p, UP]), deck, { under: .9 });
  s.steps([...N(95, 6.9), DECK], [...N(95, 9.3), DECK], [...N(84.3, 6.9), UP], [...N(84.3, 9.3), UP], step); s.steps([...N(37.7, 79), DECK], [...N(34.8, 76.2), DECK], [...N(47.1, 69.6), UP], [...N(44.3, 66.8), UP], step);
}

export function north(s, { rail, lamp, seat, planter }) {
  const f = new Front(s), wall = (a, b) => frame(N(...a), N(...b));
  // the storey under the terrace: white panels with long windows. Along the east rim a covered walk joins both ends of the deck (estimated, the scan only sees the terrace above)
  const low = [[34.6, 7.1], [84.3, 7.1], [84.3, 9.55], [111.7, 9.55], [111.7, 14.6]], west = [[133.2, 35.6], [133.5, 41.8], [125.8, 44.4], [119.3, 49.7], [111.4, 51.7], [93.4, 57.4], [89.9, 60.7], [67.1, 65.7], [59.7, 67.1], [57.5, 60.2], [47.7, 64.1], [46.5, 66.6], [35.8, 67.2], [34.2, 74.1], [23.4, 74.3]];
  for (const line of [low, west]) for (let i = 0; i < line.length - 1; i++) {
    const w = wall(line[i], line[i + 1]); if (w.l < 9) { f.rect(w, 0, DECK - .2, w.l, UP - .15, 0, white); continue; }
    const n = Math.max(1, Math.round(w.l / 14)), b = w.l / n; for (let k = 0; k < n; k++) { const a = k * b, x = [a + 1.4, DECK + .45, a + b - 1.4, DECK + 3]; f.hole(w, a, DECK - .2, a + b, UP - .15, x, .22, { wall: white, side: plain }); f.glazing(w, x[0], x[2], x[1], x[3], { bay: 1.8, floor: 9, list: panes, lit: .25, id: 300 + i * 9 + k, line: plain, w: .06, d: -.22, out: -.14 }); }
  }
  s.face([...all(TERRACE), ...PODIUM].map((p) => [...p, UP - .88]), under, false);
  s.solid([...low.map((p) => N(...p)), ...all(west), ...PODIUM], UP - .1);
  for (let u = 39; u < 84; u += 7.4) s.rod([...N(u, 4.75), DECK], [...N(u, 4.75), UP - .9], .24, plain, 12);

  // the hall itself: a window band all round, on the round end two storeys of it with a skirt of green glass between
  const p = all(ROOF), n = p.length, ring = (d) => inset(p, d), W = ring(.8), sides = Array.from({ length: n }, (_, i) => frame(W[i], W[(i + 1) % n]));
  sides.forEach((w, i) => {
    const o = { bay: 1.55, list: panes, line: plain, w: .07, d: 0, out: .09 }; if (i < ROUND[0] || i >= ROUND[1]) {
      f.rect(w, 0, UP - .1, w.l, UP + .35, .04, foot).rect(w, 0, 23.5, w.l, RIM, 0, plain); const m = Math.max(1, Math.round(w.l / 15.5)), b = w.l / m; for (let k = 0; k < m; k++) { const cut = k * b + b - (k % 2 ? 3.1 : 0); f.glazing(w, k * b, cut, UP + .35, 23.5, { ...o, floor: 9, lit: .15, id: 330 + i * 9 + k }); if (k % 2) f.rect(w, cut, UP + .35, (k + 1) * b, 23.5, .05, louvre); }
    } else {
      f.rect(w, 0, DECK - .1, w.l, DECK + .3, .1, plain).glazing(w, 0, w.l, DECK + .3, 18.95, { ...o, floor: 1.35, lit: .3, id: 350 + i }).rect(w, 0, 18.95, w.l, UP, 0, back).glazing(w, 0, w.l, UP, RIM, { ...o, floor: 1.35, lit: .2, id: 370 + i });
    }
  });
  // the skirt: bent panes between white ribs
  const chain = (d, z) => ring(d).slice(ROUND[0], ROUND[1] + 1).map((q) => [...q, z]), S = [[-.95, 18.95], [-.92, 19.6], [-.66, 20.3], [-.2, 20.9], [.4, 21.3], [.8, 21.42]].map(([d, z]) => chain(d, z)), three = ([x, y, z]) => [x, z, -y];
  s.glass.loft(S.map((r) => r.map(three)), teal, { keep: true }); for (const e of [0, S[0].length - 1]) { const m = [...lerp(S[0][e], S.at(-1)[e], 1).slice(0, 2), 18.95]; for (let j = 0; j < S.length - 1; j++) s.raw([m, S[j][e], S[j + 1][e]].flatMap(three), teal, s.glass); } f.done(); s.kit.loft([chain(-.95, 18.92), chain(.8, 18.92)].reverse().map((r) => r.map(three)), under);
  for (let i = 0; i < S[0].length - 1; i++) { const m = Math.max(1, Math.round(sides[ROUND[0] + i].l / 1.55)); for (let k = 0; k < m + (i === S[0].length - 2); k++) for (let j = 0; j < S.length - 1; j++) s.rod(lerp(S[j][i], S[j][i + 1], k / m), lerp(S[j + 1][i], S[j + 1][i + 1], k / m), .06, plain, 5, true); for (const j of [0, 2]) s.rod(S[j][i], S[j][i + 1], j ? .045 : .11, plain, 6, true); }
  // the roof: a thick white rim that rolls over into a nearly flat top, with a fine seam every three metres
  const R = [[.8, RIM], [.12, RIM - .02], [-.02, RIM + .25], [0, 24.75], [.2, 25.15], [.75, 25.55], [1.7, 25.9], [3.2, 26.2], [5.6, 26.42]].map(([d, z]) => ring(d).map((q) => [...q, z])), at = (r, i) => r[i % n];
  s.kit.loft(R.map((r) => r.map(three)), skin, { keep: true }).loft(R.map((r) => [three(r[n - 1]), three(r[0])]), skin, { keep: true }); s.face(R.at(-1), roof);
  sides.forEach((w, i) => { const m = Math.max(1, Math.round(w.l / 3.1)); for (let k = 0; k < m; k++) for (let j = 2; j < R.length - 1; j++) s.rod(lerp(at(R[j], i), at(R[j], i + 1), k / m), lerp(at(R[j + 1], i), at(R[j + 1], i + 1), k / m), .025, seam, 3, true); });
  s.solid(W, 26.3);

  // between the round hall and this one: a bridge one walks under, a stair tower and three glass ridges that light the rooms below
  const box = (q, z0, z1, st, top) => { s.prism(all(q), z0, z1, st, { solid: true, top }); }; s.prism(all([[45.5, 33], [57, 33], [56.2, 37.4], [45.5, 37.4]]), 24.1, 25.6, white, { top: roof }); box([[39.6, 41], [45, 41], [45, 47.6], [39.6, 47.6]], UP - .1, 28.6, white, roof);
  for (const u of [33.4, 36.8, 40.2]) { const [a, b, c, d, e, g] = [[u - 1.5, 50.2, 25], [u + 1.5, 50.2, 25], [u + 3, 60, 25], [u, 60, 25], [u, 50.2, 26.6], [u + 1.5, 60, 26.6]].map(([x, y, z]) => [...N(x, y), z]); s.prism([a, b, c, d].map(([x, y]) => [x, y]), UP - .1, 25, white, { solid: true, top: back }); s.panel(b, c, g, e, teal, s.glass).panel(d, a, e, g, teal, s.glass); s.raw([a, b, e, c, d, g].flatMap(three), plain); s.rod(e, g, .07, plain, 5); for (let k = 0; k <= 5; k++) for (const [x, y] of [[a, d], [b, c]]) s.rod(lerp(x, y, k / 5), lerp(e, g, k / 5), .05, plain, 4); }
  // glass over the west stair
  const A = [36.25, 77.6, DECK], B = [45.7, 68.2, UP], arch = Array.from({ length: 9 }, (_, k) => { const c = lerp(A, B, k / 8), q = [...Array.from({ length: 9 }, (_, i) => { const g = i / 8 * Math.PI; return [Math.cos(g) * 2.25, 1.9 + Math.sin(g) * 1.35]; })]; return [[2.25, 0], ...q, [-2.25, 0]].map(([o, h]) => [...N(c[0] + o * .7, c[1] + o * .71), c[2] + h]); });
  s.glass.loft(arch.map((r) => r.map(three)), teal); for (const [k, r] of arch.entries()) for (let i = 0; i < r.length - 1; i++) { s.rod(r[i], r[i + 1], k % 8 ? .05 : .09, plain, 5, true); if (k < 8 && [1, 3, 5, 7, 9].includes(i)) s.rod(r[i], arch[k + 1][i], .04, plain, 4, true); } for (const i of [0, 10]) s.solid([arch[0][i], arch[8][i]].map(([x, y]) => [x, y]), UP + 3, false);

  // rails round the terrace and beside the stairs, trees in round grates, lamps and benches
  const line = (q, z = UP) => q.map(([u, v]) => [...N(u, v), z]); rail(line([[34.8, 7.1], [34.8, 4.3], [84.1, 4.5], [84.1, 6.9]])); rail(line([[84.3, 9.5], [111.8, 9.5], [111.8, 14.4]])); rail(line([[133, 36.2], [133.6, 41.9], [125.9, 44.5], [119.4, 49.9], [111.4, 51.9], [93.4, 57.6], [89.9, 60.9], [67.2, 65.9], [59.6, 67.2], [57.4, 60.4], [48, 64.2], [47.2, 69.5]])); rail(line([[44.2, 67], [36.1, 67.7], [34.4, 74.2], [23.6, 74.4]]));
  for (const v of [6.9, 9.3]) rail([[...N(95, v), DECK], [...N(84.3, v), UP]]);
  for (const u of [44.4, 50.4, 56.6]) { const [x, y] = N(u, 8); s.kit.cyl(1.3, 1.3, .1, 20, step, x, UP + .05, -y); s.kit.cyl(.55, .55, .04, 12, soil, x, UP + .12, -y); s.tree(x, y, 6.4 + (u % 1), 2.2, 3 + 16 + (3 << 8)); }
  for (const u of [40, 60.5, 74]) lamp(...N(u, 5), UP); for (const u of [66, 79]) seat(...N(u, 12.6), UP, .489 + Math.PI); for (const [u, v] of [[72, 63.6], [101, 54]]) lamp(...N(u, v), UP);

  // the tip: planters with pines, one with a small tree, clay pots with flowers, white frames where the ships' bridges are hung
  for (const [u, v, l, w, k] of [[160, 23.5, 6.4, 6.4, 3], [164, 12.4, 3.4, 3.4, 1], [166.5, 32, 3.4, 3.4, 1]]) planter(...N(u, v), DECK, l, w, 1.1, .489, k, true);
  for (const [u, v] of [[173.4, 22.2], [174.6, 23.4], [173, 24]]) { const [x, y] = N(u, v), q = (r, h) => { const g = Array.from({ length: 17 }, (_, i) => [x + Math.cos(i / 8 * Math.PI) * r, DECK + h, -y - Math.sin(i / 8 * Math.PI) * r]); return g; }; s.kit.loft([q(.34, 0), q(.52, .48), q(.56, .48), q(.56, .58), q(.48, .58), q(.46, .5), q(.02, .52)], clay); s.kit.add(shrubBody(.6).scale(.44, .44, .44), leaf, x, DECK + .55, -y); s.shrub(x, y, DECK + .5, .46, .4, u > 173.2 ? [.55, .36, .03, 1] : [.42, .07, .05, 1]); s.solid([[x - .4, y - .4], [x + .4, y - .4], [x + .4, y + .4], [x - .4, y + .4]], DECK + .7); }
  for (const [u, v, a] of [[111, 60.3, -.35], [172, 38.9, -.35], [104, 5.6, 0], [126, 5.6, 0]]) { const c = N(u, v), t = .489 + a, X = Math.cos(t), Y = Math.sin(t); for (const o of [-1.9, 1.9]) { for (const d of [-.35, .35]) s.box(c[0] + X * o - Y * d, c[1] + Y * o + X * d, DECK, .22, .22, 3.3, plain, t); s.box(c[0] + X * o, c[1] + Y * o, DECK, .5, 1.1, .3, plain, t); } s.box(...c, DECK + 3.2, 4.3, 1, .5, plain, t); s.solid([[c[0] - X * 2, c[1] - Y * 2], [c[0] - X * 1.7, c[1] - Y * 1.7]], DECK + 3, false).solid([[c[0] + X * 1.7, c[1] + Y * 1.7], [c[0] + X * 2, c[1] + Y * 2]], DECK + 3, false); }
}
