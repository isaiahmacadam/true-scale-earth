// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stays on the screen while the drone flies, and its pause: everything stands still, and the flight goes on from the same spot. The lines of main.js are taken from there and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 }); const { Drone } = await import('../src/play/drone.js');
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = src('main.js'), css = src('play/drone.css'), none = () => {};

// a drone in the air, the player on the ground, and the pause of the game around them
function flight() {
  const log = [], ui = { open: false, root: { classList: { remove: none, toggle: none } }, panel: () => { ui.open = false; }, shutAll: none, card: none, ways: none, pause: (d) => log.push(['line', d]) }, sound = { c: { resume: () => log.push('loud'), suspend: () => log.push('silent') } }, state = { sound: true }, rider = { x: 5, y: 6, z: 7 }, game = { fps: 60, drone: null };
  const lines = main.match(/ {2}const holds = [\s\S]*?\n {2}function pause\(on, bare\) \{.*\}\n/)?.[0]; assert.ok(lines, 'the pause of the drone'); const env = { game, ui, sound, state, garage: {}, head: {}, quiet: { end: none }, takes: none, cursor: none, note: none, showMap: none, facts: () => 'where the drone is', playing: true, mapOpen: false };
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
// the report as main.js asks for it, with the real form. load: how its file arrives
async function asks(held, load) {
  const { made, root, document } = page(), { d, game, log } = flight(), wait = []; Object.assign(globalThis, { document, MutationObserver: class { observe() {} disconnect() {} }, removeEventListener: none }); const { claim } = await import('../src/ui/behind.js'), m = await import('../src/ui/report.js'); if (held) d.key('KeyP'); log.length = 0;
  const behind = root.children = ['tools', 'photobars', 'halt-line'].map(() => ({ nodeType: 1, inert: false, matches: () => false })); game.renderer = {}; let ends = 0; const pause = (on, bare) => { if (!on) ends++; d.g.pause(on, bare); };
  const lines = main.match(/ {2}let tells = null; function report\(\) \{[\s\S]*?\n {2}\}\n/)[0].replace("import('./ui/report.js')", 'load()'), press = main.match(/function key\(c\) \{ (if \(tells\) \{[^}]*\})/)[1], { report, key } = new Function('takes', 'game', 'pause', 'load', 'paused', 'claim', 'ui', 'photo', 'console', `${lines} return { report, key: (c) => { ${press} photo.key(c); } };`)(none, game, pause, () => load().then(() => m), true, claim, { root }, d, { error: none });
  return { d, game, root, behind, report, key, ends: () => ends, made, settle: async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); }, shut: () => made.find((n) => /aria-label="Close"/.test(n.html)).onclick(), closed: () => behind.every((e) => e.inert), open: () => behind.every((e) => !e.inert) && !root.classList.contains('telling') };
}
const quietly = async (f) => { const was = globalThis.document, { warn } = console; console.warn = none; try { await f(); } finally { globalThis.document = was; console.warn = warn; } };
test('a report has every key and button from the moment it is asked for, and gives them back once', () => quietly(async () => {
  for (const held of [false, true]) {
    let here; const t = await asks(held, () => new Promise((go) => { here = go; })); t.report(); assert.ok(!t.d.flies && t.closed(), 'before its file is there'); for (const c of ['KeyP', 'KeyV', 'KeyB', 'Enter', 'Space']) t.key(c); assert.ok(!t.d.flies && t.game.drone === t.d && t.ends() === 0, 'no key ends the pause or the flight'); t.report();
    here(); await t.settle(); assert.ok(t.root.sheet, 'the form stands there'); assert.ok(t.closed()); for (const c of ['KeyP', 'KeyV', 'Escape']) t.key(c); assert.ok(!t.d.flies && t.game.drone === t.d);
    t.shut(); t.shut(); assert.ok(t.root.sheet.gone && t.open()); assert.equal(t.ends(), +!held, 'once'); assert.equal(t.d.flies, !held, held ? 'the pause goes on' : 'it flies on'); assert.equal(t.game.drone, t.d); t.key('KeyP'); assert.equal(t.d.flies, held, 'the keys are back');
  }
}));
test('a report that does not load, or is taken back with Esc, gives everything back too', () => quietly(async () => {
  for (const held of [false, true]) {
    const t = await asks(held, () => Promise.reject(new Error('offline'))); t.report(); await t.settle(); assert.ok(t.open()); assert.deepEqual([t.ends(), t.d.flies, t.game.drone === t.d], [+!held, !held, true]);
    let here; const u = await asks(held, () => new Promise((go) => { here = go; })); u.report(); u.key('Escape'); assert.ok(u.open()); assert.equal(u.d.flies, !held); here(); await u.settle(); assert.ok(!u.root.sheet, 'it does not come up later'); assert.equal(u.ends(), +!held);
    const broken = await asks(held, () => Promise.resolve()); Object.defineProperty(broken.game, 'halted', { get() { throw new Error('no place'); } }); broken.report(); await broken.settle(); assert.ok(broken.open() && !broken.root.sheet, 'nor one that breaks'); assert.equal(broken.ends(), +!held); const again = await asks(held, () => Promise.resolve()); again.report(); await again.settle(); assert.ok(again.root.sheet, 'and the next one opens'); again.shut();
  }
}));
test('no button of a controller goes on while a report loads', async () => {
  const { Steps } = await import('../src/ui/steps.js'), was = globalThis.document, on = new Set(['.telling']), root = { matches: (s) => on.has(s), querySelector: (s) => s === '.paused' ? { matches: (q) => q === '.paused', querySelectorAll: () => [] } : null }; let ended = 0; globalThis.document = { querySelector: () => null };
  try { const s = new Steps({ root, on: { pause: () => ended++ } }), b = Array(17).fill(false); b[1] = true; assert.ok(s.open(), 'the game does not get it either'); s.read({ hit: b, held: [], left: [0, 0, 0], right: [0, 0], down: [0, 0] }, .02); assert.equal(ended, 0); on.clear(); s.read({ hit: b, held: [], left: [0, 0, 0], right: [0, 0], down: [0, 0] }, .02); assert.equal(ended, 1, 'without a report B goes on'); } finally { globalThis.document = was; }
});
test('the pause stays silent when somebody comes back to the page or turns the volume off and on', () => {
  const rule = main.match(/function silent\(\) \{.*\}/)[0], back = main.match(/addEventListener\('visibilitychange', \(\) => (\{ last = [\s\S]*?resume\(\); \})\)/)[1], volume = main.match(/if \(k === 'sound'\) \{ sound\.set\(v\);[^}]*\}/)[0];
  for (const [paused, photo, loud] of [[true, { live: false }, false], [true, { live: true }, true], [true, null, false], [false, null, true]]) for (const line of [back, volume]) {
    let on = loud; const c = { resume: () => { on = true; }, suspend: () => { on = false; } }, sound = { c, set: none, start: () => c.resume() }; new Function('paused', 'photo', 'sound', 'document', `let last; const playing = true, state = { sound: true }, k = 'sound', v = true, note = () => {}; ${rule} ${line}`)(paused, photo, sound, { hidden: false }); assert.equal(on, loud, `${paused}, ${photo?.live}`);
  }
});
test('Space and Enter on a focused button belong to it until they are let go, and never reach the flight', async () => {
  const { Input } = await import('../src/play/input.js'), was = globalThis.addEventListener, l = {}; globalThis.addEventListener = (n, f) => { (l[n] ||= []).push(f); }; try {
    const said = [], i = new Input({ addEventListener: none }, { key: (c) => said.push(c) }), button = { closest: (s) => s === 'button' ? {} : null, matches: (s) => s === 'button' }, body = { closest: () => null, matches: () => false }; let stopped = 0; const tell = (n, code, target, repeat = false) => l[n].forEach((f) => f({ code, target, repeat, preventDefault: () => stopped++ }));
    for (const c of ['Space', 'Enter']) { tell('keydown', c, button); for (let k = 0; k < 9; k++) tell('keydown', c, button, true); assert.ok(!i.keys.has(c), `${c} is not held`); for (let k = 0; k < 9; k++) tell('keydown', c, body, true); assert.ok(!i.keys.has(c), 'nor when the button is gone meanwhile'); tell('keyup', c, body); assert.deepEqual(said, []); }
    tell('keydown', 'Space', body); assert.ok(i.keys.has('Space')); assert.deepEqual(said, ['Space'], 'elsewhere as always'); tell('keyup', 'Space', body); tell('keydown', 'KeyW', button); assert.ok(i.keys.has('KeyW'), 'other keys fly on'); stopped = 0; tell('keydown', 'Enter', button); assert.equal(stopped, 0); tell('keydown', 'Enter', button, true); assert.equal(stopped, 1, 'a held Enter presses once');
  } finally { globalThis.addEventListener = was; }
});
test('another hour or weather stands in the line of the pause at once', () => {
  const line = main.match(/if \(paused && \(k === 'hour'[\s\S]*?renew\(facts\(\)\); \}/)[0]; for (const k of ['hour', 'day', 'weather']) { const said = []; new Function('k', 'paused', 'photo', 'ui', 'facts', line.replace(/import\(/g, 'none('))(k, true, {}, { paused: { renew: (f) => said.push(f) } }, () => 'new'); assert.deepEqual(said, ['new']); }
});
test('a paused view shows fog arriving and clearing without a change of time or cloud', async () => {
  const { Still } = await import('../src/play/still.js'), { d } = flight();
  const state = { hour: 12, day: 196, weather: 'clear' }, sky = { ...state, cloud: .3, rain: 0, fog: 0, update: none };
  const still = new Still({ state, sky, rider: { walk: true }, garage: {}, dated: none, shade: { update: none }, lamps: { update: none }, rain: { v: {}, update: none } });
  d.flies = false; d.frozen = Object.assign(still, { dots: () => 1, near: none, scene: none });
  for (const view of [still, d]) for (const weather of ['fog', 'clear']) {
    state.weather = weather; for (let i = 0; i < 120; i++) view.step(1 / 30);
    assert.equal(sky.fog, +(weather === 'fog')); assert.equal(sky.hour, 12); assert.ok(!still.busy);
  }
});
test('the steady camera counts at once in the air: no more wind, and the view goes back to level without a jump', async () => {
  assert.match(main, /game\.drone\?\.f\.steady\(v === 'off'\)/); const { Quad } = await import('../src/play/quad.js'), { Wind } = await import('../src/world/wind.js'), wind = new Wind(); wind.mean = 14;
  const q = new Quad({ x: 0, y: 0, z: 200, a: 0, tip: -.2, fov: 60 }, [0, 0, 1.6], { walls: () => [], roof: () => null, surface: () => 0, deck: () => null, water: () => null, extent: [-9999, -9999, 9999, 9999], top: 3500, there: () => true, wind }), w = { ahead: 0, side: 0, up: 0, turn: 0, tip: 0, zoom: 0, fast: 0, swift: 0 }, run = (s, o, each = none) => { for (let t = 0; t < s; t += 1 / 60) { wind.blow?.(1 / 60, 'clear', 0, {}); q.step(1 / 60, { ...w, ...o }); each(); } };
  run(1, { ahead: 1 }); const lean = Math.hypot(q.lean, q.bank); assert.ok(lean > .005, `${lean}`); q.steady(true); let was = q.lean; run(6, {}, () => { assert.ok(Math.abs(q.lean - was) < .004, 'no jump'); was = q.lean; }); assert.deepEqual([q.lean, q.bank], [0, 0]); const x = q.x; run(5, {}); assert.ok(Math.abs(q.x - x) < .01, 'nothing pushes it'); q.steady(false); run(1, { ahead: 1 }); assert.ok(Math.hypot(q.lean, q.bank) > .005, 'and back');
});
test('the pause says where the drone is', () => {
  const levelName = main.match(/const levelName = .*?;/)[0];
  const line = main.match(/facts = (\(.*\}\)); {6}\/\//)[1], game = {}, rider = { x: 1, y: 2, z: 3, a: 0, v: 5 }, env = { game, rider, streets: { where: (x) => [`street ${x}`] }, hood: (x) => `hood ${x}`, clock: () => '', state: {}, garage: { label: (k) => k, now: 'bike' }, ran: 60 };
  const make = new Function(...Object.keys(env), 'quality', 'detail', `${levelName} return ${line}`), facts = make(...Object.values(env), 'high', {});
  assert.deepEqual([facts().street, facts().by, facts().kmh], ['street 1', 'bike', 18]); game.drone = { f: { x: 10, y: 20, z: 60, a: 0, v: [3, 4, 0] } }; assert.deepEqual([facts().street, facts().hood, facts().by, facts().kmh], ['street 10', 'hood 10', 'drone', 18]); assert.match(facts().spot, /^x 10\.0 {2}y 20\.0 · 60\.0 m high/);
  assert.equal(facts().level, 'high');
  const detail = {}, report = make(...Object.values(env), 'ultra', detail);
  assert.equal(report().level, 'ultra'); assert.match(report().spot, / · ultra$/);
  detail.finish = { shade: 60, air: 48 };
  assert.equal(report().level, 'xultra'); assert.match(report().spot, / · xultra$/);
  delete detail.finish; assert.equal(report().level, 'ultra');
});
test('one list says what the drone shows, and what belongs to the player is not on it', () => {
  const lists = css.match(/:has\(\.drone\) > :is\([^)]*\)[^{]*\{ opacity: 1 !important; \}/g); assert.equal(lists.length, 1, 'no exception beside it'); assert.equal((css.match(/opacity: 1 !important/g)).length, 1); for (const e of ['ways', 'card', 'fps', 'mini', 'pilot.gone', 'tools', 'panel', 'halt', 'halt-line']) assert.match(lists[0], new RegExp(`\\.${e}[,)]`), e);
  assert.match(css, /\.tools button, [^{]*\{ pointer-events: auto !important; \}/); const gone = css.match(/\.tools :is\(([^)]*)\) \{ display: none !important; \}/)[1]; assert.deepEqual(gone.match(/data-p=\w+|\.\w+/g), ['data-p=map', 'data-p=rest', '.home'], 'settings, weather, about and pause stay');
  assert.match(main, /start: \(\) => \{ if \(photo && !game\.drone\) pause\(false\);/, 'the Menu button of a controller opens them'); assert.match(src('ui/sheets.js'), /if \(on\.photo && !ui\.root\.classList\.contains\('photo'\)\)/, 'no second camera');
});
test('in a low window the hint stands beside the list of keys', () => {
  const [, w, h, end, gap] = css.match(/\(max-width: (\d+)px\) and \(max-height: (\d+)px\) \{ body:not\(\.is-touch\) #ui:has\(\.drone\):has\(\.card:not\(\.off\)\) \.hint \{ left: calc\(\(var\(--w\) \+ (\d+)px\) \/ 2\); max-width: calc\(var\(--w\) - (\d+)px\)/).map(Number), LIST = 279;      // where the list ends, as a browser draws it
  assert.ok(w >= 894 && h >= 720); for (const W of [500, 640, 800, 900]) assert.ok((W + end) / 2 - (W - gap) / 2 > LIST, `${W}`);
});
