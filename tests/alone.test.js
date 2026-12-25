// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { build } from 'vite'; import alone from '../tools/alone.mjs'; import { asked } from '../tools/again.mjs'; import { part } from '../src/core/patient.js'; import config from '../vite.config.js';

// a small worker with a part that is loaded later, built as the game is
async function made(part) {
  const dir = mkdtempSync(join(tmpdir(), 'alone-')), put = (f, text) => writeFileSync(join(dir, f), text); put('styles.js', 'export const STYLE = { brick: Math.random() };'); put('part.js', part); put('worker.js', "import { STYLE } from './styles.js'; onmessage = async () => postMessage((await import('./part.js')).dabs(STYLE));"); put('start.js', "import W from './worker.js?worker'; export const w = new W();");
  try { await build({ root: dir, configFile: false, logLevel: 'silent', build: { outDir: 'out', lib: { entry: join(dir, 'start.js'), formats: ['es'], fileName: 'start' } }, worker: { format: 'es', plugins: () => [alone()] } }); } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('a part of a worker that would make Safari run the worker twice stops the build', async () => {
  await assert.rejects(made("import { STYLE } from './styles.js'; export const dabs = () => STYLE.brick;"), /run this worker twice/); await made('export const dabs = (STYLE) => STYLE.brick;');
});
test('the game is built with this check', () => assert.ok(config.worker.plugins().some((p) => p.name === 'worker-runs-once')));
test('a part that is loaded later is asked for again, by another address too, unless others import it directly', async () => {
  const chunk = (fileName, code, imports = []) => ({ type: 'chunk', fileName: `assets/${fileName}`, code, imports }), files = { a: chunk('a.js', "x(()=>import(`./b.js`),1);import('./c.js')", ['assets/c.js']), b: chunk('b.js', ''), c: chunk('c.js', '') };
  assert.equal(asked(files), 1); assert.equal(files.a.code, "x(()=>import(`./b.js`).catch(globalThis.part(`b.js`)),1);import('./c.js')");
  const went = [], none = new TypeError('Importing a module script failed.'), get = (ok) => async (f) => { went.push(f); if (!f.endsWith(ok)) throw none; return 1; }; assert.equal(await part('b.js', get('?again'), [1, 1])(none), 1); assert.deepEqual(went, ['./b.js', './b.js?again']);
  await assert.rejects(part('b.js', get('never'), [1, 1])(none), none); went.length = 0; await assert.rejects(part('b.js', get(''), [1, 1])(new ReferenceError('a fault in it')), /a fault/); assert.equal(went.length, 0);
});
