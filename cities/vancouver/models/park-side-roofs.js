// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Roofs of two towers by Lost Lagoon that the map draws flat. The towers themselves stay the map's.
// 1888 Alberni Street: a green cone on a drum. Measured in the 2016 federal laser scan: a cone fitted to 450 points, 8 cm off on average, 78.1 m at the
// tip, 69.2 m and 5.1 m in radius at its edge. 2088 Barclay Street: the top two storeys are dark green glass, outline and heights from the map's parts.
// Colours from a photo of 2025, only looked at: https://commons.wikimedia.org/wiki/File:Stanley_Park_and_West_End_Vancouver,_Canada_(54881273300).jpg
// Estimated: seams of the metal, bars of the glass, underside of the cone. 3D made with: Claude Opus 5.6
import { Front, inset, near, walls } from '../../../src/world/front.js';

const copper = { c: '#5f8f7f', r: .6, m: .3 }, seam = { c: '#4d7a6c', r: .6, m: .3 }, under = { c: '#c9c6bd', r: .85 }, bar = { c: '#5d6f6c', r: .4, m: .5 }, panes = [{ c: '#7f7a64', r: .12, m: .3, glow: .6 }, { c: '#1f4a46', r: .08, m: .5 }, { c: '#27554f', r: .08, m: .5 }, { c: '#1a403f', r: .08, m: .5 }];
const TIP = [-1084.81, 920.67, 78.13], EDGE = 69.2, R = 5.1, SIDES = 32;
// outline, foot and top of the two glass storeys, and the storeys in each
const GLASS = [
  [[[-1513.18, 873.6], [-1504.76, 881.97], [-1504.96, 883.67], [-1511.97, 890.73], [-1515.79, 891.38], [-1516.56, 892.16], [-1516.82, 891.84], [-1520.49, 896.11], [-1525.59, 891.05], [-1523.98, 884.19], [-1527.08, 881.11], [-1518.89, 872.86]], 67.4, 74.15, 2],
  [[[-1504.76, 881.97], [-1504.97, 883.75], [-1505.63, 884.41], [-1510.72, 883.79], [-1511.71, 886.79], [-1520.73, 895.87], [-1525.64, 891.06], [-1525.2, 889.15], [-1523.15, 887.09], [-1522.68, 881.64], [-1514.65, 873.55], [-1513.23, 873.55]], 74.4, 77.45, 1],
];
export const at = { x: -1300, y: 902, radius: 235 };

export function build(s) {
  const F = new Front(s), ring = (r, z) => Array.from({ length: SIDES }, (_, i) => [TIP[0] + Math.cos(i / SIDES * 2 * Math.PI) * r, TIP[1] + Math.sin(i / SIDES * 2 * Math.PI) * r, z]);
  const a = ring(R, EDGE), b = ring(R, EDGE + .16), mid = ring(4.4, EDGE + .02); for (let i = 0; i < SIDES; i++) { const j = (i + 1) % SIDES; F.tri(b[i], b[j], TIP, copper).quad(a[i], a[j], b[j], b[i], seam).quad(a[j], a[i], mid[i], mid[j], under); }
  near(s, TIP, 260, (d) => { for (let i = 0; i < SIDES; i += 2) d.rod([b[i][0], b[i][1], b[i][2] + .03], [TIP[0], TIP[1], TIP[2] - .1], .035, seam, 4, true); d.rod([TIP[0], TIP[1], TIP[2] - .3], [TIP[0], TIP[1], TIP[2] + .6], .06, bar, 6); });
  GLASS.forEach(([poly, z0, z1, n], k) => { for (const [i, w] of walls(inset(poly, -.09)).entries()) F.glazing(w, 0, w.l, z0, z1, { bay: 1.6, floor: (z1 - z0) / n, list: panes, lit: .2, id: 90 + k * 20 + i, line: bar, w: .05, d: 0, out: .05 }); });
  F.done();
}
