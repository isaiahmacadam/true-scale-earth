// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The experimental settings in the menu: they ask first, name only what a device has, and leave the usual sheets alone.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { experiments } from '../src/experimental.js';
// as much of a page as the sheets need
class El {
  constructor(tag, has = {}) { this.tag = tag; this.has = has; this.kids = []; this.up = null; this.style = { setProperty: (k, v) => { this.style[k] = v; } }; this.classList = { contains: (c) => this.words.includes(c), add: (c) => { this.has.class = [...this.words, c].join(' '); }, remove: (c) => { this.has.class = this.words.filter((w) => w !== c).join(' '); } }; this.checked = 'checked' in has; this.value = has.value; this.hidden = false; this.dataset = Object.fromEntries(Object.entries(has).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v])); }
  get words() { return (this.has.class || '').split(' ').filter(Boolean); } get children() { return this.kids.filter((e) => e instanceof El); } get lastElementChild() { return this.children.at(-1); } get isConnected() { return this === page || !!this.up?.isConnected; }
  get textContent() { return this.kids.map((e) => e instanceof El ? e.textContent : e).join(''); } set textContent(t) { this.kids = [t]; }
  setAttribute(k, v) { this.has[k] = String(v); } append(...all) { for (const e of all) { e.remove(); e.up = this; this.kids.push(e); } } remove() { if (this.up) this.up.kids = this.up.kids.filter((e) => e !== this); this.up = null; }
  matches(s) { return s.split(',').some((one) => { const [, tag, rest] = one.trim().match(/^([\w]*)(.*)$/); return (!tag || tag === this.tag) && [...rest.matchAll(/\.([\w-]+)|\[([\w-]+)(?:=([^\]]+))?\]/g)].every(([, c, k, v]) => c ? this.words.includes(c) : k in this.has && (v === undefined || this.has[k] === v)); }); }
  querySelectorAll(s) { return this.children.flatMap((e) => [...e.matches(s) ? [e] : [], ...e.querySelectorAll(s)]); } querySelector(s) { return this.querySelectorAll(s)[0] ?? null; } closest(s) { return this.matches(s) ? this : this.up?.closest(s); }
  focus() { focused = this; } scrollIntoView() {} getClientRects() { return [0]; } click() { if (this.tag === 'input') { this.checked = !this.checked; this.onchange(); } else this.onclick(); }
}
function el(html) { const top = new El('top'); let at = top; for (const [, end, tag, rest, text] of html.matchAll(/<(\/?)([\w]+)([^>]*)>|([^<]+)/g)) { if (text) at.kids.push(text); else if (end) at = at.up; else { const e = new El(tag, Object.fromEntries([...rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([, k, v]) => [k, v ?? '']))); e.up = at; at.kids.push(e); if (tag !== 'input') at = e; } } const e = top.children[0]; e.up = null; return e; }
const page = new El('body'); let focused = null; Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, getComputedStyle: () => ({ visibility: 'visible' }), document: { body: page, addEventListener() {}, documentElement: { style: { setProperty() {} } } } });
const { sheet } = await import('../src/ui/sheets.js'), { Steps } = await import('../src/ui/steps.js'), { B } = await import('../src/play/pad.js'), read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const soon = () => new Promise((r) => { setImmediate(r); });

// the page More, opened, with an engine that arrives (or not) as `arrive` says
function open({ phone = false, arrive = async (x) => x, state = {} } = {}) {
  page.kids = []; const x = experiments(phone, 8), sets = [], s = { quality: 'low', traffic: 'light', people: 'light', rate: 'auto', weather: 'clear', wind: 'auto', hour: 12, day: 100, planes: true, trees: true, ...state }; let extra = s.experimental ? x : undefined;
  const on = { state: s, get extra() { return extra; }, experiments: () => arrive(x).then((m) => (extra = m)), set: (k, v) => { sets.push([k, v]); s[k] = v; }, resolutions: () => [[1, 'Normal']], rates: () => [['auto', 'Auto']], level: () => 'low', date: { days: 365, today: 1, of: () => ({ month: 1, date: 1 }), light: () => ({ rise: 6, set: 18 }) } };
  const ui = { on, root: page, man: {}, open: 'set', hint() { assert.fail('a hint lies under the sheet on a phone'); }, panel() {} }; ui.root.matches = () => false; ui.steps = new Steps(ui); const p = el('<section class="panel"><button class="shut"></button></section>'); page.append(p);
  const show = (k, from) => sheet(p, ui, k, { el, esc: (t) => t, MONTH: ['January'] }, from), sw = () => p.querySelector('[data-k=experimental]'), press = (hit) => ui.steps.read({ hit: { [hit]: true }, held: {}, left: [0, 0, 0], right: [0, 0] }, .02); show('more', 'set'); return { p, ui, s, sets, show, sw, press, asked: () => p.querySelector('.ask') };
}
test('a quick double press of A on the switch opens the question and answers "Not now"', async () => {
  const { ui, sets, sw, press, asked } = open(); ui.steps.go(sw()); press(B.A); await soon(); assert.ok(asked()); assert.equal(ui.steps.at.textContent, 'Not now'); assert.equal(focused.textContent, 'Not now');
  press(B.A); await soon(); assert.equal(asked(), null); assert.deepEqual(sets, []); assert.equal(sw().checked, false); assert.equal(ui.steps.at, sw(), 'back where it was');
});
test('only "Turn on" turns them on, and the switch takes them back without a question', async () => {
  const { s, sets, sw, asked } = open(); sw().click(); await soon(); assert.deepEqual(sets, []); asked().querySelector('.yes').click(); await soon(); assert.deepEqual(sets, [['experimental', true]]); assert.equal(asked(), null); assert.equal(sw().checked, true);
  sw().click(); await soon(); assert.equal(s.experimental, false); assert.equal(asked(), null); assert.equal(sw().checked, false);
});
test('while it loads the switch reads as off and the line under it says why, more presses do nothing, and whoever has left is not asked', async () => {
  let come; const { p, sets, sw, asked } = open({ arrive: (x) => new Promise((r) => { come = () => r(x); }) }); const said = () => p.querySelectorAll('[role=status]').map((e) => e.textContent); assert.deepEqual(said(), []); sw().click(); assert.equal(sw().checked, false); assert.deepEqual(said(), ['Loading']); assert.equal(p.querySelector('.lines').lastElementChild, p.querySelector('[role=status]')); sw().click(); assert.equal(sw().checked, false); await soon(); assert.deepEqual(said(), ['Loading']); assert.equal(asked(), null); p.remove(); come(); await soon(); assert.equal(asked(), null); assert.deepEqual(sets, []);
});
test('when it does not arrive, the sheet says so under the switch, once, and the next press can work', async (t) => {
  let fails = true; const { p, sets, sw, asked } = open({ arrive: async (x) => { if (fails) throw new Error('offline'); return x; } }), said = () => p.querySelectorAll('[role=status]').map((e) => e.textContent), list = p.querySelector('.lines'), rows = list.style['--rows'];
  sw().click(); await soon(); assert.deepEqual(said(), ['This part did not arrive. Reload to get it.']); assert.equal(list.lastElementChild, p.querySelector('[role=status]')); assert.equal(list.children.at(-2).lastElementChild, sw()); assert.equal(sw().checked, false); assert.equal(list.style['--rows'], `repeat(${Math.ceil(list.children.length / 2)}, auto)`, `room for it on a phone, before ${rows}`);
  sw().click(); await soon(); assert.equal(said().length, 1); fails = false; sw().click(); await soon(); assert.ok(asked()); assert.deepEqual(sets, []);
  t.mock.timers.enable({ apis: ['setTimeout'] }); const slow = open({ arrive: () => new Promise(() => {}) }); slow.sw().click(); const line = slow.p.querySelector('[role=status]'); t.mock.timers.tick(9999); await soon(); assert.equal(line.textContent, 'Loading'); t.mock.timers.tick(1); await soon(); assert.equal(line.textContent, 'This part did not arrive. Reload to get it.', 'after ten seconds too');
});
test('the question names what the device has, and screen readers get all of it', async () => {
  const said = async (phone) => { const { p, sw, asked } = open({ phone }); sw().click(); await soon(); const a = asked(); assert.equal(a.has.role, 'group'); assert.equal(p.querySelector('h2').has.id, a.has['aria-labelledby']); const ids = a.has['aria-describedby'].split(' '), all = a.querySelectorAll('p'); assert.deepEqual(all.map((e) => e.has.id), ids); return all.slice(0, 2).map((e) => e.textContent); };
  assert.deepEqual(await said(true), ['This adds a draw distance slider, and wind and rain sliders in Time and weather.', 'They can make the game very slow.']);
  assert.deepEqual(await said(false), ['This adds XUltra graphics, chaotic traffic, chaotic people, a draw distance slider, and wind and rain sliders in Time and weather.', 'They can make the game very slow. A dedicated graphics card is strongly recommended.']);
});
test('the extra choices are there only with the switch on, and a phone gets only the sliders', () => {
  const has = (o) => { const { p, show } = open(o), found = () => ['[data-v=xultra]', '[data-v=chaotic]', '[data-k=distance]', '[data-k=windSpeed]', '[data-k=rainAmount]'].map((q) => p.querySelectorAll(q).length); show('set'); const a = found(); show('sky'); return [...a.slice(0, 3), ...found().slice(3)]; };
  assert.deepEqual(has(), [0, 0, 0, 0, 0]); assert.deepEqual(has({ state: { experimental: true } }), [1, 2, 1, 1, 1]); assert.deepEqual(has({ phone: true, state: { experimental: true } }), [0, 0, 1, 1, 1]);
});
test('no rain, then clear and rain again: the slider and its figure are back at 100%', () => {
  const { p, s, ui, show } = open({ state: { experimental: true, weather: 'rain' } }), x = experiments(false, 8), rain = () => p.querySelector('[data-k=rainAmount]'), says = () => [+rain().value, rain().closest('.one').querySelector('b').textContent, rain().closest('.one').hidden], pick = (v) => p.querySelector(`[data-v=${v}]`).click();
  ui.on.set = (k, v) => { x.change({ state: s, rider: {} }, k, v, () => {}, () => {}); s[k] = v; }; show('sky'); assert.deepEqual(says(), [1, '100%', false]);
  rain().value = 0; rain().oninput(); assert.equal(s.rainAmount, 0); assert.deepEqual(says(), [0, '0%', false]); pick('clear'); assert.equal(says()[2], true); pick('rain'); assert.deepEqual(says(), [1, '100%', false]);
});
test('each step of the draw distance has a name, and the last is XUltra', () => {
  const { p, show } = open({ state: { experimental: true } }); show('set'); const i = p.querySelector('[data-k=distance]'), names = [0, 1, 2, 3].map((v) => { i.value = v; i.oninput(); return i.ariaValueText; }); assert.equal(+i.has.max, 3); assert.deepEqual(names, ['1×', '1.25×', '1.5×', 'XUltra']);
});
test('after the game stopped, one short line says that they are off', () => {
  const [, line] = read('src/main.js').match(/if \(recovered\) setTimeout\(\(\) => ui\.hint\('([^']*)'/); assert.match(line, /^Experimental settings are off/); assert.ok(line.length <= 64, `${line.length} letters`);
});
test('Fast time follows Let time pass and remembers its setting while hidden', () => {
  const { p, show, s } = open({ state: { cycle: true, fastTime: false } }); show('sky');
  const pass = p.querySelector('[data-k=cycle]'), fast = p.querySelector('[data-k=fastTime]');
  assert.ok(fast); const row = fast.closest('.one'), lines = p.querySelector('.lines').children;
  assert.equal(lines[lines.indexOf(pass.closest('.one')) + 1], row); assert.equal(row.textContent, 'Fast time');
  assert.ok(!row.hidden && !fast.checked); fast.click(); pass.click(); assert.ok(row.hidden && !s.cycle && s.fastTime);
  pass.click(); assert.ok(!row.hidden && fast.checked && s.cycle); fast.click(); assert.equal(s.fastTime, false);
});
