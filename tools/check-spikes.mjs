// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks for corners that lie far from everything around them, in what the game really draws:
//   spike     ground, rock or sand that shoots up at a single place, as a tree on a breakwater did that was taken for stone
//   pit       the same downwards
//   wall      a wall, side or railing beside a raised way whose height jumps from one step along it to the next
//   splinter  a long thin triangle of a hand-made model that touches nothing along its sides: a wrong corner number draws those
// usage: node tools/check-spikes.mjs [city]        SHOW=30 lists more of each kind, TILES=3_7,4_8 only these, JSON=file writes everything
import { readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { triangles } from './check-hanging.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';

const STANDS = new Set([12, 13, 14, 15, 16, 17]);                                     // walls, curbs, rails, docks and their floats end where they end; materials: see M in src/city/tile.worker.js
export const LIMIT = { high: .8, wide: 4, steep: .8, jump: 3, long: 5, thin: .06 };            // metres above everything around it, metres across at most, rise per metre; a splinter: metres, and its width as a part of that
const NAMES = 'road sidewalk grass path sand alley bike plaza gravel forest turf paved curb granite concrete planks metal deck seawalk band brickwalk pebble brick fan slab boards setts blockroad brickroad stripe crossbrick shorerock shoresand'.split(' ');

// which corner leads to which. Corners in one place are one; `use` says which triangles count, by their first corner
function web(pos, idx, use) {
  const id = new Int32Array(pos.length / 3).fill(-1), at = new Map(), first = [], a = [], b = [], whole2 = (v) => Math.round(v * 50);
  const num = (i) => { if (id[i] >= 0) return id[i]; const k = whole2(pos[i * 3]) * 4e10 + whole2(1e3 - pos[i * 3 + 2]) * 2e5 + whole2(pos[i * 3 + 1] + 1e3); let v = at.get(k); if (v === undefined) { at.set(k, v = first.length); first.push(i); } return id[i] = v; };
  for (let q = 0; q < idx.length; q += 3) if (use(idx[q])) { const c = [num(idx[q]), num(idx[q + 1]), num(idx[q + 2])]; for (let k = 0; k < 3; k++) if (c[k] !== c[(k + 1) % 3]) { a.push(c[k]); b.push(c[(k + 1) % 3]); } }
  const from = new Uint32Array(first.length + 1), to = new Uint32Array(a.length * 2); for (const l of [a, b]) for (const v of l) from[v + 1]++; for (let v = 0; v < first.length; v++) from[v + 1] += from[v];
  const free = from.slice(); a.forEach((v, k) => { to[free[v]++] = b[k]; to[free[b[k]]++] = v; }); return { first, from, to };
}

const apart = (a, b, c, at, by) => (a > at + by && b > at + by && c > at + by) || (a < at - by && b < at - by && c < at - by);      // three numbers, all on one side of a place

// whether another surface lies over (way 1) or closely above (way -1) this corner, so that nobody sees it
function hidden({ pos, idx }, x, y, z, way) {
  for (let q = 0; q < idx.length; q += 3) {
    const i = idx[q] * 3, j = idx[q + 1] * 3, k = idx[q + 2] * 3; if (apart(pos[i], pos[j], pos[k], x, .1) || apart(pos[i + 2], pos[j + 2], pos[k + 2], -y, .1)) continue;
    const c = [i, j, k].map((i) => [pos[i] - x, -pos[i + 2] - y, pos[i + 1] - z]); if (c.some((p) => Math.hypot(...p) < .03)) continue;
    const w = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]); if (Math.abs(w) < 1e-4) continue;
    const part = [0, 1, 2].map((k) => { const p = c[(k + 1) % 3], r = c[(k + 2) % 3]; return (p[0] * r[1] - p[1] * r[0]) / w; }), h = part.reduce((s, v, k) => s + v * c[k][2], 0); if (part.some((v, k) => v * Math.abs(w) < -.1 * Math.hypot(c[(k + 1) % 3][0] - c[(k + 2) % 3][0], c[(k + 1) % 3][1] - c[(k + 2) % 3][1]))) continue;
    if (way > 0 ? h > -.02 : h > .1 && h < 2.5) return true;
  }
  return false;
}

// the corners of a surface that everything around them falls away from (way 1), or rises from (way -1)
export function spikes({ pos, mat, idx }, way = 1, L = LIMIT) {
  const { first, from, to } = web(pos, idx, (i) => !mat || !STANDS.has(mat[i * 4])), z = (v) => pos[first[v] * 3 + 1] * way, x = (v) => pos[first[v] * 3], y = (v) => -pos[first[v] * 3 + 2], out = [];
  for (let v = 0; v < first.length; v++) {
    const h = z(v); let top = from[v + 1] > from[v], near = false; for (let e = from[v]; e < from[v + 1] && top; e++) { const w = to[e], q = z(w); if (q > h || q === h && w < v) top = false; else if (h - q > L.high * .5) near = true; } if (!top || !near) continue;
    const seen = new Set([v]), next = [v], rim = new Set(); let hill = false;          // what belongs to its tip, and the first corners below that
    while (next.length && !hill) { const p = next.pop(); for (let e = from[p]; e < from[p + 1] && !hill; e++) { const w = to[e]; if (seen.has(w) || rim.has(w)) continue; if (z(w) <= h - L.high) rim.add(w); else if (z(w) > h || Math.hypot(x(w) - x(v), y(w) - y(v)) > L.wide / 2) hill = true; else { seen.add(w); next.push(w); } } }
    if (hill || rim.size < 3) continue;
    const all = [...rim], fall = all.reduce((s, w) => s + (h - z(w)) / Math.max(Math.hypot(x(w) - x(v), y(w) - y(v)), .3), 0) / all.length, angles = all.map((w) => Math.atan2(y(w) - y(v), x(w) - x(v))).sort((a, b) => a - b), gap = angles.reduce((m, a, k) => Math.max(m, k ? a - angles[k - 1] : a + Math.PI * 2 - angles.at(-1)), 0);
    if (fall >= L.steep && gap < Math.PI * 1.02) out.push({ x: x(v), y: y(v), z: h * way, high: h - Math.max(...all.map(z)), m: mat ? mat[first[v] * 4] : -1 });      // not the end of a slope or a wall: it falls on all sides
  }
  return out;
}

// the places along the edges of raised ways (`dedge` in the tiles) where the height that walls and railings take jumps by more than L.jump within half a metre
export function jumps({ dedge, dedgen, dedgek, meta }, deck, L = LIMIT) {
  const out = []; let o = 0;
  for (let l = 0; l < dedgen.length; o += dedgen[l++]) {
    if ((dedgek[l] & 63) === 10) continue;      // the wall between two decks belongs to both heights
    for (let q = o + 1; q < o + dedgen[l]; q++) {
      const [ax, ay, bx, by] = [dedge[q * 2 - 2], dedge[q * 2 - 1], dedge[q * 2], dedge[q * 2 + 1]].map((v, k) => v / 50 + (k % 2 ? meta.y : meta.x)), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
      for (let k = 1, was = deck(ax, ay); k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, z = deck(x, y), high = z === null || was === null ? 0 : Math.abs(z - was); was = z; if (high > L.jump && !out.some((s) => Math.hypot(s.x - x, s.y - y) < 4)) out.push({ x, y, high }); }
    }
  }
  return out;
}

// t: nine numbers for each triangle, metres east, north and up. The long thin ones with nothing at either of their long sides
export function splinters(t, L = LIMIT) {
  const out = [], side = (a, b) => Math.hypot(t[a] - t[b], t[a + 1] - t[b + 1], t[a + 2] - t[b + 2]), cells = new Map(), cell = (x, y) => Math.floor(x / 4) * 65536 + Math.floor(y / 4);      // which triangles pass over each 4 x 4 m
  const sort = () => { for (let q = 0; q < t.length; q += 9) { const [w, e, s, n] = [Math.min(t[q], t[q + 3], t[q + 6]), Math.max(t[q], t[q + 3], t[q + 6]), Math.min(t[q + 1], t[q + 4], t[q + 7]), Math.max(t[q + 1], t[q + 4], t[q + 7])].map((v, k) => Math.floor((v + (k % 2 ? .2 : -.2)) / 4)); for (let i = w; i <= e; i++) for (let j = s; j <= n; j++) { const c = i * 65536 + j, l = cells.get(c); if (l) l.push(q); else cells.set(c, [q]); } } };
  const touched = (p, own) => {
    if (!cells.size) sort(); for (const q of cells.get(cell(p[0], p[1])) || []) {
      if (q === own || apart(t[q], t[q + 3], t[q + 6], p[0], .2) || apart(t[q + 1], t[q + 4], t[q + 7], p[1], .2) || apart(t[q + 2], t[q + 5], t[q + 8], p[2], .2)) continue;
      const u = [0, 1, 2].map((k) => t[q + 3 + k] - t[q + k]), v = [0, 1, 2].map((k) => t[q + 6 + k] - t[q + k]), w = p.map((c, k) => c - t[q + k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), D = uu * vv - uv * uv; if (D < 1e-12) continue;
      const a = (dot(w, u) * vv - dot(w, v) * uv) / D, b = (dot(w, v) * uu - dot(w, u) * uv) / D, e = .1 / Math.sqrt(Math.min(uu, vv)); if (a > -e && b > -e && a + b < 1 + e && Math.hypot(...w.map((c, k) => c - a * u[k] - b * v[k])) < .2) return true;
    }
    return false;
  };
  for (let q = 0; q < t.length; q += 9) {
    const ends = [[q, q + 3], [q + 3, q + 6], [q + 6, q]], l = ends.map(([a, b]) => side(a, b)), long = Math.max(...l); if (!(long >= L.long)) continue;
    const s = (l[0] + l[1] + l[2]) / 2, thin = 2 * Math.sqrt(Math.max(0, s * (s - l[0]) * (s - l[1]) * (s - l[2]))) / long; if (thin < .01 || thin > long * L.thin) continue;
    if (ends.every(([a, b], k) => l[k] < long * .6 || [.3, .55, .8].every((f) => !touched([0, 1, 2].map((i) => t[a + i] + (t[b + i] - t[a + i]) * f), q)))) out.push({ x: t[q], y: t[q + 1], z: t[q + 2], long, thin });
  }
  return out;
}

const unpacked = (g) => { if (g.pos) return g; const n = g.place.length / 4, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const c = (i / 128 | 0) * 4; for (let a = 0; a < 3; a++) pos[i * 3 + a] = g.table[c + a] + g.place[i * 4 + a] * g.table[c + 3]; } return { ...g, pos }; };
async function look({ city, part, of, only }) {
  const base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base), found = [], round = (v) => +v.toFixed(1);
  const [west, south, east, north] = man.extent, rim = (x, y) => Math.min(x - west, east - x, y - south, north - y) < 2;
  let got = null; globalThis.postMessage = (o) => { if (o.ground || o.light || o.error) got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel, tuck: true } } });
  for (const [k, [i, j]] of man.tiles.entries()) {
    const id = `${i}_${j}`; if (k % of !== part || only && !only.includes(id)) continue; await globalThis.onmessage({ data: { id, url: new URL(`tiles/${id}.bin`, base).href, shells: false } }); const d = got; if (d.error) throw new Error(d.error);
    const near = [d.ground, d.light].filter((g) => g?.idx).map(unpacked), far = d.ground.mid ? [{ ...near[0], idx: d.ground.mid }] : [];                // close by, and as it is drawn from further away
    for (const all of [near, far]) for (const g of all) for (const way of [1, -1]) for (const s of spikes(g, way)) {
      const x = d.x + s.x, y = d.y + s.y; if (rim(x, y) || found.some((f) => Math.hypot(f.x - x, f.y - y) < 2) || all.some((o) => hidden(o, s.x, s.y, s.z, way))) continue;
      found.push({ kind: way > 0 ? 'spike' : 'pit', x: round(x), y: round(y), high: s.high, what: `${NAMES[s.m] ?? 'ground'} ${s.high.toFixed(1)} m ${way > 0 ? 'above' : 'below'} everything around it${all === far ? ', seen from afar' : ''}` });
    }
    for (const s of jumps(raw(`tiles/${id}.bin`), (x, y) => T.deck(x, y))) if (!rim(s.x, s.y)) found.push({ kind: 'wall', x: round(s.x), y: round(s.y), high: s.high, what: `the edge of a raised way jumps by ${s.high.toFixed(1)} m` });
  }
  if (!only) for (const [k, name] of (man.models || []).entries()) if (k % of === part) {
    const s = new Site(T); (await import(new URL(`../cities/${city}/models/${name}.js`, import.meta.url).href)).build(s); whole(s); for (const p of splinters(triangles(s.finish()))) found.push({ kind: 'splinter', x: round(p.x), y: round(p.y), high: p.long, what: `${name}: a splinter ${p.long.toFixed(1)} m long and ${Math.round(p.thin * 100)} cm wide, ${p.z.toFixed(1)} m up` });
  }
  return found;
}

export async function checkSpikes(city = 'vancouver', of = Math.min(4, cpus().length), only = process.env.TILES?.split(',')) {
  const parts = of < 2 ? [await look({ city, part: 0, of: 1, only })] : await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { spikes: true, city, part, of, only } }); w.once('message', ok); w.once('error', no); })));
  return parts.flat().sort((a, b) => b.high - a.high);
}

if (!isMainThread && workerData?.spikes) parentPort.postMessage(await look(workerData));
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const found = await checkSpikes(process.argv[2]); if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(found));
  for (const kind of ['spike', 'pit', 'wall', 'splinter']) { const l = found.filter((f) => f.kind === kind); console.log(`${kind}: ${l.length}`); for (const f of l.slice(0, +process.env.SHOW || 12)) console.log(`   ${f.x}, ${f.y}: ${f.what}`); }
}
