// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Columns below bridges, in rows that pipeline/posts.py lays across each deck. The game and tools/check-columns.mjs share this.
export const HIGH = 4.5;                                                                 // metres that a deck lies above the ground before columns are drawn below it
export const thick = (from, to) => Math.min(1.1, Math.max(.4, (to - from) * .18));      // radius of a column below a deck of this width: a footbridge stands on slim ones

export const SHAFT = 10 * 6;      // ten sides, each with two endpoints, top and bottom
// Clockwise around a convex shaft. Do not offer a place inside it to start or get out.
export function enclosed(sides, i, x, y, stride = SHAFT) {
  for (let k = i; k < i + stride; k += 6) {
    const a = sides[k], b = sides[k + 1];
    if ((sides[k + 2] - a) * (y - b) > (sides[k + 3] - b) * (x - a)) return false;
  }
  return true;
}

// The same ten faces for the drawing and for the player. Distant tiles carry
// the rows too, even when the ground mesh has already been made for them.
export function supports(meta, T, beside, draw, drawBeam) {
  const { x: ox, y: oy, below: under = [] } = meta, bed = (x, y) => T.ground(ox + x, oy + y), sides = [];
  const column = (x, y, top, r = 1.1) => {
    const bottom = Math.min(bed(x, y), 0) - 4, ring = [];
    for (let k = 0; k <= 10; k++) {
      const a = x + Math.cos(k * Math.PI / 5) * r, b = y - Math.sin(k * Math.PI / 5) * r;
      if (k) sides.push(ox + ring[k - 1][0], oy + ring[k - 1][1], ox + a, oy + b, top, bottom);
      ring.push([a, b]);
    }
    if (draw) draw(ring, bottom, top);
  };
  // Rows across each high deck, with a beam above the shafts. Old maps without rows used a 33 m grid.
  for (const [x, y, ux, uy, from, to, ...at] of meta.posts || []) {
    const mid = T.deck(ox + x, oy + y), room = mid === null ? 0 : mid - bed(x, y); if (room < HIGH) continue;
    const spot = (o) => [x + ux * o, y + uy * o], high = (o) => T.deck(...spot(o).map((v, i) => v + (i ? oy : ox))), ends = [from, Math.max(from, at[0] - 1.4), Math.min(to, at.at(-1) + 1.4), to], z = ends.map(high);
    const deep = z.some((v, i) => v === null || i && Math.abs(v - z[i - 1]) > .1 * (ends[i] - ends[i - 1]) + .3) || under.some(([u, v]) => (u - x) ** 2 + (v - y) ** 2 < 400) ? 0 : Math.min(1.1, room - 5), beam = deep > .4;      // none where people pass below or two decks meet
    if (beam && drawBeam) drawBeam(spot, ux, uy, ends, z, deep);
    for (const o of at) { const h = high(o); if (h !== null && h - bed(...spot(o)) > 3) column(...spot(o), h - 1.4 - (beam ? deep - .05 : 0), thick(from, to)); }
  }
  if (!meta.posts) for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
    const x = i * 33 + 16, y = j * 33 + 16, X = ox + x, Y = oy + y, z = T.deck(X, Y); if (z === null || beside(X, Y) || z - bed(x, y) < HIGH || meta.held?.some(([a, b, r]) => Math.hypot(X - a, Y - b) < r)) continue;      // held: a model brings its own piers here
    column(x, y, z - 1.4);
  }
  return sides.length ? Float32Array.from(sides) : null;
}

// A modelled pier can taper or lean. Follow the two drawn rings, in horizontal
// bands with at most 2 cm of sideways error. A straight post needs only one.
// Keep them in groups of equal size so a player can leave a newly loaded post.
export function shaft(site, bottom, top) {
  const n = bottom.length, stride = n * 6, low = bottom[0][2], high = top[0][2];
  if (high <= low) return;
  const groups = site.shafts; if (!groups) return;
  if (!groups.has(stride)) groups.set(stride, []);
  const out = groups.get(stride);
  let area = 0, steps = 1;
  for (let i = 0; i < n; i++) {
    const [x, y] = bottom[i], [a, b] = bottom[(i + 1) % n];
    area += x * b - y * a;
    steps = Math.max(steps, Math.ceil(Math.hypot(top[i][0] - x, top[i][1] - y) / .04));
  }
  for (let j = 0; j < steps; j++) {
    const f = (j + .5) / steps, z = low + (high - low) * j / steps, h = low + (high - low) * (j + 1) / steps;
    const ring = bottom.map(([x, y], i) => [x + (top[i][0] - x) * f, y + (top[i][1] - y) * f]);
    if (area > 0) ring.reverse();
    for (let i = 0; i < n; i++) out.push(...ring[i], ...ring[(i + 1) % n], h, z);
  }
}

// The horizontal section of an inclined round pile is stretched in the
// direction it leans. The polygon starts on the south side, as in Kit.rod.
export function pile(site, a, b, radius, sides) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2];
  if (!site.shafts || z <= 0) return;
  const ring = ([u, v, h]) => Array.from({ length: sides }, (_, i) => {
    const t = i * 2 * Math.PI / sides, dx = Math.sin(t) * radius, dy = -Math.cos(t) * radius;
    const f = (dx * x + dy * y) / (z * (Math.hypot(x, y, z) + z));
    return [u + dx + x * f, v + dy + y * f, h];
  });
  shaft(site, ring(a), ring(b));
}
