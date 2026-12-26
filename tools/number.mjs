// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The version number at the foot of the start page, and news.json, the short list of what is new behind it. Nobody writes either of them:
// both are read from the history of the project whenever the website is built. So the number rises by one with every change that is taken in,
// the same code always has the same number, and going back to an earlier version brings its number back too.
//   Version 1.51      the 1 is the first number of "version" in package.json, which the maintainer raises for a great step. The 51 are all changes so far, and it never starts over
//   a city            counts the changes in cities/<city>/ and public/data/<city>/ only, because every city grows at its own pace
// Only the website shows numbers (SITE=1, as the workflows set it). The test website (TEST=1 as well), anybody else's build, and one without the whole history say that they are a test, and of what.
import { execFileSync } from 'node:child_process'; import { readFileSync } from 'node:fs';

export const LONGEST = 120, ITEMS = 8;                  // letters in a line of news, and how many lines are kept. The page shows as many as fit
const root = new URL('../', import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const ask = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
// a day as people write it, in the city's own time: in Vancouver it is still the 24th when the clocks of the computers that build this say the 25th
export const day = (t, tz, long = true) => new Intl.DateTimeFormat('en-US', { timeZone: tz, month: long ? 'long' : 'short', day: 'numeric', year: long ? 'numeric' : undefined }).format(new Date(t));

// the first sentence of a line in CHANGELOG.md, or what stands before its colon. null: too long for a list that people skim
export function short(line) {
  const all = line.replace(/^- /, '').trim(), first = all.match(/^.*?[.!?](?= |$)/)?.[0] || all; if (first.length <= LONGEST) return first;
  const head = first.split(': ')[0]; return head !== first && head.length >= 20 && head.length <= LONGEST ? `${head}.` : null;
}
// blame: what `git blame --line-porcelain` says about CHANGELOG.md. The newest first, and within one change in the order of the file
export function news(blame, tz) {
  const all = []; let sha, t; for (const l of blame.split('\n')) { const s = l.match(/^([0-9a-f]{40}) \d+ \d+/); if (s) sha = s[1]; else if (l.startsWith('committer-time ')) t = l.slice(15) * 1000; else if (l.startsWith('\t- ')) { const text = short(l.slice(1)); if (text) all.push({ t, text, sha }); } }
  return all.sort((a, b) => b.t - a.t).slice(0, ITEMS).map(({ t, text }) => ({ day: day(t, tz), text }));
}
export function number({ git = ask, site = !!process.env.SITE && !process.env.TEST, cities = Object.keys(json('public/places.json')), city = (id) => json(`cities/${id}/city.json`), first = json('package.json').version.split('.')[0] } = {}) {
  const places = cities.map((id) => [id, city(id)]), tz = places[0][1].where.tz, whole = git('rev-parse', '--is-shallow-repository') === 'false', at = git('log', '-1', '--format=%cI'), list = whole ? news(git('blame', '--line-porcelain', 'HEAD', '--', 'CHANGELOG.md'), tz) : [];
  if (!site || !whole || !at) return { version: `Test ${git('rev-parse', '--short=8', 'HEAD') || 'build'}`.trim(), date: at && day(at, tz), brief: at && day(at, tz, false), news: list };
  const n = (...p) => +git('rev-list', '--count', 'HEAD', ...p), since = git('log', '--reverse', '--format=%cI').split('\n')[0];
  return { version: `Version ${first}.${n()}`, date: day(at, tz), brief: day(at, tz, false), updates: n(), since: day(since, tz), cities: places.map(([id, c]) => { const own = ['--', `cities/${id}`, `public/data/${id}`]; return { name: c.name, updates: n(...own), date: day(git('log', '-1', '--format=%cI', ...own) || at, c.where.tz) }; }), news: list };
}
export const line = (v) => v.version + (v.brief ? `<span> · ${v.brief}</span>` : '');
export default () => { let v; const now = () => v ||= number(); return { name: 'number', transformIndexHtml: (html) => html.replace('<!--version-->', line(now())), generateBundle() { this.emitFile({ type: 'asset', fileName: 'news.json', source: JSON.stringify(now()) }); }, configureServer(s) { s.middlewares.use('/news.json', (_, r) => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(now())); }); } }; };
