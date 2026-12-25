// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { build } from 'vite'; import alone from '../tools/alone.mjs'; import config from '../vite.config.js';

// a small worker with a part that is loaded later, built as the game is
async function made(part) {
  const dir = mkdtempSync(join(tmpdir(), 'alone-')), put = (f, text) => writeFileSync(join(dir, f), text); put('styles.js', 'export const STYLE = { brick: Math.random() };'); put('part.js', part); put('worker.js', "import { STYLE } from './styles.js'; onmessage = async () => postMessage((await import('./part.js')).dabs(STYLE));"); put('start.js', "import W from './worker.js?worker'; export const w = new W();");
  try { await build({ root: dir, configFile: false, logLevel: 'silent', build: { outDir: 'out', lib: { entry: join(dir, 'start.js'), formats: ['es'], fileName: 'start' } }, worker: { format: 'es', plugins: () => [alone()] } }); } finally { rmSync(dir, { recursive: true, force: true }); }
}
test('a part of a worker that would make Safari run the worker twice stops the build', async () => {
  await assert.rejects(made("import { STYLE } from './styles.js'; export const dabs = () => STYLE.brick;"), /run this worker twice/); await made('export const dabs = (STYLE) => STYLE.brick;');
});
test('the game is built with this check', () => assert.ok(config.worker.plugins().some((p) => p.name === 'worker-runs-once')));
