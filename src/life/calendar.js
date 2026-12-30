// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// One date drives the sun, the moon, the length of the day, the trees and the typical weather.
// The city keeps its own time zone, so summer time follows the rules of the place and not those of the player's computer.
const R = Math.PI / 180, DAY = 864e5, J2000 = Date.UTC(2000, 0, 1, 12);
const zones = new Map(), fmt = (tz) => zones.get(tz) || zones.set(tz, new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })).get(tz);

// what the clocks in a time zone show at an instant (milliseconds since 1970)
export function local(t, tz) {
  const p = {}; for (const { type, value } of fmt(tz).formatToParts(new Date(t))) p[type] = +value;
  return { year: p.year, month: p.month, date: p.day, hour: p.hour + p.minute / 60 + p.second / 3600 };
}
const ahead = (t, tz) => { const l = local(t, tz), s = Math.round(l.hour * 3600); return Date.UTC(l.year, l.month - 1, l.date) + s * 1e3 - Math.floor(t / 1e3) * 1e3; };
// the instant at which the clocks there show this day of the year and hour
export function instant(year, day, hour, tz) { const wall = Date.UTC(year, 0, 1) + (day - 1) * DAY + hour * 36e5, a = wall - ahead(wall, tz); return wall - ahead(a, tz); }

// an hour of the day as people there write it, the one way for every time on the screen and on signs. 12: 8:33 PM, 24: 20:33.
// `where.clock` in the city's city.json says which, once at the start
let form = 12; export const clockForm = (f) => { form = f === 24 ? 24 : 12; };
export const clock = (hour) => { const n = Math.round(hour * 60) % 1440, h = Math.floor(n / 60), m = String(n % 60).padStart(2, '0'); return form === 24 ? `${String(h).padStart(2, '0')}:${m}` : `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`; };

export const dayOfYear = (year, month, date) => Math.round((Date.UTC(year, month - 1, date) - Date.UTC(year, 0, 1)) / DAY) + 1;
export const dateOf = (year, day) => { const d = new Date(Date.UTC(year, 0, 1) + (day - 1) * DAY); return { month: d.getUTCMonth() + 1, date: d.getUTCDate(), weekday: d.getUTCDay() }; };
// The day a visit begins on. `picked` is what the player chose: a day, 'today', or nothing yet. Then it is summer, by the seasons in the
// city's city.json, for that is how a city looks its best to somebody who comes for the first time.
export const firstDay = (picked, today, seasons, lat) => picked === 'today' ? today : picked >= 1 && picked <= 366 ? picked : seasons?.Summer ?? (lat < 0 ? 15 : 196);
// The hour to go on with in another season: who had daylight keeps it, as long before the sunset as it was, for a winter's evening is night.
export const stillLight = (hour, was, is) => was.set && is.set && hour > was.rise && hour < was.set && hour > is.set - 1.6 ? is.set - Math.min(1.6, was.set - hour) : hour;
export const daysIn = (year) => dayOfYear(year, 12, 31);

// Seconds of play. Fast time is the original pace, an hour a minute. A day rolls over only when time passes by itself.
export function advanceClock(state, seconds, year) {
  if (!state.cycle) return;
  state.hour += seconds / (state.fastTime ? 60 : 3600);
  if (state.hour >= 24) { state.hour -= 24; state.day = state.day % daysIn(year) + 1; }
}

// direction in the sky from right ascension and declination: { up: height above the horizon, az: from north, clockwise }, radians
function seen(ra, dec, t, lat, lon) {
  const d = (t - J2000) / DAY, H = (280.46061837 + 360.98564736629 * d + lon) * R - ra, la = lat * R;
  return { up: Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)), az: Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(H)) };
}
const equator = (l, b, d) => { const e = (23.4393 - 3.563e-7 * d) * R; return [Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l))]; };
// low-precision positions from the Astronomical Almanac: the sun to 0.01 degrees, the moon to about 0.3 degrees
const sunLong = (d) => { const g = (357.529 + .98560028 * d) * R; return (280.459 + .98564736 * d + 1.915 * Math.sin(g) + .020 * Math.sin(2 * g)) * R; };
export function sun(t, lat, lon) { const d = (t - J2000) / DAY; return seen(...equator(sunLong(d), 0, d), t, lat, lon); }
export function moon(t, lat, lon) {
  const d = (t - J2000) / DAY, s = (a, b) => Math.sin((a + b * d) * R), l = (218.32 + 13.17639648 * d + 6.29 * s(135, 13.06499295) - 1.27 * s(259.3, -11.31649) + .66 * s(235.7, 24.38149) + .21 * s(269.9, 26.12999) - .19 * s(357.5, .98560) - .11 * s(186.5, 26.45870)) * R;
  const b = (5.13 * s(93.3, 13.22935) + .28 * s(228.2, 26.29434) - .28 * s(318.3, .16436) - .17 * s(217.6, -10.15214)) * R, q = l - sunLong(d);
  return { ...seen(...equator(l, b, d), t, lat, lon), lit: (1 - Math.cos(q) * Math.cos(b)) / 2, waxing: Math.sin(q) > 0 };
}

// sunrise and sunset in local hours, null where the sun does not rise or set that day
export function daylight(year, day, { lat, lon, tz }) {
  const h = -.833 * R, up = (hour) => sun(instant(year, day, hour, tz), lat, lon).up - h; let rise = null, set = null;
  for (let i = 0; i < 24; i++) { const a = up(i), b = up(i + 1); if (a < 0 === b < 0) continue; let lo = i, hi = i + 1; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; up(m) < 0 === a < 0 ? lo = m : hi = m; } if (a < 0) rise = hi; else set = hi; }
  return { rise, set };
}
