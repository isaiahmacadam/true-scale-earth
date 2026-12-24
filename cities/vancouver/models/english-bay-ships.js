// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Bulk carriers at anchor in English Bay, waiting for grain, coal or a berth.
// Source of the places: the numbered anchorages of the port, with the longest ship each one takes, from tables 10-3 and 10-4 of a public filing,
// http://transmountain.s3.amazonaws.com/application/update1/V8C_TR_8C_10_TERMPOL_3.5_3.12_ROUTE_ANCHORAGE.pdf, read 2026-12-23.
// Guessed: which ones are taken today, the ships themselves, and how they lie: across the view from the beaches in fair weather, as
// in photos from fall 2026. Sizes are those usual for each class. No real ship is meant.
// 3D made with: Claude Opus 5.6
import { Ships } from '../../../src/life/ships.js';

// every anchorage: [east, north, longest ship in m, depth in m]
export const ANCHORAGES = { 1: [-8547, 1640, 400, 60], 2: [-8024, 898, 260, 37], 3: [-7617, 1854, 400, 45], 4: [-7175, 1080, 260, 37], 5: [-6591, 338, 230, 21], 6: [-6708, 2098, 400, 40], 7: [-6245, 1325, 260, 27], 8: [-5722, 551, 230, 19], 9: [-5199, -253, 190, 12.3], 10: [-5798, 2312, 400, 30], 11: [-5296, 1538, 260, 25], 12: [-4813, 765, 230, 18], 13: [-4310, 23, 190, 11.8], 14: [-4909, 2495, 400, 24], 15: [-4386, 1752, 260, 19], 16: [-7102, 5342, 260, 40], 17: [-8031, 5314, 260, 52], 18: [-8939, 5286, 260, 55], U: [-9639, 1273, 400, 47], Z: [-3319, 144, 100, 10.3] };
const black = '#1b2024', navy = '#1d3554', blue = '#2b5a8c', brick = '#7a2d25', green = '#1f4a3a', grey = '#5b656c', sky = '#3f7ea8';
// [anchorage, class, how far it rides above its loaded waterline: 0 full, about 4 to 8 empty, colour, how far it lies away from the others]
const HERE = [[13, 'handy', 4.2, navy, .12], [12, 'panamax', 0, black, -.1], [15, 'supra', 5.8, sky, .2], [14, 'cape', 8.2, black, -.05], [11, 'panamax', 6.4, green, .1], [9, 'handy', 0, blue, 2.7], [8, 'supra', 5.4, grey, -.18], [7, 'panamax', .4, brick, .05], [10, 'cape', 0, navy, .15], [5, 'handy', 4, black, 3.3], [4, 'supra', 0, green, -.12], [16, 'panamax', 6.6, blue, .2], [17, 'supra', 5.6, black, 0]];
export const plan = HERE.map(([n, kind, up, tone, lie]) => ({ at: ANCHORAGES[n].slice(0, 2), kind, up, tone, lie, room: ANCHORAGES[n][2], deep: ANCHORAGES[n][3] }));
export const bows = { west: 3.85, east: -.3 };        // to the south-west in fair weather, to the east-south-east in rain
export function build(s) { const f = new Ships(plan, bows, .35); s.extra.push(f.group); s.moving.push((dt, w) => f.update(dt, w)); }
