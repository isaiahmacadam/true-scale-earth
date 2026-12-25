// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The start page stands in index.html, so that it is there at once, and ui.js draws it again with the keys. Nobody should see the change.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { HELP } from '../src/settings.js'; import { CREDIT, PLEDGE } from '../src/ui/credit.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), sheet = (t) => t.match(/<section class="start">[\s\S]*?<\/section>/)[0], drawn = sheet(read('src/ui/ui.js'));

test('the page shown first is the page the game draws, without the keys', () => {
  const same = drawn.replace(/<button class="how"[\s\S]*?<\/button>/, '').replace(/ style="[^"]*"/, '').replace('class="pick" aria-expanded="false"', 'class="pick" disabled').replace('class="news" aria-expanded="false"', 'class="news" disabled').replace("${root.querySelector('.news')?.innerHTML || ''}", '<!--version-->').replace('${esc(man.name)}', 'Vancouver').replace(/\$\{esc\(man\.greeting \|\| '(.*?)'\)\}/, '$1').replace('${HELP}', HELP).replace('${CREDIT}', CREDIT).replace('${PLEDGE}', PLEDGE).replace(/>\s+</g, '><');
  assert.equal(sheet(read('index.html')).replace('<!--credit-->', CREDIT), same);
});

test('the list of cities says how to bring the next one', () => { const at = read('src/ui/ui.js').match(/\$\{SOURCE\}\/blob\/main\/(docs\/\w+\.md)/)[1]; assert.match(read(at), /^# /m); });

test('keys and buttons fill two columns of at most seven rows, each key once', () => {
  for (const kind of ['kb', 'pb']) { const list = read('src/ui/ui.js').match(new RegExp(`<div class="${kind}">(.*?)</div>`))[1], keys = [...list.matchAll(/<p><kbd>(.+?)<\/kbd> (.+?)<\/p>/g)]; assert.ok(keys.length > 7 && keys.length <= 14, `${kind}: ${keys.length}`); assert.equal(new Set(keys.map((k) => k[1])).size, keys.length); for (const [, , what] of keys) assert.ok(what.length <= 22, `"${what}" is too long for a small phone`); }
});
