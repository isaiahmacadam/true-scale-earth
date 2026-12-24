// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Glass may mirror less with the distance, but never from one dot to the next: a hard limit draws a dark block with sharp edges across a
// tower, and the block wanders over it as you ride by.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), HARD = /\b(?:off_|dist)\s*[<>]\s*[\d.]+/;

test('what glass mirrors fades with the distance', () => {
  for (const f of ['world/kit.js', 'world/shops.js', 'world/site.js']) for (const line of read(f).split('\n')) for (const part of line.split(';')) if (/roughMirror|cityMirror/.test(part)) assert.ok(!HARD.test(part.split(/roughMirror|cityMirror/)[0]), `${f} changes the mirror at a hard limit: ${part.trim().slice(0, 120)}`);
});

test('the sky in the polish goes exactly as much as the mirror comes', () => {
  const polish = read('world/kit.js').match(/const POLISH = [\s\S]*?`;/)[0], fade = polish.indexOf('coat *= 1. - smoothstep('), use = polish.indexOf('if (coat >');
  assert.ok(fade > 0 && fade < use, 'the fade belongs to the coat itself, before anything uses it');
  assert.ok(!HARD.test(polish.slice(use)), 'no hard limit after it'); assert.match(polish, /occS \*= 1\. - coat;/);
});
