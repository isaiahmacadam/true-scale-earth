// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The copy on Cloudflare has to say when a file is missing and when a file was made, otherwise a running game doesn't notice a new map.
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
import { headers, prepare } from '../tools/cloudflare.mjs'; import { get, marked, mirror, news } from '../src/city/format.js'; import { policy } from '../tools/policy.mjs';

test('every file gets the date of its version and is kept as long as on GitHub', () => {
  const h = headers(new Date(Date.UTC(2026, 11, 25, 2))); assert.match(h, /^\/\*\n {2}Cache-Control: public, max-age=600\n {2}Last-Modified: Fri, 25 Dec 2026 02:00:00 GMT\n/); assert.match(h, /workers\.dev\/\*\n {2}X-Robots-Tag: noindex\n\n\/m\/\*\n {2}Access-Control-Allow-Origin: \*\n$/);
  for (const l of h.split('\n')) assert.ok(l.length < 2000);
});
test('a missing file is missing, and a page of our own for that stays', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cf-'));
  try { const s = prepare(dir); assert.equal(s.assets.not_found_handling, '404-page'); assert.equal(s.assets.directory, resolve(dir)); assert.match(readFileSync(join(dir, '404.html'), 'utf8'), /https:\/\/truescale\.earth\//); writeFileSync(join(dir, '404.html'), 'ours'); prepare(dir); assert.equal(readFileSync(join(dir, '404.html'), 'utf8'), 'ours'); } finally { rmSync(dir, { recursive: true }); }
});
test('the test website is a place of its own that no search engine lists, and the real one stays as it was', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cf-'));
  try {
    assert.equal(prepare(dir).name, 'true-scale-earth'); assert.doesNotMatch(readFileSync(join(dir, '_headers'), 'utf8').split('\n\n')[0], /noindex/);
    assert.equal(prepare(dir, undefined, true).name, 'true-scale-earth-test'); assert.match(readFileSync(join(dir, '_headers'), 'utf8').split('\n\n')[0], /^\/\*\n[\s\S]*X-Robots-Tag: noindex$/);
  } finally { rmSync(dir, { recursive: true }); }
  const y = readFileSync(new URL('../.github/workflows/test-site.yml', import.meta.url), 'utf8'), up = readFileSync(new URL('../.github/workflows/test-online.yml', import.meta.url), 'utf8'), live = readFileSync(new URL('../.github/workflows/publish.yml', import.meta.url), 'utf8');
  assert.match(y, /branches: \[test\]/); assert.doesNotMatch(y, /secrets\./, 'what is on test runs here, so no key'); assert.match(up, /ref: main\n/); assert.match(up, /cloudflare\.mjs [^\n]* --test && jq -e '\.name == "true-scale-earth-test"'/);
  for (const only of [/workflow_run\.event == 'push'/, /workflow_run\.head_branch == 'test'/, /head_repository\.full_name == github\.repository/]) assert.match(up, only); assert.match(live, /github\.ref == 'refs\/heads\/main'/); assert.doesNotMatch(live, /--test/);
});
test('the files of the city lie once more in a folder named after their map', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cf-'));
  try { mkdirSync(join(dir, 'data/x'), { recursive: true }); writeFileSync(join(dir, 'data/x/far.bin'), 'far'); writeFileSync(join(dir, 'index.html'), '<meta name="map" content="abc123">'); prepare(dir); assert.equal(readFileSync(join(dir, 'm/abc123/x/far.bin'), 'utf8'), 'far'); } finally { rmSync(dir, { recursive: true }); }
});
test('the second address is asked first, what it lacks comes from home, and after two misses it is left alone', async () => {
  const was = globalThis.fetch, asked = [], date = { 'last-modified': 'Thu, 24 Dec 2026 10:00:00 GMT' }; let has = true;
  globalThis.fetch = async (u) => { asked.push(u); const far = u.startsWith('https://m.test/'); if (far && has === 'down') throw new TypeError('no way there'); return far && !has ? new Response('', { status: 404 }) : new Response(far ? 'far' : 'home', { headers: date }); };
  const text = async (u) => (await get(u)).text();
  try {
    marked('abc'); mirror.at = 'https://m.test/'; mirror.missed = 0; news.date = 0; assert.equal(await text('./data/x/a.bin'), 'far'); assert.equal(await text('https://truescale.earth/data/x/tiles/1_2.bin'), 'far'); assert.deepEqual(asked, ['https://m.test/m/abc/x/a.bin', 'https://m.test/m/abc/x/tiles/1_2.bin']); assert.equal(news.date, 0);
    assert.equal(await text('./places.json'), 'home'); has = false; assert.equal(await text('./data/x/a.bin'), 'home'); assert.ok(news.date > 0); has = 'down'; assert.equal(await text('./data/x/a.bin'), 'home'); has = true; asked.length = 0; assert.equal(await text('./data/x/a.bin'), 'home'); assert.deepEqual(asked, ['./data/x/a.bin?abc']);
    mirror.at = ''; mirror.missed = 0; asked.length = 0; await text('./data/x/a.bin'); assert.deepEqual(asked, ['./data/x/a.bin?abc']);
  } finally { globalThis.fetch = was; mirror.at = ''; mirror.missed = 0; marked(''); news.date = 0; }
});
test('the page may load from the second address only when there is one', () => { assert.match(policy('', '', 'https://m.test/', ''), /connect-src 'self' https:\/\/m\.test;/); assert.match(policy('', '', '', ''), /connect-src 'self';/); });
