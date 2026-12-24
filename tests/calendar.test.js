// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { dateOf, dayOfYear, daylight, instant, local, moon, sun } from '../src/life/calendar.js';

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
