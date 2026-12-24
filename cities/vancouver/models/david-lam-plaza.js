// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The plaza where David Lam Park meets Pacific Boulevard: three broad terraces of red brick in a grid of pale bands, with flights of low
// concrete steps between them that people sit on, and square concrete posts with lamps set into their sides.
// Places, levels and the lines of the steps: federal laser scan 2016. Looks: photos on Flickr, 175259717 and 307972849 (park sign and plaza;
// the posts in the snow), 2006. The posts under the trees: the city's list of
// street lamps. Guessed: the size of the brick fields. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { visited } from '../../../src/world/later.js';

export const at = { x: -202, y: -1275, radius: 45 };

const brick = { c: '#74463c', r: .9, finish: FINISH.brick }, yellow = { c: '#a08a62', r: .9, finish: FINISH.brick }, band = { c: '#a5a198', r: .9, finish: FINISH.concrete }, step = { c: '#9b978e', r: .9, finish: FINISH.concrete }, post = { c: '#8d8980', r: .93, finish: FINISH.concrete }, frame = { c: '#2b2d2e', r: .5, m: .4 }, lamp = { c: '#d8cfb4', r: .4, glow: 1.1 };
const mix = (a, b, t) => a + (b - a) * t, TREAD = .95;
const T = [7.52, 7.11, 6.7];         // heights of the three terraces in the scan
// lines from the left to the right, seen from the street: the street's side, the edge of the upper terrace, that of the middle one, and the end towards the lawn
const STREET = [[-226.6, -1279.2], [-219.6, -1273.2], [-213, -1270.7], [-205, -1267], [-198, -1266], [-191.2, -1266.3], [-186.9, -1268.2], [-181.4, -1273.6], [-177.6, -1279.6]];
const UPPER = [[-222.2, -1278.6], [-216.7, -1274.8], [-211.5, -1272.4], [-205, -1272.3], [-198, -1272.3], [-191.2, -1271.3], [-187, -1272.4], [-183.4, -1276.6], [-182, -1280.6]];
const MIDDLE = [[-219, -1280.6], [-215.2, -1278], [-211, -1277], [-205, -1276.9], [-198, -1277.4], [-191.8, -1277.1], [-188.3, -1278.4], [-185.6, -1280.2], [-184.8, -1282.6]];
const LAWN = [[-217.4, -1283.4], [-213.6, -1283.2], [-209.4, -1283.1], [-204, -1282.9], [-198, -1282.4], [-193, -1282.1], [-190, -1282.6], [-187.6, -1283.2], [-186.6, -1284.6]];
const beyond = (a, b, d) => a.map((p, i) => { const q = b[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; }), high = (line, z) => line.map(([x, y]) => [x, y, z]);
const FOOT1 = beyond(UPPER, MIDDLE, TREAD), FOOT2 = beyond(MIDDLE, LAWN, TREAD), END = beyond(LAWN, MIDDLE, -.9);
const between = (a, b, t) => a.map((p, i) => [mix(p[0], b[i][0], t), mix(p[1], b[i][1], t)]);
// the crossing of a line x = c with one of the lines above, as [x, y]
const where = (line, c) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (c >= a[0] && c <= b[0]) return [c, mix(a[1], b[1], (c - a[0]) / (b[0] - a[0]))]; } return null; };

export function build(s) {
  const bands = [];
  for (const line of [between(STREET, UPPER, .12), beyond(UPPER, STREET, .2), beyond(FOOT1, MIDDLE, .2), beyond(MIDDLE, UPPER, .2), beyond(FOOT2, LAWN, .2)]) bands.push({ line, width: .4, style: band, on: brick });
  for (let c = -221; c < -181; c += 3.2) for (const [a, b] of [[STREET, UPPER], [FOOT1, MIDDLE], [FOOT2, LAWN]]) { const p = where(a, c), q = where(b, c); if (p && q) bands.push({ line: [p, q], width: .4, style: band, on: brick }); const u = where(a, c + 1.6), v = where(b, c + 1.6); if (u && v) bands.push({ line: [u, v], width: .5, style: yellow, on: brick }); }
  for (const line of [between(STREET, UPPER, .56), between(FOOT1, MIDDLE, .5), between(FOOT2, LAWN, .5)]) bands.push({ line, width: .5, style: yellow, on: brick });
  const rows = (...lines) => STREET.map((_, i) => lines.map((l) => l[i]));
  s.inlay(bands, () => { s.run(rows(STREET, high(UPPER, T[0])), brick); s.run(rows(high(FOOT1, T[1]), high(MIDDLE, T[1])), brick); s.run(rows(high(FOOT2, T[2]), high(LAWN, T[2]), END), [brick, band]); });
  for (const [foot, top, lo, hi] of [[FOOT1, UPPER, T[1], T[0]], [FOOT2, MIDDLE, T[2], T[1]]]) for (let i = 0; i + 1 < top.length; i++) s.steps([...foot[i], lo], [...foot[i + 1], lo], [...top[i], hi], [...top[i + 1], hi], step, { rise: .137 });
  s.ledges(step, -.6);
  for (const line of [[[-231, -1281.6], [-220.2, -1272.3], [-214.6, -1270.6]], [[-189.2, -1265.6], [-183, -1271.2]], [[-176.2, -1278.8], [-172.6, -1282.4]]]) s.coping(line, .52, .42, step);
  // posts with a lamp in each side
  const POSTS = [[-212.5, -1279, 6.7], [-201.5, -1278.9, 6.7], [-190.6, -1279.3, 6.7], [-217.6, -1277.6, 7.11], [-206.8, -1274.1, 7.11], [-195.9, -1274, 7.11], [-185.4, -1284.4, null], [-201.4, -1270.2, 7.52], [-190.8, -1268.2, 7.52], [-185.2, -1273.6, 7.52], [-217.1, -1274, 7.52], [-180.2, -1278.6, 7.52], [-225.2, -1276.3, null]];
  visited(s, [at.x, at.y], 170, [(d) => { for (const [x, y, h] of POSTS) { const z = h ?? s.height([x, y]), e = .46, q = [[-e, -e], [e, -e], [e, e], [-e, e]].map(([u, v]) => [x + u, y + v]); d.prism(q, z - .4, z + 1.12, post, { solid: true });
    for (let k = 0; k < 4; k++) { const c = [0, 1, 0, -1][k], n = [-1, 0, 1, 0][k], f = (u, h, o) => [x + c * (e + o) - n * u, y + n * (e + o) + c * u, z + h]; d.panel(f(-.2, .56, .012), f(.2, .56, .012), f(.2, .94, .012), f(-.2, .94, .012), frame); d.panel(f(-.15, .6, .02), f(.15, .6, .02), f(.15, .86, .02), f(-.15, .86, .02), lamp); } d.lamp(x, y, z + .8, .8, { reach: 5, power: .3, glow: false }); } }], { solid: true });
}
