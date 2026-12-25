// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// "Invert flight controls": down climbs, with keys, a thumb and a controller. Looking around stays as it is, and so does the helicopter (tests/hover.test.js).
import test from 'node:test';
import assert from 'node:assert/strict';
Object.assign(globalThis, { innerWidth: 735, innerHeight: 345, document: { body: { classList: { toggle() {} } }, documentElement: { style: { setProperty() {} } } } }); const listeners = {}; globalThis.addEventListener = (n, f) => (listeners[n] ||= []).push(f); globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const pad = { connected: true, index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [pad] }, configurable: true });
const { Input } = await import('../src/play/input.js'), { Pad } = await import('../src/play/pad.js');
const press = (n, code) => listeners[n].forEach((f) => f({ code, target: {}, preventDefault() {} })), plane = { up: true };

test('inverted, down raises the nose and up lowers it, whatever is held in the hand', () => {
  const i = new Input({ addEventListener() {} }, {}); i.pad = new Pad({ key() {}, look() {}, used() {}, gone() {}, start() {}, menu: { read() {} } });
  const keys = (c) => { press('keydown', c); const p = i.read(.016, false, plane).pitch; press('keyup', c); return p; }, thumb = (dy) => { i.stick = { dx: 0, dy, far: 1, way: [0, 1], side: 0 }; const p = i.read(.016, false, plane).pitch; i.stick = null; return p; }, stick = (y) => { pad.axes[1] = y; i.pad.frame(.016); const p = i.read(.016, false, plane).pitch; pad.axes[1] = 0; i.pad.frame(.016); return p; };
  for (const flip of [false, true]) { i.flip = flip; const s = flip ? -1 : 1; assert.equal(keys('ArrowUp'), s); assert.equal(keys('ArrowDown'), -s); assert.ok(thumb(-1) * s > .8 && thumb(1) * s < -.8); assert.ok(stick(-1) * s > .8 && stick(1) * s < -.8); assert.equal(Math.abs(i.read(.016, false, plane).pitch), 0); }
  press('keydown', 'ArrowUp'); assert.equal(i.read().glance[1], 1, 'looking up stays looking up'); press('keyup', 'ArrowUp');
});
