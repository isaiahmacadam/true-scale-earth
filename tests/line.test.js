// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// On a phone, what the game says is one small line: one message at a time, and each short enough for it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
const none = () => {}, element = (...has) => { const on = new Set(has); return { textContent: '', children: [{}, {}, {}], classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), toggle: none, contains: (c) => on.has(c) }, matches: (s) => on.has(s.slice(1)) }; };
const body = element(); Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener: none }), addEventListener: none, innerWidth: 667, innerHeight: 375, document: { body, documentElement: { style: { setProperty: none } }, addEventListener: none } });
const { UI } = await import('../src/ui/ui.js'), read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
function screen(touch) { body.classList[touch ? 'add' : 'remove']('is-touch'); const parts = { '.hint': element('off'), '.note': element('off') }, ui = Object.assign(Object.create(UI.prototype), { q: (s) => parts[s] }), up = () => Object.keys(parts).filter((k) => !parts[k].matches('.off')).join(' '); return { ui, up, hint: parts['.hint'], note: parts['.note'] }; }

test('on a phone a hint waits until the place you found has gone, and then has its whole time', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { ui, up, hint, note } = screen(true), long = 1500 + 50 * 'TowerTall1 of 9'.length;
  ui.note('Tower', 'Tall', '1 of 9'); assert.equal(up(), '.note'); assert.equal(note.children[1].textContent, 'Tall'); ui.hint('Push', 3000); assert.equal(up(), '.note', 'one at a time');
  t.mock.timers.tick(long - 1); assert.equal(up(), '.note'); t.mock.timers.tick(1); assert.equal(up(), ''); t.mock.timers.tick(400); assert.equal(up(), '.hint'); assert.equal(hint.textContent, 'Push');
  t.mock.timers.tick(2999); assert.equal(up(), '.hint'); t.mock.timers.tick(1); assert.equal(up(), ''); t.mock.timers.tick(60000); assert.equal(up(), '', 'and it is said once');
});
test('a place waits for a hint in the same way, only the latest one waits, and a newer hint takes the place of a hint', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { ui, up, hint, note } = screen(true);
  ui.hint('One', 2000); ui.hint('Two', 2000); assert.equal(hint.textContent, 'Two'); ui.note('A', '', ''); ui.note('B', '', ''); assert.equal(up(), '.hint'); t.mock.timers.tick(2000); assert.equal(up(), ''); t.mock.timers.tick(400); assert.equal(up(), '.note'); assert.equal(note.children[0].textContent, 'B');
  ui.hint('Late'); ui.hush = true; t.mock.timers.tick(60000); assert.equal(up(), '', 'nothing is said once the game is quiet');
});
test('on a computer both have a place of their own, as long as before', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { ui, up } = screen(false); ui.note('A', 'b', 'c'); ui.hint('Push'); assert.equal(up(), '.hint .note'); t.mock.timers.tick(5000); assert.equal(up(), '.note'); t.mock.timers.tick(4000); assert.equal(up(), '');
});
test('screen readers hear both, and the words for thumbs fit one line', () => {
  for (const k of ['hint', 'note']) assert.match(read('src/ui/ui.js'), new RegExp(`class="hud ${k} off" role="status"`));
  const main = read('src/main.js'), said = [...main.matchAll(/ui\.hint\((?:nose\()?by\((?:`[^`]*`[^,]*|'(?:[^'\\]|\\.)*'), '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]); assert.ok(said.length >= 6, `${said.length} found`); for (const s of said) assert.ok(s.length <= 64, `${s.length} letters: ${s}`);
});
