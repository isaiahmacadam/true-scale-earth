// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The search and rescue station on its pier beside Vanier Park: a blue building on piles, an open workplace below it, a long deck
// with a shed at the end and a gangway down to the boats.
// Place, outlines and heights: federal laser scan 2016, read every half metre; the pier's outline also from OpenStreetMap. Guessed:
// the colour, doors and windows of the building, the open workplace, the piles, what lies on the workbench. The station was reopened in 2016,
// and a new workshop on its concrete wharf was planned in 2021 (https://acee.gc.ca/050/evaluations/document/139068), so it may look different today. No name, no crest, no sign.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front } from '../../../src/world/front.js';
import { raise } from '../../../src/world/flags.js';
import { gangway, slope } from '../../../src/world/gangway.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: -1352, y: -897, radius: 320 }, overGround = true;

const blue = { c: '#86b2ca', r: .5, finish: FINISH.panels }, soffit = { c: '#7d9aa8', r: .8 }, post = { c: '#9dc0d3', r: .45 }, rail = { c: '#4d83a8', r: .5 }, white = { c: '#dfe3e2', r: .6 }, metal = { c: '#9aa3a6', r: .55, m: .3, finish: FINISH.ribs }, gravel = { c: '#a19e96', r: .95 };
const pane = { c: '#5f747a', r: .1 }, room = { c: '#8b928c', r: .1, glow: .3 }, door = { c: '#6f8f9f', r: .6, finish: FINISH.ribs }, dark = { c: '#33393b', r: .7 }, shade = { c: '#8d7a63', r: .7 }, beam = { c: '#8f8b80', r: .92, finish: FINISH.concrete }, deck = { c: '#a29f96', r: .93, finish: FINISH.concrete };
const pile = { c: '#776a5c', r: .95 }, tide = { c: '#4b463d', r: 1 }, bin = { c: '#2560a8', r: .6 }, crate = { c: '#cfc4ad', r: .8 }, green = { c: '#2f6b52', r: .7 };

// u runs along the pier from the park out over the water, v across it to the north
const O = [-1381.4, -913.6], f = (u, v, z) => [O[0] + .9543 * u - .2988 * v, O[1] + .2988 * u + .9543 * v, z], flat = (l) => l.map(([u, v]) => f(u, v).slice(0, 2)), box = (u0, u1, v0, v1) => flat([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), TURN = Math.atan2(.2988, .9543);
const DECK = 3.7, CEILING = 6.7, TOP = 12.55, ROOF = 10.45, DOCK = .95;
const HOUSE = [[0, 0], [24.2, 0], [24.2, 13.1], [.7, 13.2], [-3.3, 3.3], [0, 3.3]], RIM = [[3.2, 2.7], [21.5, 2.7], [21.5, 10.4], [2.6, 10.5], [.9, 5.4], [2.6, 4.6]], BELOW = [[0, 3.1], [21.6, 3.1], [21.6, 0], [24.2, 0], [24.2, 13.1], [.7, 13.2], [-3.3, 3.3], [0, 3.3]];
const PIER = [[-3.6, -.7], [24.8, -.7], [27.5, .8], [27.5, 5.7], [50.3, 5.5], [50.3, 10.4], [68.8, 10.2], [68.8, 16.6], [-3.6, 17.5]], ISLES = [[[-3.6, -.7], [24.8, -.7], [27.5, .8], [27.5, 17.1], [-3.6, 17.5]], [[27.5, 5.7], [50.3, 5.5], [50.3, 16.85], [27.5, 17.1]], [[50.3, 10.4], [68.8, 10.2], [68.8, 16.6], [50.3, 16.85]]];
const DOWN = [f(55, 9.9, DECK + .02), f(60.9, -2.1, DOCK + .05)];
const wall = (s, a, b, z0, z1, style) => s.panel(f(...a, z0), f(...b, z0), f(...b, z1), f(...a, z1), style);

function pier(s) {
  s.prism(flat(PIER), DECK - .32, DECK, beam, { top: deck });
  s.prism(box(-3.6, -3.2, -.7, 17.5), -1.5, DECK - .32, beam);                          // the wall that holds the shore where the pier begins
  PIER.forEach((a, i) => { const b = PIER[(i + 1) % PIER.length]; if (i < PIER.length - 1) s.rod(f(...a, DECK - .6), f(...b, DECK - .6), .32, beam, 4); });
  for (let u = 0; u < 69; u += 4) {
    const lo = u < 25 ? 0 : u < 50 ? 6.2 : 11, hi = 16.2, n = Math.round((hi - lo) / 4); s.prism(box(u - .3, u + .3, lo - .4, hi + .4), DECK - .95, DECK - .3, beam);
    for (let k = 0; k <= n; k++) { const v = lo + (hi - lo) * k / n, lean = k === 0 && u % 8 === 0 ? 1.1 : 0; for (const d of lean ? [0, lean] : [0]) { const p = (z) => f(u - d * (DECK - .9 - z) / 4, v, z); s.rod(p(-3.4), p(.9), .27, tide, 8, true); s.rod(p(.9), p(DECK - .9), .22, pile, 8, true); } }
  }
  const e = -.5; for (const l of [[[.2, e], [21.4, e]], [[24.4, e], [27.3, 1], [27.3, 5.9], [50.5, 5.7], [50.5, 10.6], [54, 10.5]], [[56.1, 10.5], [68.6, 10.4], [68.6, 16.4], [-3, 17.3]]]) s.railing(l.map(([u, v]) => f(u, v, DECK)), 1.07, rail, 2);
  // the shed at the end, a small one and a container
  for (const [u0, u1, v0, v1, z, c] of [[57.2, 67.3, 11.4, 15.4, 7.25, white], [52, 54.4, 12.8, 15.4, 6.05, white], [42.6, 45.1, 6, 12.1, 6.3, metal]]) { s.prism(box(u0, u1, v0, v1), DECK, z, c, { top: metal, solid: true }); }
  for (const u of [58.6, 62.3]) wall(s, [u, 11.37], [u + 2.6, 11.37], DECK + .05, DECK + 2.6, door); wall(s, [65.6, 11.37], [66.5, 11.37], DECK + .05, DECK + 2.1, dark);
}

function house(s) {
  const P = HOUSE, n = P.length; s.prism(flat(BELOW), DECK, CEILING, blue); s.face(P.map(([u, v]) => f(u, v, CEILING)), soffit, false); wall(s, [.05, 3.07], [21.6, 3.07], DECK, CEILING, blue);
  P.forEach((a, i) => {
    const b = P[(i + 1) % n], c = RIM[i], d = RIM[(i + 1) % n]; wall(s, a, b, CEILING, TOP, blue); s.panel(f(...a, TOP), f(...b, TOP), f(...d, 11.6), f(...c, 11.6), metal); s.panel(f(...d, ROOF), f(...c, ROOF), f(...c, 11.6), f(...d, 11.6), white); s.rod(f(...a, TOP), f(...b, TOP), .07, post, 4);
  });
  s.face(RIM.map(([u, v]) => f(u, v, ROOF)), gravel); for (let u = 6; u < 21; u += 4.6) s.prism(box(u - .2, u + .2, 2.8, 10.3), ROOF, 11.45, white);
  for (const u of [.1, 8, 16, 24]) s.rod(f(u, -.2, DECK), f(u, -.2, TOP + .15), .17, post, 10);
  // a window with its frame a little in front of the wall from a to b
  const window = (a, b, z0, z1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], w = ([u, v], z, d) => f(u + o[0] * d, v + o[1] * d, z); s.windows(w(a, z0, .03), w(b, z0, .03), w(b, z1, .03), w(a, z1, .03), pane, { lit: room, share: .5, bay: 1.4, id: a[0] }); for (const [p, q] of [[w(a, z0, .05), w(b, z0, .05)], [w(a, z1, .05), w(b, z1, .05)], [w(a, z0, .05), w(a, z1, .05)], [w(b, z0, .05), w(b, z1, .05)]]) s.rod(p, q, .06, white, 4); };
  for (const u of [2.7, 10.7]) {
    window([u, 0], [u + 2.6, 0], 8.7, 10.7); wall(s, [u + .8, -.03], [u + 1.8, -.03], 8.15, 8.27, dark);
    s.slab([f(u - .2, -1, 10.65), f(u + 2.8, -1, 10.65), f(u + 2.8, 0, 10.95), f(u - .2, 0, 10.95)], .07, { top: shade, under: dark }); for (const d of [.1, 2.5]) s.rod(f(u + d, -.9, 10.7), f(u + d, 0, 11.6), .025, post, 4);
  }
  window([-1.5, 3.3], [-.25, 3.3], 8, 11); for (const u of [21, 14.5, 8, 4]) window([u, 13.2 - u * .004], [u - 2.4, 13.21 - u * .004], 8.4, 10.6); window([24.2, 4.6], [24.2, 8.6], 8.4, 10.6);
  for (const u of [21.4, 16.6, 11.8]) wall(s, [u, 13.2], [u - 3.6, 13.2], DECK + .03, DECK + 2.8, door); wall(s, [24.23, 2], [24.23, 3], DECK + .03, DECK + 2.15, white); wall(s, [24.23, 7], [24.23, 10.6], DECK + .03, DECK + 2.8, door);
  // the way in on the park's side: a tall slot of glass under a round canopy on one post
  const w = (t, d, z) => f(-3.3 + 4 * t - .927 * d, 3.3 + 9.9 * t + .375 * d, z); window([-3.3 + 4 * .84, 3.3 + 9.9 * .84], [-3.3 + 4 * .64, 3.3 + 9.9 * .64], DECK + .05, 9.1);
  const round = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return w(.74 + Math.cos(a) * .16, Math.sin(a) * 1.7, 0).slice(0, 2); }); s.prism(round, 9.15, 10.05, post); s.rod(w(.6, 1.1, DECK), w(.6, 1.1, 9.2), .09, white, 8);
  const [x, y] = f(14, 11); s.rod([x, y, ROOF], [x, y, 21.2], .17, rail, 8); for (const [z, l] of [[18.2, 1.7], [20.2, 1.4]]) { s.rod(f(14 - l, 11, z), f(14 + l, 11, z), .045, rail, 5); for (const d of [-l, l]) s.rod(f(14 + d, 11, z - .7), f(14 + d, 11, z + 1.5), .03, white, 5); }
}

// what lies about in the open workplace, for those who come close
function gear(d) {
  const put = (u, v, z, l, w, h, c) => { const [x, y] = f(u, v); d.box(x, y, DECK + z, l, w, h, c, TURN); };
  for (const [u, k] of [[.9, 3], [1.75, 3], [2.6, 2]]) for (let i = 0; i < k; i++) { put(u, .7, i * .42, .7, .55, .36, bin); put(u, .7, i * .42 + .36, .76, .6, .04, bin); }
  put(12.2, 2.4, .86, 5.6, .8, .06, crate); for (const u of [9.6, 12.2, 14.8]) put(u, 2.4, 0, .08, .7, .86, dark); put(12.2, 2.85, 1.7, 5, .3, .04, crate); for (let i = 0; i < 11; i++) put(9.9 + i * .46, 2.85, 1.74, .22, .2, .16 + (i * 7 % 5) * .05, [white, bin, crate, dark][i * 3 % 4]); for (let i = 0; i < 5; i++) put(10.2 + i, 2.4, .92, .4, .35, .14 + (i * 3 % 4) * .07, [bin, white, crate][i % 3]);
  put(7, 2.8, 0, 1.2, .1, 2, crate); put(8.2, 2.7, 0, .8, .5, 1.1, white); put(17.5, 2.2, 0, .9, .9, .8, bin); put(-1.8, 2.3, 0, 2, 1.3, 1.25, green); put(-1.8, 2.3, 1.25, 2.1, 1.4, .06, dark);
  for (const u of [3.4, 5.1]) { const p = [f(u, 3.04, DECK), f(u + 1.5, 3.04, DECK), f(u + 1.5, 3.04, DECK + 2.4), f(u, 3.04, DECK + 2.4)]; d.panel(...p, pane); for (let i = 0; i < 4; i++) d.rod(p[i], p[(i + 1) % 4], .045, white, 4); }
  const F = new Front(d); gangway(F, d, ...DOWN, 1.5); F.done();
}

export function build(s) {
  // the mapped dock goes: the pier stands high above the water, and only the gangway leads down
  s.clear(flat([[-2.7, 0], [27.6, 0], [27.6, 5.5], [50.2, 5.3], [50.2, 10.2], [52.2, 10.2], [57.4, .4], [61.2, .4], [56, 10.1], [69.4, 9.9], [69.4, 17], [-2.7, 18]]), -2);
  for (const p of ISLES) s.floor(flat(p), DECK); slope(s, ...DOWN, 1.5); s.solid(flat(BELOW), TOP); for (const [u, v] of [[4, 1.6], [12, 1.6], [19, 1.6]]) s.lamp(...f(u, v, DECK + 2.8), 2.8, { reach: 7, power: .5, glow: false });
  for (const [u, v] of [[34, 16.6], [48, 16.4], [66, 16]]) { const [x, y] = f(u, v); s.rod([x, y, DECK], [x, y, DECK + 4.6], .06, rail, 8); s.lamp(x, y, DECK + 4.6, 4.6, { reach: 11, power: .8 }); }
  pier(s); house(s); raise(s, 'canada', f(57.2, 10.9, DECK), 9.5); raise(s, 'canada', f(4.2, 8.6, ROOF), 5.2, { long: 2, solid: false }); visited(s, f(20, 6).slice(0, 2), 170, [gear]);
}
