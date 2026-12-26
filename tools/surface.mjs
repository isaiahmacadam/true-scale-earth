// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Writes the tops of all buildings and landmarks as the game draws them, for tools/check_shapes.py.
// usage: node tools/surface.mjs <city> <output folder>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';
import { Site } from '../src/world/site.js';
import { whole } from '../src/world/later.js';

const [city = 'vancouver', out = `.cache/${city}/shapes`] = process.argv.slice(2), base = new URL(`../public/data/${city}/`, import.meta.url), CELL = 1;
const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const man = JSON.parse(readFileSync(new URL('city.json', base))), [X0, Y0, X1, Y1] = man.extent, W = Math.round((X1 - X0) / CELL), H = Math.round((Y1 - Y0) / CELL);
const top = new Float32Array(W * H).fill(-99), low = new Float32Array(W * H), owner = new Uint16Array(W * H), list = [null], trees = [], terr = raw('terrain.bin'), T = landOf(terr, man, base);

// highest point of a triangle set in every cell whose middle it covers. The old town alone has millions of triangles, most of them too small to cover one
const { min, max, ceil, floor, abs } = Math;
function drape(pos, idx, own, dx = 0, dy = 0) {
  for (let t = 0; t < idx.length; t += 3) {
    const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3, ax = pos[A] + dx, bx = pos[B] + dx, cx = pos[C] + dx, i0 = max(0, ceil((min(ax, bx, cx) - X0) / CELL - .5)), i1 = min(W - 1, floor((max(ax, bx, cx) - X0) / CELL - .5)); if (i1 < i0) continue;
    const ay = dy - pos[A + 2], by = dy - pos[B + 2], cy = dy - pos[C + 2], j0 = max(0, ceil((min(ay, by, cy) - Y0) / CELL - .5)), j1 = min(H - 1, floor((max(ay, by, cy) - Y0) / CELL - .5)); if (j1 < j0) continue;
    const w = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (abs(w) < 1e-6) continue; const az = pos[A + 1], bz = pos[B + 1], cz = pos[C + 1];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + .5) * CELL, y = Y0 + (j + .5) * CELL, u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / w, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / w;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const z = u * az + v * bz + (1 - u - v) * cz, q = j * W + i; if (z > top[q]) { top[q] = z; owner[q] = own; }
    }
  }
}
// the cells whose middle an outline covers, row by row
function* inside(ring) {
  const ys = ring.map((p) => p[1]); for (let r = Math.max(0, Math.floor(Math.min(...ys) - Y0)); r <= Math.min(H - 1, Math.max(...ys) - Y0); r++) {
    const y = Y0 + r + .5, cut = []; ring.forEach(([ax, ay], k) => { const [bx, by] = ring[(k + 1) % ring.length]; if ((ay > y) !== (by > y)) cut.push(ax + (y - ay) / (by - ay) * (bx - ax)); }); cut.sort((s, t) => s - t);
    for (let k = 0; k + 1 < cut.length; k += 2) for (let c = Math.max(0, Math.ceil(cut[k] - X0 - .5)); X0 + c + .5 < cut[k + 1] && c < W; c++) yield r * W + c;
  }
}
let got = null; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
for (const [i, j] of man.tiles) {
  const url = new URL(`tiles/${i}_${j}.bin`, base); await globalThis.onmessage({ data: { id: `${i}_${j}`, url: url.href } }); if (got.error) throw new Error(got.error);
  for (let k = 0; k < got.trees.length; k += 6) trees.push([+got.trees[k].toFixed(1), +got.trees[k + 1].toFixed(1), +got.trees[k + 4].toFixed(1)]);
  // building outlines, so that every roof cell knows its building
  const d = raw(`tiles/${i}_${j}.bin`), first = list.length, box = Array.from(d.bstyle, () => [1e9, 1e9, -1e9, -1e9]); let q = 0, o = 0;
  const { pos, idx } = got.build, rings = Array.from(d.bstyle, () => []);
  for (let p = 0; p < d.pb.length; p++) for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([d.xy[o] / 50 + got.x, d.xy[o + 1] / 50 + got.y]); rings[d.pb[p]].push(ring); }
  let mr = 0; for (let m = 0; m < d.mb.length; m += 5) { const n = d.mb[m + 3]; rings[d.mb[m]].push(Array.from({ length: n }, (_, k) => [d.mr[(mr + k) * 3] + got.x, d.mr[(mr + k) * 3 + 1] + got.y])); mr += n; }
  drape(pos, idx, 65535, got.x, got.y);
  rings.forEach((set, b) => {
    for (const [x, y] of set.flat()) { const e = box[b]; e[0] = Math.min(e[0], x); e[1] = Math.min(e[1], y); e[2] = Math.max(e[2], x); e[3] = Math.max(e[3], y); }
    if (!set.length) { list.push(null); return; } const [x0, y0, x1, y1] = box[b]; list.push({ at: [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)], what: 'building' });
    for (const ring of set) for (const q of inside(ring)) if (owner[q]) owner[q] = first + b;
  });
}
// What is only put together near the camera counts too: whole streets of the old town, churches and sheds are built that way. Where the file of a
// model lists its buildings, with their outline or the faces of their roof, each one comes into the list by itself, after all models
const rows = [];
for (const name of man.models) {
  const { build, at } = await import(`../cities/${city}/models/${name}.js`), file = new URL(`../cities/${city}/models/${name}.json`, import.meta.url), told = existsSync(file) && JSON.parse(readFileSync(file)).buildings, site = new Site(T); build(site); whole(site); list.push({ at: at ? [Math.round(at.x), Math.round(at.y)] : null, what: name });
  for (const kit of [site.kit, site.glass]) for (const g of kit.parts) drape(g.attributes.position.array, g.index.array, list.length - 1);
  for (const b of told || []) if (b.o || b.f) rows.push([b, list.length - 1]);
}
for (const [{ o, f, seen, known }, model] of rows) {
  const rings = (o ? [o] : f).map((ring) => ring.map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)])), at = [0, 1].map((k) => { const v = rings.flat().map((p) => p[k]); return Math.round((Math.min(...v) + Math.max(...v)) / 2); });
  list.push({ at, what: 'building in an old street', seen: !!seen, known: !!known, rings }); for (const ring of rings) for (const q of inside(ring)) if (owner[q] === model) owner[q] = list.length - 1;
}
for (let k = 0, j = 0; j < H; j++) for (let i = 0; i < W; i++, k++) low[k] = T.ground(X0 + (i + .5) * CELL, Y0 + (j + .5) * CELL);
for (let k = 0; k < owner.length; k++) if (owner[k] === 65535) owner[k] = 0;
mkdirSync(out, { recursive: true }); for (const [n, a] of [['top', top], ['ground', low], ['owner', owner]]) writeFileSync(`${out}/${n}.bin`, a);
writeFileSync(`${out}/about.json`, JSON.stringify({ w: W, h: H, cell: CELL, extent: man.extent, list, trees }));
