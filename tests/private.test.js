// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { misspelt, privateCommits, privateIn, textOf } from '../tools/private.mjs';

test('finds private details, and says where without repeating them', () => {
  const link = `Claude-Session: https://${'claude'}.ai/code/session_1`, found = privateIn(`fine\n${link}\nsomebody@example.com`);
  assert.deepEqual(found, [{ what: 'link to a private chat', line: 2 }, { what: 'email address', line: 3 }]); assert.ok(!JSON.stringify(found).includes('example'));
  assert.equal(privateIn('Our page is https://truescale.earth, and the code is on https://github.com/isaiahmacadam/true-scale-earth').length, 0);
});
test('a commit may be signed, but not with a link to a chat', () => {
  assert.equal(privateCommits([{ id: 'a', message: 'Better boats\n\nCo-Authored-By: Claude <noreply@anthropic.com>' }]).length, 0);
  assert.deepEqual(privateCommits([{ id: 'b', message: `Boats\n\nhttps://${'claude'}.ai/code/session_1` }]), ['link to a private chat in the text of commit b']);
});
test('looks into packed files', () => { assert.equal(textOf(gzipSync('hello')), 'hello'); assert.equal(textOf(Buffer.from([1, 0, 2])), null); });
test('the name of the creator has one spelling', () => {
  for (const t of ['Created by Isaiah Macadam', 'Macadam, Isaiah', 'https://github.com/isaiahmacadam/true-scale-earth', 'by Rachel McAdam']) assert.deepEqual(misspelt(t), [], t);
  // put together here, so that no wrong spelling stands in any file
  const last = ['Mac', 'Adam'].join(''); for (const t of [`Isaiah ${last}`, last, `Isaiah ${last.toUpperCase()}`, `Isaiah ${last.toLowerCase()}`, `isaiah ${last.toLowerCase()}`, `Isaiah ${last.replace('a', '')}`, `Isaiah ${last.replace('A', ' A')}`]) assert.equal(misspelt(`fine\n${t}`)[0]?.line, 2, t);
});
