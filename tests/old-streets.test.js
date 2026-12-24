// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js';

// One wrong word in a description, such as a colour where a number belongs, gives corners that are nowhere, and then the building and
// its neighbours are missing from close by, while they still stand there from afar.
const dir = new URL('../cities/vancouver/models/', import.meta.url), streets = readdirSync(dir).filter((f) => f.endsWith('.js') && /oldfront\.js/.test(readFileSync(new URL(f, dir), 'utf8')));

test('every corner of every old street is a real place, in all of its detail', async () => {
  assert.ok(streets.length > 15); const bad = [];
  for (const f of streets) { const s = new Site({ ground: () => 5, surface: () => 5, level: () => 5, land: { at: () => 5 } }); const { build } = await import(new URL(f, dir)); if (!build) continue; build(s); whole(s); let ok = true; s.finish().traverse((o) => { const a = o.geometry?.attributes.position; if (a) for (let i = 0; i < a.count * a.itemSize; i++) if (!Number.isFinite(a.array[i])) { ok = false; return; } }); if (!ok) bad.push(f); }
  assert.deepEqual(bad, []);
});
