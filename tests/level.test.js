// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whatever made the head look up or down, walking brings the view back to level by itself, and so does riding.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
globalThis.matchMedia = () => ({ matches: false }); const listeners = {}; globalThis.addEventListener = (n, f) => { (listeners[n] ||= []).push(f); }; Object.assign(globalThis, { innerWidth: 735, innerHeight: 345, document: { body: { classList: { toggle() {} } }, documentElement: { style: { setProperty() {} } } } });
const { Head } = await import('../src/play/camera.js'), { Input } = await import('../src/play/input.js'), DEG = 180 / Math.PI;
function walker(o) {
  const c = { fov: 64, position: { set() {} }, rotation: { set(x) { this.x = x; } }, updateProjectionMatrix() {} }, r = { a: 0, x: 0, y: 0, z: 0, v: 0, walk: true, steer: 0, lean: 0, pitch: 0, bump: 0, spec: { wheelbase: 1.12 }, t: { surface: () => 0 }, ...o }, h = new Head(c); h.reset(0); let was = null, jerk = 0;
  const go = (s, v = 0, more = {}) => { for (let t = 0; t < s; t += 1 / 60) { r.v = v; r.x += v / 60; more.each?.(); h.update(1 / 60, r, { base: 64, glance: more.glance, dragging: more.dragging }); const now = c.rotation.x * DEG; if (was !== null) jerk = Math.max(jerk, Math.abs(now - was)); was = now; } return was; }; return { h, r, go, jerk: () => jerk, fresh() { was = null; jerk = 0; } };
}
const LOOKS = {
  'a finger that dragged up': (w) => w.go(.5, 0, { dragging: true, each: () => w.h.look(0, -.02, w.r) }), 'a finger that dragged down': (w) => w.go(.5, 0, { dragging: true, each: () => w.h.look(0, .02, w.r) }), 'a finger that dragged while walking': (w) => w.go(.5, 1.6, { dragging: true, each: () => w.h.look(.01, -.02, w.r) }),
  'the right stick': (w) => w.go(.6, 0, { each: () => w.h.look(.01, -.015, w.r) }), 'the up arrow': (w) => w.go(1.5, 0, { glance: [0, 1] }), 'the up arrow held for the top of a tower': (w) => w.go(6, 0, { glance: [0, 1] }), 'the down arrow': (w) => w.go(3, 0, { glance: [0, -1] }),
};
for (const [name, look] of Object.entries(LOOKS)) test(`walking levels the view after ${name}`, () => {
  const w = walker(); assert.ok(Math.abs(look(w)) > 5, 'it did look away'); w.fresh(); const end = w.go(5, 1.6); assert.ok(Math.abs(end) < .5, `${end.toFixed(1)} degrees`); assert.ok(w.jerk() < 1.6, `softly: ${w.jerk().toFixed(2)} degrees in one picture`);
});
test('standing still, a look with a finger stays where it is, and a finger that is still down keeps it while walking', () => { const w = walker(); LOOKS['a finger that dragged up'](w); const at = w.go(1); assert.ok(at > 20); assert.ok(Math.abs(w.go(20) - at) < 3); const up = w.go(4, 1.6, { dragging: true }); assert.ok(Math.abs(up - at) < 3); });
test('on wheels it levels too, after every way of looking', () => { for (const [name, look] of Object.entries(LOOKS)) { const w = walker({ walk: false }), was = w.go(1, 6); look(w); assert.ok(Math.abs(w.go(6, 6) - was) < .5, name); } });
test('only the head itself moves the eyes up and down, so that nothing can leave them there', () => { for (const f of readdirSync(new URL('../src/', import.meta.url), { recursive: true })) { if (!f.endsWith('.js') || f === 'play/camera.js') continue; const t = readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); for (const m of t.matchAll(/head\.(?:pitch|tip|rise)(?:To|V)?\s*[-+*]?=(?!=|\s*0\b)/g)) assert.fail(`${f}: ${t.slice(m.index, m.index + 60)}`); } });
test('a key whose release the computer keeps to itself does not stay down', () => {
  const i = new Input({ addEventListener() {} }, {}), tell = (n, code, more) => listeners[n].forEach((f) => f({ code, target: {}, preventDefault() {}, ...more })), up = () => i.read().glance[1];
  tell('keydown', 'ArrowUp'); assert.equal(up(), 1); tell('keyup', 'ArrowUp'); assert.equal(up(), 0); tell('keydown', 'ArrowUp'); tell('keydown', 'MetaLeft', { metaKey: true }); tell('keyup', 'MetaLeft'); assert.equal(up(), 0, 'Command on a Mac'); for (const n of ['blur', 'pagehide']) { tell('keydown', 'ArrowUp'); tell(n); assert.equal(up(), 0, n); }
});
