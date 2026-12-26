// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Into the drone with the keys: F shows the ways to get around, and only then G picks the drone. The lines are taken from the game and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = src('main.js'), ui = src('ui/ui.js');

test('G alone does nothing, and starts the drone while the row of vehicles is in sight', () => {
  const lines = main.match(/if \(c === 'KeyG'[^;]*;/g); assert.equal(lines.length, 1); const press = new Function('c', 'ui', 'launch', lines[0]), getter = ui.match(/get choosing\(\) \{(.*)\}\n/); let off = true, flights = 0;
  const row = { matches: (s) => s === '.off' && off }, choosing = getter && new Function(getter[1]), page = { q: (s) => (assert.equal(s, '.ways'), row), get choosing() { return choosing?.call(this); } }, hit = () => { flights = 0; press('KeyG', page, () => flights++); return flights; };
  assert.equal(hit(), 0, 'the row is away'); off = false; assert.equal(hit(), 1, 'the row is there');
});
test('F brings the row, the row names G beside the drone, and the list of keys says F first', () => {
  assert.match(main, /if \(c === SWITCH\.walk\) go\(/); assert.match(main, /function go\(kind\) \{[\s\S]*?ui\.ways\(garage\);[\s\S]*?\n {2}\}/);
  assert.match(ui, /k === 'drone' \? '<kbd class="kb">G<\/kbd>'/); assert.match(ui, /<kbd>F, then G<\/kbd> drone/); assert.doesNotMatch(ui, /<kbd>G<\/kbd> drone/);
});
test('G has 4 seconds after F, as long as the row is in sight, and not a moment more', async (t) => {
  registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) }); const none = () => {}, element = () => { const on = new Set(['off']); return { classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), toggle: none }, matches: (s) => on.has(s.slice(1)) }; };
  Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener: none }), addEventListener: none, innerWidth: 1280, innerHeight: 800, document: { body: element(), documentElement: { style: { setProperty: none } }, addEventListener: none } }); const { UI } = await import('../src/ui/ui.js'); t.mock.timers.enable({ apis: ['setTimeout'] });
  const row = element(), ui = Object.assign(Object.create(UI.prototype), { q: (s) => s === '.ways' ? row : element(), root: { querySelectorAll: () => [], classList: { toggle: none } }, row: none }), garage = (list, up) => ({ now: 'walk', up, label: (k) => k, fitting: () => list }), lasts = (g, ms) => { ui.ways(g); assert.ok(ui.choosing); t.mock.timers.tick(ms - 1); assert.ok(ui.choosing, `still there after ${ms - 1} ms`); t.mock.timers.tick(1); assert.ok(!ui.choosing, `gone after ${ms} ms`); };
  assert.ok(!ui.choosing, 'not before F'); lasts(garage(['walk', 'bike', 'drone']), 4000); lasts(garage(['walk', 'bike']), 1800); lasts(garage(['walk', 'bike', 'drone'], true), 1800);
});
test('fingers, the mouse and the controller get into the drone without a key', () => {
  assert.match(main, /drone: \(\) => launch\(\)/, 'its button'); assert.match(main, /garage\.coming\(\)\) === 'drone'\) return launch\(\)/, 'the next vehicle, with Y or V'); assert.match(ui, /\['drone', 'Drone'\]/);
});
