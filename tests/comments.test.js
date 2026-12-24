// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The finished build leaves out comments inside shaders, and nothing else.
import test from 'node:test'; import assert from 'node:assert/strict'; import { strip } from '../tools/comments.mjs';

test('comments in shaders go, code and addresses stay', () => {
  assert.equal(strip('float a = 1.;  // one\n// all of this\nfloat b;'), 'float a = 1.;  \n\nfloat b;');
  for (const keep of ['x="//cdn"\n', "x='//a'\n", 'https://example.org/a\n', 'x=/\\//\n', '`a // ${b}\n`', 'a / b\n']) assert.equal(strip(keep), keep);
});
