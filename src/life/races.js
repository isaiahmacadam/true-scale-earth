// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// When the city's yearly races are run, and what stands on the streets around them.
import { dateOf, dayOfYear } from './calendar.js';

export const NOTICE = 14;                               // days before a race when the first boards appear

// day of the year: the first such weekday on or after a date
export function raceDay(year, { month, weekday, from }) { const d = dayOfYear(year, month, from); return d + (weekday - dateOf(year, d).weekday + 7) % 7; }

// 0: nothing, 1: notice boards, 2: everything, from the day before until the evening of the race
export function stage(year, day, race) { const left = raceDay(year, race) - day; return left < 0 || left > NOTICE ? 0 : left > 1 ? 1 : 2; }

// the races to show: the one picked on the map at any date, otherwise those whose day is near
export function showing(races, year, day, pick) { const one = pick && races.find((r) => r.id === pick); return one ? [[one, 2]] : races.map((r) => [r, stage(year, day, r)]).filter(([, s]) => s); }
