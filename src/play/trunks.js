// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A round post at the root. Estimated from the models, in crown radii: girth in branches.js and the
// lower end of pipe() in trees.js. The top follows the leader, not the tips of the branches.
const GIRTH = [.052, .075, .058, .05, .055, .042, .13, .085], LEADER = [.927, 1, .976, .65, .812, .903, 1, .78];
const shape = (h, w, k) => { const q = k & 7; return (q === 0 || q === 4) && h > 6.2 * w ? 2 : q; };
export const leader = (h, w, k) => h * LEADER[shape(h, w, k)];
export const radius = (h, w, k) => k & 128 || h < 2 || w < .8 ? 0 : GIRTH[shape(h, w, k)] * w;      // +128: a shrub drawn as a tree with its trunk underground

// Same layout as the plane's posts, with a foot and a radius. Keep just the mover's handful,
// refreshed as tiles arrive or leave, or the player changes whether crowded trees are shown.
export function trunks(r, x, y, tiles, reach = 12) {
  const l = r.trunks ||= [], city = r.city, every = !!city.trees?.every;
  if (l.version === city.version && l.every === every && l.reach === reach && Math.abs(l.x - x) < 4 && Math.abs(l.y - y) < 4) return l;
  l.x = x; l.y = y; l.version = city.version; l.every = every; l.reach = reach;
  let n = 0;
  for (const t of tiles || city.near?.(x, y, reach) || []) for (let i = 0, o = t.trees || []; i < o.length; i += 6) {
    if (Math.abs(o[i] - x) >= reach || Math.abs(o[i + 1] - y) >= reach || (!every && o[i + 5] & 64)) continue;
    const h = o[i + 3], w = o[i + 4], k = o[i + 5], a = radius(h, w, k); if (!a) continue;
    const q = l[n++] ||= []; q[0] = o[i]; q[1] = o[i + 1]; q[2] = o[i + 2] + leader(h, w, k); q[3] = o[i + 2]; q[4] = a;
  }
  l.length = n; return l;
}

// Push sideways only, so wheels never climb a tree. No square corners to catch on while backing out.
export function clearTrunks(list, x, y, z, size, push, tall = 1.6) {
  for (const q of list) {
    const u = x + push[0] - q[0], d = q[4] + size; if (Math.abs(u) >= d || z >= q[2] || z + tall <= q[3]) continue;
    const v = y + push[1] - q[1], l = u * u + v * v; if (l >= d * d) continue;
    if (!l) { push[0] += d; continue; }
    const k = d / Math.sqrt(l) - 1; push[0] += k * u; push[1] += k * v;
  }
  return push;
}

// A spawn or a newly visible tree can put the root between the two wheels. Find room for both
// wheels and the rider together. Look to either side as well as back, in case of a pair of trunks.
export function fits(list, x, y, z, room) {
  for (const [a, b, top, base, w] of list) if (z < top && z + 1.6 > base && (x - a) ** 2 + (y - b) ** 2 < (room + w) ** 2 - 1e-9) return false;
  return true;
}
export function offRoot(r, list) {
  const { x, y, a } = r, z = r.feet(), room = r.walk ? .34 : .36;
  if (!list.length || fits(list, x, y, z, .98)) return;
  const c = Math.cos(a), s = Math.sin(a);
  const free = (u, v) => fits(list, u, v, z, room) && (r.walk || (fits(list, u + .62 * c, v + .62 * s, z, .34) && fits(list, u - .3 * c, v - .3 * s, z, .36)));
  if (free(x, y)) return;
  for (let d = .2; d < 6; d += .2) for (let i = 0; i < 16; i++) {
    const b = a + Math.PI / 2 + i * Math.PI / 8, u = x + d * Math.cos(b), v = y + d * Math.sin(b);
    if (!free(u, v)) continue;
    if (r.sky?.pond?.(u, v, z) != null || Math.abs(r.t.surface(u, v, z + .6) - z) > .6 || r.collide(u, v, room).some((p) => Math.abs(p) > .001)) continue;
    r.x = u; r.y = v; return;
  }
}
