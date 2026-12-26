// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What stays on the screen while the drone flies, and its pause: everything stands still, and the flight goes on from the same spot. The lines of main.js are taken from there and run here.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
Object.assign(globalThis, { matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1280, innerHeight: 800 }); const { Drone } = await import('../src/play/drone.js');
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), main = src('main.js'), css = src('play/drone.css'), none = () => {};

// a drone in the air, the player on the ground, and the pause of the game around them
function flight() {
  const log = [], ui = { open: false, root: { classList: { remove: none, toggle: none } }, panel: () => { ui.open = false; }, shutAll: none, card: none, ways: none, pause: (d) => log.push(['line', d]) }, sound = { c: { resume: () => log.push('loud'), suspend: () => log.push('silent') } }, state = { sound: true }, rider = { x: 5, y: 6, z: 7 }, game = { fps: 60, drone: null };
  const lines = main.match(/ {2}const holds = [\s\S]*?\n {2}function pause\(on, bare\) \{.*\}\n/)?.[0]; assert.ok(lines, 'the pause of the drone'); const env = { game, ui, sound, state, garage: {}, head: {}, quiet: { end: none }, cursor: none, note: none, showMap: none, facts: () => 'where the drone is', playing: true, mapOpen: false };
  const pause = new Function(...Object.keys(env), 'drone', `let paused = true, ran = 0, frozen = null, photo = drone; ${lines} return pause;`), f = { x: 10, y: 20, z: 60, a: 1, tip: -.2, v: [8, 0, 1], look: (dx) => { f.a += dx; }, step: () => log.push('flies') };
  const d = game.drone = Object.assign(Object.create(Drone.prototype), { f, flies: true, live: true, lift: 1, back: 0, soul: {}, g: { ui, sound, state, rider }, frozen: { light: () => log.push('light'), scene: (dt, me, v) => log.push(['still', ...v]) }, awake: none, home: () => false, end: () => { log.push('landed'); return null; } }); d.g.pause = pause(...Object.values(env), d); return { d, f, ui, log, game, rider };
}

test('P and the button pause the flight, and it goes on from the same place', () => {
  for (const [what, stop, go] of [['P', (d) => d.key('KeyP'), (d) => d.key('KeyP')], ['Esc', (d) => d.key('Escape'), (d) => d.key('Escape')], ['the button', (d) => d.g.pause(true), (d) => d.g.pause(false)], ['Enter goes on', (d) => d.key('KeyP'), (d) => d.key('Enter')]]) {
    const { d, f, log, game } = flight(), was = JSON.stringify(f); stop(d); assert.ok(game.drone === d && !d.flies && !d.live, what); assert.deepEqual(log.splice(0), ['silent', ['line', 'where the drone is']]);
    d.look(.5, 0); for (let i = 0; i < 9; i++) d.step(.1); assert.equal(JSON.stringify(f), was, `${what}: it stays where it is`); assert.ok(log.splice(0).every((l) => l === 'light' || String(l) === 'still,0,0'));
    go(d); assert.ok(game.drone === d && d.flies && d.live, `${what}: it flies on`); assert.equal(JSON.stringify(f), was); assert.deepEqual(log, ['loud', ['line', false]]); assert.equal(d.lift, 0, 'no button is held any more');
  }
});
test('come back works while it flies and out of a pause, and Esc closes a sheet first', () => {
  for (const c of ['KeyV', 'KeyB']) for (const held of [false, true]) { const { d, log, game } = flight(); if (held) d.key('KeyP'); d.key(c); assert.equal(game.drone, null); assert.equal(log.filter((l) => l === 'landed').length, 1); }
  const { d, ui, game } = flight(); ui.open = true; d.key('Escape'); assert.ok(!ui.open && d.flies && game.drone === d);
});
test('a report from the air stops the flight only while it is written, and tells the place of the drone', () => {
  assert.match(main, /function report\(\) \{ const was = game\.drone \? !game\.drone\.flies : paused; if \(!was\) pause\(true, true\); const back = \(\) => \{ if \(!was\) pause\(false\); \}/);
  const line = main.match(/facts = (\(.*\}\)); {6}\/\//)[1], game = {}, rider = { x: 1, y: 2, z: 3, a: 0, v: 5 }, env = { game, rider, streets: { where: (x) => [`street ${x}`] }, hood: (x) => `hood ${x}`, clock: () => '', state: {}, garage: { label: (k) => k, now: 'bike' }, ran: 60, quality: 'high' }, facts = new Function(...Object.keys(env), `return ${line}`)(...Object.values(env));
  assert.deepEqual([facts().street, facts().by, facts().kmh], ['street 1', 'bike', 18]); game.drone = { f: { x: 10, y: 20, z: 60, a: 0, v: [3, 4, 0] } }; assert.deepEqual([facts().street, facts().hood, facts().by, facts().kmh], ['street 10', 'hood 10', 'drone', 18]); assert.match(facts().spot, /^x 10\.0 {2}y 20\.0 · 60\.0 m high/);
});
test('one list says what the drone shows, and what belongs to the player is not on it', () => {
  const lists = css.match(/:has\(\.drone\) > :is\([^)]*\)[^{]*\{ opacity: 1 !important; \}/g); assert.equal(lists.length, 1, 'no exception beside it'); assert.equal((css.match(/opacity: 1 !important/g)).length, 1); for (const e of ['ways', 'card', 'fps', 'mini', 'tools', 'panel', 'halt', 'halt-line']) assert.match(lists[0], new RegExp(`\\.${e}[,)]`), e);
  assert.match(css, /\.tools button, [^{]*\{ pointer-events: auto !important; \}/); const gone = css.match(/\.tools :is\(([^)]*)\) \{ display: none !important; \}/)[1]; assert.deepEqual(gone.match(/data-p=\w+|\.\w+/g), ['data-p=map', 'data-p=rest', 'data-p=drone', '.home'], 'settings, weather, about and pause stay');
  assert.match(main, /start: \(\) => \{ if \(photo && !game\.drone\) pause\(false\);/, 'the Menu button of a controller opens them'); assert.match(src('ui/sheets.js'), /if \(on\.photo && !ui\.root\.classList\.contains\('photo'\)\)/, 'no second camera');
});
test('in a low window the hint stands beside the list of keys', () => {
  const [, w, h, end, gap] = css.match(/\(max-width: (\d+)px\) and \(max-height: (\d+)px\) \{ body:not\(\.is-touch\) #ui:has\(\.drone\):has\(\.card:not\(\.off\)\) \.hint \{ left: calc\(\(var\(--w\) \+ (\d+)px\) \/ 2\); max-width: calc\(var\(--w\) - (\d+)px\)/).map(Number), LIST = 279;      // where the list ends, as a browser draws it
  assert.ok(w >= 894 && h >= 720); for (const W of [500, 640, 800, 900]) assert.ok((W + end) / 2 - (W - gap) / 2 > LIST, `${W}`);
});
