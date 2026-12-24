// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The food counter above Third Beach: a wide, low gable that looks at the parking lot, green below its counter, with the washrooms and
// stores behind it under flat grey roofs, two yards behind fences, and the wooden deck with long tables in front.
// Outline: OpenStreetMap contributors through Overture Maps, December 2026. Heights of roofs, yards and the round bed with the palm:
// federal laser scan, 2016. Looks: photos on a visitors' site, one of the counter, one from the air with the deck, which is newer than
// the scan. Guesses: size of the deck to the metre, the sides to the woods and to the beach, doors, how the rooms are divided.
// No real names: the counter only says what it sells.
// 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { frame } from '../../../src/world/front.js';
import { visited } from '../../../src/world/later.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { season } from '../../../src/world/pool.js';
import { bush, palm } from '../../../src/world/planted.js';

export const at = { x: -2527, y: 2066, radius: 700 };

// u runs along the counter from the beach towards the woods, v into the house, both in metres
const A = [-2523.3, 2054.5], E = [.649, .761], TURN = Math.atan2(E[1], E[0]), G = 11.3, p = (u, v, z) => [A[0] + u * E[0] - v * E[1], A[1] + u * E[1] + v * E[0], z], F = (a, b) => frame(a, b), P = (u0, v0, u1, v1) => [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)].map((q) => q.slice(0, 2));
const grey = { c: '#c9cac4', r: .8, finish: FINISH.boards }, post = { c: '#7c7d73', r: .7 }, green = { c: '#2f6b4f', r: .6 }, white = { c: '#eceae3', r: .6 }, roof = { c: '#54585b', r: .95 }, soffit = { c: '#d6d5cd', r: .8 }, dark = { c: '#24292a', r: .7 }, glass = { c: '#33444a', r: .1, m: .4, glow: .3 }, purple = { c: '#54416a', r: .8 }, blue = { c: '#2f5fa8', r: .7 }, plank = { c: '#7f8078', r: .9, finish: FINISH.boards }, steel = { c: '#b4b9ba', r: .35, m: .6 }, cedar = { c: '#c39a5e', r: .8 }, deck = { c: '#a08462', r: .85, finish: FINISH.boards }, curb = { c: '#a7a39a', r: .95, finish: FINISH.concrete }, pave = { c: '#8d8c87', r: .93, finish: FINISH.concrete }, soil = { c: '#4a3b2c', r: 1 }, door = { c: '#5b6e66', r: .6 }, shut = { c: '#9a9d96', r: .6, finish: FINISH.slats }, ink = { c: '#24292a', r: .7 }, chalk = { c: '#efe9d8', r: .7 };
const flat = (s, f, a, b, z0, z1, st, d = 0) => s.panel(f(a, z0, d), f(b, z0, d), f(b, z1, d), f(a, z1, d), st);

// roofs as the scan shows them: the gable of the counter, the slope over the middle, the long part to the north, the low store
const RIDGE = 14.24, SIDE = 13.72, slope = ([x, y]) => 14.6 - .06 * ((x + 2538) * .89 + (y - 2065.6) * .45);
const MID = [[-2538.9, 2074], [-2538.1, 2065.6], [-2529.9, 2059.4], [-2524.6, 2066], [-2530.4, 2070.6], [-2530.4, 2074]], NORTH = [[-2539.1, 2074], [-2531.6, 2074], [-2531.4, 2082.6], [-2539.2, 2082.3]], STORE = [[-2521.8, 2063.3], [-2519.1, 2066.7], [-2521.8, 2071.7], [-2526.4, 2068.4]];
const inner = (o, d) => { const m = o.reduce(([a, b], [x, y]) => [a + x / o.length, b + y / o.length], [0, 0]); return o.map(([x, y]) => { const l = Math.hypot(x - m[0], y - m[1]); return [x - (x - m[0]) / l * d, y - (y - m[1]) / l * d]; }); };
const ccw = (o) => o.reduce((n, [x, y], i) => { const [a, b] = o[(i + 1) % o.length]; return n + x * b - a * y; }, 0) < 0 ? [...o].reverse() : o;
const BAYS = [[.75, 2.6], [2.85, 4.9], [5.15, 7.1]], V = 1.5;

function counter(s) {
  const long = 9.6, L = [-.15, 8.15], m = 4, edge = { top: roof, edge: white, under: soffit }; s.slab([p(L[0], -.2, SIDE), p(m, -.2, RIDGE), p(m, long, RIDGE), p(L[0], long, SIDE)], .24, edge).slab([p(m, -.2, RIDGE), p(L[1], -.2, SIDE), p(L[1], long, SIDE), p(m, long, RIDGE)], .24, edge);
  const f = F(p(.45, V), p(7.55, V)), w = f.l, back = F(p(.45, V + .9), p(7.55, V + .9)), left = F(p(.45, 9), p(.45, V)), right = F(p(7.55, V), p(7.55, 8.6)), under = (u) => SIDE - .26 + (RIDGE - SIDE) * (1 - Math.abs(u - m) / 4.15), z1 = G + 2.12;
  flat(s, f, 0, w, G - .4, G + .98, green); flat(s, back, 0, w, G + .9, z1, dark); s.prism([f(0, 0, .32), f(w, 0, .32), f(w, 0, -.6), f(0, 0, -.6)].map((q) => q.slice(0, 2)), G + .98, G + 1.05, steel);
  for (const [a, b] of [[0, BAYS[0][0] - .45], ...BAYS.slice(1).map(([c], i) => [BAYS[i][1] - .45, c - .45]), [BAYS[2][1] - .45, w]]) s.prism([f(a, 0, .04), f(b, 0, .04), f(b, 0, -.2), f(a, 0, -.2)].map((q) => q.slice(0, 2)), G + 1.05, z1, post);
  // the gable above the openings, and four beams that carry the roof out over the counter
  s.panel(f(0, z1), f(w, z1), f(w, under(7.55)), f(0, under(.45)), soffit); s.raw([f(0, under(.45)), f(w, under(7.55)), f(w / 2, under(m))].flatMap(([x, y, z]) => [x, z, -y]), soffit); flat(s, f, 0, w, z1, z1 + .16, post, .05); for (const u of [.6, 2.75, 5.05, 7.4]) { const z = under(u); s.panel(p(u - .09, V, z - .3), p(u - .09, -.05, z - .16), p(u - .09, -.05, z), p(u - .09, V, z), post).panel(p(u + .09, -.05, z - .16), p(u + .09, V, z - .3), p(u + .09, V, z), p(u + .09, -.05, z), post).panel(p(u - .09, -.05, z - .16), p(u + .09, -.05, z - .16), p(u + .09, -.05, z), p(u - .09, -.05, z), post).panel(p(u - .09, V, z - .3), p(u + .09, V, z - .3), p(u + .09, -.05, z - .16), p(u - .09, -.05, z - .16), post); }
  flat(s, left, 0, left.l, G - .5, SIDE - .1, grey); flat(s, right, 0, right.l, G - .4, SIDE - .1, grey); flat(s, left, left.l - 2.1, left.l - .2, G + 1.05, G + 2.1, glass, .03); flat(s, left, left.l - 2.3, left.l, G - .4, G + .98, green, .03); flat(s, right, 3.4, 4.4, G - .1, G + 2.05, door, .03);
  for (const [a, b] of [[p(.45, V), p(7.55, V)], [p(.45, 9), p(.45, V)], [p(7.55, V), p(7.55, 8.6)]]) s.walls.push(a[0], a[1], b[0], b[1], RIDGE); s.roofs.push(RIDGE, 1, 4, ...P(L[0], -.2, L[1], long).flat(), 0); for (const u of [2, 6]) s.lamp(...p(u, .7, G + 2.05), 2.05, { reach: 7, power: .8 }); s.lamp(...p(4, 1.9, G + 2), 2, { reach: 5, power: .5, glow: false });
  const h = p(5.6, 5.2, RIDGE - .15); s.box(...h, .8, .8, .55, steel, TURN); s.rod([h[0], h[1], RIDGE + .4], [h[0], h[1], RIDGE + .75], .36, steel, 12); for (const q of [p(2, 6, 14), p(1.2, 7.4, 14)]) s.rod(q, [q[0], q[1], 14.75], .07, steel, 6); return f;
}
function wings(s) {
  s.slab(MID.map((q) => [...q, slope(q)]), .26, { top: roof, edge: white, under: soffit }); s.slab(STORE.map((q) => [...q, 13.9]), .22, { top: roof, edge: white, under: soffit });
  const [a, b, c, d] = NORTH, m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 14.24], z = (q) => [...q, 13.9], S = { top: roof, edge: white, under: soffit }; s.slab([z(a), m(a, b), m(d, c), z(d)], .24, S).slab([m(a, b), z(b), z(c), m(d, c)], .24, S);
  const all = (o, d, st, top) => { const w = ccw(inner(o, d)); return w.map((q, i) => { const e = w[(i + 1) % w.length], f = F(q, e); s.panel(f(0, 10.3), f(f.l, 10.3), f(f.l, top(e)), f(0, top(q)), st); s.walls.push(...q, ...e, 13.9); return f; }); };
  const mid = all(MID, .75, grey, (q) => slope(q) - .2), store = all(STORE, .4, purple, () => 13.75), north = all(NORTH, .6, grey, () => 13.75); s.roofs.push(14.4, 1, MID.length, ...MID.flat(), 0, 14, 1, 4, ...STORE.flat(), 0, 14.1, 1, 4, ...NORTH.flat(), 0);
  // towards the beach: washroom doors under a low canopy, a strip of windows; towards the yard one wall is blue
  const pick = (list, x, y) => list.reduce((n, f) => { const d = (g) => Math.hypot(g(g.l / 2, 0)[0] - x, g(g.l / 2, 0)[1] - y); return d(f) < d(n) ? f : n; }), west = pick(mid, -2538.5, 2070), beach = pick(mid, -2534, 2062.5), wn = pick(north, -2538.8, 2078), yard = pick(mid, -2530.4, 2072.3);
  const canopy = (f) => { const q = (t, d, z) => f(t, z, d); s.slab([q(-.3, 0, 13.02), q(-.3, 1.75, 12.92), q(f.l + .3, 1.75, 12.92), q(f.l + .3, 0, 13.02)].reverse(), .16, S); for (let t = .2; t < f.l; t += 3) { const g = f(t, 0, 1.6); s.rod([g[0], g[1], s.height(g.slice(0, 2)) - .1], [g[0], g[1], 12.8], .06, post, 6); } }; canopy(west); canopy(beach);
  for (const [f, t] of [[west, 2], [west, f1(west)], [beach, 3]]) { const g = s.height(f(t, 0, .4).slice(0, 2)); flat(s, f, t - .5, t + .5, g - .1, g + 2.1, door, .03); } for (const [f, l, r] of [[wn, 1, 3.4], [wn, 3.8, 6.2], [beach, 5, 8]]) flat(s, f, l, r, 12.05, 12.65, glass, .03); flat(s, yard, 0, yard.l, 11, 13.8, blue, .02); s.lamp(...west(west.l / 2, 12.6, 1), 2, { reach: 6, power: .5 }); s.lamp(...beach(beach.l / 2, 12.6, 1), 2, { reach: 6, power: .5 });
}
const f1 = (f) => f.l - 1.6, YARDS = [[[-2538.6, 2082.6], [-2538.4, 2085.4], [-2531.3, 2085.3], [-2528.7, 2081.8], [-2528.9, 2076.4], [-2526.6, 2076.2], [-2522.3, 2071.4]]];
function yards(s) { for (const line of YARDS) for (let i = 1; i < line.length; i++) { const f = F(line[i - 1], line[i]), h = 13.4, g = Math.min(s.height(line[i - 1]), s.height(line[i])) - .2; for (const [a, d] of [[f, .04], [F(line[i], line[i - 1]), .04]]) flat(s, a, 0, a.l, g, h, plank, d); s.panel(f(0, h, .04), f(f.l, h, .04), f(f.l, h, -.04), f(0, h, -.04), post); s.walls.push(...line[i - 1], ...line[i], h); } }

// the deck of new wood: rails round it, steps up from the counter, four long tables with benches
const D = { u0: -.8, u1: 7.6, v0: -10.6, v1: -5, z: 11.94, gate: 6 };
function terrace(s) {
  const { u0, u1, v0, v1, z, gate } = D; s.run([[p(u0, v0, z), p(u1, v0, z)], [p(u0, v1, z), p(u1, v1, z)]], deck, { step: 4 }); s.steps(p(gate, v1 + .95), p(u1, v1 + .95), p(gate, v1, z), p(u1, v1, z), deck);
  // asphalt under the eaves; it follows the mapped ground, 3 cm above it
  s.run([[.45, V + .05], [.45, .4], [.45, -1.4]].map(([, v]) => [-.6, 2, 4.6, 7.8].map((u) => { const q = p(u, v < 0 ? v + u * .035 : v); return [q[0], q[1], s.height(q.slice(0, 2)) + .03]; })), pave); s.ledges(cedar, 9);
  for (const line of [[[gate, v1], [u0, v1], [u0, v0], [u1, v0], [u1, v1]]]) for (let i = 1; i < line.length; i++) { const a = p(...line[i - 1], z), b = p(...line[i], z), l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + h], n = Math.round(l / 1.8), dir = Math.atan2(b[1] - a[1], b[0] - a[0]); s.box(...at(.5, 1), l, .14, .04, cedar, dir); s.box(...at(.5, .12), l, .04, .09, cedar, dir); for (let k = 0; k <= n; k++) s.box(...at(k / n, 0), .1, .1, 1, cedar, dir); s.rails.push(a[0], a[1], b[0], b[1], z + 1.05, z - .5); }
  for (const [u, t] of [[.35, .75], [2.95, .75], [3.8, .75], [6.3, .75]]) { s.box(...p(u, -7.95, z + .7), t, 4.3, .06, cedar, TURN); for (const e of [-1.6, 0, 1.6]) s.box(...p(u, -7.95 + e, z), .5, .08, .7, cedar, TURN); } for (const u of [-.25, .95, 2.3, 4.45, 5.7, 6.95]) { s.box(...p(u, -7.95, z + .4), .3, 4.3, .05, cedar, TURN); for (const e of [-1.7, 1.7]) s.box(...p(u, -7.95 + e, z), .24, .08, .4, cedar, TURN); }
  for (const [a, b] of [[-.3, 1], [2.3, 4.5], [5.65, 7]]) s.solid(P(a, -10.1, b, -5.8), z + .72);
}
function balusters(s) { const { u0, u1, v0, v1, z, gate } = D, line = [[gate, v1], [u0, v1], [u0, v0], [u1, v0], [u1, v1]]; for (let i = 1; i < line.length; i++) { const a = p(...line[i - 1], z), b = p(...line[i], z), l = Math.hypot(b[0] - a[0], b[1] - a[1]), dir = Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.round(l / .14); for (let k = 1; k < n; k++) s.box(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, z + .2, .035, .035, .8, cedar, dir); } }
// the round bed with the palm on the side of the beach
function bed(s) { const [x, y] = [-2534.6, 2055.6], g = s.height([x, y]), o = Array.from({ length: 14 }, (_, i) => [x + Math.cos(i * Math.PI / 7) * 2.1, y + Math.sin(i * Math.PI / 7) * 2.1]); s.prism(o, g - .3, g + .45, curb, { solid: true, top: soil }); palm(s, x, y, g + .4, 3.3, 1); for (let i = 0; i < 7; i++) bush(s, x + Math.cos(i * .9) * 1.35, y + Math.sin(i * .9) * 1.35, g + .4, .42 + (i % 3) * .1, i); }

export function build(site) {
  const s = site, front = counter(s); wings(s); yards(s); terrace(s); bed(s); season(s, [4, 1], [10, 15], (q) => { const { u0, v1, z } = D; for (const [u, v] of [[u0 - .9, v1 - 1]]) { const g = p(u, v), h = s.height(g.slice(0, 2)); q.box(g[0], g[1], h, .06, .95, 1.55, ink, TURN); q.box(g[0], g[1], h + 1.55, .1, 1.05, .08, cedar, TURN); } }, (q) => { for (const [a, b] of BAYS) flat(q, front, a - .45, b - .45, G + 1.05, G + 2.12, shut, .02); });
  visited(s, p(4, -2), 100, [balusters, (q) => {
    const say = (f, text, t, z, h, st, d = .06) => { const w = textWidth(text, h); letters({ quad: (a, b, c, e, k) => q.panel(a, b, c, e, k) }, (u, v, e) => f(t - w / 2 + u, v, d + e), text, 0, z, h, .01, st, 1.2); }; ['BURGERS', 'FISH N CHIPS', 'ICE CREAM'].forEach((text, i) => say(front, text, (BAYS[i][0] + BAYS[i][1]) / 2 - .45, G + 2.17, .1, chalk, .06));
    for (const [a, b] of BAYS) { const t = (a + b) / 2 - .45; flat(q, front, t - .75, t + .75, G + 1.62, G + 2.05, ink, -.85); for (let k = 0; k < 3; k++) flat(q, front, t - .6, t + .35 - k * .2, G + 1.7 + k * .11, G + 1.74 + k * .11, chalk, -.84); }
  }]);
}
