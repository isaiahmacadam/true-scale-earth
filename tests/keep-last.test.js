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
    assert.deepEqual(await keepLast(dist, 'https://example.com/', get), { kept: ['main-old.js'], missing: ['gone.js'] });
    assert.equal(readFileSync(join(dir, 'main-old.js'), 'utf8'), 'old'); assert.equal(readFileSync(join(dir, 'same-1.js'), 'utf8'), 'mine');
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'files.json'), 'utf8')).sort(), ['main-new.js', 'same-1.js']);
    assert.ok(asked.every((u) => u.startsWith('https://example.com/assets/') && !u.includes('version')));
    assert.deepEqual(await keepLast(dist, 'https://example.com/', async () => { throw new Error('offline'); }), { kept: [], missing: [] });
  } finally { rmSync(dist, { recursive: true, force: true }); }
});

test('a version of many parts is kept whole, also when the connection breaks off once', async () => {
  const dist = mkdtempSync(join(tmpdir(), 'keep-')), dir = join(dist, 'assets'); mkdirSync(dir); writeFileSync(join(dir, 'main-new.js'), 'new');
  const old = Array.from({ length: 700 }, (_, i) => `part-${i}.js`), failed = new Set();
  const get = async (u) => { const f = String(u).split('/assets/')[1]; if (f === 'files.json') return new Response(JSON.stringify(old)); if (f === 'part-5.js' && !failed.has(f)) { failed.add(f); throw new Error('broke off'); } return new Response(f); };
  try { assert.equal((await keepLast(dist, 'https://example.com/', get)).kept.length, old.length); } finally { rmSync(dist, { recursive: true, force: true }); }
});

test('half a file, a page in place of a program and a file that never comes are not kept, and the others still are', async () => {
  const dist = mkdtempSync(join(tmpdir(), 'keep-')), dir = join(dist, 'assets'); mkdirSync(dir); writeFileSync(join(dir, 'main-new.js'), 'new'); const tries = {};
  const torn = () => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(3)); c.error(new Error('broke off')); } })), page = () => new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } });
  const online = { 'files.json': (n) => n > 1 ? new Response(JSON.stringify(['good.js', 'torn.js', 'busy.js', 'busy.js', 'page.js', 'empty.js', 'part.js', 'late.js', 'never.js'])) : new Response('', { status: 503 }), 'good.js': () => new Response('good'), 'torn.js': (n) => n > 1 ? new Response('whole') : torn(), 'busy.js': (n) => n > 1 ? new Response('busy') : new Response('', { status: 503 }), 'page.js': page, 'empty.js': () => new Response(''), 'part.js': () => new Response('ha', { status: 206 }), 'late.js': () => new Promise((r) => setTimeout(() => r(new Response('late')), 100)) };
  const get = (u, { signal }) => { const f = String(u).split('/assets/')[1]; tries[f] = (tries[f] || 0) + 1; return online[f] ? Promise.resolve(online[f](tries[f])) : new Promise((r, no) => { const timer = setTimeout(() => r(new Response('too late')), 2000), stop = () => { clearTimeout(timer); no(signal.reason); }; if (signal.aborted) stop(); else signal.addEventListener('abort', stop); }); };
  try {
    const { kept, missing } = await keepLast(dist, 'https://example.com/', get, .5); assert.deepEqual(kept.sort(), ['busy.js', 'good.js', 'late.js', 'torn.js']); assert.deepEqual(missing.sort(), ['empty.js', 'never.js', 'page.js', 'part.js']);
    assert.equal(readFileSync(join(dir, 'torn.js'), 'utf8'), 'whole'); assert.deepEqual(readdirSync(dir).sort(), ['busy.js', 'files.json', 'good.js', 'late.js', 'main-new.js', 'torn.js']); assert.equal(tries['busy.js'], 2);
  } finally { rmSync(dist, { recursive: true, force: true }); }
});
