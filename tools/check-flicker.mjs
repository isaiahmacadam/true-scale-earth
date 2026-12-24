// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Finds places where two surfaces that look different lie in one plane, so that they flicker as the camera moves: walls and
// roofs of the generated buildings, also across the border of two map tiles, and faces of the hand-made models that rank.js
// could not put in order.
// usage: node tools/check-flicker.mjs [city]        lists the places, the largest first
import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js'; import { rank } from '../src/world/rank.js'; import { whole } from '../src/world/later.js'; import { twins } from './twins.mjs';

export async function checkFlicker(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), spots = [];
  const add = (where, pos, kind, least, x0 = 0, z0 = 0, only = null) => { for (const [area, x, y, z, a, b] of twins(pos, kind, { least })) { if (only && !only(a, b)) continue; const p = { where, area, x: Math.round(x + x0), y: Math.round(-z - z0), z: +y.toFixed(1) }, n = spots.find((s) => s.where === where && Math.hypot(s.x - p.x, s.y - p.y) < 12); if (n) n.area += area; else spots.push(p); } };
  const squares = new Map(), SQUARE = 80, file = (tile, pos, kind, x0, z0) => { for (let t = 0; t < kind.length; t++) { const p = Array.from(pos.subarray(t * 9, t * 9 + 9), (v, i) => v + [x0, 0, z0][i % 3]), X = Math.floor((p[0] + p[3] + p[6]) / 3 / SQUARE), Z = Math.floor((p[2] + p[5] + p[8]) / 3 / SQUARE), key = `${X},${Z}`, l = squares.get(key), q = { tile, kind: `${tile} ${kind[t]}`, p: p.map((v, i) => v - [X * SQUARE, 0, Z * SQUARE][i % 3]) }; l ? l.push(q) : squares.set(key, [q]); } };
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  for (const [i, j] of man.tiles) {
    await globalThis.onmessage({ data: { id: '', url: new URL(`tiles/${i}_${j}.bin`, base).href } }); const { idx, pos: p, sty, col } = got.build, pos = new Float32Array(idx.length * 3), kind = []; for (let k = 0; k < idx.length; k++) pos.set(p.subarray(idx[k] * 3, idx[k] * 3 + 3), k * 3);
    for (let k = 0; k < idx.length; k += 3) { const v = idx[k] * 4; kind.push([sty[v], ...col.subarray(v, v + 3), col[v + 3] ? 'roof' : v].join()); } add('buildings', pos, kind, .3, got.x, -got.y); file(`${i}_${j}`, pos, kind, got.x, -got.y);       // the windows of every wall start somewhere else, so no two walls look the same
  }
  // the tiles are drawn one by one, so buildings of two tiles that share a wall never meet above: compare them square by square
  for (const [key, l] of squares) { if (new Set(l.map((t) => t.tile)).size < 2) continue; const [X, Z] = key.split(',').map((v) => v * SQUARE), own = l.map((t) => t.tile); add('buildings of two tiles', Float32Array.from(l.flatMap((t) => t.p)), l.map((t) => t.kind), .3, X, Z, (a, b) => own[a] !== own[b]); }
  globalThis.fetch = real; const T = landOf(terr, man, base);
  for (const name of JSON.parse(readFileSync(new URL(`../cities/${city}/landmarks.json`, import.meta.url)))._models?.files || []) {
    const { build } = await import(`../cities/${city}/models/${name}.js`), s = new Site(T), pos = [], kind = [], look = []; build(s); whole(s); if (s.kit.parts.length) rank(s.kit.parts);
    for (const [glass, l] of [[0, s.kit.parts], [1, s.glass.parts]]) for (const g of l) { const p = g.attributes.position.array, c = g.attributes.color.array, k = g.attributes.kit.array, x = g.index.array; for (let i = 0; i < x.length; i += 3) { for (let j = 0; j < 3; j++) pos.push(p[x[i + j] * 3], p[x[i + j] * 3 + 1], p[x[i + j] * 3 + 2]); const v = x[i]; look.push([...c.subarray(v * 3, v * 3 + 3)].map((q) => q.toFixed(2)).join()); kind.push(glass || Math.floor(Math.min(k[x[i] * 4], k[x[i + 1] * 4], k[x[i + 2] * 4]) / 2)); } }
    for (const r of new Set(kind)) { const on = kind.map((k, i) => k === r ? i : -1).filter((i) => i >= 0); add(name, Float64Array.from(on.flatMap((i) => pos.slice(i * 9, i * 9 + 9))), on.map((i) => look[i]), .1); }
  }
  return spots.sort((a, b) => b.area - a.area);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const spots = await checkFlicker(process.argv[2]); console.log(`${spots.length} places, ${spots.reduce((s, p) => s + p.area, 0).toFixed(0)} m² in all`); for (const s of spots.slice(0, +process.env.SHOW || 20)) console.log(`${s.area.toFixed(1)} m²`.padStart(9), `${s.where} at ${s.x}, ${s.y} (z ${s.z})`); }
