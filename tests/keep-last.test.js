// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { keepLast } from '../tools/keep-last.mjs';

test('the files of the version before stay online for one version, and never replace a new one', async () => {
  const dist = mkdtempSync(join(tmpdir(), 'keep-')), dir = join(dist, 'assets'); mkdirSync(dir); writeFileSync(join(dir, 'main-new.js'), 'new'); writeFileSync(join(dir, 'same-1.js'), 'mine');
  const online = { 'files.json': JSON.stringify(['main-old.js', 'same-1.js', '../version.json', 'gone.js', 7]), 'main-old.js': 'old', 'same-1.js': 'theirs' }, asked = [];
  const get = async (u) => { const f = String(u).split('/assets/')[1]; asked.push(String(u)); return f in online ? new Response(online[f]) : new Response('', { status: 404 }); };
  try {
    assert.deepEqual(await keepLast(dist, 'https://example.com/', get), ['main-old.js']);
    assert.equal(readFileSync(join(dir, 'main-old.js'), 'utf8'), 'old'); assert.equal(readFileSync(join(dir, 'same-1.js'), 'utf8'), 'mine');
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'files.json'), 'utf8')).sort(), ['main-new.js', 'same-1.js']);
    assert.ok(asked.every((u) => u.startsWith('https://example.com/assets/') && !u.includes('version')));
    assert.deepEqual(await keepLast(dist, 'https://example.com/', async () => { throw new Error('offline'); }), []);
  } finally { rmSync(dist, { recursive: true, force: true }); }
});
