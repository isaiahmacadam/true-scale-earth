// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The rail yard between Waterfront Station and the container port: freight wagons on the tracks, and the commuter train at its
// platform. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan (2016): where every wagon stood, its length and height, and the platform with its folded roof.
// Tracks and platform: OpenStreetMap, 2026-12. Guesses: what kind of wagon each one is, all colours, and the commuter train (our own
// design, 26 m two-storey coaches as such trains have). No names or marks of a railway. Wagons come and go: this is how one day looked.
import { Kit } from '../../../src/world/kit.js';
import { M, box, every, frame, ground, nearby, ring, stamp } from '../../../src/world/station.js';

const black = { c: '#2a2c2d', r: .85 }, iron = { c: '#4a4541', r: .6, m: .4 }, painted = { c: '#ffffff', r: .68, m: .05, paint: 1 }, dull = { c: '#d2d2d2', r: .75, paint: 1 }, white = { c: '#dfe3e2', r: .4, m: .05 }, teal = { c: '#2c6e73', r: .45 }, plum = { c: '#4b3a5c', r: .45 }, pane = { c: '#1a2329', r: .1, m: .3, glow: .5 }, lamp = { c: '#fff1d6', r: .3, glow: 1 };
const { concrete, glow, light, steel, under } = M, TONES = ['#7a3b2c', '#6e4334', '#8a8d8c', '#5b5f60', '#7a3b2c', '#a59a84', '#3e5a4b', '#34495e', '#8d6b3f'], BOXES = ['#8c3b2e', '#2f5673', '#6f7478', '#b9b7ae', '#c07a34', '#3f6a55'];
// [east, north, direction in degrees, length, 1 = two containers on top of each other]
const WAGONS = [[771,165.9,-23,15,0],[787,158.7,-23,16,0],[797,169.6,-23,16,0],[804,151.8,-23,14,0],[813,162.9,-23,16,0],[820,144.8,-23,16,0],[830,155.6,-24,18,0],[836,137.7,-23,18,0],[853,130.3,-23,16,0],[869,133.6,-24,16,0],[870,123.2,-23,15,0],[886,116.2,-23,16,0],[894,127.3,-24,18,0],[901,109.5,-23,17,0],[910,120.0,-24,16,0],[914,90.5,-23,12,0],[918,102.3,-23,18,0],[927,112.7,-24,15,0],[934,95.2,-23,16,0],[943,105.4,-24,16,0],[950,88.2,-23,16,0],[960,98.2,-24,18,0],[966,81.3,-23,17,0],[976,90.9,-24,16,0],[983,74.1,-23,18,0],[992,83.8,-24,17,0],[999,67.0,-23,18,0],[1008,77.0,-24,16,0],[1016,59.6,-24,16,0],[1022,35.1,-24,18,0],[1023,70.1,-24,16,0],[1032,52.5,-24,16,0],[1039,27.7,-24,17,0],[1039,63.0,-24,17,0],[1048,45.5,-24,18,0],[1055,56.1,-24,17,0],[1065,38.3,-24,18,0],[1071,49.1,-24,16,0],[1081,31.3,-24,16,0],[1087,42.0,-24,16,0],[1097,24.3,-24,14,0],[1102,35.1,-24,16,0],[1113,17.2,-24,17,0],[1118,28.3,-24,16,0],[1129,10.4,-24,17,0],[1133,21.4,-24,16,0],[1144,3.6,-24,16,0],[1149,14.5,-24,16,0],[1160,-3.2,-24,16,0],[1164,7.9,-24,16,0],[1176,-10.2,-24,16,0],[1180,1.0,-24,16,0],[1192,-17.3,-24,16,0],[1195,-5.9,-24,17,0],[1211,-12.8,-24,16,0],[1226,-19.6,-24,16,0],[1242,-26.7,-24,17,0],[1259,-34.0,-24,15,0],[1275,-40.6,-21,16,0],[1292,-47.2,-21,18,0],[1309,-52.3,-14,16,0],[1326,-56.1,-9,16,0],[1344,-58.2,-4,16,0],[1362,-58.4,2,16,0],[1383,-52.3,4,17,0],[1401,-50.9,4,17,0],[1418,-47.1,14,18,0],[1435,-42.8,14,18,0],[1452,-38.1,20,15,0],[1470,-32.1,20,18,0],[1486,-26.1,20,16,0],[2028,96.2,-16,13,1],[2043,91.9,-16,13,1],[2057,87.3,-21,12,1],[2072,81.7,-22,13,1],[2085,76.0,-22,12,1],[2106,67.6,-22,12,1],[2123,60.4,-23,12,1],[2134,111.0,-23,12,1],[2138,59.4,-23,12,1],[2155,102.1,-23,12,1],[2155,52.0,-23,12,1],[2173,44.4,-23,12,1],[2177,93.0,-24,12,1],[2194,35.9,-23,12,1],[2198,84.0,-22,12,1],[2207,30.1,-23,12,1],[2222,24.1,-22,12,1],[2236,18.2,-22,12,1],[2251,12.1,-22,13,1],[2268,4.9,-22,12,1],[2283,-1.2,-22,12,1],[2316,-14.6,-22,12,1],[2325,21.7,-23,18,0],[2331,-21.2,-23,12,1],[2344,13.8,-22,16,0],[2348,-28.2,-23,12,1],[2364,-35.3,-23,13,1],[2380,-41.7,-23,12,1],[2399,-50.2,-23,12,1],[2409,-61.0,-23,12,1],[2421,-59.1,-22,12,1],[2433,-58.6,-23,12,1],[2442,-67.8,-22,12,1],[2463,-76.4,-23,12,1],[2476,-82.2,-23,12,1],[2491,-88.3,-23,12,1],[2505,-94.5,-23,12,1],[2519,-100.6,-23,13,1],[2537,-112.2,-16,12,1],[2546,-106.8,-24,12,1]];
const track = frame([693.3, 165], [693.3, 165, 862.7, 60]), stop = frame([696.3, 157], [696.3, 157, 778.5, 105.6]);

export const at = { x: 1500, y: 40, radius: 900 };

export function build(s) { platform(s); nearby(s, [1000, 80], 1800, () => { commuter(s); freight(s); }); }

// a low platform between two tracks, its roof folded like a shallow V on a single row of posts
function platform(s) {
  const f = stop, b = 97, z = ground(s, f, 60, 0) + .2, plan = ring(f, -8, b, -3.2, 3.2); s.prism(plan, z - .8, z, concrete); s.floor(plan, z);
  for (const e of [-1, 1]) { box(s, f, -8, b, e * 2.75 - .2, e * 2.75 + .2, z, z + .03, { c: '#d9b23c', r: .8 }); s.slab((e > 0 ? [[2, 0, 7.65], [92, 0, 7.8], [92, 3, 8.2], [2, 3, 8]] : [[2, -3, 8], [92, -3, 8.2], [92, 0, 7.8], [2, 0, 7.65]]).map((q) => f(...q)), .18, { top: { c: '#a9aeab', r: .7 }, edge: light, under }); }
  for (const S of every(5, 90, 8.5)) { s.rod(f(S, 0, z - .1), f(S, 0, 7.65), .14, steel, 8); s.solid(ring(f, S - .2, S + .2, -.2, .2), 7); for (const e of [-1, 1]) s.rod(f(S, 0, 6.7), f(S, e * 2.4, 7.75), .07, steel, 5); } for (const S of every(9, 88, 17)) { box(s, f, S - 1, S + 1, -.25, .25, z + .42, z + .5, { c: '#7d5a3c', r: .8 }); for (const q of [-.8, .8]) box(s, f, S + q - .05, S + q + .05, -.2, .2, z, z + .42, steel); }
  for (const S of every(7, 90, 11)) box(s, f, S - .9, S + .9, -.09, .09, 7.4, 7.48, glow); for (const S of [20, 50, 80]) { const [x, y] = f(S, 0, 0); s.lamp?.(x, y, z, 3.2, { reach: 15 }); }
}

// a wagon in the kit: x along the track, y up from the top of the rail
const wheels = (k, half) => { for (const e of [-half, half]) { k.box(2.5, .34, 2, black, e, .62, 0); for (const x of [-.88, .88]) for (const z of [-.72, .72]) k.cyl(.45, .45, .14, 10, iron, e + x, .45, z, Math.PI / 2); } };
const shape = (make) => { const k = new Kit(); make(k); return k.build(); };

function commuter(s) {
  // the coach: a lower and an upper row of windows, the ends stepped up over the wheels
  const coach = shape((k) => {
    wheels(k, 9.2); k.box(25.4, 3.5, 2.9, white, 0, 2.55, 0); k.box(25, .5, 2.6, white, 0, 4.5, 0); k.box(25.44, .5, 2.94, teal, 0, 1.1, 0); k.box(25.44, .16, 2.94, plum, 0, 1.5, 0); k.box(24.6, .12, 1.8, steel, 0, 4.78, 0); k.box(13.2, 1, 2.5, black, 0, .55, 0);
    for (const z of [-1.46, 1.46]) { k.box(12.4, .8, .05, pane, 0, 2.15, z); k.box(19.6, .82, .05, pane, 0, 3.55, z); for (const x of [-8.3, 8.3]) k.box(2.2, .75, .05, pane, x * 1.23, 2.75, z); for (const x of [-7.5, 7.5]) { k.box(1.5, 2.1, .06, plum, x, 2, z); k.box(1, .9, .08, pane, x, 2.4, z); } for (let x = -9; x < 9.1; x += 1.5) k.box(.09, .84, .07, white, x, 3.55, z); } for (const x of [-12.85, 12.85]) k.box(.4, 2.6, 1.4, black, x, 2.4, 0);
  }), engine = shape((k) => {
    wheels(k, 5.6); k.box(17.4, .5, 2.9, black, 0, 1.15, 0); k.box(12.6, 3, 2.75, white, -2, 2.9, 0); k.box(12.64, .55, 2.8, teal, -2, 1.75, 0); k.box(3.2, 3.1, 2.95, teal, 5.9, 2.95, 0); k.box(1.4, 1.6, 2.5, teal, 8, 2.2, 0); k.box(.1, .8, 2.3, pane, 7.54, 3.75, 0); for (const z of [-1.49, 1.49]) { k.box(1.5, .75, .06, pane, 6, 3.6, z); for (let x = -7.4; x < 3; x += 1.7) k.box(1.2, 1.3, .06, iron, x, 3.1, z * .935); } for (const x of [-5.5, -1.5]) k.cyl(.75, .75, .16, 12, black, x, 4.46, 0); k.box(.08, .25, .5, lamp, 8.74, 2.6, 0); k.box(4.6, .8, 2.3, black, 0, .6, 0);
  });
  const put = (S) => { const [x, y] = track(S, 0, 0); return { x, y, z: rail(s, x, y), a: Math.atan2(-105, 169.4) }; }; s.instances(coach, [23, 49.3, 75.6, 101.9, 128.2].map(put)); stamp(s, engine, [put(150.4)]); s.solid(ring(track, 10, 159, -1.5, 1.5), put(80).z + 4.7);
}
const rail = (s, x, y) => ground(s, () => [x, y, 0], 0, 0) + .16;

function freight(s) {
  const kinds = [
    shape((k) => { wheels(k, 5.7); k.box(15.8, .4, 2.7, black, 0, 1, 0); k.box(15.6, 3.2, 2.9, painted, 0, 2.8, 0); k.box(15.5, .16, 2.5, dull, 0, 4.46, 0); for (const z of [-1.47, 1.47]) { k.box(3, 2.8, .07, dull, 0, 2.7, z); for (let x = -7.2; x < 7.3; x += 2.4) if (Math.abs(x) > 1.7) k.box(.09, 3.1, .07, dull, x, 2.8, z); } }),
    shape((k) => { wheels(k, 5.7); k.box(15.8, .35, 1.2, black, 0, 1, 0); k.loft([[0, -7.4], [0, 7.4]].map(([, x]) => [[x, 1.9, -1.45], [x, 3.9, -1.45], [x, 4.45, -.8], [x, 4.45, .8], [x, 3.9, 1.45], [x, 1.9, 1.45]]), painted); for (const x of [-7.4, 7.4]) k.box(.08, 2.1, 2.85, painted, x, 2.95, 0); for (const x of [-4.8, 0, 4.8]) k.cyl(.35, 1.75, 1.05, 4, dull, x, 1.42, 0, 0, Math.PI / 4); for (const z of [-1.47, 1.47]) for (let x = -6.6; x < 7; x += 2.2) k.box(.1, 2, .06, dull, x, 2.9, z); k.box(14, .1, .6, black, 0, 4.55, 0); }),
    shape((k) => { wheels(k, 5.7); k.box(15.8, .35, 1.4, black, 0, 1, 0); k.cyl(1.45, 1.45, 14.2, 14, painted, 0, 2.75, 0, 0, 0, Math.PI / 2); for (const x of [-7.1, 7.1]) k.ball(1.44, painted, x * .955, 2.75, 0, 12); k.cyl(.5, .5, .5, 10, dull, 0, 4.35, 0); k.box(2.6, .08, 1.4, black, 0, 4.25, 0); for (const z of [-1.3, 1.3]) k.box(14.6, .1, .3, black, 0, 1.2, z); })
  ], well = shape((k) => { wheels(k, 6.6); k.box(12.8, .7, 2.7, black, 0, .85, 0); for (const x of [-7, 7]) k.box(2.2, .5, 1.6, black, x, 1.1, 0); }), can = shape((k) => k.box(12.19, 2.56, 2.44, painted));
  const lists = [[], [], []], wells = [], cans = [], pick = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; WAGONS.forEach(([x, y, deg, l, two], i) => {
    const z = rail(s, x, y), a = deg * Math.PI / 180, group = Math.floor(i / 4), f = frame([x, y], [x, y, x + Math.cos(a), y + Math.sin(a)]); s.solid(ring(f, -l / 2, l / 2, -1.4, 1.4), z + (two ? 5.9 : 4.5)); if (two) { wells.push({ x, y, z, a }); for (const q of [0, 1]) cans.push({ x, y, z: z + 1.9 + q * 2.6, a, tone: BOXES[Math.floor(pick(i * 3 + q) * BOXES.length)] }); return; }
    lists[[0, 0, 1, 2, 1][Math.floor(pick(group) * 5)]].push({ x, y, z, a, s: [Math.min(1.12, l / 15.8), 1, 1], tone: TONES[Math.floor(pick(group * 7 + i % 2) * TONES.length)] });
  }); lists.forEach((l, i) => l.length && s.instances(kinds[i], l)); s.instances(well, wells); stamp(s, can, cans);
}
