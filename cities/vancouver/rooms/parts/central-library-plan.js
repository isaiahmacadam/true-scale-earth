// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The plan of the Central Library, shared by its outside (models/central-library.js) and its inside (rooms/central-library.js).
// Measured: the ellipse of the outer wall, fitted to the OpenStreetMap outline, the square block and the heights of the outer storeys
// (2016 federal laser scan), and with them where the block ends towards Homer Street, how high every part of its two top floors reaches, where the
// garden on level 9 lies, and the skylight and the lift tower on the roof. From photos: the light well with bridges over it.
// Estimated: how deep the galleries are, and where exactly the bridges lie.
// 3D made with: Claude Opus 5.6
export const FLOOR = 27.02;                                 // the passage and level 2: the paving at both ends of the passage in the laser scan
export const LEVELS = [FLOOR, 31.85, 36.5, 41.15, 45.8, 50.45, 55.3];      // levels 2 to 8. The upper ones are the floor lines that the glass wall shows
const { cos, sin, hypot, min, max } = Math;

// the outer wall
const C = [387.71, -542.01], A = 47.13, B = 34.31, TURN = .78;
export const oval = (p, d = 0) => { const c = cos(p), s = sin(p), nx = c * B, ny = s * A, l = hypot(nx, ny), u = A * c + nx / l * d, v = B * s + ny / l * d; return [C[0] + u * cos(TURN) - v * sin(TURN), C[1] + u * sin(TURN) + v * cos(TURN)]; };
// evenly spaced angles along the ring, which is open towards the passage
export const EVEN = (n, a = -.71, b = 3.9) => { const m = 900, l = [0], far = (p, q) => hypot(q[0] - p[0], q[1] - p[1]); for (let i = 1; i <= m; i++) l.push(l[i - 1] + far(oval(a + (b - a) * (i - 1) / m), oval(a + (b - a) * i / m))); let k = 0; return Array.from({ length: n + 1 }, (_, i) => { const w = l[m] * i / n; while (k < m && l[k + 1] < w) k++; return a + (b - a) * min(1, (k + (w - l[k]) / max(1e-6, l[k + 1] - l[k])) / m); }); };
export const RING = EVEN(28);

// The ground along the outer wall at every joint of its bays, measured in the same laser scan. The columns stand on it, and the windows of the
// lowest storey reach down to it or to the floor inside
export const FOOT = [26.9, 26.9, 27.1, 27.2, 27.4, 27.5, 27.7, 27.8, 27.9, 27.9, 27.9, 27.6, 27.3, 27, 26.8, 26.5, 26.3, 26.1, 25.9, 25.8, 25.6, 25.6, 25.6, 25.7, 25.9, 26.1, 26.4, 26.8, 27];
export const sill = (i) => max(FLOOR + .06, max(FOOT[i], FOOT[i + 1]) + .3);

// The library's own measures: u along the glass wall to the passage, from the Robson end to the Georgia end, v from that wall towards Homer Street
export const GLASS = [[381.6, -578.6], [425, -535.4]], LONG = hypot(43.4, 43.2), TURNED = Math.atan2(43.2, 43.4), DEEP = 35.7;
const T = [43.4 / LONG, 43.2 / LONG];
export const spot = (u, v) => [GLASS[0][0] + u * T[0] - v * T[1], GLASS[0][1] + u * T[1] + v * T[0]];
export const own = (x, y) => { const a = x - GLASS[0][0], b = y - GLASS[0][1]; return [a * T[0] + b * T[1], b * T[0] - a * T[1]]; };

// The light well runs from the block to the inner side of the galleries, which are GALLERY deep, measured from the outer face of the wall
// The block is WIDE there between DEPTH and WEST, where the scan shows its roof, and ends at SIDE beside that
export const GALLERY = 5.4, SIDE = 36.1, ENDS = [3, 57.5], WEST = 44.5, WIDE = [7, 53];
const edge = Array.from({ length: 241 }, (_, i) => own(...oval(.3 + i / 240 * 2.6, -GALLERY)));
export const rim = (u) => { for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i], edge[i - 1]]; if (u >= a[0] && u <= b[0]) return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); } return SIDE; };
// a piece of the well between two places along it, as an outline in u and v
const brim = (a, b) => { const n = Math.ceil((b - a) / 2.5); return Array.from({ length: n + 1 }, (_, i) => { const u = b + (a - b) * i / n; return [u, rim(u)]; }); };
export const well = (a = ENDS[0], b = ENDS[1]) => { const [w0, w1] = WIDE, low = [[a, a >= w0 && a <= w1 ? WEST : SIDE]]; if (a < w0 && b > w0) low.push([w0, SIDE], [w0, WEST]); if (a < w1 && b > w1) low.push([w1, WEST], [w1, SIDE]); low.push([b, b >= w0 && b <= w1 ? WEST : SIDE]); return [...low, ...brim(a, b)]; };

// The two top floors: level 8 (the last of LEVELS), and level 9 with the garden on its passage side. GARDEN is the height of both its floors,
// CROWN the roof. Outlines in u and v, counter-clockwise: the block on level 8, the U-shaped block on level 9, the garden that it holds, and the
// low roof on the Homer Street side
export const GARDEN = 59.25, CROWN = 63.5, NEAR = .4, FAR = 61.2, MAPLES = [1.6, 8.5, 17, 26, 34, 43, 51, 59.8];
export const EIGHT = [[0, NEAR], [FAR, NEAR], [FAR, 36], [WIDE[1], 36], [WIDE[1], WEST], [WIDE[0], WEST], [WIDE[0], 36], [0, 36]];
export const NINE = [[0, 7.5], [10, 7.5], [10, 15], [50, 15], [50, 7.5], [FAR, 7.5], [FAR, 36], [0, 36]];
export const YARD = [[0, NEAR], [FAR, NEAR], [FAR, 7.5], [50, 7.5], [50, 15], [10, 15], [10, 7.5], [0, 7.5]], SHELF = [[WIDE[0], 36], [WIDE[1], 36], [WIDE[1], WEST], [WIDE[0], WEST]];
// The floors of all storeys, and the top of the uppermost. level: on which of them somebody is, or -1 outside. Up on the roof one is outside again
export const STOREYS = [...LEVELS, GARDEN, 63.3];
export const level = (u, v, z) => { if (v < -22 || v > 56 || u < -17 || u > 78 || z < FLOOR - .5 || z > STOREYS[8] - .5) return -1; for (let k = 7; k >= 0; k--) if (z > STOREYS[k] - 1) return v < -.2 ? (u > -5 && u < 66 && !k ? 0 : -1) : k; return -1; };
// the block and the light well together: where the roof of the galleries ends
export const OPEN = [[0, NEAR], [FAR, NEAR], [FAR, 36], [ENDS[1], SIDE], ...brim(...ENDS), [ENDS[0], SIDE], [0, 36]];
// the lifts, a shaft beside the escalators, the opening from level 8 to level 9 with its stair, and the skylights above
export const CORE = [51.4, 10.1, 60, 16.3], SHAFT = [19.5, 20.2, 25.7, 26], ATRIUM = [26.2, 19.95, 41.2, 26.55], SKY = [[9.5, 20.2, 19.2, 26], [26.2, 20.2, 51, 26]];
// every wall of the two floors as [from, to, number of bays, bays with a door in them, glass from floor to ceiling]
const wallsOf = (poly, spec) => poly.map((p, i) => [p, poly[(i + 1) % poly.length], ...spec[i]]);
export const FRONTS = [wallsOf(EIGHT, [[15, [], 0], [9, [4], 0], [2, [], 0], [2, [], 0], [11, [], 0], [2, [], 0], [2, [], 0], [9, [4], 0]]), wallsOf(NINE, [[3, [], 1], [2, [], 1], [10, [3, 7], 1], [2, [], 1], [3, [], 1], [7, [], 0], [15, [], 0], [7, [], 0]])];
// the openings of one wall, l metres long: [from, sill, to, head, is it a door], heights above the floor
export const openings = ([, , n, doors, glass], l) => Array.from({ length: n }, (_, i) => { const w = l / n, e = glass ? .09 : .45, door = doors.includes(i); return [i * w + e, door || glass ? .02 : .35, i * w + w - e, 3.25, door]; });

// The passage: from the glass wall to a thin curved wall, an arc round HUB. Measured in the 2016 laser scan: its inner face stands at IN, its
// outer face at OUT, the glass roof between it and the library lies at ROOF, and the floor at both ends at FLOOR. Its bays are counted from the
// free end at Robson Street; the roofed part goes from bay FIRST to the last
export const HUB = [363.37, -516.85], IN = 74, OUT = 77.86, BAYS = 19, FIRST = 7, ROOF = 55.25;
export const bend = (i) => -107.7 + i / BAYS * 90.2, arc = (r, i) => { const a = bend(i) * Math.PI / 180; return [HUB[0] + r * cos(a), HUB[1] + r * sin(a)]; };
// what closes the passage at both ends, from the library to the curved wall
export const PORTALS = [[[379.3, -583.3], arc(IN, FIRST)], [arc(IN, BAYS), [429.2, -532.7]]];
