// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Outdoor stairs from the map, for any city: every flight gets its steps where the ground really climbs, with landings where it is level.
// The list comes from pipeline/21_stairs.py, each entry [kind, width, x, y, x, y, …]. Steps are put together only near the camera.
// 3D made with: Claude Opus 5.6
import { ShapeUtils, Vector2 } from 'three';
import { FINISH, KERB } from './site.js';
import { visited } from './later.js';

export const KINDS = ['concrete', 'stone', 'wood'];
const RISE = .165, STEEP = .2, TREAD = .24, PART = .85, GENTLE = 1.5, SEEN = 170, CELL = 90, { max, min, hypot, round, ceil } = Math;
const LOOK = [
  { top: { c: '#a3a19b', r: .92, finish: FINISH.concrete }, front: { c: '#7f7d78', r: .95 }, side: { c: '#96948e', r: .93, finish: FINISH.concrete } },
  { top: { c: '#8d8a84', r: .9, finish: FINISH.slabs }, front: { c: '#6f6c67', r: .92 }, side: { c: '#7f7c76', r: .9, finish: FINISH.stone } },
  { top: { c: '#84796a', r: .98, finish: FINISH.concrete }, front: { c: '#5d4a35', r: .92 }, side: { c: '#55442f', r: .92 } }];
const steel = { c: '#5c6063', r: .45, m: .6 };

// the line of a flight from its lower end, `turned` where the map has it the other way round. at(d, u): the place d metres along and u metres to the left
function line([, , ...xy], turned) {
  const P = [], long = [0]; for (let i = 0; i < xy.length; i += 2) P.push([xy[i], xy[i + 1]]); if (turned) P.reverse(); for (let i = 1; i < P.length; i++) long.push(long[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return { long, at: (d, u = 0) => { let i = 1; while (i < P.length - 1 && long[i] < d) i++; const a = P[i - 1], b = P[i], l = long[i] - long[i - 1], x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, t = d - long[i - 1]; return [a[0] + x * t - y * u, a[1] + y * t + x * u]; } };
}

// where the risers of one flight stand: { at, risers: [d…], z0, z1, rise, wide, bends, turned }
export function flight(height, row) {
  const [kind, wide] = row, turned = height(row.slice(2, 4)) > height(row.slice(-2)), { long, at } = line(row, turned), L = long.at(-1); if (L < .6) return null;
  // the highest ground across the flight, never falling on the way up. Looked at every 25 cm: the edge of a terrace may cross a flight at a slant
  const n = ceil(L / .1), up = [], over = max(4, ceil(wide / .25)), sides = Array.from({ length: over + 1 }, (_, i) => i / over - .5); for (let i = 0; i <= n; i++) up.push(max(up[i - 1] ?? -1e9, ...sides.map((k) => height(at(L * i / n, k * wide)))));
  const z0 = min(up[0], height(at(0)) + .05), z1 = up[n], count = round((z1 - z0) / RISE), rise = (z1 - z0) / count; if (count < 2 || L / count < .17) return null;
  const step = L / n, first = max(0, up.findIndex((z) => z > z0 + .04) - 1) * step, last = up.findIndex((z) => z > z1 - .03) * step; let risers = [min(first, L / 2)]; for (let k = 1, i = 0; k < count; k++) { while (i < n && up[i] <= z0 + k * rise + .012) i++; risers.push(max(0, (i - 1) * L / n)); }
  const need = [...risers]; for (let k = count - 1, next = L; k >= 0; next = risers[k--]) risers[k] = min(risers[k], next - TREAD); if (risers[0] < -.7) { risers = risers.map((_, k) => L * k / count); if (risers.some((d, k) => d > need[k] + .7)) return null; }      // a cliff: the scan has no way up there
  // steps between two landings, or two changes of the slope, are all equally deep, moved down until no ground shows through them
  const own = [...risers], even = (a, b) => {
    const line = (k) => own[a] + (own[b] - own[a]) * (k - a) / (b - a); let far = 0, most = 0, over = 0; for (let k = a + 1; k < b; k++) { const e = line(k) - own[k]; over = max(over, e); if (Math.abs(e) > most) { most = Math.abs(e); far = k; } }
    if (most > .3 && b - a > 5) { even(a, far); even(far, b); } else for (let k = a; k <= b; k++) risers[k] = min(risers[k], line(k) - over);
  };
  for (let a = 0; a < count;) { let b = a; while (b + 1 < count && own[b + 1] - own[b] < PART) b++; if (b > a + 1) even(a, b); a = b + 1; }
  // the line on the map often begins before the first step and goes on after the last one: there the ground is only a gentle slope
  let from = 0, to = count, end = max(last, risers[count - 1] + TREAD); while (to - from > 2 && risers[from + 1] - risers[from] > GENTLE) from++; while (to - from > 2 && end - risers[to - 1] > GENTLE) end = risers[--to];
  if (risers[from + 1] - risers[from] > GENTLE) risers[from] = max(risers[from], risers[from + 1] - TREAD * 1.4);
  if (end - risers[to - 1] > 2) return null; risers = risers.slice(from, to);
  if (risers.some((d, k) => [.1, .5, .9].some((t) => { const c = d + ((risers[k + 1] ?? end) - d) * t; return sides.some((u) => height(at(c, u * wide)) > z0 + (from + k + 1) * rise + .1); }))) return null;      // something else stands in the way
  return { kind, wide, at, risers, z0: z0 + from * rise, z1: z0 + to * rise, rise, L: end, bends: long.slice(1, -1), turned };
}

// Steps down to the shore, in a straight line from x, y at the top to x, y at the foot. The seawall has opened for them, so they are always built, over their whole length and all equally deep:
// pipeline/shore.py has decided which ones, see steps_down() there. tests/steps-down.json has cases that both of them are tested with
export function descent(top, foot, row) {
  const { long: [, L], at } = line(row, true), z1 = max(top, foot + .3), count = max(2, min(max(round((z1 - foot) / RISE), Math.floor((z1 - foot) / STEEP + 1e-6) + 1), Math.floor(L / TREAD + 1e-6)));
  return { kind: row[0], wide: row[1], at, risers: Array.from({ length: count }, (_, k) => L * k / count), z0: foot, z1, rise: (z1 - foot) / count, L, bends: [], turned: true, shore: true };
}

function draw(s, f, height, bare) {
  const { at, risers, z0, rise, wide, L } = f, look = LOOK[f.kind], w = wide / 2, n = risers.length, log = f.kind === 2 ? .1 : 0, on = (p, z) => [...p, z];
  risers.forEach((d, k) => {
    const e = k + 1 < n ? risers[k + 1] : L, z = z0 + (k + 1) * rise, [a, b, p, q] = [at(d, -w), at(d, w), at(e, -w), at(e, w)], low = (c) => min(height(c) - .12, z - rise);
    // The measured foot is at the middle. The beach can drop away across
    // the tread, so close its first face down to the same base as the sides.
    const bottom = (c) => !k && f.shore ? low(c) : z - rise - .02;
    s.panel(on(b, bottom(b)), on(a, bottom(a)), on(a, z), on(b, z), look.front);
    if (log) { const [i, j] = [at(d + log, -w), at(d + log, w)]; s.panel(on(a, z), on(i, z), on(j, z), on(b, z), look.front); s.panel(on(i, z), on(p, z), on(q, z), on(j, z), look.top); } else s.panel(on(a, z), on(p, z), on(q, z), on(b, z), look.top);
    s.panel(on(a, low(a)), on(p, low(p)), on(p, z), on(a, z), look.side); s.panel(on(q, low(q)), on(b, low(b)), on(b, z), on(q, z), look.side);
  });
  if (n < 5 || log || bare) return;
  // handrails along the noses of the steps: one on narrow stairs, both sides on others, and one more in the middle of wide ones
  // The shore wall starts 10 cm outside the flight and its cap projects 30 cm over the opening. Leave room for a hand beside it.
  const edge = f.shore ? max(0, w - .3) : w - .06;
  const lines = wide < 2 ? [edge] : wide < 5 ? [edge, -edge] : wide < 14 ? [edge, 0, -edge] : [edge, w / 3, -w / 3, -edge];
  const nose = (d) => { let k = 0; while (k < n - 1 && risers[k + 1] <= d) k++; const e = k + 1 < n ? risers[k + 1] : null, base = z0 + (k + 1) * rise; return e !== null && e - risers[k] < PART ? base + rise * (d - risers[k]) / (e - risers[k]) : base; };
  const stops = [risers[0]], end = risers[n - 1] + .3;
  if (!f.shore) for (let k = 1; k < n; k++) if (risers[k] - risers[k - 1] >= PART) stops.push(risers[k - 1] + .3, risers[k]);
  stops.push(f.shore ? min(L, end) : end);
  const posts = []; for (let i = 1; i < stops.length; i++) { const m = max(1, round((stops[i] - stops[i - 1]) / 1.6)); for (let j = i > 1 ? 1 : 0; j <= m; j++) posts.push(min(L, stops[i - 1] + (stops[i] - stops[i - 1]) * j / m)); }
  const turns = [...stops, ...f.bends.filter((d) => d > stops[0] && d < stops.at(-1))].sort((a, b) => a - b);
  // A shore flight has equal treads and one straight rail. Its posts end on the bar above and the flat step below.
  const heightAt = f.shore ? (d) => z0 + rise * (1 + (n - 1) * d / stops.at(-1)) : nose;
  for (const u of lines) {
    const top = (d) => on(at(d, u), heightAt(d) + .92);
    for (const d of posts) {
      const p = top(d), base = f.shore ? z0 + min(n, Math.floor(d * n / L + 1e-6) + 1) * rise - .02 : p[2] - .94;
      s.rod([p[0], p[1], base], p, .019, steel, 4, true);
    }
    for (let i = 1; i < turns.length; i++) if (turns[i] - turns[i - 1] > .02) s.rod(top(turns[i - 1]), top(turns[i]), .021, steel, 5, i > 1 && i < turns.length - 1);
  }
}

// the height along a line that climbs evenly from a to b
function slope(a, b, xy) {
  const P = []; let L = 0; for (let i = 0; i < xy.length; i += 2) { if (i) L += hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]); P.push([xy[i], xy[i + 1], L]); }
  return ([x, y]) => { let far = 1e9, d = 0; for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]], l = max(q[2] - p[2], 1e-6), t = max(0, min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l / l)), e = hypot(x - p[0] - (q[0] - p[0]) * t, y - p[1] - (q[1] - p[1]) * t); if (e < far) { far = e; d = p[2] + l * t; } } return a + (b - a) * d / L; };
}

// ramps folded up like a ruler, from pipeline/zigzag.py: plates that stand on the ground, each with its own height at every corner, and the railings on their edges
function zigzag(s, { plates, rails }, land) {
  const at = plates[0][0], look = LOOK[0]; for (const p of plates) for (const t of ShapeUtils.triangulateShape(p.map(([x, y]) => new Vector2(x, y)), [])) s.tri(...t.map((i) => p[i]), null);
  for (const l of rails) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; s.rails.push(a[0], a[1], b[0], b[1], max(a[2], b[2]) + 1.05, min(a[2], b[2]) - .4); }
  visited(s, at, SEEN, [
    (d) => { for (const p of plates) { d.face(p, look.top); p.forEach((a, i) => { const b = p[(i + 1) % p.length], low = ([x, y, z]) => [x, y, min(land([x, y]) - .12, z - .3)]; d.panel(low(a), low(b), b, a, look.side); }); } },
    (d) => { for (const l of rails) d.railing(l, 1.05, steel, 1.8); }]);
}

// Wheels and feet feel a slope through the middle of the steps, level on the landings: how far along and how high it bends, as [d, z, d, z, …]
function course({ risers, z0, z1, rise, L }) {
  const n = risers.length, way = [risers[0] - .15, z0, risers[0], z0 + rise / 2]; for (let k = 1; k < n; k++) if (risers[k] - risers[k - 1] >= PART) way.push(risers[k - 1] + .3, z0 + k * rise, risers[k] - .15, z0 + k * rise, risers[k], z0 + (k + .5) * rise);
  return Float64Array.of(...way, min(L, risers[n - 1] + .15), z1, L, z1);
}
// the same as triangles, all turned the same way
function treads(at, wide, way) {
  const out = [], w = wide / 2 + .1, tri = (a, b, c) => { const e = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(e) >= 1e-3) out.push(e < 0 ? [a, c, b, null] : [a, b, c, null]); };
  for (let i = 2; i < way.length; i += 2) { const [d, a, e, b] = way.subarray(i - 2, i + 2); if (e - d < .02) continue; const m = max(1, ceil((e - d) / 4)); for (let j = 0; j < m; j++) { const t = [j / m, (j + 1) / m].map((k) => [d + (e - d) * k, a + (b - a) * k]), [p, q, r, o] = [[...at(t[0][0], -w), t[0][1]], [...at(t[1][0], -w), t[1][1]], [...at(t[1][0], w), t[1][1]], [...at(t[0][0], w), t[0][1]]]; tri(p, q, r); tri(p, r, o); } }
  return out;
}

// How much is known of the exact ground along a flight: the rock beside a path and the way on to a bridge come with their tiles, often later than the stairs
function known({ crags, joints }, [, wide, ...xy]) {
  let n = 0; for (let i = 2; i < xy.length; i += 2) { const [a, b, c, d] = xy.slice(i - 2, i + 2), l = hypot(c - a, d - b) || 1, m = ceil(l / 4); for (let j = 0; j <= m; j++) for (const u of [-.5, 0, .5]) { const x = a + (c - a) * j / m - (d - b) / l * u * wide, y = b + (d - b) * j / m + (c - a) / l * u * wide; n += +!!crags?.has(x, y) + +!!joints?.has(x, y); } } return n;
}

// `list`: flights on the land. `up`: flights from a walkway in the air, [kind, width, 1 if nothing else carries it or 2 beside a folded ramp that has the railings, height of the first end, height of the last, x, y, …].
// 3 in the same place: from the land down to the shore, whose height the land doesn't know. It begins as high as the land there and stands on the shore
export function stairs(s, list, up = [], ramps = []) {
  const { terrain } = s, land = (p) => terrain.level(p[0], p[1]) + KERB, cells = new Map(), made = [], late = []; for (const r of ramps) zigzag(s, r, land);
  // on: whether the land says how high it is, so that exact ground can change it
  for (const { row, make, foot, bare, on } of [...list.map((row) => ({ row, make: () => flight(land, row), foot: land, on: true })), ...up.map(([kind, wide, own, a, b, ...xy]) => { const row = [kind, wide, ...xy], h = slope(a, b, xy); return own === 3 ? { row, make: () => descent(land(xy), b, row), foot: () => b - 1, on: true } : { row, make: () => flight(h, row), foot: own ? land : h, bare: own === 2 }; })]) {
    const f = make(), way = f && course(f); if (f) made.push(f); else if (!on) continue; if (f) for (const [a, b, c] of treads(f.at, f.wide, way)) s.tri(a, b, c, null);
    const m = f ? f.at(f.L / 2) : line(row).at(line(row).long.at(-1) / 2), key = `${round(m[0] / CELL)},${round(m[1] / CELL)}`; if (!cells.has(key)) cells.set(key, []); cells.get(key).push([make, m, foot, bare]); if (on) late.push({ row, make, key, way, turned: f?.turned, seen: known(terrain, row) });
  }
  // a flight is worked out again when someone comes: kept, all of them together would take half a megabyte. By then other models may stand in its way
  const shown = new Map(); for (const [key, c] of cells) { const m = [0, 1].map((k) => c.reduce((t, q) => t + q[1][k], 0) / c.length); shown.set(key, visited(s, m, SEEN, c.map(([make, , foot, bare]) => (d) => { const f = make(); if (f) draw(d, f, foot, bare); }))); }
  follow(s, late, shown); return made;
}

// Exact ground that comes later can change how many steps a flight has. Then what carries feet and wheels changes, and what is drawn with it
function follow(s, late, shown) {
  const { terrain } = s; let seen = -1; if (!late.length) return;
  s.moving.push(() => {
    const now = (terrain.crags?.tiles.size || 0) + (terrain.joints?.tiles.size || 0); if (now === seen) return; seen = now; const again = new Set();
    for (const q of late) {
      const n = known(terrain, q.row); if (n === q.seen) continue; q.seen = n; const f = q.make(), way = f && course(f); if (String(way) === String(q.way)) continue;
      if (q.way) terrain.land?.drop(treads(line(q.row, q.turned).at, q.row[1], q.way)); if (f) terrain.addLand(treads(f.at, f.wide, way)); q.way = way; q.turned = f?.turned; again.add(q.key);
    }
    for (const key of again) shown.get(key).userData.renew();
  });
}
