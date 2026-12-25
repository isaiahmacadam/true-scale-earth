// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';

test('a picture that is read back is drawn by the page itself, or Safari on a Mac stops the start', () => {
  const files = readdirSync(new URL('../src', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')]).filter(([, s]) => /getImageData\(|toBlob\(/i.test(s));
  for (const n of [/trees\.js$/, /report\.js$/]) assert.ok(files.some(([f]) => n.test(f))); for (const [f, s] of files) for (const [ask] of s.matchAll(/getContext\('2d'[^)]*\)/g)) assert.match(ask, /willReadFrequently: true/, f);
});
