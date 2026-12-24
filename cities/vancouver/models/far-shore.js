// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stands along the North Shore between Lonsdale and the Second Narrows and is no plain building: two bridges, floating docks,
// loading arms and conveyors of the grain, coal and potash terminals, ships at their berths. Seen from 200 m and more.
// Places, lengths and heights are read off the federal laser scan (the 1 m height map, see across.json). Guesses: all colours, the
// steel below the road of the high bridge, how many piers stand north of the water, the look of the arms. No company names.
// 3D made with: Claude Opus 5.6
const steel = { c: '#7c8783', r: .7, m: .2 }, rust = { c: '#4d4742', r: .8, m: .2 }, concrete = { c: '#a5a29a', r: .9 }, road = { c: '#55565a', r: .9 }, wall = { c: '#bfc2bf', r: .7 }, blue = { c: '#33597c', r: .6 }, yellow = { c: '#c2922f', r: .6 }, floor = { c: '#5d5a55', r: .9 }, pale = { c: '#c9cbc7', r: .6 }, lit = { c: '#ffd9a0', r: .5, glow: 1.6 }, red = { c: '#a03028', r: .5, glow: 1.6 };
const lerp = (list, v) => { let i = 0; while (i < list.length - 2 && v < list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]], t = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0]))); return a.slice(1).map((q, k) => q + (b[k + 1] - q) * t); };

// ships: kind, middle of the ship, where its bow points in degrees from east, how high it floats, colour of the hull
export const SHIPS = [['supra', 4010, 2222, 184, 5, '#1f3a5c'], ['supra', 4555, 2222, 201, 7, '#7a2a24'], ['panamax', 4796, 2146, 335, 9, '#22262a'], ['handy', 5290, 2090, 40, 4, '#2d5a4a'], ['handy', 6407, 1398, 352, 6, '#27405e']];

// conveyors in the air: from x, y, height to x, y, height
const BELTS = [[4640, 2398, 30, 4655, 2310, 28], [4655, 2310, 28, 4462, 2226, 27], [3916, 2230, 18, 4092, 2246, 20], [4012, 2262, 24, 4014, 2240, 19], [4070, 2268, 26, 4084, 2246, 20], [5140, 2238, 22, 5188, 2174, 26], [5062, 2160, 22, 5140, 2236, 22], [5000, 2130, 14, 5062, 2160, 21], [5120, 2176, 16, 5146, 2056, 20], [5366, 2306, 24, 5400, 2242, 14], [5386, 2310, 18, 5434, 2282, 16], [4842, 2222, 22, 4930, 2266, 12], [5430, 2164, 34, 5545, 2134, 48], [4838, 2202, 13, 4876, 2188, 13]];
// arms that load ships: foot x, y, tip x, y, height of the arm
const ARMS = [[5062, 2160, 5094, 2036, 18], [5000, 2130, 5012, 2072, 18], [5276, 2176, 5332, 2106, 22], [4795, 2224, 4806, 2160, 15], [4876, 2188, 4834, 2156, 15], [3966, 2236, 3950, 2214, 24], [4048, 2240, 4058, 2216, 24], [4520, 2252, 4512, 2224, 30], [4590, 2282, 4584, 2250, 30]];
// machines that pile up coal and take it away again: middle, half the length of the boom, direction in degrees
const STACKERS = [[4960, 2300, 46, -10], [5141, 2385, 36, 88]];
// jib cranes of the shipyard: x, y, height, direction of the boom, its length
const CRANES = [[3141, 2490, 34, 57, 42], [3222, 2493, 34, 57, 34], [2992, 2805, 26, 75, 30]];
// walls of the floating docks: from x, y to x, y, half the thickness, height above the sea
const DOCKS = [[3066, 2352, 3180, 2524, 2.4, 14], [3110, 2322, 3230, 2505, 2.4, 14], [3042, 2440, 3062, 2470, 2.4, 9], [3094, 2517, 3114, 2546, 2.4, 9], [3078, 2420, 3096, 2448, 4, 12], [3128, 2495, 3148, 2524, 4, 12]];
const FLOATS = [[3148, 2424, 200, 48, 57], [3096, 2482, 128, 58, 57]];      // their floors: middle, length, width, direction
const HULLS = [[3158, 2436, 122, 26, 57, 9, '#7d8688'], [3099, 2487, 78, 24, 57, 6, '#8b3a30'], [2857, 2736, 84, 13, 60, 6, '#8d9396']];      // what lies in the docks and at the pier

export function build(k, { ship, sea, mount }) {
  const at = (s, x, y, z, w, h, d, a = 0) => k.box(w, h, d, s, x, z + h / 2, -y, 0, a), D = Math.PI / 180;
  const beam = (s, [x0, y0, z0], [x1, y1, z1], h, w) => { const l = Math.hypot(x1 - x0, y1 - y0), all = Math.hypot(l, z1 - z0); k.box(all, h, w, s, (x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2, 0, Math.atan2(y1 - y0, x1 - x0), Math.atan2(z1 - z0, l)); };

  // the high road bridge: y, x of its middle line, height of the road; the deck lies on top of its steel all the way
  const line = [[2060, 6874, 18], [1980, 6877, 22], [1700, 6881, 36], [1424, 6887, 50], [1278, 6889, 57], [1140, 6891, 62], [1060, 6893, 62], [945, 6895, 58.5], [850, 6895, 53]], mid = (y, off = 0, down = 0) => { const [x, z] = lerp(line, y); return [x + off, y, z - down]; };
  for (let i = 0; i < line.length - 1; i++) { const a = line[i][0], b = line[i + 1][0]; beam(road, mid(a, 0, .6), mid(b, 0, .6), 1.2, 24); for (const s of [-1, 1]) beam(concrete, mid(a, s * 12, -.5), mid(b, s * 12, -.5), 1.2, .5); if (b >= 1424) for (const s of [-1, 1]) beam(steel, mid(a, s * 7, 2.7), mid(b, s * 7, 2.7), 3.4, 1); }
  const deep = [[1424, 11], [1351, 12], [1278, 27], [1190, 13], [1111, 9.5], [1033, 13], [945, 27], [896, 15], [850, 11]], posts = Array.from({ length: 35 }, (_, i) => 1424 - i * 16.88);
  for (const s of [-9, 9]) for (let i = 0; i < 34; i++) { const [a, b] = [posts[i], posts[i + 1]], [da] = lerp(deep, a), [db] = lerp(deep, b); beam(steel, mid(a, s, da), mid(b, s, db), 1.3, 1.1); beam(steel, mid(a, s, 2), mid(b, s, 2), 1.3, 1.1); beam(steel, mid(b, s, 1.5), mid(b, s, db), .8, .8); beam(steel, i % 2 ? mid(a, s, 1.5) : mid(a, s, da), i % 2 ? mid(b, s, db) : mid(b, s, 1.5), .8, .8); }
  for (let i = 0; i < 35; i += 1) { const [d] = lerp(deep, posts[i]); beam(steel, mid(posts[i], -9, d), mid(posts[i], 9, d), .8, .8); }
  for (const y of [1960, 1872, 1782, 1692, 1602, 1512, 1424, 1278, 945]) { const big = y < 1300, [x, , z] = mid(y, 0, y > 1424 ? 4.4 : lerp(deep, y)[0]); for (const s of [-9, 9]) at(concrete, x + s, y, sea - 2, big ? 7 : 4, z - sea + 2, big ? 6 : 3); at(concrete, x, y, z - 3, 22, 3, big ? 6 : 3.4); if (y <= 1424) at(concrete, x, y, sea - 3, big ? 36 : 30, 6.5, big ? 16 : 9); }
  for (let y = 2040; y > 860; y -= 42) for (const s of [-11.6, 11.6]) { const [x, , z] = mid(y, s); at(steel, x, y, z, .3, 9, .3); at(lit, x - Math.sign(s), y, z + 9, 1.2, .35, .6); }

  // the railway beside it, with a middle part that is lifted for ships between two towers; the scan saw it up
  const rail = [[1564, 7031], [1424, 7028], [1193, 7022], [1040, 7018], [905, 7014]], way = (y, off = 0, z = 0) => [lerp(rail, y)[0] + off, y, z], truss = (from, to, n, low, high) => { for (const s of [-3.4, 3.4]) for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; beam(rust, way(a, s, low), way(b, s, low), 1, .8); if (i && i < n - 1) beam(rust, way(a, s, high), way(b, s, high), 1, .8); beam(rust, way(a, s, i % 2 ? high : low), way(b, s, i % 2 ? low : high), .7, .6); } beam(rust, way(from, 0, low + .3), way(to, 0, low + .3), .5, 6); };
  for (const [a, b] of [[1560, 1503], [1503, 1425], [1425, 1348], [1348, 1270], [1270, 1200], [1033, 963], [963, 905]]) truss(a, b, 6, 14.5, 25); truss(1190, 1044, 12, 57, 68.5);
  for (const y of [1503, 1425, 1348, 1270, 1194, 1040, 963]) { const tower = y === 1194 || y === 1040, [x] = way(y); at(concrete, x, y, sea - 3, tower ? 24 : 13, tower ? 9 : 16.5, tower ? 13 : 4.5); }
  for (const y of [1194, 1040]) { const [x] = way(y); for (const s of [-5, 5]) for (const t of [-5, 5]) at(rust, x + s, y + t, 6, 1.2, 66, 1.2); for (let z = 14; z < 70; z += 9.5) for (const s of [-5, 5]) { beam(rust, [x + s, y - 5, z], [x + s, y + 5, z + 9], .6, .6); beam(rust, [x - 5, y + s, z], [x + 5, y + s, z], .7, .7); } at(rust, x, y, 71, 13, 3, 13); at(red, x, y, 74, .8, 1.2, .8); at(yellow, x, y, 28, 5, 9, 3); }

  for (const [x0, y0, z0, x1, y1, z1] of BELTS) { beam(pale, [x0, y0, z0], [x1, y1, z1], 3.2, 3.4); const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(l / 34)); for (let i = 0; i <= n; i++) { const t = i / n, z = z0 + (z1 - z0) * t; at(steel, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, sea - 1, 1.6, z - sea, 1.6); } }
  for (const [x0, y0, x1, y1, z] of ARMS) { beam(yellow, [x0, y0, z], [x1, y1, z + 2], 2.4, 2.6); const m = [(x0 + x1) / 2, (y0 + y1) / 2]; at(steel, ...m, 1, 5, z + 9, 5, Math.atan2(y1 - y0, x1 - x0)); beam(steel, [...m, z + 11], [x1, y1, z + 2], .5, .5); beam(steel, [...m, z + 11], [x0, y0, z], .5, .5); at(pale, x1, y1, z - 7, 2, 9, 2); }
  for (const [x, y, r, a] of STACKERS) { const c = Math.cos(a * D), s = Math.sin(a * D); beam(yellow, [x - c * r * .4, y - s * r * .4, 17], [x + c * r, y + s * r, 14], 2.2, 2.6); at(yellow, x, y, 4, 9, 11, 9, a * D); at(steel, x, y, 15, 2, 14, 2); beam(steel, [x, y, 28], [x + c * r * .85, y + s * r * .85, 15], .5, .5); beam(steel, [x, y, 28], [x - c * r * .4, y - s * r * .4, 18], .5, .5); at(concrete, x - c * r * .4, y - s * r * .4, 14, 5, 4, 5, a * D); }
  for (const [x, y, h, a, l] of CRANES) { const c = Math.cos(a * D), s = Math.sin(a * D); for (const u of [-3, 3]) for (const v of [-3, 3]) at(blue, x + u, y + v, 3, .9, h * .5, .9); at(blue, x, y, 3 + h * .5, 7, 5, 6, a * D); beam(blue, [x, y, h * .62], [x - c * l * .8, y - s * l * .8, h], 1.4, 1.6); at(blue, x + c * 3, y + s * 3, h * .5, 1.4, h * .45, 1.4); beam(steel, [x + c * 3, y + s * 3, h * .95], [x - c * l * .8, y - s * l * .8, h], .4, .4); }
  for (const [x0, y0, x1, y1, t, z] of DOCKS) { beam(blue, [x0, y0, z / 2 - 1], [x1, y1, z / 2 - 1], z + 2, t * 2); beam(pale, [x0, y0, z + .2], [x1, y1, z + .2], .5, t * 2 + 1); }
  for (const [x, y, l, w, a] of FLOATS) at(floor, x, y, sea - 2, l, 3.2, w, a * D);
  for (const [x, y, l, w, a, z, c] of HULLS) { const u = Math.cos(a * D), v = Math.sin(a * D), m = { c, r: .6 }; at(m, x - u * l * .06, y - v * l * .06, 1, l * .8, z - 1, w, a * D); k.cyl(w / 2, w / 2, z - 1, 3, m, x + u * l * .36, (z + 1) / 2, -(y + v * l * .36), 0, a * D + Math.PI / 2); at(wall, x - u * l * .22, y - v * l * .22, z, l * .22, 7, w * .7, a * D); at(steel, x - u * l * .2, y - v * l * .2, z + 7, 1, 9, 1); }
  // the ferry's own berths: three long roofs over floating walkways beside the quay
  for (const [x0, y0, x1, y1] of [[2680, 2790, 2712, 2832], [2700, 2765, 2746, 2818], [2730, 2757, 2762, 2800]]) { beam(floor, [x0, y0, sea + .3], [x1, y1, sea + .3], 1.4, 10); beam(pale, [x0, y0, 6.6], [x1, y1, 6.6], .6, 11); for (const s of [.08, .36, .64, .92]) at(steel, x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, 1, .6, 5.4, 8, Math.atan2(y1 - y0, x1 - x0)); beam(lit, [x0, y0, 6], [x1, y1, 6], .2, .5); }
  for (const [kind, x, y, a, up, paint] of SHIPS) mount(ship(kind, true), x, sea + up, -y, a * D, paint);
}
