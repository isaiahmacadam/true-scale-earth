// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// V, tapped and held: a tap takes the next way of getting around, held it opens the row to choose from.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { Pick } from '../src/play/pick.js';
const choose = () => { const did = [], p = new Pick({ list: () => ['walk', 'bike', 'scooter'], now: () => 'bike', next: () => did.push('next'), take: (k) => did.push(k), show: (l, i) => did.push(l ? `mark ${i}` : 'shut') }), held = (s) => { p.press(); for (let t = 0; t < s; t += .02) p.step(.02, true); }, let_ = () => p.step(.02, false); return { p, did, held, let_ }; };
test('a tap takes the next one, and only once', () => { const { did, held, let_ } = choose(); held(.2); assert.deepEqual(did, []); let_(); let_(); assert.deepEqual(did, ['next']); });
test('held, the row stays open: arrows, numbers and the mouse move the mark, and letting go takes it', () => {
  for (const [go, want] of [[(p) => p.key('ArrowRight'), 'scooter'], [(p) => p.key('ArrowLeft'), 'walk'], [(p) => { p.key('ArrowRight'); p.key('ArrowRight'); }, 'walk'], [(p) => p.key('Digit3'), 'scooter'], [(p) => p.to(0), 'walk'], [(p) => p.slide(.4), 'scooter'], [(p) => p.click(2), 'scooter']]) { const { p, did, held, let_ } = choose(); held(1); assert.deepEqual(did, ['mark 1']); go(p); let_(); let_(); assert.equal(did.at(-1), want); assert.equal(did.at(-2), 'shut'); }
});
test('leaving boarding range while V is held cancels only the choice that is gone', () => {
  for (const kind of ['seaplane', 'motorboat']) {
    const list = ['walk', 'bike', 'seaplane', 'motorboat'], did = [];
    const p = new Pick({ list: () => list.slice(), now: () => 'walk', take: (k) => did.push(k), show() {} });
    p.press(); p.step(.4, true); p.to(list.indexOf(kind)); list.splice(2, 1); p.step(.1, false);
    assert.deepEqual(did, kind === 'seaplane' ? [] : ['motorboat']); assert.ok(!p.open);
  }
});
test('letting go without a choice changes nothing, nor does Escape, and other keys keep their meaning', () => {
  const { p, did, held, let_ } = choose(); held(1); assert.equal(p.key('KeyL'), false); let_(); assert.deepEqual(did, ['mark 1', 'shut']); held(1); p.key('ArrowRight'); assert.equal(p.key('Escape'), true); let_(); assert.equal(did.at(-1), 'shut'); assert.equal(p.key('ArrowLeft'), false, 'closed');
});
// the game's own lines around it, with a page that hears keys and a garage beside the drone
function game(pad = false) {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), did = [], hear = {}, keys = new Set(), lines = main.match(/ {2}const choose = new Pick[\s\S]*?function takes\(\) \{.*\}\n/)[0], v = main.match(/if \(c === SWITCH\.key\) \{[^}]*\}/)[0], g = main.match(/if \(c === 'KeyG'[^;]*;/)[0], ui = { picks: false, pick: (_, l) => { ui.row = l; if (l) ui.picks = false; }, get choosing() { return ui.picks; }, unpick: () => { ui.picks = false; } };
  const env = { Pick, SWITCH: { key: 'KeyV' }, garage: { fitting: () => ['walk', 'bike', 'scooter', 'drone'], now: 'walk' }, ui, cursor() {}, going: () => false, go: (k, asked) => { did.push(k || 'next'); ui.picks = !!asked; }, launch: () => did.push('drone'), input: { keys, glance: [0, 0] }, pad: { using: pad, drop() {} }, playing: true, mapOpen: false, under: 0, swim: null, rooms: null, rider: { walk: true }, photo: null, dispatchEvent() {}, addEventListener: (n, f) => (hear[n] = f) };
  const { key, step } = new Function(...Object.keys(env), `${lines} return { key: (c) => { if (choose.key(c)) return; ${v} ${g} }, step: choosing };`)(...Object.values(env)); return { did, ui, hear, step, down: (c) => { key(c); keys.add(c); }, up: (c) => { keys.delete(c); hear.keyup({ code: c }); }, clear: () => keys.clear(), key };
}
test('a tap acts with the first picture after the key is let go, and the row opens after a quarter of a second', () => {
  const t = game(); t.down('KeyV'); t.step(1 / 60); assert.deepEqual(t.did, []); t.up('KeyV'); t.step(1 / 60); assert.deepEqual(t.did, ['next']); for (const fps of [30, 60, 120]) { const h = game(); let s = 0; h.down('KeyV'); while (!h.ui.row && s < 1) { h.step(1 / fps); s += 1 / fps; } assert.ok(s >= .25 - 1e-9 && s <= .25 + 1.01 / fps, `${s}`); }
});
test('a key that repeats, a lost focus or another tab while V is down neither boards nor switches anything', () => {
  for (const s of [.1, 1]) for (const n of ['blur', 'pagehide', 'visibilitychange']) { const t = game(); t.down('KeyV'); for (let i = 0; i < s * 60; i++) t.step(1 / 60); if (s === 1) t.key('ArrowRight'); t.clear(); t.hear[n]({}); t.step(1 / 60); for (let i = 0; i < 60; i++) t.step(1 / 60); t.up('KeyV'); t.step(1 / 60); assert.deepEqual(t.did, [], `${n} after ${s} s`); assert.ok(!t.ui.row); }
  const mac = game(); mac.down('KeyV'); mac.step(1 / 60); mac.clear(); mac.hear.keyup({ code: 'MetaLeft' }); mac.step(1 / 60); assert.deepEqual(mac.did, []); assert.match(readFileSync(new URL('../src/play/input.js', import.meta.url), 'utf8'), /if \(!e\.repeat\) this\.on\.key\?\.\(code\)/, 'a key that repeats is no new press');
});
test('holding V never starts the drone, nor does G meanwhile or after a choice', () => {
  const t = game(); t.down('KeyV'); for (let i = 0; i < 60; i++) t.step(1 / 60); assert.deepEqual(t.ui.row, ['walk', 'bike', 'scooter']); t.key('KeyG'); assert.deepEqual(t.did, []); t.key('ArrowRight'); t.up('KeyV'); t.step(1 / 60); assert.deepEqual(t.did, ['bike']); t.key('KeyG'); assert.deepEqual(t.did, ['bike']);
});
test('with a controller the button acts as it is pressed, as before', () => { const t = game(true); t.key('KeyV'); assert.deepEqual(t.did, ['next']); for (let i = 0; i < 60; i++) t.step(1 / 60); assert.deepEqual(t.did, ['next']); assert.ok(!t.ui.row); });
test('what the other keys do stays as it was', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8'); assert.match(main, /if \(c === SWITCH\.walk\) go\(rider\.walk \? garage\.last : 'walk', true\)/, 'F gets you off and back on'); assert.match(main, /next: \(\) => go\(undefined, true\)/, 'a tap boards what is on offer, as before');
  assert.match(main, /if \(photo\) return photo\.key\(c\); if \(choose\.key\(c\)\) return;/, 'V in the drone still brings you back'); assert.match(main, /home\(\)\) return; takes\(\)/, 'a pause closes the row'); assert.match(css, /\.ways\.held \{ pointer-events: auto; \}/);
});
