// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The patio of the Cactus Clique on Jack Poole Plaza: large peaked sunshades on four posts, smaller ones on wooden poles, benches,
// wooden tables, planters with agaves, an outdoor bar, and the canopy over the door.
// Source of where the peaked sunshades and the door stand, their size and colour: measured in a photo of 2 September 2025 (Tyan Cherepuschak,
// Wikimedia Commons), within about 1 m. Wooden poles and table tops, metal planters, brick-coloured paving, cabanas, outdoor bar: reports
// on the renovation of 2023. Up to 200 seats: Georgia Straight, 2012. Guesses: where the bar and each table stand, the curtains.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { cactus, lampglow, words, wordsWidth } from './convention-centre-finishes.js';
import { dining, iron, leather, sign, wood } from './parts/dining.js';
import { G } from './plaza-restaurant-roof.js';

const TURN = Math.atan2(.634, .773) + Math.atan2(.58, .814), { put, four, block, shade, heater, bottles, rack } = dining(G, TURN);      // d along the front, o in towards the glass
const cloth = [{ c: '#d9a831', r: .85, glow: .02 }, { c: '#b98d29', r: .9 }], post = { c: '#5b6062', r: .5, m: .5 }, metal = { c: '#34383a', r: .55, m: .4 }, soil = { c: '#3b322a', r: 1 }, cushion = { c: '#c9bfae', r: .95 }, curtain = { c: '#e6dfcf', r: .95 }, upright = { c: '#8a5a33', r: .7, finish: FINISH.ribs }, slats = { c: '#8d6238', r: .75, finish: FINISH.slats }, stone = { c: '#8b8a86', r: .7, finish: FINISH.concrete };
const blade = [{ c: '#7f9a86', r: .8 }, { c: '#6c8874', r: .8 }];

// the peaked sunshades: middle (d, o), half their side, and what stands below: two benches face to face, or tables
const TENTS = [[-1.4, -3.7, 2.45, 'bench'], [3.6, -3.7, 2.45, 'bench'], [8.6, -3.7, 2.45, 'bench'], [21.4, -3.5, 1.75, 'table'], [25.6, -3.5, 1.75, 'table'], [29.9, -3.5, 1.75, 'table']];
const CORNER = [[214.2, 521.7], [219.6, 519.6]], BAR = [38.5, -3.4], DOOR = 15;

export function patio(s) {
  const z = (d, o) => s.land.at(...G(d, o)) ?? 16, table = (d, o, id, a = 0) => { four(s, d, o, z(d, o), { id, a, seat: leather }); block(s, d, o, z(d, o)); }, bulbs = [];
  for (const [d, o, r, what] of TENTS) {
    tent(s, (u, v, h) => G(d + u, o + v, h), z(d, o), r, what === 'bench'); bulbs.push(G(d, o, z(d, o) + 2.75));
    if (what === 'bench') booth(s, d, o, z(d, o)); else { table(d - .1, o - .95, d); table(d + .1, o + .95, d + 1); }
  }
  // round the corner, in front of the narrow side towards the street
  CORNER.forEach(([x, y], i) => { const c = Math.cos(-.359), n = Math.sin(-.359), at = (u, v, h) => [x + u * c - v * n, y + u * n + v * c, h], g = s.land.at(x, y) ?? 15.7, near = dining(at, -.359); tent(s, at, g, 2.45, false); bulbs.push(at(0, 0, g + 2.75)); for (const [u, v] of [[-1.15, -1.05], [1.15, -1.05], [-1.15, 1.05], [1.15, 1.05]]) { near.four(s, u, v, g, { id: i * 9 + u + v, seat: leather }); near.block(s, u, v, g); } });
  s.sparks(bulbs, { c: '#ffcf8f', size: .9, power: .6 }); for (const i of [0, 2, 4, 6, 7]) { const [x, y, h] = bulbs[i]; s.lamp(x, y, h - .2, 2.5, { reach: 8, power: .45, glow: false }); }
  // small sunshades between and behind the large ones, a table under each
  [[18.4, -2.3], [18.4, -5], [33, -2.3], [33, -5], [44, -2.3], [44, -5], [47, -2.3], [47, -5]].forEach(([d, o], i) => { shade(s, d + .05, o, z(d, o), { n: 4, r: 1.75 }); table(d, o, i * 5 + 2, Math.PI / 2 * (i % 2)); });
  for (const [d, o] of [[11.6, -1.7], [23.5, -5.6], [35.2, -5.9], [45.5, -3.6]]) { heater(s, d, o, z(d, o)); s.solid([G(d - .15, o), G(d + .15, o)], z(d, o) + 1.5, false); }
  // long planters close the patio off from the plaza, open where one comes to the door, to the bar and at the far end
  for (const [a, b] of [[-3.8, .1], [.6, 4.5], [5, 8.9], [9.4, 12.6], [17.4, 21.2], [21.7, 25.5], [26, 29.8], [30.3, 34.4], [42, 45.2], [45.7, 48.6]]) box(s, a, b, -7.35, z);
  bar(s, z); door(s, z);
}

// a square of cloth drawn up to a peak: it hangs from the middle, so that it is steep there and almost flat along the edge
function tent(s, at, g, r, cloths) {
  const N = 6, low = 2.5, up = 1.3, h = (a, b) => { const m = .55 * Math.max(Math.abs(a), Math.abs(b)) + .45 * Math.hypot(a, b); return g + low + up * Math.max(0, 1 - m) ** 1.8 - Math.max(0, m - 1) * .8; }, q = (i, j) => { const a = i / N * 2 - 1, b = j / N * 2 - 1; return at(a * r, b * r, h(a, b)); }, P = ([x, y, z]) => [x, z, -y], over = [], under = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [a, b, c, d] = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; over.push(...[a, b, c, a, c, d].flatMap(P)); under.push(...[a, c, b, a, d, c].flatMap(P)); }
  s.raw(over, cloth[0]).raw(under, cloth[1]);
  for (let i = 0; i < N; i++) for (const [a, b] of [[q(i, 0), q(i + 1, 0)], [q(N, i), q(N, i + 1)], [q(N - i, N), q(N - i - 1, N)], [q(0, N - i), q(0, N - i - 1)]]) { const d = (p) => [p[0], p[1], p[2] - .2]; s.panel(d(a), d(b), b, a, cloth[1]).panel(d(b), d(a), a, b, cloth[1]); }
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = r - .12, foot = at(a * e, b * e, 0), base = s.land.at(foot[0], foot[1]) ?? g; s.rod([foot[0], foot[1], base], [foot[0], foot[1], g + low - .16], .045, post, 8); s.rod(at(a * e, b * e, g + low - .2), at(0, 0, g + low + up * .72), .022, post, 5, true); s.solid([at(a * e - .08, b * e, 0), at(a * e + .08, b * e, 0)], g + 2, false);
    if (cloths) { s.kit.cyl(.055, .13, 1.0, 6, curtain, foot[0], base + 1.85, -foot[1]); s.kit.cyl(.15, .055, 1.2, 6, curtain, foot[0], base + .75, -foot[1]); } }
  s.rod(at(0, 0, g + low + up * .7), at(0, 0, g + low + up + .1), .03, post, 6);
}

// two long benches with cushions, face to face, and a low table between them
function booth(s, d, o, g) {
  for (const e of [-1, 1]) { const u = d + e * 1.55; put(s, u, o, g, .72, 3.4, .36, slats); put(s, u, o, g + .36, .7, 3.36, .14, cushion); put(s, u + e * .3, o, g + .36, .1, 3.4, .55, slats); for (let k = 0; k < 4; k++) put(s, u + e * .19, o - 1.26 + k * .84, g + .5, .13, .76, .36, cushion); s.solid([G(u - .34, o - 1.7), G(u + .34, o - 1.7), G(u + .34, o + 1.7), G(u - .34, o + 1.7)], g + .5); }
  for (const e of [-.85, .85]) { put(s, d, o + e, g + .6, 1.05, 1.3, .06, wood); put(s, d, o + e, g, .12, .12, .6, iron); put(s, d, o + e, g, .6, .7, .03, iron); s.solid([G(d - .3, o + e), G(d + .3, o + e)], g + .6, false); }
}

function box(s, a, b, o, z) {
  const m = (a + b) / 2, g = Math.min(z(a, o), z(b, o)), h = .72; put(s, m, o, g - .05, b - a, .56, h + .05, metal); put(s, m, o, g + h - .015, b - a - .06, .5, .02, soil);
  const n = Math.round((b - a) / .95); for (let i = 0; i < n; i++) agave(s, G(a + (b - a) * (i + .5) / n, o, g + h), .52 + (i * 7 % 4) * .05, i);
  s.solid([G(a, o - .28), G(b, o - .28), G(b, o + .28), G(a, o + .28)], g + h);
}

// an agave: stiff, folded blades in a rosette, the inner ones upright
export function agave(s, [x, y, z], size, id = 0) {
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + id, up = .25 + i * .11, l = size * (1 - i * .028), c = Math.cos(a), n = Math.sin(a), w = size * .13, at = (t, e, d) => { const r = l * t * Math.cos(up), h = l * t * Math.sin(up) + l * .12 * t * t; return [x + c * r - n * e, y + n * r + c * e, z + h - d]; };
    const root = at(.04, 0, 0), left = at(.42, w, -.03), right = at(.42, -w, -.03), keel = at(.42, 0, .02), tip = at(1, 0, 0), st = blade[i % 2]; for (const [p, q, r] of [[root, keel, left], [root, right, keel], [keel, tip, left], [keel, right, tip]]) for (const t of [[p, q, r], [p, r, q]]) s.raw(t.flatMap(([X, Y, Z]) => [X, Z, -Y]), st);
  }
}

// the bar outside: a wooden counter on three sides under a flat roof, with stools
function bar(s, z) {
  const [d, o] = BAR, g = z(d, o), L = 5.2, W = 2.6, H = 2.7; for (const [u, v, l, w] of [[0, -W / 2, L, .5], [-L / 2 + .25, .1, .5, W - .3], [L / 2 - .25, .1, .5, W - .3]]) { put(s, d + u, o + v, g - .1, l, w, 1.12, upright); put(s, d + u, o + v, g + 1.02, l + .16, w + .18, .06, stone); }
  for (const u of [-1, 1]) for (const v of [-1, 1]) s.rod(G(d + u * (L / 2 + .1), o + v * (W / 2 + .1), g), G(d + u * (L / 2 + .1), o + v * (W / 2 + .1), g + H), .06, iron, 6); put(s, d, o, g + H, L + 1, W + 1.1, .2, metal); put(s, d, o, g + H - .06, L + .8, W + .9, .06, slats);
  put(s, d, o + W / 2 - .1, g, L - 1.1, .4, .95, metal); put(s, d, o + W / 2 + .12, g + .9, L - 1.1, .06, 1.75, metal); rack(s, d - L / 2 + .8, o + W / 2 + .04, g + 1.15, L - 1.6, 1); bottles(s, d - L / 2 + .85, o + W / 2 + .06, g + 1.18, L - 1.7, 1);
  const stool = (u, v) => { put(s, u, v, g + .72, .36, .36, .06, leather); s.rod(G(u, v, g), G(u, v, g + .72), .03, iron, 6); s.rod(G(u, v, g), G(u, v, g + .03), .2, iron, 10); }; for (let k = 0; k < 7; k++) stool(d - 2.2 + k * .73, o - W / 2 - .62); for (const e of [-1, 1]) for (const v of [-.5, .3]) stool(d + e * (L / 2 + .4), o + v);
  const lamps = [-1.7, 0, 1.7].map((u) => G(d + u, o - W / 2, g + 2.1)); for (const p of lamps) { s.rod(p, [p[0], p[1], g + H], .012, iron, 3); s.kit.ball(.12, lampglow, p[0], p[2], -p[1], 8); } s.sparks(lamps, { c: '#ffcf8f', size: .9, power: .7 }); s.lamp(...G(d, o - 1.6, g + 2.3), 2.3, { reach: 8, power: .5, glow: false });
  s.solid([G(d - L / 2, o - W / 2 - .25), G(d + L / 2, o - W / 2 - .25), G(d + L / 2, o + W / 2 + .2), G(d - L / 2, o + W / 2 + .2)], g + 1.1);
}

// the door on the plaza side: a dark canopy on four posts that comes out from under the roof, with the name on its edge. Its sides are
// open, because one walks along the glass through it
function door(s, z) {
  const g = z(DOOR, -2), H = 3.05, w = 1.95, out = -3.1, inn = .92; for (const e of [-1, 1]) for (const o of [out + .1, inn - .1]) { put(s, DOOR + e * w, o, g, .16, .16, H, metal); s.solid([G(DOOR + e * w - .08, o), G(DOOR + e * w + .08, o)], g + H, false); }
  put(s, DOOR, (out + inn) / 2, g + H, w * 2 + .5, inn - out + .1, .5, metal); put(s, DOOR, (out + inn) / 2, g + H - .05, w * 2 - .1, inn - out - .1, .05, slats);
  const a = G(DOOR - w - .25, out - .17, 0), b = G(DOOR + w + .25, out - .17, 0), h = .24, l = wordsWidth('CACTUS CLIQUE', h) + h * 1.7, u = (w * 2 + .5 - l) / 2; cactus(s, a, b, u, g + H + .1, h * 1.25, sign, { out: .02 }); words(s, 'CACTUS CLIQUE', a, b, u + h * 1.7, g + H + .13, h, sign, { out: .02, bold: .14 });
  // two leaves of glass in a dark frame, before the window behind them
  const at = (d, y) => G(d, inn - .14, g + y); for (const d of [-1, 0, 1]) s.rod(at(DOOR + d, 0), at(DOOR + d, 2.4), .05, iron, 4); s.rod(at(DOOR - 1, 2.4), at(DOOR + 1, 2.4), .05, iron, 4); for (const e of [-.13, .13]) s.rod(G(DOOR + e, inn - .22, g + .75), G(DOOR + e, inn - .22, g + 1.7), .022, post, 6);
  s.sparks([G(DOOR, -1, g + H - .1)], { c: '#ffe2b0', size: .8, power: .6 }); s.lamp(...G(DOOR, -1.2, g + H - .15), H - .15, { reach: 8, power: .6, glow: false });
}
