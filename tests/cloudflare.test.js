// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The copy on Cloudflare has to say when a file is missing and when a file was made, otherwise a running game doesn't notice a new map.
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
import { headers, prepare } from '../tools/cloudflare.mjs';

test('every file gets the date of its version and is kept as long as on GitHub', () => {
  const h = headers(new Date(Date.UTC(2026, 11, 25, 2))); assert.match(h, /^\/\*\n {2}Cache-Control: public, max-age=600\n {2}Last-Modified: Fri, 25 Dec 2026 02:00:00 GMT\n/); assert.match(h, /workers\.dev\/\*\n {2}X-Robots-Tag: noindex\n$/);
  for (const l of h.split('\n')) assert.ok(l.length < 2000);
});
test('a missing file is missing, and a page of our own for that stays', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cf-'));
  try { const s = prepare(dir); assert.equal(s.assets.not_found_handling, '404-page'); assert.equal(s.assets.directory, resolve(dir)); assert.match(readFileSync(join(dir, '404.html'), 'utf8'), /https:\/\/truescale\.earth\//); writeFileSync(join(dir, '404.html'), 'ours'); prepare(dir); assert.equal(readFileSync(join(dir, '404.html'), 'utf8'), 'ours'); } finally { rmSync(dir, { recursive: true }); }
});
