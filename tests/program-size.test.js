// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The size check of the program: what is needed for the start counts together, everything else by itself.
import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { tmpdir } from 'node:os';
import { programSize } from '../tools/program-size.mjs';

test('the start is the entry, main.js and what they import, and a later part never hides in it', () => {
  const noise = (n) => Array.from({ length: n }, (_, i) => (Math.imul(i + 1, 2654435761) >>> 0).toString(36)).join(''), files = { 'index-a.js': `import"./base-b.js";import("./main-c.js")`, 'main-c.js': `import{x}from"./shared-d.js";import('./later-e.js');${noise(300)}`, 'shared-d.js': noise(200), 'base-b.js': noise(100), 'later-e.js': noise(900), 'worker-f.js': noise(50) };
  const { start, parts } = programSize(files, 'index-a.js'); assert.deepEqual(parts.map((p) => p[0]), ['later-e.js', 'worker-f.js']); assert.ok(parts[0][1] > parts[1][1]); const all = programSize({ ...files, 'index-a.js': `${files['index-a.js']};import"./later-e.js"` }, 'index-a.js'); assert.equal(all.parts.length, 1); assert.ok(all.start > start + parts[0][1] * .9);
  assert.throws(() => programSize(files, 'gone.js'));
});

// All files that come along with the first ones: those that they import directly, and so on. What stands inside import() comes later, and is not followed
function along(...first) {
  const all = new Set(), add = (f) => { if (all.has(f) || !f.endsWith('.js') || !existsSync(f)) return; all.add(f); for (const m of readFileSync(f, 'utf8').matchAll(/(?:^|[;\n])[ \t]*(?:import|export)\b(?:[^'"();]*?\bfrom)?[ \t]*['"](\.[^'"]+)['"]/g)) add(join(dirname(f), /\.\w+$/.test(m[1]) ? m[1] : `${m[1]}.js`)); };
  first.forEach(add); return new Set([...all].map((f) => f.slice(4)));
}
// Nobody needs these for the first picture. Each would come back into the start with a single import, and nothing but the size would tell. Is one of them on the list
// because of you? Load it with import() where it is needed, and quietly before that once the city stands: see `loaded.then` in src/main.js. How a vehicle moves puts itself into VEHICLES, as play/flight.js does.
const LATER = ['play/flight.js', 'play/contact.js', 'play/hover.js', 'play/hangar.js', 'play/seaplane.js', 'play/helicopter.js', 'play/boating.js', 'play/motorboat.js', 'play/swim.js', 'play/drone.js', 'play/photo.js', 'play/still.js', 'play/seagull.js', 'play/wings.js', 'play/moments.js', 'play/walks.js', 'life/network.js', 'life/traffic.js',
  'ui/names.js', 'ui/sheets.js', 'ui/pause.js', 'ui/report.js', 'ui/about.js', 'ui/looks.js', 'ui/counter.js', 'ui/song.js', 'ui/inapp.js', 'sound/music.js', 'sound/tunes.js', 'sound/record.js', 'sound/recipes.js', 'sound/around.js', 'world/site.js', 'world/fireshow.js', 'world/lens.js', 'world/spray.js', 'intro/tour.js'];
test('an import is followed with and without the ending of the file', () => { const dir = mkdtempSync(join(tmpdir(), 'along-')), f = (n, t) => { writeFileSync(join(dir, n), t); return join(dir, n); }; f('b.js', ''); f('c.js', ''); f('d.js', ''); f('e.js', ''); const a = f('a.js', "import './b'; import { c } from './c.js';\nexport { d } from './d';\nimport('./e');"), all = [...along(a)].join(); rmSync(dir, { recursive: true }); for (const n of 'bcd') assert.ok(all.includes(`${n}.js`), n); assert.ok(!all.includes('e.js')); });
test('what is not needed for the first picture stays out of the start', () => {
  const start = along('src/start.js', 'src/main.js'); assert.ok(start.has('world/trees.js') && start.has('ui/ui.js') && start.size > 100, 'the imports are no longer found this way'); for (const f of LATER) assert.ok(existsSync(`src/${f}`), `${f} is gone or has another name: change the list`);
  assert.deepEqual(LATER.filter((f) => start.has(f)), [], 'loaded at the start again');
});
test('the worker for the tiles stays small: its parts come by themselves', () => {
  const worker = along('src/city/tile.worker.js'); assert.ok(worker.has('city/land.js') && worker.has('city/homes.js')); assert.deepEqual(['shopfronts', 'coarse', 'seams', 'box', 'ledges', 'shine', 'dabs', 'fill', 'machines', 'tuck', 'distant', 'ramps', 'tops'].map((n) => `city/${n}.js`).filter((f) => !existsSync(`src/${f}`) || worker.has(f)), []);
});
