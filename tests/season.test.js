// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { KINDS, SPREAD, look, table } from '../src/life/season.js';

test('the kinds of trees are the same ones the map uses, in the same order', () => {
  const names = readFileSync(new URL('../pipeline/species.py', import.meta.url), 'utf8').match(/^YEARS = \(([^)]*)\)/m)[1].split(',').map((s) => s.trim().replaceAll('"', '')); assert.deepEqual(KINDS.map((k) => k.name), names);
});
test('evergreens never change, all others are bare in January and green in July', () => {
  KINDS.forEach((k, i) => { const jan = look(i, 15), jul = look(i, 196); assert.equal(jul.leaf, 1, k.name); assert.equal(jul.turned, 0, k.name); assert.equal(jan.leaf, k.out ? 0 : 1, k.name); assert.equal(jan.bloom, 0, k.name); });
});
test('the cherries bloom one after the other, and October has the most colour', () => {
  assert.equal(look(7, 92).bloom, 1); assert.ok(look(8, 92).bloom < .05); assert.equal(look(8, 115).bloom, 1); assert.equal(look(7, 115).bloom, 0); assert.ok(look(3, 299).turned > .9 && look(3, 299).leaf > .9);
});
test('nothing jumps from one day to the next, not even at new year', () => {
  KINDS.forEach((k, i) => { for (let d = 1; d <= 365; d++) { const a = look(i, d), b = look(i, d % 365 + 1); for (const q of ['leaf', 'turned', 'bloom', 'petals', 'leaves']) assert.ok(Math.abs((q === 'turned' ? a.turned * a.leaf - b.turned * b.leaf : a[q] - b[q])) < .2, `${k.name} ${q} day ${d}`); } });
});
test('the table holds only sound numbers', () => { for (let d = 1; d <= 366; d += 5) for (const v of table(d)) assert.ok(v >= 0 && v <= 1.4); });
test('at blossom time every broadleaf tree shows something: blossom, young leaves, or buds and catkins, the early ones and the late ones', () => {
  const day = JSON.parse(readFileSync(new URL('../cities/vancouver/city.json', import.meta.url), 'utf8')).seasons.Blossom, seen = new Set();
  for (const early of [-SPREAD, 0, SPREAD]) KINDS.forEach((k, i) => { if (!i || !k.bud) return; const s = look(i, day + early); assert.ok(s.bloom > .25 || s.leaf > .2 || s.bud > .3, `${k.name} looks dead on day ${day + early}`); if (!early) seen.add(s.bloom > .5 ? 'blossom' : s.leaf > .3 ? 'leaves' : 'buds'); });
  assert.equal(seen.size, 3, 'some in blossom, some in leaf, some still in bud'); KINDS.forEach((k) => assert.ok(!k.out || k.bud || k.name === 'needles that fall', `${k.name} has no buds`));
});
test('from the middle of June to the end of August every tree is in full leaf and none has its fall colour', () => {
  KINDS.forEach((k, i) => { for (let d = 166; d <= 243; d++) for (const early of [-SPREAD, SPREAD]) { const s = look(i, d + early); assert.equal(s.leaf, 1, `${k.name} on day ${d}`); assert.ok(!s.turned || d < 184 && s.turned < .3 && s.tint[1] > s.tint[0], `${k.name} on day ${d}: ${s.turned}`); } });
});
test('new leaves are greener than they are red, or a low sun makes them look like fall', () => {
  KINDS.forEach((k, i) => { if (!k.out || k.red) return; for (let d = k.out[0] + 1; d <= 170; d++) { const { tint, turned } = look(i, d); assert.ok(!turned || tint[1] > tint[0] * 1.2, `${k.name} is brown on day ${d}`); } });
});
test('no gap in spring: buds, blossom and leaves follow each other without a day when the tree is bare again', () => {
  KINDS.forEach((k, i) => { if (!k.bud) return; for (let d = k.bud[2]; d <= 200; d++) { const s = look(i, d); assert.ok(s.bud + s.bloom * 1.5 + s.leaf > .3, `${k.name} bare again on day ${d}`); } });
});
test('in fall nobody is bare while others are still green, and winter is bare for all', () => {
  const day = 299; KINDS.forEach((k, i) => { if (!k.out) return; for (const early of [-SPREAD, SPREAD]) { const s = look(i, day + early); assert.ok(s.turned > .1, `${k.name} still summer green`); assert.ok(s.leaf > .15, `${k.name} already bare`); } for (const d of [350, 357, 15]) assert.ok(look(i, d).leaf < .05, `${k.name} in leaf on day ${d}`); });
});
test('trees without a name are guessed as kinds that exist', () => {
  const py = readFileSync(new URL('../pipeline/species.py', import.meta.url), 'utf8'); for (const mix of ['SMALL_MIX', 'LARGE_MIX', 'WOODS_MIX']) { const list = [...py.match(new RegExp(`^${mix} = (.*)`, 'm'))[1].matchAll(/\(([\d.]+), (\d+)\)/g)]; let last = 0; for (const [, top, kind] of list) { assert.ok(+top > last && KINDS[+kind]?.bud, `${mix} ${kind}`); last = +top; } assert.equal(last, 1); }
});
