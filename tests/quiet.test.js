// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { PerspectiveCamera } from 'three'; import { KEY, Quiet, breath } from '../src/play/quiet.js'; import { Head } from '../src/play/camera.js';
globalThis.matchMedia ||= () => ({ matches: false });
const make = () => { const seen = [], q = new Quiet((on) => seen.push(on)); return [q, seen]; }, still = { go: 0, turn: 0, stick: null };

test('taking in the view lasts until somebody moves', () => {
  const [q, seen] = make(), rider = { walk: true, v: 0 }; q.start(); for (let i = 0; i < 60 * 600; i++) q.step(1 / 60, still, rider);
  assert.equal(q.on, true); q.step(1 / 60, { ...still, go: 1 }, rider); assert.equal(q.on, false); assert.deepEqual(seen, [true, false]);
});
test('looking around does not end it, the same key does, and a step is not swallowed', () => {
  const [q] = make(); q.start(); assert.equal(q.key('ArrowLeft'), false); assert.equal(q.on, true); assert.equal(q.key(KEY), true); assert.equal(q.on, false);
  q.start(); assert.equal(q.key('KeyW'), false); assert.equal(q.on, false);
});
test('a bike that still rolls comes to rest softly', () => {
  const [q] = make(), r = { walk: false, v: 8 }; q.start(); q.step(1 / 60, still, r); assert.ok(r.v > 7.5); for (let i = 0; i < 300; i++) q.step(1 / 60, still, r); assert.ok(r.v < .01);
});
test('it breathes once, softly, and never again', () => {
  let most = 0, was = 0, ups = 0; for (let t = 0; t < 900; t += 1 / 60) { const v = breath(t); assert.ok(v >= 0 && v <= 1 && Math.abs(v - was) < .008, `${t} s: ${v}`); if (v > 0 && was === 0) ups++; most = Math.max(most, v); was = v; if (t > 13) assert.ok(v < 1e-9); }
  assert.ok(most > .999); assert.equal(ups, 1);
});
// the camera of somebody who stands still: how far it moves from where it began, and how far in one picture
const watch = (motion, leave = 1e9) => {
  const C = new PerspectiveCamera(64), head = new Head(C), [q] = make(), r = { walk: true, v: 0, x: 0, y: 0, z: 5, a: 1, lean: 0, pitch: 0, steer: 0, bump: 0, low: 0, spec: {}, t: { surface: () => 5, ground: () => 5 } }; head.motion = motion; head.reset(1);
  const now = () => [C.position.y, C.rotation.x, C.rotation.y, C.rotation.z], step = (i) => { q.step(1 / 60, { ...still, go: i === leave ? 1 : 0 }, r); head.update(1 / 60, r, { base: 64, air: q.air }); return now(); }, from = step(0); q.start(); let was = from, most = 0, jump = 0, end;
  for (let i = 1; i < 60 * 40; i++) { end = step(i); most = Math.max(most, end[1] - from[1]); jump = Math.max(jump, Math.abs(end[1] - was[1])); assert.equal(end[2], from[2]); assert.equal(end[3], from[3]); was = end; } return { most, jump, off: Math.abs(end[1] - from[1]) + Math.abs(end[0] - from[0]) };
};
test('the camera takes that breath gently and comes back to where it was, also when somebody walks off in the middle', () => {
  const a = watch('gentle'), b = watch('gentle', 60 * 6); for (const o of [a, b]) { assert.ok(o.most > .012 && o.most < .022, `${o.most}`); assert.ok(o.off < 1e-5, `${o.off}`); assert.ok(o.jump < .0008, `${o.jump}`); }
});
test('with a steady camera nothing moves', () => { const o = watch('off'); assert.equal(o.most, 0); assert.equal(o.off, 0); });
test('no word on the screen tells anybody to breathe', () => { for (const f of ['ui.js', 'style.css', 'touch.css']) assert.doesNotMatch(readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8'), /breath/i); });
