// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Writes the tops of all buildings and landmarks as the game draws them, for tools/check_shapes.py.
// usage: node tools/surface.mjs <city> <output folder>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from '../src/city/format.js';
import { landOf } from './rock.mjs';
import { Site } from '../src/world/site.js';

const [city = 'vancouver', out = `.cache/${city}/shapes`] = process.argv.slice(2), base = new URL(`../public/data/${city}/`, import.meta.url), CELL = 1;
const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const man = JSON.parse(readFileSync(new URL('city.json', base))), [X0, Y0, X1, Y1] = man.extent, W = Math.round((X1 - X0) / CELL), H = Math.round((Y1 - Y0) / CELL);
const top = new Float32Array(W * H).fill(-99), low = new Float32Array(W * H), owner = new Uint16Array(W * H), list = [null], trees = [], terr = raw('terrain.bin'), T = landOf(terr, man, base);

// highest point of a triangle set in every cell whose middle it covers
function drape(tris, own) {
  for (const [a, b, c] of tris) {
    const w = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(w) < 1e-6) continue;
    const span = (k, o, n) => [Math.max(0, Math.ceil((Math.min(a[k], b[k], c[k]) - o) / CELL - .5)), Math.min(n - 1, Math.floor((Math.max(a[k], b[k], c[k]) - o) / CELL - .5))], [i0, i1] = span(0, X0, W), [j0, j1] = span(1, Y0, H);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + .5) * CELL, y = Y0 + (j + .5) * CELL, u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / w, v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / w;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const z = u * a[2] + v * b[2] + (1 - u - v) * c[2], q = j * W + i; if (z > top[q]) { top[q] = z; owner[q] = own; }
    }
  }
}
const corners = (pos, idx, dx = 0, dy = 0) => Array.from({ length: idx.length / 3 }, (_, t) => [0, 1, 2].map((k) => { const v = idx[t * 3 + k] * 3; return [pos[v] + dx, -pos[v + 2] + dy, pos[v + 1]]; }));

let got = null; globalThis.postMessage = (o) => { got = o; }; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u)));
await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
for (const [i, j] of man.tiles) {
  const url = new URL(`tiles/${i}_${j}.bin`, base); await globalThis.onmessage({ data: { id: `${i}_${j}`, url: url.href } }); if (got.error) throw new Error(got.error); if (!got.trees) continue;      // a square without anything on it
  for (let k = 0; k < got.trees.length; k += 6) trees.push([+got.trees[k].toFixed(1), +got.trees[k + 1].toFixed(1), +got.trees[k + 4].toFixed(1)]);
  // building outlines, so that every roof cell knows its building
  const d = raw(`tiles/${i}_${j}.bin`), first = list.length, box = Array.from(d.bstyle, () => [1e9, 1e9, -1e9, -1e9]); let q = 0, o = 0;
  const { pos, idx } = got.build, tris = corners(pos, idx, got.x, got.y), rings = Array.from(d.bstyle, () => []);
  for (let p = 0; p < d.pb.length; p++) for (let r = 0; r < d.pr[p]; r++) { const ring = []; for (let n = d.rn[q++]; n > 0; n--, o += 2) ring.push([d.xy[o] / 50 + got.x, d.xy[o + 1] / 50 + got.y]); rings[d.pb[p]].push(ring); }
  let mr = 0; for (let m = 0; m < d.mb.length; m += 5) { const n = d.mb[m + 3]; rings[d.mb[m]].push(Array.from({ length: n }, (_, k) => [d.mr[(mr + k) * 3] + got.x, d.mr[(mr + k) * 3 + 1] + got.y])); mr += n; }
  drape(tris, 65535);
  rings.forEach((set, b) => {
    for (const [x, y] of set.flat()) { const e = box[b]; e[0] = Math.min(e[0], x); e[1] = Math.min(e[1], y); e[2] = Math.max(e[2], x); e[3] = Math.max(e[3], y); }
    if (!set.length) { list.push(null); return; } const [x0, y0, x1, y1] = box[b]; list.push({ at: [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)], what: 'building' });
    for (const ring of set) for (let r = Math.max(0, Math.floor((y0 - Y0) / CELL)); r <= Math.min(H - 1, (y1 - Y0) / CELL); r++) {
      const y = Y0 + (r + .5) * CELL, cut = []; ring.forEach(([ax, ay], k) => { const [bx, by] = ring[(k + 1) % ring.length]; if ((ay > y) !== (by > y)) cut.push(ax + (y - ay) / (by - ay) * (bx - ax)); }); cut.sort((s, t) => s - t);
      for (let k = 0; k + 1 < cut.length; k += 2) for (let c = Math.max(0, Math.ceil((cut[k] - X0) / CELL - .5)); X0 + (c + .5) * CELL < cut[k + 1] && c < W; c++) if (owner[r * W + c]) owner[r * W + c] = first + b;
    }
  });
}
for (const name of man.models) {
  const { build, at } = await import(`../cities/${city}/models/${name}.js`), site = new Site(T); build(site); list.push({ at: at ? [Math.round(at.x), Math.round(at.y)] : null, what: name });
  for (const kit of [site.kit, site.glass]) for (const g of kit.parts) drape(corners(g.attributes.position.array, g.index.array), list.length - 1);
}
for (let k = 0, j = 0; j < H; j++) for (let i = 0; i < W; i++, k++) low[k] = T.ground(X0 + (i + .5) * CELL, Y0 + (j + .5) * CELL);
for (let k = 0; k < owner.length; k++) if (owner[k] === 65535) owner[k] = 0;
mkdirSync(out, { recursive: true }); for (const [n, a] of [['top', top], ['ground', low], ['owner', owner]]) writeFileSync(`${out}/${n}.bin`, a);
writeFileSync(`${out}/about.json`, JSON.stringify({ w: W, h: H, cell: CELL, extent: man.extent, list, trees }));
