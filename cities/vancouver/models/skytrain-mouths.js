// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Two places where the SkyTrain goes through a wall: the turning tracks that come out below the building behind Waterfront Station, and the
// foot of the tower west of Main Street, which the guideway passes through. Part of skytrain.js. 3D made with: Claude Opus 5.6
// Tracks and the passage below the tower: OpenStreetMap, 2026-12. Heights, and how far the building covers the tracks: federal laser scan, 2016.
// That trains turn on tracks beyond the platform: subwaynut.com, "Waterfront", read 2026-12-23. Guesses: the frames of the openings, ballast,
// fence and buffer.
import { ballast, layTrack, trackFence, tunnelMouth } from '../../../src/world/railcar.js';
import { M, mix } from '../../../src/world/station.js';

const { concrete } = M;

// where the line goes through a wall: [on the rail in front of the wall, the way the wall looks]
const facing = (rows, x, dir) => { let best = 0; rows.forEach((r, i) => { if (Math.abs(r[0] - x) < Math.abs(rows[best][0] - x)) best = i; }); const i = Math.min(Math.max(best, 1), rows.length - 1), a = rows[i - 1], b = rows[i], t = (x - a[0]) / (b[0] - a[0] || 1); return [[x, mix(a[1], b[1], t), mix(a[2], b[2], t)], dir]; };

// --- Behind Waterfront Station the trains come out into the open, stop, and go back on the other track ---------------------
export function turning(s, tracks) {
  const [back, there, spare] = tracks, out = (r) => r.filter((q) => q[0] > 688);      // the rest lies below the building
  for (const r of tracks) { const own = out(r).filter((q) => r !== back || q[0] < 743); ballast(s, own); layTrack(s, own); }      // both directions share the last 120 m
  for (const [r, x] of [[there, 691.3], [spare, 694.3]]) { const [p, a] = facing(r, x, -.55); tunnelMouth(s, p, a, [[0, 3.5]], { top: 4.9, side: .5, low: -1.4 }); }
  const side = (r, d) => r.map((q, i) => { const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = Math.sign(b[0] - a[0]); return [q[0] - (b[1] - a[1]) / l * d * e, q[1] + (b[0] - a[0]) / l * d * e]; }).sort((a, b) => a[0] - b[0]).filter((_, i, l) => i % 3 === 0 || i === l.length - 1);
  const end = there.at(-1), north = side(spare, 2.6).filter((q) => q[0] > 697), south = side(there, -2.6).filter((q) => q[0] > 693); trackFence(s, [...north, [837, 62], [849, 53.5], [847, 46], ...south.reverse().slice(1)]);
  s.box(end[0], end[1], end[2] - .7, .8, 2.6, 1.9, concrete, -.55); s.box(end[0] - .5, end[1] + .3, end[2] + .55, .25, 2.2, .35, { c: '#c8392b', r: .5 }, -.55);
}

// --- West of Main Street the guideway goes through the foot of a tower -----------------------------------------------------
export function tower(s, tracks) {
  for (const r of tracks.filter((q) => q.some(([x]) => x > 1500))) { const [w, a] = facing(r, 1420.1, Math.PI + .04), [e, b] = facing(r, 1453.9, -.255); if (r === tracks[0]) e[0] -= 2.4, e[1] += .6; tunnelMouth(s, w, a, [[0, 4.3]], { side: .6 }); tunnelMouth(s, e, b, [[0, 3.7]], { side: .5, top: 4.8, deep: .45 }); }
}
