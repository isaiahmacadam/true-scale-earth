// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Water on the view: few drops, mostly at the edges, dry again after some seconds, and none where no rain or splash can reach.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Drops, pelt, reached, edge } from '../src/world/lens.js'; import { near, splatter } from '../src/world/splash.js';

const dice = (s = 5) => () => (s = s * 16807 % 2147483647) / 2147483647, ride = { rain: 1, open: 1, wind: 9, into: 9, up: 0 };
const run = (d, seconds, rate = 0, wind = 0, see = () => {}) => { for (let i = 0; i < seconds * 60; i++) { d.step(1 / 60, rate, wind); see(d.list); } return d; };

test('rain only reaches the view outdoors, less when you stand still or look down', () => {
  const r = pelt(ride); assert.ok(r > 2 && r < 8); assert.equal(pelt({ ...ride, rain: 0 }), 0); assert.equal(pelt({ ...ride, open: 0 }), 0);
  assert.ok(pelt({ ...ride, into: 0 }) < r * .25, 'standing still'); assert.ok(pelt({ ...ride, up: -.6 }) < r * .3, 'looking down'); assert.equal(pelt({ ...ride, up: -1 }), 0); assert.ok(pelt({ ...ride, wind: 1 }) < r * .5, 'no wind');
});

test('a ride in heavy rain leaves a few small drops, and the middle stays clear', () => {
  const d = new Drops(dice()); let most = 0, sum = 0, mid = 0, n = 0, covered = 0;
  run(d, 120, pelt({ ...ride, into: 25 }), 25, (l) => { most = Math.max(most, l.length); sum += l.length; n++; let a = 0; for (const q of l) { assert.ok(Number.isFinite(q.x + q.y + q.r) && q.r <= .034); a += Math.PI * q.r ** 2 * q.tall; if (edge(q.x, q.y, d.wide) < .4) mid++; } covered = Math.max(covered, a / d.wide); });
  assert.ok(sum / n > 8 && sum / n < 34, `${sum / n} on average`); assert.ok(most <= 44); assert.ok(mid / sum < .03, `${mid / sum} in the middle`); assert.ok(covered < .02, `${covered} of the picture`);
});

test('after a splash the view is wet at once and dry again within seconds', () => {
  const d = new Drops(dice(9)); d.splash(1); run(d, .5); assert.ok(d.list.length >= 8 && d.list.length <= 24); run(d, 9); assert.equal(d.list.length, 0); run(d.clear() || d, 1); assert.equal(d.list.length, 0);
});

test('large drops run down, and drops that touch become one', () => {
  const d = new Drops(dice()); const one = (x, y, r) => ({ x, y, r, to: r, v: 0, age: 0, last: 5, seed: 1, left: 0, slip: 0, tall: 1 }); d.list.push(one(.2, .8, .028)); run(d, 1.5); assert.ok(d.list[0].y < .78, 'it runs');
  const e = new Drops(dice()); e.list.push(one(.2, .5, .01), one(.212, .5, .008)); run(e, .2); assert.equal(e.list.length, 1); assert.ok(e.list[0].to > .01 && e.list[0].to < .013);
});

test('a splash only reaches the view from close by', () => {
  assert.equal(reached(1, 0, 1), 1); assert.ok(reached(1, 5, 1) > .4); assert.equal(reached(1, 13, 1), 0); assert.equal(reached(.2, 6, 1), 0); assert.equal(reached(1, 5, -1), 0, 'behind you');
  const got = []; splatter(1, 2, 3, .5); near.wet = (...s) => got.push(s); splatter(1, 2, 3, .5); near.wet = null; assert.deepEqual(got, [[1, 2, 3, .5]]);
});

test('films only have drops where a shot asks for them, and phones never load them', () => {
  assert.match(readFileSync(new URL('../src/intro/film.js', import.meta.url), 'utf8'), /drops: !!s\.drops/); const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /lens === null && finish && playing && state\.drops && quality !== 'low'/); assert.match(main, /!phone && \{ drops: !matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches \}/);
});
