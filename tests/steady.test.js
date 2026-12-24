// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { Pace, Steady, start } from '../src/core/steady.js';
// a computer: a fixed part and a part for every dot, shown at the next moment the screen allows
const play = (s, seconds, cost, hz = 60) => { let t = 0, slow = 0, changes = 0, n = 0; while (t < seconds) { const step = 1000 / hz, ms = Math.max(1, Math.ceil(cost(s.at, t) / step - 1e-6)) * step; t += ms / 1000; n++; if (ms > 17) slow++; const r = s.frame(ms); if (typeof r === 'number') changes++; if (r === 'less') return { less: t }; } return { fps: n / seconds, slow: slow / n, changes }; };

test('the picture starts with a number of dots the level can manage, and never more than the screen has', () => {
  assert.ok(Math.abs(start(1710, 1023, 2, 3.7) - 1.454) < .01); assert.equal(start(1200, 700, 2, 3.7), 2); assert.equal(start(1200, 700, 1, 3.7), 1); assert.equal(start(6000, 3000, 2, 3.7), .8);
});
test('it finds the sharpest picture that holds 60 and stays there', () => {
  const s = new Steady(); s.set({ cap: 2, floor: .9 }); const cost = (at) => 5 + 6 * at * at; play(s, 20, cost); const r = play(s, 300, cost);
  assert.ok(r.fps > 57, `${r.fps} frames a second`); assert.ok(s.at > 1.15 && s.at < 1.4, `sharpness ${s.at}`);
});
test('a hot computer is followed down, and up again once it has cooled', () => {
  const s = new Steady(); s.set({ cap: 2, floor: .9 }); const cold = (at) => 3 + 3 * at * at, hot = (at) => (3 + 3 * at * at) * 1.5; play(s, 60, cold); assert.equal(s.at, 2); play(s, 60, hot); assert.ok(s.at < 1.75, `hot ${s.at}`); assert.ok(play(s, 120, hot).fps > 56); play(s, 400, cold); assert.ok(s.at > 1.85, `cool ${s.at}`);
});
test('one slow moment changes nothing, and tries that fail become rare', () => {
  const s = new Steady(); s.set({ cap: 2, floor: .9, at: 1.5 }); play(s, 3, () => 10); for (const ms of [60, 80, 40]) assert.equal(s.frame(ms), undefined); assert.equal(s.at, 1.5);
  const t = new Steady(); t.set({ cap: 2, floor: .9, at: 1.2 }); const edge = (at) => at > 1.22 ? 20 : 15; const a = play(t, 200, edge).changes, b = play(t, 200, edge).changes; assert.ok(b < a, `${a} then ${b}`);
});
test('it asks for a lower level only when the lowest sharpness is far too slow', () => {
  const s = new Steady(); s.set({ cap: 1.5, floor: 1 }); assert.ok(play(s, 60, () => 40).less < 20); const t = new Steady(); t.set({ cap: 1.5, floor: 1, goal: 1000 / 30 }); assert.equal(play(t, 60, () => 30).less, undefined);
});

const LEVELS = { phone: { dots: 1, dpr: 2 }, low: { dots: 1.3, dpr: 2 }, medium: { dots: 2.2, dpr: 1.5 }, high: { dots: 3.2, dpr: 2 }, ultra: { dpr: 4 } }, keep = () => { const m = {}; return { get: (k, d) => m[k] ?? d, set: (k, v) => { m[k] = v; }, m }; };
const live = (p, seconds, cost, view = [1710, 1023, 2]) => { let t = 0, n = 0, seen = new Set(); while (t < seconds) { const step = 1000 / 60, gap = p.gap(false, false), ms = Math.max(gap, Math.ceil(cost(p.name, p.steady.at) / step - 1e-6) * step); t += ms / 1000; n++; if (p.frame(ms) === 'level') p.use(p.chosen, ...view, p.steady.at); seen.add(p.name); } return { fps: n / seconds, seen: [...seen] }; };

test('auto goes down to the level that holds, remembers it, and never picks ultra', () => {
  const store = keep(), p = new Pace(LEVELS, { first: 'high', store }); p.use('auto', 1710, 1023, 2); assert.equal(p.name, 'high'); const weight = { phone: 4, low: 6, medium: 9, high: 14 }, cost = (l, at) => weight[l] + 7 * at * at;
  live(p, 60, cost); assert.ok(['medium', 'low'].includes(p.name), p.name); const r = live(p, 240, cost); assert.ok(r.fps > 55, `${r.fps}`); const again = new Pace(LEVELS, { first: 'high', store }); again.use('auto', 1710, 1023, 2); assert.equal(again.name, store.m.level);
  const fast = new Pace(LEVELS, { first: 'high', store: keep() }); fast.use('auto', 1710, 1023, 2); assert.deepEqual(live(fast, 900, () => 5).seen, ['high']);
});
test('a slow phone settles at a steady 30, a fast one at 60', () => {
  const view = [390, 844, 3], slow = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2 }); slow.use('auto', ...view); live(slow, 90, (l, at) => 20 + 3 * at * at, view); assert.equal(slow.name, 'phone'); const r = live(slow, 120, (l, at) => 20 + 3 * at * at, view); assert.ok(r.fps > 29 && r.fps < 31, `${r.fps}`); assert.ok(slow.steady.at > 1.8, `${slow.steady.at}`);
  const quick = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2 }); quick.use('auto', ...view); assert.ok(live(quick, 120, (l, at) => 5 + 2 * at * at, view).fps > 58);
});
test('a chosen level stays, ultra starts as sharp as the screen, and a pause draws half as often', () => {
  const p = new Pace(LEVELS, { first: 'high' }); p.use('high', 1710, 1023, 2); live(p, 60, () => 40); assert.equal(p.name, 'high'); assert.equal(p.use('ultra', 1710, 1023, 2), 2); live(p, 60, () => 10); assert.equal(p.steady.at, 2); live(p, 60, () => 60); assert.equal(p.name, 'ultra'); assert.ok(p.steady.at < 1);
  assert.equal(p.gap(false, false), 0); assert.ok(p.gap(true, false) > 30 && p.gap(false, true) > 30);
});
test('a chosen resolution stays, on every level and at any speed, and neither setting changes the other', () => {
  for (const [view, o] of [[[1710, 1023, 2], { first: 'high' }], [[1920, 1080, 1], { first: 'high' }], [[390, 844, 3], { first: 'low', floor: 1.2, most: 2 }]]) for (const share of [.6, .8, 1]) for (const level of Object.keys(LEVELS)) {
    const p = new Pace(LEVELS, { ...o, store: keep() }), want = Math.min(view[2], o.most ?? 9) * share; assert.equal(p.use(level, ...view, undefined, share), want); for (const ms of [5, 24, 60]) live(p, 90, () => ms, view); assert.equal(p.steady.at, want); assert.equal(p.name, level);
  }
  const p = new Pace(LEVELS, { first: 'high' }); p.use('high', 1710, 1023, 2, undefined, 1); p.use('high', 1710, 1023, 2, 2, 0); assert.equal(p.name, 'high'); live(p, 60, (l, at) => 5 + 6 * at * at); assert.ok(p.steady.at < 1.5);
});
test('with a chosen resolution, auto graphics gives way instead, and settles', () => {
  const weight = { phone: 3, low: 6, medium: 10, high: 18 }, p = new Pace(LEVELS, { first: 'high', store: keep() }), view = [1710, 1023, 2, undefined, 1]; p.use('auto', ...view); const cost = (l, at) => weight[l] + 2 * at * at, run = (s) => { let t = 0, n = 0, moves = 0; while (t < s) { const ms = Math.ceil(cost(p.name, p.steady.at) / (1000 / 60) - 1e-6) * 1000 / 60; t += ms / 1000; n++; if (p.frame(ms) === 'level') { moves++; p.use('auto', ...view); } assert.equal(p.steady.at, 2); } return { fps: n / s, moves }; };
  run(60); const r = run(300); assert.ok(r.fps > 57, `${r.fps}`); assert.ok(r.moves < 3, `${r.moves} changes`); assert.equal(p.name, 'low');
});

// a MacBook Air without a fan on its first visit: half a minute of loading, in which every eighth picture waits for a part of the city
const AIR = (l, at, w = 1440, h = 790) => ({ phone: 3, low: 3.5, medium: 4, high: 5 })[l] + 6 * w * h * at * at / 1e6, visit = (p, seconds, cost, load = 0) => { let t = 0, n = 0, late = 0; while (t < seconds) { const work = cost(p.name, p.steady.at), own = load && n % 8 === 0 ? load : 2, ms = Math.ceil(Math.max(work, own + 4) / (50 / 3) - 1e-6) * 50 / 3; t += ms / 1000; n++; if (own < 8 && ms > 17) late++; if (p.frame(ms, own) === 'level') p.use(p.chosen, 1440, 790, 2, p.steady.at); } return { fps: n / seconds, late }; };
test('a first visit is smooth from the first picture on, as sharp as the computer allows', () => {
  const p = new Pace(LEVELS, { first: 'high', store: keep() }); p.use('auto', 1440, 790, 2); const at = p.trial((s) => AIR('high', s)); assert.ok(at > 1 && at < 1.31, `${at}`); const r = visit(p, 30, AIR, 45); assert.equal(r.late, 0); assert.equal(p.name, 'high'); assert.ok(p.steady.at >= at, `${p.steady.at} from ${at}`);
  const quick = new Pace(LEVELS, { first: 'high', store: keep() }); quick.use('auto', 1440, 790, 2); assert.equal(quick.trial(() => 3), 2); const slow = new Pace(LEVELS, { first: 'high', store: keep() }); slow.use('auto', 1440, 790, 2); assert.equal(slow.trial((s) => 60 + 40 * s * s), .9);
  const fixed = new Pace(LEVELS, { first: 'high' }); fixed.use('auto', 1440, 790, 2, undefined, .6); assert.equal(fixed.trial(() => assert.fail('a chosen resolution needs no trial')), 1.2);
});
test('without a trial it is smooth within two seconds, also while the city loads', () => {
  const p = new Pace(LEVELS, { first: 'high', store: keep() }); p.use('auto', 1440, 790, 2); visit(p, 2.5, AIR, 45); const r = visit(p, 10, AIR, 45); assert.ok(r.late < 6, `${r.late} late pictures`);
});
test('parts of the city that arrive do not make the picture coarser, but a page that is always slow does', () => {
  const s = new Steady(); s.set({ cap: 2, floor: .9, at: 1.5 }); for (let i = 0; i < 2000; i++) { const long = i % 5 === 0; s.frame(long ? 50 : 50 / 3, long ? 40 : 2); } assert.ok(s.at >= 1.5, `${s.at}`); for (let i = 0; i < 600; i++) s.frame(33, 25); assert.ok(s.at < 1.2, `${s.at}`);
});
test('a picture missed now and then, all the time, is a judder and costs a little sharpness', () => {
  const s = new Steady(); s.set({ cap: 2, floor: .9, at: 1.5 }); for (let i = 0; i < 600; i++) s.frame(i % 14 ? 50 / 3 : 100 / 3); assert.ok(s.at < 1.5 && s.at > 1.2, `${s.at}`);
});
test('a window that grows draws the same number of dots', () => {
  const p = new Pace(LEVELS, { first: 'high' }); p.use('high', 720, 790, 2); const at = p.steady.at; assert.ok(Math.abs(p.view(2) - at / Math.SQRT2) < .01); p.use('high', 1440, 790, 2, undefined, .8); assert.equal(p.view(3), 1.6);
});
