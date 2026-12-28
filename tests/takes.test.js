// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whatever takes over the controls ends what was begun before: each thing that can be begun, against each thing that can take over. The keys, the fingers, the row of vehicles,
// the garage, the drone and the lines of main.js are the real ones, on a page just large enough for them.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) });
const none = () => {}, page = new EventTarget(), classes = (...first) => { const on = new Set(first); return { add: (c) => on.add(c), remove: (...c) => c.forEach((x) => on.delete(x)), toggle: (c, is = !on.has(c)) => (is ? on.add(c) : on.delete(c), is), contains: (c) => on.has(c) }; };
const element = (...first) => { const e = { classList: classes(...first), style: { setProperty: none }, dataset: {}, children: [], isConnected: true, setAttribute: none, append: none, remove: none, innerHTML: '', matches: (s) => e.classList.contains(s.slice(1)), querySelector: () => element(), querySelectorAll: () => [] }; return e; };
Object.assign(globalThis, { matchMedia: () => ({ matches: false, addEventListener: none }), innerWidth: 1280, innerHeight: 800, addEventListener: page.addEventListener.bind(page), removeEventListener: page.removeEventListener.bind(page), dispatchEvent: page.dispatchEvent.bind(page), document: { body: element(), documentElement: element(), activeElement: null, addEventListener: none, querySelector: () => null }, MutationObserver: class { observe() {} disconnect() {} } });
const { Input } = await import('../src/play/input.js'), { taps, fingers } = await import('../src/ui/fingers.js'), { Pick } = await import('../src/play/pick.js'), { UI } = await import('../src/ui/ui.js'), { Drone } = await import('../src/play/drone.js'), { Garage } = await import('../src/play/garage.js'), { Rider } = await import('../src/play/rider.js'), { VEHICLES } = await import('../src/play/vehicles.js'), { claim } = await import('../src/ui/behind.js'), { Pad } = await import('../src/play/pad.js'), { Quiet } = await import('../src/play/quiet.js'), settings = await import('../src/settings.js'); let pads = []; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), take = (re) => { const m = main.match(re); assert.ok(m, `main.js has no ${re}`); return m[0]; }, LINES = [/ {2}function key\(c\) \{.*\n/, / {2}const choose = new Pick[\s\S]*?function takes\(\) \{.*\n/, / {2}const holds = .*\n/, / {2}function pause\(on, bare\).*\n/, / {2}let tells = null; function report\(\) \{[\s\S]*?\n {2}\}\n/, / {2}function launch\(.*\n/, / {2}function showMap\(on\).*\n/, / {2}function go\(kind, asked\) \{[\s\S]*?\n {2}\}\n/].map(take).join('').replace("import('./ui/report.js')", 'reports()').replace("import('./play/drone.js')", 'drones()'), REST = take(/ {2}function rest\(\).*\n/), DUNK = take(/ {2}function dunk\(.*\n/), PANEL = take(/panel: \(\) => \{.*?\},/).slice(7, -1);
{ const bar = { querySelector: () => ({}) }, beds = new Map(), was = document.createElement; document.createElement = () => ({ content: { firstElementChild: bar } }); Drone.prototype.build.call(Object.assign(Object.create(Drone.prototype), { f: { x: 0, y: 0, z: 0, a: 0, high: () => 0 }, show: none, riser: none, play: none, g: { city: {}, rider: {}, trees: { reachU: { value: 1 } }, sound: { beds, learn: none, asleep: () => true, bed: (n, gain, o) => beds.set(n, { gain, ...o }) } } })); document.createElement = was; }      // its sound is made with the first flight
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };

// one element that hears events, and what is on it
const hearing = () => Object.assign(new EventTarget(), { setPointerCapture: none });
// the window hears an event first, then the element that it belongs to
const tell = (to, name, { target, ...more }) => { let e; for (const at of [page, to]) { if (!at || e?.cancelBubble) break; e = Object.assign(new Event(name, { cancelable: true }), more); if (target) Object.defineProperty(e, 'target', { value: target }); at.dispatchEvent(e); } return e; };

let last = null;                                         // the listeners of the game before: only one of them hears the page
async function game(flies) {
  last?.(); pads = []; const heard = []; globalThis.addEventListener = (n, f, o) => { heard.push([n, f, o]); page.addEventListener(n, f, o); }; last = () => heard.forEach(([n, f, o]) => page.removeEventListener(n, f, o));
  const canvas = hearing(), root = hearing(), boost = hearing(), did = [], flat = { ground: () => 5, surface: () => 5 }, rider = new Rider({ man: { seaLevel: .35, extent: [-500, -500, 500, 500] }, wallsNear: () => [], near: () => [] }, flat); rider.place(0, 0, [10, 0]);
  const garage = new Garage(Object.fromEntries(['bike', 'scooter'].map((k) => [k, { g: {}, pose: none }])), rider, 'bike'), row = element('off'); garage.flies = () => true; Object.assign(root, { classList: classes(), matches: () => false, children: [], querySelectorAll: () => [], append: none });
  const ui = Object.assign(Object.create(UI.prototype), { root, q: (s) => s === '.ways' ? row : element(), row: none, open: null, shutAll: none, hint: none, card: none, aboard: none, offer: none, map: (on) => { ui.mapped = on; }, pause: (d) => { ui.sheet = !!d; }, on: {} });
  ui.panel = (k) => { ui.open = null; if (k) { ui.open = k; ui.on.panel(); } };      // as the real one, see the last test
  ui.pick = (g, list, mark) => { row.children = (list || []).map(() => element()); UI.prototype.pick.call(ui, g, list, mark); };
  let form = null, came = null; const env = { Pick, claim, ...settings, canvas, ui, garage, rider, input: null, pad: null, state: { foot: 'walk' }, playing: true, paused: false, mapOpen: false, photo: null, fly: null, quiet: new Quiet(none), seats: { find: () => null, rise: none }, back2land: null, splash: { at: none }, ripples: { follow: none, knock: none, churn: none }, under: 0, swim: null, rooms: null, grown: true, intro: { on: false }, game: { fps: 60, drone: null }, head: {}, chase: { reset: none }, planes: { sync: none }, sound: {}, hands: none, cursor: none, note: none, facts: () => ({}), going: () => false, flying: () => false, craft: () => false, inHeli: () => false, inBoat: () => false, by: () => '', eyes: () => '', set: none, cardOf: none, grounded: () => '', silent: () => false, ran: 0, frozen: null, map: {}, RIDE: new Set(), REST: 'KeyT', store: { get: () => true, set: none }, console: { error: none }, nose: none,
    reports: () => Promise.resolve({ report: (g, back) => { form = back; } }), drones: () => came ? came.then(() => ({ Drone: Flight })) : Promise.resolve({ Drone: Flight }), setTimeout, addEventListener: globalThis.addEventListener, dispatchEvent, Event, document, Math, Promise, Object, Array, Set, performance };
  // the drone in the air: its own pause, keys and way back, without the picture
  const f = { x: 0, y: 0, z: 40, a: 0, tip: 0, v: [0, 0, 0], spin: [0, 0], breeze: [0, 0], shove: 0, high: () => 40, look: (dx) => { f.a += dx; }, step: (dt, w) => { f.x += w.ahead * dt; f.z += w.up * dt; } }, rise = { children: [element(), element()], remove: none };
  class Flight { constructor(g) { did.push('takes off'); return Object.assign(Object.create(Drone.prototype), { g: { ...links, get telling() { return env.game.telling; } }, f, rise, held: (...c) => +c.some((x) => env.input.keys.has(x)), flies: true, live: true, lift: 0, back: 0, still: 0, rises: 0, soul: {}, swift: false, dash: element(), bars: { contains: () => false }, woods: { on: none }, frozen: { busy: false, light: none, scene: none }, place: none, run: none, follow: none, read: none, lights: none, drain: none, awake: none, tell: none, play(on) { this.live = on; }, end: () => { did.push('back on the street'); return null; } }); } static empty() { return env.empty || ''; } }
  const known = new Proxy(env, { has: (t, k) => typeof k === 'string' && !['env', 'undefined'].includes(k), get: (t, k) => { if (k === Symbol.unscopables) return undefined; if (!(k in t)) throw new Error(`the page has no ${k}`); return t[k]; } });
  const g = new Function('env', `with (env) { ${LINES} ${REST} ${DUNK} return { rest, dunk,  key, pause, report, launch, showMap, go, choosing, panel: ${PANEL}, get telling() { return !!tells; } }; }`)(known), links = { ui, state: {}, sound: {}, rider, input: null, pause: g.pause, pace: { name: 'low' }, city: { ready: () => 0, near: () => [], update: none } }; Object.defineProperty(env.game, 'telling', { get: () => g.telling }); ui.on = { panel: g.panel, mark: none };
  const input = links.input = env.input = new Input(canvas, { key: g.key, look: (dx, dy) => { did.push('looks'); env.photo?.look(dx, dy); }, stick: none }); input.pad = env.pad = new Pad({ key: g.key, look: none, used: none, gone: none, awake: none, start: none, menu: { read: none } }); taps(root); fingers(boost, { down: () => { input.boost = true; }, up: () => { input.boost = false; } });
  const button = (name, act) => { const b = { name, isConnected: true, disabled: false, click: () => { did.push(name); act(); }, closest: (s) => s === 'button' ? b : null, matches: (s) => s === 'button' }; return b; }, body = { closest: () => null, matches: () => false }, on = button('Keep going', () => g.pause(false)), back = button('Come back', () => g.pause(false));
  const touch = (to, n, id, x, y, target = body) => tell(to, n, { target, touches: [{ identifier: id }], changedTouches: [{ identifier: id, clientX: x, clientY: y, target }] }), press = (code, repeat = false) => tell(null, 'keydown', { code, repeat, target: body }), lift = (code) => tell(null, 'keyup', { code, target: body });
  // pictures go by; the keys that are down repeat meanwhile
  const go = (n = 1, held = []) => { for (let i = 0; i < n; i++) { for (const c of held) press(c, true); env.pad.frame(1 / 60, !!(g.telling || ui.open || ui.sheet || env.mapOpen)); if (env.mapOpen) continue; if (env.photo) env.photo.step(1 / 60); else if (!env.paused) g.choosing(1 / 60); input.read(1 / 60, rider.walk, false); if (!env.paused) env.quiet.step(1 / 60, input, rider); } };
  const t = { ...g, env, ui, garage, input, did, touch, press, lift, step: go, canvas, root, boost, on, back, f, hold: () => { let free; came = new Promise((r) => { free = r; }); return free; }, form: () => form?.(), get drone() { return env.game.drone; } };
  if (flies) { g.launch(); await settle(); assert.ok(env.game.drone, 'it flies'); did.length = 0; } return t;
}

// what can be begun. Each gives back what happens afterwards on its own: the finger or the key goes up
const key = (code) => (t) => { t.press(code); t.step(3); return { held: [code], up: () => t.lift(code) }; };
const finger = (to, target, x, y) => (t) => { t.touch(t[to], 'touchstart', 7, x, y, target && t[target]); t.step(); return { up: () => { t.touch(t[to], 'touchmove', 7, x + (target ? 1 : 40), y - (target ? 0 : 40), target && t[target]); t.step(3); t.touch(t[to], 'touchend', 7, x, y, target && t[target]); } }; };
const mouse = (to, target) => (t) => { tell(t[to], 'pointerdown', { pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0, buttons: 1, clientX: 900, clientY: 300 }); return { up: () => { tell(t[to], 'pointermove', { pointerId: 1, pointerType: 'mouse', buttons: 1, clientX: 950, clientY: 300 }); tell(t[to], 'pointerup', { pointerId: 1, pointerType: 'mouse', clientX: 950, clientY: 300 }); if (target && !tell(null, 'click', { detail: 1, target: t[target] }).defaultPrevented) t[target].click(); } }; };
const DRIVES = new Set(['W', 'a thumb on the stick', 'a finger that looks around', 'the mouse that looks around', 'Boost', 'a button under a finger', 'a button under the mouse']);      // F changes what you ride and leaves these alone
const BEGUN = {
  W: key('KeyW'), Space: key('Space'), 'a thumb on the stick': finger('canvas', null, 200, 500), 'a finger that looks around': finger('canvas', null, 900, 300), 'the mouse that looks around': mouse('canvas'), Boost: finger('boost', null, 900, 600), 'a button under a finger': finger('root', 'on', 600, 700), 'a button under the mouse': mouse('root', 'on'),
};
const STREET = { ...BEGUN,
  'V, just pressed': key('KeyV'), 'V held, with another one marked': (t) => { t.press('KeyV'); t.step(30); t.press('ArrowRight'); t.lift('ArrowRight'); return { held: ['KeyV'], up: () => t.lift('KeyV') }; },
  'F, and G may follow': (t) => { t.press('KeyF'); t.lift('KeyF'); t.press('KeyF'); t.lift('KeyF'); return { up: () => { t.press('KeyG'); t.lift('KeyG'); } }; }, 'V tapped, held again, and G may follow': (t) => { t.press('KeyV'); t.step(); t.lift('KeyV'); t.step(); t.press('KeyV'); t.step(); return { held: ['KeyV'], up: () => { t.press('KeyG'); t.lift('KeyG'); t.lift('KeyV'); } }; },
  'a drone about to take off': (t) => { const free = t.hold(); t.launch(); return { up: free }; } };
const AIR = { ...BEGUN, E: key('KeyE'), 'the arrow that goes up': (t) => { t.drone.lift = 1; t.drone.rise.children[0].classList.add('held'); return { up: none }; } };
// what can take over, and how it ends again
const OVER = {
  report: [(t) => t.report(), async (t) => { await settle(); t.form(); }], 'a sheet of the settings': [(t) => t.ui.panel('more'), (t) => t.ui.panel(null)], 'the menu': [(t) => t.ui.on.panel(), none], pause: [(t) => t.pause(true), (t) => t.pause(false)], 'a page that loses the focus': [() => page.dispatchEvent(new Event('blur')), none], 'another tab': [() => page.dispatchEvent(new Event('visibilitychange')), none], 'a page that is left': [() => page.dispatchEvent(new Event('pagehide')), none],
}, ON = { ...OVER, map: [(t) => t.showMap(true), (t) => t.showMap(false)], 'taking in the view': [(t) => t.rest(), (t) => { if (t.env.quiet.on) t.rest(); }], 'the vehicles on a phone': [(t) => t.ui.on.panel(), none], 'falling into the water': [(t) => t.dunk({ from: [0, 0] }), (t) => { t.env.under = 0; }] }, F = [(t) => { t.press('KeyF'); t.lift('KeyF'); }, none];
const state = (t) => ({ rides: t.garage.now, flies: t.drone?.flies ?? null, lift: t.drone?.lift ?? null, x: t.f.x, z: t.f.z, a: t.f.a, keys: [...t.input.keys], go: t.input.go, turn: t.input.turn, boost: !!t.input.boost, stick: !!t.input.stick, drag: t.input.holds, paused: t.env.paused, open: t.ui.open, view: t.env.quiet.on, map: t.env.mapOpen, waits: t.ui.choosing, row: !!t.ui.q('.ways').classList.contains('held') });

async function meets(flies, begin, [over, ends], when) {
  const t = await game(flies), b = begin(t); t.did.length = 0; const at = state(t); over(t); if (when === 'at once') { b.up(); t.step(3); } else t.step(20, b.held); await settle(); const behind = state(t), did = [...t.did]; await ends(t); await settle(); t.step(20, when === 'at once' ? [] : b.held); if (when !== 'at once') { b.up(); t.step(3); } await settle(); t.step(20); return { at, behind, did: [...did, ...t.did.slice(did.length)], after: state(t) };
}
const HANDS = new Set([...DRIVES].filter((k) => !/button/.test(k)).concat('Space')), BESIDE = new Set(['a sheet of the settings', 'the menu', 'the vehicles on a phone', 'falling into the water']);      // on the street the ride goes on behind these, for as long as the hand stays where it is
const quiet = { keys: [], go: 0, turn: 0, boost: false, stick: false, drag: false, waits: false, row: false, map: false, paused: false, open: null, view: false };
for (const when of ['at once', 'after it has ended']) {
  test(`on the street: whatever was begun is over, let go ${when}`, async () => {
    for (const [what, begin] of Object.entries(STREET)) for (const [who, over] of Object.entries(ON)) { if (HANDS.has(what) && BESIDE.has(who) || /button/.test(what) && /water/.test(who)) continue;      // the water covers no button
      const { at, did, after } = await meets(false, begin, over, when), name = `${what}, then ${who}`; assert.deepEqual(did, [], name); assert.deepEqual(after, { ...at, ...quiet, flies: null, lift: null }, name); }
  });
  test(`in the air: whatever was begun is over, and the drone stays on its spot, let go ${when}`, async () => {
    for (const [what, begin] of Object.entries(AIR)) for (const [who, over] of Object.entries(OVER)) { const { at, did, after } = await meets(true, begin, over, when), name = `${what}, then ${who}`; assert.deepEqual(did, [], name); assert.deepEqual(after, { ...at, ...quiet, paused: true, flies: true, lift: 0 }, name); }
  });
}
test('behind a sheet of the settings and the menus the ride goes on, and after a fall into the water, until the key or the finger is lifted', async () => {
  for (const what of HANDS) for (const who of BESIDE) {
    const t = await game(false), b = STREET[what](t), name = `${what}, then ${who}`, hands = () => { const { keys, go, turn, boost, stick, drag } = state(t); return { keys, go, turn, boost, stick, drag, hop: !!t.input.hop }; }, was = hands(); assert.ok(Object.values(was).some((v) => v === true || v === 1 || v.length), name);
    ON[who][0](t); t.step(20, b.held); assert.deepEqual(hands(), was, name); ON[who][1](t); t.step(20, b.held); assert.deepEqual(hands(), was, `${name}, closed again`); b.up(); t.step(3); assert.deepEqual(hands(), { keys: [], go: 0, turn: 0, boost: false, stick: false, drag: false, hop: false }, `${name}, lifted`);
  }
});
test('F ends every choice that waits, and leaves the hands on the ride alone', async () => {
  for (const [what, begin] of Object.entries(STREET)) {
    if (DRIVES.has(what) || what === 'Space') { const t = await game(false), b = begin(t); t.step(); const was = state(t); F[0](t); t.step(3, b.held); const now = state(t); assert.equal(now.rides, 'walk', what); for (const k of ['keys', 'boost', 'stick', 'drag', 'go']) assert.deepEqual(now[k], was[k], `${what}: ${k}`); b.up(); continue; }
    if (/G may follow/.test(what) && !/held/.test(what)) continue;      // F asks for that choice itself
    const t = await game(false), b = begin(t), from = t.garage.now; F[0](t); const now = t.garage.now; assert.notEqual(now, from); t.step(30, b.held); if (/G may/.test(what)) t.lift('KeyV'); else b.up(); await settle(); t.step(30); assert.equal(t.garage.now, now, what); assert.deepEqual(t.did, [], what); assert.ok(!t.ui.q('.ways').classList.contains('held'), what);
  }
});
test('asking to walk while looking sideways never turns the plane in flight', async () => {
  await import('../src/play/flight.js');
  const t = await game(false), { env, garage } = t, r = env.rider;
  garage.join('seaplane', { g: {} }); garage.last = 'seaplane'; r.spec = VEHICLES.seaplane; r.fl = { up: true };
  env.flying = () => !r.walk && !!r.spec.move; env.head.yawTo = .9; const heading = r.a;
  t.press('KeyV'); t.step(20); t.press('Digit1'); t.lift('Digit1'); t.lift('KeyV'); t.step();
  assert.equal(garage.now, 'seaplane'); assert.equal(r.a, heading);
  t.press('KeyF'); t.lift('KeyF'); assert.equal(garage.now, 'seaplane'); assert.equal(r.a, heading);
});
test('boarding a plane straight from a boat switches the controls too, by V or the phone menu', async () => {
  await import('../src/play/flight.js'); await import('../src/play/boating.js');
  for (const phone of [false, true]) {
    const t = await game(false), { env, garage, ui } = t, r = env.rider;
    for (const k of ['motorboat', 'seaplane']) garage.join(k, { g: {} });
    garage.last = 'motorboat'; r.spec = VEHICLES.motorboat; r.z = .35; r.fl = { boat: true, sway: 0, wet: r.z, load: 0 };
    r.sky = { sea: .35, e: [-500, -500, 500, 500], inCity: () => true, water: () => .35 };
    r.t.surface = (x, y) => y < -1.4 ? 1.5 : -4; r.berth = { gate: [0, -2], x: 10, y: 0, a: 0 };
    env.flying = () => !r.walk && !!r.spec.move; env.craft = () => garage.now === 'seaplane'; env.chair = () => 'seat';
    t.input.touch = phone; ui.ways(garage, true);
    if (phone) t.go('seaplane');
    else {
      const number = 'Digit' + (garage.fitting().indexOf('seaplane') + 1);
      t.press('KeyV'); t.step(20); t.press(number); t.lift(number); t.lift('KeyV'); t.step();
    }
    assert.equal(garage.now, 'seaplane'); assert.ok(!t.root.classList.contains('afloat')); assert.ok(t.root.classList.contains('bold'));
    assert.equal(t.input.lever, phone ? .1 : null);
  }
});
test('a report out of a pause ends what was begun in it, and the pause goes on', async () => {
  for (const flies of [false, true]) for (const [what, begin] of Object.entries(BEGUN)) for (const early of [true, false]) {
    const t = await game(flies), name = `${what}, ${flies ? 'in the air' : 'on the street'}`; t.pause(true); const b = begin(t), still = () => flies ? t.drone && !t.drone.flies : t.env.paused; if (what === 'Space') continue; t.did.length = 0; t.report(); if (early) b.up(); await settle(); t.step(10, early ? [] : b.held); assert.ok(still(), name); t.form(); if (!early) b.up(); await settle(); t.step(10); assert.ok(still(), `${name}: the pause goes on`); assert.deepEqual(t.did, [], name); const { keys, boost, stick, drag } = state(t); assert.deepEqual({ keys, boost, stick, drag }, { keys: [], boost: false, stick: false, drag: false }, name);
  }
});
test('V drops a drone that is about to take off, tapped or held, and its own choice counts', async () => {
  for (const held of [false, true]) { const t = await game(false), free = t.hold(); t.press('KeyF'); t.lift('KeyF'); t.press('KeyG'); t.lift('KeyG'); t.press('KeyV'); t.step(held ? 30 : 3); if (held) { t.press('ArrowRight'); t.lift('ArrowRight'); } const early = held && state(t).row; free(); await settle(); t.step(3); assert.deepEqual(t.did, [], 'no drone'); t.lift('KeyV'); t.step(); await settle(); assert.equal(early, held); assert.notEqual(t.garage.now, 'walk', 'and the vehicle is there'); assert.equal(t.drone, null); }
});
// a controller as the browser shows it
const controller = () => ({ connected: true, index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }), Y = 3;
test('a controller that comes after a pause or the map by keyboard counts from its first press, and a button held through one does not', async () => {
  for (const [who, on, off] of [['a pause', (t) => t.pause(true), (t) => t.pause(false)], ['the map', (t) => t.showMap(true), (t) => t.showMap(false)], ['a lost focus', () => page.dispatchEvent(new Event('blur')), none]]) {
    const t = await game(false), p = controller(), press = (is) => { p.buttons[Y] = { pressed: is, value: +is }; }; t.step(); on(t); t.step(5); off(t); press(true); pads = [p]; t.step(); assert.equal(t.garage.now, 'scooter', `the first Y after ${who}`); on(t); t.step(3); off(t); t.step(3); assert.equal(t.garage.now, 'scooter', `Y held through ${who}`); press(false); t.step(2); press(true); t.step(); await settle(); assert.deepEqual(t.did, ['takes off'], 'pressed again');
  }
});
// Meant so: a stick says where it is, not that it was pushed. Whoever still holds it when the pause ends, or the focus is back, wants to go on
test('a stick that is still pushed moves the drone again at once after a pause and a lost focus', async () => {
  for (const [who, over] of [['pause', OVER.pause], ['focus', OVER['a page that loses the focus']]]) { const t = await game(true), p = controller(); pads = [p]; t.step(); p.axes[1] = -1; t.step(5); assert.ok(t.f.x > 0, 'it flies'); over[0](t); if (who === 'pause') { const x = t.f.x; t.step(20); assert.equal(t.f.x, x, 'not in the pause'); } over[1](t); const x = t.f.x; t.step(3); assert.ok(t.f.x > x, `${who}: it flies on`); p.axes[1] = 0; t.step(2); const y = t.f.x; t.step(5); assert.equal(t.f.x, y); }
});
test('a press on the map that is held while something takes over goes nowhere', () => {
  const ui = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'), lines = ui.match(/cv\.onpointerdown = [\s\S]*?ps\.clear\(\); moved = 99; \};/)[0], hears = ui.match(/for \(const n of \['letgo', 'unpress'\]\) addEventListener\(n, \(\) => this\.lift\?\.\(\)\);/)[0];
  for (const n of [null, 'letgo', 'unpress']) { const cv = { setPointerCapture: none }, went = []; new Function('cv', 'to', 'at', 'area', 'v', 'soon', `const ps = new Map(); let moved = 0, pinch = 0; ${lines} ${hears}`).call({}, cv, (...p) => went.push(p), (e) => [e.x, e.y], { w: 800, h: 600 }, { x: 0, y: 0, s: 1 }, none); const e = { pointerId: 1, x: 500, y: 300 }; cv.onpointerdown(e); if (n) page.dispatchEvent(new Event(n)); cv.onpointerup(e); assert.equal(went.length, n ? 0 : 1, n || 'a tap'); cv.onpointerdown(e); cv.onpointerup(e); assert.equal(went.length, n ? 1 : 2, 'the next one goes there'); }
});
test('the key that ends a pause does nothing else, as long as it is down', async () => {
  for (const flies of [false, true]) for (const c of ['Space', 'Enter', 'KeyP']) { const t = await game(flies), z = t.f.z; t.press('KeyP'); t.lift('KeyP'); t.press(c); assert.ok(flies ? t.drone.flies : !t.env.paused, 'it goes on'); t.step(20, [c]); assert.deepEqual([...t.input.keys], [], c); assert.equal(t.f.z, z, 'the drone does not climb'); t.lift(c); t.press('Space'); t.step(20); assert.ok(t.input.hop, 'pressed again it counts'); }
});
test('a report on the way back holds it until the report is closed, and then you are back on the street', async () => {
  for (const early of [false, true]) {
    const t = await game(true); Object.assign(t.drone, { home() { return Drone.prototype.home.call(this); } }); Object.defineProperty(t.drone, 'close', { value: false }); t.ui.fade = none; t.press('KeyV'); t.lift('KeyV'); assert.ok(t.drone.back > 0, 'on its way'); if (!early) t.step(60); t.report(); await settle(); t.step(60 * 20); assert.ok(t.drone && t.env.paused, 'it waits behind the form'); assert.deepEqual(t.did, []); t.form(); assert.ok(t.drone && t.env.paused); t.step(60 * 7); assert.equal(t.drone, null); assert.ok(!t.env.paused); assert.deepEqual(t.did, ['back on the street'], 'once');
  }
});
test('a drone that charges is passed over by V and Y, from every one, and is there again afterwards', async () => {
  const t = await game(true); t.press('KeyV'); t.lift('KeyV'); await settle(); assert.equal(t.drone, null); t.did.length = 0; t.env.empty = 'The drone is charging'; const tap = async () => { t.press('KeyV'); t.step(); t.lift('KeyV'); t.step(); await settle(); return t.garage.now; }, round = async () => [await tap(), await tap(), await tap(), await tap()];
  assert.deepEqual(await round(), ['scooter', 'walk', 'bike', 'scooter']); const p = controller(), seen = []; pads = [p]; for (let i = 0; i < 3; i++) { for (const is of [true, false]) { p.buttons[Y] = { pressed: is, value: +is }; t.step(); } seen.push(t.garage.now); } assert.deepEqual(seen, ['walk', 'bike', 'scooter'], 'with Y'); pads = []; t.step(); assert.deepEqual(t.did, []); t.env.empty = ''; assert.equal(await tap(), 'scooter'); assert.deepEqual(t.did, ['takes off']);
});
test('without anything that takes over, all of it does what it always did', async () => {
  const works = async (flies, begin, look) => { const t = await game(flies), b = begin(t); t.step(20, b.held); const mid = state(t); b.up(); t.step(3); await settle(); look(t, mid, state(t)); };
  await works(false, STREET.W, (t, mid) => assert.equal(mid.go, 1)); await works(false, STREET['V, just pressed'], (t, mid, end) => assert.equal(end.rides, 'bike')); await works(false, STREET['V held, with another one marked'], (t, mid, end) => assert.equal(end.rides, 'scooter')); await works(false, STREET['F, and G may follow'], (t) => assert.deepEqual(t.did, ['takes off'])); await works(false, STREET['a drone about to take off'], (t) => assert.deepEqual(t.did, ['takes off']));
  for (const k of ['a button under a finger', 'a button under the mouse']) await works(true, AIR[k], (t) => assert.equal(t.did[0], 'Keep going', k)); await works(true, AIR.E, (t, mid) => assert.ok(mid.z > 40)); await works(true, AIR.Space, (t, mid) => assert.ok(mid.z > 40)); await works(false, STREET['a thumb on the stick'], (t, mid) => assert.ok(mid.stick)); await works(false, STREET.Boost, (t, mid, end) => assert.ok(mid.boost && !end.boost)); await works(false, STREET['a finger that looks around'], (t) => assert.ok(t.did.includes('looks'))); await works(false, STREET['the mouse that looks around'], (t) => assert.ok(t.did.includes('looks')));
  const t = await game(false); t.press('KeyV'); t.step(); t.lift('KeyV'); t.step(); t.press('KeyV'); t.press('KeyG'); t.lift('KeyG'); await settle(); assert.deepEqual(t.did, [], 'V once more ends what the first one offered'); t.lift('KeyV'); t.step(); t.press('KeyG'); await settle(); assert.deepEqual(t.did, ['takes off'], 'and G after a tap counts as before');
  const w = await game(false); w.press('KeyW'); w.pause(true); w.press('KeyW', true); w.pause(false); w.press('KeyW', true); w.step(); assert.equal(w.input.go, 0); w.lift('KeyW'); w.press('KeyW'); w.step(); assert.equal(w.input.go, 1, 'pressed again it counts');
});
test('whoever opens something says so in the one place', () => {
  const ui = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8'); assert.match(ui, /if \(same \|\| !k\) return; this\.open = k; this\.on\.panel\?\.\(\)/, 'a sheet'); assert.match(ui, /this\.menu = \(on\) => \{ if \(on\) this\.on\.panel\?\.\(\);/, 'the menu of a phone and of a controller'); assert.match(ui, /const on = this\.q\('\.more'\)\.classList\.toggle\('open'\); if \(on\) this\.on\.panel\?\.\(\);/, 'the vehicles on a phone'); assert.match(readFileSync(new URL('../src/play/swim.js', import.meta.url), 'utf8'), /begun\(\) \{ const \{ game \} = this; game\.forget\?\.\(\);/, 'swimming'); assert.match(main, /function takes\(\) \{ forget\(\); dispatchEvent\(new Event\('letgo'\)\); pad\.drop\(\); photo\?\.drop\(\); \}/);
});
test('N still advances the hour with either clock switch on or off', async () => {
  const { press, lift, env } = await game(false);
  env.set = (key, value) => { env.state[key] = value; };
  for (const cycle of [true, false]) for (const fastTime of [true, false]) {
    Object.assign(env.state, { hour: 23.5, cycle, fastTime });
    press('KeyN'); lift('KeyN');
    assert.deepEqual([env.state.hour, env.state.cycle, env.state.fastTime], [.5, cycle, fastTime]);
  }
});
