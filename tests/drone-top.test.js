// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stays on the screen while the drone flies, and its pause: everything stands still, and the flight goes on from the same spot. The lines of main.js are taken from there and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 }); const { Drone } = await import('../src/play/drone.js');
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = src('main.js'), css = src('play/drone.css'), none = () => {};

// a drone in the air, the player on the ground, and the pause of the game around them
function flight() {
  const log = [], ui = { open: false, root: { classList: { remove: none, toggle: none } }, panel: () => { ui.open = false; }, shutAll: none, card: none, ways: none, pause: (d) => log.push(['line', d]) }, sound = { c: { resume: () => log.push('loud'), suspend: () => log.push('silent') } }, state = { sound: true }, rider = { x: 5, y: 6, z: 7 }, game = { fps: 60, drone: null };
  const lines = main.match(/ {2}const holds = [\s\S]*?\n {2}function pause\(on, bare\) \{.*\}\n/)?.[0]; assert.ok(lines, 'the pause of the drone'); const env = { game, ui, sound, state, garage: {}, head: {}, quiet: { end: none }, cursor: none, note: none, showMap: none, facts: () => 'where the drone is', playing: true, mapOpen: false };
  const pause = new Function(...Object.keys(env), 'drone', `let paused = true, ran = 0, frozen = null, photo = drone; ${lines} return pause;`), f = { x: 10, y: 20, z: 60, a: 1, tip: -.2, v: [8, 0, 1], look: (dx) => { f.a += dx; }, step: () => log.push('flies') };
  const d = game.drone = Object.assign(Object.create(Drone.prototype), { f, flies: true, live: true, lift: 1, back: 0, soul: {}, g: { ui, sound, state, rider }, frozen: { busy: false, light: () => { log.push('light'); return d.frozen.busy; }, scene: (dt, me, v) => log.push(['still', ...v]) }, awake: none, home: () => false, end: () => { log.push('landed'); return null; } }); d.g.pause = pause(...Object.values(env), d); return { d, f, ui, log, game, rider };
}

test('P and the button pause the flight, and it goes on from the same place', () => {
  for (const [what, stop, go] of [['P', (d) => d.key('KeyP'), (d) => d.key('KeyP')], ['Esc', (d) => d.key('Escape'), (d) => d.key('Escape')], ['the button', (d) => d.g.pause(true), (d) => d.g.pause(false)], ['Enter goes on', (d) => d.key('KeyP'), (d) => d.key('Enter')]]) {
    const { d, f, log, game } = flight(), was = JSON.stringify(f); stop(d); assert.ok(game.drone === d && !d.flies && !d.live, what); assert.deepEqual(log.splice(0), ['silent', ['line', 'where the drone is']]);
    d.look(.5, 0); for (let i = 0; i < 9; i++) d.step(.1); assert.equal(JSON.stringify(f), was, `${what}: it stays where it is`); assert.ok(log.splice(0).every((l) => l === 'light'), 'nothing is worked out again'); assert.ok(d.rests);
    d.frozen.busy = true; d.step(.1); assert.deepEqual(log.splice(0), ['light', ['still', 0, 0]], 'only when the light changes'); assert.ok(!d.rests); d.frozen.busy = false;
    go(d); assert.ok(game.drone === d && d.flies && d.live && !d.rests, `${what}: it flies on`); assert.equal(JSON.stringify(f), was); assert.deepEqual(log, ['loud', ['line', false]]); assert.equal(d.lift, 0, 'no button is held any more');
  }
});
test('come back works while it flies and out of a pause, and Esc closes a sheet first', () => {
  for (const c of ['KeyV', 'KeyB']) for (const held of [false, true]) { const { d, log, game } = flight(); if (held) d.key('KeyP'); d.key(c); assert.equal(game.drone, null); assert.equal(log.filter((l) => l === 'landed').length, 1); }
  const { d, ui, game } = flight(); ui.open = true; d.key('Escape'); assert.ok(!ui.open && d.flies && game.drone === d);
});
// a page just large enough for the form: every part of it can be found by its own first line
function page() {
  const made = [], node = (html = '') => { const on = new Set(), n = { html, children: [], style: { setProperty: none }, dataset: {}, value: '', isConnected: false, classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), toggle: none, contains: (c) => on.has(c) }, setAttribute: none, addEventListener: none, focus: none, querySelector: () => node(), querySelectorAll: () => [], append: none, replaceChildren: none, remove: () => { n.gone = true; } }; n.firstElementChild = n.lastElementChild = null; return n; };
  const el = (html) => { const n = node(html); n.firstElementChild = node(); n.lastElementChild = node(); n.lastElementChild.append = none; made.push(n); return n; }, root = node(); root.append = (e) => { root.sheet = e; };
  return { made, root, document: { head: { append: none }, documentElement: {}, activeElement: null, getElementById: (id) => id === 'ui' ? root : null, querySelector: () => null, createElement: () => ({ set innerHTML(h) { this.content = { firstElementChild: el(h) }; } }) } };
}
test('a report from the air holds the drone while the form is open, only the form can be pressed, and closing it flies on', async () => {
  const { made, root, document } = page(), was = globalThis.document; Object.assign(globalThis, { document, MutationObserver: class { observe() {} disconnect() {} }, removeEventListener: none }); const warn = console.warn; console.warn = none;
  try {
    const m = await import('../src/ui/report.js'), line = main.match(/function report\(\) \{.*\}\n/)[0].replace("import('./ui/report.js')", 'load()');
    for (const held of [false, true]) {
      const { d, game } = flight(); if (held) d.key('KeyP'); made.length = 0; root.sheet = null; let open; new Function('game', 'pause', 'load', 'paused', `${line} report();`)(game, d.g.pause, () => Promise.resolve({ report: (g, back) => (open = m.report({ renderer: {}, get halted() { return null; } }, back)) }), true);
      assert.ok(!d.flies, 'it stands still at once'); await Promise.resolve(); await Promise.resolve(); assert.ok(root.classList.contains('telling'), 'before the picture is there too'); await open; assert.ok(root.sheet, 'the form is open'); assert.ok(!d.flies && game.drone === d);
      made.find((n) => /aria-label="Close"/.test(n.html)).onclick(); assert.ok(root.sheet.gone && !root.classList.contains('telling')); assert.equal(d.flies, !held, held ? 'the pause goes on' : 'it flies on'); assert.equal(game.drone, d);
    }
  } finally { globalThis.document = was; console.warn = warn; }
  const rule = src('ui/report.js').match(/(#ui\S*) > :not\(\.tell\), \1 > :not\(\.tell\) \* \{ pointer-events: none !important; \}/); assert.equal(rule[1], '#ui#ui.telling', 'stronger than the rule of the drone, which has one id'); for (const l of css.match(/[^{}]*\{ pointer-events: auto !important; \}/g)) for (const one of l.split(', ')) assert.ok((one.match(/#/g) || []).length <= 1);
});
test('the pause stays silent when somebody comes back to the page or turns the volume off and on', () => {
  const rule = main.match(/function silent\(\) \{.*\}/)[0], back = main.match(/addEventListener\('visibilitychange', \(\) => (\{ last = [\s\S]*?resume\(\); \})\)/)[1], volume = main.match(/if \(k === 'sound'\) \{ sound\.set\(v\);[^}]*\}/)[0];
  for (const [paused, photo, loud] of [[true, { live: false }, false], [true, { live: true }, true], [true, null, false], [false, null, true]]) for (const line of [back, volume]) {
    let on = loud; const c = { resume: () => { on = true; }, suspend: () => { on = false; } }, sound = { c, set: none, start: () => c.resume() }; new Function('paused', 'photo', 'sound', 'document', `let last; const playing = true, state = { sound: true }, k = 'sound', v = true, note = () => {}; ${rule} ${line}`)(paused, photo, sound, { hidden: false }); assert.equal(on, loud, `${paused}, ${photo?.live}`);
  }
});
test('Enter on a button in the pause presses that button, and nothing else', () => {
  const line = main.match(/if \(paused && [^;]*\.closest\('button'\)\) return;/)[0], press = (paused, photo, drone, c, button) => new Function('paused', 'photo', 'game', 'c', 'document', `${line} return 'on';`)(paused, photo, { drone }, c, { activeElement: { closest: () => button } }), d = {};
  for (const c of ['Enter', 'Space']) { assert.equal(press(true, d, d, c, {}), undefined); assert.equal(press(true, null, null, c, {}), undefined, 'on the street too'); assert.equal(press(true, d, d, c, null), 'on'); assert.equal(press(false, null, null, c, {}), 'on'); } assert.equal(press(true, d, d, 'KeyP', {}), 'on');
});
test('another hour or weather stands in the line of the pause at once', () => {
  const line = main.match(/if \(paused && \(k === 'hour'[\s\S]*?renew\(facts\(\)\); \}/)[0]; for (const k of ['hour', 'day', 'weather']) { const said = []; new Function('k', 'paused', 'photo', 'ui', 'facts', line.replace(/import\(/g, 'none('))(k, true, {}, { paused: { renew: (f) => said.push(f) } }, () => 'new'); assert.deepEqual(said, ['new']); }
});
test('the steady camera counts at once in the air: no more wind, and the view goes back to level without a jump', async () => {
  assert.match(main, /game\.drone\?\.f\.steady\(v === 'off'\)/); const { Quad } = await import('../src/play/quad.js'), { Wind } = await import('../src/world/wind.js'), wind = new Wind(); wind.mean = 14;
  const q = new Quad({ x: 0, y: 0, z: 200, a: 0, tip: -.2, fov: 60 }, [0, 0, 1.6], { walls: () => [], roof: () => null, surface: () => 0, deck: () => null, water: () => null, extent: [-9999, -9999, 9999, 9999], top: 3500, there: () => true, wind }), w = { ahead: 0, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift: 0 }, run = (s, o, each = none) => { for (let t = 0; t < s; t += 1 / 60) { wind.blow?.(1 / 60, 'clear', 0, {}); q.step(1 / 60, { ...w, ...o }); each(); } };
  run(1, { ahead: 1 }); const lean = Math.hypot(q.lean, q.bank); assert.ok(lean > .005, `${lean}`); q.steady(true); let was = q.lean; run(6, {}, () => { assert.ok(Math.abs(q.lean - was) < .004, 'no jump'); was = q.lean; }); assert.deepEqual([q.lean, q.bank], [0, 0]); const x = q.x; run(5, {}); assert.ok(Math.abs(q.x - x) < .01, 'nothing pushes it'); q.steady(false); run(1, { ahead: 1 }); assert.ok(Math.hypot(q.lean, q.bank) > .005, 'and back');
});
test('the pause says where the drone is', () => {
  const line = main.match(/facts = (\(.*\}\)); {6}\/\//)[1], game = {}, rider = { x: 1, y: 2, z: 3, a: 0, v: 5 }, env = { game, rider, streets: { where: (x) => [`street ${x}`] }, hood: (x) => `hood ${x}`, clock: () => '', state: {}, garage: { label: (k) => k, now: 'bike' }, ran: 60, quality: 'high' }, facts = new Function(...Object.keys(env), `return ${line}`)(...Object.values(env));
  assert.deepEqual([facts().street, facts().by, facts().kmh], ['street 1', 'bike', 18]); game.drone = { f: { x: 10, y: 20, z: 60, a: 0, v: [3, 4, 0] } }; assert.deepEqual([facts().street, facts().hood, facts().by, facts().kmh], ['street 10', 'hood 10', 'drone', 18]); assert.match(facts().spot, /^x 10\.0 {2}y 20\.0 · 60\.0 m high/);
});
test('one list says what the drone shows, and what belongs to the player is not on it', () => {
  const lists = css.match(/:has\(\.drone\) > :is\([^)]*\)[^{]*\{ opacity: 1 !important; \}/g); assert.equal(lists.length, 1, 'no exception beside it'); assert.equal((css.match(/opacity: 1 !important/g)).length, 1); for (const e of ['ways', 'card', 'fps', 'mini', 'pilot.gone', 'tools', 'panel', 'halt', 'halt-line']) assert.match(lists[0], new RegExp(`\\.${e}[,)]`), e);
  assert.match(css, /\.tools button, [^{]*\{ pointer-events: auto !important; \}/); const gone = css.match(/\.tools :is\(([^)]*)\) \{ display: none !important; \}/)[1]; assert.deepEqual(gone.match(/data-p=\w+|\.\w+/g), ['data-p=map', 'data-p=rest', 'data-p=drone', '.home'], 'settings, weather, about and pause stay');
  assert.match(main, /start: \(\) => \{ if \(photo && !game\.drone\) pause\(false\);/, 'the Menu button of a controller opens them'); assert.match(src('ui/sheets.js'), /if \(on\.photo && !ui\.root\.classList\.contains\('photo'\)\)/, 'no second camera');
});
test('in a low window the hint stands beside the list of keys', () => {
  const [, w, h, end, gap] = css.match(/\(max-width: (\d+)px\) and \(max-height: (\d+)px\) \{ body:not\(\.is-touch\) #ui:has\(\.drone\):has\(\.card:not\(\.off\)\) \.hint \{ left: calc\(\(var\(--w\) \+ (\d+)px\) \/ 2\); max-width: calc\(var\(--w\) - (\d+)px\)/).map(Number), LIST = 279;      // where the list ends, as a browser draws it
  assert.ok(w >= 894 && h >= 720); for (const W of [500, 640, 800, 900]) assert.ok((W + end) / 2 - (W - gap) / 2 > LIST, `${W}`);
});
