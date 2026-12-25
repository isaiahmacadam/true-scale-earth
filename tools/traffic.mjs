// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Estimates how much of the free hosting is used, from the number of visits in the last 30 days. It fails when half of it is gone,
// so that GitHub sends the maintainer a mail in time. .github/workflows/traffic.yml runs it every six hours.
// usage: node tools/traffic.mjs [rides]     needs internet, and a name for COUNTER in src/settings.js. With `rides` it also lists how smoothly
// the game ran on which devices, which takes about five minutes: the counter answers for one word at a time, and it is asked gently
import { pathToFileURL } from 'node:url';
import { COUNTER } from '../src/settings.js';
import { PATHS } from '../src/core/count.js';
import { STEPS, words } from '../src/core/smooth.js';

const LIMIT = 100, WARN = .5, VISIT = .025;           // GB a month on GitHub Pages, the share at which to act, and GB for a long visit, measured. Most are shorter
export const verdict = (visits) => { const gb = +(visits * VISIT).toFixed(1); return { gb, ok: gb < LIMIT * WARN, text: `${visits.toLocaleString('en-CA')} visits in 30 days, at most about ${gb} of ${LIMIT} GB` }; };

// sums: { word: rides }. One line for each step of each thing, in percent, and the words themselves, the most frequent first
export function rides(sums) {
  const list = Object.entries(sums).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]), all = list.reduce((s, [, n]) => s + n, 0), keys = Object.keys(STEPS); if (!all) return ['no rides yet'];
  return [`${all} rides`, ...keys.map((k, i) => `${k}: ${STEPS[k].map((s) => [s, list.reduce((n, [w, m]) => n + (w.split('_')[i] === s ? m : 0), 0)]).filter(([, n]) => n).map(([s, n]) => `${s} ${Math.round(n / all * 100)}%`).join(', ')}`), ...list.map(([w, n]) => `${n} x ${w.split('_').join(', ')}`)];
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!COUNTER) console.log('Visits are not counted yet.');
  else {
    const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), sum = async (path, since = day(30)) => { const r = await fetch(`https://${COUNTER}.goatcounter.com/counter/${path}.json?start=${since}`); if (!r.ok && r.status !== 404) throw new Error(`The counter answers ${r.status}`); return r.ok ? +(await r.json()).count.replace(/\D/g, '') : 0; };
    const v = verdict(await sum(PATHS.visit)), starts = await sum(PATHS.start); console.log(`${v.ok ? 'ok   ' : 'WRONG'} ${v.text}`); console.log(`      start was pressed on ${starts.toLocaleString('en-CA')} of them`);
    for (const [name, ago] of [['a week', 7], ['yesterday', 1], ['today', 0]]) console.log(`      since ${name}, ${day(ago)} 00:00 UTC: ${await sum(PATHS.visit, day(ago))} visits, ${await sum(PATHS.start, day(ago))} starts`);      // the counter remembers each answer for four hours
    if (!v.ok) { console.log('Move the website to a host without this limit now.'); process.exitCode = 1; }
    if (process.argv[2] === 'rides') { const sums = {}; for (const w of words()) { sums[w] = await sum(PATHS.ride + w); await new Promise((r) => setTimeout(r, 500)); } for (const l of rides(sums)) console.log(l); }
  }
}
