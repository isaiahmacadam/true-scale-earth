// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as calendar from '../src/life/calendar.js';
import { capture, latest } from '../src/play/resume.js';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const main = read('src/main.js'), places = JSON.parse(read('public/places.json')), city = JSON.parse(read('cities/vancouver/city.json'));
// Exercise the same merge as the running game, including an old saved choice and a more recent ride.
function visit({ chosen = {}, phone = false, search = '', man = city, year = 2026, back } = {}) {
  const start = main.slice(main.indexOf('const place_ ='), main.indexOf(', { picked, ...even }'));
  const resume = main.match(/if \(back\?\.day\) state.day = back.day;/)[0] + main.match(/state.hour = back.hour.*?(?= put\(\))/)[0];
  return new Function('env', 'with (env) { ' + start + '; if (back) { ' + resume + ' } return state; }')({
    ...calendar, local: () => ({ year, month: 12, date: 21 }), matchMedia: () => ({ matches: false }),
    man, place: places[man.id], chosen, phone, location: { search }, back,
  });
}
test('a first ride begins on July 15 at 8:30 PM on a computer and a phone, even in a leap year', () => {
  for (const phone of [false, true]) for (const year of [2026, 2028]) {
    const s = visit({ phone, year });
    assert.deepEqual([s.day, s.hour, s.weather, s.wind, s.traffic, s.people, s.cycle, s.fastTime],
      [calendar.dayOfYear(year, 7, 15), 20.5, 'clear', 'calm', 'light', 'light', true, false]);
  }
});
test('old settings win, including the old speed only for a running clock', () => {
  for (const cycle of [false, true]) {
    const chosen = { when: 15, hour: 9.35, weather: 'fog', wind: 'auto', traffic: 'none', people: 'heavy', cycle };
    const s = visit({ chosen });
    for (const k in chosen) assert.equal(s[k], chosen[k]);
    assert.equal(s.day, 15); assert.equal(s.fastTime, cycle);
    assert.equal(visit({ chosen: { ...chosen, fastTime: !cycle } }).fastTime, !cycle);
  }
});
test('a winter link keeps daylight, and Victoria keeps its afternoon', () => {
  const w = visit({ search: '?day=15' });
  assert.equal(w.day, 15); assert.equal(w.hour, calendar.daylight(2026, 15, city.where).set - 1.6);
  const v = visit({ man: { id: 'victoria', where: { lat: 48.43, lon: -123.37, tz: city.where.tz } } });
  assert.equal(v.hour, 16.2);
});
test('one minute of play, fast time, stopped with either speed, and midnight on a leap year', () => {
  const s = visit();
  calendar.advanceClock(s, 60, 2026); assert.ok(Math.abs(s.hour - (20.5 + 1 / 60)) < 1e-10);
  s.fastTime = true; const before = s.hour; calendar.advanceClock(s, 60, 2026); assert.equal(s.hour, before + 1);
  s.cycle = false;
  for (const fastTime of [true, false]) { s.fastTime = fastTime; calendar.advanceClock(s, 60, 2026); assert.equal(s.hour, before + 1); }
  Object.assign(s, { cycle: true, day: 366, hour: 23.99 }); calendar.advanceClock(s, 36, 2028);
  assert.equal(s.day, 1); assert.ok(Math.abs(s.hour) < 1e-10);
});
test('a reload takes the running hour from the ride, without adding time away', () => {
  const s = visit(), chosen = { hour: s.hour, cycle: true, fastTime: false };
  calendar.advanceClock(s, 90, 2026);
  const ride = capture({ x: 252, y: 598, z: 4, a: 0, v: 0, walk: true, stalls: {} }, { now: 'walk' }, { hour: s.hour, day: s.day, weather: s.weather });
  const after = visit({ chosen, back: latest([ride], ride.when + 60000) });
  assert.equal(after.hour, 20.525); assert.equal(after.fastTime, false); assert.equal(after.cycle, true);
});
test('only active play counts, including a slow frame and a flying drone', () => {
  const state = visit(), game = {}, document = { hidden: false }, env = {
    state, game, document, ui: {}, playing: true, mapOpen: false, paused: false, photo: null, trees: {},
    now_: { year: 2026 }, advanceClock: calendar.advanceClock,
  };
  const step = main.slice(main.indexOf('  function step(dt)'), main.indexOf('    if (!paused) return live(dt)'));
  const run = new Function('env', 'with (env) { ' + step + ' } return step; }')(env);
  env.playing = false; run(60); env.playing = true;
  env.paused = true; run(60); let still = 16; env.photo = { live: true, as(f) { const own = state.hour; state.hour = still; f(); still = state.hour; state.hour = own; } }; run(60);
  game.drone = { flies: false }; run(60); assert.equal(state.hour, 20.5);
  assert.ok(Math.abs(still - 16 - 2 / 60) < 1e-10, 'the photo that plays has a clock of its own'); env.photo.live = false; run(60); assert.ok(Math.abs(still - 16 - 2 / 60) < 1e-10); env.photo.live = true;
  game.drone.flies = true; run(18); assert.equal(state.hour, 20.505);
  game.drone = env.photo = null; env.paused = false; env.mapOpen = true; run(60); env.mapOpen = false;
  document.hidden = true; run(600); document.hidden = false; run(.25);
  assert.ok(Math.abs(state.hour - 20.5 - 18.25 / 3600) < 1e-10);
});
test('the slow clock reuses the sun between small steps', async () => {
  const { Sky } = await import('../src/world/sky.js');
  const s = visit(), sky = Object.assign(Object.create(Sky.prototype), { on: city.where, year: 2026, day: s.day, hour: s.hour });
  let prev = sky.place().dir, steps = 0;
  for (let i = 0; i < 1800; i++) {
    calendar.advanceClock(s, 1 / 30, 2026); sky.hour = s.hour;
    const dir = sky.place().dir;
    if (dir !== prev) { assert.ok(prev.angleTo(dir) < .0003); steps++; prev = dir; }
  }
  assert.ok(steps > 0 && steps < 20);
});
