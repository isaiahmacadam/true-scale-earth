// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// No ordinary building stands in open water. Maps draw boat sheds, floating offices and terminals like houses; without a look of their own
// they get an office front that goes down into the sea. A building may stand in the water when a dock or a pier runs along it.
// Whoever stands on a pier on piles has the ground floor at its deck and not in the water below it.
// The second list: buildings of the map that stand inside a hand-made one, because nobody named them in landmarks.json.
// usage: node tools/check-afloat.mjs [city]
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { Site } from '../src/world/site.js'; import { landOf } from './rock.mjs';

const WET = .65, DOCK = .2, HIDDEN = .6, CELL = 20, DEEP = 1.2;      // shares: of the outline that stands in water, of a dock along it, of a footprint below somebody's roof; m: squares of the map, a front door below the deck it should stand on
const within = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const box = (p) => [0, 1].flatMap((k) => { const v = p.map((q) => q[k]); return [Math.min(...v), Math.max(...v)]; });

// The outlines of all parts of all buildings in a tile, in metres, with the heights of their feet and tops. A foot of zero and a top of zero is no building.
export function* parts(f, X, Y) {
  for (let p = 0, q = 0, o = 0; p < f.pb.length; p++) { let ring = null; for (let r = 0; r < f.pr[p]; r++) { const g = []; for (let c = f.rn[q++]; c > 0; c--, o += 2) g.push([X + f.xy[o] / 50, Y + f.xy[o + 1] / 50]); ring ??= g; } yield { ring, front: f.bz[f.pb[p] * 4] / 100 - 20, foot: f.pz[p * 2] / 100 - 20, top: f.pz[p * 2 + 1] / 100 - 20 }; }
}
// How much of an outline stands in water and how much has a dock beside it, looked at 1.5 m to either side of every edge.
export function around(ring, wet, dock) {
  let n = 0, w = 0, d = 0; ring.forEach(([x, y], k) => { const [u, v] = ring[(k + 1) % ring.length], l = Math.hypot(u - x, v - y); if (l < 1) return; for (const s of [1.5, -1.5]) { const a = (x + u) / 2 + s * (v - y) / l, b = (y + v) / 2 - s * (u - x) / l; n++; w += wet(a, b); d += dock(a, b); } });
  return n ? [w / n, d / n] : [0, 0];
}

export async function checkAfloat(city = 'vancouver', base = new URL(`../public/data/${city}/`, import.meta.url)) {
  const raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, base))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', base))), terr = raw('terrain.bin'), T = landOf(terr, man, base);
  let got = null; globalThis.postMessage = (o) => { got = o; }; const real = globalThis.fetch; globalThis.fetch = async (u) => new Response(readFileSync(new URL(u))); await import('../src/city/tile.worker.js'); await globalThis.onmessage({ data: { init: { terrain: terr, extent: man.extent, sea: man.seaLevel } } });
  // the roofs of all hand-made models, by squares of the map
  const made = new Map(); for (const name of man.models) {
    const f = new URL(`../cities/${city}/models/${name}.js`, import.meta.url); if (!existsSync(f)) continue; const s = new Site(T); (await import(f.href)).build(s);
    for (let k = 0; k < s.roofs.length;) { const z = s.roofs[k], rise = s.roofs[k + 1], n = s.roofs[k + 2], p = Array.from({ length: n }, (_, i) => [s.roofs[k + 3 + i * 2], s.roofs[k + 4 + i * 2]]); k += 4 + n * 2; const [a, b, c, d] = box(p); if (rise < 0 || b - a > 400 || d - c > 400) continue; for (let i = Math.floor(a / CELL); i <= b / CELL; i++) for (let j = Math.floor(c / CELL); j <= d / CELL; j++) { const key = `${i},${j}`; if (!made.has(key)) made.set(key, []); made.get(key).push([name, z, p]); } }
  }
  const file = new URL(`../cities/${city}/models/wharves.json`, import.meta.url), piers = (existsSync(file) ? JSON.parse(readFileSync(file)).wharves : []).map(([z, p]) => [z, p, box(p)]);
  const afloat = [], twice = [], sunk = []; let count = 0;
  for (const [i, j] of man.tiles) {
    const X = man.grid[0] + i * man.tile, Y = man.grid[1] + j * man.tile; let d = null;      // the docks of a tile are looked up only where a building stands in water
    const wet = (x, y) => T.ground(x, y) < man.seaLevel - .45, dock = (x, y) => { const u = (x - X) * 2 | 0, v = (y - Y) * 2 | 0, k = v * 800 + u; return T.deck(x, y) !== null || (u >= 0 && v >= 0 && u < 800 && v < 800 && !!d.pier && !!((d.pier[k >> 3] >> (k & 7)) & 1)); };
    for (const { ring, front, foot, top } of parts(raw(`tiles/${i}_${j}.bin`), X, Y)) {
      if (top - foot < .5) continue; count++; const [a, b, c, e] = box(ring), at = { x: Math.round((a + b) / 2), y: Math.round((c + e) / 2), high: Math.round((top - foot) * 10) / 10 }, [w] = around(ring, wet, () => 0);
      if (w > WET && foot < man.seaLevel) { if (!d) { await globalThis.onmessage({ data: { id: `${i}_${j}`, url: new URL(`tiles/${i}_${j}.bin`, base).href } }); if (got.error) throw new Error(got.error); d = got; } if (around(ring, wet, dock)[1] < DOCK) afloat.push(at); }
      const mid = [at.x, at.y], pier = piers.find(([, p, [u, v, r, s]]) => mid[0] > u && mid[0] < v && mid[1] > r && mid[1] < s && within(p, ...mid) && within(ring, ...mid)); if (pier && front < pier[0] - DEEP && top > pier[0]) sunk.push({ ...at, deck: pier[0], front });
      const step = Math.max(1, (b - a) / 12), by = {}; let n = 0; for (let x = a + step / 2; x < b; x += step) for (let y = c + step / 2; y < e; y += step) if (within(ring, x, y)) { n++; const hit = made.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`)?.find(([, z, p]) => z > foot + 2 && within(p, x, y)); if (hit) by[hit[0]] = (by[hit[0]] || 0) + 1; }
      for (const [name, m] of Object.entries(by)) if (m / n > HIDDEN) twice.push({ ...at, name });
    }
  }
  globalThis.fetch = real; const once = (l) => [...new Map(l.map((o) => [`${o.x},${o.y}`, o])).values()]; return { count, afloat: once(afloat), twice: once(twice), sunk: once(sunk) };
}
export const sayAfloat = (o) => `at ${o.x}, ${o.y}: ${o.deck ? `stands on a pier ${o.deck} m high with its ground floor at ${o.front.toFixed(1)} m, see on_piers() in pipeline/planks.py` : o.name ? `stands inside ${o.name}, name it in landmarks.json` : `${o.high} m high, stands in open water: a boat shed or a floating office, see docs/SHEDS.md`}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) { const { count, afloat, twice, sunk } = await checkAfloat(process.argv[2]); for (const o of [...afloat, ...twice, ...sunk]) console.log(sayAfloat(o)); console.log(`${count} parts of buildings, ${afloat.length} in open water, ${twice.length} inside a hand-made one, ${sunk.length} below the pier they stand on`); process.exit(afloat.length + twice.length + sunk.length ? 1 : 0); }
