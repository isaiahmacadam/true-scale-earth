// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The little passenger ferries of False Creek. Two companies run them, with boats you can tell apart from far away: one dark blue and
// white, one with squares in the colours of the rainbow. The names painted on ours are made up, and kind jokes about the real ones.
// Stops and where the water is free: OpenStreetMap (via Overture Maps, release 2026-12-16), fitted to the docks from the laser scan.
// Read 2026-12-24: the small round boats are 20 by 8 feet, with 12 seats and about 6 knots (en.wikipedia.org/wiki/False_Creek_Ferries);
// a crossing at the Aquatic Centre every 5 minutes and every 15 on the two long lines, 7 AM to 10 PM (granvilleislandferries.bc.ca,
// schedule of May 2023); the other company, every 5 to 15 minutes at the same hours, from Hornby Street (theaquabus.com).
// Shapes and colours after photos on Wikimedia Commons, looked at only. Guessed: the length of the bigger blue boat (7.4 m) and of the
// flat bike ferry (8.3 m), both from photos with people beside them, how long a boat waits, and which boat runs on which line.
// 3D made with: Claude Opus 5.6
import { Ferries } from '../../../src/life/ferries.js';
import { hitch } from '../../../src/world/hitch.js';
import { KINDS } from '../../../src/world/little-ferries.js';
import { trail } from '../../../src/world/wakes.js';

const stops = {                                            // a place on the edge of the dock, east and north, and the heading with the dock on the left
  museum: [-1884.3, -654.0, 0], aquatic: [-1156.0, -887.0, 5.24], island: [-1093.1, -1259.0, 3.14], hornby: [-972.3, -1146.8, 3.93], market: [-942.7, -1341.8, 2.23],
  lam: [-304.9, -1568.1, .79], stamps: [168.3, -1693.0, 2.36], spyglass: [395.9, -1513.6, 5.89], yaletown: [223.1, -1428.3, 2.23], plaza: [812.3, -1157.2, 6.15], village: [1112.2, -1347.4, 3.27],
};
const down = [[-775.3, -1442.4], [-646.9, -1553.9], [-517.1, -1608.4], [-455.8, -1617.3], [-361.5, -1618.5]];
const lines = {                                            // the middle of the water between two stops
  'museum aquatic': [[-1834.3, -645.1], [-1784.2, -617.8], [-1743.4, -599], [-1688.9, -596.7], [-1642.1, -605.4], [-1593.4, -622.9], [-1540, -645.2], [-1205, -862]],
  'aquatic island': [[-1146.8, -951], [-1068.7, -1135.3], [-1069.1, -1186.7]], 'hornby market': [[-1000, -1190], [-985, -1240], [-930, -1295]],
  'island lam': [[-1030.2, -1234.4], [-996.7, -1237.1], [-946.3, -1271.7], ...down], 'market lam': [[-890, -1335], ...down],
  'lam stamps': [[-263.3, -1590], [-44.4, -1615], [102, -1604], [148, -1648]], 'stamps spyglass': [[190, -1668], [248, -1618], [270, -1608], [350, -1536]],
  'spyglass yaletown': [[340, -1490], [264, -1458]], 'yaletown plaza': [[264, -1430], [380.2, -1420.9], [532.1, -1377.4], [764.6, -1242.8], [790, -1200]], 'plaza village': [[826.3, -1209.9], [844.8, -1238.1], [1035.1, -1289.3], [1074.5, -1302]],
};
const LONG = ['lam', 'stamps', 'spyglass', 'yaletown', 'plaza', 'village'], blue = (stops, kind, slot, at) => ({ firm: 'blue', stops, kind, slot, at }), rainbow = (stops, at) => ({ firm: 'rainbow', stops, kind: 'rainbow', at }), bikes = (stops, tone, slot, at) => ({ firm: 'rainbow', stops, kind: 'bikes', tone, slot, at });
export const plan = {
  stops, lines, hours: [7, 22],
  boats: [
    blue(['aquatic', 'island'], 'round', 0, .1), blue(['aquatic', 'island'], 'round', 1, .6), blue(['museum', 'aquatic', 'island'], 'big', 4, .3), blue(['museum', 'aquatic', 'island'], 'round', 2, .8),
    blue(['island', ...LONG], 'big', 5, .06), blue(['island', ...LONG], 'round', 3, .39), blue(['island', ...LONG], 'big', 6, .73),
    rainbow(['hornby', 'market'], .4), bikes(['hornby', 'market', ...LONG], '#1f8f4d', 0, .22), rainbow(['hornby', 'market', ...LONG], .55), bikes(['hornby', 'market', ...LONG], '#e2562a', 1, .89),
  ],
  words: {
    blue: { squares: '', roof: 'True Creek Ferries', names: [['Spirit of Brunch', 'script'], ['Spirit of Layers', 'script'], ['Spirit of Sun Breaks', 'script'], ['Spirit of Rent Control', 'script'], ['SPIRIT of MAYBE LATER', 'bold'], ['SPIRIT of NO UMBRELLA', 'bold'], ['SPIRIT of ALMOST SUMMER', 'bold']] },
    rainbow: { squares: 'notabus', roof: '', names: [['BIKEABUS I  VANCOUVER', 'plate'], ['BIKEABUS II  VANCOUVER', 'plate']] },
  },
};
export function build(s) { const f = new Ferries(plan, .35); trail(f.boats, 3.1, 2.9); for (const b of f.boats) { const { wheel, top } = KINDS[b.kind]; if (top) hitch([b], [[wheel[0] * .7 + wheel[1] * .3, 0, top + .12]], 'little ferry'); } s.extra.push(f.group); s.moving.push((dt, w) => f.update(dt, w)); }
