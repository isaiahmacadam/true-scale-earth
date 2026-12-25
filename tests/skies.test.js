// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { fogOf, mistAt, skyOf } from '../src/life/skies.js';
import { COMMON, FOG } from '../src/core/shared.js';

const year = Array.from({ length: 365 }, (_, i) => skyOf(2026, i + 1));
test('every date has its own fair sky, and always the same one', () => {
  assert.deepEqual(skyOf(2026, 100), skyOf(2026, 100)); assert.equal(new Set(year.map((s) => Math.round(s.drift))).size > 355, true, 'two days with the same clouds');
  for (const s of year) { assert.ok(s.dust >= .55 && s.dust <= 1.75, `${s.dust}`); assert.ok(s.ice >= .45 && s.ice <= 1, 'a sunrise without thin high clouds'); }
  const misty = year.filter((s) => s.mist).length; assert.ok(misty > 80 && misty < 170, `${misty} misty mornings`);
});
test('the mist of a fair morning is light, and gone by noon', () => {
  for (const s of year) { assert.equal(mistAt(s, 60, 13), 0); assert.equal(mistAt(s, 27, 11), 0); assert.equal(mistAt(s, 2, 20), 0, 'at sunset'); const [thick, , street] = fogOf(s, 0, 2, 7); assert.ok(thick <= .0012); assert.equal(street, 0, 'no fog in the streets unless chosen'); assert.equal(fogOf(s, 0, 2, 7, 0, 0)[0], 0, 'under grey clouds'); }
});
test('fog lies low in the morning, lifts towards noon and is never a grey wall', () => {
  const s = year[0], at = (hour, ground) => fogOf(s, 1, 10, hour, ground), left = (f, metres, y) => Math.exp(-metres * (f[0] * Math.exp(-y / f[1]) + f[2] * Math.exp(-y / f[3])));
  assert.ok(at(8)[0] > at(13)[0] * 2 && at(22)[0] > at(13)[0] * 2);
  for (const ground of [0, 10, 30, 45, 70, 300]) for (const hour of [0, 8, 13, 22]) { const f = at(hour, ground); assert.ok(f.every(Number.isFinite)); if (ground <= 70) assert.ok(left(f, 60, ground) > .5, `60 m down a street ${ground} m up at ${hour} h: ${left(f, 60, ground)}`); }
  assert.ok(left(at(8), 800, 100) > .7, 'the tops of towers across the harbour'); assert.ok(left(at(8), 800, 1) < .02, 'the water across the harbour');
});
test('choosing fog on a misty morning comes on without a jump', () => { const s = year.find((q) => q.mist > .8); let was = fogOf(s, 0, 2, 7, 30); for (let c = .01; c <= 1; c += .01) { const f = fogOf(s, c, 2, 7, 30); assert.ok(Math.abs(f[0] - was[0]) < .0003 && Math.abs(f[1] - was[1]) < .2 && Math.abs(f[2] - was[2]) < .0003, `${c}`); was = f; } });
test('everything that shines on its own is in the fog too, and a clear day pays nothing for it', () => {
  const text = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); for (const f of ['world/far.js', 'world/festive.js', 'world/lamps.js', 'world/lamp-paths.js', 'life/air.js']) assert.match(text(f), /fogOn\(/, f);
  assert.match(COMMON.replace(/\s+/g, ' '), /uFog\.x > 0\. \? fogged\(/); assert.match(FOG, /if \(uFog\.x <= 0\.\) return 0\.;/);
});
