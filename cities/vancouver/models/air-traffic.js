// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Airliners to and from Vancouver International Airport, and seaplanes in the harbour. Metres from the middle of downtown.
// Source of the runways: OurAirports (public domain), read 2026-12-23. Wind and which side is used: "Aircraft flight routings", yvr.ca,
// read 2026-12-23: landings come over the city in a west wind and over the strait in an east wind, which is commoner in autumn
// and winter. Arrivals from the west and north fly past downtown along Burrard Inlet: NAV CANADA, airspace project report, in
// use since 2025-11-27. Slope of 3 degrees: the same report. How many: 250,332 on the runways in 2023, 26 a night between
// midnight and six: YVR noise report 2023. Seaplanes: 54,169 in 2012 at the harbour (Wikipedia), and only by daylight.
// A guess: the exact turns, how the traffic is shared between the routes, an east wind whenever it rains, and every path on
// the harbour. The planes are our own design in plain colours.
import { AirTraffic } from '../../../src/life/air.js';

// a straight line out from a runway: [threshold, direction it is seen from there, distances]
const IN = [.9864, -.1642], line = ([x, y], k, ...d) => d.map((m) => [x + IN[0] * k * m, y + IN[1] * k * m]);
const R26R = [-2856, -9332], R08L = [-5841, -8835], R26L = [-2933, -11133], R08R = [-6356, -10490];

const jets = {
  west: [
    { share: .28, land: true, way: [[-30000, 5200], [-15000, 2800], [-6500, 1950], [0, 1650], [5200, 1500], [9000, 500], [11400, -2600], [11900, -6400], [10700, -9700], ...line(R26R, 1, 11000, 6000, 0)] },     // over the inlet, round Burnaby, in from the east
    { share: .22, land: true, way: line(R26R, 1, 34000, 20000, 10000, 0) },
    { share: .28, way: [...line(R26L, -1, 0, 6000, 13000, 17000), [-23500, -4200], [-28000, 3000], [-36000, 12000]] },       // out over the strait, then north-west
    { share: .22, way: [...line(R26L, -1, 0, 6000, 11000), [-19000, -10600], [-23500, -14500], [-23000, -20500], [-17000, -24800], [0, -28000]] },
  ],
  east: [
    { share: .5, land: true, way: line(R08L, -1, 34000, 20000, 10000, 0) },
    { share: .28, way: [...line(R08R, 1, 0, 8000, 15000), [14500, -12600], [18500, -8000], [21000, 1000], [24000, 12000]] },
    { share: .22, way: [...line(R08R, 1, 0, 8000, 13000), [12000, -14500], [15000, -19000], [14000, -27000]] },
  ],
};
// [east, north, height, metres a second]: in through First Narrows, round, down on the inlet, and to the east dock
const W = .35, harbour = {
  wait: 150,
  come: [[-9500, 3700, 300, 52], [-3000, 3600, 270, 50], [-1270, 3400, 250, 48], [600, 2950, 225, 46], [2600, 2750, 180, 44], [4100, 2350, 130, 42], [4600, 1750, 95, 40], [4000, 1330, 60, 38], [3100, 1420, 24, 36], [2450, 1590, 4, 34], [2200, 1660, W, 30], [1850, 1740, W, 10], [1500, 1650, W, 9], [900, 1250, W, 9], [540, 930, W, 7], [410, 775, W, 5], [394, 715, W, 4], [384, 672, W, 3], [370, 650, W, 2.5], [355, 645, W, 2], [348.4, 654, W, 1.4], [350.3, 674, W, .4]],
  go: [[350.3, 674, W, .4], [354, 691, W, 1.5], [364, 709, W, 2.5], [388, 740, W, 4], [540, 890, W, 8], [900, 1130, W, 9], [1400, 1330, W, 8], [1560, 1480, W, 5], [1450, 1600, W, 6], [1200, 1780, W, 20], [950, 1960, W, 35], [800, 2070, 2, 37], [500, 2290, 25, 42], [-100, 2680, 85, 46], [-700, 3060, 150, 48], [-1270, 3400, 210, 50], [-3000, 3650, 280, 52], [-9500, 3800, 300, 54]],
};
export const plan = { jets, hourly: [4, 37], harbour };

export function build(s) { const air = new AirTraffic(plan); s.extra.push(air.group); s.moving.push((dt, w) => air.update(dt, w)); }
