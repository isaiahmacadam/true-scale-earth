// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sound of the motorboat: an engine that follows the boat, softly.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Outboard, SOUNDS, blend, turns } from '../src/sound/outboard.js'; import { Mixer } from '../src/sound/mixer.js'; import { RATE, cook, rms } from '../src/sound/kitchen.js';

const { abs, hypot, max } = Math, own = {}, learn = { learn: (n, r) => { own[n] = r; } }; new Outboard(learn);
const listen = () => { const s = { beds: new Map(), learn() {}, asleep: () => false, bed(n, gain, o) { if (gain < .004) { this.beds.delete(n); return; } this.beds.set(n, { gain, ...o }); } }; return [s, new Outboard(s)]; };
const boat = (v, gas) => ({ v, fl: { gas, slam: 0 } }), run = (o, s, p) => { for (let t = 0; t < s; t += 1 / 30) o.update(1 / 30, p, false); }, loud = (s) => hypot(...SOUNDS.slice(0, 3).map((n) => s.beds.get(n)?.gain || 0));

test('all of it is heard without a word in the address', () => { const m = new Mixer(); new Outboard(m); for (const n of SOUNDS) assert.ok(m.recipe(n)?.loop && m.recipe(n).bus === 'ride', n); });
test('its loops close without a click and are soft', () => {
  for (const n of SOUNDS) { const d = cook(n, own[n]); let step = 0; for (let i = 1; i < d.length; i++) step = max(step, abs(d[i] - d[i - 1])); assert.ok(abs(d[0] - d.at(-1)) <= step, `${n} jumps by ${abs(d[0] - d.at(-1))}`); assert.ok(d.length > 2.5 * RATE && 20 * Math.log10(rms(d)) < -28, n); }
});
test('the engine turns faster with speed, and is equally strong between two loops', () => {
  let was = 0; for (let v = 0; v < 23; v++) { const n = turns(.5, v); assert.ok(n > was && n < 6200, `${n} turns`); was = n; } for (let n = 700; n < 6500; n += 90) assert.ok(abs(hypot(...blend(n)) - 1) < 1e-6, `${n}`);
});
test('it is louder at speed, steps back while the boat waits, and stops when nobody is on board', () => {
  const [s, o] = listen(); run(o, 3, boat(0, 0)); const idle = loud(s); assert.ok(idle > .2 && !s.beds.has('hull-wash')); run(o, 20, boat(0, 0)); assert.ok(loud(s) < idle * .5); run(o, 5, boat(22, .7)); assert.ok(loud(s) > idle * 1.4 && loud(s) < 1 && s.beds.has('hull-wash')); run(o, 1, null); assert.equal(s.beds.size, 0);
});
