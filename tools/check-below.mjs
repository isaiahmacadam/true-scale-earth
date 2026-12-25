// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks at bridges from below: does a beam of a hand-made model come out from under its deck? The beams below the ramps of the Granville
// Bridge once ran straight on where the ramps turn away, and ended in the open air. Whatever hangs lower than the road, beside a deck
// and not on a column or a wall, and goes on below that deck, counts. Models that are no part of the bridge beside them are named in `_below` of cities/<city>/open-backs.json.
// usage: node tools/check-below.mjs [city] [model...]        lists every such place and exits with an error if there are too many
import { existsSync, readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib'; import { pathToFileURL } from 'node:url';
import { parse } from '../src/city/format.js'; import { landOf } from './rock.mjs'; import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import { triangles } from './check-hanging.mjs';

const S = .5, HIGH = 4.5, ASIDE = 5, OUT = .6, UNDER = [.9, 6], FOOT = 2.5, LEAST = 4;       // metres: cells; a deck this high above the ground is a bridge; so far beside it; from so far outside its edge; between these depths below the road; what reaches down to so far above the ground stands on it; smaller places (m²) don't count

const cell = (v) => Math.floor(v / S), key = (i, j) => (i + 32768) * 65536 + j + 32768, X = (q) => Math.floor(q / 65536) - 32768, Y = (q) => q % 65536 - 32768;
// The cells of every deck as it is drawn. The heights in terrain.bin reach up to 2 m further
// `own`: outlines where a model draws the edges itself
export function drawn(man, raw, own = []) {
  const out = new Set(), fill = (P) => { const x = [P[0], P[2], P[4]], y = [P[1], P[3], P[5]], w = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(w) < 1e-6) return;
    for (let j = cell(Math.min(...y)); j <= cell(Math.max(...y)); j++) for (let i = cell(Math.min(...x)); i <= cell(Math.max(...x)); i++) { const a = (i + .5) * S - x[0], b = (j + .5) * S - y[0], u = (a * (y[2] - y[0]) - (x[2] - x[0]) * b) / w, v = ((x[1] - x[0]) * b - a * (y[1] - y[0])) / w; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) out.add(key(i, j)); } };
  for (const [a, b] of man.tiles) {
    const d = raw(`tiles/${a}_${b}.bin`), { x, y } = d.meta, put = (v, t, v0 = 0, i0 = 0, n = t.length) => { for (let q = i0; q < i0 + n; q += 3) fill([0, 1, 2].flatMap((e) => [v[v0 + t[q + e] * 2] / 100 + x, v[v0 + t[q + e] * 2 + 1] / 100 + y])); };
    put(d.deckv, d.decki); put(d.rdeckv, d.rdecki); for (let k = 0, v0 = 0, i0 = 0; k < (d.tmat?.length || 0); v0 += d.tnv[k] * 2, i0 += d.tni[k], k++) if (d.tmat[k] & 128) put(d.tv, d.ti, v0, i0, d.tni[k]);
  }
  for (const p of own) for (let k = 1; k < p.length - 1; k++) fill([...p[0], ...p[k], ...p[k + 1]]);
  return out;
}

export function pieces(t, T, decks) {
  const deck = (i, j) => decks.has(key(i, j)) ? T.deck((i + .5) * S, (j + .5) * S) ?? null : null, beside = new Map();
  // the road of the nearest deck, and how far off it is
  const near = (i, j) => { const k = key(i, j); if (beside.has(k)) return beside.get(k); let best = null; if (deck(i, j) !== null) best = [0, deck(i, j)]; else for (let r = 1; r <= ASIDE / S && !best; r++) for (let a = 0; a < 8 * r; a++) { const w = a / (8 * r) * Math.PI * 2, u = Math.round(Math.cos(w) * r), v = Math.round(Math.sin(w) * r), z = deck(i + u, j + v); if (z !== null) { best = [decks.has(k) ? 0 : r * S, z]; break; } } beside.set(k, best); return best; };
  const wide = new Set(), B = 16, block = (v) => Math.floor(v * S / B); for (const k of decks) wide.add(key(block(X(k)), block(Y(k)))); const by = (x0, y0, x1, y1) => { for (let i = Math.floor((x0 - ASIDE) / B); i <= Math.floor((x1 + ASIDE) / B); i++) for (let j = Math.floor((y0 - ASIDE) / B); j <= Math.floor((y1 + ASIDE) / B); j++) if (wide.has(key(i, j))) return true; return false; };
  const below = new Set(), out = new Map(), stands = new Set();
  for (let n = 0; n < t.length; n += 9) {
    const x0 = Math.min(t[n], t[n + 3], t[n + 6]), y0 = Math.min(t[n + 1], t[n + 4], t[n + 7]), side = (a, b) => Math.hypot(t[n + a] - t[n + b], t[n + a + 1] - t[n + b + 1], t[n + a + 2] - t[n + b + 2]), m = Math.min(400, Math.ceil(Math.max(side(0, 3), side(3, 6), side(6, 0)) / S * 1.4) || 1); if (!Number.isFinite(x0 + y0) || !by(x0, y0, Math.max(t[n], t[n + 3], t[n + 6]), Math.max(t[n + 1], t[n + 4], t[n + 7]))) continue;
    for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) {
      const p = u / m, q = w / m, r = 1 - p - q, at = (k) => t[n + k] * r + t[n + 3 + k] * p + t[n + 6 + k] * q, i = cell(at(0)), j = cell(at(1)), z = at(2), d = near(i, j); if (!d) continue; const k = key(i, j), g = T.ground((i + .5) * S, (j + .5) * S);
      if (z < g + FOOT) stands.add(k); if (d[1] - g < HIGH || z > d[1] - UNDER[0] || z < d[1] - UNDER[1]) continue; if (!d[0]) below.add(k); else if (d[0] > OUT) { const o = out.get(k); if (!o || z < o) out.set(k, z); } else if (!below.has(k)) below.add(k);
    }
  }
  const rest = new Set(out.keys()); for (const k of stands) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) rest.delete(key(X(k) + i, Y(k) + j));
  const found = []; for (const k of rest) {
    rest.delete(k); const got = [], next = [k]; let joined = false; while (next.length) { const q = next.pop(); got.push(q); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const r = key(X(q) + i, Y(q) + j); if (rest.delete(r)) next.push(r); else if (below.has(r)) joined = true; } }
    if (joined && got.length * S * S >= LEAST) found.push({ at: [0, 1].map((a) => got.reduce((s, q) => s + ((a ? Y(q) : X(q)) + .5) * S, 0) / got.length), area: got.length * S * S, far: Math.max(...got.map((q) => near(X(q), Y(q))[0])) });
  }
  return found.sort((a, b) => b.area - a.area);
}

export async function checkBelow(city = 'vancouver', only = []) {
  const root = new URL('../', import.meta.url), data = new URL(`public/data/${city}/`, root), raw = (n) => { const b = gunzipSync(readFileSync(new URL(n, data))); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, man = JSON.parse(readFileSync(new URL('city.json', data))), T = landOf(raw('terrain.bin'), man, data);
  const file = new URL(`cities/${city}/open-backs.json`, root), m = JSON.parse(readFileSync(new URL(`cities/${city}/landmarks.json`, root)))._models || {}, decks = drawn(man, raw, [...m.own_edges || [], ...m.own_decks || []]), may = existsSync(file) ? JSON.parse(readFileSync(file))._below || [] : [], out = []; let looked = 0;
  for (const name of only.length ? only : (man.models || []).filter((n) => !may.includes(n))) {
    const M = await import(new URL(`cities/${city}/models/${name}.js`, root).href), { x, y, radius = 60 } = M.at || {}; let bridge = !M.at; for (let u = -radius; u <= radius && !bridge; u += 6) for (let v = -radius; v <= radius; v += 6) { const z = T.deck(x + u, y + v); if (z != null && z - T.ground(x + u, y + v) > HIGH) { bridge = true; break; } } if (!bridge) continue;
    const s = new Site(T); M.build(s); whole(s); looked++; if (process.env.SHOW) console.error(name); for (const p of pieces(triangles(s.finish()), T, decks)) out.push({ name, ...p });
  }
  return { looked, places: out.sort((a, b) => b.area - a.area) };
}
export const sayBelow = (p) => `${p.name}: ${p.area.toFixed(1)} m² hang beside the deck at ${p.at.map((v) => v.toFixed(1)).join(', ')}, up to ${p.far.toFixed(1)} m outside it`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [city = 'vancouver', ...only] = process.argv.slice(2), { looked, places } = await checkBelow(city, only); for (const p of places) console.log(sayBelow(p)); console.log(`${looked} models near bridges, ${places.length} pieces that hang out beside a deck`); process.exitCode = places.length ? 1 : 0;
}
