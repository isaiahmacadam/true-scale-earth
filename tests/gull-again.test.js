// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One refused request for the gull must not open the whole page again, which core/newer.js does for a part that never comes. tools/again.mjs asks again for a part of the program, but only for one that no other part imports directly. What antics.js
// shares with nobody but the gull ends up in the gull's own part, and then antics.js imports that. So everything that the two share has to be used elsewhere as well.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
const from = (f) => { const s = existsSync(f) && f.pathname.endsWith('.js') ? readFileSync(f, 'utf8') : '', all = (re) => [...s.matchAll(re)].map((m) => new URL(m[1], f).href); return { now: all(/^(?:import|export)\b[^;]*?['"](\.[^'"]+)['"];/gm), later: all(/\bimport\(['"](\.[^'"]+)['"]\)/g) }; };
function reached(start, { later = false, without } = {}) { const seen = new Set(), next = [start]; while (next.length) { const f = next.pop(); if (seen.has(f) || f === without) continue; seen.add(f); const i = from(new URL(f)); next.push(...i.now, ...(later ? i.later : [])); } return seen; }

test('the program of the gull is asked for again: nothing that it loads later leans on it', () => {
  const at = (f) => new URL(`../src/${f}`, import.meta.url).href, gull = at('play/seagull.js'), its = reached(gull), main = reached(at('start.js'), { later: true, without: gull }), later = from(new URL(gull)).later; assert.ok(its.size > 10 && main.size > 100 && later.includes(at('antics/antics.js')));
  for (const f of later) assert.deepEqual([...reached(f)].filter((m) => its.has(m) && !main.has(m)).map((m) => m.split('/src/')[1]), [], f.split('/src/')[1]);
});
