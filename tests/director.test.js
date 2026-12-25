// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The director of the small encounters (life/director.js): seldom, at uneven times, one at a time, and not the same again soon. With a
// long list there is more variety and never more bustle, and it costs no more time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { HOW } from '../src/life/meetings.js';
import { Director, KIND, PAUSE, inSight, suits } from '../src/life/director.js';

const root = new URL('../', import.meta.url), dice = (s = 11) => () => (s = s * 16807 % 2147483647) / 2147483647, me = { x: 0, y: 0, look: 0, v: 0 }, world = { me, hour: 14, month: 7, rain: 0 };
const list = (kinds, ways) => Array.from({ length: kinds * ways }, (_, i) => ({ name: `k${i % kinds} w${Math.floor(i / kinds)}`, what: `k${i % kinds}`, how: `w${Math.floor(i / kinds)}` }));
// hours of being somewhere. chance: how likely it is that somebody for an encounter is there right now
const live = (encounters, hours, { chance = .1, seen = [], long = 8, rnd = dice(), tries = {} } = {}) => { const out = [], D = new Director({ encounters }, { rnd, seen }); let on = null; for (const what of new Set(encounters.map((e) => e.what))) D.cast(what, (how) => { tries.n = (tries.n || 0) + 1; if (rnd() > chance) return null; return () => { assert.ok(!on || on.over, 'two at a time'); on = { over: false, until: D.time + long }; out.push({ at: D.time, name: `${what} ${how}`, what }); return on; }; });
  for (let i = 0; i < hours * 36000; i++) { if (on && D.time > on.until) on.over = true; D.step(.1, world); } return { out, D }; };

test('something happens now and then, never at even times and never without a pause', () => {
  const { out } = live(list(12, 4), 10), gaps = out.slice(1).map((o, i) => o.at - out[i].at - 8), mean = gaps.reduce((a, b) => a + b) / gaps.length, spread = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length);
  assert.ok(Math.min(...gaps) >= PAUSE[0] - .2, `only ${Math.min(...gaps).toFixed(0)} s between two`); assert.ok(mean > 80 && mean < 200, `${mean.toFixed(0)} s on average`); assert.ok(spread > 40, `the pauses are too alike: ${spread.toFixed(0)} s`); assert.ok(out[0].at >= 20, 'something happens as soon as you arrive');
});
test('nothing comes again soon, not even the same kind, and not after a reload either', () => {
  const { out, D } = live(list(12, 4), 10); out.forEach((o, i) => { for (let k = 1; k <= 12 && i + k < out.length; k++) assert.notEqual(o.name, out[i + k].name, `again after ${k} others`); const same = out.slice(i + 1).find((q) => q.what === o.what); if (same) assert.ok(same.at - o.at >= KIND); });
  assert.ok(new Set(out.slice(0, 48).map((o) => o.name)).size >= 34, 'some are never seen'); const next = live(list(12, 4), 1, { seen: D.seen, rnd: dice(5) }).out; assert.ok(next.slice(0, 5).every((o) => !D.seen.slice(-10).includes(o.name)), 'the same again after a reload');
});
test('a longer list means more variety, no more bustle and no more work, and a poor place stays quiet instead of repeating itself', () => {
  const few = live(list(6, 3), 6), t = {}, many = live(list(120, 8), 6, { tries: t }), quiet = live(list(1, 2), 3); assert.ok(many.out.length < few.out.length * 1.5, `${few.out.length} and ${many.out.length}`); assert.ok(new Set(many.out.map((o) => o.name)).size > many.out.length * .97); assert.ok(t.n < 6 * 3600 * 2 * 2.1, `${t.n} tries`);
  quiet.out.slice(1).forEach((o, i) => { assert.ok(o.at - quiet.out[i].at >= KIND); assert.notEqual(o.name, quiet.out[i].name); });
});
test('nothing begins while you rush past, fly high or want no words, and an encounter keeps to its season, hours and weather', () => {
  for (const o of [{ v: 16 }, { ghost: true, high: 60 }, { mute: true }]) { const D = new Director({ encounters: list(2, 2) }, { rnd: dice() }); D.cast('k0', () => assert.fail('begun')); D.cast('k1', () => assert.fail('begun')); for (let i = 0; i < 6000; i++) D.step(.1, { ...world, me: { ...me, ...o } }); }
  assert.ok(suits({ hours: [[22, 4]] }, { hour: 1, month: 1 }) && !suits({ hours: [[22, 4]] }, { hour: 12, month: 1 }) && !suits({ months: [5] }, { hour: 1, month: 1 }) && !suits({ rain: true }, { hour: 1, month: 1, rain: 0 }) && suits({ rain: false }, { hour: 1, month: 1, rain: 0 })); assert.ok(inSight(me, 10, 2) && !inSight(me, -10, 0) && !inSight(me, 60, 0));
});
test('every city lists its encounters in a way that the game can use', () => {
  const FIELDS = new Set(['name', 'what', 'how', 'months', 'hours', 'rain', 'often', 'source']), KINDS = { goose: ['bluff', 'chase', 'pair', 'glare', 'club', 'you'], ...HOW };
  for (const c of readdirSync(new URL('cities/', root))) { if (!existsSync(new URL(`cities/${c}/encounters.json`, root))) continue; const { encounters } = JSON.parse(readFileSync(new URL(`cities/${c}/encounters.json`, root))), names = new Set();
    for (const e of encounters) { assert.ok(e.name && !names.has(e.name), `${c}: ${e.name} is there twice`); names.add(e.name); assert.ok(KINDS[e.what]?.includes(e.how), `${e.name}: the game has no ${e.what} ${e.how}`); assert.ok(e.source, `${e.name}: say where it comes from, or that it is a guess`); for (const k of Object.keys(e)) assert.ok(FIELDS.has(k), `${e.name}: the game doesn't know "${k}"`); assert.ok((e.months || []).every((m) => m >= 1 && m <= 12) && (e.hours || []).every(([a, b]) => a >= 0 && b <= 24 && a !== b)); }
  }
});
