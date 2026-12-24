// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Special dates: the right evenings, nothing begins twice or on the wrong day, and a show that opens, builds up and ends.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { KINDS, bursts, dayOf, due, lightColoursFor, nearest, programme } from '../src/life/special.js'; import { dateOf } from '../src/life/calendar.js';
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url))), city = read('../cities/vancouver/special.json'), lights = read('../cities/vancouver/lights.json'), { fireworks, sites } = city, on = (year, id) => { const d = dateOf(year, dayOf(year, fireworks.find((m) => m.id === id))); return `${d.month}-${d.date}`; };

test('the evenings fall on their dates', () => {
  assert.equal(on(2026, 'summer'), '7-31', 'as the city announced it'); assert.equal(on(2027, 'summer'), '7-30'); assert.equal(on(2026, 'canadaday'), '7-1'); assert.equal(on(2028, 'newyear'), '12-31', 'also in a leap year');
});
test('a show begins by itself at its hour, and only if it is still held', () => {
  const day = dayOf(2026, fireworks.find((m) => m.id === 'summer')); assert.equal(due(fireworks, 2026, day, 22.05)?.id, 'summer'); assert.equal(due(fireworks, 2026, day, 21.9), null); assert.equal(due(fireworks, 2026, day, 23), null); assert.equal(due(fireworks, 2026, day + 1, 22.05), null);
  for (const m of fireworks.filter((m) => m.last)) assert.equal(due(fireworks, 2026, dayOf(2026, m), m.hour + .01), null, `${m.id} is no longer held, so it needs somebody to pick it`);
});
test('a show opens slowly, never needs more bursts than can be drawn, and ends in time', () => {
  for (const calm of [false, true]) for (const seconds of [90, 240]) for (const seed of [1, 2, 3, 8, 99]) {
    const list = programme({ seconds, seed, calm }), at = (t) => list.filter((f) => f.t <= t && t < f.t + f.rise + KINDS[f.kind].life + 1.6).length; let most = 0; for (let t = 0; t < seconds; t += .25) most = Math.max(most, at(t)); assert.ok(most <= 26, `${most} at a time`);
    assert.ok(list.every((f, i) => !i || f.t >= list[i - 1].t) && list.at(-1).t < seconds && list[0].t < 3); assert.ok(list.every((f) => f.height + KINDS[f.kind].size * f.size < 420 && (f.kind === 'fan' || f.height - KINDS[f.kind].size * f.size > 30)), 'above the water and not absurdly high');
    if (calm) { assert.ok(!list.some((f) => f.kind === 'glitter')); assert.ok(list.length < programme({ seconds, seed }).length * .75); }
  }
  assert.deepEqual(programme({ seed: 4 }), programme({ seed: 4 }), 'the same show every time');
});
test('no more than three flashes in any second, and one for people who asked for calm', () => {
  for (const calm of [false, true]) for (const seconds of [90, 240]) for (let seed = 1; seed < 60; seed++) { const b = bursts(programme({ seconds, seed, calm })), most = Math.max(...b.map((t) => b.filter((u) => u >= t && u < t + 1).length)); assert.ok(most <= (calm ? 1 : 3), `seed ${seed}: ${most}`); }
});
test('the lights of the landmarks have their colours on the day and none on others', () => {
  assert.equal(lightColoursFor(lights, 9, 30).length, 1); assert.equal(lightColoursFor(lights, 3, 3), null); assert.equal(lightColoursFor(null, 9, 30), null); for (const d in lights.dates) { const [m, n] = d.split('-').map(Number); assert.ok(lightColoursFor(lights, m, n).every((c) => c?.length === 3), d); }
});
test('fireworks go up from the nearest place', () => { assert.equal(nearest(sites, -1600, 200), 'bay'); assert.equal(nearest(sites, 250, 600), 'harbour'); assert.equal(nearest({}, 0, 0), undefined); });
test('every special date of every city has what it needs', () => {
  for (const c of readdirSync(new URL('../cities/', import.meta.url))) { const f = new URL(`../cities/${c}/special.json`, import.meta.url); if (!existsSync(f)) continue; const d = JSON.parse(readFileSync(f)), ids = [...d.fireworks || [], ...d.moments || []].map((m) => m.id); assert.equal(new Set(ids).size, ids.length);
    for (const m of d.fireworks || []) { assert.ok(d.sites[m.site], m.id); assert.match(m.source, /^https:\/\//, `${m.id} needs a source`); assert.ok(m.name && m.month && (m.date || (m.weekday !== undefined && m.from)) && m.hour >= 0 && m.hour < 24 && m.colours.length); } for (const m of d.moments || []) assert.ok(m.id && m.name && (!m.at || m.at.length >= 2), m.id); }
});
