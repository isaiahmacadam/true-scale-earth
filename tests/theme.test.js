// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The pages around the game are light for everybody at first, and one choice counts for both
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the start page and the page for contributors begin light, whatever the device is set to', () => {
  const start = read('index.html'), help = read('site/contribute.html'), css = read('src/ui/style.css');
  for (const page of [start, help]) assert.match(page, /name="theme-color" content="#ffffff"/);
  assert.match(css, /html, body \{[^}]*background: #fff/); assert.match(help, /--paper: #ffffff/);
  for (const text of [css, help]) assert.doesNotMatch(text, /prefers-color-scheme/);
});

test('a choice is remembered under one name on both pages, and dark is the only thing ever kept', async () => {
  const kept = {}, button = { closest: () => button, setAttribute(k, v) { this[k] = v; } }, bar = { setAttribute(k, v) { this[k] = v; } }; let click, said = [];
  Object.assign(globalThis, { document: { documentElement: { dataset: {} }, querySelector: () => bar, querySelectorAll: () => [button], addEventListener: (_, f) => { click = f; } }, localStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; }, removeItem: (k) => { delete kept[k]; } } });
  const { start, show, isLight } = await import('../src/ui/theme.js'); start((l) => said.push(l)); assert.ok(isLight()); assert.equal(button['aria-label'], 'Dark colours');
  click({ target: button }); assert.deepEqual(kept, { theme: 'dark' }); assert.equal(button['aria-label'], 'Light colours'); click({ target: button }); assert.deepEqual(kept, {}); assert.deepEqual(said, [false, true]);
  show(true); assert.equal(bar.content, '#12171a'); show(false); assert.equal(bar.content, '#ffffff'); assert.match(read('site/contribute.html'), /localStorage\.(get|set)Item\(\s*['"]theme['"]/);
  assert.match(read('site/contribute.html'), /<button id="theme"[^>]*><\/button><\/header>/); assert.match(read('site/contribute.html'), /aria-label', dark\(\) \? 'Light colours' : 'Dark colours'/);          // a small icon in the corner with a name for screen readers
});

test('the start button keeps its height on a small phone, where the sheet is taller than the screen', () => assert.match(readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8'), /\.start > \* \{ flex-shrink: 0; \}/));
