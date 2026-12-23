// An upright phone draws the game turned by a quarter. Whatever is laid over the city must turn with it, so nothing but
// src/ui/screen.js may ask the browser how big the page is.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const src = new URL('../src/', import.meta.url), files = readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.js') && !f.endsWith('screen.js'));
test('the size of the picture is asked of src/ui/screen.js', () => {
  const bad = files.flatMap((f) => readFileSync(new URL(f, src), 'utf8').split('\n').flatMap((l, i) => /innerWidth|innerHeight/.test(l) ? [`${f}:${i + 1}`] : [])); assert.deepEqual(bad, []);
});
test('nothing is laid over the page itself, only into #ui', () => {
  const bad = files.flatMap((f) => readFileSync(new URL(f, src), 'utf8').split('\n').some((l) => /document\.body\.(append|prepend)/.test(l) && !l.startsWith('main().catch')) ? [f] : []); assert.deepEqual(bad, []);       // except the words that say the game cannot start
});
