// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The program at the start is as large with one city as with ten, and what is wrong in one city's files is no trouble for another.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { dirname, join } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite'; import own, { FILES, PLACES, citiesIn } from '../tools/own.mjs'; import { listed } from '../src/city/own.js';
const root = fileURLToPath(new URL('../', import.meta.url));

// a small world with these cities, built as the game is
async function world(cities) {
  const dir = mkdtempSync(join(tmpdir(), 'own-')), put = (f, text) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); };
  put('start.js', `export { ownOf } from ${JSON.stringify(join(root, 'src/city/own.js'))};`);
  for (const [c, files] of Object.entries(cities)) for (const f in files) put(`cities/${c}/${f}`, files[f]);
  const { output } = await build({ root: dir, configFile: false, logLevel: 'silent', plugins: [own()], build: { minify: true, modulePreload: false, outDir: 'out', target: 'es2022', lib: { entry: join(dir, 'start.js'), formats: ['es'], fileName: 'start' } } }).then((r) => [r].flat()[0]);
  const entry = output.find((o) => o.isEntry); return { size: entry.code.length, load: () => import(pathToFileURL(join(dir, 'out', entry.fileName)).href), end: () => rmSync(dir, { recursive: true, force: true }) };
}
const city = (n) => ({ 'city.json': '{}', 'heights.json': '{"only":"for the map"}', 'people.json': `{"name":"${n}"}`, 'rooms.json': `{"rooms":["${n}"]}`, 'festive/winter.json': '{"id":"winter"}', 'models/tower.js': `export default "tower of ${n}";`, 'models/tower.json': '{}', 'rough-walls.json': '{"many":[1,2,3]}' });

test('the program is as large with one city as with ten, and each finds what is its own', async () => {
  const all = Object.fromEntries('abcdefghij'.split('').map((c) => [`city-${c}`, city(c)])), one = await world({ 'city-a': all['city-a'] }), ten = await world(all);
  try {
    assert.equal(ten.size, one.size); const { ownOf } = await ten.load();
    for (const c of ['a', 'j']) { const o = await ownOf(`city-${c}`); assert.deepEqual(o.inside.rooms, [c]); assert.equal((await o('people.json')()).default.name, c); assert.equal((await o('models/tower.js')()).default, `tower of ${c}`); assert.equal(o.all('festive/').length, 1); assert.match(await o('rough-walls.json')(), /rough-walls|^data:/, 'only its address'); assert.equal(o('wildlife.json'), undefined); assert.equal(o('heights.json'), undefined, 'what only makes the map stays out of the game'); }
    const none = await ownOf('nowhere'); assert.equal(none('people.json'), undefined); assert.deepEqual(none.all('festive/'), []); assert.deepEqual(none.inside, {});
  } finally { one.end(); ten.end(); }
});
test('a model that fails in one city stops neither that city nor another one', async () => {
  const w = await world({ good: city('good'), bad: { ...city('bad'), 'models/tower.js': 'null.fall; export default 1;' } });
  try { const { ownOf } = await w.load(), bad = await ownOf('bad'); await assert.rejects(bad('models/tower.js')()); assert.equal((await bad('people.json')()).default.name, 'bad'); assert.equal((await (await ownOf('good'))('models/tower.js')()).default, 'tower of good'); } finally { w.end(); }
});
test('no part of the program looks through the folders of all cities, and every file it asks for is on the list', () => {
  const src = readdirSync(join(root, 'src'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(join(root, 'src', f), 'utf8')]), names = new Set(FILES.flatMap((f) => { const [, a, b] = f.match(/^\{(.*)\}(.*)$/) || []; return a ? a.split(',').map((x) => x + b) : []; }).concat(PLACES));
  for (const [f, text] of src) { assert.ok(!/import\.meta\.glob/.test(text), f); for (const [, n] of text.matchAll(/\bown(?:\?\.)?\('([\w-]+\.json)'\)/g)) assert.ok(names.has(n), `${f} asks for ${n}`); }
  assert.ok(citiesIn(root).includes('vancouver'));
});
test('a private model goes before a public one of the same name', () => { const o = listed('x', { files: { '/cities/x/private/a.js': 1, '/cities/x/models/a.js': 2 } }); assert.equal(o('private/a.js') || o('models/a.js'), 1); assert.equal(o('models/b.js'), undefined); });
