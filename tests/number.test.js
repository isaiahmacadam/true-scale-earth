// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The version number and the list of what is new come from the project's history alone: tools/number.mjs.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { day, line, news, number, short, ITEMS, LONGEST } from '../tools/number.mjs'; import { often } from '../src/ui/news.js';

const TZ = 'America/Vancouver', A = 'a'.repeat(40), B = 'b'.repeat(40), at = (sha, t, text) => `${sha} 7 7 1\nauthor Somebody\ncommitter-time ${t}\nfilename CHANGELOG.md\n\t${text}`, OLD = 1798070000, NEW = 1798160000;
const BLAME = [at(A, OLD, '# What changed'), at(B, NEW, '- A new bridge. It is long.'), at(A, OLD, '- An old lamp.'), at(B, NEW, '- A second new thing.')].join('\n');
const git = (shallow = false) => (...a) => a[0] === 'blame' ? BLAME : a[1] === '--is-shallow-repository' ? String(shallow) : a[1] === '--short=8' ? 'abcdef12' : a[0] === 'rev-list' ? (a.includes('cities/vancouver') ? '19' : a.includes('cities/victoria') ? '4' : '51') : a[1] === '--reverse' ? '2026-12-23T21:44:12+00:00\n2026-12-25T01:52:58+00:00' : a.includes('cities/victoria') ? '2026-12-23T22:00:00+00:00' : '2026-12-25T01:52:58+00:00';
const ask = (o) => number({ git: git(), site: true, cities: ['vancouver', 'victoria'], city: (id) => ({ name: id === 'victoria' ? 'Victoria' : 'Vancouver', where: { tz: TZ } }), first: '1', ...o });

test('the day is the one in the city, not the one of the computer that builds the page', () => { assert.equal(day('2026-12-25T01:52:58+00:00', TZ), 'December 24, 2026'); assert.equal(day('2026-12-25T01:52:58+00:00', TZ, false), 'Dec 24'); });
test('the number counts every change, and each city counts its own', () => {
  const v = ask(); assert.equal(line(v), 'Version 1.51<span> · Dec 24</span>'); assert.deepEqual(v.cities, [{ name: 'Vancouver', updates: 19, date: 'December 24, 2026' }, { name: 'Victoria', updates: 4, date: 'December 23, 2026' }]);
  assert.equal(often(v), '51 updates since December 23, 2026. Vancouver changed in 19 of them, last on December 24. Victoria changed in 4 of them, last on December 23.');
});
test('a build that is not the website, or lacks the history, never claims a number', () => {
  for (const o of [{ site: false }, { git: git(true) }, { git: () => '' }]) { const v = ask(o); assert.match(v.version, /^Test /); assert.equal(v.updates, undefined); assert.doesNotMatch(often(v), /\d/); }
  assert.equal(line(ask({ git: () => '' })), 'Test build'); assert.deepEqual(ask({ git: git(true) }).news, []);
});
test('the newest changes come first, each with its first sentence', () => assert.deepEqual(news(BLAME, TZ).map((n) => n.text), ['A new bridge.', 'A second new thing.', 'An old lamp.']));
test('a line of news stays short', () => {
  const long = 'x'.repeat(LONGEST); assert.equal(short(`- ${long} and more.`), null); assert.equal(short(`- The Canoe Bridge has its real shape: ${long}.`), 'The Canoe Bridge has its real shape.'); assert.equal(short('- It is 5.5 m wide now. True.'), 'It is 5.5 m wide now.');
  const real = ask({ git: undefined }).news; assert.ok(real.length <= ITEMS); for (const n of real) assert.ok(n.text.length <= LONGEST, n.text);
});
