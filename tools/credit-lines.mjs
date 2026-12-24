// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every source file begins with one line that says who made the project and which licence counts. This adds the line where it is missing.
// usage: node tools/credit-lines.mjs           adds it
//        node tools/credit-lines.mjs --check   only names the files without it
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { AUTHOR } from '../src/settings.js';

export const LINE = `True Scale Earth, © 2026 ${AUTHOR} and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md`;
const begin = (file) => /\.css$/.test(file) ? `/* ${LINE} */` : `${/\.py$/.test(file) ? '#' : '//'} ${LINE}`;
export const credited = (file, text) => text.startsWith('#!') ? text.replace(/\n/, () => `\n${begin(file)}\n`) : `${begin(file)}\n${text}`;
export const without = (root = new URL('..', import.meta.url)) => execFileSync('git', ['ls-files', '*.js', '*.mjs', '*.py', '*.css'], { cwd: root, encoding: 'utf8' }).split('\n').filter((f) => f && !readFileSync(new URL(f, root), 'utf8').slice(0, 400).includes(LINE));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = without(), root = new URL('..', import.meta.url);
  if (process.argv.includes('--check')) { if (files.length) console.log(`WRONG ${files.length} source files don't begin with the credit line. Run: node tools/credit-lines.mjs\n      ${files.slice(0, 12).join('\n      ')}`); else console.log('ok    every source file begins with the credit line'); process.exitCode = files.length ? 1 : 0; }
  else { for (const f of files) writeFileSync(new URL(f, root), credited(f, readFileSync(new URL(f, root), 'utf8'))); console.log(`${files.length} files got the credit line`); }
}
