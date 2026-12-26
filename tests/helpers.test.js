// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever helped is named by itself, on the page for contributors and in the game, and nobody keeps a list.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import made, { helpers, names } from '../tools/helpers.mjs'; import { REPO } from '../tools/tasks.mjs'; import { thanks } from '../src/ui/credit.js';

const owner = REPO.split('/')[0], esc = (s) => s.replaceAll('<', '&lt;'), places = { vancouver: { areas: [{ by: [{ who: owner, what: 'First version' }, { who: 'ada', what: 'Roofs' }] }, { by: [{ who: 'ada', what: 'Doors' }] }] } };
test('everybody is named once, for areas and finished tasks, and the creator has a line of their own', () => {
  const all = helpers(places, [{ state: 'done', by: '[Grace <3](https://github.com/grace)', title: 'A bridge' }, { state: 'open', by: 'nobody yet', title: 'A tower' }, { state: 'done', title: 'A lamp' }], [{ who: 'Bo', what: 'Photos' }, { who: 'ada', what: 'Photos' }]);
  assert.deepEqual(names(all), ['ada', 'Bo', 'Grace <3']); assert.equal(thanks(names(all), esc), '<div class="with"><h3>With help from</h3><ul><li>ada</li><li>Bo</li><li>Grace &lt;3</li></ul></div>');
});
test('no line while nobody else has helped', () => { assert.equal(thanks(names(helpers({ v: { areas: [{ by: [{ who: owner, what: 'x' }] }] } }, [], [])), esc), ''); });
test('the game gets the same names as the page for contributors', () => {
  const p = made(), id = p.resolveId('made:helpers'); assert.equal(p.resolveId('./about.js'), null); assert.equal(p.load(id), `export default ${JSON.stringify(names())};`); assert.match(readFileSync(new URL('../src/ui/about.js', import.meta.url), 'utf8'), /from 'made:helpers'/);
});
