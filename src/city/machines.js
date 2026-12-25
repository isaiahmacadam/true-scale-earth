// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small machines on flat roofs: where they may stand. Their places are made up, so they keep to what is always true of real ones: they
// stand in line with the walls of their building, whole on their own roof, away from its edge and from whatever rises out of it.
// Rooms on a roof are not made up. The laser scan shows everything from 9 m² and 1.8 m (rooms() in pipeline/04_buildings.py), so a machine is always smaller than that.
export const EDGE = 1.5, ROOM = 1, SINK = .6;           // m to the edge of the roof, m to a wall that rises above it and to the next machine, m that a machine reaches into its roof: a roof may lie a little lower, see apart() in tile.worker.js
export const MACHINE = [140, 142, 142];                   // the colour of their tops, no roof in the city has it: tools/check-machines.mjs finds them by it
const TRIES = 10, MOST = 6;

// the direction that most of an outline runs in, with its right angles
export function lie(ring) {
  const Q = Math.PI / 2, ways = [];
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) return; const t = (Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI * 2) % Q, w = ways.find((v) => Math.abs((t - v.t + Q * 1.5) % Q - Q / 2) < .05); if (w) { w.sum += l; if (l > w.l) { w.l = l; w.t = t; } } else ways.push({ t, l, sum: l }); });
  return ways.sort((a, b) => b.sum - a.sum)[0]?.t || 0;
}
export const corners = (x, y, w, l, c, s) => [[-w, -l], [w, -l], [w, l], [-w, l]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
const inside = (R, x, y) => { let on = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) on = !on; return on; };
const within = (rings, x, y) => rings.reduce((on, r) => on !== inside(r, x, y), false);      // not in one of its holes
// does an outline come into the rectangle round x, y? In the rectangle's own directions each piece of the outline is cut off at its four sides
const enters = (R, x, y, w, l, c, s) => R.some((a, i) => {
  const b = R[(i + 1) % R.length], px = (a[0] - x) * c + (a[1] - y) * s, py = (a[1] - y) * c - (a[0] - x) * s, dx = (b[0] - x) * c + (b[1] - y) * s - px, dy = (b[1] - y) * c - (b[0] - x) * s - py; let from = 0, to = 1;
  for (const [p, d, m] of [[px, dx, w], [py, dy, l]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) >= m) return false; continue; } const u = (-m - p) / d, v = (m - p) / d; from = Math.max(from, Math.min(u, v)); to = Math.min(to, Math.max(u, v)); }
  return from < to;
});
// rings: the roof, its outline first, then its holes. above: the same of what stands on it or rises beside it. chance(n): a number from 0 to 1, always the same for this roof -> machines [x, y, half width, half length, height, cosine and sine of their direction]
export function machines(rings, above, chance) {
  const R = rings[0], out = []; let area = 0; R.forEach((a, i) => { const b = R[(i + 1) % R.length]; area += (a[0] * b[1] - b[0] * a[1]) / 2; });
  const many = Math.min(MOST, Math.ceil(Math.abs(area) / 260 - .5)); if (many < 1) return out;
  const t = lie(R), c = Math.cos(t), s = Math.sin(t), U = R.map((p) => p[0] * c + p[1] * s), W = R.map((p) => p[1] * c - p[0] * s), u0 = Math.min(...U), v0 = Math.min(...W), du = Math.max(...U) - u0, dv = Math.max(...W) - v0;
  const free = (x, y, w, l) => within(rings, x, y) && !rings.some((r) => enters(r, x, y, w + EDGE, l + EDGE, c, s)) && !above.some((P) => within(P, x, y) || P.some((r) => enters(r, x, y, w + ROOM, l + ROOM, c, s)))
    && out.every((m) => Math.abs((m[0] - x) * c + (m[1] - y) * s) > m[2] + w + ROOM || Math.abs((m[1] - y) * c - (m[0] - x) * s) > m[3] + l + ROOM);
  for (let n = 0; n < many; n++) for (let k = 0; k < TRIES; k++) {
    const q = n * 97 + k * 7, u = u0 + du * chance(q), v = v0 + dv * chance(q + 1), x = u * c - v * s, y = u * s + v * c, w = .7 + chance(n + 9) * .8, l = .6 + chance(n + 19) * .8; if (!free(x, y, w, l)) continue;
    out.push([x, y, w, l, .8 + chance(n + 29) * .8, c, s]); break;
  }
  return out;
}

// all parts of the buildings of a tile, by height: the rings of one, from z0 to z1, and the part that it is
export const topOf = (rings, z0, z1, p) => { const X = rings[0].map((v) => v[0]), Y = rings[0].map((v) => v[1]); return { rings, z0, z1, p, box: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; };
// the machines on the flat roof of part p, which lies at the height z above a foot at `low`: outline, foot and height of each
export function standing(tops, p, rings, z, low, chance) {
  const own = topOf(rings).box, above = tops.filter((t) => t.p !== p && t.z1 > z + .8 && t.z0 < z + 2 && t.box[0] < own[2] && t.box[2] > own[0] && t.box[1] < own[3] && t.box[3] > own[1]).map((t) => t.rings), deep = Math.min(SINK, Math.max(0, z - low - .1));
  return machines(rings, above, chance).map(([x, y, w, l, h, c, s]) => [corners(x, y, w, l, c, s), z - deep, h + deep]);
}
