// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every tall building with shops has a main door as well: people live and work above them. Those that still lack one are listed in
// cities/<city>/no-main-door.json, and that list may only get shorter. A city without the file has none to excuse.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { isShop, TYPES } from '../src/city/shopfronts.js'; import { read, readShops } from './shops-read.js';

const TALL = 22, MAIN = ['lobby', 'hotel', 'home'], SAME = 15;      // metres above the sidewalk, as in usual() of pipeline/19_street.py; the doors that count; how far the middle of a building's shops may move when the map is built again
const cities = new URL('../cities/', import.meta.url), data = new URL('../public/data/', import.meta.url);

// tall buildings with shops and no main door: where their shops are, how high and with which numbers
export function doorless(base) {
  const by = new Map(), tiles = new Map(), out = []; for (const s of readShops(base).all) { const k = `${s.tile} ${s.b}`; by.has(k) ? by.get(k).push(s) : by.set(k, [s]); }
  for (const [k, all] of by) {
    const shops = all.filter((s) => isShop(TYPES.indexOf(s.type))); if (!shops.length || all.some((s) => MAIN.includes(s.type))) continue;
    const [id, b] = k.split(' '); if (!tiles.has(id)) tiles.set(id, read(new URL(`tiles/${id}.bin`, base))); const { pb, pz, bz } = tiles.get(id);
    let top = -Infinity; pb.forEach((of, p) => { if (of === +b) top = Math.max(top, pz[p * 2 + 1]); }); const high = (top - bz[b * 4]) / 100, mid = (c) => Math.round(shops.reduce((n, s) => n + s[c], 0) / shops.length);
    if (high > TALL) out.push({ at: [mid('x'), mid('y')], high: Math.round(high), numbers: [...new Set(shops.map((s) => s.no).filter((n) => n > 0))].sort((p, q) => p - q) });
  }
  return out;
}

for (const city of readdirSync(cities)) if (existsSync(new URL(`${city}/shops.bin`, data))) test(`${city}: a tall building with shops has a main door too`, (t) => {
  const file = new URL(`${city}/no-main-door.json`, cities), left = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).buildings.slice() : [], fresh = [];
  for (const b of doorless(new URL(`${city}/`, data))) { const k = left.findIndex((l) => Math.hypot(l.at[0] - b.at[0], l.at[1] - b.at[1]) < SAME); if (k < 0) fresh.push(`${b.high} m high with shops at ${b.numbers.join(', ')}, near ${b.at}`); else left.splice(k, 1); }
  assert.deepEqual(fresh, [], 'the shops took the whole front: leave room for a door, or name its street in cities/<city>/street/, see docs/STREET-LEVEL.md');
  for (const l of left) t.diagnostic(`the building near ${l.at} has its door now: take it out of cities/${city}/no-main-door.json`);
});
