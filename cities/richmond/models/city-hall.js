// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Richmond City Hall, 6911 No. 3 Road: the office tower, the long low block with its open roof, the round council chamber in the
// water, and the cascade towards Granville Avenue. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan of 2016, the same in the provincial scan of 2024: all outlines, the heights of every roof and
// their slopes, the grille over the south front, the glass stair and the stone beside it, the covered walk to No. 3 Road, the height
// of the terrace (3.1 m), of the pool and of the basin 1.5 m below it. Outline of the round part and of the pool: OpenStreetMap by
// way of Overture Maps, release 2026-12-16.
// From photos on Wikimedia Commons, taken 2006-04-30, 2006-05-01 and 2016-09-18 (links in ../landmarks.json): bands of pale green
// glass and windows with white sunshades to the south, the closed glass front to the east, tan stone, the round hall's pillars with a
// parapet of frosted glass and rails between them, the steel roof on posts, the dark stepped cascade, reeds and tall grass.
// Guesses: all colours, how the storeys divide (six of 4.1 m between the ground floor and the roof at 32.3 m), the number of
// pillars and posts, the back of the buildings, where the planting ends. The coat of arms on the stone and the cenotaph in
// front are left out.
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { waterMaterial } from '../../../src/world/water.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { every, mix } from '../../../src/world/station.js';

export const at = { x: 72, y: -286, radius: 75 };

const stone = { c: '#b3a498', r: .9, finish: FINISH.concrete }, slate = { c: '#4a4844', r: .7 }, wet = { c: '#3a3834', r: .35 }, foam = ['#403f3c', '#4a4b49', '#545756', '#626766', '#788081'].map((c) => ({ c, r: .4 })), white = { c: '#e3e8e8', r: .5, m: .1 }, steel = { c: '#a4abad', r: .45, m: .4 }, mint = { c: '#b9d3cf', r: .3, m: .05 }, frost = { c: '#b7d6d0', r: .35 };
const pane = { c: '#4c6b70', r: .1, m: .2 }, lit = { c: '#4c6b70', r: .1, glow: .3 }, clear = { c: '#9fc0c4' }, roof = { c: '#a9aba8', r: .95 }, metal = { c: '#b6bfc1', r: .5, m: .2, finish: FINISH.panels }, under = { c: '#77736b', r: .8 }, paving = { c: '#c4c0b7', r: .9, finish: FINISH.slabs }, curb = { c: '#bcb8ae', r: .9, finish: FINISH.concrete }, reeds = { c: '#5f7a30', r: 1, finish: FINISH.meadow, tall: .75 };

const GROUND = 3.05, FIRST = 7.6, STOREY = 4.117, TOP = 32.3, POOL = 3.0, BASIN = 1.58, C = [82.4, -297.4];
const block = (s, x0, x1, y0, y1, z0, z1, m) => s.box((x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, z1 - z0, m);
const ring = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], on = (r, a) => [C[0] + r * Math.cos(a * Math.PI / 180), C[1] + r * Math.sin(a * Math.PI / 180)], arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => on(r, mix(a, b, i / n)));

export function build(s) { tower(s); stair(s); lowBlock(s); chamber(s); water(s); walk(s); forecourt(s); }

// One front, from a to b with the outside on the right hand: storeys of a pale band and a row of windows, white bars, and on request sunshades
function front(s, a, b, z0, h, n, { shade = 0, bay = 1.55, sill = 1.05, id = 0 } = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = (p, d, z) => [p[0] + o[0] * d, p[1] + o[1] * d, z], turn = Math.atan2(b[1] - a[1], b[0] - a[0]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], N = Math.max(1, Math.round(L / bay));
  for (let i = 0; i < n; i++) { const z = z0 + i * h, w = z + sill; s.panel(q(a, 0, z), q(b, 0, z), q(b, 0, w), q(a, 0, w), mint); s.windows(q(a, -.04, w), q(b, -.04, w), q(b, -.04, z + h), q(a, -.04, z + h), pane, { lit, share: .22, bay: bay * 2, id: id + i });
    for (const [y, t] of [[z, .09], [w, .06], [w + (h - sill) * .62, .05]]) s.box(...q(m, .03, y - t / 2).slice(0, 2), y - t / 2, L, .1, t, white, turn);
    if (shade) for (const y of [w + (h - sill) * .62 + .08, z + h - .12]) s.box(...q(m, shade / 2, 0).slice(0, 2), y, L, shade, .055, white, turn); }
  for (let i = 0; i <= N; i++) { const p = [mix(a[0], b[0], i / N), mix(a[1], b[1], i / N)]; s.box(...q(p, .03, 0).slice(0, 2), z0, .06, .1, h * n, white, turn); }
}

function tower(s) {
  const X = [65.2, 73.3, 103.3], S = -278.3, N = -249.2;
  // the ground floor stands back behind stone columns
  for (const [a, b] of [[[66.8, -276.6], [101.6, -276.6]], [[101.6, -276.6], [101.6, N]], [[66.8, N], [66.8, -276.6]]]) { s.panel([...a, 1.2], [...b, 1.2], [...b, GROUND], [...a, GROUND], curb); s.windows([...a, GROUND], [...b, GROUND], [...b, FIRST], [...a, FIRST], pane, { lit, share: .4, bay: 3, id: 91 }); }
  for (const x of every(74, 102.5, 7.1)) block(s, x - .5, x + .5, S + .1, S + 1.1, GROUND - .4, FIRST, stone); for (const y of every(-272, N - 1, 7)) block(s, 102.3, 103.3, y - .5, y + .5, GROUND - .6, FIRST, stone); for (const y of [-274.8, -265.5, -257.5]) block(s, X[0], X[0] + .8, y - .5, y + .5, GROUND - .3, FIRST, stone);
  s.solid(ring(66.8, 101.6, -276.6, N), TOP); s.face([[X[0], -275.5, FIRST], [X[1], -275.5, FIRST], [X[1], S, FIRST], [X[2], S, FIRST], [X[2], N, FIRST], [X[0], N, FIRST]], curb, false);
  // six storeys, three of them in the west wing
  front(s, [X[1], S], [X[2], S], FIRST, STOREY, 6, { shade: .95, sill: 1.7, id: 1 }); front(s, [X[2], S], [X[2], -271.8], FIRST, STOREY, 6, { bay: 2.1, id: 11 }); front(s, [X[2], -267.4], [X[2], N], FIRST, STOREY, 6, { sill: .85, id: 21 }); front(s, [X[2], N], [X[1], N], FIRST, STOREY, 6, { id: 31 });
  front(s, [X[1], N], [X[1], -265.5], 20.3, 4, 3, { id: 41 }); front(s, [X[0], -275.5], [X[1], -275.5], FIRST, STOREY, 6, { shade: .95, sill: 1.7, bay: 2, id: 51 }); front(s, [X[0], -265.5], [X[0], -275.5], FIRST, STOREY, 6, { bay: 2, id: 61 }); front(s, [X[1], -265.5], [X[0], -265.5], 20.3, 4, 3, { bay: 2, id: 71 }); front(s, [X[1], -275.5], [X[1], S], FIRST, STOREY, 6, { bay: 2.8, id: 75 });
  front(s, [X[0], N], [X[0], -265.5], FIRST, 4.233, 3, { id: 81 }); front(s, [X[1], N], [X[0], N], FIRST, 4.233, 3, { id: 85 });
  s.prism(ring(X[0], X[1], -265.5, N), 20.1, 20.45, white, { top: roof }); s.prism([[X[0], -275.5], [X[1], -275.5], [X[1], S], [X[2], S], [X[2], N], [X[1], N], [X[1], -265.5], [X[0], -265.5]], TOP - .15, TOP + .35, white, { top: roof });
  // the top storey stands back below the grille that shades the south front
  for (const [a, b, i] of [[[67, -274.4], [101.4, -274.4], 1], [[101.4, -274.4], [101.4, -268], 2], [[67, -268], [67, -274.4], 3]]) front(s, a, b, TOP + .35, 3.35, 1, { bay: 2, sill: .5, id: 95 + i }); s.prism(ring(66.6, 101.8, -274.8, -267.6), 36, 36.3, white, { top: roof });
  const grille = (y) => mix(36.2, 36.75, (y + 280.2) / 5.4); for (const x of every(65, 101.6, 3.65)) { s.slab([[x - .08, -280.2, grille(-280.2)], [x + .08, -280.2, grille(-280.2)], [x + .08, -274.6, 36.78], [x - .08, -274.6, 36.78]], .24, { top: white }); s.rod([x, -274.5, 34.4], [x, -278, grille(-278) - .2], .05, white, 5); } for (const y of every(-280.1, -274.9, .4)) s.rod([64.9, y, grille(y) + .03], [101.7, y, grille(y) + .03], .035, white, 4);
  // plant rooms: a flat one, and the long one behind it, whose roof climbs to the north
  s.prism(ring(74.4, 99, -274.2, -268), 36.3, 39.15, metal, { top: roof }); s.slab([[74, -268, 40.15], [98.7, -268, 40.15], [98.7, -253.2, 41.8], [74, -253.2, 41.8]], .3, { top: roof, edge: white }); for (const [a, b] of [[[74.3, -253.5], [74.3, -268]], [[74.3, -268], [98.4, -268]], [[98.4, -268], [98.4, -253.5]], [[98.4, -253.5], [74.3, -253.5]]]) { const z = (p) => mix(40.15, 41.8, (p[1] + 268) / 14.8) - .3; s.panel([...a, TOP], [...b, TOP], [...b, z(b)], [...a, z(a)], metal); }
  // the two storeys to the north, with a slanting front
  const P = [[X[2], -249], [X[2], -243.3], [90.3, -243.3], [X[0], -249.4]]; s.prism(P, 11.9, 12.5, white, { top: roof }); s.solid(P, 12.4); for (const [a, b, i] of [[P[0], P[1], 1], [P[1], P[2], 2], [P[2], P[3], 3]]) front(s, a, b, GROUND - .1, 4.45, 2, { bay: 2.2, id: 110 + i * 5 }); for (const x of [102.6, 96.5, 90.3]) block(s, x - .45, x + .45, -243.9, -243, GROUND - .5, 12, stone);
}

// the wall of tan stone and the glass stair that rises behind it above all roofs
function stair(s) {
  block(s, 100.9, 106.4, -271.9, -270.9, GROUND - 1.6, 40.4, stone); s.solid(ring(100.9, 110, -271.9, -267.4), 45);
  const a = [103.3, -270.9], b = [109.9, -270.9], c = [109.9, -267.5], d = [103.3, -267.5]; for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) s.curtain([...p, p === d ? TOP : 1.4], [...q, p === d ? TOP : 1.4], [...p, 44.8], [...q, 44.8], { bay: 1.7, row: 2.05, glass: clear, frame: white });
  s.prism([a, b, c, d], 44.8, 45, white); for (let z = FIRST, i = 0; z < 43; z += STOREY / 2, i++) { block(s, i % 2 ? 103.5 : 108.2, i % 2 ? 105 : 109.7, -270.6, -267.8, z - .2, z, curb); const [u, v] = i % 2 ? [105, 108.2] : [108.2, 105]; if (z + STOREY / 2 < 43) for (const y of [i % 2 ? -270 : -268.4]) s.slab([[Math.min(u, v), y - .55, u < v ? z : z + STOREY / 2], [Math.max(u, v), y - .55, u < v ? z + STOREY / 2 : z], [Math.max(u, v), y + .55, u < v ? z + STOREY / 2 : z], [Math.min(u, v), y + .55, u < v ? z : z + STOREY / 2]], .22, { top: curb }); }
}

// The long block has a roof like an open book: lowest at y -286.3, up to the north and, further, up to the south, where it ends as an open grille
function lowBlock(s) {
  const low = 12.0, W = 18, E = 78; s.slab([[1, -286.3, low], [95, -286.3, low], [95, -278.1, 13.05], [1, -278.1, 13.05]], .35, { top: roof, edge: white, under }); s.slab([[W, -299.2, 13.62], [E, -299.2, 13.62], [E, -286.3, low], [W, -286.3, low]], .3, { top: roof, edge: white, under });
  const z = (y) => low + (-286.3 - y) * .1256; for (const x of every(W + .3, E - .3, 5.94)) { s.slab([[x - .1, -301.3, z(-301.3)], [x + .1, -301.3, z(-301.3)], [x + .1, -299.1, z(-299.1)], [x - .1, -299.1, z(-299.1)]], .3, { top: steel }); if (x < 70) { s.rod([x, -300.2, 5.9], [x, -300.2, z(-300.2) - .25], .09, steel, 8); block(s, x - .5, x + .5, -300.7, -299.7, GROUND - .3, 5.9, stone); } } for (const y of every(-301.2, -299.4, .36)) s.rod([W, y, z(y) + .02], [E, y, z(y) + .02], .04, steel, 4);
  // two storeys of glass to the south, a pale band between them
  for (const [a, b] of [[[W, -298.2], [69.5, -298.2]]]) { s.windows([...a, GROUND], [...b, GROUND], [...b, 7.1], [...a, 7.1], pane, { lit, share: .35, bay: 2.97, id: 201 }); s.panel([...a, 7.1], [...b, 7.1], [...b, 8.2], [...a, 8.2], mint); s.windows([...a, 8.2], [...b, 8.2], [...b, 13.2], [...a, 13.2], pane, { lit, share: .25, bay: 2.97, id: 203 }); for (const x of every(a[0], b[0], 1.485)) block(s, x - .035, x + .035, -298.28, -298.18, GROUND, 13.2, white); for (const h of [5.9, 7.1, 8.2, 10.9]) block(s, a[0], b[0], -298.28, -298.16, h - .04, h + .04, white); }
  // the sides and the back: stone with windows
  const body = [[1.3, -286.1], [11.6, -286.1], [W, -286.3], [W, -298.2], [E - .3, -298.2], [E - .3, -286.3], [94.6, -286.3], [94.6, -278.6], [1.3, -278.6]]; s.solid(body, 13); const wall = (a, b, m = stone) => { const top = (p) => (p[1] > -286.3 ? low + (p[1] + 286.3) * .128 : z(p[1])) - .3; s.panel([...a, 1.2], [...b, 1.2], [...b, top(b)], [...a, top(a)], m); };
  wall([94.6, -278.6], [1.3, -278.6]); wall([1.3, -278.6], [1.3, -286.1]); wall([1.3, -286.1], [11.6, -286.1]); wall([94.6, -286.3], [94.6, -278.6]); wall([E - .3, -286.4], [94.6, -286.3]); wall([W, -295.5], [W, -298.2]);
  // above the round hall the glass goes on to the end of the roof and round its corner
  s.windows([69.5, -298.2, 7.9], [E - .3, -298.2, 7.9], [E - .3, -298.2, 13.2], [69.5, -298.2, 13.2], pane, { lit, share: .25, bay: 2.97, id: 205 }); s.panel([E - .3, -298.2, 7.9], [E - .3, -286.4, 7.9], [E - .3, -286.4, z(-286.4) - .3], [E - .3, -298.2, z(-298.2) - .3], stone); for (const x of every(69.5, E - .3, 1.485)) block(s, x - .035, x + .035, -298.28, -298.18, 7.9, 13.2, white);
  for (const [z0, z1] of [[4, 7], [8.6, 11.6]]) for (const x of every(4, 62, 4.8)) { s.windows([x + 3.4, -278.55, z0], [x, -278.55, z0], [x, -278.55, z1], [x + 3.4, -278.55, z1], pane, { lit, share: .3, bay: 3.4, id: x + z0 }); block(s, x + 1.67, x + 1.73, -278.56, -278.5, z0, z1, white); }
  s.prism(ring(11.6, 26.6, -295.6, -285.9), 2, 17.45, stone, { solid: true, top: roof });
}

// the round council chamber: a drum of dark glass behind stone pillars, and a parapet of frosted glass with rails around its planted roof
function chamber(s) {
  const A = -166, B = 40, n = 15, z = 7.9, rim = arc(14.35, A - 4, B + 4, 40); s.prism([...rim, [92.4, -286.35], [69.7, -286.35]], 1.4, GROUND + .1, curb, { top: paving }); s.floor([...rim, [92.4, -286.35], [69.7, -286.35]], GROUND + .1);
  // glass from the long block to both ends of the drum
  const drum = arc(12, A, B, 30); for (const [a, b] of [[[69.5, -298.2], drum[0]], [drum.at(-1), [drum.at(-1)[0], -286.3]]]) s.windows([...a, GROUND], [...b, GROUND], [...b, z - .5], [...a, z - .5], pane, { lit, share: .4, bay: 2, id: 340 });
   for (let i = 0; i < drum.length - 1; i++) { s.windows([...drum[i], GROUND], [...drum[i + 1], GROUND], [...drum[i + 1], z - .5], [...drum[i], z - .5], pane, { lit, share: .5, bay: 2, id: 300 + i }); s.rod([...drum[i], GROUND], [...drum[i], z - .5], .04, white, 4); for (const h of [4.2, 5.3, 6.4]) s.rod([...drum[i], h], [...drum[i + 1], h], .035, steel, 4); } s.solid([...drum, [90, -286.5], [72, -286.5]], z);
  s.prism([...arc(13.5, A, B, 40), [90, -286.4], [72, -286.4]], z - .55, z, curb, { top: { c: '#5c6b3c', r: 1 } });
  for (let i = 0; i < n; i++) { const a = mix(A, B, i / (n - 1)), t = (a + 90) * Math.PI / 180, [x, y] = on(13.55, a); s.box(x, y, 1.4, 1.35, .95, 5.7, stone, t); s.box(...on(13.35, a), 7.1, .85, .7, 2.35, stone, t); s.solid([[-.68, -.48], [.68, -.48], [.68, .48], [-.68, .48]].map(([u, v]) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]), 7.1); }
  const F = arc(13.45, A, B, 56), R = arc(14.05, A, B, 56); for (let i = 0; i < 56; i++) { s.panel([...F[i], z], [...F[i + 1], z], [...F[i + 1], 9.15], [...F[i], 9.15], frost); s.panel([...F[i + 1], z], [...F[i], z], [...F[i], 9.15], [...F[i + 1], 9.15], frost); for (const h of [7.55, 7.85, 8.15, 8.45]) s.rod([...R[i], h], [...R[i + 1], h], .035, white, 4); if (i % 4 === 0) s.rod([...R[i], 7.45], [...R[i], 8.55], .045, white, 4), s.rod([...R[i], 7.9], [...F[i], 7.9], .035, white, 4); }
  s.prism(arc(7.2, 0, 342, 19), z, 8.95, curb, { top: { c: '#66773d', r: 1 } }); s.tree(82, -297.7, 6.4, 3.4, 0, 8.9);
}

let still;
const surface = (poly, z) => { const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)))); g.rotateX(-Math.PI / 2); g.translate(0, z, 0); return new THREE.Mesh(g, still ||= waterMaterial('lake')); };

function water(s) {
  // the pool around the chamber, with a narrow arm to the west; its edge towards the avenue is the lip of the cascade
  const E = 98.3, L = 62.6, F = -321.6, big = [[L, F], [E, F], [E, -287], ...arc(14.3, 44, -166, 34), [66.9, -300.8], [66.9, -303.4], [L, -303.4]], arm = ring(37.8, L, F, -316.4); s.clear([[37.8, -325.65], [L, -325.65], [L, -326.35], [104.5, -326.35], [104.5, -323.15], [98.8, -323.15], [98.9, -286.8], ...arc(14.3, 45, -166, 34), [66.9, -300.8], [66.9, -303.4], [37.8, -303.4]]);
  for (const p of [big, arm]) { s.face(p.map((q) => [...q, POOL - .45]), wet); s.extra.push(surface(p, POOL)); s.ground(p.map((q) => [...q, POOL - .2]), wet); }
  block(s, E, E + .55, F, -286.9, 1, GROUND + .2, curb); s.solid(ring(E, E + .55, F, -286.9), GROUND + .2);
  // reeds and tall grass between them, slabs to cross on
  s.ground([[37.8, -316], [L - .4, -316], [L - .4, -306.3], [37.8, -306.3]].map((q) => [...q, GROUND + .05]), reeds); s.ground([[37.8, -306.3], [L - .4, -306.3], [L - .4, -303.4], [37.8, -303.4]].map((q) => [...q, GROUND]), paving);
  block(s, 37.6, L, -316.4, -316, 2, GROUND + .18, curb); block(s, 37.6, 37.95, -325.7, -303.4, 1.4, GROUND + .12, curb); block(s, 37.8, L, F - .3, F, 2, GROUND + .15, curb); block(s, L - .45, L, -316, -303.4, 2, GROUND + .18, curb); s.tree(50, -310, 7, 2.6, 0, GROUND); s.ground([[37.8, -325.3], [L - .1, -325.3], [L - .1, F], [37.8, F]].map((q) => [...q, GROUND]), reeds); block(s, 37.8, L - .1, -325.7, -325.3, .9, GROUND + .15, curb); block(s, L - .5, L, -325.7, F, .9, GROUND + .15, curb);
  block(s, 92.4, 98.9, -287.1, -286.35, 1, GROUND + .1, curb); s.ground([[92.4, -287.1], [98.9, -287.1], [98.9, -286.35], [92.4, -286.35]].map((q) => [...q, GROUND + .11]), paving);
  { const k = (POOL - .2 - BASIN + .3) / (F + 323.5); s.floors.push({ poly: ring(L, E, -323.5, F), z: POOL - .2, slope: [0, k, POOL - .2 - k * F] }); }      // carries whoever wades up or down the cascade
  // the cascade: twelve dark steps with water running over them, into a basin 1.5 m lower
  const n = 12, foot = -323.5, H = (POOL - BASIN) / n, D = (F - foot) / n; for (let i = 0; i < n; i++) { const y = F - i * D, z = POOL - i * H; s.panel([L, y - .01, z - H], [E, y - .01, z - H], [E, y - .01, z], [L, y - .01, z], wet); s.panel([L, y - D, z - H], [E, y - D, z - H], [E, y, z - H], [L, y, z - H], wet);
    // the water comes down in streaks, which go on from step to step
    for (let k = 0; k < 240; k++) { const h = (v) => { const r = Math.sin(v * 91.7) * 43758.5453; return r - Math.floor(r); }, q = h(k) * .65 + h(k * 1.7 + i * 31) * .35, x = mix(L, E, k / 240); s.panel([x, y - .02, z - H], [x + (E - L) / 240, y - .02, z - H], [x + (E - L) / 240, y - .02, z], [x, y - .02, z], foam[Math.floor(q * foam.length)]); } }
  const bas = ring(L, 104.2, -325.8, foot); s.face(bas.map((q) => [...q, BASIN - .3]), wet); s.extra.push(surface(bas, BASIN)); s.ground(bas.map((q) => [...q, BASIN - .3]), wet); block(s, L, 104.6, -326.4, -325.8, .8, 1.98, curb); block(s, 104.2, 104.6, -325.8, -323, .8, 1.98, curb); block(s, 98.9, 104.6, foot, -323.1, .8, 1.98, curb); block(s, 98.7, 99, -323.1, -321.3, .8, 1.98, curb); s.solid([[37.8, -325.6], [L, -325.6]], GROUND + .4, false); s.solid([[L, -325.6], [L, -326.2], [104.4, -326.2]], 2, false);
}

// the level that the doors open onto, 1.5 m above the street, the walk down to No. 3 Road and the grass bank beside it
function forecourt(s) {
  const z = GROUND + .03, E = 103.5, A = -286.35, B = -279, grass = { c: '#5c7434', r: 1, finish: FINISH.meadow }, under = (a, b) => { s.panel([a[0], a[1], .9], [b[0], b[1], .9], b, a, curb); s.panel([b[0], b[1], .9], [a[0], a[1], .9], a, b, curb); };
  s.ground([[94.6, A], [E, A], [E, -249.2], [101.6, -249.2], [101.6, -276.6], [70, -276.6], [70, -278.55], [94.6, -278.55]].map((q) => [...q, z]), paving); s.ground([[70, -278.55, z], [70, -276.6, z], [66.8, -276.6], [66.8, -278.55]], paving);
  const Z = [[E, z], [105.2, 2.6], [111.5, 2.6], [113.5, 2.1], [119.5, 2.1], [121.6, null]].map(([x, h]) => [x, h ?? s.height([x, -282])]); for (let i = 1; i < Z.length; i++) { const [a, h] = Z[i - 1], [b, k] = Z[i]; s.ground([[a, A, h], [b, A, k], [b, B, k], [a, B, h]], paving); for (const y of [A, B]) under([a, y, h], [b, y, k]); }
  for (const [y, e] of [[A, .25], [B, -.25]]) { for (const [a, b, h] of [[105.2, 111.5, 2.6], [113.5, 119.5, 2.1]]) block(s, a, b, Math.min(y, y + e), Math.max(y, y + e), h - .1, h + .22, curb); s.solid([[y === A ? E : 105.2, y], [119.5, y]], 3.3, false); }      // a low edge on both sides
  s.solid([[93, -287.1], [98.9, -287.1]], GROUND + .4, false); s.solid([[37.85, -321.6], [37.85, -316.2]], GROUND + .4, false); s.solid([[66.9, -303.3], [66.9, -300.8]], GROUND + .4, false);
  const toe = (y) => [107.4, y, s.height([107.4, y])]; for (let y = -249.2; y > B + .1; y -= 4.95) { const e = Math.max(B, y - 4.95); s.ground([[E, e, z], toe(e), toe(y), [E, y, z]], grass); }
  under([E, B, z], toe(B)); under([E, -249.2, z], toe(-249.2)); under([101.6, -249.2, z], [E, -249.2, z]); under([94.6, A, z], [E, A, z]);
}

// the covered walk from No. 3 Road to the door beside the glass stair, with the name on its beam
function walk(s) {
  block(s, 98.4, 121.6, -278.35, -278.05, 6.15, 6.65, steel); s.slab([[110.2, -282.6, 5.8], [119.9, -282.6, 5.8], [119.9, -275.8, 5.8], [110.2, -275.8, 5.8]], .28, { top: steel, edge: steel, under: { c: '#b08a5c', r: .7 } }); for (const x of [112, 118.2]) { s.rod([x, -278.2, 1.4], [x, -278.2, 6.2], .11, steel, 10); for (const y of [-281.6, -276.6]) s.rod([x, -278.2, 6.6], [x, y, 5.75], .04, steel, 5); }
  const t = 'RICHMOND CITY HALL', h = .34; letters({ quad: (a, b, c, d, m) => s.panel(a, b, c, d, m) }, (u, v, d) => [104.6 + u, -278.36 - d, 6.24 + v], t, 0, 0, h, .01, white); s.rod([104.6 + textWidth(t, h) + .4, -278.2, 6.5], [109.8, -278.2, 6.5], .02, steel, 4); s.lamp(115, -279.2, 1.6, 4, { reach: 14, glow: false }); s.lamp(107, -280.5, 2.6, 4, { reach: 12, glow: false });
}
