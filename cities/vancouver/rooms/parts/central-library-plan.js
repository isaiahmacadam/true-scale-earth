// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The plan of the Central Library, shared by its outside (models/central-library.js) and its inside (rooms/central-library.js).
// Measured: the ellipse of the outer wall, fitted to the OpenStreetMap outline, the square block and the heights of the outer storeys
// (2016 federal laser scan). From photos: the light well between the shelves and the reading galleries, with bridges over it.
// Estimated: how wide the well and the galleries are, and where exactly the bridges lie.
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
export const GALLERY = 5.4, SIDE = 36.1, ENDS = [3, 57.5];
const edge = Array.from({ length: 241 }, (_, i) => own(...oval(.3 + i / 240 * 2.6, -GALLERY)));
export const rim = (u) => { for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i], edge[i - 1]]; if (u >= a[0] && u <= b[0]) return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); } return SIDE; };
// a piece of the well between two places along it, as an outline in u and v
export const well = (a = ENDS[0], b = ENDS[1]) => { const n = Math.ceil((b - a) / 2.5); return [[a, SIDE], [b, SIDE], ...Array.from({ length: n + 1 }, (_, i) => { const u = b + (a - b) * i / n; return [u, rim(u)]; })]; };

// The passage: from the glass wall to a thin curved wall, an arc round HUB. Measured in the 2016 laser scan: its inner face stands at IN, its
// outer face at OUT, the glass roof between it and the library lies at ROOF, and the floor at both ends at FLOOR. Its bays are counted from the
// free end at Robson Street; the roofed part goes from bay FIRST to the last
export const HUB = [363.37, -516.85], IN = 74, OUT = 77.86, BAYS = 19, FIRST = 7, ROOF = 55.25;
export const bend = (i) => -107.7 + i / BAYS * 90.2, arc = (r, i) => { const a = bend(i) * Math.PI / 180; return [HUB[0] + r * cos(a), HUB[1] + r * sin(a)]; };
// what closes the passage at both ends, from the library to the curved wall
export const PORTALS = [[[379.3, -583.3], arc(IN, FIRST)], [arc(IN, BAYS), [429.2, -532.7]]];
