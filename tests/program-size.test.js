// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The size check of the program: what is needed for the start counts together, everything else by itself.
import test from 'node:test'; import assert from 'node:assert/strict';
import { programSize } from '../tools/program-size.mjs';

test('the start is the entry, main.js and what they import, and a later part never hides in it', () => {
  const noise = (n) => Array.from({ length: n }, (_, i) => (Math.imul(i + 1, 2654435761) >>> 0).toString(36)).join(''), files = { 'index-a.js': `import"./base-b.js";import("./main-c.js")`, 'main-c.js': `import{x}from"./shared-d.js";import('./later-e.js');${noise(300)}`, 'shared-d.js': noise(200), 'base-b.js': noise(100), 'later-e.js': noise(900), 'worker-f.js': noise(50) };
  const { start, parts } = programSize(files, 'index-a.js'); assert.deepEqual(parts.map((p) => p[0]), ['later-e.js', 'worker-f.js']); assert.ok(parts[0][1] > parts[1][1]); const all = programSize({ ...files, 'index-a.js': `${files['index-a.js']};import"./later-e.js"` }, 'index-a.js'); assert.equal(all.parts.length, 1); assert.ok(all.start > start + parts[0][1] * .9);
  assert.throws(() => programSize(files, 'gone.js'));
});
