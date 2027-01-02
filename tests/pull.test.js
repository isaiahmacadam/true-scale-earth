// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Up and down turn the seaplane about its own wings, not towards the sky, with keys, a thumb and a controller.
import test from 'node:test';
import assert from 'node:assert/strict';
import { plane } from './bay.js';
import { frame } from '../src/play/contact.js';
import { Pad, B } from '../src/play/pad.js';

Object.assign(globalThis, { innerWidth: 735, innerHeight: 345, matchMedia: () => ({ matches: false }), addEventListener() {} });
const { Input } = await import('../src/play/input.js');
const DEG = Math.PI / 180, dt = 1 / 60, KINDS = ['keys', 'touch', 'pad'], dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
// where the plane is going
const way = (r) => { const s = r.fl.vz / r.v, c = Math.sqrt(1 - s * s); return [Math.cos(r.a) * c, Math.sin(r.a) * c, s]; };
function flight(kind, { v = 60, x = -900, y = 800, z = 700, a = 0 } = {}) {
  const r = plane(x, y, a, z), i = new Input({ addEventListener() {} }, {}), pad = i.pad = new Pad({ key() {}, look() {} });
  const g = { connected: true, index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  pad.find = () => g; r.v = v; r.fl.gas = .7;
  const step = () => { pad.frame(dt); r.update(dt, i.read(dt, false, r.fl)); assert.ok(!r.lost); };
  // up: 1 raises the nose, side: 1 banks to the right. A round stick can't go all the way to both at once
  const hold = (up, side = 0) => {
    i.keys.clear(); i.stick = null; g.axes[0] = g.axes[1] = 0;
    if (kind === 'pad') { g.axes[0] = side * .8; g.axes[1] = -up * (side ? .6 : 1); }
    else if (kind === 'keys') { if (up) i.keys.add(up > 0 ? 'ArrowUp' : 'ArrowDown'); if (side) i.keys.add(side > 0 ? 'KeyE' : 'KeyQ'); }
    else i.stick = { dx: side, dy: -up, far: Math.abs(up), side: 0, way: [0, 0] };
  };
  return { r, i, step, hold };
}

for (const kind of KINDS) test(`${kind}: up and down bend the way straight through the roof and the floor, in every bank`, () => {
  for (const angle of [0, 30, 60, 72]) for (const side of [-1, 1]) for (const up of [1, -1]) {
    const go = (pull) => { const t = flight(kind); t.r.lean = t.r.fl.bank = angle * side * DEG; const { U, R } = frame(t.r.a, 0, t.r.lean); t.hold(pull); for (let n = 0; n < 12; n++) t.step(); return { to: way(t.r), U, R }; };
    const pulled = go(up), left = go(0), d = pulled.to.map((x, i) => x - left.to[i]), roof = dot(d, pulled.U) * up, wing = dot(d, pulled.R), note = `${angle * side} degrees, ${up}: roof ${roof / DEG}, wing ${wing / DEG}`;
    assert.ok(roof > .5 * DEG, note); assert.ok(Math.abs(wing) < roof * .3, note);
  }
});

test('a pull tightens a banked turn, a push widens it, and it costs speed, the same to both sides', () => {
  for (const kind of KINDS) {
    const go = (up, side) => { const t = flight(kind); let turned = 0; for (let n = 0; n < 210; n++) { t.hold(n > 90 ? up : 0, side); const a = t.r.a; t.step(); if (n > 90) turned -= Math.atan2(Math.sin(t.r.a - a), Math.cos(t.r.a - a)) / DEG * side; } return { turned, v: t.r.v }; };
    const [push, none, pull] = [-1, 0, 1].map((up) => go(up, 1)), note = `${kind}: ${push.turned}, ${none.turned}, ${pull.turned}`;
    assert.ok(none.turned > (kind === 'pad' ? 5 : 15) && pull.turned > none.turned * 1.25 && push.turned < none.turned * .8, note); assert.ok(pull.v < none.v - (kind === 'pad' ? .5 : 1), `${kind}: ${pull.v} and ${none.v} m/s`);
    for (const up of [-1, 0, 1]) assert.ok(Math.abs(go(up, -1).turned - [push, none, pull][up + 1].turned) < 1e-6, `${kind}, ${up}: to the left as to the right`);
  }
});

test('hands off it still comes back to calm, level flight after a pull in a steep turn', () => {
  for (const kind of KINDS) {
    const t = flight(kind); for (let n = 0; n < 240; n++) { t.hold(1, 1); t.step(); }
    t.hold(0); for (let n = 0; n < 600; n++) t.step(); const z = t.r.z;
    for (let n = 0; n < 240; n++) t.step(); assert.ok(Math.abs(t.r.lean) < .01 && Math.abs(t.r.z - z) < 1 && !t.r.fl.stall && Math.abs(t.r.fl.yaw) < 1e-4, `${kind}: ${t.r.lean}, ${t.r.z - z} m, ${t.r.fl.yaw}`);
  }
});

test('the turn at the end of the map starts and ends without a jerk, whatever the nose and the bank are asked for', () => {
  const start = { v: 60, x: 1900, y: 0, z: 900 }, turning = (r, step) => { const a = r.a; step(); return Math.atan2(Math.sin(r.a - a), Math.cos(r.a - a)) / dt; };
  const calm = flight('keys', start); let at = 0; for (; !calm.r.fl.home; at++) calm.step();
  for (const keys of [[], ['KeyA'], ['KeyD'], ['KeyQ'], ['KeyE'], ['KeyA', 'KeyQ'], ['KeyD', 'KeyE']]) for (const nose of ['ArrowUp', 'ArrowDown']) {
    const { r, i, step } = flight('keys', start); let was = 0, ended = 0, most = 0;
    // held from half a second before it until well into it, and again from before its end until it is over
    for (let n = 0; n < 1800 && !(ended && n > ended + 90); n++) {
      const home = r.fl.home; i.keys.clear(); if (n > at - 30 && (n < at + 150 || n > at + 840)) for (const k of [...keys, nose]) i.keys.add(k);
      const now = turning(r, step); most = Math.max(most, Math.abs(now - was)); was = now; if (home && !r.fl.home) ended ||= n;
    }
    const note = `${keys.join(' and ')} ${nose}`; assert.ok(ended && r.x < 2600 && r.fl.up, `${note}: it comes back`); assert.ok(most < .04, `${note}: ${most} radians a second from one picture to the next`);
  }
});
