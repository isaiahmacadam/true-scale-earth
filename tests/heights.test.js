// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Heights that somebody has published: every entry stands in the list that its step reads. An entry in the wrong one stopped the map build, or was passed over without a word.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync, readFileSync } from 'node:fs';

const here = new URL('../cities/', import.meta.url), files = readdirSync(here).map((c) => new URL(`${c}/heights.json`, here)).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')));

test('a known height has a building, metres, a source and a date', () => { for (const f of files) for (const q of f.list) { assert.ok(/^[0-9a-f-]{36}$/.test(q.id), JSON.stringify(q)); assert.ok(q.height > 2 && q.height < 400 && q.where && q.source && q.date, JSON.stringify(q)); } });
test('a site that has reached its highest floor has an address, a source and a day', () => { for (const f of files) for (const q of f.topped ?? []) assert.ok(Array.isArray(q.address) && q.address.length === 2 && q.source && /^\d{4}-\d\d-\d\d$/.test(q.date), JSON.stringify(q)); });
test('no building stands in the list twice', () => { for (const f of files) assert.equal(new Set(f.list.map((q) => q.id)).size, f.list.length); });
test('a building below a bridge has a lid that lies under the road, and no height of its own beside it', () => { for (const f of files) for (const q of f.below_a_bridge ?? []) { assert.ok(/^[0-9a-f-]{36}$/.test(q.id) && q.lid > 3 && q.lid < 15 && q.where && q.source && q.date, JSON.stringify(q)); assert.ok(!f.list.some((h) => h.id === q.id)); } });
