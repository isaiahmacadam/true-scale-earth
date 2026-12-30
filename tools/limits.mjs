// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The limits that hold for one city. How much may be drawn and downloaded is the same everywhere. The faults that Vancouver, the first city,
// still has are its own: for its size a new city may have at most as many as Vancouver, a larger one no more than Vancouver, and none of the
// kinds in NEVER. So the map gets better with every city, and nobody inherits our mistakes.
// Limits only go down, and they do it by themselves: each check ends its line with the limit it used and what it measured, as in [paving/hole=97], and
// tools/known-faults.mjs, which the maintainer runs for each new version, lowers the limits of the first city to that.
import { existsSync, readFileSync } from 'node:fs';

export const FIRST = 'vancouver';
const FAULTS = ['roughRoads', 'roughRides', 'oddSizes', 'openings', 'seams', 'stubs', 'stairs', 'flicker', 'roofs', 'overlaps', 'bent', 'humps', 'waves', 'unexplained', 'looksWithoutPhotos', 'ground', 'openEdges', 'roam', 'doors'];
const NEVER = { ground: ['poke', 'housed', 'roadway', 'afloat'], openEdges: ['high'], roam: ['trapped', 'through', 'water', 'drop'], openings: ['glass'] };      // they come from a map or a model that was not looked at
const all = JSON.parse(readFileSync(new URL('limits.json', import.meta.url))), tilesOf = (city) => JSON.parse(readFileSync(new URL(`../public/data/${city}/city.json`, import.meta.url))).tiles.length;

export function shareOf(limits, share) {
  const less = (v, never = []) => typeof v?.valueOf() === 'number' ? Math.floor(v * Math.min(1, share)) : Object.fromEntries(Object.entries(v).map(([k, n]) => [k, never.includes(k) ? 0 : less(n)]));
  return Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, FAULTS.includes(k) ? less(v, NEVER[k]) : v]));
}
// a number that knows its place in limits.json. It counts and compares like any other
class Limit extends Number { constructor(v, key) { super(v); this.key = key; } }
export const named = (v, key = '') => typeof v === 'number' ? new Limit(v, key) : typeof v === 'object' && typeof v[0] !== 'string' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, named(w, key ? `${key}/${k}` : k)])) : v;
export const measured = (limit, value) => limit?.key ? ` [${limit.key}=${+value.toFixed(4)}]` : '';

// Some room stays, or the smallest change of the map would stop the next version: 2 in 100 for faults, 10 in 100 for what is measured in MB, KB, triangles and calls, for a city that grows. 0 stays 0.
const GROWS = /MB$|KB$|triangles|calls|pressed/i, TIED = /(^|\/)looks$/;      // TIED: `looks` ends 5 in 100 before the table of colours does (src/world/slim.js), however few of it are taken today
export function tighten(limits, log) {
  const out = structuredClone(limits), seen = new Map(), lower = []; for (const [, key, v] of log.matchAll(/ \[([^\]=]+)=([\d.]+)\]/g)) seen.set(key, Math.max(+v, seen.get(key) ?? 0));      // the worst of several runs
  for (const [key, v] of seen) {
    const path = key.split('/'), last = path.pop(), at = path.reduce((o, k) => o?.[k], out), was = at?.[last]; if (typeof was !== 'number' || TIED.test(key)) continue;
    const grows = GROWS.test(key), room = v * (grows ? 1.1 : 1.02), parts = grows && room < 100 ? 100 : 1, want = Math.ceil(room * parts - 1e-6) / parts; if (want < was) { at[last] = want; lower.push(`${key}: ${was} -> ${want}`); }
  }
  return { limits: out, lower };
}
// the same file with the new numbers in it, so that its lines and spaces stay as somebody wrote them
export function write(text, limits) { let i = 0; const nums = []; const walk = (v) => typeof v === 'number' ? nums.push(v) : v && typeof v === 'object' && Object.values(v).forEach(walk); walk(limits); return text.replace(/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?/g, (m) => m[0] === '"' ? m : String(nums[i++])); }

const ours = named(all);
export const limitsOf = (city) => city === FIRST ? ours : shareOf(all, tilesOf(city) / tilesOf(FIRST));
// a new city is only checked at first: its folder in cities/ is there before its map
export const built = (city) => existsSync(new URL(`../public/data/${city}/city.json`, import.meta.url));
