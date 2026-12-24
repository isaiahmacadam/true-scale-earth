// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The plan of Waterfront Station, shared by its outside (models/waterfront-station.js) and its inside (rooms/waterfront-station.js).
// Measures of its own: u along the street front from west to east, v from the street wall towards the water, in metres.
// Known: the outline of the station and of the hall behind it over the tracks, and the ways people walk through both (OpenStreetMap,
// 2026-12); how deep the great hall is, its lobbies, its long corridor and the lobby at the back (the architects' ground floor plan of
// 1914, read from a scan); the roofs (2016 federal laser scan). Estimated: heights inside, windows of the hall over the tracks.
// 3D made with: Claude Opus 5.6
export const A = [619.0, 155.4], B = [702.1, 72.4], TURN = Math.atan2(B[1] - A[1], B[0] - A[0]), FLOOR = 13.4;      // the floor lies a hand's breadth above the sidewalk
const c = Math.cos(TURN), s = Math.sin(TURN);
export const spot = (u, v) => [A[0] + u * c - v * s, A[1] + u * s + v * c];

export const W1 = 37.4, E0 = 81, GAP = (E0 - W1) / 11, BAYS = Array.from({ length: 11 }, (_, i) => W1 + (i + .5) * GAP), DOORS = [4, 5, 6];      // the eleven bays between the columns; the middle three have doors
export const EAST = { u: 117.45, v0: 11.72, v1: 14.42 };       // the way out at the east end of the corridor
export const back = (u) => 20.7 + (u + .4) * .2295;            // the wall towards the tracks
export const THROUGH = [54.9, 63.3];                           // where that wall is open

// The hall over the tracks: [u, v, has windows from here to the next corner]
export const ANNEX = [[20.2, 25.8, 0], [64.1, 35.5, 1], [63, 40, 1], [60.6, 39.5, 1], [56.6, 56.7, 0], [46.4, 54.3, 1], [48, 48.3, 1], [45.4, 47.8, 1], [42.1, 49.9, 1], [40.1, 58.8, 1], [19.4, 54.5, 1], [21.2, 45.6, 1], [32, 47.9, 1], [42.2, 41.7, 1], [15.5, 35.8, 1], [16.9, 29.5, 1], [19.3, 30, 0]];
export const SILL = 1.0, HEAD = 2.9, TOP = 18;                 // its windows above the floor, and its roof
// the covered walkway to the ferries starts in its end wall; its middle line and half its width
export const WALK = { from: [692.2, 158.4], to: [781.6, 222.9], half: 2.45, start: 1.5 }, DOOR = [4.7, 8.9];      // the door to it, along that wall
