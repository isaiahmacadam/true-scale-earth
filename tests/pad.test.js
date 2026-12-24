// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A controller made of numbers: dead zones, speed by distance, the throttle, menus that hold it, and a page that refuses it.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
let list = []; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => list }, configurable: true });
const { Pad, B, DOES, NAMES, DEAD, stick, strut } = await import('../src/play/pad.js'), { ways, buttons } = JSON.parse(readFileSync(new URL('../tools/touch.json', import.meta.url)));
const make = (o = {}) => ({ connected: true, index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ...o });
const rig = () => { const g = make(), log = []; list = [g]; const pad = new Pad({ key: (c) => log.push(c), look: (x, y) => log.push([x, y]), used: () => log.push('used'), gone: () => log.push('gone'), start: () => log.push('start'), menu: { read: () => log.push('menu') } });
  return { g, pad, log, press: (b, v = 1) => { g.buttons[b] = { pressed: v > .5, value: v }; }, wish: (walk = false, plane = false) => { pad.frame(.016); const i = { go: 0, turn: 0, pitch: 0, pace: null, want: null, lever: .4, fast: false, hop: false, sharp: 0, rim: false }; pad.steer(i, walk, plane); return i; } }; };

test('every key has its button, and every button that stands for a key is named', () => {
  assert.deepEqual(Object.keys(ways).filter((k) => !buttons[k]), []); for (const [b, k] of Object.entries(DOES)) if (k !== 'Pad') assert.ok(buttons[k].startsWith(NAMES[b]), `${k} is ${NAMES[b]}, not ${buttons[k]}`);
});
test('a worn stick does nothing, and the rest of the way starts at nothing and gets to everything', () => {
  assert.deepEqual(stick(.1, -.09), [0, 0, 0]); assert.ok(stick(DEAD + .01, 0)[2] < .02); assert.equal(stick(.7, .7)[2], 1); assert.equal(stick(0, -.96)[2], 1);
  const { wish, pad, log } = rig(); list[0].axes = [.09, -.1, .08, .1]; const i = wish(); assert.deepEqual([i.go, i.turn], [0, 0]); assert.deepEqual(log, []); assert.equal(pad.using, false);
});
test('the further the left stick, the faster: on foot, on wheels, and the triggers do it too', () => {
  const { g, wish, press } = rig(), foot = (y) => { g.axes[1] = -y; return wish(true).pace; }; assert.ok(foot(.3) < 4); assert.equal(foot(.52), 6); assert.equal(foot(1), 18); let was = 0; for (let f = 0; f <= 1; f += .02) { assert.ok(strut(f) >= was); was = strut(f); }
  g.axes[1] = -.55; let i = wish(); assert.ok(i.want > .4 && i.want < .65, `${i.want}`); assert.equal(i.go, 1); g.axes = [1, -.1, 0, 0]; i = wish(); assert.equal(i.go, 0, 'to the side only steers'); assert.ok(i.turn > .9);
  g.axes[1] = 0; for (const [v, low, high] of [[.3, .2, .35], [.6, .55, .7], [1, 1, 1]]) { press(B.RT, v); i = wish(); assert.ok(i.go === 1 && i.want >= low && i.want <= high, `${v}: ${i.want}`); } press(B.RT, 0); press(B.LT); assert.equal(wish().go, -1); press(B.LT, 0); g.axes[0] = 0; press(B.RB); i = wish(); assert.ok(i.fast && i.go === 1);
});
test('in the plane the stick is gentle near the middle, up raises the nose, and the triggers take the throttle over', () => {
  const { g, wish, press } = rig(); g.axes = [.5, -1, 0, 0]; let i = wish(false, { up: true }); assert.ok(i.turn > .05 && i.turn < .25, `${i.turn}`); assert.ok(i.pitch > .7 && i.rim && i.lever === .4); g.axes = [1, 0, 0, 0]; assert.ok(wish(false, { up: true }).turn > .95); press(B.RT); i = wish(false, { up: true }); assert.equal(i.lever, null); assert.equal(i.go, 1);
});
test('in the helicopter the stick turns, and with LB held it banks and slides instead, as Q and E do', () => {
  const { g, wish, press } = rig(), heli = { up: true, heli: true }; g.axes = [.8, 0, 0, 0]; let i = wish(false, heli); assert.ok(i.turn > .3 && !i.side); press(B.LB); i = wish(false, heli); assert.equal(i.side, stick(.8, 0)[0]); assert.equal(i.turn, i.side, 'as Q and E, so that it does not turn'); assert.ok(!i.hard); g.axes = [-1, 0, 0, 0]; i = wish(false, heli); assert.ok(i.side < -.95 && i.hard);
});
test('a button counts once, not again after a menu that it closed, and not while something else has the controller', () => {
  const { pad, log, press, g } = rig(); press(B.X); pad.frame(.016); pad.frame(.016); assert.deepEqual(log, ['used', 'KeyR']); press(B.X, 0); pad.frame(.016); log.length = 0;
  press(B.A); g.axes[1] = -1; pad.frame(.016, true); assert.deepEqual(log, ['menu']); const i = { go: 0 }; pad.steer(i, true, false); assert.equal(i.go, 0); pad.frame(.016); assert.deepEqual(log, ['menu'], 'A pressed in the menu does not jump'); press(B.A, 0); pad.frame(.016); press(B.A); pad.frame(.016); assert.deepEqual(log, ['menu', 'Pad']); press(B.MENU); pad.frame(.016); assert.equal(log.at(-1), 'start');
});
test('no controller, one that leaves, one with an unknown layout, and a page that refuses it: said in words, never an error', () => {
  const { pad, log, press } = rig(); press(B.A); pad.frame(.016); assert.match(pad.state(), /Connected.*A/); list = []; pad.frame(.016); assert.equal(log.at(-1), 'gone'); assert.match(pad.state(), /press A/); list = [make({ mapping: '' })]; pad.frame(.016); assert.match(pad.state(), /Safari or Chrome/);
  const real = navigator.getGamepads; navigator.getGamepads = () => { throw new DOMException('no', 'SecurityError'); }; pad.frame(.016); assert.match(pad.state(), /keeps controllers away/); navigator.getGamepads = real;
});
test('vibration is soft, only for a controller in use that has it, and never with a steady camera', () => {
  const { g, pad, press } = rig(), felt = []; g.vibrationActuator = { playEffect: (k, o) => { felt.push(o); return Promise.reject(new Error('hidden')); } }; pad.frame(.016); pad.rumble(1); assert.equal(felt.length, 0); press(B.A); pad.frame(.016); pad.rumble(1); assert.ok(felt[0].strongMagnitude <= .45); pad.calm = true; pad.rumble(1); assert.equal(felt.length, 1); pad.calm = false; g.vibrationActuator = null; pad.rumble(1);
});
