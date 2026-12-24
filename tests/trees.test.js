// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { SHAPES } from '../src/world/trees.js';

test('every shape of tree has a picture for the distance, also the ones the map adds later', () => {
  const ids = readFileSync(new URL('../pipeline/shore.py', import.meta.url), 'utf8').match(/^TALL\s*=\s*(\d+)/m); assert.ok(SHAPES.length > (ids ? +ids[1] : 5));
  for (const s of SHAPES) assert.ok(s.pic > 1 && s.pic < 2.5 && s.tall > 1, JSON.stringify(s));
});
