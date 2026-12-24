// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { visit } from '../src/core/count.js';
import { verdict } from '../tools/traffic.mjs';
import { policy } from '../tools/policy.mjs';

const home = 'https://truescale.earth/', ask = (o) => { const sent = []; visit({ code: 'x', home, at: home, nav: {}, get: (u) => sent.push(u), ...o }); return sent; };
test('counts a visit on its own address, and sends nothing about the visitor', () => { const [u] = ask(); assert.match(u, /^https:\/\/x\.goatcounter\.com\/count\?p=%2F&rnd=[a-z0-9]+$/); });
test('counts nothing on a copy, without a counter, or when the browser asks for privacy', () => {
  for (const o of [{ at: 'http://localhost:5173/' }, { code: '' }, { nav: { globalPrivacyControl: true } }, { nav: { doNotTrack: '1' } }]) assert.deepEqual(ask(o), []);
});
test('warns long before the limit of the free hosting', () => { assert.equal(verdict(1000).ok, true); assert.equal(verdict(2500).ok, false); assert.equal(verdict(2500).gb, 62.5); });
test('the page may load only from its own address, and the counter only when there is one', () => {
  assert.match(policy(''), /default-src 'self'/); assert.doesNotMatch(policy(''), /https:/); assert.match(policy('x'), /img-src [^;]*https:\/\/x\.goatcounter\.com/); assert.doesNotMatch(policy('x'), /script-src[^;]*unsafe-(inline|eval)/);
});
