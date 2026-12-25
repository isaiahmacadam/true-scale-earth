// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Estimates how much of the free hosting is used, from the number of visits in the last 30 days. It fails when half of it is gone,
// so that GitHub sends the maintainer a mail in time. .github/workflows/traffic.yml runs it every two hours.
// usage: node tools/traffic.mjs [rides]     needs internet, and a name for COUNTER in src/settings.js. With `rides` it also lists how smoothly
// the game ran on which devices, which takes about five minutes: the counter answers for one word at a time, and it is asked gently
import { pathToFileURL } from 'node:url';
import { COUNTER } from '../src/settings.js';
import { PATHS } from '../src/core/count.js';
import { STEPS, words } from '../src/core/smooth.js';

const LIMIT = 100, WARN = .5, RIDE = .025, LOOK = .009;           // GB a month on GitHub Pages, the share at which to act, and GB for a visit with a ride and for one that ends at the start page, measured. The whole city is .034
export const verdict = (visits, starts = visits) => { const gb = +(starts * RIDE + Math.max(0, visits - starts) * LOOK).toFixed(1); return { gb, ok: gb < LIMIT * WARN, text: `${visits.toLocaleString('en-CA')} visits in 30 days, about ${gb} of ${LIMIT} GB` }; };

export const month = (now = Date.now()) => 30 + Math.floor(now / 36e5) % 5;      // days back

// sums: { word: rides }. One line for each step of each thing, in percent, and the words themselves, the most frequent first
export function rides(sums) {
  const list = Object.entries(sums).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]), all = list.reduce((s, [, n]) => s + n, 0), keys = Object.keys(STEPS); if (!all) return ['no rides yet'];
  return [`${all} rides`, ...keys.map((k, i) => `${k}: ${STEPS[k].map((s) => [s, list.reduce((n, [w, m]) => n + (w.split('_')[i] === s ? m : 0), 0)]).filter(([, n]) => n).map(([s, n]) => `${s} ${Math.round(n / all * 100)}%`).join(', ')}`), ...list.map(([w, n]) => `${n} x ${w.split('_').join(', ')}`)];
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!COUNTER) console.log('Visits are not counted yet.');
  else {
    const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), sum = async (path, since = day(30)) => { const r = await fetch(`https://${COUNTER}.goatcounter.com/counter/${path}.json?start=${since}`); if (!r.ok && r.status !== 404) throw new Error(`The counter answers ${r.status}`); return r.ok ? +(await r.json()).count.replace(/\D/g, '') : 0; };
    // the counter remembers each answer for four hours, so the sum that decides begins on another day in each of five hours, 30 to 34 days back: then nobody has asked for it lately
    const since = [['30 days', month()], ['a week', 7], ['yesterday', 1], ['today', 0]], sums = []; for (const [name, ago] of since) sums.push([name, day(ago), await sum(PATHS.visit, day(ago)), await sum(PATHS.start, day(ago))]);
    const visits = Math.max(...sums.map((s) => s[2])), starts = Math.max(...sums.map((s) => s[3])), v = verdict(visits, starts); console.log(`${v.ok ? 'ok   ' : 'WRONG'} ${v.text}`); console.log(`      start was pressed on ${starts.toLocaleString('en-CA')} of them`);
    for (const [name, from, n, m] of sums.slice(1)) console.log(`      since ${name}, ${from} 00:00 UTC: ${n} visits, ${m} starts (up to four hours old)`);
    if (!v.ok) { console.log('Move the website to a host without this limit now.'); process.exitCode = 1; }
    if (process.argv[2] === 'never') { const sums = {}; for (const w of words()) { sums[w] = await sum(PATHS.ride + w, day(month())); await new Promise((r) => setTimeout(r, 500)); } for (const l of rides(sums)) console.log(l); }
  }
}
if (process.argv[2] === 'rides') for (const p of ['/ride/iphone_held-30_light_many-stalls_graphics', '/ride/windows-chrome_held-30_light_few-stalls_graphics', '/start']) for (const q of ['', '?start=2026-11-10', '?start=2026-12-25', '?start=2026-12-24&end=2026-12-25', '?start=2026-10-0' + (1 + new Date().getMinutes() % 9)]) {
  const r = await fetch(`https://${COUNTER}.goatcounter.com/counter/${p}.json${q}`); console.log('ASK', p, q, r.status, (await r.text()).slice(0, 90), r.headers.get('cache-control'), r.headers.get('age'), r.headers.get('date'), r.headers.get('expires')); await new Promise((d) => setTimeout(d, 600));
}
