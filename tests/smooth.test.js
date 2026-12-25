// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { machine, Smooth, words } from '../src/core/smooth.js';
import { ride } from '../src/core/count.js';
import { rides } from '../tools/traffic.mjs';

const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 };
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/', of = (nav, go) => { const said = [], s = new Smooth((w) => said.push(w), nav); go(s); return said; }, go = (s, ms, own, level, seconds, held) => { for (let t = 0; t < seconds * 1000; t += ms) s.frame(ms, own, level, held); };

test('tells the kinds of device and browser apart, never the exact one', () => {
  const on = (userAgent, maxTouchPoints = 0) => machine({ userAgent, maxTouchPoints }); assert.equal(machine(IPHONE), 'iphone'); assert.equal(on(`${MAC}605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15`), 'mac-safari'); assert.equal(on(`${MAC}605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15`, 5), 'tablet'); assert.equal(on(`${MAC}537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36`), 'mac-chrome');
  assert.equal(on('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'), 'windows-chrome'); assert.equal(on('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0'), 'firefox'); assert.equal(on('Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36'), 'android'); assert.equal(on('Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'), 'tablet'); assert.equal(machine({}), 'other');
});
test('says one word a visit, after a minute of riding, in coarse steps', () => {
  assert.deepEqual(of(IPHONE, (s) => go(s, 16.7, 4, 'phone', 300)), ['iphone_50-60_light_few-stalls_graphics']); assert.deepEqual(of(IPHONE, (s) => go(s, 16.7, 4, 'phone', 70)), []);
  assert.deepEqual(of(IPHONE, (s) => go(s, 60, 40, 'low', 100)), ['iphone_under-20_light_few-stalls_program']); assert.deepEqual(of({}, (s) => go(s, 8.3, 1, 'ultra', 100)), ['other_over-60_ultra_few-stalls_graphics']); assert.deepEqual(of({}, (s) => go(s, 33.3, 5, 'low', 100, true)), ['other_held-30_light_few-stalls_graphics']); assert.deepEqual(of({}, (s) => go(s, 50, 5, 'high', 100, true)), ['other_under-20_middle_few-stalls_graphics']);      // 30 were wanted, and it doesn't keep up
});
test('stalls are counted beside the usual picture, and don\'t change it', () => { assert.deepEqual(of({}, (s) => { for (let i = 0; i < 40; i++) { go(s, 16.7, 4, 'high', 3); s.frame(120, 90, 'high'); } }), ['other_50-60_middle_many-stalls_graphics']); });
test('somebody who leaves early is counted too, once there is something to say, and nobody twice', () => {
  assert.deepEqual(of({}, (s) => { go(s, 25, 5, 'low', 25); s.end(); }), []); assert.deepEqual(of({}, (s) => { go(s, 25, 5, 'low', 40); s.end(); s.end(); go(s, 25, 5, 'low', 200); }), ['other_35-50_light_few-stalls_graphics']);
});
test('a hidden tab says nothing, and another level starts anew', () => { assert.deepEqual(of({}, (s) => { go(s, 50, 5, 'high', 60); s.frame(90000, 5, 'high'); go(s, 16.7, 5, 'low', 61); }), ['other_50-60_light_few-stalls_graphics']); });
test('a slow device, whose level is tried again and again, is heard too', () => { assert.deepEqual(of(IPHONE, (s) => { for (let i = 0; i < 5; i++) { go(s, 33.3, 9, 'phone', 25, true); go(s, 25, 9, 'phone', 5); } }), ['iphone_held-30_light_few-stalls_graphics']); });
test('every word is on the list that the counter is asked for, and holds nothing but steps', () => {
  const all = new Set(words()); assert.equal(all.size, 576); for (const nav of [IPHONE, {}]) for (const ms of [5, 16.7, 22, 35, 80]) for (const level of ['phone', 'low', 'medium', 'high', 'ultra']) for (const held of [false, true]) for (const own of [1, 70]) for (const w of of(nav, (s) => go(s, ms, own, level, 90, held))) assert.ok(all.has(w), w);
});
test('the word goes to the counter like a visit, and not when the browser asks for privacy', () => {
  const sent = [], o = { code: 'x', home: 'https://truescale.earth/', at: 'https://truescale.earth/', nav: {}, get: (u) => sent.push(u) }, w = words()[0]; assert.equal(ride(w, o), true); assert.match(sent[0], /^https:\/\/x\.goatcounter\.com\/count\?p=%2Fride%2Fiphone_under-20_light_few-stalls_graphics&rnd=[a-z0-9]+$/);
  for (const nav of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) assert.equal(ride(w, { ...o, nav }), false); assert.equal(sent.length, 1);
});
test('the sums are read as a short list', () => { const l = rides({ 'iphone_20-35_light_many-stalls_program': 3, 'firefox_50-60_middle_few-stalls_graphics': 1 }); assert.equal(l[0], '4 rides'); assert.equal(l[1], 'machine: iphone 75%, firefox 25%'); assert.match(l.at(-1), /^1 x firefox/); assert.deepEqual(rides({}), ['no rides yet']); });
