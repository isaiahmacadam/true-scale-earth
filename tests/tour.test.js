// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The slow journey past places near the start while nobody has pressed start yet, see src/intro/tour.js.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Tour, NEAR, FIRST } from '../src/intro/tour.js';

const place = (name, x, more) => ({ name, title: true, seconds: 6, day: 300, hour: 17, path: [{ at: [x, 0, 5], to: [x, 50, 5] }, { at: [x + 9, 0, 5], to: [x, 50, 5] }], ...more }), here = { x: 0, y: 0 };
const run = (t, s, ready = () => true) => { const seen = []; for (let i = 0; i < s * 20; i++) if (t.step(.05, ready)) seen.push(t.shot.name); return seen; };

test('it starts at the start, then goes from place to place and never shows one twice in a row', () => { const t = new Tour([place('a', 10), place('b', 90), place('c', 200)], here); assert.deepEqual(run(t, FIRST - .1), []); assert.equal(t.view, null); const seen = run(t, 120); assert.ok(seen.length > 6 && new Set(seen).size === 3); seen.forEach((n, i) => assert.notEqual(n, seen[i + 1])); });
test('a place that is far away or not meant for the title screen never comes up', () => { assert.equal(run(new Tour([place('far', NEAR + 50), place('hidden', 20, { title: false })], here), 60).length, 0); });
test('a place that is not there yet is left out, and shown later', () => { const t = new Tour([place('a', 10), place('b', 90)], here); let b = false; assert.ok(!run(t, 60, (x) => x < 50 || b).includes('b')); b = true; assert.ok(run(t, 60, () => true).includes('b')); });
test('with nothing ready the start stays, and it never goes dark', () => { const t = new Tour([place('a', 10)], here); for (let i = 0; i < 600; i++) { t.step(.05, () => false); assert.ok(!t.dark && !t.shot); } });
test('one place alone stays without going dark over and over', () => { const t = new Tour([place('a', 10)], here); assert.equal(run(t, 90).length, 1); });
test('for people who want no motion the camera stands still', () => { const t = new Tour([place('a', 10)], here, { still: true }); run(t, 8); const v = t.view; run(t, 3); assert.deepEqual(t.view, v); });
test('every city has places to show near its start, each with its own light', () => {
  for (const c of ['vancouver']) { const { shots } = JSON.parse(readFileSync(`cities/${c}/shots.json`)), [x, y] = JSON.parse(readFileSync(`public/data/${c}/city.json`)).spawn.xy, t = new Tour(shots, { x, y }); assert.ok(t.next.length >= 5, `${t.next.length} places`); for (const s of t.next) assert.ok((s.hours || s.hour !== undefined) && (s.day !== undefined || s.days), s.name); }
});
