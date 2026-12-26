// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// "I want to build Kitsilano": what an agent needs to know about a place or a subject to begin at once. npm run tasks -- --about kitsilano
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { REPO } from './next-steps.mjs'; import { lonLat } from './photo-spots.mjs';

const bare = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), plain = (s) => bare(s).replace(/(?<=\p{L}{2})s\b/gu, '');         // "boat" finds "boats"
const has = (text, words) => ` ${plain(text)} `.includes(` ${words} `);

// the city that somebody names, if the project's own builders are on it: "oslo/data-check", "new city: Oslo". Another place with the same name is free: "Oslo, Minnesota"
export const ours = (text, all) => {
  const name = bare(text.trim().replace(/^([\w-]+)\/[a-z0-9-]+([/:][^]*)?$/, '$1')).replace(/^(a )?new city /, '').replace(/( (bc|b c|british columbia|canada))+$/, '');
  return all.flatMap((r) => r.cities).find((c) => c.ours && [c.id, c.name, ...(c.also || [])].some((n) => bare(n) === name));
};

// what each state means for somebody who would like to build there
export const NOW = {
  'under-way': 'It is on the map already, so better what is there. Choose one building, corner or street, and finish it.',
  open: 'It is open for building.',
  facts: 'It joins the map once the ground up to it is finished. Until then, collect facts for it, or build one part of it on your own computer.',
  later: 'Its turn comes later. What can go in today: a real detail, a photo link, or an answer. They are what it will be built from.',
  simple: 'It is drawn in simple shapes, as you see it from far away. What can go in today: a real detail, a photo link, or an answer.',
  done: 'It is finished. What is wrong or has changed there since then helps most.',
  local: 'The first streets are being built. They show on your computer before the city joins the map.',
  city: 'This city is on the map already, so better what is there, or take one of its neighbourhoods.',
  ours: 'The project\'s own builders are on it now, all of it, so please choose another place. What helps: a real detail, a photo link, or what you know about it.',
  check: 'It is open, and it begins with a check of its open data. That fits in one session and can go in today, and the first streets may follow as soon as it is accepted. A new city shows only on your own computer until its core is recognisable. How, step by step: docs/BUILD_A_CITY.md',
  checked: 'Its data is checked, so its first streets can be built, in four parts. It shows only on your own computer until its core is recognisable. How, step by step: docs/BUILD_A_CITY.md',
};

// the middle of what an ask is about, if it names a point on the map
const where = (t) => { const m = t.text.match(/mlat=(-?\d+\.\d+)&mlon=(-?\d+\.\d+)/) || t.text.match(/^(-?\d+\.\d+),(-?\d+\.\d+),/m); return m && [+m[2], +m[1]]; };
const within = ([x, y], border) => border.reduce((c, [ax, ay], i) => { const [bx, by] = border.at(i - 1); return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !c : c; }, false);

const near = ([x, y], [a, b]) => Math.hypot((x - a) * 111320 * Math.cos((y * Math.PI) / 180), (y - b) * 110540) < 450;

// parts of a city that have a name and a middle, but no border of their own, such as Gastown
export const spots = (root = '.') => readdirSync(`${root}/cities`).filter((c) => existsSync(`${root}/cities/${c}/places.json`)).flatMap((c) => {
  const conf = JSON.parse(readFileSync(`${root}/cities/${c}/city.json`, 'utf8')); return (JSON.parse(readFileSync(`${root}/cities/${c}/places.json`, 'utf8')).neighbourhoods || []).map(([name, x, y]) => ({ id: `${c}/${name}`, name: `${name}, ${conf.name}`, at: lonLat(conf, x, y) }));
});
const onMap = new Set(Object.keys(JSON.parse(readFileSync(new URL('../public/places.json', import.meta.url)))));

export function about(name, { regions, tasks, spots: named = [], published = onMap, held = new Map(), most = 8 }) {
  const statusOf = (c, fallback = 'city') => c.ours ? `${NOW.ours} Tell us here: https://github.com/${REPO}/issues/${c.ours}` : NOW[{ idea: 'check', 'data-checked': 'checked' }[c.state] || (published.has(c.id) ? fallback : 'local')];
  const words = plain(name), cities = regions.flatMap((r) => r.cities), found = [], mine = ours(name, regions);
  if (!words) return { places: [], tasks: [] };
  for (const c of cities) {
    const names = [c.name, c.id, ...(c.also || [])]; if (c === mine || names.some((n) => (c.ours ? ` ${bare(n)} `.includes(` ${bare(name)} `) : has(n, words)))) found.push({ id: c.id, name: c.name, names, now: statusOf(c) });
    for (const p of c.places || []) if (has(p.name, words) || has(p.id, words)) found.push({ id: `${c.id}/${p.id}`, name: `${p.name}, ${c.name}`, now: NOW[p.state], border: p.border });
  }
  for (const s of named) if (has(s.name, words) && !found.some((f) => has(f.name, plain(s.name.split(',')[0])))) {
    const city = cities.find((c) => c.id === s.id.split('/')[0]);
    if (city) found.push({ id: s.id, name: s.name, now: statusOf(city, 'under-way'), at: s.at });
  }
  const exact = found.filter((f) => f.id === mine?.id || [f.name.split(',')[0], ...(f.names || [])].some((n) => plain(n) === words)); if (exact.length) found.splice(0, found.length, ...exact);                 // Victoria is not Victoria-Fraserview
  const whole = found.filter((f) => !f.id.includes('/')).map((f) => `${f.id}/`), borders = found.flatMap((f) => (f.border ? [f.border] : [])), middles = found.flatMap((f) => (f.at ? [f.at] : []));
  const fits = tasks.filter((t) => { const at = borders.length + middles.length > 0 && where(t); return has(t.id, words) || has(t.title, words) || whole.some((id) => t.id.startsWith(id)) || (at && (borders.some((b) => within(at, b)) || middles.some((m) => near(at, m)))); });
  return { places: found.map(({ id, name, now }) => ({ id, name, now })), tasks: fits.filter((t) => !held.has(t.id)).slice(0, most), taken: fits.filter((t) => held.has(t.id)), more: Math.max(0, fits.filter((t) => !held.has(t.id)).length - most) };
}

export function tell(name, found, repo) {
  const out = found.places.map((p) => `${p.name}: ${p.now}`);
  if (found.tasks.length) out.push(`Free now${found.more ? `, the first ${found.tasks.length} of ${found.tasks.length + found.more}` : ''}\n${found.tasks.map((t) => `  ${t.id.padEnd(52)} ${t.size.padEnd(7)} ${t.title}`).join('\n')}`);
  if (found.taken?.length) out.push(`Somebody is on it\n${found.taken.map((t) => `  ${t.id}`).join('\n')}`);
  if (!found.places.length && !found.tasks.length && !found.taken?.length) out.push(`Nothing on the list is called "${name}" yet, so it can be yours.\nA new city? Begin with its open data, docs/BUILD_A_CITY.md#start-a-new-city\nA part of a city? Ask for the city instead, or for another name of it.\nSomething wrong in the game? Just repair it, that needs no entry here.\nNot real, such as a city of the future? That needs no entry either: docs/ONE_WORLD.md#worlds-that-arent-real\nAnything else? Tell the others first, so that nobody builds the same: https://github.com/${repo}/issues/new?template=idea.yml`);
  return out.join('\n\n');
}
