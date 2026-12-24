// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The market hall with its parking decks between Keefer Street, Columbia Street and Quebec Street, early 1990s: brick piers, open decks behind
// concrete bands and cream railings in blue frames, a round corner, and in the middle of the west side a gate of four stepped walls that carry
// blue tiled roofs. A tall sign of yellow lanterns hangs at the corner tower. Outline, decks, stepped walls, roofs and towers: federal laser scan
// of 2016. Colours and the look of the west side and the round corner: photos of 2010, 2014 and 2020, looked at only. The Keefer Street side
// east of the corner, the south and the east side are guesses in the same manner. The sign names the neighbourhood, not a business.
// 3D made with: Claude Opus 5.6
import { rows, letters, textWidth, st } from '../../../src/world/oldfront.js';
import { later } from '../../../src/world/later.js';
import { Front, frame, rnd } from '../../../src/world/front.js';
import { FINISH } from '../../../src/world/site.js';
import data from './lantern-parkade.json' with { type: 'json' };

export const at = { x: 1435, y: -618, radius: 65 };

const BRICK = st('#674038', { r: .92, finish: FINISH.brick }), STONE = st('#b7b1a3', { r: .92 }), PALE = st('#c8c2b3', { r: .9 }), CREAM = st('#cfba87', { r: .85 }), BLUE = st('#5a7d9c', { r: .5, m: .2 }), TILE = st('#28304a', { r: .38 }), YELLOW = st('#e0b02f', { r: .5 }), WOOD = st('#7c2f24', { r: .7 }), FLOOR = st('#8d8a83', { r: .95 }), CEIL = st('#a19c90', { r: .95, glow: .05 }), INSIDE = st('#3c3a37', { r: .95, glow: .04 }), TUBE = st('#fff3d8', { r: .5, glow: .9 });
const GLASS = [st('#5a4a33', { r: .1, m: .35, glow: .34 }), st('#3d4b52', { r: .07, m: .5, glow: .1 }), st('#506068', { r: .07, m: .5, glow: .06 })], LANTERN = st('#e9b227', { r: .5, glow: .55 }), RED = st('#c8322b', { r: .45, glow: .75 }), IRON = st('#4c3029', { r: .6, m: .3 }), AWNING = st('#2e5590', { r: .95 }), HEDGE = st('#4c6a38', { r: 1 }), BOARD = st('#79a9b8', { r: .6 });
const pane = (...k) => GLASS[rnd(...k) < .34 ? 0 : 1 + Math.floor(rnd(...k, 5) * 2)];
const LEVEL = [6.6, 9.55, 12.5, 15.45, 18.4, 21.4];         // the decks at the north-west corner

// One open deck between two piers: the concrete edge, the railing of cream panels in blue frames, and the deck behind it with its ceiling lights.
function deck(F, D, f, u0, u1, z, top, deep, id) {
  F.rect(f, u0, z - .55, u1, z + .3, .04, STONE).quad(f(u0, z + .3, .04), f(u1, z + .3, .04), f(u1, z + .3, -.3), f(u0, z + .3, -.3), STONE).rect(f, u0, z + .3, u1, z + 1.08, -.04, CREAM).quad(f(u1, z, -.08), f(u0, z, -.08), f(u0, z + 1.08, -.08), f(u1, z + 1.08, -.08), CREAM);
  F.quad(f(u0, z, -.3), f(u1, z, -.3), f(u1, z, -deep), f(u0, z, -deep), FLOOR).quad(f(u0, top, -deep), f(u1, top, -deep), f(u1, top, .04), f(u0, top, .04), CEIL).rect(f, u0, z, u1, top, -deep, INSIDE);
  if (!D) return; const n = Math.max(1, Math.round((u1 - u0) / 1.35)), w = (u1 - u0) / n;
  D.block(f, u0, z + 1.04, u1, z + 1.12, -.06, .06, BLUE, { ends: false, back: true }).rect(f, u0, z + .3, u1, z + .36, .05, BLUE); for (let i = 0; i <= n; i++) D.rect(f, u0 + i * w - .035, z + .3, u0 + i * w + .035, z + 1.06, .05, BLUE);
  if (n > 1) { const m = u0 + (Math.floor(n / 2) + .5) * w; for (const [r, d] of [[.27, .05], [.13, .05]]) for (const [a, b, c, e] of [[-r, -r, r, -r + .035], [-r, r - .035, r, r], [-r, -r, -r + .035, r], [r - .035, -r, r, r]]) D.rect(f, m + a, z + .7 + b, m + c, z + .7 + e, d, BLUE); }
  if (rnd(id, z) < .7) { const m = (u0 + u1) / 2; D.quad(f(m - .7, top - .03, -deep * .6 - .1), f(m + .7, top - .03, -deep * .6 - .1), f(m + .7, top - .03, -deep * .6 + .1), f(m - .7, top - .03, -deep * .6 + .1), TUBE); }
}
// a storey of offices: a strip of windows with a row of small panes above, between concrete bands
function offices(F, D, f, u0, u1, z, top, id) {
  F.rect(f, u0, z - .55, u1, z + .75, .04, STONE).rect(f, u0, top - .4, u1, top, .04, STONE).rect(f, u0, z + .75, u1, top - .4, -.12, pane(id, Math.round(z), Math.round(u0))); if (!D) return;
  const n = Math.max(1, Math.round((u1 - u0) / 1.1)), hi = z + .75 + (top - z - 1.15) * .72; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; D.rect(f, u - .04, z + .75, u + .04, top - .4, -.05, BLUE); } for (const y of [z + .78, hi, top - .44]) D.rect(f, u0, y - .04, u1, y + .04, -.05, BLUE);
}
// the ground floor: shop windows with blue frames, doors, or the way in for cars
function ground(F, D, f, u0, u1, z, top, kind, id) {
  const lo = z - 1.6; if (kind === 'cars') { F.rect(f, u0, top - .7, u1, top, .04, STONE).rect(f, u0, z, u1, top - .7, -7, INSIDE).quad(f(u0, top - .7, -7), f(u1, top - .7, -7), f(u1, top - .7, .04), f(u0, top - .7, .04), CEIL).quad(f(u0, z + .06, .2), f(u1, z + .06, .2), f(u1, z + .06, -7), f(u0, z + .06, -7), FLOOR); D?.block(f, u0 + .3, top - 1.05, u1 - .3, top - .85, .02, .12, YELLOW, { back: true }); return; }
  if (kind === 'wall') { F.rect(f, u0, lo, u1, z + .95, .04, STONE).rect(f, u0, z + .95, u1, top, -.6, INSIDE); D?.block(f, u0, z + .95, u1, z + 1.05, -.05, .06, BLUE, { ends: false, back: true }); return; }
  F.rect(f, u0, lo, u1, z + .35, .02, STONE).rect(f, u0, z + .35, u1, top - .55, -.15, pane(id, 7, Math.round(u0))).rect(f, u0, top - .55, u1, top, .04, STONE); if (kind === 'awning') F.quad(f(u0, top - 1.35, 1.5), f(u1, top - 1.35, 1.5), f(u1, top - .5, .06), f(u0, top - .5, .06), AWNING).quad(f(u1, top - 1.37, 1.5), f(u0, top - 1.37, 1.5), f(u0, top - .53, .06), f(u1, top - .53, .06), AWNING);
  if (!D) return; const n = Math.max(2, Math.round((u1 - u0) / 1.2)), w = (u1 - u0) / n, door = Math.floor(n / 2); for (let i = 0; i <= n; i++) D.rect(f, u0 + i * w - .045, z + .3, u0 + i * w + .045, top - .55, -.08, BLUE); for (const y of [z + 2.35, top - .6]) D.rect(f, u0, y - .05, u1, y + .05, -.08, BLUE);
  D.rect(f, u0 + door * w - w + .06, z + .03, u0 + door * w + w - .06, z + 2.3, -.05, BLUE); for (const e of [-1, 0]) D.rect(f, u0 + (door + e) * w + .16, z + .2, u0 + (door + e + 1) * w - .16, z + 2.18, -.03, GLASS[0]);
}
const pier = (F, f, u, w, z0, z1, d = .4, style = BRICK) => F.block(f, u - w / 2, z0, u + w / 2, z1, -.35, d, style, { back: false });
// the concrete wall around the top deck, with a ledge
const crown = (F, f, u0, u1, z, h) => { F.block(f, u0, z - .55, u1, z + h, -.3, .14, PALE, { ends: true, back: true, under: true }); F.block(f, u0, z + h - .2, u1, z + h, .14, .3, PALE, { back: false }); };

// --- Keefer Street: the round corner and the long curve up to the eastern tower. The wall runs from east to west.
const CURVE = [[1453, -577], [1444.8, -577.3], [1435, -578.8], [1425.6, -581.4], [1416.4, -584.6], [1407.5, -587.9], [1399.8, -591.4], [1393.4, -594], [1389.6, -597], [1387.4, -599.4], [1386.3, -601.8]];
function keefer(F, D, s) {
  const deep = 4.5; for (let i = 0; i + 1 < CURVE.length; i++) {
    const f = frame(CURVE[i], CURVE[i + 1]), l = f.l, z = s.height([(CURVE[i][0] + CURVE[i + 1][0]) / 2, (CURVE[i][1] + CURVE[i + 1][1]) / 2 + 3]), round = i > 6, a = round ? .4 : .75, b = round ? l - .3 : l - .75;
    ground(F, D, f, a, b, z, round ? 6.05 : 9, i === 6 ? 'cars' : i === 2 || i === 4 ? 'awning' : 'shop', i); if (round) offices(F, D, f, a, b, 6.6, 9, i); offices(F, D, f, a, b, 9.55, 11.95, i + 20); deck(F, D, f, a, b, 12.5, 14.9, deep, i); deck(F, D, f, a, b, 15.45, 18.1, deep, i + 40); crown(F, f, 0, l, 18.7, 1.1);
    pier(F, f, .15, round ? .8 : 1.7, z - 1.6, round ? 18.1 : 20.6); if (!round) pier(F, f, l - .3, .9, z - 1.6, 18.1); if (i === 6) pier(F, f, l - .5, 2.4, z - 1.6, 18.1, .9);
    if (!round && D) { pier(D, f, l / 2, .32, 12, 18.1, .16, STONE); D.block(f, l - .5, 13.6, l - .1, 14.7, .4, .62, BLUE); }
    // the balcony around the corner
    if (round) { F.block(f, -.2, 6.3, l + .2, 6.62, .3, 1.5, PALE, { ends: true, back: false }); F.rect(f, -.2, 6.75, l + .2, 7.45, 1.42, PALE).quad(f(l + .2, 6.75, 1.4), f(-.2, 6.75, 1.4), f(-.2, 7.45, 1.4), f(l + .2, 7.45, 1.4), PALE); if (D) { for (const y of [7.62, 6.72]) D.block(f, -.2, y - .04, l + .2, y + .04, 1.38, 1.46, BLUE, { back: true }); for (let u = 0; u <= l; u += .9) D.block(f, u - .03, 6.6, u + .03, 7.6, 1.38, 1.46, BLUE, { back: true }); } }
  }
}

// --- Columbia Street: three bays, the gate, three bays. The decks fall by a metre towards the south.
const X = (y) => 1384.9 + (y + 605) * .021, fall = (y) => Math.max(-1.15, (y + 612) * .028) * (y < -612);
function bays(F, D, s, a, b, n, kinds, id) {
  const f = frame([X(a), a], [X(b), b]), w = f.l / n, z = s.height([1381, (a + b) / 2]), q = fall((a + b) / 2);
  for (let i = 0; i < n; i++) { const u0 = i * w + .4, u1 = (i + 1) * w - .4; ground(F, D, f, u0, u1, z, LEVEL[0] + q - .5, kinds[i], id + i); for (let k = 0; k < 5; k++) deck(F, D, f, u0, u1, LEVEL[k] + q, LEVEL[k + 1] + q - .5, 5, id + i * 7 + k); }
  for (let i = 0; i <= n; i++) pier(F, f, i * w, .85, z - 1, LEVEL[5] + q - .4); crown(F, f, 0, f.l, LEVEL[5] + q, .85);
}
// The gate. Stepped walls: middle, the height at the edges and in the middle. They stand across the front, 7 m deep.
const FINS = [[-617.7, 26.1, 27.3], [-623.6, 27.9, 29.3], [-634.6, 27.9, 29.3], [-640.1, 26.1, 27.3]], GX = 1383.3, GB = 1390.6;
function gate(F, D, s) {
  const z = s.height([1381, -629]), f = frame([GX, -616.7], [GX, -641.1]), at = (y) => -616.7 - y;
  FINS.forEach(([y, lo, hi]) => {
    const u = at(y), w = .85; pier(F, f, u, w * 2, z - 1, 23.2, .35); const g = frame([GX - .35, y - .42], [GB, y - .42]), L = g.l;      // the wall seen from the south
    for (const [a, b, h] of [[0, 1, lo - .9], [1, 2, lo], [2, 3, (lo + hi) / 2], [3, L - 2.4, hi], [L - 2.4, L - 1.4, (lo + hi) / 2], [L - 1.4, L, lo]]) { F.block(g, a, 20.5, b, h - .28, -.84, 0, BRICK, { back: true, under: false }); F.block(g, a - .07, h - .28, b + .07, h, -.93, .09, PALE, { back: true, under: true }); }
    F.block(g, .3, z - 1, 5.3, 20.55, -.84, 0, BRICK, { back: true, top: false, under: false });      // between the bays the wall goes down to the ground
    D?.block(f, u - .3, 23.35, u + .3, 23.95, .36, .42, YELLOW); if (D) for (const h of [9, 14.9, 20.6]) D.block(f, u - .22, h, u + .22, h + 1.1, .35, .6, BLUE);
  });
  for (const [a, b, eave, ridge, mid] of [[-618.5, -622.8, 24, 27.1, 0], [-624.4, -633.8, 25.7, 29, 1], [-635.4, -639.3, 24, 27.1, 0]]) {
    const u0 = at(a), u1 = at(b), q = fall((a + b) / 2), top = eave - .35; ground(F, D, f, u0, u1, z, LEVEL[0] + q - .5, 'wall', 60 + mid);
    for (let k = 0; k < 5; k++) deck(F, D, f, u0, u1, LEVEL[k] + q, LEVEL[k + 1] + q - .5, 4.5, 80 + k + u0);
    // the uppermost opening under the roof
    const y = LEVEL[5] + q; if (mid) { deck(F, D, f, u0, u1, y, top, 4.5, 99); F.block(f, u0 - .2, y - .35, u1 + .2, y, .1, 1.1, STONE, { back: false }); F.rect(f, u0 - .2, y, u1 + .2, y + 1, 1.05, CREAM).quad(f(u1 + .2, y, 1.02), f(u0 - .2, y, 1.02), f(u0 - .2, y + 1, 1.02), f(u1 + .2, y + 1, 1.02), CREAM); for (const u of [u0 - .2, u1 + .2]) F.block(f, u - .05, y, u + .05, y + 1.05, 0, 1.08, BLUE); D?.block(f, u0 - .2, y + .97, u1 + .2, y + 1.07, .98, 1.1, BLUE, { back: true }); if (D) for (let u = u0 - .2; u < u1 + .3; u += 1.4) D.rect(f, u - .035, y, u + .035, y + 1, 1.08, BLUE);
      // the board under the eaves, tilted towards the street
      const m = (u0 + u1) / 2, B = (u, h, d = 0) => f(m + u, 23.9 + h, .75 + h * .28 + d); F.quad(B(-1.7, 0), B(1.7, 0), B(1.7, 1.6), B(-1.7, 1.6), YELLOW).quad(B(1.7, 0, -.1), B(-1.7, 0, -.1), B(-1.7, 1.6, -.1), B(1.7, 1.6, -.1), IRON).quad(B(-1.5, .18, .03), B(1.5, .18, .03), B(1.5, 1.42, .03), B(-1.5, 1.42, .03), BOARD); if (D) letters(D, (u, h, d) => B(u, h, d), '玉花', -textWidth('玉花', .85) / 2, .38, .85, .06, YELLOW, .9);
    } else { F.rect(f, u0, y - .5, u1, y + .35, .04, STONE).rect(f, u0, y + .35, u1, top, -.1, CREAM); if (D) for (let i = 0; i <= 4; i++) D.rect(f, u0 + (u1 - u0) * i / 4 - .05, y + .35, u0 + (u1 - u0) * i / 4 + .05, top, -.04, BLUE); D?.rect(f, u0, y + 1.3, u1, y + 1.4, -.04, BLUE); }
    // the roof: two slopes that hollow slightly towards the eaves, with round tiles
    const R = [[-.75, eave - .25], [.9, eave + (ridge - eave) * .24], [2.4, eave + (ridge - eave) * .58], [3.9, ridge]], back = R.map(([x, h]) => [7.5 - x, h]), P = (u, [x, h], d = 0) => f(u, h + d, -x); F.rect(f, u0, top - .1, u1, eave + .4, -.12, WOOD).quad(f(u1, eave - .3, .75), f(u0, eave - .3, .75), f(u0, eave - .1, -.12), f(u1, eave - .1, -.12), WOOD);
    for (let i = 0; i < 3; i++) { F.quad(P(u0, R[i]), P(u1, R[i]), P(u1, R[i + 1]), P(u0, R[i + 1]), TILE).quad(P(u1, back[i]), P(u0, back[i]), P(u0, back[i + 1]), P(u1, back[i + 1]), TILE); if (D) for (let u = u0 + .2; u < u1; u += .36) D.quad(P(u - .07, R[i], .07), P(u + .07, R[i], .07), P(u + .07, R[i + 1], .07), P(u - .07, R[i + 1], .07), TILE); }
    F.block(f, u0, ridge - .12, u1, ridge + .24, -3.95, -3.55, TILE); F.rect(f, u0, eave - .4, u1, eave - .22, .76, TILE); F.quad(f(u1, 20.6, -6.9), f(u0, 20.6, -6.9), f(u0, eave, -6.9), f(u1, eave, -6.9), STONE);
  }
}

// --- the towers with stairs and lifts: outline, height of the brick, top, and the wall that has a tall strip of glass
const TOWERS = [[[[1384, -605.3], [1389.2, -605.3], [1389.2, -601.8], [1384, -601.8]], 22.4, 24.7, 3], [[[1389.2, -605.5], [1393.2, -605.5], [1393.2, -602.2], [1389.2, -602.2]], 18.6, 26.4, -1], [[[1452.8, -580.9], [1457, -580.9], [1457, -576.3], [1452.8, -576.3]], 22.7, 25.1, 2], [[[1453, -583.4], [1457, -583.4], [1457, -580.9], [1453, -580.9]], 18, 22, -1], [[[1382.7, -656.6], [1388.3, -656.8], [1388.3, -652.4], [1382.7, -652.4]], 20.6, 23, 3], [[[1448, -658.1], [1453.2, -658.2], [1453.2, -654.3], [1448, -654.3]], 20.6, 23, 0], [[[1396, -619.7], [1402.6, -620], [1402.6, -613.5], [1396, -617]], 20.4, 24.5, -1], [[[1455, -608.4], [1460.2, -608.4], [1460.2, -604.2], [1451, -604.2], [1451, -608.4]], 18, 24.6, -1], [[[1453.4, -611.8], [1460.2, -611.8], [1460.2, -608.4], [1453.4, -608.4]], 18, 26.1, -1], [[[1447.7, -615.6], [1453.4, -615.6], [1453.4, -609.6], [1447.7, -609.6]], 20.6, 24.7, -1]];
function towers(F, D, s) {
  for (const [o, mid, top, strip] of TOWERS) {
    const low = top > 23.5 && mid < 21.5 && strip < 0 ? mid - .3 : s.height(o[0]) - 1.6; F.prism(o, low, mid, BRICK, STONE); F.prism(o, mid, top, STONE, STONE); if (strip < 0) continue;
    const f = frame(o[strip], o[(strip + 1) % o.length]); for (let i = 0; i < o.length; i++) { const g = frame(o[i], o[(i + 1) % o.length]); F.rect(g, 0, mid - .02, g.l, mid + .5, .05, YELLOW); }
    const a = f.l * .56, b = f.l * .84, z0 = s.height(o[strip]) + 3.2; F.rect(f, a, z0, b, mid - 1.4, .05, GLASS[1]); if (D) { for (let z = z0; z < mid - 1.3; z += 1.24) D.rect(f, a, z - .04, b, z + .04, .08, BLUE); for (const u of [a, (a + b) / 2, b]) D.rect(f, u - .04, z0, u + .04, mid - 1.4, .08, BLUE); }
  }
}

// --- the south side, towards the viaduct: the same decks in longer bays
function south(F, D, s) {
  const f = frame([1388.3, -656.7], [1448, -657.9]), n = 9, w = f.l / n; for (let i = 0; i < n; i++) { const u0 = i * w + .45, u1 = (i + 1) * w - .45, x = 1388.3 + (i + .5) * w, z = s.height([x, -659.5]); ground(F, D, f, u0, u1, z, LEVEL[0] - 1.65, i === 4 ? 'cars' : 'wall', 200 + i); for (let k = 0; k < 5; k++) deck(F, D, f, u0, u1, LEVEL[k] - 1.15, LEVEL[k + 1] - 1.65, 5, 210 + i * 7 + k); }
  for (let i = 0; i <= n; i++) pier(F, f, i * w, .95, 2.4, LEVEL[5] - 1.55); crown(F, f, 0, f.l, LEVEL[5] - 1.15, .85);
}

// --- the roof: the lower terrace along Keefer Street, the parking deck that falls to the south, and the ramp in its middle
function roof(F, D) {
  const z = (y) => y > -606 ? 21.45 : 21.45 + (y + 606) * .03, p = (x, y, h = z(y)) => [x, y, h], line = [[1393.2, -602.3], [1433, -588.3], [1441, -586], [1455, -585.3]];
  F.flat([...CURVE, [1393.2, -602.3], [1433, -588.3], [1441, -586], [1453, -585.4]].map(([x, y]) => [x, y, 18.7]), FLOOR); for (let i = 0; i + 1 < line.length; i++) F.block(frame(line[i + 1], line[i]), 0, 18.6, Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), 22.35, -.25, 0, STONE, { back: true, under: false });
  const W = (y) => X(y) + .1, S = (x) => -656.6 - (x - 1388) * .02, tri = (...q) => { for (let i = 1; i + 1 < q.length; i++) F.tri(q[0], q[i], q[i + 1], FLOOR); };
  tri(p(1454.9, -606), p(1455, -585.4), p(1441, -586), p(1433, -588.3), p(1393.2, -602.3), p(1385, -605), p(1385, -606)); tri(p(W(-606), -606), p(W(-656), S(1385)), p(1403, S(1403)), p(1403, -606)); tri(p(1436.3, -606), p(1436.3, S(1436)), p(1454.6, S(1454)), p(1454.9, -606)); tri(p(1403, -645), p(1403, S(1403)), p(1436.3, S(1436)), p(1436.3, -645)); tri(p(1403, -606), p(1403, -618.5), p(1436.3, -606.3), p(1436.3, -606));
  const r = (x, y) => [x, y, 18.4 + (-607 - y) * .0498]; tri(r(1403, -618.5), r(1403, -645), r(1436.3, -645), r(1436.3, -606.3));
  const wall = (a, b, z0, z1, h0, h1) => { const f = frame(a, b); for (const [d, e] of [[0, 1], [-.22, -1]]) { const q = [f(0, z0, d), f(f.l, z1, d), f(f.l, h1, d), f(0, h0, d)]; F.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), STONE); } F.quad(f(0, h0, 0), f(f.l, h1, 0), f(f.l, h1, -.22), f(0, h0, -.22), STONE); };
  wall([1403, -645], [1403, -618.5], 20.1, 18.7, z(-645) + .9, z(-618.5) + .9); wall([1403, -618.5], [1436.3, -606.3], 18.6, 18.1, z(-618.5) + .9, z(-606.3) + .9); wall([1436.3, -606.3], [1436.3, -645], 18.1, 20.1, z(-606.3) + .9, z(-645) + .9);
  F.block(frame([1454.8, S(1454)], [1455, -585.3]), 0, 17, 72.4, 21, -.3, 0, STONE, { back: true, under: false }); F.block(frame([1454.8, -625], [1455, -585.3]), 0, 21, 39.7, 22.3, -.3, 0, STONE, { back: true, under: false });
  if (D) for (const [x0, x1, y0, y1, dx] of [[1386, 1390.5, -616, -608, 0], [1440, 1444.5, -652, -612, 0], [1449.5, 1454, -650, -617, 0]]) for (let y = y0; y <= y1; y += 2.7) D.quad([x0, y - .05, z(y - .05) + .05], [x1, y - .05, z(y - .05) + .05], [x1, y + .05, z(y + .05) + .05], [x0, y + .05, z(y + .05) + .05], PALE);
}

// --- the sign: five lanterns under a crown, read from the north and from the south
function sign(F, D, s) {
  const c = [1382.45, -602.7], N = D ? 28 : 12, y0 = c[1] - .24, faces = [frame([c[0] + 1, c[1] + .24], [c[0] - 1, c[1] + .24]), frame([c[0] - 1, y0], [c[0] + 1, y0])];
  for (const f of faces) for (let k = 0; k < 5; k++) { const z = 18.35 - k * 1.85, o = Array.from({ length: N }, (_, i) => [1 + Math.cos(i / N * 2 * Math.PI) * .98, z + Math.sin(i / N * 2 * Math.PI) * .98]); F.shape(f, o, -.2, 0, LANTERN); if (D) for (let j = -3; j <= 3; j++) { const e = Math.sqrt(.94 - (j * .26) ** 2); D.rect(f, 1 - e, z + j * .26 - .015, 1 + e, z + j * .26 + .015, .015, IRON); } }
  if (D) for (const f of faces) { [...'CHINATOWN'].forEach((l, i) => { const h = .84, z = 18.75 - i * 1.02, w = textWidth(l, h); letters(D, f, l, 1 - w / 2 + (l === 'I' ? h * .2 : 0), z, h, .1, IRON, 2.1); letters(D, f, l, 1 - w / 2 + (l === 'I' ? h * .2 : 0), z, h, .16, RED, 1.25); }); for (const e of [-.16, .16]) D.rect(f, 1 + e - .03, 9.9, 1 + e + .03, 19.6, .05, IRON); }
  const hoop = (r, z0, z1, style) => { for (let i = 0; i < N; i++) { const p = (j, R, z) => [c[0] + Math.cos(j / N * 2 * Math.PI) * R * 1.25, c[1] + Math.sin(j / N * 2 * Math.PI) * R * .85, z]; F.quad(p(i, r, z0), p(i + 1, r, z0), p(i + 1, r, z1), p(i, r, z1), style).quad(p(i + 1, r - .06, z0), p(i, r - .06, z0), p(i, r - .06, z1), p(i + 1, r - .06, z1), style); } };
  hoop(1.15, 19.75, 19.9, LANTERN); hoop(1.12, 19.9, 20.8, IRON); hoop(1.18, 20.8, 20.95, LANTERN); hoop(1.1, 9, 9.75, IRON); hoop(1.16, 9.75, 9.88, LANTERN);
  if (D) for (const f of faces) letters(D, (u, h, d) => f(1 + u, h, d + .78), '花茶玉', -textWidth('花茶玉', .55) / 2, 20.07, .55, .02, LANTERN, 1);
  // two red ribbons wind around it, and arms hold it to the tower
  for (const [e, t0] of [[1, 0], [-1, Math.PI]]) for (let i = 0; i < (D ? 60 : 20); i++) { const n = D ? 60 : 20, p = (j) => { const t = t0 + e * j / n * 4 * Math.PI; return [c[0] + Math.cos(t) * 1.3, c[1] + Math.sin(t) * .19, 9.9 + j / n * 9.8]; }, [a, b] = [p(i), p(i + 1)], up = (v) => [v[0], v[1], v[2] + .16]; F.quad(a, b, up(b), up(a), LANTERN).quad(b, a, up(a), up(b), LANTERN); }
  if (D) for (const z of [10.4, 13.6, 16.8, 20.3]) for (const e of [-.18, .18]) s.rod([c[0] + .3, c[1] + e, z], [1384.05, c[1] + e, z], .05, IRON, 6);
}

export function build(s) {
  rows(s, data.buildings); const only = (q) => ({ height: (p) => s.height(p), rod: (...a) => q?.rod(...a) });
  const part = (x, y, r, make, z = 14) => ({ at: [x, y, z], r, far: (q) => { const F = new Front(q); make(F, null, s); F.done(); }, near: (q) => { const F = new Front(q); make(F, new Front({ raw() {} }), only(null)); F.done(); }, fine: (q) => { const D = new Front(q); make(new Front({ raw() {} }), D, only(q)); D.done(); } });
  later(s, [part(1420, -588, 40, keefer), part(1385, -629, 28, (F, D, q) => { bays(F, D, q, -605.3, -616.9, 3, ['shop', 'awning', 'awning'], 1); gate(F, D, q); bays(F, D, q, -640.9, -652.4, 3, ['wall', 'wall', 'wall'], 30); }), part(1422, -617, 45, towers), part(1418, -657, 32, south), part(1420, -620, 45, roof, 21), part(1382.5, -602.7, 6, sign)], { size: 2, spread: 60 });
  s.solid([[1383.4, -605], [1383.2, -656.6], [1453, -658], [1455, -585], [1453, -577], ...CURVE.slice(1)], 21.5); for (const [o, , top] of TOWERS) s.solid(o, top);
  const g = s.height([1380, -629]); for (const [x, y] of [[1384, -600.6], [1389, -594.6], [1420, -581], [1438, -576]]) s.lamp(x, y, s.height([x, y]) + 3.6, 3.6, { reach: 7, power: .7, glow: false }); s.sparks?.([18.35, 16.5, 14.65, 12.8, 10.95].map((z) => [1381.6, -602.7, z])); if (g) for (const [a, b] of [[-642, -651], [-619, -639]]) s.prism?.([[1381.6, b], [1382.9, b], [1382.9, a], [1381.6, a]], g - .2, g + .75, HEDGE);
}
