// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { Pace, Steady, begin, named, resolutions, start } from '../src/core/steady.js';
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
const live = (p, seconds, cost, view = [1710, 1023, 2]) => { let t = 0, n = 0, seen = new Set(); while (t < seconds) { const step = 1000 / 60, gap = p.gap(false, false), ms = Math.max(gap, Math.ceil(cost(p.name, p.steady.at) / step - 1e-6) * step); t += ms / 1000; n++; if (p.frame(ms) === 'level') p.use(p.chosen, ...view, p.steady.at, p.lines); seen.add(p.name); } return { fps: n / seconds, seen: [...seen] }; };

test('auto goes down to the level that holds, remembers it, and never picks ultra', () => {
  const store = keep(), p = new Pace(LEVELS, { first: 'high', store }); p.use('auto', 1710, 1023, 2); assert.equal(p.name, 'high'); const weight = { phone: 4, low: 6, medium: 9, high: 14 }, cost = (l, at) => weight[l] + 7 * at * at;
  live(p, 60, cost); assert.ok(['medium', 'low'].includes(p.name), p.name); const r = live(p, 240, cost); assert.ok(r.fps > 55, `${r.fps}`); const again = new Pace(LEVELS, { first: 'high', store }); again.use('auto', 1710, 1023, 2); assert.equal(again.name, store.m.level);
  const fast = new Pace(LEVELS, { first: 'high', store: keep() }); fast.use('auto', 1710, 1023, 2); assert.deepEqual(live(fast, 900, () => 5).seen, ['high']);
});
test('a slow phone settles at a steady 30, a fast one at 60', () => {
  const view = [390, 844, 3], slow = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2 }); slow.use('auto', ...view); live(slow, 90, (l, at) => 20 + 3 * at * at, view); assert.equal(slow.name, 'phone'); const r = live(slow, 120, (l, at) => 20 + 3 * at * at, view); assert.ok(r.fps > 29 && r.fps < 31, `${r.fps}`); assert.ok(slow.steady.at > 1.8, `${slow.steady.at}`);
  const quick = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2 }); quick.use('auto', ...view); assert.ok(live(quick, 120, (l, at) => 5 + 2 * at * at, view).fps > 58);
});
test('after another program took the graphics card for a while, 60 comes back by itself, and a device that can only do 30 is hardly bothered', () => {
  for (const view of [[1710, 990, 2], [1710, 990, 2, undefined, 720]]) { const p = new Pace(LEVELS, { first: 'low', top: 'high', least: .66, store: keep() }); p.use('auto', ...view); const run = (s, cost) => { let t = 0, n = 0; while (t < s) { const ms = Math.max(p.gap(), Math.ceil(cost / (50 / 3) - 1e-6) * 50 / 3); t += ms / 1000; n++; if (p.frame(ms) === 'level') p.use('auto', view[0], view[1], view[2], p.steady.at, view[4]); } return n / s; };
    run(60, 60); assert.equal(p.goal, 1000 / 30); assert.ok(run(30, 60) < 21); run(900, 6); assert.ok(run(20, 6) > 59); assert.equal(p.name, 'phone'); assert.equal(p.wish, true); }
  const view = [390, 844, 3], cost = (l, at) => 20 + 3 * at * at, p = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2 }); p.use('auto', ...view); live(p, 600, cost, view); const at = p.steady.at; let less = 0, n = 0; for (let t = 0; t < 1800;) { const ms = Math.max(p.gap(), Math.ceil(cost(p.name, p.steady.at) * .06) * 50 / 3); t += ms / 1000; n++; if (p.steady.at < at * .9) less++; if (p.frame(ms) === 'level') p.use('auto', ...view, p.steady.at); } assert.ok(less / n < .01, `${less} of ${n} pictures coarser`);
});
test('a calm 30 ends after ten seconds where the card proves that it has room, and a device that shows only 30 is never bothered', () => {
  const view = [390, 844, 3], held = () => { const p = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2 }); p.use('auto', ...view); for (let i = 0; i < 900 && p.goal < 20; i++) if (p.frame(60) === 'level') p.use('auto', ...view, p.steady.at); assert.equal(p.goal, 1000 / 30); return p; };
  const wait = (p, ready, most = 3000) => { let t = 0; while (p.goal > 20 && t < most) { p.between(ready); t += 1 / 30; if (p.frame(1000 / 30) === 'level') p.use('auto', ...view, p.steady.at); } return t; };
  const room = held(); assert.ok(wait(room, true) < 11); for (let i = 0; i < 900 && room.goal < 20; i++) if (room.frame(60) === 'level') room.use('auto', ...view, room.steady.at); const again = wait(room, true); assert.ok(again > 29 && again < 31, `it was wrong once, so the proof has to last longer: ${again}`);
  assert.ok(wait(held(), false) > 59, 'no room: only the try after a minute'); assert.ok(wait(held(), null) >= 3000, 'no tick between two pictures: the screen itself shows 30');
});
test('a chosen level stays, ultra starts as sharp as the screen, and a pause draws half as often', () => {
  const p = new Pace(LEVELS, { first: 'high' }); p.use('high', 1710, 1023, 2); live(p, 60, () => 40); assert.equal(p.name, 'high'); assert.equal(p.use('ultra', 1710, 1023, 2), 2); live(p, 60, () => 10); assert.equal(p.steady.at, 2); live(p, 60, () => 60); assert.equal(p.name, 'ultra'); assert.ok(p.steady.at < 1);
  const q = new Pace(LEVELS, { first: 'high' }); q.use('high', 1710, 1023, 2); assert.equal(q.gap(false, false), 0); assert.ok(q.gap(true, false) > 30 && q.gap(false, true) > 30);
});
test('a chosen resolution stays, on every level and at any speed, and neither setting changes the other', () => {
  for (const [view, o] of [[[1710, 1023, 2], { first: 'high' }], [[1920, 1080, 1], { first: 'high' }], [[390, 844, 3], { first: 'low', floor: 1.2, most: 2 }]]) for (const lines of [720, 1080, 1440, 2160, 1]) for (const level of Object.keys(LEVELS)) {
    const p = new Pace(LEVELS, { ...o, store: keep() }), want = lines === 1 ? view[2] : Math.min(view[2], lines / Math.min(view[0], view[1])); assert.equal(p.use(level, ...view, undefined, lines), want); for (const ms of [5, 24, 60]) live(p, 90, () => ms, view); assert.equal(p.steady.at, want); assert.equal(p.name, level);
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
  const fixed = new Pace(LEVELS, { first: 'high' }); fixed.use('auto', 1440, 790, 2, undefined, 1080); assert.equal(fixed.trial(() => assert.fail('a chosen resolution needs no trial')), 1080 / 790);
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
  const p = new Pace(LEVELS, { first: 'high' }); p.use('high', 720, 790, 2); const at = p.steady.at; assert.ok(Math.abs(p.view(2, 1440, 790) - at / Math.SQRT2) < .01);
  p.use('high', 1440, 790, 2, undefined, 1080); assert.equal(p.view(1.5, 1440, 1185), 1080 / 1185); assert.equal(p.steady.at, 1080 / 1185);      // but chosen lines stay as many
});

// What a computer needs for a level: a fixed part, and so many ms for a million dots
const MAC = { phone: [2, 1], low: [2.5, 1.4], medium: [3, 3], high: [4, 5] }, WEAK = { phone: [5, 5], low: [6, 7], medium: [8, 15], high: [11, 25] }, STRONG = { phone: [1, .1], low: [1, .2], medium: [1.5, .4], high: [2, .8] };
const visitor = (kind, store = keep(), view = [1710, 990, 2], lines = 0, chosen = 'auto', o = { first: 'low', top: 'high', least: .66 }) => {
  const p = new Pace(LEVELS, { ...o, store }), tried = [], cost = (l, at) => kind[l][0] + kind[l][1] * view[0] * view[1] * at * at / 1e6; p.use(chosen, ...view, undefined, lines); const at = p.settle((s) => cost(p.name, s), () => { tried.push(p.names[p.i]); p.use(chosen, ...view, undefined, lines); }); return { p, at, tried, cost, view };
};
test('a first visit begins on Low and soft, and goes up only where the better level was tried and holds', () => {
  const p = new Pace(LEVELS, { first: 'low', top: 'high', least: .66, store: keep() }); assert.ok(p.use('auto', 1710, 990, 2) < 1); assert.equal(p.name, 'low');
  const weak = visitor(WEAK), mac = visitor(MAC), strong = visitor(STRONG); assert.equal(weak.p.name, 'low'); assert.deepEqual(weak.tried, []); assert.ok(weak.at < 1, `${weak.at}`); assert.equal(mac.p.name, 'medium'); assert.deepEqual(mac.tried, ['medium', 'high', 'medium']); assert.ok(mac.at * 990 >= 1080, `${mac.at * 990} lines`); assert.equal(strong.p.name, 'high'); assert.equal(strong.at, 2);
  for (const v of [weak, mac, strong]) { const r = live(v.p, 300, v.cost, v.view); assert.ok(r.fps > 58, `${r.fps}`); assert.deepEqual(r.seen, [v.p.name]); assert.ok(v.p.steady.at >= v.at * .93); }
  assert.equal(visitor(STRONG, keep(), [390, 844, 3], 0, 'auto', { first: 'low', floor: 1.2, most: 2 }).p.name, 'low');      // a phone stays there
  assert.equal(visitor({ ...WEAK, low: [30, 9] }).p.name, 'phone');      // and what is too slow even for Low never sees it
});
test('during the ride Auto never goes up by itself: it waits for a moment in which nobody sees the trial', () => {
  const store = keep(), v = visitor(WEAK, store), quick = (l, at) => STRONG[l][0] + STRONG[l][1] * at * at, r = live(v.p, 400, quick, v.view); assert.deepEqual(r.seen, ['low']); assert.equal(v.p.wish, true); const before = v.p.steady.at;
  const at = v.p.settle((s) => quick(v.p.name, s), () => v.p.use('auto', ...v.view)); assert.equal(v.p.name, 'high'); assert.equal(at, 2); assert.equal(store.m.level, 'high'); assert.equal(v.p.wish, false);
  const w = visitor(WEAK, keep()); live(w.p, 400, quick, w.view); w.p.settle((s) => w.p.name === 'low' ? 5 : 30, () => w.p.use('auto', ...w.view)); assert.equal(w.p.name, 'low'); assert.equal(w.p.steady.at, before); live(w.p, 400, quick, w.view); assert.equal(w.p.wish, false);      // tried in vain: nothing changes, and it is not tried again
});
test('with a chosen resolution Auto finds the level that holds it, and a chosen level is never tried away', () => {
  assert.equal(visitor(MAC, keep(), [1710, 990, 2], 1080).p.name, 'medium'); assert.equal(visitor(MAC, keep(), [1710, 990, 2], 1).p.name, 'low'); assert.equal(visitor(STRONG, keep(), [1710, 990, 2], 1).p.name, 'high'); assert.equal(visitor(WEAK, keep(), [1710, 990, 2], 1).p.name, 'phone'); assert.equal(visitor(MAC, keep(), [1710, 990, 2], 1080).at, 1080 / 990);
  const phone = new Pace(LEVELS, { first: 'low', floor: 1.2, most: 2, store: keep() }); phone.use('auto', 393, 852, 3, undefined, 1080); assert.equal(phone.settle(() => assert.fail('nothing to try'), () => assert.fail('no other level')), 1080 / 393);
  for (const l of Object.keys(MAC)) { const v = visitor(WEAK, keep(), [1710, 990, 2], 0, l); assert.equal(v.p.name, l); assert.deepEqual(v.tried, []); }
});
test('the resolutions to choose from are those the window has lines for', () => {
  const names = (...a) => resolutions(...a).map(([, n]) => n).join(' '); assert.equal(names(1710, 990, 2), 'Auto 720p 900p 1080p 1440p Native'); assert.equal(names(1920, 950, 1), 'Auto 720p 900p Native'); assert.equal(names(3840, 2000, 1), 'Auto 720p 900p 1080p 1440p Native'); assert.equal(names(2560, 1300, 2), 'Auto 720p 900p 1080p 1440p 4K Native');
  assert.equal(names(390, 844, 3), names(844, 390, 3)); assert.equal(names(390, 844, 3), 'Auto 720p 900p 1080p Native'); assert.equal(names(1000, 600, 1), 'Auto Native'); assert.equal(names(1000, 600, 1, 1080), 'Auto 1080p Native');      // what somebody chose stays in the list
  assert.equal(new Pace(LEVELS, { first: 'low' }).use('low', 1000, 600, 1, undefined, 1080), 1);
});
test('what people chose before becomes the size that comes closest', () => {
  assert.equal(named(.6, 1710, 990, 2, 4), 1080); assert.equal(named(.8, 1710, 990, 2, 4), 1440); assert.equal(named(.6, 1920, 950, 1, 4), 720); assert.equal(named(.8, 1000, 600, 1, 4), 1); assert.equal(named(.8, 390, 844, 3, 2), 720); for (const v of [0, 1, 720, 2160]) assert.equal(named(v, 1710, 990, 2, 4), v);
});
test('without a graphics card nobody waits for trial pictures: one says enough, two where a card should be, and one slow picture alone decides nothing', () => {
  const run = (o, cost) => { const p = new Pace(LEVELS, { first: 'low', top: 'high', least: .66, store: keep(), ...o }); p.use('auto', 1280, 720, 1); let n = 0; const at = p.settle((at) => { n++; return cost(at, n); }, () => p.use('auto', 1280, 720, 1)); return [p.name, +at.toFixed(2), n]; };
  assert.deepEqual(run({ weak: true, first: 'phone', top: 'phone' }, () => 3000).slice(1), [.9, 1]); const [, at, n] = run({}, () => 3000); assert.ok(at <= 1 && n <= 2, `${at} after ${n}`); const quick = run({}, (at, n) => n === 1 ? 900 : 2 + at); assert.equal(quick[0], 'high');
});
test('a chosen frame rate: 30 and 60 are even on any screen, nothing is held back or slowed down by itself, and Auto alone decides', () => {
  const rhythm = (rate, hz) => { const p = new Pace(LEVELS, { first: 'low', store: keep() }); p.choose(rate); p.use('auto', 1710, 1023, 2); let last = 0; const gaps = new Set(); for (let i = 1; i < 600; i++) { const now = i * 1000 / hz; if (now - last < p.gap(false, false) - 4) continue; gaps.add(Math.round((now - last) * hz / 1000)); last = now; } return [...gaps]; };
  assert.deepEqual([rhythm(30, 60), rhythm(60, 60), rhythm(120, 60), rhythm('max', 60)], [[2], [1], [1], [1]]); assert.deepEqual([rhythm(30, 120), rhythm(60, 120), rhythm(120, 120), rhythm('max', 120), rhythm('auto', 120)], [[4], [2], [1], [1], [1]]);
  const slow = (rate) => { const p = new Pace(LEVELS, { first: 'low', store: keep() }); p.choose(rate); p.use('auto', 390, 844, 3); live(p, 60, () => 24, [390, 844, 3]); return p; };
  assert.ok(slow('auto').calm); for (const r of [30, 60, 120, 'max']) assert.ok(!slow(r).calm, `${r}`); assert.ok(slow('max').gap(true, false) > 30); assert.equal(slow('max').gap(false, true), 0); assert.ok(slow('auto').gap(false, true) > 30);
});
test('everybody begins with an even 30, a computer with 900 lines, and what somebody picked stays', () => {
  const none = { rate: false, sharp: false }; assert.deepEqual(begin({}, {}, false), { picked: none, rate: 30, sharp: 900 }); assert.deepEqual(begin({}, {}, true), { picked: none, rate: 30, sharp: 0 });
  assert.deepEqual(begin({ rate: 'auto', sharp: 0, quality: 'high' }, {}), { picked: none, rate: 30, sharp: 900 });      // kept from before, when both began as Auto: nobody picked that
  for (const phone of [false, true]) for (const own of [{ rate: 60, sharp: 1080 }, { rate: 'max', sharp: 1 }, { rate: 120, sharp: .6 }]) assert.deepEqual(begin(own, {}, phone), { picked: { rate: true, sharp: true }, ...own });
  assert.deepEqual(begin({ rate: 'auto', sharp: 0 }, { rate: true, sharp: true }), { picked: { rate: true, sharp: true }, rate: 'auto', sharp: 0 }); assert.equal(begin({ rate: 'auto' }, { sharp: true }).rate, 30);
});
test('the 900 lines nobody picked give way before the first picture, and only where even the picture that is tried is too slow', () => {
  const start_ = (kind, picked, o = { first: 'medium', top: 'medium', least: .66 }) => { const view = [1710, 990, 2], p = new Pace(LEVELS, { ...o, store: keep() }), cost = (l, at) => kind[l][0] + kind[l][1] * view[0] * view[1] * at * at / 1e6; let lines = 900, n = 0; const use = () => p.use('auto', ...view, undefined, lines);
    p.choose(30); use(); p.settle((s) => { n++; return cost(p.name, s); }, use, picked ? null : (v) => { lines = v; use(); }); const r = live(p, 60, cost, view); return { lines, name: p.name, fps: Math.round(r.fps), n }; };
  for (const kind of [MAC, STRONG]) assert.deepEqual({ ...start_(kind), n: 0 }, { lines: 900, name: 'medium', fps: 30, n: 0 });      // nothing goes up by itself
  assert.deepEqual({ ...start_(WEAK), n: 0 }, { lines: 720, name: 'medium', fps: 30, n: 0 }); assert.equal(start_(WEAK, true).lines, 900);
  const OLD = { ...WEAK, medium: [14, 26], low: [8, 14], phone: [7, 12] }; assert.deepEqual({ ...start_(OLD), n: 0 }, { lines: 720, name: 'low', fps: 30, n: 0 }); assert.equal(start_({ ...OLD, low: [12, 30] }).name, 'phone');
  const none = start_(Object.fromEntries(Object.keys(MAC).map((l) => [l, [2500, 400]]))); assert.equal(none.lines, 720); assert.equal(none.name, 'phone'); assert.ok(none.n < 3, `${none.n} pictures of three seconds each`);
});
test('at 30 the ride goes down a level when every third picture comes late, tries again in a pause, and a level somebody picked stays', () => {
  const view = [1710, 990, 2], ride = (chosen) => { const store = keep(), p = new Pace(LEVELS, { first: 'medium', top: 'medium', least: .66, store }); p.choose(30); p.use(chosen, ...view, undefined, 900); let n = 0; live(p, 20, (l) => l === 'medium' && ++n % 3 === 0 ? 40 : 20, view); return [p.name, store.m.level30, p, view]; };
  assert.deepEqual(ride('medium').slice(0, 2), ['medium', undefined]); const [name, kept, p] = ride('auto'); assert.equal(name, 'low'); assert.equal(kept, 'low'); live(p, 90, () => 15, view); assert.ok(p.wish); p.settle(() => 15, () => p.use('auto', ...view, undefined, 900)); assert.equal(p.name, 'medium');
});
test('at 30 the picture gets more than 1080 lines only while half of the time is free, so that a computer without a fan stays cool', () => {
  const ride = (ms) => { const p = new Pace(LEVELS, { first: 'low', store: keep() }); p.choose(30); p.use('high', 1710, 990, 2, .8); for (let i = 0; i < 18000; i++) { p.between(ms(p.steady.at) < 50 / 3); p.frame(Math.max(100 / 3, Math.ceil(ms(p.steady.at) * .06 - 1e-6) * 50 / 3)); } return p.steady.at * 990; };
  const warm = ride((at) => 6 + 12 * at * at); assert.ok(warm >= 1080 && warm < 1200, `${warm}`); assert.equal(ride((at) => 3 + 2 * at * at), 1980);
});
test('with Auto a level that somebody picked is held at an even 30 too, instead of an uneven 45, and is left again once there is room', () => {
  const view = [1710, 990, 2], ride = (rate) => { const p = new Pace(LEVELS, { first: 'low', store: keep() }); p.choose(rate); p.use('ultra', ...view, undefined, 1080); live(p, 5, () => 22, view); return p; };
  const p = ride('auto'); assert.ok(p.calm); assert.equal(p.name, 'ultra'); assert.equal(p.steady.at, 1080 / 990); for (let i = 0; i < 330 && p.calm; i++) { p.between(true); if (p.frame(100 / 3) === 'level') p.use('ultra', ...view, p.steady.at, 1080); } assert.ok(!p.calm); assert.ok(!ride(60).calm);
});

// a computer that was fast enough in the trial before the first picture and is too slow on the ride. `ms`: what a picture takes, by level and sharpness
const rider = (ms, { sharp = 900, chosen = 'auto', mine = false, rate = 30, view = [1710, 990, 2] } = {}) => {
  const p = new Pace(LEVELS, { first: 'medium', top: 'medium', least: .66, store: keep() }), moves = [], o = { p, moves, lines: sharp, ms, time: 0 }, use = (at) => p.use(chosen, ...view, at, o.lines), note = () => { const now = `${p.name} ${o.lines}`; if (moves.at(-1)?.[0] !== now) moves.push([now, o.time]); }, fewer = mine ? null : (n) => { o.lines = n; };
  p.choose(rate); use(); note();
  // tick: ms between two pictures of the screen. own: ms of the page's own work, a function of the picture's number too
  o.ride = (seconds, own = 0, tick = 50 / 3, playing = true) => { let n = 0; const end = o.time + seconds; while (o.time < end) { const work = o.ms(p.name, p.steady.at, n); assert.ok(work > 0, `a picture on ${p.name} takes ${work}`); const ms = Math.max(Math.ceil((p.gap() - 4) / tick), Math.ceil(work / tick - 1e-6), 1) * tick; o.time += ms / 1000; const r = p.frame(ms, own.call ? own(n) : own, playing && fewer ? { fewer, now: o.time * 1000 } : null); n++; if (r === 'level') use(p.steady.at); else if (r) assert.equal(r, p.steady.at); note(); } return n / seconds; };
  o.pause = () => { let n = 0; while (p.wish && n++ < 9) p.settle((s) => o.ms(p.name, s), () => use(), fewer); note(); return n; }; o.seen = () => moves.map(([m]) => m); return o;
};
const SLOW = (l, at) => ({ phone: 12, low: 18, medium: 30, high: 45 })[l] + 55 * at * at, EASY = (l, at) => 4 + 4 * at * at;
test('during the ride the 900 lines nobody picked give way to 720 too, once the lightest level has been too slow for five seconds', () => {
  const r = rider(SLOW); r.ride(60); assert.deepEqual(r.seen(), ['medium 900', 'low 900', 'phone 900', 'phone 720']); assert.equal(r.p.steady.at, 720 / 990); const [, , [, light], [, soft]] = r.moves; assert.ok(soft - light > 4.99 && soft - light < 8, `${soft - light} seconds`);
  const was = r.moves.length; r.ride(1800); assert.equal(r.moves.length, was, 'and then nothing changes any more'); assert.ok(!r.p.wish);
});
test('a computer that is fast enough, or holds a lighter level, keeps its 900 lines', () => {
  const fast = rider(EASY); assert.ok(fast.ride(600) > 29); assert.deepEqual(fast.seen(), ['medium 900']);
  const light = rider((l) => l === 'phone' ? 25 : 60); light.ride(600); assert.deepEqual(light.seen(), ['medium 900', 'low 900', 'phone 900']);
});
test('a hiccup costs no lines, not even many of them one by one, and neither does work of the page itself', () => {
  let n = 0; const r = rider((l) => l === 'phone' ? 25 : 60); r.ride(20); r.ms = () => ++n % 150 === 0 ? 1200 : 25; r.ride(300); r.ms = () => 60; r.ride(3); r.ms = () => 25; r.ride(60); assert.equal(r.lines, 900);
  const busy = rider(() => 60); busy.ride(60, 40); assert.equal(busy.p.name, 'phone'); assert.equal(busy.lines, 900);
});
test('lines and a level that somebody picked stay on the slowest ride, and a window without more than 720 lines has nothing to give', () => {
  for (const sharp of [720, 900, 1080, 1]) { const r = rider(SLOW, { mine: true, sharp }); r.ride(120); assert.equal(r.lines, sharp); assert.equal(r.p.name, 'phone'); assert.equal(r.p.steady.at, sharp === 1 ? 2 : sharp / 990); }
  const own = rider(SLOW, { chosen: 'high' }); own.ride(120); assert.deepEqual(own.seen(), ['high 900']); const small = rider(SLOW, { view: [1200, 700, 1] }); small.ride(120); assert.equal(small.lines, 900); assert.ok(!small.seen().includes('phone 720'));
});
test('with Auto as frame rate a calm 30 comes before fewer lines', () => {
  const r = rider(() => 30, { rate: 'auto' }); r.ride(50); assert.ok(r.p.calm); assert.equal(r.lines, 900);
  const now_ = rider((l, at, n) => l !== 'phone' || n % 6 === 0 ? 30 : 16, { rate: 'auto' }); now_.ride(60); assert.equal(now_.p.name, 'phone'); assert.ok(!now_.p.calm); assert.ok(!now_.seen().includes('phone 720'));
});
test('900 lines come back only in a pause, only where they are fast enough again, and only once', () => {
  const r = rider(SLOW); r.ride(60); r.ms = EASY; r.ride(120); assert.equal(r.lines, 720, 'not during the ride'); assert.ok(r.p.wish); r.pause(); assert.equal(r.moves.at(-1)[0], 'medium 900');
  r.ms = SLOW; r.ride(60); assert.equal(r.moves.at(-1)[0], 'phone 720'); r.ms = EASY; r.ride(120); r.pause(); r.ride(120); assert.equal(r.lines, 720, 'tried once');
  const no = rider(SLOW); no.ride(60); no.ms = (l, at) => 5 + 32 * at * at; no.ride(120); assert.ok(no.p.wish); assert.equal(no.pause(), 1); assert.equal(no.lines, 720, 'too slow in the trial');
  const mine = rider(SLOW); mine.ride(60); mine.ms = EASY; mine.ride(120); mine.p.settle(() => 5, () => mine.p.use('auto', 1710, 990, 2, undefined, 720)); assert.equal(mine.p.lines, 720, 'picked meanwhile'); assert.ok(!mine.p.wish);
});
test('a slow stretch that nothing could be done about is over when it is over, and is not counted again later', () => {
  const s = new Steady(); s.set({ cap: 1, floor: 1, goal: 1000 / 30 }); for (let i = 0; i < 200; i++) s.frame(60); const said = new Set(); for (let i = 0; i < 3000; i++) said.add(s.frame(1000 / 30)); said.delete(undefined); assert.deepEqual([...said], ['more']);
});
test('streets that arrive, a browser held at 30 and a screen with fewer ticks than picked cost no lines: only slow drawing does', () => {
  const load = rider((l, at, n) => n % 2 ? 66 : 30); load.p.i = 0; load.p.use('auto', 1710, 990, 2, undefined, 900); load.ride(120, (n) => n % 2 ? 40 : 2); assert.equal(load.p.name, 'phone'); assert.deepEqual(load.seen().filter((m) => m.endsWith('720')), []);
  const held = rider(() => 33, { rate: 60 }); held.ride(300); assert.equal(held.p.name, 'phone'); assert.equal(held.lines, 900); assert.ok(held.moves.filter(([m]) => m.endsWith('720')).length < 2, 'tried once at most');
  const ticks = rider(() => 9, { rate: 120 }); ticks.ride(300); assert.equal(ticks.lines, 900); const slow = rider(SLOW, { rate: 60 }); slow.ride(60); assert.equal(slow.lines, 720);
});
test('on a screen with 144 ticks a second 900 lines come back too', () => {
  const r = rider(SLOW), tick = 1000 / 144; r.ride(60, 0, tick); assert.equal(r.lines, 720); r.ms = EASY; r.ride(120, 0, tick); assert.ok(r.p.wish); r.pause(); assert.equal(r.lines, 900);
});
test('the picture on the title takes no lines, and slow time from before a pause is not counted after it', () => {
  const tour = rider(SLOW); tour.ride(120, 0, 50 / 3, false); assert.equal(tour.p.name, 'phone'); assert.equal(tour.lines, 900); tour.ride(4); assert.equal(tour.lines, 900); tour.ride(3); assert.equal(tour.lines, 720);
  const r = rider(SLOW); r.p.i = 0; r.p.use('auto', 1710, 990, 2, undefined, 900); for (let i = 0; i < 10; i++) { r.ride(3); r.time += 2; } assert.equal(r.lines, 900); r.ride(7); assert.equal(r.lines, 720);
});
test('every fifth picture late, all the time, is too slow as well', () => {
  const r = rider((l, at, n) => l !== 'phone' ? 60 : at < .8 ? 25 : n % 5 ? 33 : 50); r.ride(60); assert.equal(r.lines, 720);
});
// Players at the lightest level on the ride. A picture takes `own` ms of the page's work and `card` ms of drawing by lines, one after the other; held: the browser shows no more than 30
const at_ = (a, b) => (lines) => a + b * (lines / 900) ** 2, PLAYERS = {
  'fast card': { card: at_(4, 4) }, 'card at 26 ms': { card: at_(0, 26) }, 'card at 36 ms': { card: at_(4, 32) }, 'slow card': { card: at_(12, 45) }, 'busy, 10 a second': { own: 18, card: at_(5, 70) }, 'busy, 20 a second': { own: 18, card: at_(4, 32) }, 'processor alone': { own: 45, card: at_(2, 3) },
  'held, fast card': { rate: 60, held: true, card: at_(4, 4) }, 'held, 21 ms': { rate: 60, held: true, card: at_(1, 20) }, '120 picked, 11 ms': { rate: 120, card: at_(1, 10) } };
const player = ({ own = 2, card, rate = 30, held }, hz, picked = 0) => { const tick = 1000 / hz, r = rider((l, at) => Math.max(own + card(at * 990), held ? 100 / 3 : 0), { rate, mine: !!picked, sharp: picked || 900 }); r.p.i = 0; r.p.use('auto', 1710, 990, 2, undefined, r.lines); r.ride(60, own, tick); return { fps: r.ride(60, own, tick), lines: r.lines, tries: r.moves.filter(([m]) => m.endsWith('720')).length }; };
test('nobody ends up with fewer lines at the same speed, and whoever is slow because of the drawing gets faster, on every screen', () => {
  for (const [name, o] of Object.entries(PLAYERS)) for (const hz of [50, 60, 75, 85, 120, 144]) { const was = player(o, hz, 900), soft = player(o, hz, 720), is = player(o, hz), helps = soft.fps > was.fps * 1.05, who = `${name}, ${hz} Hz: ${was.fps.toFixed(1)} before, ${is.fps.toFixed(1)} at ${is.lines}`; assert.ok(is.fps > was.fps * .99 && is.tries < 2, who); assert.equal(is.lines, helps ? 720 : 900, who); if (name === 'fast card' && ![50, 75].includes(hz)) assert.equal(is.tries, 0, who); if (/^slow card|^busy, 10/.test(name) && hz > 50) assert.ok(helps, who); }
});
test('a slow computer whose processor is busy too, at 10 to 20 pictures a second, gets its fewer lines within seconds', () => {
  for (const o of ['busy, 10 a second', 'busy, 20 a second']) { const is = player(PLAYERS[o], 60); assert.equal(is.lines, 720, o); assert.equal(is.tries, 1); }
});
test('one late picture in sixty on a screen with 85 ticks costs no lines', () => { const r = rider((l, at, n) => n % 60 ? 26 : 60); r.p.i = 0; r.p.use('auto', 1710, 990, 2, undefined, 900); r.ride(300, 0, 1000 / 85); assert.equal(r.lines, 900); });
test('slow seconds that are over, and a page that hung, take no lines', () => {
  const light = (ms) => { const r = rider(ms); r.p.i = 0; r.p.use('auto', 1710, 990, 2, undefined, 900); return r; }, never = (r) => assert.deepEqual(r.seen().filter((m) => m.endsWith('720')), []);
  const over = light(() => 30); over.ride(20); over.ms = () => 50; over.ride(3.5); over.ms = () => 30; over.ride(60); never(over); for (let i = 0; i < 12; i++) { over.ms = () => 50; over.ride(2.5); over.ms = () => 30; over.ride(4); } never(over);
  for (const hang of [1000, 5000]) { const r = light(() => 50); r.ride(3.4); r.ms = () => hang; r.ride(hang / 1000 - .01); r.ms = () => 100; r.ride(.3); never(r); r.ms = () => 30; r.ride(60); never(r); }
});
test('a halt while the picture changes its size does not spoil the try', () => {
  let halt = 3; const r = rider((l, at) => at > .8 ? 60 : halt-- > 0 ? 380 : 45); r.p.i = 0; r.p.use('auto', 1710, 990, 2, undefined, 900); r.ride(60); assert.equal(r.lines, 720); assert.equal(r.moves.length, 3);
});
test('after a try that did not help the lines are back within seven seconds and stay, also after pauses', () => {
  const r = rider(() => 60); r.ride(20); const soft = r.moves.findIndex(([m]) => m === 'phone 720'); assert.equal(r.moves[soft + 1][0], 'phone 900'); assert.ok(r.moves[soft + 1][1] - r.moves[soft][1] < 7); const n = r.moves.length; for (let i = 0; i < 20; i++) { r.time += .3; r.ride(30); } assert.equal(r.moves.length, n); r.ms = EASY; r.ride(120); r.pause(); assert.equal(r.lines, 900);
});
const light = (ms, o) => { const r = rider(ms, o); r.p.i = 0; r.p.use('auto', 1710, 990, 2, undefined, r.lines); r.moves.length = 0; return r; }, soft = (r) => r.moves.filter(([m]) => m.endsWith('720'));
test('a try always ends, also with hangs, on the map or while the page itself is at work, and without a proof the 900 lines are back', () => {
  const kinds = { hangs: (r) => { const { ms } = r; r.ms = () => 500; r.ride(.4); r.ms = ms; r.ride(3); }, map: (r) => { r.ride(2); r.time += 5; }, work: (r) => r.ride(3, 35) };
  for (const [name, go] of Object.entries(kinds)) { const r = light(() => 60); r.ride(7); assert.equal(r.lines, 720, name); for (let i = 0; i < 6; i++) go(r); assert.equal(r.lines, 900, name); for (let i = 0; i < 40; i++) go(r); assert.equal(soft(r).length, 1, name); }
  const gain = light((l, at) => at > .8 ? 60 : 45); gain.ride(7); for (let i = 0; i < 9; i++) kinds.map(gain); assert.equal(gain.lines, 720, 'a gain is seen through visits to the map too');
  const half = light((l, at) => at > .8 ? 60 : 45); half.ride(7); half.ride(1); half.ride(20, 40); assert.equal(half.lines, 900, 'two good seconds and then none are no proof');
  const set = light(() => 60); set.ride(7); assert.equal(set.lines, 720); set.p.settle(() => 10, () => {}, (n) => { set.lines = n; }); assert.equal(set.lines, 900, 'a trial that nobody sees decides instead'); assert.equal(set.p.attempt, null);
});
test('a try that failed stays failed, in a pause too', () => {
  const r = light(() => 50); r.ride(12); assert.equal(r.lines, 900); assert.equal(soft(r).length, 1); r.ms = () => 30; r.ride(80); assert.ok(r.p.wish); r.ms = () => 26; r.pause(); assert.equal(r.lines, 900); assert.ok(!r.p.wish);
});
test('a slow spell that ends just as the lines go costs them until a pause after a calm minute, and no longer', () => {
  const r = light(() => 50); r.ride(4.25); r.ms = (l, at) => 5 + 5 * at; r.ride(90); assert.equal(soft(r).length, 1); r.pause(); assert.equal(r.lines, 900);
});
// a ride with a spread of 30% either way around `each` ms at 900 lines, by a fixed seed, and maybe a hang of half a second every few seconds. gain: how much less a picture takes at 720
const rough = (seed, each, { gain = 0, hang = 0, seconds = 40 } = {}) => { let a = seed * 7919 + 17, due = hang; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
  const r = light((l, at) => hang && r.time > due ? (due += hang, 500) : each * (at < .8 ? 1 - gain : 1) * (.7 + .6 * rnd())); r.ride(seconds, 0, 1); return r; };
const share = (count, o, each) => { let n = 0; for (let k = 0; k < count; k++) n += o.is(rough(k, each, o)); return n; };
test('hangs every few seconds do not keep a slow computer from its try', () => {
  for (const each of [100, 200 / 3, 50]) for (const hang of [3, 4]) { const n = share(100, { hang, gain: .25, is: (r) => soft(r).length > 0 && r.lines === 720 }, each); assert.ok(n >= 95, `${n} of 100 at ${each} ms, a hang every ${hang} s`); }
});
test('a spread alone does not look like a gain, and a real gain is seen through it', () => {
  for (const each of [100, 200 / 3, 50]) { const none = share(200, { is: (r) => r.lines === 720 }, each), real = share(200, { gain: .2, is: (r) => r.lines === 720 }, each); assert.ok(none <= 4, `${none} of 200 kept 720 for nothing at ${each} ms`); assert.ok(real >= 190, `${real} of 200 kept a gain at ${each} ms`); }
});
