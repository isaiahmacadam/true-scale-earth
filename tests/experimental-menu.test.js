// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The experimental settings in the menu: they ask first, name only what a device has, and leave the usual sheets alone.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { experiments } from '../src/experimental.js';
const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), sheets = read('ui/sheets.js'), main = read('main.js');
test('only "Turn on" turns them on, and the switch under More asks', () => {
  assert.deepEqual([...sheets.matchAll(/on\.set\('experimental', (\w+)\)/g)].map((m) => m[1]).sort(), ['false', 'true']); assert.match(sheets, /yes\.onclick = async \(\) => \{[^}]*on\.set\('experimental', true\)/);
  const more = sheets.match(/if \(k === 'more'\) \{[\s\S]*?\n {2}if \(k === 'sky'\)/)[0]; assert.match(more, /turn\('Experimental settings'/); assert.match(more, /if \(x && i\.checked && list\.isConnected\) ask\(x\); return false;/, 'the switch stays off until then'); assert.doesNotMatch(more, /'experimental', true/);
});
test('a phone is not offered what it cannot have', () => {
  const said = (x, from = 'This adds') => new Function('x', `return \`${sheets.match(new RegExp(`<p>(${from} .*?)</p>`))[1]}\``)(x), phone = said(experiments(true)), computer = said(experiments(false, 8));
  assert.equal(phone, 'This adds a draw distance slider, and wind and rain sliders in Time and weather.'); assert.equal(computer, 'This adds XUltra graphics, chaotic traffic, chaotic people, a draw distance slider, and wind and rain sliders in Time and weather.');
  assert.match(sheets, /most = more && !more\.phone, many = most \?/); assert.equal(said(experiments(true), 'They can'), 'They can make the game very slow.'); assert.equal(said(experiments(false, 8), 'They can'), 'They can make the game very slow. A dedicated graphics card is strongly recommended.');
});
test('without the switch the sheets have the choices they always had', () => {
  assert.match(sheets, /const more = s\.experimental && on\.extra,/); assert.match(sheets, /const MANY = \[\['none', 'None'\], \['light', 'Light'\], \['heavy', 'Busy'\]\]/); assert.match(sheets, /\.\.\.\(most \? \[\['xultra', 'XUltra'\]\] : \[\]\)/);
  for (const key of ['distance', 'windSpeed', 'rainAmount']) { const at = sheets.indexOf(`'${key}'`), open = sheets.lastIndexOf('if (more) {', at); assert.ok(open > 0 && at - open < 400, `${key} only with it`); }
});
test('each step of the draw distance has a name, and the last is XUltra', () => {
  const names = eval(sheets.match(/textContent = (\[[^\]]*\])\[s\.distance \|\| 0\]/)[1]); assert.equal(names.length, experiments(false, 8).max + 1); assert.equal(names.at(-1), 'XUltra'); assert.notEqual(names[experiments(true).max], undefined);
});
test('after the game stopped, one short line says that they are off', () => {
  const [, line] = main.match(/if \(recovered\) setTimeout\(\(\) => ui\.hint\('([^']*)'/); assert.match(line, /^Experimental settings are off/); assert.ok(line.length <= 64, `${line.length} letters`);
});
