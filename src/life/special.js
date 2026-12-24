// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The special dates of a city: when its fireworks are, from where they are seen best, and in which colours the landmarks are lit.
// The dates themselves are in cities/<city>/special.json. Nothing here draws anything, see world/fireworks.js for that.
import { dayOfYear } from './calendar.js';
import { raceDay } from './races.js';
import { dice } from '../sound/kitchen.js';

// the day of the year of an evening: a fixed date, or the first such weekday on or after a date, like the races
export const dayOf = (year, m) => m.weekday === undefined ? dayOfYear(year, m.month, m.date) : raceDay(year, m);

// Is it time for a show to begin by itself? Only those that are still held, and only in the first minutes, so that somebody who
// sets the clock to later in the night does not get the beginning.
export function due(moments, year, day, hour) { return moments.find((m) => !m.last && day === dayOf(year, m) && hour >= m.hour && hour < m.hour + .2) || null; }

// The colours for the lights of the landmarks on a date, as [red, green, blue] each, or null on an ordinary day. l: lights.json of the city
export function lightColoursFor(l, month, date) { const d = l?.dates?.[`${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`]; return d ? d.colours.map((c) => l.palette[c]) : null; }

// The nearest place fireworks are fired from
export const nearest = (sites, x, y) => Object.keys(sites).sort((a, b) => Math.hypot(sites[a].at[0] - x, sites[a].at[1] - y) - Math.hypot(sites[b].at[0] - x, sites[b].at[1] - y))[0];

// The kinds of shell. size: how far the stars fly in metres, for the largest shell. life: seconds until the last one is out.
// drag: how soon the air stops them. tail: seconds of light a star leaves behind it. crackle: how much they glitter at the end.
// gain: how bright one star is; many long tails together make their own light.
export const KINDS = {
  round: { size: 95, life: 2.7, drag: 1.9, tail: .16, crackle: 0, gain: 1 },
  flower: { size: 110, life: 3.4, drag: 1.7, tail: .55, crackle: .25, gain: 0.62 },
  willow: { size: 105, life: 6.2, drag: 1.25, tail: 1.5, crackle: .5, gain: 0.42 },
  palm: { size: 100, life: 3.4, drag: 1.1, tail: .7, crackle: 0, gain: 0.32 },
  ring: { size: 85, life: 2.6, drag: 1.9, tail: .14, crackle: 0, gain: 1.1 },
  glitter: { size: 90, life: 3.8, drag: 2, tail: .1, crackle: 1, gain: 1 },
  fan: { size: 100, life: 2.6, drag: 1, tail: .6, crackle: .2, gain: 0.5 },          // straight from the barge, without a shell
};
const ORDER = Object.keys(KINDS), GOLD = [1, .62, .22];
export const number = (kind) => ORDER.indexOf(kind);

// A whole show, worked out beforehand: what goes up when. It opens slowly, tells its parts one after the other, and ends in gold.
// Real shells of 75 to 300 mm burst about 75 to 300 m up, and so do these. The order is our own design.
// calm: for people who asked for less movement, fewer at a time and nothing that glitters.
export function programme({ seconds = 240, colours = [[1, .2, .12], [.2, .5, 1], [.25, 1, .35], [.75, .3, 1]], seed = 1, calm = false } = {}) {
  const r = dice(seed * 7919 + 17), span = (a, b) => a + (b - a) * r(), pick = (l) => l[Math.floor(r() * l.length)], out = [];
  const fire = (t, kind, size, at = 0, one = pick(colours), two = pick(colours)) => out.push({ t, kind: calm && kind === 'glitter' ? 'round' : kind, size, side: Math.max(-24, Math.min(24, at)), lean: kind === 'fan' ? 0 : at * 2.2 + span(-25, 25), rise: kind === 'fan' ? 0 : 2 + 2.6 * size, height: kind === 'fan' ? 6 : 60 + 215 * size + span(-12, 12), one, two, seed: r() });
  const parts = [[.16, 2.3, ['round', 'flower']], [.34, 1.7, ['round', 'ring', 'fan', 'palm']], [.5, 1.9, ['willow', 'willow', 'glitter']], [.7, 1.25, ['flower', 'round', 'ring', 'glitter']], [.84, 1.5, ['palm', 'fan', 'flower', 'willow']]];
  let t = 1; for (const [end, gap, kinds] of parts) {
    while (t < seconds * end) { const kind = pick(kinds), size = span(.45, 1); if (kind === 'fan') for (const s of [-1, 0, 1]) fire(t + Math.abs(s) * .25, 'fan', .55, s * 24); else if (kind === 'ring' || r() < .35) { const c = pick(colours), d = pick(colours); fire(t, kind, size, -span(20, 34), c, d); fire(t + .15, kind, size, span(20, 34), c, d); } else fire(t, kind, size, span(-26, 26), kind === 'willow' ? GOLD : undefined, kind === 'willow' ? GOLD : undefined); t += gap * span(.75, 1.25) * (calm ? 1.7 : 1); }
    t += calm ? 3 : 2;
  }
  // the end: closer and closer together, then five great golden willows, and dark
  const last = seconds - 9; for (let gap = 1.1; t < last - 3; gap = Math.max(calm ? 1.2 : .5, gap * .94)) { fire(t, pick(['flower', 'round', 'palm', 'glitter']), span(.5, .95), span(-32, 32)); t += gap * (calm ? 1.7 : 1); }
  for (const s of [-2, 2, -1, 1, 0]) fire(last + (2 - Math.abs(s)) * .5, 'willow', s ? .85 : 1, s * 17, GOLD, GOLD);
  return easy(out, calm ? 1 : 3).sort((a, b) => a.t - b.t);
}

// Never more than three flashes in any second, the limit that keeps flashing light safe for people with photosensitive epilepsy
// (WCAG 2.3.1), and one for those who asked for calm. Shells that burst together count as one flash; what comes too soon waits.
export const TOGETHER = .12, bursts = (list) => list.filter((f) => f.kind !== 'fan').map((f) => f.t + f.rise).sort((a, b) => a - b).filter((t, i, l) => !i || t - l[i - 1] > TOGETHER);
function easy(list, most) {
  const flash = list.filter((f) => f.kind !== 'fan').sort((a, b) => a.t + a.rise - b.t - b.rise), at = []; let by = 0, last = -9;
  for (const f of flash) { const own = f.t + f.rise; if (at.length && own - last <= TOGETHER) { f.t = at.at(-1) - f.rise; continue; } last = own; by = Math.max(own, (at.at(-1) ?? -9) + TOGETHER * 1.5, (at.at(-most) ?? -9) + 1.03); at.push(by); f.t = by - f.rise; } return list;
}
