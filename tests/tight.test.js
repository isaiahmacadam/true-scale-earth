// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The finished build leaves out spare spaces in shaders, and nothing that has a meaning.
import test from 'node:test'; import assert from 'node:assert/strict'; import { tight, squeeze } from '../tools/tight.mjs';

test('spare spaces go, those that mean something stay', () => {
  assert.equal(tight('vec2 a = b * ( c + 1. ) ;\n   if ( a.x > - 1. ) d = e - -f;'), 'vec2 a=b*(c+1.);\nif(a.x>- 1.)d=e - -f;'.replace('- 1.', '-1.'));
  for (const keep of ['#define HALF (.5)\n#if 1\nfloat b;', 'float ', 'return -', 'x=a -']) assert.equal(tight(keep), keep);
  assert.equal(tight(' (a + b)\nc = d', true), ' (a + b)\nc=d');
});
test('only quoted shader text changes', () => {
  const q = '`', s = `x = a - b; y = ${q}vec2 p = q;${q}; z = ${q}one , two${q};`, at = s.indexOf(q) + 1, lit = (t, i) => ({ type: 'TemplateLiteral', quasis: [{ start: i, value: { raw: t } }] });
  assert.equal(squeeze(s, { body: [lit('vec2 p = q;', at), lit('one , two', s.lastIndexOf('one'))] }), `x = a - b; y = ${q}vec2 p=q;${q}; z = ${q}one , two${q};`);
});
