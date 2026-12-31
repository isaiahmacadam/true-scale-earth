// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Where the races begin (play/trial-starts.js): the same places as in the races, there only when one is near, and who is asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { courses } from '../src/play/trial.js';
import { Starts, MARK } from '../src/play/trial-starts.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), list = JSON.parse(read('cities/vancouver/trial-starts.json')), legs = courses(JSON.parse(read('cities/vancouver/trials.json'))[0]).slice(0, -1);
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 12 }) }, { get: (o, k) => o[k] ?? (() => {}) });

function setup(t) {
  let made = 0; globalThis.document = { createElement: () => { made++; return { getContext: ink }; } }; t.after(() => { delete globalThis.document; });
  const said = [], rider = { x: 0, y: 0, v: 0, walk: false }, ui = { boards: null, trial: null, aboard(kind, text) { this.boards = kind; said.push(text); } }, now = { busy: false, warm: 0 };
  const game = { rider, ui, garage: { now: 'bike' }, state: { starts: true }, scene: new Scene(), city: { floors: 0, here: () => true }, terrain: { ground: () => 2, surface: () => 2, built: [], floors: [] }, U: { uNight: { value: 0 } } };
  const starts = new Starts(game, list, { busy: () => now.busy, warm: () => { now.warm++; } }), go = (s, back, side = 0) => { rider.x = s.x - back * s.dx + side * s.dy; rider.y = s.y - back * s.dy - side * s.dx; starts.update(.3); };
  return { game, rider, ui, starts, go, said, now, made: () => made };
}

test('every start in the list is where its race begins, with the same name, length and direction', () => {
  assert.equal(list.length, legs.length);
  for (const [i, c] of legs.entries()) {
    const s = list[i], p = c.place(c.start); assert.equal(s.key, c.key); assert.equal(s.to, c.title.split(' to ').at(-1)); assert.equal(s.km, (c.metres / 1000).toFixed(1));
    for (const [a, b] of [[s.x, p.x], [s.y, p.y], [s.dx, c.start.dx], [s.dy, c.start.dy]]) assert.ok(Math.abs(a - b) < .001, `${s.to}: ${a} and ${b}`);
  }
});
test('nothing is made before a start is near, and everything is gone again behind it or with the switch off', (t) => {
  const { game, starts, go, now, made } = setup(t), s = list[0]; go(s, 120); assert.equal(made(), 0); assert.equal(game.scene.children.length, 0);
  go(s, 60); assert.equal(made(), 2); assert.equal(game.scene.children.length, 1); assert.ok(starts.group.visible); assert.equal(starts.plate.visible, false);
  go(s, 5); assert.equal(made(), 2, 'made once'); assert.ok(starts.plate.visible); now.busy = true; go(s, 5); assert.equal(starts.group.visible, false); now.busy = false;
  game.state.starts = false; go(s, 5); assert.equal(game.scene.children.length, 0); game.state.starts = true; go(s, 5); go(s, 120); assert.equal(game.scene.children.length, 0);
});
test('whoever stops at the line on wheels is asked, and nobody else', (t) => {
  const { game, rider, ui, starts, go, said, now } = setup(t), s = list[1];
  go(s, 2); assert.ok(starts.invite(false)); assert.deepEqual(said, ['Race to English Bay']); starts.invite(false); assert.equal(now.warm, 1, 'the races are fetched once');
  const no = (why) => assert.equal(starts.invite(false), false, why); assert.equal(starts.invite(true), false, 'while nothing is on the screen');
  rider.v = 4; no('riding by'); rider.v = 0; rider.walk = true; no('on foot'); rider.walk = false; game.garage.now = 'motorboat'; no('in a boat'); game.garage.now = 'scooter'; assert.ok(starts.invite(false));
  now.busy = true; no('during something else'); now.busy = false; go(s, 9); no('too far before it'); go(s, 0, s.half + 6); no('too far beside it');
  // after a race somebody has to leave and come back
  ui.trial = {}; go(s, 2); ui.trial = null; go(s, 2); no('right after a race'); go(s, 40); go(s, 2); assert.ok(starts.invite(false));
});
test('V, the button and Y start the race only while it is offered, and otherwise do what they always do', () => {
  const main = read('src/main.js'), body = main.match(/ {2}(function go\(kind, asked\) \{[\s\S]*?\n {2}\}\n)/)[1].split('\n').slice(0, 3).join('\n') + "\n return 'as always'; }";
  const press = (boards, near, kind) => { const began = []; const r = new Function('paused', 'ui', 'forget', 'starts', 'timeTrial', 'kind', `${body}; return go(kind);`)(false, { boards, aboard() {} }, () => {}, { here: () => near }, (a, b, key) => { began.push(key); return Promise.resolve(); }, kind); return began[0] ?? r; };
  assert.equal(press('race', list[2]), list[2].key); assert.equal(press('race', list[2], 'race'), list[2].key); assert.equal(press('race', null), 'as always'); assert.equal(press('race', null, 'race'), undefined);
  assert.equal(press(null, list[2]), 'as always'); assert.equal(press('race', list[2], 'walk'), 'as always'); assert.equal(press('seaplane', null, 'seaplane'), 'as always');
  assert.match(main, /if \(pad\.using \|\| [^)]*\) && rider\.walk\) go\(undefined, true\);/, 'Y on a controller, where V is'); assert.match(read('src/ui/sheets.js'), /turn\('Race starts', 'starts'\)/); assert.ok(MARK.startsWith('M'));
});
