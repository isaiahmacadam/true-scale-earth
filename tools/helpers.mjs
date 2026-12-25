// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Who has helped, for the page for contributors and for "About this city" in the game, and nowhere in the city itself. The names are read from
// public/places.json, where each area says who built it, from the finished tasks, and from cities/<city>/thanks.json for people who helped in
// another way, such as with photos: [{ "who": "the name they chose", "what": "Photos of Davie Street" }]. Vite hands them to src/ui/about.js as `made:helpers`.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { REPO, readAll } from './tasks.mjs';

const at = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
// what each of them did: [{ who, what }]
const others = () => readdirSync(`${at}/cities`).map((c) => `${at}/cities/${c}/thanks.json`).filter((f) => existsSync(f)).flatMap((f) => JSON.parse(readFileSync(f, 'utf8')));
export function helpers(places = JSON.parse(readFileSync(`${at}/public/places.json`, 'utf8')), tasks = readAll(at), more = others()) {
  const all = Object.values(places).flatMap((p) => p.areas.flatMap((a) => a.by.map(({ who, what }) => ({ who, what }))));
  for (const t of tasks) if (t.state === 'done' && t.by) all.push({ who: t.by.replace(/^\[(.+?)\]\(.*\)$/, '$1'), what: t.title }); return [...all, ...more.map(({ who, what }) => ({ who, what }))];
}
// each name once, in the order of the alphabet, without the creator, who has a line of their own
export const names = (all = helpers()) => [...new Set(all.map((h) => h.who))].filter((w) => w !== REPO.split('/')[0]).sort((a, b) => a.localeCompare(b, 'en'));

const ID = 'made:helpers', HIDDEN = `\0${ID}`;
export default () => ({ name: 'helpers', resolveId: (id) => id === ID ? HIDDEN : null, load: (id) => id === HIDDEN ? `export default ${JSON.stringify(names())};` : null });
