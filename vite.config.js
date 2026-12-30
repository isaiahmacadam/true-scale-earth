// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import { defineConfig } from 'vite';
import mark from './tools/mark.mjs';
import number from './tools/number.mjs';
import icons from './tools/icons.mjs';
import comments, { notes, page } from './tools/comments.mjs';
import policy from './tools/policy.mjs';
import ahead from './tools/ahead.mjs';
import sketch from './tools/sketch.mjs';
import own from './tools/own.mjs';
import distant from './tools/distant.mjs';
import tight from './tools/tight.mjs';
import again from './tools/again.mjs';
import helpers from './tools/helpers.mjs';
import alone from './tools/alone.mjs';
// Relative paths, so a build runs from any folder or host. PLAIN_NAMES=1 drops the hashes from file names.
const plain = process.env.PLAIN_NAMES ? { entryFileNames: 'assets/[name].js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' } : {};
// Only the test website sets both flags. A local build and the daily release leave phone trials off.
const testSite = process.env.SITE === '1' && process.env.TEST === '1';
export default defineConfig({ base: './', define: { 'import.meta.env.TEST_SITE': testSite }, plugins: [own(), tight(), icons(), comments(), page(), sketch(), ahead(), mark(), distant(), number(), policy(), again(), helpers()], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rollupOptions: { output: plain } }, worker: { format: 'es', plugins: () => [alone(), notes()], rollupOptions: { output: plain } } });
