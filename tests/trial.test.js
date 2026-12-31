// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Trial, courses, records } from '../src/play/trial.js';
import { prepare, roll } from '../src/play/time-trial.js';
import { Rider } from '../src/play/rider.js';
import { Garage } from '../src/play/garage.js';
import { VEHICLES } from '../src/play/vehicles.js';

const source = JSON.parse(readFileSync(new URL('../cities/vancouver/trials.json', import.meta.url)))[0];
const list = courses(source);
const track = (line, radius = 50) => courses({ id: 'example', version: 1, line, stops: [[0, 'A', 7], [line.length - 1, 'B']], radii: [radius], stride: 10000, checkpoint: 60 })[0];
const straight = track([[0, 0], [180, 0]]);
const none = () => {};
const ink = () => new Proxy({ measureText: s => ({ width: s.length * 12 }) }, { get: (o, k) => o[k] ?? none });
function setup() {
  const city = { near: () => [], wallsNear: () => [], man: { extent: [-1e4, -1e4, 1e4, 1e4] }, parked: .6, news: none, floors: 0 };
  const rider = new Rider(city, { ground: () => 2, surface: () => 2, built: [], floors: [] });
  rider.place(0, 0, [1, 0]);
  const garage = new Garage({ bike: { g: {} }, scooter: { g: {} } }, rider, 'scooter');
  const state = { day: 302, hour: 21.4, cycle: true, weather: 'rain', people: 'heavy', traffic: 'heavy', mode: 45, windSpeed: 15 };
  return { rider, city, garage, state, sky: { rain: .4, wet: .7, update: none }, head: { reset: none }, chase: { reset: none }, ui: { ways: none, cut: none }, U: { uLitterAt: { value: { w: 7 } } }, trees: { litter: { any: true, on() { this.any = true; } } } };
}

test('same bike and scooter physics and elapsed milliseconds with braking, boost, steering and a jump', t => {
  function replay(hz, vehicle) {
    const game = setup(), { rider } = game, trial = new Trial(straight);
    const restore = prepare(game, vehicle);
    assert.equal(game.garage.now, vehicle); assert.equal(rider.spec, VEHICLES.bike);
    for (let frame = 0; frame <= hz * 40 && !trial.done; frame++) {
      const tick = Math.floor((frame - 1) * 120 / hz) - 360;
      const input = { go: tick >= 480 && tick < 540 ? -1 : 1, brake: 1.1, turn: tick >= 120 && tick < 180 ? .2 : tick >= 180 && tick < 240 ? -.2 : 0, fast: tick >= 600, hop: tick >= 300 && tick < 324 };
      if (tick === 300) rider.jump();
      trial.frame(frame * 1000 / hz, rider, dt => roll(rider, dt, input, none), assert.fail);
      if (frame <= hz * 3) assert.equal(rider.x, 0);
    }
    assert.ok(trial.done); assert.equal(trial.splits.at(-1).ms, trial.ms);
    const result = [trial.ms, rider.x, rider.y, rider.v];
    restore(); return result;
  }
  const first = replay(30, 'bike');
  for (const hz of [30, 60, 120]) for (const kind of ['bike', 'scooter']) {
    const result = replay(hz, kind); t.diagnostic([hz, kind, ...result].join(' ')); assert.deepEqual(result, first);
  }
});

test('the emitted line is contiguous and all four stops count once on the full ride', () => {
  assert.deepEqual(list.map(c => Math.round(c.metres)), [2342, 8878, 8727, 2574, 22521]);
  const data = new Map(), board = records({ get: key => data.get(key), set: (key, value) => data.set(key, value) }, 'vancouver');
  const full = list.at(-1), legs = list.slice(0, -1);
  assert.deepEqual(full.gates.slice(1), legs.flatMap(c => c.gates.slice(1)));
  for (const course of list) {
    const t = new Trial(course);
    let p = course.start;
    for (let m = p.m; m < course.finish.m + 1 && !t.done; m += .5) {
      const q = m < course.finish.m ? course.point(m) : { x: course.finish.x + course.finish.dx * .2, y: course.finish.y + course.finish.dy * .2 };
      t.ms += 50; t.ticks += 6; t.follow(q, p.x, p.y); p = q;
      assert.ok(!t.returning && t.margin > 20, String(m));
    }
    assert.equal(t.done, true, course.title);
    assert.equal(t.splits.length, course === list.at(-1) ? 4 : 1);
    assert.deepEqual(t.splits.map(s => s.name), (course === full ? legs : [course]).map(c => c.finish.split));
    assert.equal(board.best(course, 'bike'), null);
    board.finish(t, { version: 'Test', vehicle: 'bike', inputs: ['keyboard'] });
    assert.deepEqual(board.best(course, 'bike').splits, t.splits);
  }
});

test('a corner can be cut but a skipped stretch and the far bank cannot count', () => {
  const corner = track([[0, 0], [60, 0], [60, 60]]), t = new Trial(corner);
  let p = corner.start;
  for (let i = 1; i <= 101; i++) {
    const q = { x: Math.min(i, 60), y: Math.max(0, i - 40) };
    t.follow(q, p.x, p.y); p = q;
  }
  assert.ok(t.done); assert.equal(t.penalty, 0);
  const loop = new Trial(track([[0, 0], [120, 0], [120, 30], [0, 30]]));
  loop.ticks = 1;
  for (let y = 1; y <= 30; y++) loop.follow({ x: 0, y }, 0, y - 1);
  assert.equal(loop.index, 1); assert.ok(!loop.done);
  const cut = new Trial(straight); cut.ticks = 1;
  for (let y = 1; y <= 51; y++) {
    cut.follow({ x: 50, y }, 50, y - 1);
    if (y === 40) assert.equal(cut.danger, .5);
  }
  assert.ok(cut.returning.cut); assert.ok(cut.returning.m < 50);
  const wet = new Trial(straight); wet.ticks = 1;
  wet.follow({ x: 1, y: 0, swims: true }, 0, 0);
  assert.ok(wet.returning); assert.ok(wet.penalty < cut.penalty);
});

test('the warning aims at the end of the dashed lead, capped at the next gate', async test => {
  const { g, road, run: t, points } = await drawing(test, straight);
  t.along = 5; t.margin = 30;
  // Looking diagonally back to the line, its closest point is to the right
  // while the end of the lead is to the left.
  const rider = { x: 5, y: 20, a: -1 };
  assert.equal(t.turn(rider), 'left');
  assert.equal(t.lead().m, 49);
  Object.assign(g.rider, rider);
  road.update(t);
  const dash = points().slice(-6);
  assert.ok(Math.abs((dash[2].x + dash[4].x) / 2 - 49) < .001);
  assert.ok(Math.abs((dash[2].y + dash[4].y) / 2) < .001);
  road.close();
  t.along = 50;
  assert.equal(t.lead().m, t.next.m);
  assert.equal(t.turn({ ...rider, x: 50, a: Math.atan2(-20, 10) }), 'straight');
  t.margin = 42; t.along = 0;
  assert.equal(t.lead().m, 30);
  t.margin = 42.01;
  assert.equal(t.lead(), null);
});

test('settings, weather and ground cover come back after a race, and you stay where you are on the ride you raced', () => {
  const g = setup(); g.state.mode = 30; const before = { ...g.state };
  const restore = prepare(g, 'bike');
  assert.equal(g.state.mode, 45); assert.equal(g.state.hour, before.hour); assert.equal(g.state.day, before.day);
  assert.equal(g.state.traffic, 'none'); assert.equal(g.city.parked, 0); assert.equal(g.state.people, 'none');
  assert.equal(g.state.weather, 'clear'); assert.equal(g.sky.wet, 0); assert.equal(g.trees.litter.any, false);
  g.rider.place(140, 300); restore();
  assert.deepEqual(g.state, before); assert.equal(g.rider.x, 140); assert.equal(g.rider.y, 300); assert.equal(g.garage.now, 'bike');
  assert.equal(g.rider.spec, VEHICLES.bike); assert.equal(g.sky.wet, .7); assert.ok(g.trees.litter.any);
});

test('unfinished rides do not count, records stay separate by city, course and revision', () => {
  const data = new Map(), store = { get: k => data.get(k), set: (k, v) => data.set(k, v) };
  const board = records(store, 'here'), trial = new Trial(list[0]);
  assert.equal(board.finish(trial, {}), null); assert.equal(data.size, 0);
  trial.index = trial.course.gates.length; trial.ms = 100;
  const ride = { vehicle: 'bike', device: 'laptop', inputs: ['controller'], version: 'Test' };
  board.finish(trial, ride); trial.ms = 150; board.finish(trial, ride);
  assert.deepEqual(records(store, 'here').best(list[0], 'bike'), { ...ride, ms: 100, splits: [], penalty: 0 });
  assert.equal(board.best(list[1], 'bike'), null); assert.equal(records(store, 'there').best(list[0], 'bike'), null);
  assert.equal(board.best(courses({ ...source, version: 1 })[0], 'bike'), null);
});

test('resume holds position, speed and every tick for a fresh countdown, but a render stall costs time', () => {
  const t = new Trial(straight), r = { x: 0, y: 0, v: 8 }, step = dt => { r.x += dt * r.v; };
  t.frame(0, r, step, assert.fail);
  for (let i = 0; i <= 30; i++) t.frame(3000 + i * 1000 / 30, r, step, assert.fail);
  const before = { ...r };
  assert.equal(t.ms, 1000); assert.equal(t.ticks, 120);
  t.resume(70000);
  for (const now of [67000, 68000, 69000, 70000]) {
    t.frame(now, r, step, assert.fail);
    assert.equal(t.count, (70000 - now) / 1000); assert.equal(t.ms, 1000); assert.deepEqual(r, before);
  }
  t.frame(70050, r, step, assert.fail); assert.equal(t.ms, 1050);
  t.frame(71050, r, step, assert.fail); assert.equal(t.ms, 2050);
  assert.ok(r.x < 10);
});

test('over the line costs 40 m and 5 s, water and a stalled wheel cost 6 m, all reset facing forward', () => {
  for (const how of ['cut', 'water', 'stuck']) {
    const t = new Trial(straight), r = { x: 0, y: 0, v: 10, drive: 1 };
    t.frame(0, r, none, assert.fail);
    for (let i = 1; i <= 80; i++) { t.ticks++; t.follow({ ...r, x: i }, i - 1, 0); }
    r.x = 80;
    if (how === 'cut') for (let i = 1; i <= 51; i++) t.follow({ ...r, y: i }, r.x, i - 1);
    if (how === 'water') t.follow({ ...r, lost: true }, r.x, 0);
    if (how === 'stuck') for (let i = 0; i <= 240; i++) t.follow({ ...r, v: 0 }, r.x, 0);
    assert.ok(t.returning);
    const cut = how === 'cut';
    assert.equal(t.penalty, cut ? 5000 : 0);
    let place;
    t.frame(4200, r, none, gate => { place = gate; r.x = gate.x; });
    assert.equal(place.x, cut ? 40 : 74); assert.equal(place.dx, 1);
    assert.equal(t.index, cut ? 1 : 2); assert.equal(t.charged, cut);
  }
});

test('a return to a split faces the same way as a fresh start', () => {
  for (const course of list) {
    const run = new Trial(course), rider = { ...course.start, v: 0 };
    run.frame(0, rider, none, assert.fail);
    run.frame(3050, rider, none, assert.fail);
    run.back(false);
    let returned;
    run.frame(3450, rider, none, gate => { returned = gate; });
    const pose = ({ x, y, dx, dy }) => [x, y, dx, dy];
    assert.deepEqual(pose(course.place(returned)), pose(course.place(course.start)), course.title);
  }
});

test('a ride finishes only between the posts and going forward', () => {
  const c = track([[0, 0], [60, 0]]), t = new Trial(c);
  c.finish.width = 4;
  t.follow({ x: 61, y: 5 }, 60 - .5, 5); assert.ok(!t.done);
  t.follow({ x: 59.5, y: 0 }, 60.5, 0); assert.ok(!t.done);
  t.follow({ x: 60.5, y: 0 }, 59.5, 0); assert.ok(t.done);
});

async function drawing(t, c) {
  const { Scene } = await import('three'), { signs } = await import('../src/play/trial-signs.js');
  const g = setup(), run = new Trial(c);
  g.scene = new Scene(); g.city.tiles = new Map(); g.city.man.tile = 400;
  g.terrain = g.rider.t; g.skyline = { sea: 0, pond: () => null }; g.U.uNight = { value: .5 };
  globalThis.document = { createElement: () => ({ getContext: ink }) };
  t.after(() => { delete globalThis.document; });
  const road = signs(g, c);
  assert.equal(g.scene.children.length, 3);
  const [{ geometry }] = g.scene.children;
  const points = () => {
    const pos = geometry.attributes.position;
    return Array.from({ length: geometry.drawRange.count }, (_, i) => ({ x: pos.getX(i), y: -pos.getZ(i), z: pos.getY(i) }));
  };
  return { g, road, run, geometry, points };
}

test('directions use bounded, reusable geometry, hidden on exit, with no tile edits', async t => {
  const c = list[0], { g, road, run, geometry } = await drawing(t, c);
  for (const m of [c.start.m, 1232, 1260, c.finish.m - 60]) {
    run.index = c.gates.findIndex(b => b.m > m); run.along = m;
    const p = c.gate(m), d = m === 1260 ? c.radius(m) * .92 : 0;
    run.margin = c.radius(m) - d;
    g.rider.x = p.x + p.dy * d; g.rider.y = p.y - p.dx * d;
    road.update(run);
    assert.ok(geometry.drawRange.count > 0 && geometry.drawRange.count <= 6000);
    assert.ok(geometry.attributes.position.array.every(Number.isFinite));
    assert.equal(g.scene.children[0].geometry, geometry);
    const [, arch, lettering] = g.scene.children;
    assert.equal(arch.visible, m === c.start.m || m === c.finish.m - 60);
    assert.equal(arch.visible, lettering.visible);
    const extra = arch.visible ? arch.geometry.index.count + lettering.geometry.attributes.position.count : 0;
    assert.ok(geometry.drawRange.count + extra <= 6000);
  }
  road.close(); assert.equal(g.scene.children.length, 0); assert.equal(g.city.tiles.size, 0);
});

test('the start stays in the rider view with the arch and squares ahead through Go', async t => {
  for (const c of list) {
    const { g, road, run, points } = await drawing(t, c);
    const start = c.place(c.start), [, arch] = g.scene.children;
    Object.assign(g.rider, { x: start.x, y: start.y });
    for (const now of [0, 2000, 3000]) {
      run.frame(now, g.rider, none, assert.fail);
      road.update(run);
      road.view({ position: { set: assert.fail }, lookAt: assert.fail }, run);
      const { x, z } = arch.position, ahead = (x - start.x) * start.dx - (z + start.y) * start.dy;
      assert.ok(arch.visible && ahead >= 10 && ahead <= 18, c.title);
      assert.ok(Math.abs((x - start.x) * start.dy + (z + start.y) * start.dx) < 2, c.title);
      assert.ok(points().some(p => Math.hypot(p.x - x, p.y + z) < .001));
    }
    run.along = c.start.m + 12; Object.assign(g.rider, c.point(run.along)); road.update(run);
    assert.ok(arch.visible);
    road.close();
  }
});

test('the chequered rows follow sloping ground at both ends', async t => {
  const c = list[2], { g, road, run, geometry, points } = await drawing(t, c);
  for (const gate of [c.arch, c.finish]) {
    run.along = gate === c.arch ? c.start.m : gate.m - 10;
    run.index = c.gates.findIndex(b => b.m > run.along);
    Object.assign(g.rider, c.point(run.along));
    g.terrain.surface = (x, y) => 2 + (x - gate.x) * .06 + (y - gate.y) * .08;
    road.update(run);
    const squares = points().filter((_, i) => Math.abs(geometry.attributes.color.getW(i) - .7) < .001);
    assert.equal(squares.length, 22 * 2 * 6);
    for (const p of squares) assert.ok(Math.abs(p.z - g.terrain.surface(p.x, p.y) - .03) < .001);
  }
  road.close();
});

test('one sign faces the rider, up to 60 degrees, and disappears at 8 m off the line', async t => {
  const c = track([[0, 0], [180, 0]]);
  c.turns = [{ m: 30, side: 1 }, { m: 45, side: -1 }];
  const { g, road, run, points } = await drawing(t, c);
  const sign = (x, y) => {
    run.along = g.rider.x = x; g.rider.y = y; run.margin = c.radius(x) - Math.abs(y);
    road.update(run);
    return points().filter(p => p.z > 3);
  };
  for (const [x, y] of [[12, 0], [16, 7.9]]) {
    const a = sign(x, y);
    assert.equal(a.length, 72);
    const angle = Math.atan2(a[1].x - a[0].x, a[0].y - a[1].y);
    assert.ok(Math.abs(angle - Math.max(-Math.PI / 3, Math.atan2(-4 - y, 33 - x))) < .0001);
  }
  assert.equal(sign(16, 8).length, 0);
  assert.equal(sign(16, 7.9).length, 72);
  assert.equal(sign(29, 7.9).length, 0);
  const second = sign(30, 7.9);
  assert.equal(second.length, 72); assert.ok(second.every(p => p.x > 45));
  road.close();
});

test('the striped limit rises out of the ground 8 m ahead at the park approach', async t => {
  const c = list[0], { g, road, run, points } = await drawing(t, c);
  const m = 1960, p = c.gate(m), d = c.radius(m) - 8;
  run.index = c.gates.findIndex(q => q.m > m);
  run.along = m; run.margin = 8;
  const x = g.rider.x = p.x - p.dy * d, y = g.rider.y = p.y + p.dx * d;
  assert.ok(Math.abs(run.edge(x, y).margin - 8) < 1e-6);
  road.update(run);
  const top = points().filter(q => Math.abs(q.z - (2.03 + .3 + .6 * run.danger)) < .001);
  assert.ok(top.some(q => Math.hypot(q.x - x + 8 * p.dy, q.y - y - 8 * p.dx) < .3));
  road.close();
});

test('the drawn ribbon rounds a bend without moving it and clears yellow paint including the arrow tips', async t => {
  const bend = track([[0, 0], [60, 0], [60, 60]]);
  assert.equal(bend.point(60).x, 60); assert.equal(bend.point(60).y, 0);
  assert.ok(bend.drawn(60).x < 60 && bend.drawn(60).y > 0);
  const { markings } = await import('../src/city/markings.js');
  const { g, road, run, points } = await drawing(t, straight);
  g.city.man.grid = [0, -200];
  // Yellow line through the guide from 70 to 80 m. Another dash runs
  // across it in the gap between two samples, just ahead of an arrow.
  const paint = markings({ markn: [2, 2], markk: [2, 2], mark: [70, 199.1, 80, 199.1, 57.1, 198, 57.1, 200].map(n => n * 50) }, () => 2, none);
  g.city.tiles.set('0_0', { group: { userData: { ground: { drawing: paint } } } });
  g.rider.x = run.along = 35;
  road.update(run);
  const drawn = points();
  assert.ok(drawn.some(p => p.x < 55) && drawn.some(p => p.x > 81));
  assert.ok(drawn.every(p => (p.x < 69.65 || p.x > 80.35) && Math.abs(p.x - 57.1) > .35));
  const arrow = drawn.filter(p => p.z > 2.035 && Math.abs(p.x - 48) < 2);
  const span = key => Math.max(...arrow.map(p => p[key])) - Math.min(...arrow.map(p => p[key]));
  assert.ok(Math.abs(span('x') - 2.4) < .001 && Math.abs(span('y') - .7) < .001);
  const [a, b, , , tip] = arrow;
  const stroke = Math.abs((b.x - a.x) * (tip.y - a.y) - (b.y - a.y) * (tip.x - a.x)) / Math.hypot(tip.x - a.x, tip.y - a.y);
  assert.ok(Math.abs(stroke - .3) < .001);
  road.close();
});

test('the city list can name a race before importing its line', async () => {
  const { default: own } = await import('../tools/own.mjs');
  const plugin = own(), entry = plugin.load(plugin.resolveId('own:city/vancouver'));
  assert.ok(entry.includes(JSON.stringify(source.title)));
  assert.ok(!entry.includes(source.stops[0][1]));
  assert.ok(!entry.includes(JSON.stringify(source.line[0])));
});

async function phone(t) {
  const { Scene } = await import('three'), { menu } = await import('../src/play/time-trial.js');
  const g = setup(), { ui, rider, state } = g, before = { ...state }, events = new EventTarget();
  const elements = [], children = n => Array.from({ length: n }, () => element());
  function element(html = '') {
    const e = {
      html, style: {}, children: [], setAttribute: none, focus: none, getContext: ink,
      append(...items) { elements.push(...items); }, appendChild(item) { this.append(item); return item; },
      replaceChildren: none, replaceWith(item) { this.append(item); }, remove() { this.removed = true; },
      get firstChild() { return this.children[0]; }, get lastElementChild() { return this.children.at(-1); },
      set innerHTML(s) {
        if (s.includes('<i><u>')) {
          this.children = children(6); this.children[2].children = children(4);
          this.children[2].firstChild.children = children(1);
        }
      },
    };
    if (html.includes('radiogroup')) { e.children = children(2); e.lastElementChild.children = children(2); }
    return e;
  }
  const doc = { createElement: () => element(), hasFocus: () => true, getElementById: () => true };
  const globals = { document: doc, addEventListener: events.addEventListener.bind(events), matchMedia: () => ({ matches: true }), screen: { width: 390, height: 844 } };
  for (const k in globals) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, k);
    t.after(() => { if (saved) Object.defineProperty(globalThis, k, saved); else delete globalThis[k]; });
    Object.defineProperty(globalThis, k, { value: globals[k], configurable: true });
  }
  g.scene = new Scene(); g.terrain = rider.t; g.skyline = { sea: 0, pond: () => null }; g.U.uNight = { value: 0 };
  Object.assign(g.city, { update: none, here: () => true, tiles: new Map() }); g.city.man.tile = 400;
  g.input = { keys: new Set(), pad: {}, mouse: {}, go: 1, turn: 0 }; g.sound = {}; g.moments = {};
  Object.assign(ui, { pause(d) { this.halted = d; }, root: Object.assign(element(), { classList: { add: none, remove: none } }), steps: { go: none },
    man: { id: 'here' }, q: () => null, p: { querySelector: () => element() }, fade: none });
  const data = new Map(), store = { get: k => data.get(k), set: (k, v) => data.set(k, v) };
  const show = d => menu(g, [d], { tools: { el: element, esc: s => s }, store, start: () => true, hold: none, cursor: none, takes: none });
  return { g, ui, state, before, rider, elements, show, data, events, element };
}

test('a phone interruption, restart and page exit keep settings and remove every race object', async t => {
  const { g, ui, state, before, rider, elements, show, data, events, element } = await phone(t);
  show({ ...source, offered: 1 });
  const offered = elements.filter(e => e.html.includes('No time yet'));
  assert.equal(offered.length, 1);
  assert.ok(offered[0].html.includes(list[0].title));
  elements.length = 0;
  show(source);
  const rows = elements.filter(e => e.html.includes('No time yet'));
  assert.equal(rows.length, 5);
  for (const [i, c] of list.entries()) assert.ok(rows[i].html.includes(c.title));
  elements.find(e => e.html.endsWith('>Race</button>')).onclick();
  const s = ui.trial;
  s.frame(0); s.frame(3000); s.frame(3050);
  assert.equal(s.trial.ms, 50); assert.ok(rider.v > 0);
  const x = rider.x, v = rider.v;
  events.dispatchEvent(new Event('blur')); assert.ok(s.paused); s.frame(60000);
  const { halt } = await import('../src/ui/pause.js');
  const go = element(), actions = element();
  ui.on = { state, pause(on) { assert.equal(on, false); s.resume(); } };
  const dialog = halt(ui, ui.halted, { esc: s => s, el: html => Object.assign(element(html), { querySelector: k => k === '.go' ? go : actions }) });
  assert.ok(dialog.html.includes('Resume'));
  assert.ok(elements.some(e => e.html === '<button>Back on the route</button>'));
  go.onclick(); assert.ok(!s.paused);
  s.pause(); assert.ok(s.paused); s.pause(); assert.ok(!s.paused);
  s.frame(s.trial.go - 1000);
  assert.equal(s.trial.ms, 50); assert.equal(rider.x, x); assert.equal(rider.v, v);
  s.pause(); assert.deepEqual(ui.halted.trial.map(a => a[0]), ['Start again', 'Back on the route', 'End race']); ui.halted.trial[0][1]();
  assert.equal(s.trial.ms, 0); assert.equal(rider.v, 0);
  // During the two-second return message there is no distance beside the words.
  const clock = elements.find(e => e.className === 'trial-clock');
  const [watch, distance, warning, back, fee] = clock.children;
  s.frame(0); s.frame(4000);
  assert.ok(clock.hidden && distance.hidden);
  s.trial.along = s.trial.course.arch.m + .1;
  s.frame(4000);
  assert.equal(distance.hidden, false); assert.equal(clock.hidden, false);
  s.trial.back(true); s.frame(4500);
  assert.equal(warning.hidden, true); assert.ok(distance.hidden);
  assert.equal(back.textContent, 'Back on the route'); assert.equal(fee.textContent, '+5 s');
  s.frame(6600);
  assert.ok(clock.hidden && distance.hidden); assert.equal(back.textContent + fee.textContent, '');
  s.trial.along = s.trial.course.arch.m + .1;
  s.frame(6600);
  assert.equal(distance.hidden, false); assert.ok(watch.textContent);
  // Hold the same tick and look down the lead, 3 m inside the boundary.
  s.trial.margin = 3;
  const aim = s.trial.lead();
  rider.a = Math.atan2(aim.y - rider.y, aim.x - rider.x);
  s.frame(6600);
  assert.equal(warning.hidden, false);
  assert.equal(warning.children[1].textContent + warning.children[3].textContent, '↑ Straight back · limit 3 m');
  s.trial.margin = Infinity;
  for (const metres of [14.1, 14, 1, 15]) {
    s.trial.along = s.trial.course.finish.m - metres;
    s.frame(6600);
    assert.equal(clock.hidden, metres <= 14); assert.equal(distance.hidden, metres <= 14);
  }
  s.pause(); events.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(g.state, before); assert.equal(ui.trial, null); assert.equal(g.scene.children.length, 0);
  assert.equal(g.garage.now, 'bike'); assert.deepEqual([...data.keys()], ['lastTrial.here']);

  // Start a short straight course in the same session and take the result straight back to the count.
  ui.on = { state, map: none }; ui.panel = none;
  const small = { ...source, id: 'short', version: 1, stops: [[0, 'Start', 4], [1, 'Finish', 4]], line: [[0, 0], [15, 0]], forks: [] };
  show(small);
  g.input.keys.add('KeyW'); g.input.pad.using = true;
  elements.findLast(e => e.html.endsWith('>Race</button>')).onclick();
  for (let frame = 0; frame <= 600 && ui.trial; frame++) ui.trial.frame(frame * 1000 / 60);
  assert.equal(ui.trial, null); assert.deepEqual(state, before);
  const best = data.get('trial.here.short.1.1.bike');
  assert.equal(best.device, 'phone'); assert.equal(best.vehicle, 'bike'); assert.equal(best.version, 'Test');
  assert.deepEqual(best.inputs, ['controller', 'keyboard']); assert.equal(best.splits[0].ms, best.ms);
  ui.p.trialResult(); elements.findLast(e => e.html.endsWith('>Again</button>')).onclick();
  ui.trial.frame(10000); assert.equal(ui.trial.trial.count, 3);
  ui.trial.pause(); ui.halted.trial[2][1]();
  assert.equal(ui.trial, null); assert.deepEqual(g.state, before); assert.equal(g.scene.children.length, 0);
  assert.equal(data.get('trial.here.short.1.1.bike'), best);
});

test('a race from a bench begins on the bike, and ending it leaves you on the bike at the race', async t => {
  const { g, ui, rider, elements, show } = await phone(t);
  const { Seats } = await import('../src/play/seats.js');
  ui.on = { state: g.state, map: none }; ui.panel = none;
  for (const steady of [false, true]) for (const rising of [false, true]) {
    rider.walk = true; rider.place(20, 0, [21, 0]); rider.good = [20, 0, 0, 2]; g.garage.last = 'scooter';
    const seats = g.seats = new Seats(rider, g.city, rider.t);
    seats.sit({ x: 19, y: 0, z: 2, a: 0, high: .43, half: .85 }, steady);
    for (let i = 0; i < 90; i++) seats.step(1 / 60);
    assert.ok(rider.low > .3); assert.equal(rider.x, 19);
    // The key for the map ends the view, which starts the way up. The map then holds it.
    if (rising) seats.rise();
    elements.length = 0; show(source);
    elements.find(e => e.html.endsWith('>Race</button>')).onclick();
    assert.equal(seats.on, null); assert.equal(rider.low, 0); assert.ok(!rider.walk);
    ui.trial.frame(0); ui.trial.frame(3000); ui.trial.frame(3050);
    const { x, y } = rider; ui.trial.pause(); ui.halted.trial[2][1]();
    assert.ok(!rider.walk); assert.equal(g.garage.now, 'bike'); assert.equal(seats.on, null); assert.equal(rider.low, 0);
    assert.deepEqual([rider.x, rider.y], [x, y]);
  }
});

test('the seagull has no Race button, and the autopilot lets go before the race takes the start', async t => {
  const { g, rider, elements, show } = await phone(t);
  const was = rider.spec, walk = rider.walk;
  rider.walk = false; rider.spec = { bird: {}, move: none }; show(source);
  assert.ok(!elements.some(e => e.html.endsWith('>Race</button>')));
  rider.spec = was; rider.walk = walk; elements.length = 0; show(source);
  assert.ok(elements.some(e => e.html.endsWith('>Race</button>')));
  // The lines of the game that hand over to a race, with the real autopilot switched on.
  const { Autopilot } = await import('../src/play/autopilot.js');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const hands = main.match(/function hands\(\) \{.*\}/)[0], start = main.match(/const start = (\(\) => \{\n[\s\S]*?\n {4}\});/)[1];
  const pilot = new Autopilot(rider, {}, none); pilot.on = true;
  const env = { pilot, game: {}, document: { hidden: false }, ui: { pilot: none, hint: none, shutAll: none }, quiet: { end: none }, canvas: { focus: none }, showMap: none, pause: none, takes: none, note: none };
  assert.equal(new Function(...Object.keys(env), `let idle = 9; const mapOpen = true, playing = true, under = 0, photo = null, paused = false; ${hands} return (${start})();`)(...Object.values(env)), true);
  assert.equal(pilot.on, false);
});

test('ground that comes late stops the clock, says so, and counts down again', async t => {
  const { g, ui, rider, elements, show } = await phone(t);
  ui.on = { state: g.state, map: none }; ui.panel = none;
  let here = true; g.city.here = () => here;
  show(source); elements.find(e => e.html.endsWith('>Race</button>')).onclick();
  const s = ui.trial, words = () => { const i = elements.findLastIndex(e => e.textContent?.startsWith('Getting')); return elements[i]?.textContent; };
  s.frame(0); s.frame(3000); s.frame(3050);
  const { ms } = s.trial, { x, v } = rider; assert.equal(ms, 50); assert.ok(v > 0);
  // A short gap: nothing is said, and the ride goes on without a second lost.
  here = false; s.frame(3100); s.frame(3900); assert.equal(s.trial.ms, ms); assert.equal(rider.x, x); assert.equal(words(), undefined);
  here = true; s.frame(4000); assert.ok(!s.trial.count); assert.ok(s.trial.ms - ms <= 50.01, `${s.trial.ms - ms} ms`); assert.ok(rider.x !== x);
  // A long one: a line on the screen, then three seconds to get ready.
  const at = s.trial.ms, where = rider.x, fast = rider.v; here = false;
  s.frame(4050); s.frame(5000); assert.equal(words(), undefined); s.frame(5100); assert.equal(words(), 'Getting the next stretch ready'); s.frame(60000);
  assert.equal(s.trial.ms, at); assert.equal(rider.x, where);
  here = true; s.frame(60050); assert.equal(s.trial.count, 3); s.frame(63000); assert.equal(s.trial.count, 1); assert.equal(s.trial.ms, at); assert.equal(rider.v, fast);
  s.frame(63100); assert.equal(s.trial.count, 0); assert.ok(s.trial.ms > at && s.trial.ms - at <= 50.01); assert.equal(s.trial.penalty, 0);
  // A pause in the middle of the wait has a countdown of its own, and none of it counts.
  const then = s.trial.ms; here = false; s.frame(63150); s.frame(63200); s.pause(); assert.ok(s.paused); here = true; s.resume();
  const { go } = s.trial; s.frame(go - 1000); assert.equal(s.trial.go, go); assert.equal(s.trial.ms, then); s.frame(go + 50); assert.ok(Math.abs(s.trial.ms - then - 50) < .01);
  ui.trial.pause(); ui.halted.trial[2][1]();
});

test('ending a race leaves you where you are, on the same ride, and the city around you is yours again', async t => {
  const { g, ui, state, before, rider, elements, show, data } = await phone(t);
  const calls = []; ui.on = { state, map: () => calls.push('map') }; ui.panel = k => calls.push(k); ui.cut = () => calls.push('cut');
  const back = name => ({ back: (level, me) => calls.push([name, level, me === rider]) });
  g.crowd = { people: back('people') }; g.drive = { t: back('traffic') };
  const home = [['people', 'heavy', true], ['traffic', 'heavy', true], 'cut'];
  const ride = () => {
    elements.length = 0; show(source);
    elements.find(e => e.html.includes('radiogroup')).lastElementChild.children[1].onclick();
    elements.find(e => e.html.endsWith('>Race</button>')).onclick();
    const s = ui.trial; s.frame(0); s.frame(3000); let now = 3000;
    const on = until => { do s.frame(now += 50); while (!until()); };
    on(() => rider.v > 5); return { s, on };
  };
  const place = () => [rider.x, rider.y, rider.z, rider.a, rider.v, rider.vz], stop = () => { ui.trial.pause(); calls.length = 0; ui.halted.trial[2][1](); };
  const over = () => {
    assert.equal(ui.trial, null); assert.equal(g.garage.now, 'scooter'); assert.equal(rider.spec, VEHICLES.scooter); assert.ok(!rider.walk);
    assert.deepEqual(state, before); assert.equal(g.scene.children.length, 0); assert.equal(g.sky.wet, .7); assert.equal(g.city.parked, .6);
    assert.deepEqual(calls, home); assert.deepEqual([...data.keys()], ['lastTrial.here']); assert.ok(!elements.some(e => e.html.endsWith('>Again</button>')));
  };
  // from the menu, at full speed
  ride(); let was = place(); stop(); assert.deepEqual(place(), was); assert.ok(rider.v > 5); over();
  // in the air: the jump goes on
  const { on } = ride(); rider.jump(); on(() => rider.air && rider.z > 2.2); was = place(); stop(); assert.deepEqual(place(), was); assert.ok(rider.air); over();
  for (let i = 0; i < 240; i++) rider.update(1 / 120, { go: 0, turn: 0 }); assert.ok(!rider.air); assert.ok(Math.abs(rider.z - 2) < .05);
  // while the race takes you back: on the route, never where you left it
  const { s, on: go } = ride(); go(() => rider.x !== was[0] && s.trial.along > 60); rider.x += 500; rider.y += 500; s.trial.back(true);
  assert.ok(s.trial.returning); const { m } = s.trial.returning, q = s.trial.course.place(s.trial.course.gate(m)); stop();
  assert.ok(Math.hypot(rider.x - q.x, rider.y - q.y) < .01); assert.equal(rider.v, 0); over();
});

test('a race started at its line has its styles, though nobody opened the start screen', async t => {
  const { g, ui } = await phone(t), { menu } = await import('../src/play/time-trial.js'), styles = [];
  Object.assign(document, { getElementById: id => styles.find(e => e.id === id) ?? null, head: { append: e => styles.push(e) } });
  menu(g, [source], { at: list[1].key, store: { get: none, set: none }, start: () => true, hold: none, cursor: none, takes: none });
  assert.equal(ui.trial.trial.course.key, list[1].key); assert.equal(styles.length, 1); assert.ok(styles[0].textContent.includes('.trial-clock'));
  ui.trial.pause(); ui.halted.trial[2][1](); assert.equal(ui.trial, null);
});

// Under the deck at the start of the first race the ground alone gave the deck, 9 m up, and nobody came down from there.
// tools/check-trial-line.mjs looks at the whole way.
test('whoever is put back below a deck or on a bridge lands on the path', async t => {
  const { g, ui, rider, elements, show } = await phone(t);
  show(source); elements.find(e => e.html.endsWith('>Race</button>')).onclick();
  const s = ui.trial; s.frame(0); s.frame(3000); s.frame(3050);
  rider.t = { ...rider.t, ground: () => 18, surface: (x, y, z) => z >= 18 ? 18 : 9.4 };
  Object.assign(s.trial, { along: 406, safe: 406, index: s.trial.course.gates.findIndex(q => q.m > 406) });
  s.trial.back(false); s.pause(); ui.halted.trial[2][1]();
  assert.equal(rider.z, 9.4); assert.equal(rider.good[3], 9.4);
  const full = list.at(-1), z = m => full.place(full.gate(m)).z;
  assert.deepEqual([z(300), z(333), z(487), z(521), z(540), z(14758), z(14807)], [undefined, 9.3, 9.3, 9.3, undefined, 3.4, 3.4]);
});

test('Next race keeps the scooter through four finishes and the full ride, then stops', async t => {
  const { g, ui, state, before, rider, elements, show, data } = await phone(t);
  ui.on = { state, map: none }; ui.panel = none;
  const line = source.stops.map((_, i) => [15 * i, 0]);
  const stops = source.stops.map(([, name, width], i) => [i, name, width]);
  show({ ...source, line, stops, guides: [], forks: [] });
  elements.find(e => e.html.includes('radiogroup')).lastElementChild.children[1].onclick();
  elements.find(e => e.html.endsWith('>Race</button>')).onclick();
  for (const [i, course] of list.entries()) {
    assert.equal(ui.trial.trial.course.key, course.key);
    assert.equal(g.garage.now, 'scooter');
    for (let frame = 0; frame < 600 && ui.trial; frame++) ui.trial.frame(frame * 1000 / 30);
    assert.equal(ui.trial, null); assert.deepEqual(state, before); assert.equal(g.scene.children.length, 0);
    assert.equal(g.garage.now, 'scooter'); assert.ok(rider.x >= course.finish.x - .01, 'you stay at the finish');
    const best = data.get('trial.here.' + course.key + '.scooter');
    assert.equal(best.vehicle, 'scooter');
    assert.equal(best.splits.length, i === 4 ? 4 : 1);
    elements.length = 0;
    ui.p.trialResult();
    const next = elements.find(e => e.html.endsWith('>Next race</button>'));
    if (i === 4) assert.equal(next, undefined);
    else next.onclick();
  }
});

test('a race tops out at 45, and at 100 with boost, on the bike and on the scooter, whatever your own mode is', async () => {
  Object.assign(globalThis, { innerWidth: 735, innerHeight: 345, matchMedia: () => ({ matches: false }), addEventListener() {} });
  const { hold } = await import('../src/play/input.js');
  for (const vehicle of ['bike', 'scooter']) for (const own of [30, 45]) for (const [fast, want] of [[false, null], [true, null], [false, 1]]) {
    const game = setup(), { rider } = game; game.state.mode = own; const restore = prepare(game, vehicle);
    let top = 0;
    // With a key, with boost, and with a thumb or trigger pushed all the way.
    for (let i = 0; i < 120 * 90; i++) { roll(rider, 1 / 120, { go: 1, turn: 0, fast, want }, hold); top = Math.max(top, rider.v * 3.6); }
    const limit = fast ? 100 : 45;
    assert.ok(top > limit - 4 && top < limit + .5, `${vehicle}${fast ? ' with boost' : ''}, ${want ? 'thumb' : 'key'}: ${top.toFixed(1)} km/h`);
    restore(); assert.equal(game.state.mode, own);
  }
});

test('a time on one vehicle never lands in the list of the other', () => {
  const data = new Map(), store = { get: k => data.get(k), set: (k, v) => data.set(k, v) }, board = records(store, 'here'), course = list[0];
  const times = () => ['bike', 'scooter'].map(v => board.best(course, v)?.ms ?? null);
  const finish = (vehicle, ms) => { const t = new Trial(course); t.index = course.gates.length; t.ms = ms; return board.finish(t, { vehicle, device: 'laptop', inputs: ['keyboard'], version: 'Test' }); };
  finish('bike', 100); assert.deepEqual(times(), [100, null]);
  assert.equal(finish('scooter', 500).previous, null); assert.deepEqual(times(), [100, 500]);
  assert.equal(finish('scooter', 600).best.ms, 500); assert.equal(finish('scooter', 400).previous.ms, 500);
  assert.deepEqual(times(), [100, 400]);
});

test('every race is in Mode 45 from the countdown to the result, and your own mode comes back', async t => {
  const { g, ui, state, before, elements, show, data } = await phone(t);
  ui.on = { state, map: none }; ui.panel = none;
  const small = { ...source, id: 'short', version: 1, stops: [[0, 'Start', 4], [1, 'Finish', 4]], line: [[0, 0], [15, 0]], forks: [], guides: [] };
  for (const own of [30, 45]) {
    elements.length = 0; data.clear(); state.mode = own; show(small);
    assert.ok(!elements.some(e => /\bMode\b/.test(e.html)), 'no speed to choose');
    elements.find(e => e.html.endsWith('>Race</button>')).onclick();
    assert.equal(state.mode, 45);
    for (let frame = 0; frame < 600 && ui.trial; frame++) ui.trial.frame(frame * 1000 / 30);
    assert.equal(ui.trial, null); assert.equal(state.mode, own);
    assert.deepEqual([...data.keys()].filter(k => k.startsWith('trial.')), ['trial.here.short.1.1.bike']);
    elements.length = 0; ui.p.trialResult();
    assert.ok(elements.some(e => e.html.includes('E-bike · Test')));
    elements.find(e => e.html.endsWith('>Again</button>')).onclick();
    assert.equal(state.mode, 45); ui.trial.pause(); ui.halted.trial[2][1]();
    assert.equal(state.mode, own);
  }
  Object.assign(state, before);
});

test('the guide and standing starts can clear posts without moving a gate or changing a split', () => {
  const plain = courses({ ...source, guides: [] });
  for (const [i, course] of list.entries()) {
    assert.deepEqual(course.gates, plain[i].gates);
    assert.equal(course.metres, plain[i].metres);
  }
  const course = list.at(-1);
  let end = -Infinity;
  for (const [m, right, half = 4] of source.guides) {
    assert.ok(m - half - 9 >= end);
    end = m + half + 9;
    const g = course.gate(m), p = course.place(g);
    assert.equal(course.offset(m), right);
    assert.ok(Math.abs((p.x - g.x) * g.dx + (p.y - g.y) * g.dy) < 1e-9);
    assert.ok(Math.abs((p.x - g.x) * g.dy - (p.y - g.y) * g.dx - right) < 1e-9);
    assert.ok(Math.abs(right) < .6 * course.radius(m));
    assert.equal(course.offset(end), plain.at(-1).offset(end));
    assert.deepEqual(course.place(course.gate(end)), course.gate(end));
  }
  // The first sign and lamp are on opposite sides of the same bike path.
  const start = course.place(course.start), old = course.place(course.gate(0));
  for (const [x, y, r] of [[287.78, 292.8, .045], [290.6, 293.28, .13]]) {
    const lateral = (x - old.x) * old.dy - (y - old.y) * old.dx;
    assert.ok((x - start.x) * start.dx + (y - start.y) * start.dy < -2);
    assert.ok(Math.abs(lateral) > r + .36);
  }
});

// The ribbon joins samples at whole metres. Check both sides of the bollard gap,
// the deck columns, the bench end and the trunk against those drawn segments.
test('the first race gives the blue line 60 cm of clearance at the four slow spots', () => {
  const c = list[0];
  const guide = m => {
    const g = c.gate(m), d = c.offset(m);
    return [g.x + g.dy * d, g.y - g.dx * d];
  };
  for (const [at, x, y, radius] of [
    [179, 414.4375, 400.55, .06], [180, 415.875, 400.1, .06],
    [368, 458.08, 542.358, Math.SQRT2 * .4], [377, 449.866, 546.037, Math.SQRT2 * .4],
    [515, 322.37, 599.429, .425], [2103, -812.2, 988.68, .13],
  ]) {
    const drawn = m => { const p = c.drawn(m); return [p.x, p.y]; };
    for (const line of [guide, drawn]) for (let m = at - 4; m < at + 4; m++) {
      const [a, b] = line(m), [u, v] = line(m + 1), dx = u - a, dy = v - b;
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
      assert.ok(Math.hypot(x - a - dx * t, y - b - dy * t) >= radius + .6, 'at ' + m + ' m');
    }
  }
});

// Where the line of the four legs once led against something, or past it closer than a rider can steer.
// tools/check-trial-line.mjs found them and measures the whole way: run it after a change to the line or the map.
test('the line of every leg keeps 70 cm from the trees, walls and benches beside it', async () => {
  const { ROOM, spots } = await import('../tools/check-trial-line.mjs'), full = list.at(-1);
  const guide = m => { const g = full.gate(m), d = full.offset(m); return [g.x + g.dy * d, g.y - g.dx * d]; };
  const drawn = m => { const p = full.drawn(m); return [p.x, p.y]; };
  for (const [at, x, y, radius = 0] of [
    [198, 427.09, 415.51], [657, 201.77, 601.3], [684, 178.25, 588.03],
    [4616, 200.84, 1692.22, .435], [4842, -11.08, 1688.76, .49], [5062, -203.06, 1795.46, .455], [5449, -503.52, 1987.26, .475],
    [5584, -632.34, 2023.42, .18], [5590, -637.86, 2025.98, .145], [5596, -643.3, 2028.44, .14], [5620, -664.3, 2038.52, .26], [5639, -681.08, 2046.52, .185],
    [10418, -2234.3, 1232.3, .345], [13743, -755.88, -1252.1, .12], [14274, -406.46, -1543.16, .1], [15289, 295.62, -1273.18, .155],
    [19070, -388.59, -1836.48], [19070, -386.15, -1836.58], [19070, -388.61, -1837.02], [19070, -386.17, -1837.12], [20685, -1399.57, -1196.63],
  ]) for (const line of [guide, drawn]) for (let m = at - 8; m < at + 8; m++) {
    const [a, b] = line(m), [u, v] = line(m + 1), dx = u - a, dy = v - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
    assert.ok(Math.hypot(x - a - dx * t, y - b - dy * t) - radius >= ROOM, 'at ' + m + ' m');
  }
  // One thing beside the way is one spot, told by its narrowest point. A known gap between posts has its own limit.
  const row = (m, guide, painted = 1) => ({ m, guide, painted, thing: 'at ' + m });
  assert.deepEqual(spots([row(1, .9), row(5, .6), row(6, 1, .2), row(7, .65), row(20, .69)]).map(s => [s.thing, s.guide, s.painted]), [['at 6', .6, .2], ['at 20', .69, 1]]);
  assert.equal(spots([row(5, .6), row(7, .59)], [[4, 8, .6]]).length, 1);
});

// Where the blue line once ran on the curb beside the bike lane and disappeared in it. Its room there, in metres to the
// right of the route: from the yellow dashes or the middle of the way to the curb, and on the third race from the curb to
// the planted strip. tools/check-trial-line.mjs measures the whole way.
test('the blue line keeps to its half of the bike lane, clear of the curb', () => {
  const full = list.at(-1);
  for (const [m, from, to] of [
    [14, -.8, .65], [17, -.45, 1.05], [55, -.85, .3], [56, -.85, .1], [57, -.8, 0], [59, -.55, .4], [64, .1, 1.6],
    [93, -.75, .9], [98, -.75, .9], [103, -.9, .8], [108, -1.1, .8], [113, -1.25, .7], [118, -1.4, .7], [122, -1.35, .6],
    [128, -1.95, -1], [130, -2.2, -1.1], [132, -2.1, -.7], [2180, -.2, 1.1], [2186, -.3, 1], [2191, -.3, 1],
    [2294, -.3, 1.1], [2300, -.4, .9], [2306, -.4, 1], [2311, -.4, 1], [11652, 1.1, 2.7], [11656, 1.3, 2.7], [11660, 1, 2.6],
    // Beside the yellow dashes in the middle of the way. On them the line would leave a gap over hundreds of metres.
    [11501, 1.55, 2.8], [12150, .95, 2], [14435, .85, 1.7], [17700, .95, 1.9], [20500, .85, 1.8],
  ]) {
    const g = full.gate(m), p = full.drawn(m), right = (p.x - g.x) * g.dy - (p.y - g.y) * g.dx;
    assert.ok(right - .235 > from && right + .235 < to, 'at ' + m + ' m: ' + right.toFixed(2));
  }
});

test('the blue line leans with the ground, climbs a curb in time and only avoids an arrow that it would touch', async t => {
  const { band } = await import('../src/play/trial-signs.js'), { markings } = await import('../src/city/markings.js');
  const ground = f => ({ surface: f }), city = { man: { grid: [0, 0], tile: 400 }, tiles: new Map() };
  const slope = band(city, ground((x, y) => 2 + .1 * y), straight, 40, 2);
  assert.ok(Math.abs(slope.tilt + .1) < 1e-9 && Math.abs(slope.z - 2.03 - .1 * slope.y) < 1e-9);
  // A sidewalk from 40 m on. The stone in front of it is drawn as high, so the line is up there a metre before.
  const step = ground(x => x < 40 ? 2 : 2.15);
  assert.deepEqual([38, 39.2, 41].map(m => +band(city, step, straight, m, 2).z.toFixed(2)), [2.03, 2.18, 2.18]);
  const edge = band(city, ground((x, y) => y < straight.drawn(40).y - .1 ? 2.15 : 2), straight, 40, 2);
  assert.deepEqual([edge.tilt, +edge.z.toFixed(2)], [0, 2.18], 'flat on top where it crosses a curb at an angle');
  // An arrow for cars, 2 m beside the line at 55 m, leaves it whole. On the line it leaves a gap.
  for (const [beside, whole] of [[2.5, true], [0, false]]) {
    const { g, road, run, points } = await drawing(t, straight), y = 200 + straight.drawn(55).y - beside;
    g.city.man.grid = [0, -200];
    const paint = markings({ markn: [2], markk: [9], mark: [53, y, 57, y].map(n => n * 50) }, () => 2, none);
    g.city.tiles.set('0_0', { group: { userData: { ground: { drawing: paint } } } });
    g.rider.x = run.along = 35; road.update(run);
    const drawn = points();
    assert.equal(drawn.some(p => Math.abs(p.x - 56) < .6), whole);
    road.close();
  }
});

test('the blue line keeps its points while you ride and works them out again when new ground comes', async t => {
  const { g, road, run, points } = await drawing(t, straight), { surface } = g.terrain; let asked = 0, up = 0;
  g.terrain.surface = (x, y, z) => { asked++; return surface.call(g.terrain, x, y, z) + up; };
  const ride = m => { asked = 0; g.rider.x = run.along = m; road.update(run); return asked; }, top = () => Math.max(...points().map(p => p.z));
  const all = ride(40); ride(43); const few = ride(46);
  assert.ok(few < all / 4, few + ' of ' + all);
  up = .2; const low = top(); ride(49); assert.ok(top() < low + .3);
  for (const news of [() => g.city.floors++, () => g.terrain.built.push([0, 0, 1, 1]), () => g.terrain.floors.push({})]) { news(); assert.ok(ride(run.along + 3) > all / 2); }
  assert.ok(Math.abs(top() - low - .2) < .02);
});

test('the blue line fades from where the rider is in every picture, also between two redraws and at a bend', async t => {
  const bend = track([[0, 0], [60, 0], [60, 80]]), { g, road, run, geometry, points } = await drawing(t, bend), { ShaderLib } = await import('three');
  const shader = { uniforms: {}, vertexShader: ShaderLib.basic.vertexShader, fragmentShader: ShaderLib.basic.fragmentShader };
  g.scene.children[0].material.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /vPlace = vec3/); assert.match(shader.fragmentShader, /smoothstep\(6\.0, 12\.0, distance\(vPlace\.xy, uPlace\)\)/);
  for (let m = 30; m < 90; m += .23) {
    const p = bend.drawn(Math.floor(m)), q = bend.drawn(Math.floor(m) + 1), u = m % 1;
    g.rider.x = p.x + (q.x - p.x) * u; g.rider.y = p.y + (q.y - p.y) * u;
    run.index = bend.gates.findIndex(b => b.m > m - 3); run.along = run.edge(g.rider.x, g.rider.y).m; run.margin = 50; road.update(run);
    const at = shader.uniforms.uPlace.value; assert.deepEqual([at.x, at.y], [g.rider.x, g.rider.y]);
    // The cut end stays within the 6 m where nothing shows, and the start squares and signs never fade.
    const line = points().filter((_, i) => geometry.attributes.fading.getX(i));
    assert.ok(Math.min(...line.map(p => Math.hypot(p.x - at.x, p.y - at.y))) < 5, 'at ' + m.toFixed(1) + ' m');
  }
  run.along = 0; run.index = 1; g.rider.x = g.rider.y = 0; road.update(run);
  assert.ok(points().some((_, i) => !geometry.attributes.fading.getX(i)));
});

// At 179 m the way turns through a row of posts, with 1.5 m from one to the next. A rider can't take the corner of the
// mapped way there, so the painted line swings out first. Its bend can be ridden at about 17 km/h.
test('the blue line swings out before the row of posts on the first race and passes between two of them', () => {
  const c = list[0], posts = [[414.44, 400.55], [415.88, 400.1], [417.31, 399.65], [418.75, 399.2]], at = m => { const p = c.drawn(m); return [p.x, p.y]; };
  for (let m = 168; m < 192; m++) {
    const [a, b, d] = [m - 1, m, m + 1].map(at), u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]];
    const turn = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
    assert.ok((Math.hypot(...u) + Math.hypot(...v)) / 2 / Math.max(turn, 1e-6) > 5, 'tighter than 5 m at ' + m + ' m');
    for (const [x, y] of posts) {
      const t = Math.max(0, Math.min(1, ((x - b[0]) * v[0] + (y - b[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2)));
      assert.ok(Math.hypot(x - b[0] - v[0] * t, y - b[1] - v[1] * t) > .6 + .06, 'post at ' + m + ' m');
    }
  }
});

test('the next sign stays beyond the start and fades from 20 to 15 m in the rider view', async t => {
  const c = track([[0, 0], [240, 0]]);
  c.arch = { ...c.gate(13), width: 7 }; c.turns = [{ m: 100, side: 1 }];
  const { g, road, run, geometry, points } = await drawing(t, c);
  const alpha = (m, x = m) => {
    run.along = m; g.rider.x = x; g.rider.y = -4;
    road.update(run);
    const i = points().findIndex(p => p.z > 3);
    return i < 0 ? 0 : geometry.attributes.color.getW(i);
  };
  assert.equal(alpha(13), 0); assert.equal(alpha(13.1, 12.9), 0);
  assert.equal(alpha(13.1, 13), 1);
  assert.equal(alpha(83), 1); assert.equal(alpha(85.5), .5);
  assert.ok(alpha(87.9) > 0); assert.equal(alpha(88), 0); assert.equal(alpha(98), 0);
  road.close();
});

test('the ribbon centres between yellow and white, breaks at a lone white edge and ignores paint overhead', async t => {
  const { markings } = await import('../src/city/markings.js');
  const { g, road, run, points } = await drawing(t, straight);
  g.city.man.grid = [0, -200];
  const paint = markings({ markn: [2, 2, 2, 2], markk: [2, 0, 0, 16], mark: [
    45, 200.6, 65, 200.6, 45, 199.1, 65, 199.1, 73, 199.1, 80, 199.1, 90, 199.1, 100, 199.1,
  ].map(x => x * 50) }, () => 2, () => 12);
  g.city.tiles.set('0_0', { group: { userData: { ground: { drawing: paint } } } });
  g.rider.x = run.along = 35; road.update(run);
  const drawn = points(), lane = drawn.filter(p => p.x > 47 && p.x < 63);
  assert.ok(lane.length && lane.every(p => Math.abs(p.y + .15) <= .351));
  assert.ok(drawn.every(p => p.x < 72.65 || p.x > 80.35));
  assert.ok(drawn.some(p => p.x > 92 && p.x < 98));
  road.close();
});

test('the arch check finds a post at the rider, a trunk at either foot and a wall across the view', async () => {
  const { inspect } = await import('../tools/check-trial-arches.mjs');
  const arch = { x: 40, y: 0, dx: 1, dy: 0, z: 2, width: 7 }, eye = { x: 0, y: 0, z: 2 };
  const pole = { kind: 'pole', ax: 1, ay: 1, bot: 2, top: 8, r: .1 };
  const wall = { kind: 'wall', ax: 20, ay: -20, bx: 20, by: 20, bot: 0, top: 8 };
  assert.deepEqual(inspect(arch, eye, [pole]), ['pole beside rider']);
  for (const ay of [-5, 5]) assert.deepEqual(inspect(arch, eye, [{ ...pole, kind: 'trunk', ax: 40, ay }]), ['trunk at foot']);
  assert.deepEqual(inspect(arch, eye, [wall]), ['wall in view']);
  const crown = { kind: 'crown', ax: 43, ay: 0, bot: 6, top: 15, r: 3.5 };
  assert.deepEqual(inspect(arch, eye, [crown]), ['crown in view']);
  assert.deepEqual(inspect(arch, eye, [{ ...crown, bot: 10 }]), []);
  assert.deepEqual(inspect(arch, eye, [{ ...wall, top: 3 }, { ...wall, bot: 7 }, { ...pole, ax: 42 }]), []);
});
