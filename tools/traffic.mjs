// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Estimates how much of the free hosting is used, from the number of visits in the last 30 days. It fails when half of it is gone,
// so that GitHub sends the maintainer a mail in time. .github/workflows/traffic.yml runs it every six hours.
// usage: node tools/traffic.mjs     needs internet, and a name for COUNTER in src/settings.js
import { pathToFileURL } from 'node:url';
import { COUNTER } from '../src/settings.js';
import { PATHS } from '../src/core/count.js';

const LIMIT = 100, WARN = .5, VISIT = .025;           // GB a month on GitHub Pages, the share at which to act, and GB for a long visit, measured. Most are shorter
export const verdict = (visits) => { const gb = +(visits * VISIT).toFixed(1); return { gb, ok: gb < LIMIT * WARN, text: `${visits.toLocaleString('en-CA')} visits in 30 days, at most about ${gb} of ${LIMIT} GB` }; };

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (!COUNTER) console.log('Visits are not counted yet.');
  else {
    const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), sum = async (path) => { const r = await fetch(`https://${COUNTER}.goatcounter.com/counter/${path}.json?start=${since}`); if (!r.ok && r.status !== 404) throw new Error(`The counter answers ${r.status}`); return r.ok ? +(await r.json()).count.replace(/\D/g, '') : 0; };
    const v = verdict(await sum(PATHS.visit)), starts = await sum(PATHS.start); console.log(`${v.ok ? 'ok   ' : 'WRONG'} ${v.text}`); console.log(`      start was pressed on ${starts.toLocaleString('en-CA')} of them`); if (!v.ok) { console.log('Move the website to a host without this limit now.'); process.exitCode = 1; }
  }
}
