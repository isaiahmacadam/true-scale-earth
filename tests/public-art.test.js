// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Artworks belong to their artists: each one shown as it looks is named in CREDITS.md and can be replaced by a plain shape at once.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Site } from '../src/world/site.js'; import { whole } from '../src/world/later.js'; import * as marble from '../cities/vancouver/models/marble-bank.js'; import { today } from '../src/world/show.js'; import { burning } from '../src/world/fire.js'; import { build, PLAIN } from '../cities/vancouver/models/public-art.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), size = () => { const s = new Site({ height: () => 0, level: () => 0 }), d = new Site({ height: () => 0, level: () => 0 }); build(s); for (const l of s.later || []) l(d); return [...s.kit.parts, ...d.kit.parts].reduce((n, g) => n + g.index.count / 3, 0); };

test('every work is credited, and its switch puts a plain shape in its place', () => {
  const credits = read('CREDITS.md'); for (const name of ['Digital Orca', 'Olympic Cauldron', 'The Drop']) assert.ok(credits.includes(`**${name}**`), name);
  assert.deepEqual(PLAIN, []); let was = size(); for (const one of ['orca', 'cauldron', 'drop']) { PLAIN.push(one); const now = size(); assert.ok(now < was, one); was = now; } assert.ok(was < 400); PLAIN.length = 0;
});
test('the mosaic in the marble bank is credited and can be left out', () => {
  assert.ok(read('CREDITS.md').includes('B. C. Binning')); const all = () => { const s = new Site({ height: () => 26, level: () => 26, ground: () => 26 }); marble.build(s); whole(s); return s.kit.parts.reduce((n, g) => n + g.index.count / 3, 0); }, was = all(); assert.deepEqual(marble.PLAIN, []);
  marble.PLAIN.push('mosaic'); assert.ok(all() < was - 400); marble.PLAIN.length = 0;
});
test('the cauldron burns only when it is really lit, and picking that moment shows it', () => {
  const { flames, moments } = JSON.parse(read('cities/vancouver/special.json')), m = moments.find((q) => q.id === 'cauldron'); today.flames = flames.lit;
  Object.assign(today, { month: m.month, date: m.date, hour: m.hour }); assert.ok(burning()); today.hour = 12; assert.ok(!burning()); Object.assign(today, { month: 12, date: 23, hour: 17 }); assert.ok(!burning());
});

test('the sculptures round English Bay and Stanley Park are credited and have the same switch', async () => {
  const credits = read('CREDITS.md'); for (const [file, works] of Object.entries({ 'english-bay-laughter': { laughter: 'A-maze-ing Laughter' }, 'girl-in-a-wetsuit': { wetsuit: 'Girl in a Wetsuit' }, 'harry-jerome': { jerome: 'Harry Jerome' }, 'sunset-beach-art': { rings: 'Engagement', arcs: '217.5 Arc x 13' }, 'the-crab': { crab: 'The Crab' }, 'angel-of-victory': { angel: 'Angel of Victory' }, lightshed: { shed: 'LightShed' }, 'search-bench': { search: 'Search' }, 'japanese-canadian-memorial': { memorial: 'Japanese Canadian War Memorial' }, 'shakespeare-monument': { shakespeare: 'Shakespeare Monument' }, 'pauline-johnson-memorial': { johnson: 'Pauline Johnson Memorial' } })) {
    const m = await import(`../cities/vancouver/models/${file}.js`), weight = () => { const s = new Site({ height: () => 0, level: () => 0 }), d = new Site({ height: () => 0, level: () => 0 }); m.build(s); for (const l of s.later || []) l(d); return [...s.kit.parts, ...d.kit.parts].reduce((n, g) => n + g.index.count / 3, 0); };
    let was = weight(); assert.deepEqual(m.PLAIN, []); for (const [id, name] of Object.entries(works)) { assert.ok(credits.includes(`**${name}**`), name); m.PLAIN.push(id); const now = weight(); assert.ok(now < was - Math.min(2000, was * .6), `${name}: ${was}, plain ${now}`); was = now; } m.PLAIN.length = 0;
  }
});
