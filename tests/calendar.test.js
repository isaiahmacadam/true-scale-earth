// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { clock, clockForm, dateOf, dayOfYear, daylight, firstDay, instant, local, moon, stillLight, sun } from '../src/life/calendar.js';

const V = { lat: 49.28, lon: -123.12, tz: 'America/Vancouver' }, D = 180 / Math.PI, near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a}, expected ${b}`);
test('sunrise and sunset match the almanac within three minutes', () => {
  // from ordinary sunrise tables, not from this code
  for (const [m, d, rise, set] of [[6, 21, 5 + 7 / 60, 21 + 21 / 60], [12, 21, 8 + 5 / 60, 16 + 16 / 60], [4, 1, 6 + 50 / 60, 19 + 42 / 60]]) { const l = daylight(2025, dayOfYear(2025, m, d), V); near(l.rise, rise, .05, `sunrise ${m}/${d}`); near(l.set, set, .05, `sunset ${m}/${d}`); }
});
test('the sun stands in the south at noon and as high as the season allows', () => {
  for (const [m, top] of [[6, 64.2], [12, 17.3]]) { const day = dayOfYear(2025, m, 21); let best = { up: -9 }; for (let h = 9; h < 16; h += .05) { const s = sun(instant(2025, day, h, V.tz), V.lat, V.lon); if (s.up > best.up) best = s; } near(best.up * D, top, .2, 'height'); near(Math.abs(best.az * D), 180, 1.5, 'direction'); }
});
test('the moon is full and new on the right nights', () => {
  for (const [t, lit] of [[Date.UTC(2025, 9, 7, 3, 48), 1], [Date.UTC(2025, 9, 21, 12, 25), 0], [Date.UTC(2026, 2, 3, 11, 38), 1]]) near(moon(t, V.lat, V.lon).lit, lit, .01, new Date(t).toISOString());
});
test('local time survives the switch to summer time and back', () => {
  for (const [day, hour] of [[67, 12], [68, 12], [180, 23.5], [306, 12], [1, 0]]) { const l = local(instant(2025, day, hour, V.tz), V.tz), d = dateOf(2025, day); assert.deepEqual([l.month, l.date], [d.month, d.date]); near(l.hour, hour, 1e-3, 'hour'); }
});
test('places where the sun stays up have no sunset', () => { const l = daylight(2025, 172, { lat: 69.65, lon: 18.96, tz: 'Europe/Oslo' }); assert.equal(l.set, null); });
test('times read the way people in the city write them', () => {
  assert.deepEqual([0, .5, 8.25, 11.99, 12, 12 + 1 / 60, 20.55, 23.999].map(clock), ['12:00 AM', '12:30 AM', '8:15 AM', '11:59 AM', '12:00 PM', '12:01 PM', '8:33 PM', '12:00 AM']);
  clockForm(24); assert.deepEqual([0, 8.25, 20.55].map(clock), ['00:00', '08:15', '20:33']); clockForm(); assert.equal(clock(20.55), '8:33 PM');
});
test('only clock() writes a time', () => {
  const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? all(`${d}/${e.name}`) : /\.js$/.test(e.name) ? [`${d}/${e.name}`] : []), src = new URL('../src', import.meta.url).pathname;
  assert.deepEqual(all(src).filter((f) => !f.endsWith('life/calendar.js') && /\}:\$\{[^}]*padStart|toLocaleTimeString|hour12/.test(readFileSync(f, 'utf8'))), [], 'use clock() of src/life/calendar.js');
});
test('a first visit begins in summer whatever the date is, and a date that was picked is kept', () => {
  for (const c of readdirSync(new URL('../cities/', import.meta.url))) { let f; try { f = JSON.parse(readFileSync(new URL(`../cities/${c}/city.json`, import.meta.url), 'utf8')); } catch { continue; } const { month } = dateOf(2025, firstDay(undefined, 358, f.seasons, f.where.lat)); assert.ok((f.where.lat < 0 ? [12, 1, 2] : [6, 7, 8]).includes(month), `${c} begins in month ${month}`); }
  const s = { Summer: 196 }; assert.equal(firstDay(undefined, 358, s, 49), 196); assert.equal(firstDay(15, 358, s, 49), 15); assert.equal(firstDay('today', 358, s, 49), 358); assert.equal(firstDay('today', 2, s, 49), 2, 'today is the date of each visit'); assert.equal(firstDay('nonsense', 358, s, 49), 196); assert.equal(firstDay(undefined, 358, {}, -34), 15);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); assert.match(main, /day_ = firstDay\(chosen\.when, today, man\.seasons/); assert.match(main, /const \{ tilt, day, race, \.\.\.keep \} = state/, 'what was picked stays in the store, the day itself does not'); assert.match(main, /back\?\.day\) state\.day = back\.day/, 'a ride goes on in its own season');
});
test('daylight stays daylight in another season, and night stays night', () => {
  const at = (d) => daylight(2025, d, V), summer = at(196), winter = at(15); near(stillLight(16.2, summer, winter), winter.set - 1.6, 1e-9, 'afternoon'); near(stillLight(summer.set - .5, summer, winter), winter.set - .5, 1e-9, 'evening sun'); for (const h of [3, 12, 22.5]) assert.equal(stillLight(h, summer, winter), h); assert.equal(stillLight(14, winter, summer), 14); assert.equal(stillLight(14, { rise: null, set: null }, winter), 14);
});
