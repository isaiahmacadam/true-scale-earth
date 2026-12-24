// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two sculptures on the shore between English Bay and Sunset Beach, both brought here by the Vancouver Biennale in 2005. "Engagement" by Dennis
// Oppenheim: two rings with their stones, lit from inside after dark. "217.5 Arc x 13" by Bernar Venet: thirteen arcs of rusted steel, each 217.5
// degrees of a circle. Shown as they look from the public path by a decision of the project (see CREDITS.md, "Public artworks"): the works belong to
// the artists or their heirs and aren't covered by this project's licence. A name in PLAIN puts a plain shape in its place. Places, heights and
// curves: federal laser scan. Looks: photos on Wikimedia Commons, 2006 to 2020. Guessed: how far each single arc is turned, and the frames of the
// stones. 3D made with: Claude Opus 5.6
import { visited } from '../../../src/world/later.js';
import { place } from '../../../src/world/plinth.js';
import { rnd } from '../../../src/world/front.js';

export const PLAIN = [];
export const at = { x: -1413, y: -393, radius: 145 };

const { PI, cos, sin, hypot } = Math, plain = { c: '#a9acab', r: .8 }, metal = { c: '#c3c6c7', r: .33, m: .55 }, frame = { c: '#5c6664', r: .4, m: .5 };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => { const l = hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A ring of radius R round (x, y, z) in the upright plane along `way`, and its stone, whose tip is at `tip`
function ring(s, [x, y, z], R, way, tip, wide) {
  const [a, b] = unit(way), g = s.height([x, y]), low = Math.asin(Math.min(.95, (z - g + .25) / R)), n = 44, r = R - .11, on = (t) => [x + a * cos(t) * r, y + b * cos(t) * r, z + sin(t) * r];
  s.kit.tube(Array.from({ length: n + 1 }, (_, i) => on(-low + i / n * (PI + 2 * low))).map(([p, q, h]) => [p, h, -q]), .11, metal, 60, 10); for (const e of [-low + .1, PI + low - .1]) { const [p, q] = on(e); s.solid([[p - .16, q - .16], [p + .16, q - .16], [p + .16, q + .16], [p - .16, q + .16]], g + 1.6); }
  // the stone: a six-sided crystal in a dark frame on four prongs
  const top = [x, y, z + R], u = unit(add(tip, top, -1)), L = hypot(...add(tip, top, -1)), p = unit(cross(u, [b, -a, .01])), q = cross(p, u), row = (t, w) => Array.from({ length: 6 }, (_, i) => add(add(add(top, u, t * L), p, cos(i * PI / 3) * w), q, sin(i * PI / 3) * w));
  const foot = add(top, u, L * .12), A = row(.34, wide), B = row(.76, wide * .94), pane = (i) => ({ c: ['#bcd6c6', '#cbe0d2', '#aecbba'][i % 3], r: .22, glow: [.24, .32, .28][i % 3] });
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6; s.raw([foot, A[j], A[i]].flatMap(([c, d, e]) => [c, e, -d]), pane(i + 1)); s.panel(A[i], A[j], B[j], B[i], pane(i)); s.raw([B[i], B[j], tip].flatMap(([c, d, e]) => [c, e, -d]), pane(i + 2));
    for (const [c, d] of [[A[i], A[j]], [B[i], B[j]], [A[i], B[i]], [B[i], tip]]) s.rod(c, d, .028, frame, 6); if (i % 3 !== 2) s.rod(add(top, u, -.05), A[i], .032, metal, 6);
  }
  s.lamp(...add(top, u, L * .5).slice(0, 2), g + 3, 3, { reach: 9, power: .35, glow: false }); return s;
}

function arcs(s) {
  const X = -1363.2, Y = -518.75, pt = place(X, Y, .45, .89), g = s.height([X, Y]), R = 2.42, W = .172, half = 217.5 / 360 * PI, n = 44, turn = [2, -7, 5, -4, 9, -9, 3, 7, -6, 8, -3, 5, -8];
  turn.forEach((deg, k) => {
    const u0 = (k - 6.5) * (W + .006), u1 = u0 + W, c = ['#5a3626', '#63402c', '#4f3125'][Math.floor(rnd(k, 5) * 3)], style = { c, r: .9 }, dark = { c: '#3f2820', r: .95 }, off = deg * PI / 180, z = g + R - .10;
    const at_ = (i, r, u) => { const t = -PI / 2 + off - half + i / n * 2 * half; return pt(u, cos(t) * r, z + sin(t) * r); };
    for (let i = 0; i < n; i++) for (const [r0, a, r1, b, st] of [[R, u0, R, u1, style], [R - W, u1, R - W, u0, dark], [R - W, u0, R, u0, style], [R, u1, R - W, u1, style]]) s.panel(at_(i, r0, a), at_(i, r1, b), at_(i + 1, r1, b), at_(i + 1, r0, a), st);
    for (const [i, f] of [[0, 1], [n, 0]]) { const q = [at_(i, R, u0), at_(i, R, u1), at_(i, R - W, u1), at_(i, R - W, u0)]; s.panel(...(f ? q.reverse() : q), style); }
  });
  // its two sides stop you, the middle is open
  for (const e of [-1, 1]) s.solid([[-1.2, e * 1.55], [1.2, e * 1.55], [1.2, e * 2.45], [-1.2, e * 2.45]].map(([u, v]) => pt(u, v)), g + 3);
}

export function build(s) {
  const post = (x, y, r, h) => { const z = s.height([x, y]); s.kit.cyl(r, r, h, 12, plain, x, z + h / 2, -y); };
  if (PLAIN.includes('rings')) { post(-1466.4, -267.3, .5, 5); post(-1462.8, -264.2, .4, 4.2); }
  else visited(s, [-1465, -266], 800, [(s) => { ring(s, [-1466.3, -267.4, 8.8], 3.2, [.36, -.93], [-1467.5, -268.9, 15.15], .72); ring(s, [-1462.8, -264.2, 8.95], 2.65, [1, -.08], [-1461.35, -263.7, 13.7], .58); }], { solid: true });
  if (PLAIN.includes('arcs')) post(-1363.2, -518.75, 1.2, 3.2); else visited(s, [-1363, -519], 600, [arcs], { solid: true });
}
