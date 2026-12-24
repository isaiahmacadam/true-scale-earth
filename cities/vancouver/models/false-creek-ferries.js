// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small passenger ferries of False Creek. Stops and routes: OpenStreetMap (via Overture Maps, release 2026-12-16), read
// 2026-12-23, cut back to 2 m from the docks. Guessed: how many boats are out at a time, their speed (6 knots) and how long they wait.
// The boats are our own plain design, without the name or colours of any company.
// 3D made with: Claude Opus 5.6
import { Ferries } from '../../../src/life/ferries.js';

const WEST = [[-1157, -890], [-1159.1, -907.5], [-1146.8, -951], [-1068.7, -1135.3], [-1069.1, -1186.7], [-1077.9, -1223.3], [-1086, -1238]];       // Aquatic Centre to Granville Island
const MID = [[-1086, -1238], [-1058.7, -1238], [-1030.2, -1234.4], [-996.7, -1237.1], [-946.3, -1271.7], [-775.3, -1442.4], [-646.9, -1553.9], [-517.1, -1608.4], [-455.8, -1617.3], [-361.5, -1618.5], [-313.9, -1590.7], [-308.3, -1574.5]];       // on to David Lam Park
const LAM = [[-308.3, -1574.5], [-263.3, -1590], [-44.4, -1620.9], [117.3, -1611.3], [134.2, -1619.1], [152.9, -1647.7], [161.3, -1685.2]], STAMPS = [[161.3, -1685.2], [160, -1660], [236, -1566], [330, -1508], [372.1, -1506], [390.5, -1509]];       // Stamps Landing, Spyglass Place
const YALE = [[390.5, -1509], [225.2, -1433.5]], PLAZA = [[225.2, -1433.5], [380.2, -1420.9], [532.1, -1377.4], [764.6, -1242.8], [793, -1210.1], [812.2, -1160]], VILLAGE = [[812.2, -1160], [826.3, -1209.9], [844.8, -1238.1], [1035.1, -1289.3], [1074.5, -1302], [1104.4, -1322], [1114.8, -1345]];
const MUSEUM = [[-1868, -647], [-1834.3, -645.1], [-1784.2, -617.8], [-1743.4, -599], [-1688.9, -596.7], [-1642.1, -605.4], [-1593.4, -622.9], [-1540, -645.2], [-1168.3, -884.2], [-1157, -890]];       // Maritime Museum
export const plan = [
  { stops: [WEST], tone: '#2f6fae', at: .1 }, { stops: [WEST], tone: '#c9502e', at: .55 }, { stops: [WEST, MID], tone: '#3d7f5c', at: .3 },
  { stops: [MID, LAM, STAMPS, YALE], tone: '#d3a233', at: .2 }, { stops: [LAM, STAMPS, YALE, PLAZA, VILLAGE], tone: '#7a4f8f', at: .6 }, { stops: [PLAZA, VILLAGE], tone: '#c9502e', at: .15 }, { stops: [MUSEUM], tone: '#2f6fae', at: .4 },
];
export function build(s) { const f = new Ferries(plan, .35); s.extra.push(f.group); s.moving.push((dt, w) => f.update(dt, w)); }
