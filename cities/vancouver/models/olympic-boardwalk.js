// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands on the timber boardwalk of the Olympic Village: single chairs of white sheet metal that turn on a post, a white lounger of two
// crossed waves, galvanized ship's cleats to sit on, and the timber piles below its edge.
// Source of the swivel chairs, oversized loungers and giant cleats: the landscape architects, https://pwlpartnership.com/case-studies/southeast-false-creek.
// The timber boardwalk: City of Vancouver, Southeast False Creek public realm plan, June 2006, https://vancouver.ca/docs/sefc/public-realm.pdf.
// Both read December 2026. Guessed: the shape, colour, place and heading of every piece, the number of piles. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: 930, y: -1385, radius: 75 };

const metal = { c: '#d3d6d5', r: .42, m: .35 }, white = { c: '#dcdad2', r: .8, finish: FINISH.concrete }, zinc = { c: '#a9adad', r: .38, m: .7 }, timber = { c: '#40372e', r: .95, finish: FINISH.boards };
const CHAIRS = [[893.2, -1366.3, 1.2, 1], [895.1, -1367, 2.2, 0], [908.4, -1366.8, 1.5, 0], [910, -1367.3, .7, 1], [926.3, -1367.4, 1.9, 0], [940.2, -1367.7, 1, 1], [942, -1367.4, 2.3, 0], [958.6, -1381.4, .2, 0], [959.4, -1383.2, -.5, 1], [958.7, -1408.6, .4, 0], [959.2, -1410.4, -.3, 0]];      // place, heading, with arm rests
const CLEATS = [[960.6, -1360.9, .1], [887.3, -1362.4, 0], [959.4, -1419.2, 1.57]];
const LOUNGER = [958.9, -1363.2];

const floor = (s, x, y) => s.height([x, y]);
// a frame of its own at a place: u ahead, v to the left, z up
const frame = (x, y, z, a) => (u, v, h) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v, z + h];

function chair(s, [x, y, a, arms]) {
  const p = frame(x, y, floor(s, x, y), a), W = .25, line = [[-.3, .98], [-.21, .47], [.2, .45], [.27, .1]];
  const plate = (a, b, c, d) => s.panel(a, b, c, d, metal).panel(d, c, b, a, metal);
  for (let i = 0; i < 3; i++) for (const [l, r] of [[-W, -.004], [.004, W]]) { const [[u, h], [n, k]] = [line[i], line[i + 1]]; plate(p(u, l, h), p(n, l, k), p(n, r, k), p(u, r, h)); }
  s.rod(p(0, 0, 0), p(0, 0, .44), .04, metal, 10);
  if (arms) for (const e of [-1, 1]) { plate(p(-.12, e * W, .45), p(.12, e * W, .45), p(.16, e * (W + .1), .68), p(-.16, e * (W + .1), .68)); plate(p(-.2, e * (W + .06), .68), p(.22, e * (W + .06), .68), p(.22, e * (W + .17), .68), p(-.2, e * (W + .17), .68)); }
}

// one wave: low at the feet, resting on the ground in the middle, high behind the back
function wave(s, x, y, a) {
  const p = frame(x, y, floor(s, x, y), a), TOP = [[-1.25, .4], [-.95, .4], [-.65, .34], [-.35, .33], [-.05, .4], [.2, .5], [.45, .66], [.7, .86], [.98, 1.02]], LOW = [[-1.25, .33], [-.95, .3], [-.65, .2], [-.35, .02], [-.05, 0], [.2, 0], [.45, .22], [.7, .62], [.98, .94]], W = .38;
  for (let i = 0; i + 1 < TOP.length; i++) {
    const [[u, h], [n, k]] = [TOP[i], TOP[i + 1]], [[, l], [, m]] = [LOW[i], LOW[i + 1]];
    s.panel(p(u, W, h), p(u, -W, h), p(n, -W, k), p(n, W, k), white).panel(p(u, -W, l), p(u, W, l), p(n, W, m), p(n, -W, m), white).panel(p(u, -W, l), p(n, -W, m), p(n, -W, k), p(u, -W, h), white).panel(p(n, W, m), p(u, W, l), p(u, W, h), p(n, W, k), white);
  }
  s.panel(p(-1.25, W, .33), p(-1.25, -W, .33), p(-1.25, -W, .4), p(-1.25, W, .4), white).panel(p(.98, -W, .94), p(.98, W, .94), p(.98, W, 1.02), p(.98, -W, 1.02), white);
}

function cleat(s, [x, y, a]) {
  const p = frame(x, y, floor(s, x, y), a), bar = [[-.8, .62], [-.55, .52], [-.25, .48], [.25, .48], [.55, .52], [.8, .62]], thick = [.07, .11, .13, .11, .07];
  bar.slice(1).forEach(([u, h], i) => s.rod(p(...[bar[i][0], 0, bar[i][1]]), p(u, 0, h), thick[i], zinc, 10));
  for (const e of [-1, 1]) s.rod(p(e * .34, 0, .06), p(e * .24, 0, .46), .1, zinc, 10);
  s.box(x, y, p(0, 0, 0)[2], 1, .34, .07, zinc, a);
}

export function build(s) {
  for (const [x, y] of CHAIRS) s.solid([[x - .25, y - .25], [x + .25, y - .25], [x + .25, y + .25], [x - .25, y + .25]], floor(s, x, y) + .9);
  for (const [x, y, r] of [[...LOUNGER, .9], ...CLEATS.map(([x, y]) => [x, y, .4])]) s.solid(Array.from({ length: 6 }, (_, i) => [x + r * Math.cos(i * 1.047), y + r * Math.sin(i * 1.047)]), floor(s, x, y) + .5);
  // timber piles below the edge, each a little out of line
  const pile = (x, y, n) => s.rod([x, y, -2.4], [x + Math.sin(n * 7.3) * .05, y + Math.cos(n * 3.1) * .05, 3.55 + (n * .37 % 1) * .25], .17, timber, 7, true);
  for (let y = -1360.5, n = 0; y > -1426; y -= 3.1, n++) if (Math.abs(y + 1393.7) > 2.2) pile(y > -1391 ? 963.25 : 963.05 - (n - 11) * .07, y, n);
  for (let x = 892, n = 30; x < 954; x += 3.1, n++) pile(x, -1363.65 - (x - 890) * .0277 + .28, n);
  visited(s, [at.x, at.y], 170, [(d) => { for (const c of CHAIRS) chair(d, c); for (const c of CLEATS) cleat(d, c); wave(d, LOUNGER[0], LOUNGER[1], 2.5); wave(d, LOUNGER[0] + .25, LOUNGER[1] - .1, 2.5 + 2.55); }], { solid: true });
}
