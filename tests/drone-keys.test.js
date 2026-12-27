// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Into the drone with the keys: F shows the ways to get around, and only then G picks the drone. The lines are taken from the game and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs'; import { registerHooks } from 'node:module'; import { SWITCH, VIEW } from '../src/settings.js';
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = src('main.js'), ui = src('ui/ui.js');

test('G alone does nothing, and starts the drone while the row of vehicles is in sight', () => {
  const lines = main.match(/if \(c === 'KeyG'[^;]*;/g); assert.equal(lines.length, 1); const press = new Function('c', 'ui', 'launch', lines[0]), getter = ui.match(/get choosing\(\) \{(.*)\}\n/); let off = true, flights = 0;
  const row = { matches: (s) => s === '.off' && off }, choosing = getter && new Function(getter[1]), page = { picks: true, q: (s) => (assert.equal(s, '.ways'), row), get choosing() { return choosing?.call(this); } }, hit = () => { flights = 0; press('KeyG', page, () => flights++); return flights; };
  assert.equal(hit(), 0, 'the row is away'); off = false; assert.equal(hit(), 1, 'the row is there'); page.picks = false; assert.equal(hit(), 0, 'the row is there, but no key brought it');
});
test('F brings the row, the row names G beside the drone, and the list of keys says F first', () => {
  assert.match(main, /if \(c === SWITCH\.walk\) go\(/); assert.match(main, /function go\(kind, asked\) \{[\s\S]*?ui\.ways\(garage, false, asked\);[\s\S]*?\n {2}\}/);
  assert.match(ui, /k === 'drone' && asked \? '<kbd class="kb">G<\/kbd>'/); assert.match(ui, /<kbd>F, then G<\/kbd> drone/); assert.doesNotMatch(ui, /<kbd>G<\/kbd> drone/);
});
test('G has 4 seconds after F, as long as the row is in sight, and not a moment more', async (t) => {
  registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) }); const none = () => {}, element = () => { const on = new Set(['off']); return { classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), toggle: none }, matches: (s) => on.has(s.slice(1)) }; };
  Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener: none }), addEventListener: none, innerWidth: 1280, innerHeight: 800, document: { body: element(), documentElement: { style: { setProperty: none } }, addEventListener: none } }); const { UI } = await import('../src/ui/ui.js'); t.mock.timers.enable({ apis: ['setTimeout'] });
  const row = element(), ui = Object.assign(Object.create(UI.prototype), { q: (s) => s === '.ways' ? row : element(), root: { querySelectorAll: () => [], classList: { toggle: none } }, row: none }), garage = (...list) => ({ now: 'walk', label: (k) => k, fitting: () => list }), all = garage('walk', 'bike', 'drone'), lasts = (g, asked, ms) => { ui.ways(g, false, asked); t.mock.timers.tick(ms - 1); assert.ok(!row.matches('.off'), `still there after ${ms - 1} ms`); assert.equal(ui.choosing, asked); t.mock.timers.tick(1); assert.ok(row.matches('.off') && !ui.choosing, `gone after ${ms} ms`); };
  assert.ok(!ui.choosing, 'not before F'); lasts(all, true, 4000); lasts(garage('walk', 'bike'), true, 1800); lasts(all, false, 1800);
  ui.ways(all, false, true); assert.match(row.innerHTML, /drone<kbd class="kb">G</); ui.ways(all); assert.ok(!ui.choosing, 'the drone has landed: a second G stays on the ground'); assert.doesNotMatch(row.innerHTML, /<kbd/, 'and nothing names it');
  ui.ways(all, false, true); ui.ways(all, true); assert.ok(ui.choosing, 'a change without a row leaves the one in sight as it is');
});
test('only F and V let G pick the drone, wherever else the row comes up', () => {
  const files = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js')), calls = files.flatMap((f) => src(f).match(/\bui\.ways\([^)]*\)/g) || []).map((c) => c.replace(/(\w+\.)+garage/, 'garage')).sort();
  assert.deepEqual([...new Set(calls)], ['ui.ways(garage)', 'ui.ways(garage, false, asked)', 'ui.ways(garage, true)'], 'say who may ask here'); assert.equal(calls.filter((c) => /asked/.test(c)).length, 1);
  // every key of the game pressed once, on foot and riding, with the keyboard and with a controller: which of them ask for the row that G picks from?
  const line = main.match(/ {2}(function key\(c\) \{.*\})\n/)[1], codes = [...new Set([...main.matchAll(/'((?:Key|Digit|Arrow|Shift)\w+|Space|Enter|Escape|Backspace|Pad|Tab)'/g)].map((m) => m[1]).concat([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) => `Key${l}`)))]; assert.ok(codes.length > 30);
  const asks = (code, walk, using) => { let asked = 0; const nothing = () => {}, known = { tells: null, fly: null, photo: null, paused: false, playing: true, mapOpen: false, under: 0, swim: null, rooms: null, FOOT: {}, VIEW, SWITCH, RIDE: new Set(), REST: 'KeyT', state: {}, pad: { using }, input: { mouse: { escape: () => false } }, quiet: { key: () => false }, ui: { open: false, choosing: false }, garage: { last: 'bike' }, rider: { walk, spec: {}, jump: nothing }, flying: () => false, choose: { key: () => false, press: () => { asked++; } }, go: (kind, yes) => { asked += !!yes; } };
    new Function('env', 'c', `with (env) { ${line} key(c); }`)(new Proxy(known, { has: (t, k) => typeof k === 'string' && !['c', 'undefined'].includes(k), get: (t, k) => k === Symbol.unscopables ? undefined : k in t ? t[k] : nothing }), code); return asked; };
  for (const walk of [true, false]) for (const using of [true, false]) assert.deepEqual(codes.filter((c) => asks(c, walk, using)).sort(), [SWITCH.walk, SWITCH.key].sort());
  assert.match(main, /next: \(\) => go\(undefined, true\), take: \(k\) => go\(k\),/, 'V tapped asks, a choice made with V held does not'); assert.equal(main.match(/\bgo\([^()]*, (?!true|asked)/g), null); assert.equal(main.match(/\bgo\((?:[^()]|\([^()]*\))*, true\)/g).length, 3, 'F, V tapped, and Y'); assert.match(main, /go: \(kind\) => go\(typeof kind === 'string' \? kind : undefined\)/, 'a button asks for nothing');
});
test('the drone has no button at the top, and fingers, the mouse and the controller get into it all the same', () => {
  const top = ui.match(/class="menu" aria-label="Menu"[^\n]*?\$\{\[(\[.*?\])\]\.map/)[1]; assert.deepEqual([...top.matchAll(/\['(\w+)', /g)].map((m) => m[1]), ['map', 'sky', 'set', 'info', 'rest', 'pause']); assert.doesNotMatch(ui, /data-p="drone"|dataset\.p === 'drone'/);
  assert.match(main, /garage\.coming\(\)\) === 'drone'\) return launch\(\)/, 'the next way of getting around: Y, V, and a click on the button beside the speed'); assert.match(ui, /<div class="btns">[^\n]*<button data-a="go"/); assert.match(ui, /fitting\(\)[^\n]*data-k="\$\{k\}"/, 'every one of them is in the row for fingers');
  const small = [...src('ui/style.css').matchAll(/([^{}]*)\{ display: none; \}/g)].map((m) => m[1].trim()).filter((s) => /\.speed button|\.btns|data-a=go/.test(s)); assert.deepEqual(small, ['.speed button:not([data-a=go])', '.speed [data-a=go] span'], 'in a small window a mouse has nothing else to click');
});
test('in a narrow window the row of vehicles lies above the speed and its buttons, with room between', () => {
  // as a browser draws them: 74 px each, six at a dock where a boat and a plane lie side by side, and the speed with its buttons 195 px wide, 92 px off the right edge and in the air up to 178 px over the lower one, the small map 176 px
  const css = src('ui/style.css'), at = (re) => css.match(re).slice(1).map(Number), [low] = at(/\.ways \{ left: 50%; bottom: calc\(max\(20px, var\(--sb\)\) \+ (\d+)px\)/), [until, high] = at(/@media \(max-width: (\d+)px\) \{ \.ways \{ bottom: calc\(max\(20px, var\(--sb\)\) \+ (\d+)px\); \} /), half = (n) => (n * 74 + (n - 1) * 6 + 16) / 2, TOP = 178, LEFT = 92 + 195;
  assert.ok(css.indexOf(`+ ${high}px`) > css.indexOf(`+ ${low}px`), 'the later line counts'); for (const n of [4, 5, 6]) for (const w of [400, 640, 720, 721, 800, 920, 921, 1000, until, until + 1, 1280]) assert.ok(w <= until ? 20 + high >= TOP + 6 : w - LEFT - (w / 2 + half(n)) >= 6, `${n} of them, ${w} px wide`);
  assert.match(css, /\.ways \{ left: 50%;[^}]*max-width: calc\(var\(--w\) - 16px\)/, 'and it is never wider than the window');
});
test('in a pause no button changes what you ride, but a walk or a dock picked on the map puts you on foot', async () => {
  const run = (code, known, tail) => new Function('env', `with (env) { ${code}; return ${tail}; }`)(new Proxy(known, { has: (t, k) => typeof k === 'string' && k !== 'env' && !(k in globalThis && !(k in t)), get: (t, k) => k === Symbol.unscopables ? undefined : k in t ? t[k] : () => {} })), take = (re) => { const m = main.match(re); assert.ok(m, String(re)); return m[1]; };
  const press = main.match(/ {2}function go\(kind, asked\) \{([\s\S]*?)\n {2}\}\n/)[1]; for (const paused of [true, false]) { let went = 0; try { run(press, { paused, forget: () => { went++; throw new Error('goes on'); } }, '0'); } catch (e) { assert.equal(e.message, 'goes on'); } assert.equal(went, +!paused, paused ? 'in a pause' : 'riding'); }
  const rest = take(/( {2}function go\(kind, asked\) \{[\s\S]*?\n {2}\}\n)/), out = take(/( {2}async function setOut\(\) \{[\s\S]*?\n)  function showMap/), meet = take(/( {2}(?:function afoot\(\) .*\n[^\n]*\n {2})?function meetBoat\(b\) .*\n)/);
  for (const [what, call] of [['a walk', 'setOut()'], ['a dock', "meetBoat({ kind: 'motorboat', dock: 1, name: 'A', x: 0, y: 0 })"]]) for (const paused of [true, false]) {
    const rider = { walk: false, a: 0, place() {} }, garage = { now: 'bike', land: 'bike', use: (k) => { rider.walk = k === 'walk'; return garage.now = k; }, quit() {}, rides: { motorboat: { meet: () => ({ x: 1, y: 1, z: 1 }) } } }, known = { paused, rider, garage, swim: null, rooms: null, under: 0, state: { foot: 'walk' }, FOOT: { walk: { label: 'Walk' } }, map: { walk: { p: [[0, 0], [1, 1]] } }, walks: { label: () => 'A walk' }, head: { yawTo: 0, reset() {} }, chase: { reset() {} }, planes: { sync() {} }, input: {}, pad: {}, flying: () => false, craft: () => false, by: (a) => a, eyes: () => 'look.', ui: new Proxy({}, { get: () => () => {} }) };
    await run(rest + out + meet, known, call); assert.ok(rider.walk, `${what}, ${paused ? 'from a pause' : 'riding'}`);
  }
  assert.match(src('ui/style.css'), /#ui:has\(\.paused\) \.speed \[data-a=go\] \{ visibility: hidden; \}/);
});
test('beside a boat or a plane its button is there all the time, and names V and Y only when they would board it', () => {
  const line = main.match(/ {2}(function invite\(\) \{.*\})\n/)[1], ask = (coming) => { let said; new Function('planes', 'under', 'quiet', 'garage', 'swim', 'ui', `${line} invite();`)({ sync() {} }, 0, { on: false }, { offer: () => 'seaplane', coming: () => coming, rides: { seaplane: {} }, label: () => 'Seaplane' }, null, { aboard: (...a) => { said = a; } }); return said; };
  assert.deepEqual(ask('seaplane'), ['seaplane', 'Board the seaplane', true]); assert.deepEqual(ask('bike'), ['seaplane', 'Board the seaplane', false]);
  assert.match(ui, /classList\.toggle\('later', !next\)/); assert.match(src('ui/style.css'), /\.aboard\.later kbd \{ display: none; \}/);
});
test('beside a plane no button lies on another: in a narrow or a low window, with large letters, and in a pause', () => {
  // 74 px for each way, up to 104 with letters of 18 px; six buttons of 46 px at the top end 336 px from the right edge and 64 px from the top; the one for the plane is up to 280 px wide and 48 px high
  const css = src('ui/style.css'), num = (re) => { const m = css.match(re); assert.ok(m, String(re)); return m.slice(1).map(Number); }, TOP = 64, [edge, down] = num(/@media \(max-width: (\d+)px\) \{ :root \{ --offer: calc\(max\(18px, var\(--st\)\) \+ (\d+)px\); \}/);
  assert.match(css, /\.offer \{ left: 50%; top: var\(--offer\);[^}]*white-space: nowrap/); assert.ok(18 + down >= TOP + 6, 'below the buttons at the top'); assert.ok((edge + 1) / 2 + 140 <= edge + 1 - 336, 'or beside them');
  assert.match(css, /\.ways \{ left: 50%;[^}]*width: max-content;[^}]*flex-wrap: wrap/, 'a row that is too long goes on below'); assert.match(css, /\.ways > div \{[^}]*min-width: 74px/, 'and none of it is squeezed'); assert.doesNotMatch(css, /\.ways > div \{[^}]*[; ]width: \d/);
  // two lines of the row are 180 px high at most: where they would reach the button for the plane, it is away for as long as the row is in sight
  const [low] = num(/@media \(max-height: (\d+)px\) \{ #ui:has\(\.ways:not\(\.off\)\) \.offer \{ visibility: hidden; \} \}/), [, high] = num(/@media \(max-width: (\d+)px\) \{ \.ways \{ bottom: calc\(max\(20px, var\(--sb\)\) \+ (\d+)px\); \} /); assert.ok(low + 1 - 20 - high - 180 >= 18 + down + 48, `${low}`);
  const [flat, , raised] = num(/@media \(max-height: (\d+)px\) and \(max-width: (\d+)px\) \{ \.ways \{ bottom: calc\(max\(20px, var\(--sb\)\) \+ (\d+)px\); \} \}/); assert.equal(flat, 420); assert.ok(320 - 20 - raised - 64 >= TOP, 'one flat line in a window 320 px high');
  assert.match(css, /#ui:has\(\.paused\) \.offer, #ui:has\(\.paused\) \.speed \[data-a=go\] \{ visibility: hidden; \}/, 'in a pause nothing is offered that a press would not do');
});
