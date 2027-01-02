// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Richmond-Brighouse Station on No. 3 Road, the last stop of the Canada Line, with its track to the north edge of the map and
// the trains on it. 3D made with: Claude Opus 5.6, GPT Astra 6.3
// Measured in the federal laser scan of 2016, the same within 10 cm in the provincial scan of 2024: the outline and the wave of the
// roof, the hanging beam above the platform edge, the platform's height and south end, the canopy at the entrance, the glass lift
// box behind the east wall, the low roof beside it, the handrail along the track. Track line, platform and outlines: OpenStreetMap
// by way of Overture Maps, release 2026-12-16. One track, one platform, one entrance at the south end: Wikipedia, "Richmond-Brighouse
// station", read 2026-12-30.
// From photos on Wikimedia Commons, taken 2009-05-25, 2009-08-17, 2018-07-13 and 2019-05-19 (links in ../landmarks.json): the ceiling
// of narrow wooden slats with white ribs and round lamps, the skylight and the glass wall on white posts, the round columns, the tiles
// with their yellow edge, the glass balustrades, the blue band with the name, the hall with its stair between two moving stairs, the
// ticket machines and boards, the pale paving with dark bands.
// Guesses: all colours, the exact places of columns, posts, stairs and machines (a metre or so), what the rooms north of the hall look
// like, the benches. A train every 6 minutes in the peak: Wikipedia, "SkyTrain (Vancouver)"; the last one leaves at 0:47 and the first
// at 5:02: TransLink timetable of 2023-01-02; the hours between are a guess. The cars are our own design, shorter than the real ones,
// without the operator's colours or marks.
import { FINISH } from '../../../src/world/site.js';
import { Track, Trains } from '../../../src/life/trains.js';
import { RailCars, layTrack } from '../../../src/world/railcar.js';
import { M, every, mix } from '../../../src/world/station.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

// Include the full guideway (y 187 to 998) when a phone loads only nearby models.
export const at = { x: 160, y: 593, radius: 410 };

const { concrete, dark, glass, glow, steel, yellow } = M;
const white = { c: '#e4e7e7', r: .45, m: .1 }, wood = { c: '#675139', r: .6, finish: FINISH.strips, run: Math.PI / 2 }, tile = { c: '#b9b1a6', r: .6, finish: FINISH.tiles }, metal = { c: '#c3c8c9', r: .5, m: .3 };
const band = { c: '#2a86bd', r: .4, glow: .1 }, ink = { c: '#f6f8f8', r: .5, glow: .25 }, frost = { c: '#c4d6d3' }, pale = { c: '#bdb8ae', r: .9, finish: FINISH.slabs }, strip = { c: '#67645f', r: .92 }, tread = { c: '#8b8984', r: .9 }, board = { c: '#e9ecec', r: .5, glow: .06 }, blue = { c: '#24578f', r: .5 }, seat = { c: '#9aa0a2', r: .45, m: .4 };

// the roof across the platform, [east, height] at y 256; it climbs 4.7 mm for every metre north
const WAVE = [[161.5, 14.01], [163.25, 13.96], [164.25, 13.86], [165.25, 13.65], [166.25, 13.51], [167.25, 13.64], [168.25, 13.85], [169.25, 13.95], [171.4, 13.99]], EAST = 174.95, LIP = 14.53, RISE = .0047;
const S0 = 230.2, S1 = 283, HALL = 2, FOOT = 247.4, HEAD = 261.4, NORTH = 282.7, EDGE = 162.72, PLAT = 166.5, WALL = 174.8;
const up = (y) => (y - 256) * RISE, floorAt = (y) => 9.9 + (y - 228) * .0048, wave = (x) => { const i = Math.max(0, WAVE.findIndex(([a], k) => k && x <= a) - 1), [a, z] = WAVE[i], [b, w] = WAVE[i + 1] || [EAST, LIP]; return mix(z, w, (x - a) / (b - a)); };
const block = (s, x0, x1, y0, y1, z0, z1, m) => s.box((x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, z1 - z0, m);
const ring = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export function build(s) { roof(s); platform(s); eastWall(s); hall(s); entrance(s); forecourt(s); line(s); }

function roof(s) {
  const T = .2, z = (h, y) => h + up(y);
  for (let i = 0; i < WAVE.length - 1; i++) { const [a, h] = WAVE[i], [b, k] = WAVE[i + 1];
    s.panel([a, S0, z(h, S0)], [b, S0, z(k, S0)], [b, S1, z(k, S1)], [a, S1, z(h, S1)], M.roof); s.panel([b, S0, z(k, S0) - T], [a, S0, z(h, S0) - T], [a, S1, z(h, S1) - T], [b, S1, z(k, S1) - T], wood);
    s.panel([a, S0 - .02, z(h, S0) - T - .1], [b, S0 - .02, z(k, S0) - T - .1], [b, S0 - .02, z(k, S0) + .03], [a, S0 - .02, z(h, S0) + .03], white); s.panel([b, S1 + .02, z(k, S1) - T - .1], [a, S1 + .02, z(h, S1) - T - .1], [a, S1 + .02, z(h, S1) + .03], [b, S1 + .02, z(k, S1) + .03], white); }
  s.panel([161.48, S1, z(14.04, S1)], [161.48, S1, z(13.71, S1)], [161.48, S0, z(13.71, S0)], [161.48, S0, z(14.04, S0)], white);
  for (const y of every(S0 + 2.9, S1 - 2.9, 2.93)) for (let i = 0; i < WAVE.length - 1; i++) { const [a, h] = WAVE[i], [b, k] = WAVE[i + 1]; s.rod([a, y, z(h, y) - T - .02], [b, y, z(k, y) - T - .02], .035, white, 4); }
  for (const y of every(S0 + 1.4, S1 - 1.4, 2.93)) for (const x of [168.9, 170.7]) { const h = z(wave(x), y) - T; s.rod([x, y, h - .2], [x, y, h], .1, metal, 6); s.rod([x, y, h - .215], [x, y, h - .2], .085, glow, 6); }
  // the skylight: glass on white ribs from the wood to the top of the east wall
  const [A, start] = WAVE.at(-1), skylight = (x) => mix(start, LIP, (x - A) / (EAST - A));
  s.panel([A, S0, z(start, S0)], [EAST, S0, z(LIP, S0)], [EAST, S1, z(LIP, S1)], [A, S1, z(start, S1)], frost, s.glass);
  for (const y of every(S0 + .06, S1 - .06, 2.93)) { s.slab([[A, y - .06, z(start - .06, y)], [EAST, y - .06, z(LIP - .06, y)], [EAST, y + .06, z(LIP - .06, y)], [A, y + .06, z(start - .06, y)]], .3, { top: white }); }
  for (const x of [172.6, 173.8]) s.rod([x, S0, z(skylight(x) - .1, S0)], [x, S1, z(skylight(x) - .1, S1)], .035, white, 4);
  s.slab([[EAST - .16, S0, z(LIP + .02, S0)], [EAST + .06, S0, z(LIP + .02, S0)], [EAST + .06, S1, z(LIP + .02, S1)], [EAST - .16, S1, z(LIP + .02, S1)]], .32, { top: white });
  // one row of round columns below the lowest line of the wave, and the beam with lights that hangs above the edge
  for (const y of every(S0 + 1, S1 - 2, 5.86)) { s.rod([166.1, y, floorAt(y)], [166.1, y, z(13.35, y)], .17, white, 12); s.rod([163.45, y, 12.1 + up(y)], [163.45, y, z(13.74, y)], .03, metal, 5); }
  s.slab([[163.2, 227.2, 12.12 + up(227)], [163.7, 227.2, 12.12 + up(227)], [163.7, S1, 12.12 + up(S1)], [163.2, S1, 12.12 + up(S1)]], .2, { top: metal }); s.rod([163.45, 227.2, 12.1 + up(227)], [163.45, 229.6, 13.72], .03, metal, 5);
  for (const y of every(S0 + 2, S1 - 2, 3.2)) block(s, 163.36, 163.54, y - .75, y + .75, 11.86 + up(y), 11.93 + up(y), glow);
}

// what one walks on at the height of the trains: the platform, the landing at the lift, and the floor that the stairs come up to
function platform(s) {
  const slab = (x0, x1, y0, y1) => { const q = ring(x0, x1, y0, y1).map(([x, y]) => [x, y, floorAt(y)]); s.slab(q, .5, { top: tile, edge: M.light, under: concrete }); s.floors.push({ poly: q.map(([x, y]) => [x, y]), z: floorAt(y1), slope: [0, .0048, 9.9 - 228 * .0048] }); };
  slab(EDGE, PLAT, 226.6, 240); slab(EDGE, WALL, 240, FOOT); slab(EDGE, 168.2, FOOT, HEAD); slab(EDGE, WALL, HEAD, NORTH);
  const lay = (x0, x1, m, lift) => s.panel([x0, 226.7, floorAt(226.7) + lift], [x1, 226.7, floorAt(226.7) + lift], [x1, NORTH, floorAt(NORTH) + lift], [x0, NORTH, floorAt(NORTH) + lift], m); lay(EDGE + .02, EDGE + .62, yellow, .012); lay(165.1, 165.4, dark, .008);
  // the concrete that carries it: a beam below, and heads on round columns
  s.slab([[163.3, 226.9, 9.35], [166, 226.9, 9.35], [166, NORTH, 9.6], [163.3, NORTH, 9.6]], .75, { top: concrete });
  for (const y of [227.9, 239.4, 250.6]) { const g = s.terrain.ground(164.4, y); block(s, 162.95, 166.3, y - .75, y + .75, 7.45, 8.7, concrete); s.rod([164.4, y, g - .3], [164.4, y, 7.5], .48, concrete, 18); s.solid(Array.from({ length: 6 }, (_, i) => [164.4 + .5 * Math.cos(i * 1.0472), y + .5 * Math.sin(i * 1.0472)]), 7.4); }
  // glass balustrades with a steel handrail
  const guard = (x0, y0, x1, y1) => { const z = (y) => floorAt(y), L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 1.5)); s.panel([x0, y0, z(y0) + .04], [x1, y1, z(y1) + .04], [x1, y1, z(y1) + 1.12], [x0, y0, z(y0) + 1.12], glass, s.glass); s.rod([x0, y0, z(y0) + 1.13], [x1, y1, z(y1) + 1.13], .022, steel, 5); s.rod([x0, y0, z(y0) + .92], [x1, y1, z(y1) + .92], .024, steel, 5); for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), y = mix(y0, y1, i / n); s.rod([x, y, z(y) - .1], [x, y, z(y) + 1.13], .018, steel, 4); } s.rails.push(x0, y0, x1, y1, z(y0) + 1.13, z(y0) - .5); };
  guard(EDGE + .1, 226.7, PLAT - .08, 226.7); guard(PLAT - .08, 226.7, PLAT - .08, 240.08); guard(PLAT - .08, 240.08, WALL - .2, 240.08); guard(168.28, FOOT, WALL - .2, FOOT); guard(168.28, FOOT, 168.28, HEAD - .3);
  const n0 = floorAt(NORTH); s.curtain([164.2, NORTH, n0], [WALL, NORTH, n0], [164.2, NORTH, n0 + 1.65], [WALL, NORTH, n0 + 1.65], { bay: 1.7, row: 9, glass, frame: white }); s.rails.push(162.8, NORTH, WALL, NORTH, n0 + 1.65, n0 - .5);
  for (const y of [236.3, 254, 265.8, 274.6]) { const z = floorAt(y); block(s, 167, 167.45, y - .9, y + .9, z + .42, z + .47, seat); for (const d of [-.7, .7]) block(s, 167.18, 167.27, y + d - .04, y + d + .04, z, z + .42, dark); }
  for (const y of [243.6, 268.7]) { const z = 12.32 + up(y); block(s, 164.2, 166, y - .09, y + .09, z, z + .38, dark); for (const e of [1, -1]) s.panel(...(e > 0 ? [[164.35, 0], [165.85, 0], [165.85, 1], [164.35, 1]] : [[165.85, 0], [164.35, 0], [164.35, 1], [165.85, 1]]).map(([x, k]) => [x, y - e * .1, z + .09 + k * .18]), { c: '#f0a23a', r: .3, glow: .4 }); for (const x of [164.4, 165.8]) s.rod([x, y, z + .36], [x, y, 13.6 + up(y)], .02, metal, 4); }
  for (const y of [234, 252, 270]) s.lamp(167.6, y, floorAt(y), 3.6, { reach: 14, glow: false });
}

// the tall glass wall on white posts; north of the hall the tower stands against it
function eastWall(s) {
  const n = Math.round((S1 - S0) / 2.93), P = Array.from({ length: n + 1 }, (_, i) => mix(S0 + .2, S1 - .2, i / n)), foot = (y) => y < HEAD ? HALL - .1 : floorAt(y), head = (y) => LIP - .32 + up(y);
  P.forEach((y) => block(s, WALL - .24, WALL + .06, y - .1, y + .1, foot(y), head(y), white));
  for (const [a, b] of [[P[0], HEAD], [HEAD, P[n]]]) { const z = a < HEAD ? HALL : floorAt(b); s.panel([WALL, a, z], [WALL, b, z], [WALL, b, head(b)], [WALL, a, head(a)], glass, s.glass); for (let h = z + 2.45; h < 13.6; h += 2.45) s.rod([WALL - .02, a, h], [WALL - .02, b, h], .04, white, 4); s.solid([[WALL, a], [WALL, b]], 14, false); }
  // the lift in its own glass box, and the low roof beside it
  const X = [174.95, 178.4], Y = [238.8, 246], g = Math.min(...Y.map((y) => s.terrain.ground(X[1], y))) - .2, c = [[X[0], Y[0]], [X[1], Y[0]], [X[1], Y[1]], [X[0], Y[1]]];
  for (let i = 0; i < 3; i++) s.curtain([...c[i], g], [...c[i + 1], g], [...c[i], 13.75], [...c[i + 1], 13.75], { bay: 1.8, row: 2.45, glass: frost, frame: white }); s.prism(c, 13.75, 13.98, white); s.solid(c, 13.98); block(s, 175.6, 177.7, 240.2, 242.4, g, 13, metal);
  s.prism([[174.95, 246.05], [180.55, 246.05], [180.7, 253.7], [174.95, 253.7]], g - .3, 5.15, { ...concrete, finish: FINISH.panels }, { solid: true, top: M.roof });
}

function hall(s) {
  const W = PLAT - .1; s.clear(ring(W, WALL, S0 - .5, HEAD)); s.ground(ring(W, WALL, S0 - .5, HEAD).map((q) => [...q, HALL]), tile); block(s, WALL - .05, WALL + .12, S0 - .5, HEAD, 1, HALL + .06, concrete);
  // towards the street: glass between grey posts on a low wall
  const foot = Math.min(...[232, 246, 260].map((y) => s.terrain.ground(W - .5, y))) - .4; block(s, W - .12, W + .12, S0 - .3, HEAD, foot, HALL + .3, concrete); s.curtain([W, HEAD, HALL + .3], [W, S0 - .3, HALL + .3], [W, HEAD, 8.6], [W, S0 - .3, 8.6], { bay: 3.4, row: 2, glass, frame: metal }); for (const y of every(S0 - .3, HEAD, 3.4)) block(s, W - .02, W + .16, y - .07, y + .07, HALL, 8.7, metal); s.solid([[W, S0 - .3], [W, HEAD]], 8.6, false);
  // the stair, with moving stairs on both sides
  const top = floorAt(HEAD), H = top - HALL, n = 47, go = (HEAD - FOOT) / n, x0 = 170.05, x1 = 172.45; for (let i = 0; i < n; i++) { const y = FOOT + i * go, z = HALL + (i + 1) * H / n; s.panel([x0, y, z - H / n], [x1, y, z - H / n], [x1, y, z], [x0, y, z], metal); s.panel([x0, y, z], [x1, y, z], [x1, y + go, z], [x0, y + go, z], tread); }
  s.panel([x1, FOOT, HALL - .1], [x0, FOOT, HALL - .1], [x0, HEAD, top - .5], [x1, HEAD, top - .5], metal);
  for (const [a, b] of [[168.55, 169.85], [172.65, 173.95]]) moving(s, a, b, top);
  for (const x of [x0 + .05, x1 - .05]) { s.rod([x, FOOT, HALL + .95], [x, HEAD, top + .95], .025, steel, 5); for (const t of [0, .25, .5, .75, 1]) { const y = mix(FOOT, HEAD, t), z = mix(HALL, top, t); s.rod([x, y, z], [x, y, z + .95], .02, steel, 4); } }
  s.floors.push({ poly: ring(168.5, 174, FOOT, HEAD), z: top, slope: [0, H / (HEAD - FOOT), HALL - FOOT * H / (HEAD - FOOT)] }); for (const x of [168.5, 174]) s.rails.push(x, FOOT, x, HEAD, top + 1, HALL);
  block(s, 170.1, 172.4, FOOT + 6, FOOT + 6.5, HALL - .1, HALL + 2.9, concrete);
  // blue bands across the hall, machines at the east wall, boards at the west one
  block(s, W + .2, WALL - .3, 243.4, 243.52, HALL + 3, HALL + 3.45, { ...blue, glow: .08 }); for (const x of [168.6, 172.6]) s.rod([x, 243.46, HALL + 3.4], [x, 243.46, 9.4], .03, metal, 4);
  for (let i = 0; i < 5; i++) { const y = 232.6 + i * 1.45; block(s, 173.75, 174.45, y - .5, y + .5, HALL, HALL + 1.95, metal); block(s, 173.71, 173.76, y - .4, y + .4, HALL + .85, HALL + 1.65, blue); block(s, 173.69, 173.72, y - .3, y + .02, HALL + 1.15, HALL + 1.5, { c: '#9fc4d8', r: .2, glow: .3 }); }
  for (let i = 0; i < 4; i++) { const y = 233.2 + i * 1.75; block(s, W + .72, W + .8, y - .62, y + .62, HALL + .75, HALL + 2.05, board); block(s, W + .8, W + .82, y - .62, y + .62, HALL + 1.88, HALL + 2.05, blue); for (const d of [-.5, .5]) block(s, W + .73, W + .79, y + d - .03, y + d + .03, HALL, HALL + .75, white); }
  for (const y of [234, 239, 244.5]) for (const x of [168.6, 172]) if (y > 240) block(s, x - .6, x + .6, y - .08, y + .08, 9.28, 9.34, glow);
  s.lamp(170.6, 236, HALL, 4, { reach: 15, glow: false }); s.lamp(170.6, 245, HALL, 4, { reach: 13, glow: false });
  // closed rooms with the power supply below the north half of the platform
  const g = Math.min(...[262, 272, 282].map((y) => s.terrain.ground(163.4, y))) - .4; s.prism(ring(163.1, WALL, HEAD, NORTH), g, 8.75, { ...concrete, finish: FINISH.formwork }, { solid: true });
  for (const y of [266, 272.6]) { block(s, 163.06, 163.12, y - 1, y + 1, g + .4, g + 2.8, { c: '#7d8588', r: .55, m: .2 }); for (let i = 0; i < 8; i++) block(s, 163.03, 163.07, y + 2 - .1, y + 4.2, g + 3.6 + i * .22, g + 3.7 + i * .22, dark); }
}

// moving stairs: treads, dark sides with a rubber handrail, and level ends
function moving(s, a, b, top) {
  const z0 = HALL + .02, z1 = top + .02, line = [[FOOT - 1.6, z0], [FOOT, z0], [HEAD, z1], [HEAD + 1.4, z1]];
  for (let i = 0; i < 3; i++) { const [p, h] = line[i], [q, k] = line[i + 1]; s.panel([a, p, h + .01], [b, p, h + .01], [b, q, k + .01], [a, q, k + .01], dark); if (i === 1) s.panel([b, p, h - .5], [a, p, h - .5], [a, q, k - .7], [b, q, k - .7], metal);
    for (const x of [a, b]) { const lo = i === 1 ? .6 : 0; s.slab([[x - .06, p, h + .3], [x + .06, p, h + .3], [x + .06, q, k + .3], [x - .06, q, k + .3]], .3 + lo, { top: metal }); s.panel([x, p, h + .3], [x, q, k + .3], [x, q, k + .9], [x, p, h + .9], M.clear, s.glass); s.rod([x, p, h + .93], [x, q, k + .93], .045, dark, 6); } }
  for (let i = 1; i < 40; i++) { const y = mix(FOOT, HEAD, i / 40), z = mix(z0, z1, i / 40); block(s, a + .12, b - .12, y - .02, y + .02, z - .06, z + .1, seat); }
}

function entrance(s) {
  const y = S0 - .45, z = 5.55; block(s, 166.28, 166.52, y - .12, y + .12, HALL - .3, 9.4, white); block(s, WALL - .32, WALL + .1, y - .12, S0 + .28, HALL - .3, LIP + up(y) - .1, white); block(s, WALL - .75, WALL - .42, y - .1, y + .1, HALL - .3, z, white);
  block(s, 166.5, WALL - .3, y - .1, y + .55, z - .42, z, metal); for (let i = 0; i < 3; i++) block(s, 166.5, WALL - .3, y - .13, y - .1, z - .38 + i * .13, z - .3 + i * .13, dark); block(s, 166.5, WALL - .3, y - .15, y + .1, z - .5, z - .43, yellow);
  block(s, 166.5, WALL - .3, y - .16, y + .1, z, z + .55, band); const t = 'RICHMOND - BRIGHOUSE', h = .24, w = textWidth(t, h); letters({ quad: (a, b, c, d, m) => s.panel(a, b, c, d, m) }, (u, v, d) => [170.6 - w / 2 + u, y - .165 - d, z + .19 + v], t, 0, 0, h, .004, ink);
  s.panel([166.5, y, z + .57], [WALL - .3, y, z + .57], [WALL - .3, y, z + 1.4], [166.5, y, z + 1.4], glass, s.glass); s.rod([166.5, y, z + 1.42], [WALL - .3, y, z + 1.42], .03, steel, 5); for (const x of every(166.5, WALL - .3, 2)) s.rod([x, y, z + .5], [x, y, z + 1.42], .02, steel, 4);
  s.lamp(170.6, y - 1, HALL, 3.4, { reach: 14, glow: false });
}

// pale paving with dark bands, from the sidewalk to the tower
function forecourt(s) {
  const X = [165.2, 178.6], edge = [214.6]; while (edge.at(-1) < 228) edge.push(edge.at(-1) + (edge.length % 2 ? 1.75 : .55)); edge.push(S0 - .5);
  s.clear(ring(...X, edge[0], S0 - .5));
  // it rises gently to the floor of the hall, so that nobody meets a step at the entrance, and ends beside it at the height of the ground
  const across = [X[0], PLAT - .1, WALL, X[1]], from = 224.8, h = (x, y) => { const g = s.height([x, y]); return x === X[0] || x === X[1] || y < from ? g : mix(g, HALL, (y - from) / (edge.at(-1) - from)); };
  for (let i = 0; i < edge.length - 1; i++) for (let k = 0; k < 3; k++) s.ground([[across[k], edge[i]], [across[k + 1], edge[i]], [across[k + 1], edge[i + 1]], [across[k], edge[i + 1]]].map(([x, y]) => [x, y, h(x, y)]), i % 2 ? strip : pale);
  const y = edge.at(-1); for (const k of [0, 2]) { const [a, b] = [across[k], across[k + 1]]; s.panel([b, y, 1], [a, y, 1], [a, y, h(a, y)], [b, y, h(b, y)], concrete); s.panel([a, y, 1], [b, y, 1], [b, y, h(b, y)], [a, y, h(a, y)], concrete); }
}

// --- the track and its trains ----------------------------------------------------------------------------------------
// One track from the end south of the station; north of y 754 there is one for each direction.
const ONE = [[160.6, 187.1], [160.9, 228.3], [161.1, 254.7], [161.6, 319.6], [162.1, 555.3], [161.5, 578], [159.2, 610.1], [155.9, 677], [152.6, 711.9], [151.1, 754.1]], OUT = [[153.9, 774.9], [155.6, 791.8], [155.4, 866.2], [155.7, 933.6], [155.8, 987.4], [155.9, 998]], IN = [[150.6, 852.7], [150.3, 891.5], [150.3, 998]];
//             0    1  2  3  4  5    6    7    8    9    10   11   12   13   14   15   16   17   18   19   20   21   22   23
const EVERY = [900, 0, 0, 0, 0, 600, 420, 360, 360, 360, 420, 420, 420, 420, 420, 360, 360, 360, 420, 480, 600, 600, 720, 900], STEP = 3;

// points every 3 m along a line, with the rail 36 cm above the deck of the map, smoothed over a few metres
function rails(s, pts) {
  const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const n = Math.floor(D.at(-1) / STEP), out = [];
  for (let k = 0, i = 0; k <= n; k++) { const d = k * STEP; while (i < D.length - 2 && D[i + 1] < d) i++; const t = (d - D[i]) / (D[i + 1] - D[i]), x = mix(pts[i][0], pts[i + 1][0], t), y = mix(pts[i][1], pts[i + 1][1], t), z = s.terrain.deck(x, y); out.push([x, y, z ?? out.at(-1)?.[2] ?? 8.65, z === null]); }
  return out.map((q, k) => { let z = 0, w = 0; for (let j = Math.max(0, k - 5); j <= Math.min(n, k + 5); j++) { const g = 6 - Math.abs(j - k); z += out[j][2] * g; w += g; } return [q[0], q[1], z / w + .36, q[3]]; });
}
function line(s) {
  const away = rails(s, [...ONE, ...OUT]), home = rails(s, [...ONE, ...IN]), fork = home.findIndex(([, y]) => y > 752); layTrack(s, away, { power: -1 }); layTrack(s, home.slice(fork), { power: -1 });
  // the end of the line: a yellow buffer, and a handrail along the outer edge
  const [bx, by, bz] = away[1]; for (const d of [-.75, .75]) { s.rod([bx + d, by + 1.6, bz], [bx + d, by, bz + 1.05], .07, yellow, 6); s.rod([bx + d, by - 1.4, bz], [bx + d, by, bz + 1.05], .07, yellow, 6); } block(s, bx - 1.1, bx + 1.1, by - .1, by + .16, bz + .75, bz + 1.1, yellow);
  const edge = away.filter(([, y], i) => y < 330 && i % 4 === 0).map(([, y, z]) => [158.75, y, z - .36 + .85]); for (let i = 0; i < edge.length - 1; i++) { const [a, b] = [edge[i], edge[i + 1]]; for (const h of [.35, .7, 1.05]) s.rod([a[0], a[1], a[2] + h], [b[0], b[1], b[2] + h], .03, white, 5); for (const t of [0, .2, .4, .6, .8]) { const p = a.map((v, k) => mix(v, b[k], t)); s.rod([p[0], p[1], p[2] - .1], [p[0], p[1], p[2] + 1.05], .035, white, 4); } }
  const flat = (r) => r.flatMap(([x, y, z]) => [x, y, z]), stop = 258 - 187.1, back = [...home].reverse(), L = (home.length - 1) * STEP;
  const tracks = [new Track({ parts: [{ from: 0, step: STEP, p: flat(back) }], length: L, stops: [['Richmond-Brighouse', L - stop]] }), new Track({ parts: [{ from: 0, step: STEP, p: flat(away) }], length: (away.length - 1) * STEP, stops: [['Richmond-Brighouse', stop]], out: true })];
  const cars = new RailCars(s, new Trains(tracks, { every: EVERY, kinds: [2], then: [1, -1] }), 12); s.moving.push((dt, w) => cars.update(dt, w));
}
