// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// On a phone, what the game says is one small line: one message at a time, the hint first, and each short enough for it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
const none = () => {}, element = (...has) => { const on = new Set(has); return { textContent: '', children: [{}, {}, {}], classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), toggle: none, contains: (c) => on.has(c) }, matches: (s) => on.has(s.slice(1)) }; };
const body = element(); Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener: none }), addEventListener: none, innerWidth: 667, innerHeight: 375, document: { body, documentElement: { style: { setProperty: none } }, addEventListener: none } });
const { UI } = await import('../src/ui/ui.js'), read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
function screen(touch) { body.classList[touch ? 'add' : 'remove']('is-touch'); const parts = { '.hint': element('off'), '.note': element('off') }, ui = Object.assign(Object.create(UI.prototype), { q: (s) => parts[s] }), up = () => Object.keys(parts).filter((k) => !parts[k].matches('.off')).join(' '); return { ui, up, hint: parts['.hint'], note: parts['.note'] }; }

const words = { mock: (t) => t.mock.timers.enable({ apis: ['setTimeout', 'Date'] }), long: 1500 + 50 * 'TowerTall1 of 9'.length };
test('on a phone a hint shows at once, and the place you found comes back afterwards for the time it had left', (t) => {
  words.mock(t); const { ui, up, hint, note } = screen(true), tick = (ms) => t.mock.timers.tick(ms);
  ui.note('Tower', 'Tall', '1 of 9'); assert.equal(up(), '.note'); assert.equal(note.children[1].textContent, 'Tall'); tick(100); ui.hint('Climb or turn', 1600); assert.equal(up(), '.hint', 'at once, and alone'); assert.equal(hint.textContent, 'Climb or turn');
  tick(1599); assert.equal(up(), '.hint'); tick(1); assert.equal(up(), ''); tick(399); assert.equal(up(), ''); tick(1); assert.equal(up(), '.note'); tick(words.long - 101); assert.equal(up(), '.note'); tick(1); assert.equal(up(), ''); tick(60000); assert.equal(up(), '', 'and that is all');
  ui.note('Tower', 'Tall', '1 of 9'); tick(words.long - 50); ui.hint('Lamp on', 1200); tick(1200); tick(400); tick(1999); assert.equal(up(), '.note', 'long enough to read'); tick(1); assert.equal(up(), '');
});
test('a place waits for the hint that is there, only the latest one waits, and no older hint ever comes back over a newer one', (t) => {
  words.mock(t); const { ui, up, hint, note } = screen(true), tick = (ms) => t.mock.timers.tick(ms);
  ui.hint('One', 2000); ui.note('A', '', ''); ui.note('B', '', ''); assert.equal(up(), '.hint'); tick(1000); ui.hint('Two', 2000); assert.equal(hint.textContent, 'Two'); tick(1999); assert.equal(up(), '.hint'); tick(1); assert.equal(up(), '');
  tick(200); ui.hint('In the gap', 1000); assert.equal(up(), '.hint'); assert.equal(hint.textContent, 'In the gap'); tick(999); assert.equal(up(), '.hint', 'the place does not come over it'); tick(1); tick(400); assert.equal(up(), '.note'); assert.equal(note.children[0].textContent, 'B');
  tick(60000); assert.equal(up(), ''); assert.equal(hint.textContent, 'In the gap');
});
test('boarding, the photo mode and the drone take the place away for good, and their own hint has the line', (t) => {
  words.mock(t); const { ui, up, hint } = screen(true), tick = (ms) => t.mock.timers.tick(ms);
  for (const before of [() => ui.note('Tower', 'Tall', '1 of 9'), () => { ui.hint('Back on dry land', 3000); ui.note('Tower', 'Tall', '1 of 9'); }, () => { ui.note('Tower', 'Tall', '1 of 9'); ui.hint('Lamp on', 100); tick(100); }]) {
    before(); ui.note(); ui.hint('Lever up', 6000); assert.equal(up(), '.hint'); tick(5999); assert.equal(up(), '.hint'); assert.equal(hint.textContent, 'Lever up'); tick(1); assert.equal(up(), ''); tick(60000); assert.equal(up(), '', 'the place is gone');
  }
  assert.match(read('src/main.js'), /ui\.ways\(garage, false, asked\); ui\.note\(\);/); assert.match(read('src/play/photo.js'), /ui\.note\(\);[^\n]*\n[^\n]*\n\s*ui\.hint\(this\.hello/); assert.match(read('src/play/drone.js'), /class Drone extends Photo/);
});
test('while the game is quiet nothing is said', () => { const { ui, up } = screen(true); ui.hush = true; ui.hint('a'); ui.note('b', '', ''); assert.equal(up(), ''); });
test('on a computer both have a place of their own, as long as before', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const { ui, up } = screen(false); ui.note('A', 'b', 'c'); ui.hint('Push'); assert.equal(up(), '.hint .note'); t.mock.timers.tick(5000); assert.equal(up(), '.note'); t.mock.timers.tick(4000); assert.equal(up(), '');
});
test('screen readers hear both, and the words for thumbs fit one line', () => {
  for (const k of ['hint', 'note']) assert.match(read('src/ui/ui.js'), new RegExp(`class="hud ${k} off" role="status"`));
  const main = read('src/main.js'), said = [...main.matchAll(/ui\.hint\((?:nose\()?by\((?:`[^`]*`[^,]*|'(?:[^'\\]|\\.)*'), '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]); assert.ok(said.length >= 6, `${said.length} found`); for (const s of said) assert.ok(s.length <= 64, `${s.length} letters: ${s}`);
});
test('the open menu is never covered: the place and the list step aside, a warning stays and lies behind its buttons', () => {
  const css = read('src/ui/touch.css'); assert.match(css, /#ui:has\(\.tools\.open\) :is\(\.note, \.card\) \{ visibility: hidden;/); assert.match(css, /\.tools\.open \{ z-index: 1; \}/); assert.doesNotMatch(css, /:has\(\.tools\.open\) :is\([^)]*\.hint/);
  assert.match(css, /#ui:has\(\.fps\):not\(:has\(\.tools\.open\)\) \{ --under: 50px; \}/); assert.match(css, /#ui:has\(\.tools\.open\) \.fps \{ visibility: hidden; \}/, 'the counter makes room for the warning');
});
test('a controller keeps the links beside the title and the first row of the settings apart: they overlap by 3px at most', () => {
  const css = read('src/ui/touch.css'), line = +read('src/ui/style.css').match(/\.panel h2 \{[^}]*font: 600 (\d+)px\/1 /)[1], [, above, below] = css.match(/\.is-touch \.panel h2 \{ padding: (\d+)px \d+px (\d+)px 0; \}/).map(Number), top = +css.match(/\.is-touch \.panel \.links \{[^}]*top: (-?\d+)px/)[1], tall = +read('src/ui/style.css').match(/\.links > \* \{[^}]*min-height: (\d+)px/)[1];
  assert.ok(tall >= 44); assert.ok(top + tall - (above + line + below) <= 3, `${top + tall - (above + line + below)}px`);
});
