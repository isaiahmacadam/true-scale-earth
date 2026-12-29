// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The SeaBus: two passenger ferries that cross the harbour all day, their floating terminal, and the covered walkway that leads
// to it from Waterfront Station over the rail yard. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan (2016): every roof of the terminal and of the walkway, and the two berths (16.8 m wide).
// Outlines and the route: OpenStreetMap, 2026-12. Published: catamarans that go either way without turning, 11.5 knots, 3.24 km in
// 10 to 12 minutes, one every 15 minutes (Wikipedia, "SeaBus", read 2026-12-23). From a photo of 2026: the walkway's brown steel
// lattice, its white round columns and the grey stair block. Estimated: the ferry's size (34 by 12.4 m, from the berth), its cabin
// and the inside of the terminal. The boat is our own design with no operator's marks. The terminal on the other shore isn't built.
import * as THREE from 'three';
import { Crossing } from '../../../src/life/ferry.js';
import { plate, skin } from '../../../src/world/boats.js';
import { Kit } from '../../../src/world/kit.js';
import { hitch } from '../../../src/world/hitch.js';
import { Shape, float } from '../../../src/world/decks.js';
import { swell } from '../../../src/world/swell.js';
import { trail } from '../../../src/world/wakes.js';
import { FINISH } from '../../../src/world/site.js';
import { M, box, every, flight, frame, ground, mix, ring } from '../../../src/world/station.js';

const { clear, concrete, dark, floor, glow, light, steel, under } = M;
const white = { c: '#e9ecec', r: .35, m: .05 }, navy = { c: '#1d4569', r: .4 }, yellow = { c: '#e0a92f', r: .45 }, hull = { c: '#2a4a63', r: .5 }, rubber = { c: '#1a1c1e', r: .95 }, pane = { c: '#1a2329', r: .08, m: .3, glow: .55 }, deck = { c: '#8d9396', r: .8 }, metal = { c: '#8f979b', r: .55, m: .25, finish: FINISH.ribs }, brown = { c: '#5e3a30', r: .6, m: .15 }, slate = { c: '#767c80', r: .7, finish: FINISH.panels }, wet = { c: '#6d6a63', r: .95, finish: FINISH.concrete };
const SEA = .35, T = frame([830, 242], [0, 0, 41.1, 21.2]), WALK = frame([692.2, 158.4], [692.2, 158.4, 781.6, 222.9]), LONG = 110.2, BERTHS = [-13.9, 20.75];

// The walkway begins at the end wall of the hall over the tracks, which stands askew to it, and ends in the grey stair block
const HALF = 2.45, start = (t) => 1.28 - .414 * t, END = 107.3, lid = (S) => mix(17.15, 14.85, S / LONG), foot = (S) => lid(S) - 3.7;

export const at = { x: 830, y: 240, radius: 130 };

export function build(s) { terminal(s); walkway(s); ferries(s); }

// Three arms on one pontoon with two berths between them, under roofs that rise towards the boats
function terminal(s) {
  const f = T, top = .95, at = (l) => l.map(([S, t, z]) => f(S, t, z)), plate = (l, th = .28) => s.slab(at(l), th, { top: metal, edge: steel, under });
  // the pontoon, 60 cm above the sea: its outline from the laser scan of 2016. The map's own docks don't reach below a roof
  const raft = [[-17.9, 49.1], [-6.8, 50.3], [-6.1, 38.9], [48.6, 39.3], [48.8, 29.4], [13.3, 28.9], [13.3, 12.3], [75.9, 13.2], [76.3, -4.3], [14.1, -5.4], [14.1, -22.6], [49.8, -22], [50, -32.3], [3.9, -32.3], [3.4, -37.6], [-3.7, -37.7], [-3.5, -45.7], [-17.1, -45.8]].map(([S, t]) => f(S, t, top));
  s.slab(raft, .75, { top: { ...deck, finish: FINISH.concrete }, edge: steel }).floor(raft, top);
  // [from, to along the arm, then across it: low side, high side, and their heights]
  for (const [a, b, t0, t1, z0, z1] of [[10, 49.4, -31.8, -17.3, 5.35, 7.75], [10, 59.5, 2.5, -9.9, 5.3, 7.75], [10, 59.5, 2.5, 18.4, 5.3, 7.85], [10, 48.8, 39, 26.1, 5.35, 7.6]]) {
    const cut = 5; plate([[a, t0, z0], [b, t0, z0], [b, mix(t0, t1, .55), mix(z0, z1, .55)], [b - cut, t1, z1], [a, t1, z1]]);
    for (const S of every(a + 3, b - 5, 6)) { const t = mix(t0, t1, .52), z = mix(z0, z1, .52); s.rod(f(S, t, top - .1), f(S, t, z - .4), .16, steel, 8); s.solid(ring(f, S - .2, S + .2, t - .2, t + .2), 4); s.rod(f(S, t0 + (t1 - t0) * .04, z0 - .36), f(S, t1 - (t1 - t0) * .04, z1 - .36), .11, steel, 5); }
    const m = mix(t0, t1, .3); box(s, f, a + 2, b - 6, m - .07, m + .07, mix(z0, z1, .3) - .5, mix(z0, z1, .3) - .4, glow);
  }
  // the hall across the head of the berths, one wide gable with a beam towards the water
  plate([[-6, -33, 5.35], [10.2, -33, 5.35], [10.2, 3, 7.7], [-6, 3, 7.7]]); plate([[-6, 3, 7.7], [10.2, 3, 7.7], [10.2, 39.4, 5.4], [-6, 39.4, 5.4]]); for (const t of BERTHS) box(s, f, 9.9, 16.6, t - 8.6, t + 8.6, 7.8, 8.25, light);
  const wall = (a, b, z) => { s.curtain(f(...a, top - .1), f(...b, top - .1), f(...a, z(a)), f(...b, z(b)), { bay: 2.8, row: 2.4, glass: clear, frame: steel }); s.solid([f(...a, 0), f(...b, 0)], 5, false); }, gable = ([, t]) => 7.35 - Math.abs(t - 3) * .0645;
  wall([-5.2, 38.4], [-5.2, 9.2], gable); wall([-5.2, -2.4], [-5.2, -32], gable); wall([-5.2, -32], [46, -32], () => 5); wall([45, 38.8], [-5.2, 38.8], () => 5);
  for (const t of BERTHS) wall([13.4, t + 8.4], [13.4, t - 8.4], ([, q]) => gable([0, q]) + .3); for (const t of [-24, -4, 12, 30.4]) for (const S of [18, 24, 30, 36, 42]) box(s, f, S - .8, S + .8, t - .05, t + .05, top, top + 1.1, steel);
  const [x, y] = f(0, 3, 0); s.lamp?.(x, y, top, 5, { reach: 22 }); for (const S of [24, 42]) for (const t of [-27, 4, 33]) { const [p, q] = f(S, t, 0); s.lamp?.(p, q, top, 4, { reach: 13 }); }
  // from the walkway down to the pontoon: a block on the shore with stairs, then a sloping passage
  const g = ground(s, f, -50, 4) - .4; stairs(s, f, g);
  s.slab(at([[-40, -.4, 14.6], [-29, -.4, 7.4], [-29, 8.4, 7.4], [-40, 8.4, 14.6]]), .3, { top: metal, edge: steel, under }); s.slab(at([[-29, -2.6, 7.35], [-22.6, -2.6, 7.35], [-22.6, 8.6, 7.35], [-29, 8.6, 7.35]]), .3, { top: metal, edge: steel, under }); s.slab(at([[-22.6, -2.4, 5.75], [-5.9, -2.4, 5.75], [-5.9, 9.4, 5.75], [-22.6, 9.4, 5.75]]), .3, { top: metal, edge: steel, under });
  const roof = (S) => mix(14.4, 7.2, (S + 40) / 11), low = (S) => mix(g, top - .3, (S + 40) / 11), side = (t, a, b, z0, z1) => { s.panel(f(a, t, z0(a)), f(b, t, z0(b)), f(b, t, z1(b)), f(a, t, z1(a)), slate); s.panel(f(b, t, z0(b)), f(a, t, z0(a)), f(a, t, z1(a)), f(b, t, z1(b)), slate); };
  side(8.2, -40, -29, low, roof); s.solid([f(-40, 8.2, 0), f(-29, 8.2, 0)], 14, false); const lintel = () => g + 3.3; side(-.2, -31, -29, low, roof); side(-.2, -40, -31, lintel, roof); s.solid([f(-31, -.2, 0), f(-29, -.2, 0)], 7, false); box(s, f, -40, -31, -.3, -.1, g + 3.2, g + 3.7, light);
  // the way in at street level: a ramp from the shore, which is higher on one side, down to the pontoon
  const shore = (S) => [-1.95, 8.15].map((t) => { const [x, y] = f(S, t, 0); return s.terrain.ground(x, y) + .25; }); let a = shore(-24);
  for (const [S0, S1, b] of [[-24, -18.5, shore(-18.5)], [-18.5, -7, [top + .06, top + .06]]]) {
    const A = a, z = (S, t) => mix(mix(...A, (t + 1.95) / 10.1), mix(...b, (t + 1.95) / 10.1), (S - S0) / (S1 - S0)), n = Math.round((S1 - S0) / .9), d = (S1 - S0) / n; a = b;
    s.slab([[S0, -1.95], [S1, -1.95], [S1, 8.15], [S0, 8.15]].map(([S, t]) => f(S, t, z(S, t))), .3, { top: floor, edge: steel }); for (let i = 0; i < n; i++) for (const t of [-1.95, .57, 3.1, 5.62]) s.floor(ring(f, S0 + i * d, S0 + i * d + d, t, t + 2.525), z(S0 + i * d + d / 2, t + 1.26));
  }
  for (const [t, u] of [[-2.2, -2.2], [8.9, 8.9]]) { s.curtain(f(-29, t, top - .3), f(-5.9, u, top - .3), f(-29, t, 5.5), f(-5.9, u, 5.5), { bay: 3, row: 2, glass: clear, frame: steel }); s.solid([f(-29, t, 0), f(-5.9, u, 0)], 5.5, false); } s.panel(f(-22.6, -2.4, 5.7), f(-22.6, 8.6, 5.7), f(-22.6, 8.6, 7.2), f(-22.6, -2.4, 7.2), slate);
}

// The stair block: a landing at the end of the walkway, and wide stairs between two moving ones, down to the shore. That stairs are
// in there is known (OpenStreetMap), how they lie is estimated. Beside them the way in from the street stays free
function stairs(s, f, g) {
  const Z = foot(END), A = 3, B = 8.2, FOOT = -30.8, low = [A, B].map((t) => ground(s, f, FOOT, t)), up = (S, t = A) => mix(mix(...low, (t - A) / (B - A)), Z, (S - FOOT) / (-45 - FOOT)), inner = { c: '#d6d5cf', r: .75, finish: FINISH.panels }, lining = (a, b, z0, z1 = z0) => s.panel(f(...a, z0[0]), f(...b, z0[1]), f(...b, z1[1]), f(...a, z1[0]), inner);
  const rail = (a, b, z0, z1) => { const [x0, y0] = f(...a, 0), [x1, y1] = f(...b, 0); s.rails.push(x0, y0, x1, y1, z1, z0); };
  // the landing, 11 m above the sea
  s.prism(ring(f, -55, -45, .4, 9.6), g, Z - .3, slate, { solid: true }); const deck = [[-54.9, .5], [-45, .5], [-45, 9.5], [-54.9, 9.5]].map(([S, t]) => f(S, t, Z)), end = [HALF, -HALF].map((t) => WALK(END, t, Z)); s.slab([...deck, f(-54.9, 7.3, Z), ...end, f(-54.9, 2.2, Z)], .3, { top: floor, edge: slate }); s.ground([...deck, f(-54.9, 7.3, Z), ...end, f(-54.9, 2.2, Z)], null, { under: .3 });
  const wall = (S0, S1, t0, t1, z0 = Z - .3, z1 = 14.8) => { box(s, f, S0, S1, t0, t1, z0, z1, slate); const along = S1 - S0 > t1 - t0, S = (S0 + S1) / 2, t = (t0 + t1) / 2; if (z0 < Z + 1) rail(along ? [S0, t] : [S, t0], along ? [S1, t] : [S, t1], Z - .6, z1); };
  wall(-55, -54.8, .4, 2.2); wall(-55, -54.8, 7.3, 9.6); wall(-55, -45, .4, .6); wall(-45.2, -45, .4, A); wall(-45.2, -45, B, 9.6); wall(-45.2, -45, A, B, 14, 14.8); wall(-55, -45, 9.4, 9.6, Z - .3, Z + .9); wall(-55, -45, 9.4, 9.6, Z + 2.7, 14.8); s.curtain(f(-45, 9.5, Z + .9), f(-55, 9.5, Z + .9), f(-45, 9.5, Z + 2.7), f(-55, 9.5, Z + 2.7), { bay: 2, row: 2, glass: clear, frame: steel });
  s.slab(ring(f, -55, -45, .4, 9.6).map(([x, y]) => [x, y, 15.05]), .25, { top: metal, edge: slate, under }); for (const t of [2.8, 7.2]) box(s, f, -53.8, -46.2, t - .09, t + .09, 14.66, 14.74, glow);
  for (const [a, b, z0 = Z, z1 = 14.8] of [[[-54.74, 2.2], [-54.74, .66]], [[-54.74, 9.34], [-54.74, 7.3]], [[-54.74, .66], [-45.26, .66]], [[-45.26, .66], [-45.26, A]], [[-45.26, B], [-45.26, 9.34]], [[-45.26, A], [-45.26, B], 14], [[-45.26, 9.34], [-54.74, 9.34], Z, Z + .9], [[-45.26, 9.34], [-54.74, 9.34], Z + 2.7]]) lining(a, b, [z0, z0], [z1, z1]);
  // the stairs, their wall towards the shore and the solid part beside them
  box(s, f, -45, -40, -.6, A - .1, g, 14.6, slate); s.solid(ring(f, -45, -40, -.6, A - .1), 14.6); box(s, f, -45, -40, B, 8.8, g, 14.3, slate); s.solid(ring(f, -45, -40, B, 8.8), 14.3); s.slab([[-45, A - .1], [-40, A - .1], [-40, 8.8], [-45, 8.8]].map(([S, t]) => f(S, t, 14.6)), .3, { top: metal, edge: slate, under });
  s.steps(f(FOOT, A, low[0]), f(FOOT, B, low[1]), f(-45, A, Z), f(-45, B, Z), floor, { rise: .17, under: .3 }); for (const t of [A + .75, B - .75]) flight(s, f, FOOT, up(FOOT, t) + .1, -44.7, Z + .1, t, 1.3);
  const roof = (S) => mix(14.3, 7.1, (S + 40) / 11); lining([-45, A - .04], [-40, A - .04], [Z - .1, up(-40) - .1], [14.3, 14.3]); lining([-40, B - .06], [-45, B - .06], [up(-40) - .1, Z - .1], [14.3, 14.3]); lining([-29.06, B - .06], [-40, B - .06], [low[1] - .2, up(-40) - .1], [roof(-29.06), 14.3]);
  const t = A - .05; for (const e of [0, 1]) { const [P, Q] = e ? [FOOT, -40] : [-40, FOOT]; s.panel(f(P, t, g), f(Q, t, g), f(Q, t, up(Q)), f(P, t, up(P)), e ? slate : inner); } s.curtain(f(-40, t, up(-40)), f(FOOT, t, up(FOOT)), f(-40, t, up(-40) + 1.05), f(FOOT, t, up(FOOT) + 1.05), { bay: 1.6, row: 2, glass: clear, frame: steel });
  for (let k = 0; k < 6; k++) { const a = mix(-40, FOOT, k / 6), b = mix(-40, FOOT, (k + 1) / 6); s.solid([f(a, t, 0), f(b, t, 0)], up(a) + 1.1, false); }
  for (const e of [4.62, B - 1.62]) s.rod(f(FOOT, e, up(FOOT, e) + .95), f(-45, e, Z + .95), .03, steel, 6); s.rod(f(-44, 5.6, 14.2), f(-40.2, 5.6, 14.2), .06, glow, 6).rod(f(-39.6, 5.6, 13.6), f(-30, 5.6, 7.5), .06, glow, 6);
  for (const [S, z] of [[-50, Z], [-40, up(-40)], [-31.5, low[0]]]) { const [x, y] = f(S, 5.6, 0); s.lamp?.(x, y, z, 3, { reach: 11, glow: false }); }
}

// A closed bridge of brown steel lattice with a band of windows, on pairs of white columns. Its floor falls by two metres on the way
function walkway(s) {
  const f = WALK, w = HALF, roof = lid, n = 36, plan = (t, more, z) => [[start(-t) - more, -t], [END, -t], [END, t], [start(t) - more, t]].map(([S, t]) => f(S, t, z(S)));
  s.slab(plan(w + .2, 0, roof), .3, { top: metal, edge: brown, under }); const [a, b, c, d] = plan(w, .33, foot); s.slab([a, b, c, d], .45, { top: floor, edge: brown, under: brown }); s.run([[a, d], [b, c]], null, { under: .45, step: 12 });
  for (const e of [-1, 1]) {
    const t = e * w, q = (S, z) => f(S, t, z), pn = (a, b, m, target) => { for (const [A, B] of [[start(t), END], [END, start(t)]]) { if (target && A > B) continue; s.panel(q(A, a(A)), q(B, a(B)), q(B, b(B)), q(A, b(A)), m, target); } }; pn(foot, (S) => foot(S) + .95, brown); pn((S) => foot(S) + .95, (S) => roof(S) - .55, clear, s.glass); pn((S) => roof(S) - .55, (S) => roof(S) - .3, brown);
    for (let i = 0; i < n; i++) { const a = mix(start(t), END, i / n), b = mix(start(t), END, (i + 1) / n), m = (a + b) / 2, o = e * (w + .08); s.rod(f(a, o, foot(a) - .2), f(m, o, roof(m) - .4), .075, brown, 4); s.rod(f(m, o, roof(m) - .4), f(b, o, foot(b) - .2), .075, brown, 4); } s.rod(f(start(t), e * (w + .08), foot(0) + .95), f(END, e * (w + .08), foot(END) + .95), .06, brown, 4);
    for (let i = 0; i < 12; i++) { const a = mix(start(t) - .4, END + .3, i / 12), b = mix(start(t) - .4, END + .3, (i + 1) / 12); s.rails.push(...f(a, t, 0).slice(0, 2), ...f(b, t, 0).slice(0, 2), roof(a), foot(b) - .6); }
  }
  for (const S of [19, 47, 74, 97]) for (const t of [-1.7, 1.7]) { const g = ground(s, f, S, t) - .4, [x, y] = f(S, t, 0); s.rod([x, y, g], [x, y, foot(S) - .9], .42, white, 12); s.solid(ring(f, S - .4, S + .4, t - .4, t + .4), foot(S)); if (t > 0) box(s, f, S - .5, S + .5, -w, w, foot(S) - 1.1, foot(S) - .45, light); } s.slab([[2.5, -.3], [END - 1, -.3], [END - 1, .3], [2.5, .3]].map(([S, t]) => f(S, t, roof(S) - .62)), .08, { top: glow, edge: glow, under: glow }); for (const S of every(5, END - 4, 9)) { const [x, y, z] = f(S, 0, foot(S)); s.lamp?.(x, y, z, 3.2, { reach: 9, power: .6, glow: false }); }      // light from the strip on the floor
}

// a ferry with two hulls, the same at both ends; x runs along it, y up from the water
export function boat() {
  const k = new Kit(), rows = [[-17, .15], [-15.4, .8], [-12.4, 1.45], [-6, 1.6], [6, 1.6], [12.4, 1.45], [15.4, .8], [17, .15]]; for (const z of [-4.4, 4.4]) for (const e of [1, -1]) k.loft(rows.map(([x, w]) => [[x, -1.3, z + e * w * .25], [x, -.2, z + e * w * .85], [x, 1.35, z + e * w]]), hull);
  // the plan of the deck: half widths along the boat, and the cabin above it in bands [height, moved in by]
  const plan = [[-16.6, 3.6], [-15.4, 5.3], [-13.2, 6.1], [-8, 6.2], [8, 6.2], [13.2, 6.1], [15.4, 5.3], [16.6, 3.6]], band = (y0, i0, y1, i1, m) => { for (const e of [1, -1]) k.loft(plan.map(([x, w]) => [[x * (1 - i0 * .05), y0, e * (w - i0)], [x * (1 - i1 * .05), y1, e * (w - i1)]]), m); for (const e of [1, -1]) { const [x, w] = plan.at(-1); k.loft([[[e * x * (1 - i0 * .05), y0, -(w - i0)], [e * x * (1 - i1 * .05), y1, -(w - i1)]], [[e * x * (1 - i0 * .05), y0, w - i0], [e * x * (1 - i1 * .05), y1, w - i1]]], m); } }, lid = (y, i, m) => k.loft(plan.map(([x, w]) => [[x * (1 - i * .05), y, -(w - i)], [x * (1 - i * .05), y, w - i]]), m);
  lid(1.2, .1, rubber); band(1.2, .1, 1.2, -.12, rubber); band(1.2, -.12, 1.75, -.12, rubber); lid(1.75, -.12, deck); band(1.75, .25, 2.55, .25, white); band(2.52, .16, 2.68, .16, yellow); band(2.67, .25, 3.72, .32, pane); band(3.72, .3, 4.5, .42, white); band(3.9, .2, 4.2, .23, navy); lid(4.5, .42, white);
  // Each door has a real opening. The uprights stop at the doors, where a solid
  // blue panel and a white post used to take turns showing through the glass.
  for (const e of [1, -1]) {
    const doors = [-10.4, -6.2, -2.1, 2.1, 6.2, 10.4], out = [0, 0, e];
    for (const x of doors) {
      const rim = (w, bottom, top, z) => [[-w, bottom], [-w, top], [w, top], [w, bottom], [-w, bottom]].map(([u, y]) => [x + u, y, e * z]);
      const edge = rim(.85, 1.77, 3.75, 6), glass = rim(.65, 2.35, 3.55, 6.04);
      skin(k, [edge, glass], out, navy);
      plate(k, glass.slice(0, 4), out, pane);
      k.loft([rim(.85, 1.77, 3.75, 5.9), edge], navy, { flat: true });
    }
    for (let x = -12.4; x < 12.6; x += 2.06) if (!doors.some((d) => Math.abs(d - x) < .85)) k.box(.1, 1.08, .05, white, x, 3.2, e * 5.93);
    for (const z of [-2.4, 0, 2.4]) k.box(.05, 1.0, .1, white, e * 16.42, 3.2, z); k.box(.06, .22, .5, { c: '#f4f6ff', r: .2, glow: 1 }, e * 16.45, 2.2, 0); }
  // the bridge in the middle, with windows all round, and what stands on the roof
  k.box(6.4, .75, 5, white, 0, 4.85, 0); k.box(6.1, 1.1, 4.7, pane, 0, 5.75, 0); for (const x of [-3.1, -1.05, 1.05, 3.1]) for (const z of [-2.4, 2.4]) k.box(.12, 1.12, .12, white, x, 5.75, z); k.box(7, .2, 5.6, white, 0, 6.38, 0); k.cyl(.07, .1, 2.6, 8, white, 0, 7.7, 0); k.box(.2, .14, 1.7, white, .3, 7.5, 0); k.ball(.1, { c: '#ffffff', r: .2, glow: 1 }, 0, 9.05, 0, 8);
  for (const e of [1, -1]) { k.box(3.4, .7, 2.6, deck, e * 8.6, 4.82, 0); k.box(1.1, .9, 1.1, white, e * 12, 4.9, 1.4); for (const z of [-4.4, 4.4]) k.box(9, .05, .05, white, e * 8.5, 5.4, z); for (const z of [-4.4, 4.4]) for (const x of [4, 7, 10, 13]) k.box(.05, .9, .05, white, e * x, 4.95, z); k.box(.1, .16, .1, { c: e > 0 ? '#2ee07a' : '#ff3b30', r: .2, glow: 1 }, 0, 6.6, e * 2.8); } return k.build();
}
function ferries(s) {
  const geo = boat(), line = (b) => { const [x0, y0] = T(32.3, BERTHS[b], 0), [x1, y1] = T(82, BERTHS[b], 0), [x2, y2] = T(150, BERTHS[b] * .6, 0); return [[x0, y0], [x1, y1], [x2, y2], [1085, 389 + b * 40], [1316, 561 + b * 40], [1685, 971 + b * 40], [2048, 1410 + b * 30], [2590, 2540 + b * 20], [2660, 2690 + b * 20]]; };
  const boats = [0, 1].map((b) => new Crossing({ line: line(b), top: 5.92, every: 900, from: 6, to: 1 })); s.instances(geo, [0, 1].map(() => ({ x: 0, y: 0, z: -90 }))); const m = s.extra.at(-1), M4 = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YZX'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), o = [0, 1].map(() => ({ x: 0, y: 0, a: 0, v: 0 })), voices = [null, null]; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; trail(o, 5.92, 12); hitch(o, [[2.6, 1.9, 6.48], [-2.6, -1.9, 6.48], [12, -1.4, 5.35], [-12, -1.4, 5.35]], 'ferry');
  const shape = new Shape(boat, .3); float({ near: (x, y, reach, see) => { for (const q of o) if (Math.hypot(q.x - x, q.y - y) < 18 + reach) see(q, shape, q); } });
  s.moving.push((dt, w) => {
    boats.forEach((c, b) => {
      const q = c.place(b, c.tick(dt, w.hour), o[b]), a = Math.cos(q.a), n = Math.sin(q.a), h = (d, e) => swell(q.x + a * d - n * e, q.y + n * d + a * e), z = (h(12, 0) + h(-12, 0) + h(0, 5) + h(0, -5)) / 4; q.bank = q.q = (h(0, 5) - h(0, -5)) / 30; q.up = q.p = (h(12, 0) - h(-12, 0)) / 60; q.z = SEA + z * .5; E.set(q.bank, q.a, q.up); P.set(q.x, q.z, -q.y); m.setMatrixAt(b, M4.compose(P, Q.setFromEuler(E), one));
      const far = Math.hypot(w.x - q.x, w.y - q.y); if (far < 700 && !voices[b]) voices[b] = w.sound?.voice?.('seabus', { x: q.x, y: q.y, z: 2 }) ?? null; if (far > 760 && voices[b]) { voices[b].stop?.(); voices[b] = null; } voices[b]?.set?.(q.x, q.y, 2, { gain: .35 + .65 * Math.min(1, Math.abs(q.v) / 6), rate: .7 + .3 * Math.min(1, Math.abs(q.v) / 6) });
    }); m.visible = o.some((q) => Math.hypot(w.x - q.x, w.y - q.y) < 1800); m.instanceMatrix.needsUpdate = true;
  });
}
