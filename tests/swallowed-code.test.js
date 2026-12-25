// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// A comment runs to the end of its line. Join two lines behind one, and the second is gone without any error: that is how the fog lost its warm light on 2026-12-25.
const LOST = /^\s*[^\s/*].*?[;{})]\s+\/\/ (?!.*https?:).*[a-z_]\w*(\.\w+)? [-+*/]?= [^;]*\([^;]*\)[^;]*;/;
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith('.js') ? [`${dir}/${f.name}`] : []);

test('no line of code hides behind a comment', () => {
  assert.ok(LOST.test('  float a = 1.;      // why this is so b = mix(b, vec3(a), .4) * .78;'), 'the check knows the fault');
  assert.ok(!LOST.test('  float a = 1.;      // brighter towards the sun (a = 1 is noon); see sky.js'), 'and leaves plain words alone');
  const found = files('src').flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => LOST.test(l) ? [`${f}:${i + 1}`] : []));
  assert.deepEqual(found, []);
});
