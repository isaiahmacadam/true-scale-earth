// The name of the person who created the project stays in every place where people and programs look for it. LICENSE-EXCEPTION.md asks for that.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { AUTHOR, HANDLE, PROFILE, SOURCE, X } from '../src/settings.js'; import { CREDIT } from '../tools/comments.mjs'; import { contributePage } from '../tools/contribute-page.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('the creator is named on the pages, in the licence and in the finished files', () => {
  assert.equal(AUTHOR, 'Isaiah Macadam');
  for (const f of ['LICENSE-EXCEPTION.md', 'LICENSE-DATA.md', 'CREDITS.md', 'README.md', 'package.json']) assert.ok(read(f).includes(AUTHOR), f);
  for (const n of AUTHOR.split(' ')) assert.ok(read('CITATION.cff').includes(n), 'CITATION.cff');
  const page = read('index.html'); assert.ok(page.includes(`<meta name="author" content="${AUTHOR}">`)); assert.match(page, new RegExp(`Created by <a href="${PROFILE}"[^>]*>${AUTHOR}</a>, <a href="${X}"[^>]*>${HANDLE}</a>`));
  assert.match(read('src/ui/ui.js'), /Created by <a href="\$\{PROFILE\}"[^>]*>\$\{AUTHOR\}/); assert.match(read('src/start.js'), /Created by \$\{AUTHOR\}/); assert.ok(CREDIT.startsWith('/*!') && CREDIT.includes(AUTHOR) && CREDIT.includes(SOURCE));
  const { html } = contributePage(); assert.match(html, /Created by <a[^>]*id="author"/); assert.ok(html.includes(AUTHOR));
});
