// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shore as a swimmer sees it: every metre where the land ends above the water is looked at from the water. The look has to meet
// something, the map's own wall, the granite of the seawall, a hand-made model or the slope of the shore. Where it meets nothing one
// looks in below the ground. A model that laid rock in the water once took 32 m of the wall behind it away.
// usage: node tools/check-waterside.mjs [city]        SHOW=40 lists more, NEAR=x,y,r only there
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { foreOf } from '../src/city/distant.js'; import { gather } from './check-openings.mjs'; import { surfaces } from './check-shore.mjs';

const N = 800, S = 401, KERB = .15, WATER = .35, NONE = 255;
const DROP = .5, OUT = 1.6, IN = 2.2, LONG = 2;            // m: a lower edge shows nothing, how far out the look begins, how far behind the edge it may end, and how long an opening has to be

export const LIMIT = 110;                                      // m that may stay open: what the present map has, at beaches and beside models. The next map closes them

export async function checkWaterside(city = 'vancouver', near = null) {
  const { T, solid, land, docks } = await gather(city), base = new URL(`../public/data/${city}/`, import.meta.url), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base)));
  if (existsSync(new URL('seawall.bin', base))) { const { runsOf } = await import('../src/world/seawall.js'); for (const w of runsOf(raw('seawall.bin')).walls) for (let i = 1; i < w.length; i++) { const [a, b] = [w[i - 1], w[i]], p = [a[0], a[1], -4], q = [b[0], b[1], -4], r = [b[0], b[1], b[2] + KERB + .3], s = [a[0], a[1], a[2] + KERB + .3]; solid.add([...p, ...q, ...r]); solid.add([...p, ...r, ...s]); } }
  // the low walls behind some beaches, x and y in fifths of a metre, see walls() in src/world/beach.js
  if (existsSync(new URL('beaches.bin', base))) { const w = raw('beaches.bin').wall || []; for (let i = 0; i + 3 < w.length; i += 2) if (w[i] !== -32768 && w[i + 2] !== -32768) { const [a, b, c, e] = [0, 1, 2, 3].map((k) => w[i + k] / 5), z = T.ground(a, b) + .65; solid.add([a, b, -4, c, e, -4, c, e, z]); solid.add([a, b, -4, c, e, z, a, b, z]); } }
  const open = []; let metres = 0;
  for (const [i, j] of man.tiles) {
    const d = raw(`tiles/${i}_${j}.bin`), { x: ox, y: oy } = d.meta; if (near && (Math.abs(ox + 200 - near[0]) > 200 + near[2] || Math.abs(oy + 200 - near[1]) > 200 + near[2])) continue;
    const m = surfaces(d), z = new Float32Array(S * S).fill(-9); if (d.fore?.length) foreOf(d.fore).forEach((v, k) => { if (v) z[k] = (v & 1023) / 100 - 1; });
    const strip = (x, y) => { const a = Math.floor(x - ox), b = Math.floor(y - oy); let h = -9; for (const q of [0, 1]) for (const r of [0, 1]) if (a + q >= 0 && b + r >= 0 && a + q < S && b + r < S) h = Math.max(h, z[(b + r) * S + a + q]); return h; }, bare = (u, v) => u < 0 || v < 0 || u >= N || v >= N || m[v * N + u] === NONE;
    for (let v = 1; v < N - 1; v++) for (let u = 1; u < N - 1; u++) {
      if (bare(u, v) || !(bare(u + 1, v) || bare(u - 1, v) || bare(u, v + 1) || bare(u, v - 1))) continue;
      // which way the water lies, from all the empty squares within 2 m
      let nx = 0, ny = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (u + a >= 0 && v + b >= 0 && u + a < N && v + b < N && bare(u + a, v + b)) { nx += a; ny += b; } const l = Math.hypot(nx, ny); if (l < 1) continue; nx /= l; ny /= l;
      const x = ox + (u + .5) / 2, y = oy + (v + .5) / 2, top = T.level(x, y) + KERB; if (near && Math.hypot(x - near[0], y - near[1]) > near[2]) continue; const X = x + nx * OUT, Y = y + ny * OUT;
      if (T.ground(X + nx * 2, Y + ny * 2) > 1.2 || T.deck?.(X, Y) != null) continue;                              // no water there
      // where the shore's own rock or sand reaches the edge it closes it; whether it fits there to the hand is up to check-shore.mjs
      const low = Math.max(WATER, strip(x, y), strip(x + nx, y + ny), land.at(X, Y) ?? -9, land.at(x + nx * .7, y + ny * .7) ?? -9); if (top - low < DROP) continue; metres += .5;
      let miss = 0; for (const t of [.3, .55, .8]) if (solid.ray([X, Y, low + (top - low) * t], [-nx + 1e-5, -ny + 1e-5, 0], OUT + IN) === Infinity) miss++; if (miss > 1) open.push([x, y, top - low, nx, ny]);
    }
  }
  const found = []; for (const [x, y, h, ...way] of open) { const o = found.find((f) => f.of.some(([a, b]) => Math.hypot(a - x, b - y) < 3)); if (o) { o.of.push([x, y, h, ...way]); o.high = Math.max(o.high, h); } else found.push({ of: [[x, y, h, ...way]], high: h }); }
  const places = found.map(({ of, high }) => ({ at: of[of.length >> 1].slice(0, 2), way: of[of.length >> 1].slice(3), long: of.length / 2, high })).filter((o) => o.long >= LONG).sort((a, b) => b.long - a.long); return { metres, places };
}
export const sayWaterside = (o) => `${o.long.toFixed(0)} m at ${o.at.map((v) => v.toFixed(0)).join(',')}, up to ${o.high.toFixed(1)} m high`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { metres, places } = await checkWaterside(process.argv[2], process.env.NEAR?.split(',').map(Number)); console.log(`${metres.toFixed(0)} m of land above the water, ${places.reduce((n, o) => n + o.long, 0).toFixed(0)} m of it open below, in ${places.length} places`);
  for (const o of places.slice(0, +(process.env.SHOW || 12))) console.log(`      ${sayWaterside(o)}`); process.exitCode = places.reduce((n, o) => n + o.long, 0) > LIMIT ? 1 : 0;
}
