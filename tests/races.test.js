// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { raceDay, stage, showing, NOTICE } from '../src/life/races.js'; import { dateOf } from '../src/life/calendar.js';
const { races } = JSON.parse(readFileSync('public/data/vancouver/races.json')), of = (id) => races.find((r) => r.id === id), on = (year, id) => { const d = dateOf(year, raceDay(year, of(id))); return `${d.month}-${d.date}`; };

test('races fall on the dates the organisers announced', () => {
  for (const [id, a, b] of [['winterhalf', '2-8', '2-7'], ['spring10k', '4-19', '4-18'], ['marathon', '5-3', '5-2'], ['cityhalf', '5-3', '5-2'], ['city8k', '5-3', '5-2'], ['summerhalf', '6-28', '6-27'], ['east10k', '9-27', '9-26'], ['thanks10k', '10-12', '10-11']]) { assert.equal(on(2026, id), a, id); assert.equal(on(2027, id), b, id); }
  assert.equal(on(2026, 'augusthalf'), '8-8');
});
test('boards come two weeks ahead, the rest the day before, and the day after all is gone', () => {
  const r = of('spring10k'), d = raceDay(2026, r); assert.deepEqual([-NOTICE - 1, -NOTICE, -2, -1, 0, 1].map((k) => stage(2026, d + k, r)), [0, 1, 1, 2, 2, 0]);
  assert.deepEqual(showing(races, 2026, d + 40, 'spring10k').map(([q]) => q.id), ['spring10k'], 'a race picked on the map stands at any date'); assert.equal(showing(races, 2026, raceDay(2026, of('marathon')), '').length, 3);
});
test('every course runs in order, with kilometres that follow each other', () => {
  for (const r of races) {
    const km = r.spots.filter((s) => s[0] === 'km').map((s) => s[1]); assert.deepEqual(km, [...km].sort((a, b) => a - b), r.id); assert.ok(r.runs.length && r.runs.every((q) => q.length % 2 === 0 && q.length > 2)); assert.ok(!('official_name_reference_only' in r));
    // next flags stand about a kilometre apart along the street, so never more than that in a straight line
    const at = r.spots.filter((s) => s[0] === 'km'); for (let i = 1; i < at.length; i++) if (at[i][1] - at[i - 1][1] === 1) assert.ok(Math.hypot(at[i][2] - at[i - 1][2], at[i][3] - at[i - 1][3]) < 1100, `${r.id} km ${at[i][1]}`);
  }
});
