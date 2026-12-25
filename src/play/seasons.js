// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The seasons that a city names, { name: day of the year }, for somebody who goes through them one by one. The one that it is now
// keeps its own date, so that going around once comes back to where it began.
const apart = (a, b) => { const d = Math.abs(a - b) % 365; return Math.min(d, 365 - d); };
export function seasonsOf(named = {}, day) {
  const all = Object.entries(named).sort((a, b) => a[1] - b[1]); if (!all.length) return { all, now: 0 };
  let now = 0; all.forEach(([, d], i) => { if (apart(d, day) < apart(all[now][1], day)) now = i; }); all[now] = [all[now][0], day]; return { all, now };
}
