// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A constant that a file uses must also be imported or made there. When two branches meet, a line can move to another file while its
// import stays behind: the build doesn't notice, every other test passes, and the game stops at the title.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../src/', import.meta.url), files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, root), 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|[\s;{}(,])\/\/.*$/gm, '$1')]);
test('every constant that a file uses is imported or made there', () => {
  const known = new Set(files.flatMap(([, s]) => [...s.matchAll(/export const ([^;]+)/g)].flatMap((m) => [...m[1].matchAll(/(?:^|, )([A-Z][A-Z_]{2,}) = /g)].map((n) => n[1])))); assert.ok(known.size > 20);
  const lost = files.flatMap(([f, s]) => [...known].filter((n) => new RegExp(`\\$\\{${n}\\b|[=(\\[,?:+*/<>-] ?${n}[.[)\\],;]`).test(s) && !new RegExp(`import[^;]*\\b${n}\\b|\\b${n}(?: = |: )|[{,] *(\\w+: )?${n} *[,}][^;]*\\} = `).test(s)).map((n) => `${f}: ${n}`)); assert.deepEqual(lost, []);
});
