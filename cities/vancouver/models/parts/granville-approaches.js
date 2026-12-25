// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The concrete below the downtown end of the Granville Bridge: the main bridge from its first gateway to the ground, and the two ramps that
// leave it on either side. Beams run along each deck, those of a ramp branch off from the outer beam of the main bridge.
// Middle lines: edges of the decks in the 2016 federal laser scan. Beams that branch off, how they deepen towards a frame, crossbeams with
// round corners and shorter ends: photos of 2020, see bridge-chandelier.js. Estimated: where exactly each frame stands, how many beams a
// ramp has, all sizes. Columns keep clear of streets and houses below. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../../src/world/site.js';
import { across, course, THICK, underdeck, way } from '../../../../src/world/underdeck.js';

const concrete = { c: '#a39a8c', r: .92, finish: FINISH.formwork }, patch = { c: '#9b9d9c', r: .9, finish: FINISH.formwork }, beam = { c: '#8d8375', r: .95, finish: FINISH.formwork }, pipe = { c: '#8f9294', r: .5, m: .5 };

// the axis of the bridge, as in granville-bridge.js, from the first gateway towards downtown. FAR: where the main bridge reaches the ground
const A = [-728.081, -1177.93], U = [.70408, .71012], GATE = 44.85, FAR = 299;
const MAIN = way([-GATE, FAR - GATE].map((d) => [A[0] + U[0] * d, A[1] + U[1] * d]));
// the middle of each ramp. Where a ramp still lies beside the main bridge: 6.6 m inside its outer edge
const WEST = way([[-742.5, -1179.2], [-737.9, -1175.4], [-733.4, -1171.4], [-729.2, -1167.1], [-725.4, -1162.5], [-721.8, -1157.7], [-718.5, -1152.7], [-715.3, -1147.6], [-712.2, -1142.5], [-709.2, -1137.3], [-706.5, -1131.9], [-704.2, -1126.4], [-702.1, -1120.7], [-700.2, -1115.1], [-698.4, -1109.3], [-696.8, -1103.5], [-695.3, -1097.7], [-693.7, -1091.9], [-692.0, -1086.2], [-690.3, -1080.4], [-688.7, -1074.7], [-687.1, -1068.9], [-685.4, -1063.1], [-683.8, -1057.4], [-682.1, -1051.6], [-680.5, -1045.8], [-678.9, -1040.0], [-677.3, -1034.2], [-675.6, -1028.5], [-674.0, -1022.7], [-672.3, -1016.9], [-670.7, -1011.2], [-669.0, -1005.4], [-667.4, -999.6], [-665.7, -993.9], [-664.0, -988.1], [-662.1, -982.4], [-659.9, -976.9], [-657.4, -971.4]]);
const EAST = way([[-728.6, -1192.5], [-724.3, -1188.4], [-719.8, -1184.3], [-715.2, -1180.6], [-710.3, -1177.1], [-705.2, -1173.9], [-700.0, -1170.9], [-694.7, -1168.1], [-689.3, -1165.4], [-683.9, -1162.9], [-678.4, -1160.4], [-672.9, -1158.1], [-667.3, -1155.9], [-661.7, -1153.7], [-656.1, -1151.6], [-650.5, -1149.5], [-644.8, -1147.5], [-639.2, -1145.6], [-633.5, -1143.6], [-627.8, -1141.7], [-622.1, -1139.8], [-616.5, -1137.8], [-610.8, -1135.7], [-605.2, -1133.7], [-599.5, -1131.7], [-593.8, -1129.8], [-588.1, -1127.9], [-582.5, -1125.9], [-576.8, -1123.8], [-571.2, -1121.8], [-565.6, -1119.7], [-559.9, -1117.7], [-554.2, -1115.8], [-548.6, -1113.8], [-542.9, -1111.8], [-537.3, -1109.7], [-531.6, -1107.6], [-526.1, -1105.5], [-520.5, -1103.2]]);
const RIBS = [-11.6, -6.9, -2.3, 2.3, 6.9, 11.6], RAMP = [-5, -1.7, 1.7, 5], SIDE = RIBS.at(-1) + .3;      // metres from the middle of a deck. The first list is that of granville-bridge.js, whose beams go on here

// Frames, metres along each way and across it. The first four carry all that lies side by side there
const JOINT = [[12.15, [-9.1, 8.9]], [35.15, [-9, 9]], [56.15, [-8.9, 9.1]], [81.15, [-16.5, -9, 9, 21.5]]], OWN = [[109.15, [-9, 9]], [127.15, [-9.1, 8.9]], [150.15, [-8.9, 9.1]], [173.15, [-9, 9]], [193.15, [-9, 9.8]], [220.15, [-9, 9]], [242.15, [-8.9, 9.1]], [265.15, [-9, 9]], [288.15, [-9, 9]]];
export const frames = [...JOINT.map(([s, c]) => across(MAIN, s, c, [-12.3, 12.3], 30)), ...OWN.map(([s, c]) => across(MAIN, s, c, [-12.3, 12.3])), ...[[68.9, [-3.9, 2.1]], [91.9, [-3.9, .35]], [114.9, [-3.9, -.15]], [137.9, [-3.9, -.65]], [160.9, [-5.5, 9.5]], [189.9, [.6, 3.85]], [212.9, [-3.9, 3.85]]].map(([s, c]) => across(WEST, s, c, [-5.8, 5.8])), ...[[71.1, [-3.9, 3.85]], [94.1, [-3.65, 3.85]], [117.1, [-3.65, 3.85]], [140.1, [-3.65, 3.85]], [159.1, [-3.9, 3.85]], [188, [0]], [207.1, [-2.15, 3.85]], [226.1, [-3.9, -.65]]].map(([s, c]) => across(EAST, s, c, [-5.8, 5.8]))];

// how far outside the outer beam of the main bridge a place lies, on one side of it
const beside = (e) => ([x, y]) => e * ((x - A[0]) * U[1] - (y - A[1]) * U[0]) - SIDE;
const ramp = (line, e, end) => RAMP.map((o) => { const first = JOINT[2][0]; let from = 0; for (; from < line.length; from += .5) { const [x, y] = line.at(from, o); if ((x - A[0]) * U[0] + (y - A[1]) * U[1] + GATE >= first) break; } return course(line, o, from, end, beside(e)); });      // from the third frame on there is room beside the main bridge
export const beams = [...RIBS.map((o) => course(MAIN, o, 11, FAR, null, 5)), ...ramp(WEST, -1, 212.9), ...ramp(EAST, 1, 226.1)];

export function approaches(s, F) {
  underdeck(F, s, beams, frames, { concrete, patch, beam });
  const f = frames[3]; for (const o of f.cols.slice(0, 2)) for (let i = 0; i < 6; i++) { const p = f.at(-THICK - .15, o - .7 + i * .24), g = s.terrain.ground(...p); s.rod([...p, g - .5], [...p, (s.terrain.deck(...p) ?? g + 20) - 1.6], .055, pipe, 6); }      // pipes that run up two columns
}
