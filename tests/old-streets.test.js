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

// Some words of a description are known by a file of their own, worn.js or market.js. A street that uses one without loading that file looked right only where another
// street had loaded it before, and stopped with an error where none had.
test('every old street loads the files that know its words', () => {
  const src = (f) => readFileSync(new URL(`../src/world/${f}.js`, import.meta.url), 'utf8'), knows = {}, data = { shut: 'shut', tub: 'tub', giant: 'giant', tags: 'tags', walk: 'left' }, bad = [];
  for (const f of ['worn', 'market']) for (const [, w] of src(f).matchAll(/EXTRA\.(\w+) = /g)) knows[w] = f; for (const w of Object.values(data)) assert.ok(knows[w], `nobody knows ${w}`);
  for (const f of streets) {
    const js = readFileSync(new URL(f, dir), 'utf8'), name = js.match(/import data from '\.\/([\w-]+\.json)'/)?.[1], json = name ? readFileSync(new URL(name, dir), 'utf8') : '', words = new Set([...js.matchAll(/EXTRA\.(\w+)/g)].map((m) => m[1])); for (const [k, w] of Object.entries(data)) if (json.includes(`"${k}":`)) words.add(w);
    for (const w of words) if (!js.includes(`/${knows[w]}.js'`)) bad.push(`${f} needs ${knows[w]}.js for ${w}`);
  }
  assert.deepEqual(bad, []);
});

// East Hastings Street, Abbott to Dunlevy, looks as worn as it is, see "Not prettier than it is" in docs/OLD-STREETS.md
test('no front on East Hastings Street is prettier than the street is', () => {
  const swept = [], bright = [], narrow = []; let windows = 0, covered = 0;
  for (const f of ['abbott', 'columbia', 'main', 'gore', 'dunlevy']) for (const [n, b] of JSON.parse(readFileSync(new URL(`hastings-street-${f}.json`, dir), 'utf8')).buildings.entries()) {
    const wide = b.e.map((e, i) => { const p = b.o[i], q = b.o[(i + 1) % b.o.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return e === 'f' && Math.abs(p[0] - q[0]) > .85 * l ? l : 0; }), l = Math.max(...wide); if (l < 5) continue;
    const walks = [].concat(b.walk || []).length ? (Array.isArray(b.walk[0]) ? b.walk : [b.walk]) : [], id = `${f} ${n}`; if (!walks.some(([, much]) => much >= .3)) swept.push(id);
    for (const [width, much] of walks) if (width < 2.7 || much > 1) narrow.push(id);
    for (const L of [].concat(b.l)) { if (L.kind === 'home') continue; const w = l * (L.p || 1), c = L.shut ? [...L.shut].filter((k) => k !== 'o').length / L.shut.length : 0; windows += w; covered += w * c; if (!L.shut) bright.push(id); }
  }
  assert.deepEqual({ swept, bright, narrow }, { swept: [], bright: [], narrow: [] }); assert.ok(covered / windows > .45, `only ${Math.round(covered / windows * 100)}% of the shop fronts have a grille, shutter or boards`);
});
