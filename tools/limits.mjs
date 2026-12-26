// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The limits that hold for one city. How much may be drawn and downloaded is the same everywhere. The faults that Vancouver, the first city,
// still has are its own: for its size a new city may have at most as many as Vancouver, a larger one no more than Vancouver, and none of the
// kinds in NEVER. So the map gets better with every city, and nobody inherits our mistakes.
import { existsSync, readFileSync } from 'node:fs';

export const FIRST = 'vancouver';
const FAULTS = ['roughRoads', 'roughRides', 'oddSizes', 'openings', 'seams', 'stairs', 'flicker', 'roofs', 'overlaps', 'bent', 'humps', 'waves', 'unexplained', 'looksWithoutPhotos', 'ground', 'openEdges', 'roam', 'doors'];
const NEVER = { ground: ['poke', 'housed', 'roadway', 'afloat'], openEdges: ['high'], roam: ['trapped', 'through', 'water', 'drop'], openings: ['glass'] };      // they come from a map or a model that was not looked at
const all = JSON.parse(readFileSync(new URL('limits.json', import.meta.url))), tilesOf = (city) => JSON.parse(readFileSync(new URL(`../public/data/${city}/city.json`, import.meta.url))).tiles.length;

export function shareOf(limits, share) {
  const less = (v, never = []) => typeof v === 'number' ? Math.floor(v * Math.min(1, share)) : Object.fromEntries(Object.entries(v).map(([k, n]) => [k, never.includes(k) ? 0 : less(n)]));
  return Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, FAULTS.includes(k) ? less(v, NEVER[k]) : v]));
}
// a new city is only checked at first: its folder in cities/ is there before its map
export const built = (city) => existsSync(new URL(`../public/data/${city}/city.json`, import.meta.url));
export const limitsOf = (city) => city === FIRST ? all : shareOf(all, tilesOf(city) / tilesOf(FIRST));
