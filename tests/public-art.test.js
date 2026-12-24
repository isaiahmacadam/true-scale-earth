// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Artworks belong to their artists: each one shown as it looks is named in CREDITS.md and can be replaced by a plain shape at once.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Site } from '../src/world/site.js'; import { today } from '../src/world/show.js'; import { burning } from '../src/world/fire.js'; import { build, PLAIN } from '../cities/vancouver/models/public-art.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), size = () => { const s = new Site({ height: () => 0 }); build(s); return s.kit.parts.reduce((n, g) => n + g.index.count / 3, 0); };

test('every work is credited, and its switch puts a plain shape in its place', () => {
  const credits = read('CREDITS.md'); for (const name of ['Digital Orca', 'Olympic Cauldron', 'The Drop']) assert.ok(credits.includes(`**${name}**`), name);
  assert.deepEqual(PLAIN, []); let was = size(); for (const one of ['orca', 'cauldron', 'drop']) { PLAIN.push(one); const now = size(); assert.ok(now < was, one); was = now; } assert.ok(was < 400); PLAIN.length = 0;
});
test('the cauldron burns only when it is really lit, and picking that moment shows it', () => {
  const { flames, moments } = JSON.parse(read('cities/vancouver/special.json')), m = moments.find((q) => q.id === 'cauldron'); today.flames = flames.lit;
  Object.assign(today, { month: m.month, date: m.date, hour: m.hour }); assert.ok(burning()); today.hour = 12; assert.ok(!burning()); Object.assign(today, { month: 12, date: 23, hour: 17 }); assert.ok(!burning());
});
