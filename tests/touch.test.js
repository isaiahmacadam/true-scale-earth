// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whatever a key does, a finger can do too, and the thumb stick behaves the same wherever it lands. tools/check-touch.mjs plays it for real.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const listeners = {}, W = 735, H = 345; Object.assign(globalThis, { matchMedia: () => ({ matches: true }), innerWidth: W, innerHeight: H, addEventListener(n, f) { listeners[n] ||= f; }, document: { body: { classList: { toggle() {} } }, documentElement: { style: { setProperty() {} } } } });
const { area, at, measure, title } = await import('../src/ui/screen.js'), { Input, push, hold, stride } = await import('../src/play/input.js');
title(false); const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), { need, ways } = JSON.parse(src('tools/touch.json'));
const pad = () => { const l = {}, i = new Input({ addEventListener: (n, f) => { l[n] = f; }, setPointerCapture() {} }, {}); return { i, go: (n, x, y, id = 1) => l[n]({ changedTouches: [{ identifier: id, clientX: x, clientY: y }] }) }; };
const push2 = (from, to, walk = false) => { const { i, go } = pad(); go('touchstart', ...from); go('touchmove', ...to); return i.read(.016, walk, false); };

test('every key has a touch way, and its button is one that the finger check looks for', () => {
  const keys = new Set(['src/main.js', 'src/settings.js', ...readdirSync(new URL('../src/play/', import.meta.url)).map((f) => `src/play/${f}`)].flatMap((f) => src(f).match(/'(Key[A-Z]|Digit\d|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Space|Tab|Enter|Escape|Backspace|Page(Up|Down)|F\d+)'/g) || []).map((k) => k.slice(1, -1)));
  assert.ok(keys.size > 20); assert.deepEqual([...keys].filter((k) => !ways[k]?.length), [], 'add these keys to tools/touch.json, and a way to do the same with a finger');
  const known = new Set(Object.values(need).flat()); for (const [k, w] of Object.entries(ways)) for (const q of w) if (/^[.[]/.test(q)) assert.ok(known.has(q), `${k}: ${q} is not checked anywhere`);
});
test('the stick rides, brakes and steers, finely near the middle', () => { assert.equal(push2([150, 200], [150, 130]).go, 1); assert.equal(push2([150, 200], [150, 270]).go, -1); assert.equal(push2([150, 200], [220, 200]).turn, 1); const fine = push2([150, 200], [178, 200]).turn; assert.ok(fine > .15 && fine < .4, `${fine}`); assert.equal(push2([150, 200], [153, 203]).go, 0); });
test('a thumb that lands at an edge still reaches everything', () => { assert.equal(push2([150, H - 28], [150, H - 3]).go, -1); const l = push2([44, 200], [2, 200]); assert.equal(l.turn, -1); assert.equal(l.sharp, 1); });
test('past the ring is a sharp turn, at the ring is not', () => { assert.equal(push2([150, 200], [210, 200]).sharp, 0); assert.equal(push2([150, 200], [230, 200]).sharp, 1); });
test('the stick comes along, so that turning back takes effect at once', () => { const { i, go } = pad(); go('touchstart', 150, 200); go('touchmove', 400, 200); go('touchmove', 260, 200); assert.ok(i.read().turn < 0); });
test('boost alone rides, but never against the brake', () => { const { i, go } = pad(); i.boost = true; assert.equal(i.read().go, 1); go('touchstart', 150, 200); go('touchmove', 150, 270); assert.equal(i.read().go, -1); });
test('the throttle lever stays, holds in the air and brakes at the bottom on the water', () => { assert.equal(push(0, { up: false }), -1); assert.equal(push(.1, { up: false }), 0); assert.equal(push(1, { up: false }), 1); assert.equal(push(.5, { up: true, gas: .5 }), 0); assert.ok(push(.9, { up: true, gas: .5 }) === 1 && push(.1, { up: true, gas: .5 }) === -1); const { i } = pad(); i.lever = .7; i.read(.016, false, { up: true, gas: .7 }); assert.equal(i.lever, .7); i.keys.add('KeyW'); i.read(.016, false, { up: true, gas: .7 }); assert.equal(i.lever, null); });
test('an upright phone turns the game, and fingers with it', () => { globalThis.innerWidth = 393; globalThis.innerHeight = 700; measure(); assert.deepEqual([area.w, area.h, area.turned], [700, 393, true]); assert.deepEqual(at({ clientX: 393, clientY: 0 }), [0, 0]); assert.deepEqual(at({ clientX: 0, clientY: 700 }), [700, 393]); globalThis.innerWidth = W; globalThis.innerHeight = H; measure(); });
test('the further the thumb, the faster: walk, run, sprint past the ring, and any speed on wheels', () => {
  const on = (d) => push2([150, 300], [150, 300 - d], true).pace; assert.ok(on(14) > 0 && on(14) < 4); assert.ok(on(34) >= 5 && on(34) <= 8, `${on(34)}`); assert.ok(on(56) > 16 && on(56) <= 18.01, `${on(56)}`); assert.ok(on(94) > 30, `${on(94)}`); let was = -1; for (let f = 0; f <= 1.7; f += .02) { const v = stride(f); assert.ok(v >= was - 1e-9 && v - was < 2.6 || was < 0, `${f}`); was = v; }
  const ride = (d, v) => { const i = push2([150, 300], [150, 300 - d]); hold(i, v, 30); return i; }; assert.ok(ride(28, 0).go > .9); assert.ok(ride(28, 7).go < 0, 'a thumb that comes back slows down'); assert.ok(ride(56, 7).go > .9); assert.equal(ride(3, 0).go, 0);
  const side = push2([150, 200], [150 + 45, 200 - 45]); assert.equal(side.want, 1, 'steering costs no speed'); assert.ok(side.turn > .4);
});
test('every finger by itself: one steers while another looks around, and a finger the browser forgets is let go', () => {
  const { i, go } = pad(), seen = []; i.on.look = (dx) => seen.push(dx); go('touchstart', 150, 200, 1); go('touchmove', 150, 150, 1); go('touchstart', 600, 200, 2); go('touchmove', 640, 200, 2); assert.equal(seen.length, 1); assert.ok(i.read(.016, false, false).go === 1); go('touchmove', 190, 150, 1); assert.equal(seen.length, 1); assert.ok(i.read(.016, false, false).turn > .2);
  go('touchstart', 500, 100, 3); go('touchend', 640, 200, 2); assert.ok(i.stick && i.drag); go('touchend', 500, 100, 3); assert.ok(i.stick && !i.drag); go('touchend', 190, 150, 1); assert.equal(i.stick, null);
  go('touchstart', 150, 200, 4); listeners.touchstart({ touches: [{ identifier: 5 }], changedTouches: [] }); assert.equal(i.stick, null);
});
test('a thumb rolls the plane gently near the middle and all the way at the edge', () => {
  const at = (d, up = true) => { const { i, go } = pad(); go('touchstart', 150, 200); go('touchmove', 150 + d, 200); return i.read(.016, false, { up, gas: .5 }).turn; };
  assert.ok(at(14) < .07, `${at(14)}`); assert.ok(at(28) > .1 && at(28) < .3, `${at(28)}`); assert.equal(at(56), 1); assert.equal(at(-56), -1); let was = 0; for (let d = 0; d <= 60; d += 2) { assert.ok(at(d) >= was - 1e-9); was = at(d); } assert.ok(at(28, false) > .4, 'on the water the rudder answers as before');
});
