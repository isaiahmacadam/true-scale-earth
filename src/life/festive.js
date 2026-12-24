// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The lights a city puts up for a season of the year, such as Christmas: when they are up, and which trees, porches and balconies have
// some. What and where is in cities/<city>/festive/<season>.json, one file for each, so another city can have other seasons, see
// docs/HOLIDAYS.md. Nothing here draws anything, see world/festive.js for that.

// from and to are [month, date], both days included; a season may run over the new year. A holiday that moves has `dates` instead:
// { "2027": [[2, 6], [2, 20]] }, by the year in which it begins, and is not held in a year that is not there.
const num = ([m, d]) => m * 100 + d;
export function up({ from, to, dates }, month, date, year) {
  const d = num([month, date]); if (!dates) return num(from) <= num(to) ? d >= num(from) && d <= num(to) : d >= num(from) || d <= num(to);
  const [a, b] = (dates[year] || [[13, 0], [13, 0]]).map(num), last = dates[year - 1]?.map(num); return d >= a && (d <= b || b < a) || !!last && last[1] < last[0] && d <= last[1];
}

// What is up on this day: the seasons, each without those of its parts that have days of their own and are not up yet, or no longer.
// `key` tells whether anything of a season is different from another day.
const ONE = ['tree', 'sails', 'homes', 'balconies'], MANY = ['streets', 'strings'];
export const upNow = (seasons, month, date, year) => seasons.filter((s) => up(s, month, date, year)).map((s) => {
  const out = { ...s }, key = [s.id], here = (p) => !(p.from || p.to || p.dates) || up({ from: p.from || s.from, to: p.to || s.to, dates: p.dates }, month, date, year);
  for (const k of ONE) if (s[k] && !here(s[k])) { delete out[k]; key.push(k); } for (const k of MANY) if (s[k]) out[k] = s[k].filter((p, i) => here(p) || !key.push(k + i)); return Object.assign(out, { key: key.join() });
});

// a number from 0 to 1 that belongs to a place, always the same one
export const dice = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
// one of the names in { warm: .6, multi: .4 }, by a number from 0 to 1
export function pick(shares, v) { let sum = 0; for (const k in shares) sum += shares[k]; v *= sum; for (const k in shares) if ((v -= shares[k]) < 0) return k; return Object.keys(shares).at(-1); }

// Of n bulbs, how many are drawn from d metres away: all of them close by, further off fewer that stand for several each
export const shown = (n, d, full, least) => Math.min(n, Math.max(Math.min(least, n), Math.round(n * Math.pow(full / Math.max(d, full), 1.4))));

// The lines along a house where people hang lights, each [[x, y, z], [x, y, z]]. h: a house as porches.js reads it, ground(x, y): the
// height of the land. The same measures as the porch and the roof that are built there; tests/festive.test.js compares them.
const OUT = .45;                                         // just past the edge of the roof, see EAVES in city/pitched.js
export function porchLines(h, ground) {
  const c = Math.cos(h.a), n = Math.sin(h.a), at = (u, o, z) => [h.x - n * u + c * o, h.y + c * u + n * o, z], F = h.front, foot = ground(...at(0, h.deep + h.up * 1.55, 0)), deck = Math.max(F + h.up, foot + .12), D = h.deep, u0 = -h.shift - h.wide / 2, u1 = -h.shift + h.wide / 2;
  if (h.kind === 1 || h.kind === 2) { const z = Math.min(deck + 2.55, F + h.eave - .15) + .1; return [[at(u0 + .05, D, z), at(u1 - .05, D, z)]]; }
  if (h.kind === 3) { const z = F + Math.min(h.eave - 2.5, 3.05) + .9; return [[at(u0 + .06, D - .04, z), at(u1 - .06, D - .04, z)]]; }
  const w = Math.min(h.wide / 2, 1.05), d = Math.min(D, 1.1) + .03, z = Math.min(deck + 2.38, F + h.eave - .1) - .03; return [[at(-w, d, z), at(w, d, z)]];
}
// the edge of the roof that looks at the street: up one side of a gable and down the other, or straight along the eaves
export function roofLines(h) {
  if (!h.roof || !(h.rise > .8)) return []; const c = Math.cos(h.ridge), n = Math.sin(h.ridge), at = (p, t, z) => [h.mid[0] + c * p - n * t, h.mid[1] + n * p + c * t, z], ox = Math.cos(h.a), oy = Math.sin(h.a), along = c * ox + n * oy, side = -n * ox + c * oy, F = h.front + h.eave, k = h.rise / (h.roof === 2 ? Math.min(h.run, h.along) : h.run), low = F - k * OUT;
  if (Math.abs(along) > .8 && h.roof === 1 && h.ends & (along > 0 ? 1 : 2)) { const p = (h.along + OUT) * Math.sign(along), top = at(p, 0, F + h.rise); return [[at(p, -h.run - OUT, low), top], [top, at(p, h.run + OUT, low)]]; }
  if (Math.abs(side) > .8) { const t = (h.run + OUT) * Math.sign(side); return [[at(-h.along, t, low), at(h.along, t, low)]]; }
  return [];
}
