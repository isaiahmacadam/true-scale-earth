// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { play, visit } from '../src/core/count.js';
import { month, unlimited, verdict } from '../tools/traffic.mjs';
import { policy, tags } from '../tools/policy.mjs';

const home = 'https://truescale.earth/', ask = (o) => { const sent = []; visit({ code: 'x', home, at: home, nav: {}, get: (u) => sent.push(u), ...o }); return sent; };
test('counts a visit on its own address, and sends nothing about the visitor', () => { const [u] = ask(); assert.match(u, /^https:\/\/x\.goatcounter\.com\/count\?p=%2F&rnd=[a-z0-9]+$/); });
test('counts a press on start once for each opened page, with nothing but that word', () => {
  const sent = [], o = { code: 'x', home, at: home, nav: {}, get: (u) => sent.push(u) }; assert.equal(play(o), true); assert.equal(play(o), false); assert.equal(sent.length, 1); assert.match(sent[0], /^https:\/\/x\.goatcounter\.com\/count\?p=%2Fstart&rnd=[a-z0-9]+$/);
});
test('a press on start is not counted when the browser asks for privacy', async () => {
  const fresh = await import('../src/core/count.js?again'), sent = []; assert.equal(fresh.play({ code: 'x', home, at: home, nav: { globalPrivacyControl: true }, get: (u) => sent.push(u) }), false); assert.deepEqual(sent, []);
});
test('counts nothing on a copy, without a counter, or when the browser asks for privacy', () => {
  for (const o of [{ at: 'http://localhost:5173/' }, { code: '' }, { nav: { globalPrivacyControl: true } }, { nav: { doNotTrack: '1' } }]) assert.deepEqual(ask(o), []);
});
test('the limit counts only while GitHub hands out the website', async () => { const from = (server) => async () => new Response('', { headers: server ? { server } : {} }); assert.equal(await unlimited(from('cloudflare')), true); assert.equal(await unlimited(from('GitHub.com')), false); assert.equal(await unlimited(from()), false); assert.equal(await unlimited(async () => { throw new TypeError('no way there'); }), false); });
test('warns long before the limit of the free hosting', () => { assert.equal(verdict(1000).ok, true); assert.equal(verdict(2500).ok, false); assert.equal(verdict(2500).gb, 62.5); assert.equal(verdict(1000, 400).gb, 15.4); assert.equal(verdict(1000, 400, [600, 200]).gb, 8); });
test('the page may load only from its own address, and the counter only when there is one', () => {
  assert.match(policy(''), /default-src 'self'/); assert.doesNotMatch(policy('', '', '', ''), /https:/); assert.match(policy('x'), /img-src [^;]*https:\/\/x\.goatcounter\.com/); assert.doesNotMatch(policy('x'), /script-src[^;]*unsafe-(inline|eval)/);
});
test('a shared link shows a large picture, named for X and for all others by one full address', () => {
  const of = (k) => tags().find((t) => t.attrs?.name === k || t.attrs?.property === k)?.attrs.content; assert.equal(of('twitter:card'), 'summary_large_image'); assert.match(of('twitter:image'), /^https:\/\/truescale\.earth\/preview\.jpg(\?v=\w{7})?$/); assert.equal(of('og:image'), of('twitter:image')); assert.deepEqual([of('og:image:width'), of('og:image:height')], ['1200', '630']);
});
test('asks for another day in each hour, because the counter gives an old answer for four hours', () => { const h = 36e5, at = [0, 1, 2, 3, 4].map((i) => month(1e12 + i * h)); assert.equal(new Set(at).size, 5); for (const d of at) assert.ok(d >= 30 && d < 35); });
