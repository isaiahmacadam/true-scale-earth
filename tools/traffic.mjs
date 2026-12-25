// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Counts the visits of the last 30 days. The website comes from Cloudflare, which sets no limit for files. If it ever has to come from GitHub Pages again,
// this fails when half of the free 100 GB is gone, so that GitHub sends the maintainer a mail in time. .github/workflows/traffic.yml runs it every two hours.
// usage: node tools/traffic.mjs [rides]     needs internet, and a name for COUNTER in src/settings.js. With `rides` it also lists how smoothly
// the game ran on which devices, and how often it broke off, which takes about six minutes: the counter answers for one word at a time, and it is asked gently
import { pathToFileURL } from 'node:url';
import { COUNTER, HOME, MIRROR } from '../src/settings.js';
import { PATHS } from '../src/core/count.js';
import { STEPS, words } from '../src/core/smooth.js';
import * as stops from '../src/core/stops.js';

const LIMIT = 100, WARN = .5, RIDE = .025, LOOK = .009;           // GB a month on GitHub Pages, the share at which to act, and GB for a visit with a ride and for one that ends at the start page, measured. The whole city is .034
// since the first whole day with the second address (MIRROR in src/settings.js), GitHub sends only the program: GB for each visit
const APART = '2026-12-26', LIGHT = .002;
// light: how many of the visits, and of the starts, were on that day or later
export const verdict = (visits, starts = visits, light = [0, 0]) => { const [v, s] = [visits - light[0], starts - light[1]], gb = +(s * RIDE + Math.max(0, v - s) * LOOK + light[0] * LIGHT).toFixed(1); return { gb, ok: gb < LIMIT * WARN, text: `${visits.toLocaleString('en-CA')} visits in 30 days, about ${gb} of ${LIMIT} GB` }; };

// Which of the two hosts answers at the address of the website right now?
export const unlimited = async (ask = fetch) => { try { return /cloudflare/i.test((await ask(HOME, { method: 'HEAD', signal: AbortSignal.timeout(20000) })).headers.get('server') || ''); } catch { return false; } };

export const month = (now = Date.now()) => 30 + Math.floor(now / 36e5) % 5;      // days back

// sums: { word: rides }. One line for each step of each thing, in percent, and the words themselves, the most frequent first
export function rides(sums) {
  const list = Object.entries(sums).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]), all = list.reduce((s, [, n]) => s + n, 0), keys = Object.keys(STEPS); if (!all) return ['no rides yet'];
  return [`${all} rides`, ...keys.map((k, i) => `${k}: ${STEPS[k].map((s) => [s, list.reduce((n, [w, m]) => n + (w.split('_')[i] === s ? m : 0), 0)]).filter(([, n]) => n).map(([s, n]) => `${s} ${Math.round(n / all * 100)}%`).join(', ')}`), ...list.map(([w, n]) => `${n} x ${w.split('_').join(', ')}`)];
}

// sums: { word: openings }. One line for each kind of device and version: how often it opened, and after how many of these the visit before had broken off
export function breaks(sums) {
  const of = {}; for (const [w, n] of Object.entries(sums)) { const [m, v, b] = w.split('_'), o = of[`${m}, Safari ${v}`] ||= { all: 0 }; o.all += n; o[b] = (o[b] || 0) + n; }
  const list = Object.entries(of).filter(([, o]) => o.all).sort((a, b) => b[1].all - a[1].all); if (!list.length) return ['no openings yet'];
  return list.map(([k, o]) => { const load = o['broke-loading'] || 0, ride = o['broke-riding'] || 0; return `${k.replace(', Safari unknown', '')}: opened ${o.all} times, broke off before that ${load + ride} times (${Math.round((load + ride) / o.all * 100)}%), ${load} while loading, ${ride} on a ride`; });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!COUNTER) console.log('Visits are not counted yet.');
  else {
    const day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), sum = async (path, since = day(30)) => { const r = await fetch(`https://${COUNTER}.goatcounter.com/counter/${path}.json?start=${since}`); if (!r.ok && r.status !== 404) throw new Error(`The counter answers ${r.status}`); return r.ok ? +(await r.json()).count.replace(/\D/g, '') : 0; };
    // the counter remembers each answer for four hours, so the sum that decides begins on another day in each of five hours, 30 to 34 days back: then nobody has asked for it lately
    const since = [['30 days', month()], ['a week', 7], ['yesterday', 1], ['today', 0]], sums = []; for (const [name, ago] of since) sums.push([name, day(ago), await sum(PATHS.visit, day(ago)), await sum(PATHS.start, day(ago))]);
    const visits = Math.max(...sums.map((s) => s[2])), starts = Math.max(...sums.map((s) => s[3])), later = !MIRROR || day(0) < APART ? [0, 0] : await Promise.all([PATHS.visit, PATHS.start].map((p) => sum(p, APART))), v = await unlimited() ? { ok: true, text: `${visits.toLocaleString('en-CA')} visits in 30 days, from Cloudflare, which sets no limit` } : verdict(visits, starts, later); console.log(`${v.ok ? 'ok   ' : 'WRONG'} ${v.text}`); console.log(`      start was pressed on ${starts.toLocaleString('en-CA')} of them`);
    for (const [name, from, n, m] of sums.slice(1)) console.log(`      since ${name}, ${from} 00:00 UTC: ${n} visits, ${m} starts (up to four hours old)`);
    if (!v.ok) { console.log('Move the website to a host without this limit now.'); process.exitCode = 1; }
    if (process.argv[2] === 'rides') { const from = day(30 + Math.floor(Date.now() / 36e5) % 24);      // another day in each hour, for the same reason
      const all = async (list, path) => { const sums = {}; for (const w of list) { sums[w] = await sum(path + w, from); await new Promise((r) => setTimeout(r, 500)); } return sums; };
      for (const l of rides(await all(words(), PATHS.ride))) console.log(l); for (const l of breaks(await all(stops.words(), PATHS.open))) console.log(l); }
  }
}
