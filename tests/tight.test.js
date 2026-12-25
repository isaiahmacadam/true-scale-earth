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
test('whoever exchanges words in a shader searches for words that the finished build still has', async () => {
  // three.js keeps its spaces, our own shaders do not: a search for "float a = b" in them finds nothing in the build, and the change is silently not there
  const { readdirSync, readFileSync } = await import('node:fs'), { ShaderChunk } = await import('three'), theirs = Object.values(ShaderChunk).join('\n'), root = new URL('../src/', import.meta.url); let seen = 0;
  for (const f of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js'))) for (const [, , words] of readFileSync(new URL(f.replaceAll('\\', '/'), root), 'utf8').matchAll(/\.(?:replace|replaceAll|split)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)) {
    if (!/\b(vec[234]|float|void|uniform|varying)\b|[a-z_]\w* [=*] \w/.test(words) || words.includes('#')) continue; seen++; assert.ok(tight(words) === words || theirs.includes(words), `${f}: "${words}" is not in the build any more`);
  }
  assert.ok(seen >= 4);
});
