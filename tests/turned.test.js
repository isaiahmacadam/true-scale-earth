// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// An upright phone draws the game turned by a quarter. Whatever is laid over the city must turn with it, so nothing but
// src/ui/screen.js may ask the browser how big the page is.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const src = new URL('../src/', import.meta.url), files = readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.js') && !f.endsWith('screen.js'));
test('the size of the picture is asked of src/ui/screen.js', () => {
  const bad = files.flatMap((f) => readFileSync(new URL(f, src), 'utf8').split('\n').flatMap((l, i) => /innerWidth|innerHeight/.test(l) ? [`${f}:${i + 1}`] : [])); assert.deepEqual(bad, []);
});
test('nothing is laid over the page itself, only into #ui', () => {
  const bad = files.flatMap((f) => readFileSync(new URL(f, src), 'utf8').split('\n').some((l) => /document\.body\.(append|prepend)/.test(l) && !l.startsWith('main().catch')) ? [f] : []); assert.deepEqual(bad, []);       // except the words that say the game cannot start
});

// a device that is turned: the page lies on the glass by 0, 90, 180 or 270 degrees, as `orientation` tells
const L = 1194, S = 754; Object.assign(globalThis, { innerWidth: L, innerHeight: S, orientation: 90, matchMedia: () => ({ matches: true }), scrollX: 0, scrollY: 0, document: { body: { classList: { on: new Set(), toggle(c, v) { this.on[v ? 'add' : 'delete'](c); }, add(c) { this.on.add(c); }, remove(c) { this.on.delete(c); } } }, documentElement: { style: { setProperty() {} } } } });
const heard = {}, frames = []; let clock = 0; globalThis.addEventListener = (n, f) => { (heard[n] ||= []).push(f); }; globalThis.requestAnimationFrame = (f) => frames.push(f); const clockNow = performance.now; performance.now = () => clock; test.after(() => { performance.now = clockNow; });
const tell = (type, isTrusted = false) => { for (const f of heard[type] || []) f({ type, isTrusted }); }; globalThis.dispatchEvent = (e) => tell(e.type);
const { area, at, box, measure, settle, title } = await import('../src/ui/screen.js'), pass = (ms) => { for (const end = clock + ms; clock < end; clock += 16) for (const f of frames.splice(0)) f(); }, on = document.body.classList.on; settle(); addEventListener('resize', () => measure()); title(false);
const size = (a) => { [globalThis.innerWidth, globalThis.innerHeight] = a % 180 ? [L, S] : [S, L]; }, side = (a) => { globalThis.orientation = a === 270 ? -90 : a; };
const turn = { 'size first': (a) => { size(a); tell('resize', true); pass(120); side(a); tell('orientationchange', true); }, 'direction first': (a) => { side(a); tell('orientationchange', true); pass(120); size(a); tell('resize', true); }, 'at once': (a) => { side(a); size(a); tell('resize', true); tell('orientationchange', true); }, 'without a word about the size': (a) => { side(a); tell('orientationchange', true); pass(200); size(a); } };
test('held upright, the game stays as it lay on the glass, whichever way the device was turned', () => {
  for (const [how, go] of Object.entries(turn)) for (const from of [90, 270]) for (const to of [0, 180]) { go(from); pass(1500); assert.deepEqual([area.w, area.h, area.turned, area.lies], [L, S, false, from], how); go(to); pass(1500); assert.deepEqual([area.w, area.h, area.turned, area.lies], [L, S, true, from], `${how}, ${from} to ${to}`); assert.equal(on.has('left'), area.left); }
});
test('fingers and boxes follow the game, turned either way', () => {
  for (const from of [90, 270]) { turn['at once'](from); pass(1500); turn['at once'](0); pass(1500); const top = from === 90 ? { clientX: S - 5, clientY: 100 } : { clientX: 5, clientY: L - 100 }; assert.deepEqual(at(top), [100, 5]); const r = from === 90 ? { left: S - 25, right: S - 5, top: 100, bottom: 160 } : { left: 5, right: 25, top: L - 160, bottom: L - 100 }; assert.deepEqual(box({ getBoundingClientRect: () => r }), [100, 5, 160, 25]); }
});
test('a turn is covered until it has come to rest, and lets every finger go', () => {
  let let_go = 0; addEventListener('turning', () => let_go++); turn['at once'](90); pass(1500); let_go = 0; assert.ok(!on.has('turning')); turn['size first'](0); assert.ok(on.has('turning')); assert.ok(let_go > 0); pass(300); assert.ok(on.has('turning')); pass(400); assert.ok(!on.has('turning')); let_go = 0; globalThis.innerHeight -= 60; tell('resize', true); pass(900); assert.equal(let_go, 0, 'the bars of the browser come and go without a curtain'); assert.equal(area.w, L - 60);
});
test('the start page stands upright, however the device is held, and the ride begins on its side', () => {
  turn['at once'](90); pass(1500); title(true); for (const a of [0, 90, 180, 270, 0]) { turn['size first'](a); pass(1500); assert.deepEqual([area.w, area.h, area.turned, area.lies], [a % 180 ? L : S, a % 180 ? S : L, false, a]); }
  title(false); assert.ok(on.has('turning')); pass(1500); assert.deepEqual([area.w, area.h, area.turned, area.lies], [L, S, true, 90]); assert.ok(!on.has('turning'));
});
test('only src/ui/screen.js asks how the device is held', () => { const bad = files.filter((f) => /screen\.orientation|globalThis\.orientation|orientationchange/.test(readFileSync(new URL(f, src), 'utf8'))); assert.deepEqual(bad, []); });
