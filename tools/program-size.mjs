// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The size of the built program, compressed: what everybody waits for before the start, and each part that is loaded later, by itself.
import { readFileSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { gzipSync } from 'node:zlib';

// files: { name: code }, entry: the one that the page loads. The start is that file, main.js, and all they need before they can run.
export function programSize(files, entry) {
  const start = new Set(), add = (f) => { if (!(f in files) || start.has(f)) return; start.add(f); for (const m of files[f].matchAll(/(?:\bfrom|\bimport)\s*["'`]\.\/([^"'`]+)["'`]/g)) add(m[1]); };
  add(entry); const main = Object.keys(files).filter((f) => /^main\b/.test(f)).sort((a, b) => a.length - b.length)[0];       // not a model whose name begins with main
  if (!start.size || !main) throw new Error('the build has no start file or no main.js'); add(main);
  const kb = (f) => gzipSync(files[f]).length / 1e3; return { start: [...start].reduce((n, f) => n + kb(f), 0), parts: Object.keys(files).filter((f) => !start.has(f)).map((f) => [f, kb(f)]).sort((a, b) => b[1] - a[1]) };
}
export function builtProgram(dist = 'dist') {
  const entry = readFileSync(`${dist}/index.html`, 'utf8').match(/<script[^>]+src="([^"]+\.js)"/)?.[1]; return programSize(Object.fromEntries(readdirSync(`${dist}/assets`).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(`${dist}/assets/${f}`, 'utf8')])), basename(entry || ''));
}
