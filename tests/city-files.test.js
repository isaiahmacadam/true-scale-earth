// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A built city is whole. The game goes on without most of its files, so a step of the pipeline that was forgotten shows nowhere:
// on 2026-12-24 all 92 building sites were gone from round 4, and every test passed.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';

const base = new URL('../public/data/vancouver/', import.meta.url), plan = JSON.parse(readFileSync(new URL('../cities/vancouver/city.json', import.meta.url)));
// file: the step that writes it
const FILES = { 'across.bin': '19_across', 'beaches.bin': '18_beaches', 'far.bin': '09_pack', 'gardens.bin': '16_gardens', 'homes.bin': '13_homes', 'maps.bin': '09_pack', 'marinas.bin': '14_marinas', 'mountains.bin': '20_mountains', 'network.bin': '09_pack', 'parks.json': '18_parks', 'porches.bin': '17_porches', 'races.json': '10_races', 'seawall.bin': '20_seawall', 'shops.bin': '11_shops', 'sky.bin': '09_pack', 'streets.bin': '09_pack', 'terrain.bin': '09_pack', 'trails.bin': '23_trails', 'wires.json': '15_wires', 'yards.bin': '22_yards' };

test('every file of the city is there', { skip: !existsSync(new URL('city.json', base)) && 'the map is not downloaded' }, () => {
  const sets = Object.keys(plan.open_data.sets); if (sets.includes('permits') && sets.includes('parcels')) FILES['sites.json'] = '21_sites';
  assert.ok(FILES['sites.json'], 'Vancouver has building permits, so it has building sites');
  const gone = Object.keys(FILES).filter((f) => !existsSync(new URL(f, base))); assert.deepEqual(gone.map((f) => `${f}, from step ${FILES[f]} in pipeline/`), []);
});
