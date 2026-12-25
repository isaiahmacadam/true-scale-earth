// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks at every hand-made model the way somebody on foot does, for faults that no triangle shows by itself:
//   glass  a look through a window that ends on water or nothing, because a room behind it has no floor or wall
//   air    a look down through glass, from the height of a drone or a tower, that ends on water inside the building, because a floor is missing
//          (a look that comes out again through a second pane goes past a corner, and sees the sea rightly)
//   wall   a level look that meets neither a wall nor a second window, where most looks beside it do: a piece of the wall may be missing.
//          A hint, not a fault: past the end of a glass screen, or through the corner of a hall, such a look is right
//   foot   a wall below the edge of a walk or a quay that ends above the ground or the water in front of it, so that one looks in under the walk
//   side   the mapped ground ends where a model has cut it away, and the model lays nothing there and builds no wall: one sees below the ground
//   post   a lamp or column that stands in a table, a bench or a sunshade. A palm whose foot is up in the soil of a raised bed stands right
// Edges without a railing are the subject of check-edges.mjs.
// usage: node tools/check-openings.mjs [city] [model...]        lists the places, by model
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Patches } from '../src/city/patches.js'; import { Site } from '../src/world/site.js';

const EYE = 1.7, SEE = 60;        // metres: eye height, how far a look goes
const CELL = 2, key = (i, j) => i * 65536 + j;

// triangles by place, for rays
export class Mesh {
  constructor() { this.cells = new Map(); this.t = []; }
  add(p) { const n = this.t.length / 9; this.t.push(...p); const lo = (k) => Math.floor(Math.min(p[k], p[k + 3], p[k + 6]) / CELL), hi = (k) => Math.floor(Math.max(p[k], p[k + 3], p[k + 6]) / CELL); for (let i = lo(0); i <= hi(0); i++) for (let j = lo(1); j <= hi(1); j++) { const k = key(i, j), l = this.cells.get(k); if (l) l.push(n); else this.cells.set(k, [n]); } }
  // the nearest hit from o in direction d (length 1) up to `far`: how far away it is, or Infinity
  ray(o, d, far) {
    let i = Math.floor(o[0] / CELL), j = Math.floor(o[1] / CELL), best = Infinity; const si = d[0] > 0 ? 1 : -1, sj = d[1] > 0 ? 1 : -1, di = Math.abs(CELL / d[0]), dj = Math.abs(CELL / d[1]);
    let ti = d[0] ? ((i + (si > 0)) * CELL - o[0]) / d[0] : Infinity, tj = d[1] ? ((j + (sj > 0)) * CELL - o[1]) / d[1] : Infinity;
    for (let t = 0; t <= far && t <= best;) { for (const n of this.cells.get(key(i, j)) || []) { const h = this.hit(n * 9, o, d); if (h < best) best = h; } if (ti < tj) { t = ti; ti += di; i += si; } else { t = tj; tj += dj; j += sj; } }
    return best <= far ? best : Infinity;
  }
  hit(n, o, d) {
    const t = this.t, e = [t[n + 3] - t[n], t[n + 4] - t[n + 1], t[n + 5] - t[n + 2]], f = [t[n + 6] - t[n], t[n + 7] - t[n + 1], t[n + 8] - t[n + 2]], p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2]; if (Math.abs(det) < 1e-9) return Infinity;
    const s = [o[0] - t[n], o[1] - t[n + 1], o[2] - t[n + 2]], u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det; if (u < 0 || u > 1) return Infinity;
    const q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (v < 0 || u + v > 1) return Infinity; const h = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det; return h > .02 ? h : Infinity;
  }
}

// one city with all its models: their triangles, their glass, the ground they lay
export async function gather(city) {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), b = gunzipSync(readFileSync(new URL('terrain.bin', data))), man = JSON.parse(readFileSync(new URL('city.json', data)));
  const T = landOf(parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), man, data), solid = new Mesh(), land = new Patches(), cuts = [], floors = [], docks = new Patches(), sites = [], walls = [];
  // the city's own docks, 60 cm above the sea as src/city/tile.worker.js draws them
  const grid = man.grid || man.extent; for (const [i, j] of man.tiles) { const z = gunzipSync(readFileSync(new URL(`tiles/${i}_${j}.bin`, data))), d = parse(z.buffer.slice(z.byteOffset, z.byteOffset + z.byteLength)), at = (k) => [grid[0] + i * man.tile + d.pierv[k * 2] / 100, grid[1] + j * man.tile + d.pierv[k * 2 + 1] / 100, man.seaLevel + .6]; for (let k = 0; k < d.pieri.length; k += 3) docks.add(at(d.pieri[k]), at(d.pieri[k + 1]), at(d.pieri[k + 2]));
    // the walls it draws along the shore and below its own terraces, from the ground down
    const ox = grid[0] + i * man.tile, oy = grid[1] + j * man.tile; for (const nm of ['shore', 'dedge']) for (let k = 0, v = 0; k < (d[nm + 'n']?.length || 0); v += d[nm + 'n'][k++]) for (let q = v + 1; q < v + d[nm + 'n'][k]; q++) { const [a, b, c, e] = d[nm].subarray(q * 2 - 2, q * 2 + 2), x = ox + a / 50, y = oy + b / 50, X = ox + c / 50, Y = oy + e / 50; walls.push([x, y, X, Y]); } }
  for (const name of man.models) {
    const posts = [], s = new Site(T), { rod, box } = s;
    s.rod = function (a, c, r, ...o) { if (r < .35 && c[2] - a[2] > 3.2 && Math.hypot(c[0] - a[0], c[1] - a[1]) < .4) posts.push(a); return rod.call(this, a, c, r, ...o); };
    s.box = function (x, y, z, l, w, h, ...o) { if (h > 3.2 && l < .6 && w < .6) posts.push([x, y, z]); return box.call(this, x, y, z, l, w, h, ...o); };
    (await import(new URL(`cities/${city}/models/${name}.js`, root).href)).build(s);
    const panes = []; for (const [kit, glass] of [[s.kit, false], [s.lace, false], [s.glass, true], [s.thin, true]]) if (kit.parts.length) {
      const g = kit.build(), a = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : a.length / 3, at = (k) => { const q = (ix ? ix[k] : k) * 3; return [a[q], -a[q + 2], a[q + 1]]; };
      for (let k = 0; k < n; k += 3) { const p = [...at(k), ...at(k + 1), ...at(k + 2)]; if (glass) panes.push(p); else solid.add(p); }
    }
    for (const [a, c, e, under] of s.tiles) land.add(a, c, e, under !== null);
    floors.push(...s.floors);
    for (const poly of s.cut) { const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]); cuts.push({ poly, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); }
    sites.push({ name, s, panes, posts });
  }
  for (const [x, y, X, Y] of walls) { const mx = (x + X) / 2, my = (y + Y) / 2, z = Math.max(...[[x, y], [X, Y]].map((p) => Math.max((T.level ?? T.ground).call(T, ...p), T.deck?.(...p) ?? -9))) + .3; if (cuts.some((c) => inside(c.poly, mx, my))) continue; solid.add([x, y, -4, X, Y, -4, X, Y, z]); solid.add([x, y, -4, X, Y, z, x, y, z]); }
  return { T, solid, land, cuts, floors, docks, sites };
}

const inside = (poly, x, y) => { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (poly[i][1] > y !== poly[j][1] > y && x < (poly[j][0] - poly[i][0]) * (y - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) odd = !odd; return odd; };

// the closed parts of all models, from Site.roofs: [top, number of rings, points of each ring, x, y ..., length of a list, the list], the first ring is the outline
const bodies = (sites) => sites.flatMap(({ s: { roofs: r } }) => { const l = []; for (let k = 0; k < r.length;) { const top = r[k], rings = r[k + 1], n = r.slice(k + 2, k + 2 + rings), poly = []; let q = k + 2 + rings; for (let i = 0; i < n[0]; i++) poly.push([r[q + i * 2], r[q + i * 2 + 1]]); l.push({ top, poly }); q += n.reduce((a, v) => a + v, 0) * 2; k = q + 1 + r[q]; } return l; });

export async function checkOpenings(city = 'vancouver', only = []) {
  const { T, solid, land, cuts, floors, docks, sites } = await gather(city), out = [], look = sites.filter((l) => !only.length || only.includes(l.name)), whole = bodies(sites), indoors = (x, y, z) => whole.some((b) => b.top > z + 1 && inside(b.poly, x, y));      // a look out of a building rightly meets no wall
  const gone = (x, y) => cuts.some((c) => x > c.box[0] && x < c.box[2] && y > c.box[1] && y < c.box[3] && inside(c.poly, x, y)), level = (x, y) => gone(x, y) || land.at(x, y) !== null ? -2 : (T.level ?? T.ground).call(T, x, y),      // a model takes the mapped ground away where it lays its own
     // what a model lays, or a floor it gives to walk on (a platform, a pontoon), as Terrain.surface sees them
     laid = (x, y, z) => { let g = land.at(x, y, z); for (const f of floors) if (z > f.z - 1.6 && f.z > (g ?? -9) && inside(f.poly, x, y)) g = f.z; return g; },
     ground = (x, y, z) => Math.max(laid(x, y, z) ?? -9, land.at(x, y) !== null ? -9 : level(x, y));

  for (const { name, s, panes, posts } of look) {
    // --- looks through glass that is as tall as a person, from 1.5 m in front of it
    const bad = new Map(), level_ = new Map(), glass = new Mesh(); for (const p of panes) glass.add(p);
    for (const p of panes) {
      const n = [(p[4] - p[1]) * (p[8] - p[2]) - (p[5] - p[2]) * (p[7] - p[1]), (p[5] - p[2]) * (p[6] - p[0]) - (p[3] - p[0]) * (p[8] - p[2])], l = Math.hypot(...n), high = Math.max(p[2], p[5], p[8]) - Math.min(p[2], p[5], p[8]); if (l < .4 || high < 2) continue; n[0] /= l; n[1] /= l;
      const steps = Math.min(60, Math.ceil(Math.max(Math.hypot(p[3] - p[0], p[4] - p[1]), Math.hypot(p[6] - p[0], p[7] - p[1])) / 2)); for (let u = .5; u < steps; u++) for (const side of [1, -1]) {
        const lowest = [0, 1, 2].map((k) => p.slice(k * 3, k * 3 + 3)).sort((a, b) => a[2] - b[2]), t = u / steps, foot = [0, 1].map((k) => lowest[0][k] + ((Math.abs(lowest[1][2] - lowest[0][2]) < 1.5 ? lowest[1] : lowest[2])[k] - lowest[0][k]) * t), x = foot[0] + n[0] * side * 1.5, y = foot[1] + n[1] * side * 1.5, z = ground(x, y, lowest[0][2] + 1.2), eye = [x, y, z + EYE]; if (z < .3 || Math.abs(z - lowest[0][2]) > 3 || z < 1.5 && level(x, y) < -1) continue;      // nobody looks from a float, be it the city's dock or a model's pontoon: water is what one sees there
        const within = indoors(x, y, z);
        for (const turn of [-.6, 0, .6]) for (const tilt of [-.5, -.25, -.06]) {
          const c = Math.cos(turn), q = Math.sin(turn), h = Math.cos(tilt), d = [(-n[0] * c + n[1] * q) * side * h, (-n[1] * c - n[0] * q) * side * h, Math.sin(tilt)], first = glass.ray(eye, d, 6); if (first === Infinity) continue;
          const id = `${Math.round(x / 8)},${Math.round(y / 8)}`, tally = level_.get(id) || { open: 0, shut: 0, at: null, to: null }, wall = solid.ray(eye, d, SEE); if (!within) level_.set(id, tally); if (wall < Infinity) { if (!within && tilt > -.1 && wall < 25) tally.shut++; continue; }
          const again = glass.ray(eye.map((v, k) => v + d[k] * (first + .05)), d, SEE), back = first + .05 + again;                   // behind a second pane one is outside again: a lift, a shelter, the corner of a hall
          let end = 'nothing', r = first; for (; r < SEE; r += .5) { if (r > back) { end = null; break; } const X = eye[0] + d[0] * r, Y = eye[1] + d[1] * r, Z = eye[2] + d[2] * r, g = laid(X, Y, Z + .3) ?? docks.at(X, Y), e = level(X, Y); if (g !== null && g > 0 && Z <= g) { end = null; break; } if (Z <= Math.max(0, e)) { end = e > .3 ? null : 'water'; break; } } if (!end) continue; if (end === 'nothing' && tilt > -.4) { if (!within && tilt > -.1) { tally.open++; tally.at ??= [x, y, z]; tally.to ??= [x + d[0] * 20, y + d[1] * 20]; } continue; }
          const o = bad.get(id) || { n: 0, end, at: [x, y, z] }; o.n++; bad.set(id, o);
        }
      }
    }
    for (const [id, { open, shut, at, to }] of level_) if (open > 2 && shut > open && !bad.has(id)) out.push({ kind: 'wall', name, at, text: `${open} level looks through the glass meet no wall, ${shut} beside them do. One goes towards ${to.map((v) => v.toFixed(0)).join(', ')}` });
    for (const o of bad.values()) if (o.n > 2) out.push({ kind: 'glass', name, at: o.at, text: `${o.n} looks through the glass end on ${o.end}` });

    // --- looks from the air: through glass, past everything, on to the water, while a roof lies above that very place
    const holes = new Map(), tried = new Map(); for (const p of panes) {
      const e = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], f = [p[6] - p[0], p[7] - p[1], p[8] - p[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < .6) continue;
      const m = Math.min(12, Math.ceil(Math.sqrt(l / 2) / 2)); for (let i = 0; i < m; i++) for (let j = 0; j < m - i; j++) {
        const u = (i + .33) / m, v = (j + .33) / m, at = [0, 1, 2].map((k) => p[k] + e[k] * u + f[k] * v), cell = at.map((q) => Math.round(q / 2)).join(), k = tried.get(cell) || 0; if (k > 1 || at[2] < 2) continue; tried.set(cell, k + 1);
        for (const side of [1, -1]) for (const turn of [-.7, 0, .7]) for (const tilt of [.35, .8, 1.25]) {
          const way = Math.hypot(n[0], n[1]) > l * .1 ? Math.atan2(n[1], n[0]) + (side > 0 ? 0 : Math.PI) + turn : turn * 3 + (side > 0 ? 0 : 1), d = [-Math.cos(way) * Math.cos(tilt), -Math.sin(way) * Math.cos(tilt), -Math.sin(tilt)], back = Math.min(20, solid.ray(at, d.map((q) => -q), 20)); if (back < 20) continue;      // the drone would hang in a wall
          const far = at[2] / -d[2], X = at[0] + d[0] * far, Y = at[1] + d[1] * far; if (solid.ray(at, d, far) < Infinity || glass.ray(at.map((q, c) => q + d[c] * .1), d, far) < Infinity || solid.ray([X, Y, .1], [1e-5, 1e-5, 1], 90) === Infinity) continue;
          let dry = false; for (let r = .1; r < far && !dry; r += .5) { const Q = [0, 1, 2].map((c) => at[c] + d[c] * r); dry = Math.max(laid(Q[0], Q[1], Q[2] + .4) ?? -9, docks.at(Q[0], Q[1]) ?? -9, level(Q[0], Q[1])) >= Q[2]; } if (dry || level(X, Y) > .3) continue;
          const id = at.map((q) => Math.round(q / 10)).join(), o = holes.get(id) || { at, n: 0, to: [X, Y] }; o.n++; holes.set(id, o);
        }
      }
    }
    for (const o of holes.values()) if (o.n > 1) out.push({ kind: 'air', name, at: o.at, text: `${o.n} looks down through the glass end on water below the roof, one at ${o.to.map((v) => v.toFixed(0)).join(', ')}` });

    // --- walls below the outer edges of what a model lays on solid ground: from 1.5 m in front of them every height down to the ground must meet something
    const edges = new Map(), k3 = (p) => p.map((v) => Math.round(v * 50)).join(); for (const [a, b, c, under] of s.tiles) for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = [k3(p), k3(q)].sort().join('|'), o = edges.get(k); if (o) o.n++; else edges.set(k, { p, q, under, n: 1 }); }
    const feet = new Map(); for (const { p, q, under, n } of edges.values()) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (n > 1 || under !== null || L < .3) continue; const nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, m = Math.ceil(L / 2);
      for (let i = 0; i < m; i++) {
        const [x, y, z] = [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * (i + .5) / m), X = x + nx * 1.5, Y = y + ny * 1.5; if (land.at(x + nx * .1, y + ny * .1, z + .3, 0) > z - .3) continue;
        if (land.at(X, Y) === null && gone(X, Y) || indoors(X, Y, z)) continue;      // below a building nobody looks
        const low = Math.max(0, ...[.5, 1, 1.5].map((d) => ground(x + nx * d, y + ny * d, z + .1))); let gap = 0, wall = 0; for (let h = z - .3; h > low + .3; h -= .3) if (solid.ray([X, Y, h], [-nx + 1e-5, -ny + 1e-5, 0], 2.2) === Infinity) gap += .3; else if (!gap) wall += .3; if (wall < 1) continue;      // less than that is the edge of a deck on columns
        if (gap > .7) { const id = `${Math.round(x / 12)},${Math.round(y / 12)}`, o = feet.get(id) || { at: [x, y, z], from: [x + nx * 8, y + ny * 8], low, gap: 0, long: 0 }; o.gap = Math.max(o.gap, gap); o.long += L / m; feet.set(id, o); }
      }
    }
    for (const o of feet.values()) if (o.long > 1) out.push({ kind: 'foot', name, at: o.at, text: `${o.long.toFixed(0)} m of wall leave up to ${o.gap.toFixed(1)} m open above the ground in front, seen from ${o.from.map((v) => v.toFixed(0)).join(', ')}` });

    // --- the mapped ground beside a cut: where the model lays nothing at that height, a wall must close the side of the ground
    const sides = new Map(); for (const poly of s.cut) for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.ceil(L); if (L < .3) continue;
      for (let k = 0; k < m; k++) {
        const x = p[0] + (q[0] - p[0]) * (k + .5) / m, y = p[1] + (q[1] - p[1]) * (k + .5) / m; let nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L; if (inside(poly, x + nx * .1, y + ny * .1)) { nx = -nx; ny = -ny; }      // n points away from the model
        const z = level(x + nx * .4, y + ny * .4), X = x - nx, Y = y - ny; if (z < 1.2 || T.ground(x + nx * .8, y + ny * .8) < 1      /* water */ || indoors(x, y, z) || indoors(X, Y, z)) continue;
        const low = Math.max(0, ...[.2, .5, 1].map((d) => land.at(x - nx * d, y - ny * d) ?? 0)); let gap = 0; for (let h = z - .2; h > low + .2; h -= .3) if (solid.ray([X, Y, h], [nx + 1e-5, ny + 1e-5, 0], 1.8) === Infinity) gap += .3;
        if (gap > .7) { const id = `${Math.round(x / 12)},${Math.round(y / 12)}`, o = sides.get(id) || { at: [x, y, z], gap: 0, long: 0 }; o.gap = Math.max(o.gap, gap); o.long += L / m; sides.set(id, o); }
      }
    }
    for (const o of sides.values()) if (o.long > 1) out.push({ kind: 'side', name, at: o.at, text: `${o.long.toFixed(0)} m of the mapped ground end here with up to ${o.gap.toFixed(1)} m of open side below` });

    // --- posts: between knee and head height nothing but the post itself may be in its place
    for (const [x, y, z] of posts) { const g = ground(x, y, z + .5); if (Math.abs(g - z) > .6 || g < .3) continue; const foot = Math.max(g, z), around = [[.3, .02], [-.3, .03], [.02, .3], [.03, -.3]].map(([dx, dy]) => solid.ray([x + dx, y + dy, foot + .5], [1e-4, 1e-4, 1], 2.3)).filter((u) => u < 2.3), up = Math.min(...around); if (around.length > 2) out.push({ kind: 'post', name, at: [x, y, g], text: `something ${(up + .5).toFixed(1)} m up is in the place of a post` }); }
  }
  return out;
}

export const sayOpening = (o) => `${o.kind.padEnd(5)} ${o.name} at ${o.at.slice(0, 2).map((v) => v.toFixed(0)).join(', ')} (z ${o.at[2].toFixed(1)}): ${o.text}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const l = await checkOpenings(process.argv[2], process.argv.slice(3)); for (const o of l) console.log(sayOpening(o)); console.log(['glass', 'air', 'wall', 'foot', 'side', 'post'].map((k) => `${k}: ${l.filter((o) => o.kind === k).length}`).join(', ')); }
