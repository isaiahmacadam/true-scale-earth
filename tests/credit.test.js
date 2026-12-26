// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The name of the person who created the project stays in every place where people and programs look for it. LICENSE-EXCEPTION.md asks for that.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { AUTHOR, LINKS, SOURCE } from '../src/settings.js'; import { CREDIT as SHOWN, PLEDGE } from '../src/ui/credit.js'; import { CREDIT, page } from '../tools/comments.mjs'; import { tags } from '../tools/policy.mjs'; import { contributePage } from '../tools/contribute-page.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('the creator is named on the pages, in the licence and in the finished files', () => {
  assert.equal(AUTHOR, 'Isaiah Macadam');
  for (const f of ['LICENSE-EXCEPTION.md', 'LICENSE-DATA.md', 'CREDITS.md', 'README.md', 'package.json']) assert.ok(read(f).includes(AUTHOR), f);
  for (const n of AUTHOR.split(' ')) assert.ok(read('CITATION.cff').includes(n), 'CITATION.cff');
  assert.ok(read('index.html').includes(`<meta name="author" content="${AUTHOR}">`)); assert.ok(page().transformIndexHtml(read('index.html')).includes(`<p class="by">${SHOWN}</p>`)); for (const f of ['ui', 'about']) assert.equal(read(`src/ui/${f}.js`).match(/class="by">\$\{CREDIT\}/g)?.length, 1, `${f}.js: the start page is drawn again by ui.js, About this city by about.js`);
  assert.ok(SHOWN.startsWith(`Created by ${AUTHOR}`)); for (const to of Object.values(LINKS)) assert.ok(SHOWN.includes(`href="${to}"`));
  assert.deepEqual([...read('README.md').match(/Created by \*\*.+\n(.*)/)[1].matchAll(/\[(.+?)\]\((.+?)\)/g)].map((m) => [m[1], m[2]]), Object.entries(LINKS), 'README.md and LINKS in settings.js name different links');
  assert.match(read('README.md'), new RegExp(`^# True Scale Earth\\n\\nCreated by \\*\\*${AUTHOR}`)); for (const f of ['AGENTS.md', 'CONTRIBUTING.md', 'site/llms.txt']) assert.ok(read(f).slice(0, 600).includes(AUTHOR), f); assert.ok(JSON.stringify(tags()).includes(`created by ${AUTHOR}`), 'the preview of a link to the game');
  assert.match(read('src/start.js'), /Created by \$\{AUTHOR\}/); assert.ok(CREDIT.startsWith('/*!') && CREDIT.includes(AUTHOR) && CREDIT.includes(SOURCE));
  assert.ok(contributePage().html.includes(SHOWN));
  assert.ok(read('index.html').includes(`<p class="by open">${PLEDGE}</p>`)); assert.ok(read('README.md').includes(PLEDGE[0].toLowerCase() + PLEDGE.slice(1)));
});
test('whoever films the game finds the credit line, and where the terms stand', () => {
  const terms = read('LICENSE-EXCEPTION.md'), to = '#films-videos-streams-and-pictures';
  assert.ok(terms.includes(`"Filmed in True Scale Earth, created by ${AUTHOR}: https://truescale.earth. Map data © OpenStreetMap contributors: https://openstreetmap.org/copyright"`));
  assert.ok(terms.includes('\n## Films, videos, streams and pictures\n')); for (const f of ['README.md', 'src/ui/about.js']) assert.ok(read(f).includes(`LICENSE-EXCEPTION.md${to}`), f);
});
