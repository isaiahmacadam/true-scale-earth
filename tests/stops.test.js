// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { safari, word, words } from '../src/core/stops.js';
import { opened } from '../src/core/count.js';
import { riding, watch } from '../src/core/watch.js';
import { breaks } from '../tools/traffic.mjs';

const phone = (os, version) => ({ userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS ${os} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)${version ? ` Version/${version}` : ''} Mobile/15E148 Safari/604.1`, maxTouchPoints: 5 });
const PIXEL = { userAgent: 'Mozilla/5.0 (Linux; Android 15; K) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/142.0.0.0 Mobile Safari/537.36' }, MAC = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15' };

test('reads the version of Safari where it is true, not where it stands still', () => {
  for (const [os, v, is] of [['17_7', '17.7', 'up-to-17'], ['18_3', '18.3', '18.0-18.3'], ['18_7', '18.7', '18.4-18.7'], ['18_6', '26.0', '26'], ['18_6', '26.4', '26'], ['18_6', '27.0', '27-on'], ['18_6', '', 'unknown']]) assert.equal(safari(phone(os, v)), is, `${os} ${v}`);
});
test('says how the visit before ended', () => {
  const on = phone('18_6', '26.1'); assert.equal(word(null, on), 'iphone_26_fine'); assert.equal(word({ end: 1, rode: 1 }, on), 'iphone_26_fine'); assert.equal(word({ away: 1 }, on), 'iphone_26_fine');
  assert.equal(word({}, on), 'iphone_26_broke-loading'); assert.equal(word({ rode: 1 }, on), 'iphone_26_broke-riding'); assert.equal(word({ why: 'the graphics card ran out of memory', end: 1, rode: 1 }, on), 'iphone_26_broke-riding');
  assert.equal(word({}, PIXEL), 'android_unknown_broke-loading'); assert.equal(word(null, MAC), 'computer_unknown_fine'); assert.equal(word(null, { ...MAC, maxTouchPoints: 5 }), 'tablet_26_fine'); assert.equal(word(null, {}), 'computer_unknown_fine');
});
test('every word is on the list that the counter is asked for', () => {
  const all = new Set(words()); assert.equal(all.size, 42); for (const nav of [phone('17_1', '17.1'), phone('18_1', '18.1'), phone('18_6', '26.0'), phone('18_6', ''), PIXEL, MAC, {}]) for (const was of [null, {}, { rode: 1 }]) assert.ok(all.has(word(was, nav)));
});
test('the ride is noted once it begins, and forgotten with the next opening', () => {
  const kept = {}, store = { get: (k, d) => kept[k] ?? d, set: (k, v) => { kept[k] = structuredClone(v); } }, before = globalThis.addEventListener; globalThis.addEventListener = () => {};
  try { const canvas = { addEventListener() {} }; assert.equal(watch(canvas, store), null); assert.equal(kept.run.rode, undefined); riding(); assert.equal(kept.run.rode, 1); assert.deepEqual(watch(canvas, store), { rode: 1 }); assert.deepEqual(kept.run, {}); } finally { if (before) globalThis.addEventListener = before; else delete globalThis.addEventListener; }
});
test('the word goes to the counter like a visit, and not when the browser asks for privacy', () => {
  const sent = [], o = { code: 'x', home: 'https://truescale.earth/', at: 'https://truescale.earth/', nav: {}, get: (u) => sent.push(u) }; assert.equal(opened('iphone_26_fine', o), true); assert.match(sent[0], /^https:\/\/x\.goatcounter\.com\/count\?p=%2Fopen%2Fiphone_26_fine&rnd=[a-z0-9]+$/);
  for (const nav of [{ globalPrivacyControl: true }, { doNotTrack: '1' }]) assert.equal(opened('iphone_26_fine', { ...o, nav }), false); assert.equal(sent.length, 1);
});
test('the share is worked out for each kind of device and version', () => {
  assert.deepEqual(breaks({ 'iphone_26_fine': 0 }), ['no openings yet']);
  assert.deepEqual(breaks({ 'iphone_26_fine': 15, 'iphone_26_broke-loading': 1, 'iphone_26_broke-riding': 4, 'android_unknown_fine': 3 }), ['iphone, Safari 26: opened 20 times, broke off before that 5 times (25%), 1 while loading, 4 on a ride', 'android: opened 3 times, broke off before that 0 times (0%), 0 while loading, 0 on a ride']);
});
