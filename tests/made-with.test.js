// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Which model made the 3D? The three answers have to be there, be approved, and match.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { approved, compare, read, IS_3D } from '../tools/check-made-with.mjs';

const list = approved(readFileSync(new URL('../APPROVED_MODELS.md', import.meta.url), 'utf8')), ok = (a) => read(a, list).ok;
const pr = (form, trailer, file, more = '') => compare({ body: `**3D made with:** ${form}\n`, commits: [{ id: 'abc1234', message: `Pier\n\n${trailer ? `3D-made-with: ${trailer}\n` : ''}${more}` }], files: [{ name: 'cities/x/models/pier.js', text: `// A pier.\n// ${file}\n` }] }, list);

test('the list is read from the page people read', () => assert.deepEqual(list.map((m) => m.word), ['opus', 'astra', 'fable']));
test('approved versions and higher pass, lower ones do not', () => { for (const a of ['Claude Opus 5.6', 'claude-opus-5-6', 'Opus 5.10', 'Opus 6', 'GPT-6.3 Astra', 'Astra 7.0', 'Fable 5.3', 'by hand']) assert.ok(ok(a), a); for (const a of ['Opus 5.5', 'Astra 6.2', 'Sonnet 5.6', 'Gemini 9.9', 'Opus', 'my own']) assert.ok(!ok(a), a); });
test('Fable must be above 5.2', () => { assert.ok(!ok('Fable 5.2')); assert.ok(!ok('claude-fable-5-2-20261101')); assert.ok(ok('Fable 6.0')); });
test('three matching answers pass, however they are spelled', () => assert.deepEqual(pr('Claude Opus 5.6', 'claude-opus-5-6', '3D made with: Opus 5.6'), []));
test('work by hand passes', () => assert.deepEqual(pr('by hand', 'by hand', '3D made with: by hand'), []));
test('each missing answer is found', () => { assert.equal(pr('', 'Opus 5.6', '3D made with: Opus 5.6').length, 1); assert.equal(pr('Opus 5.6', '', '3D made with: Opus 5.6').length, 1); assert.equal(pr('Opus 5.6', 'Opus 5.6', 'no answer').length, 1); });
test('an untouched form counts as no answer', () => { const form = readFileSync(new URL('../.github/pull_request_template.md', import.meta.url), 'utf8'); assert.equal(compare({ body: form, commits: [], files: [] }, list).length, 1); });
test('answers that differ are found', () => { assert.ok(pr('Opus 5.6', 'Astra 6.3', '3D made with: Opus 5.6').length); assert.ok(pr('Opus 5.6', 'Opus 5.6', '3D made with: Astra 6.3').length); });
test('a signature from another model is found', () => assert.ok(pr('Opus 5.6', 'Opus 5.6', '3D made with: Opus 5.6', 'Co-Authored-By: Claude Sonnet 4.5 <x>\n').length));
test('it asks only when 3D changes', () => { for (const f of ['src/world/trees.js', 'cities/tofino/models/pier.js']) assert.ok(IS_3D.test(f)); for (const f of ['src/ui/map.js', 'pipeline/roads.py', 'README.md', 'cities/tofino/sources.json']) assert.ok(!IS_3D.test(f)); });
