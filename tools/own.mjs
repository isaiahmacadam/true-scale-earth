// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every city brings files of its own: hand-made models, rooms, people, wildlife, dates. The program must not know them all, or it would grow for
// everybody with each new city. So each folder in cities/ gets a list of its own here, and only the city that somebody visits loads its list.
// Nothing has to be written down for it: what lies in the folder under one of these names is found. src/city/own.js asks for the list.
import { existsSync, readFileSync, readdirSync } from 'node:fs'; import { join } from 'node:path';

export const FILES = ['{models,private,rooms}/*.js', 'festive/*.json', '{across,beaches,bluffs,boats,encounters,events,flowers,greenery,gull,gull-life,lights,lines,people,rough,shots,special,trial-starts,trials,wildlife}.json'];      // a private folder is never shared, see .gitignore
export const PLACES = ['rough-walls.json'];      // large ones, of which the list gives only the address
export const citiesIn = (root) => readdirSync(join(root, 'cities'), { withFileTypes: true }).filter((f) => f.isDirectory() && /^[a-z0-9-]+$/.test(f.name)).map((f) => f.name).sort();

const LIST = 'own:all/cities', ONE = 'own:city/', HIDDEN = '\0'; let root = process.cwd();
export default () => ({
  name: 'own', configResolved(c) { root = c.root; }, resolveId: (id) => id === LIST || id.startsWith(ONE) ? HIDDEN + id : null,
  load(id) {
    if (id === HIDDEN + LIST) return `export default { ${citiesIn(root).map((c) => `'${c}': () => import('${ONE}${c}')`).join(', ')} };`;
    if (!id.startsWith(HIDDEN + ONE)) return null; const at = `/cities/${id.slice(HIDDEN.length + ONE.length)}/`;
    // The flag can name a race without loading its course or its code.
    const path = join(root, at, 'trials.json');
    const trial = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8'))[0]?.title : null;
    return `export const trial = ${JSON.stringify(trial)}, files = { ...import.meta.glob(${JSON.stringify(FILES.map((f) => at + f))}), ...import.meta.glob(${JSON.stringify(PLACES.map((f) => at + f))}, { query: '?url', import: 'default' }) }, rooms = import.meta.glob('${at}rooms.json', { eager: true, import: 'default' });`;
  },
});
