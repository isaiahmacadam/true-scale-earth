// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contributePage } from '../tools/contribute-page.mjs';
import { SITE, forAgents } from '../tools/for-agents.mjs';
import { LOVE, listed, models } from '../tools/next-steps.mjs';
import { privateIn } from '../tools/private.mjs';

const files = forAgents(), start = files['llms.txt'], WHO = listed(models(readFileSync('APPROVED_MODELS.md', 'utf8')));

test('an agent that gets only our address finds the page made for it, without running a program', () => {
  const plain = contributePage().html.replace(/<script[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, '');
  assert.ok(plain.indexOf(`${SITE}llms.txt`) < 200); assert.match(plain, new RegExp(`<a href="${SITE}llms.txt"`)); assert.match(plain, /id="say">Read https:\/\/truescale\.earth\/contribute\/ and tell me how I can help\.</);
  assert.match(readFileSync('index.html', 'utf8'), /<noscript>[^\n]*get started[^\n]*>https:\/\/truescale\.earth\/llms\.txt</, 'the address itself too, because some readers drop links'); assert.ok(start.indexOf('ask how to get started') < 900); assert.match(readFileSync('AGENTS.md', 'utf8'), /llms\.txt/);
});
test('the models come first, from the one list, and another model is sent back before it does anything', () => {
  assert.ok(start.includes(WHO)); assert.ok(start.indexOf(WHO) < start.indexOf('## 2.')); assert.ok(start.includes(LOVE)); assert.doesNotMatch(start, /\{[A-Z]+\}|undefined/);
  for (const [name, text] of Object.entries(files)) assert.ok(text.includes(WHO), name);
});
test('an agent learns to talk in plain words, with options, and not to ask twice', () => {
  const quotes = [...start.matchAll(/^> (.+)$/gm)].map((m) => m[1]).filter((q) => !q.startsWith('Real cities')); assert.ok(quotes.length > 6); assert.ok(readFileSync('AGENTS.md', 'utf8').includes(quotes[2]));
  assert.doesNotMatch(quotes.join(' '), /\b(claim|sorter|pull request|repo|repository|lane|pack|session|label|branch|fork)s?\b/i); assert.equal(quotes.filter((q) => /recommended/.test(q)).length, 3);
});
test('a chat begins with the wish or a very short welcome, and the rules stay with the agent', () => {
  const talk = start.split('### Guide, and keep the rules to yourself')[0], hello = talk.match(/very short welcome[^\n]*\n\n((?:>.*\n)+)/)[1]; assert.ok(hello.split(/\s+/).length < 110, 'very short'); assert.doesNotMatch(hello, /\b(must|never|not allowed|rules?|don't)\b/i);
  assert.ok(start.indexOf('Go straight there') < start.indexOf('Then a very short welcome')); assert.equal((talk.match(/^\d\. \*\*/gm) || []).length, 5, 'a few ways to help'); assert.match(start, /template=standard\.yml/);
  assert.doesNotMatch(start, /\]\((?!https?:|#)/, 'links work from the website too');
});
test('every question that is shown as an example decides one thing, recommends one answer first, and says where to hear or see what it is about', () => {
  const blocks = [...start.matchAll(/(?:^>.*\n?)+/gm)].map(([b]) => b).filter((b) => /^> 1\. /m.test(b)); assert.equal(blocks.length, 3);
  for (const b of blocks) { const options = b.match(/^> \d\. .+$/gm); assert.ok(options.length > 1 && options.length < 4, b); assert.match(options[0], /recommended/); assert.equal(options.filter((o) => /recommended/.test(o)).length, 1); assert.equal((b.match(/\?/g) || []).length, 1, b); if (/new sounds|Here is/.test(b)) assert.match(b, /\(link or file\)/, b); assert.doesNotMatch(b, /\b(diff|default|enable|preview|approval)\b/i); }
});
test('the model stands in what is sent in and never in the chat, and an agent says by itself when the work is in and the chat can be closed', () => {
  const agents = readFileSync('AGENTS.md', 'utf8'), sent = start.match(/### When it is sent in\n([\s\S]+?)\n###? /)[1], shown = sent.match(/(?:^>.*\n)+/m)[0];
  assert.match(agents, /Never write it in the chat/); assert.match(shown, /\(link\)/); assert.match(shown, /saved on GitHub/); assert.match(shown, /don't have to do anything/); assert.match(shown, /close this chat/); assert.match(sent, /git status/);
  for (const [, quote] of `${agents}\n${start}`.matchAll(/^> (.+)$/gm)) assert.doesNotMatch(quote, /AI model|app's? menu/);
  const texts = ['packs/README.md', 'docs/REVIEWS.md'].flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/```\n(Please[\s\S]+?)```/g)].map((m) => m[1]));
  assert.equal(texts.length, 3); for (const t of texts) { assert.match(t, /(never into|anywhere else in) our chat/); assert.match(t, /close this chat/); assert.doesNotMatch(t, /First say which model/); }
  for (const [name, t] of Object.entries(files)) assert.doesNotMatch(t, /First say which model|confirm it in your app|begin your answer with the line/, name);
});
test('every list leads to pages that are there, every open ask has one, and nothing in them is private', () => {
  const linked = new Set(); for (const text of Object.values(files)) for (const [, f] of text.matchAll(/https:\/\/truescale\.earth\/((?:for-agents\/|llms)[\w./-]+\.txt)/g)) { assert.ok(files[f], f); linked.add(f); }
  assert.deepEqual(Object.keys(files).filter((f) => f !== 'llms.txt' && !linked.has(f)), []); assert.ok(Object.keys(files).length > 100);
  for (const [name, text] of Object.entries(files)) { assert.deepEqual(privateIn(text), [], name); assert.ok(text.length < 40000, `${name} is too long to read in one go`); }
});
test('every place that somebody may name has a page with how far it is and what is free there', () => {
  const list = files['for-agents/places.txt'], at = (name) => files[list.match(new RegExp(`^- ${name}: https://truescale\\.earth/(\\S+)$`, 'm'))[1]];
  assert.match(at('Commercial Drive, Vancouver'), /joins the map once[\s\S]+commercial-drive\.05-grandview-park\.txt/); assert.match(at('Gastown, Vancouver'), /on the map already/); assert.match(at('Seattle'), /seattle\.data-check\.txt/); assert.equal(list.match(/^- /gm).length, Object.keys(files).filter((f) => f.includes('/place.')).length);
  assert.match(files['for-agents/vancouver.commercial-drive.05-grandview-park.txt'], /## Done when/);
});
test('whatever somebody has to give, there is a way in: a little, a lot, another city, or having to stop', () => {
  for (const say of [/I have lots of usage, you choose/, /ten minutes/, /I want to start Victoria/, /I have to stop/, /--give carry-on/, /label%3Acarry-on/, /when-you-have-to-stop/]) assert.match(start, say); assert.match(start, /shows? only on their own computer/, 'honest about what a new city shows');
  assert.ok(start.length < 40000, `llms.txt has ${start.length} characters`); const sessions = files['for-agents/sessions.txt']; assert.match(sessions, /label%3Acarry-on/); assert.match(sessions, /reaches every city at once/); assert.match(files['for-agents/questions-vancouver.txt'], /^## Why a building differs/m);
  assert.match(files['for-agents/victoria.data-check.txt'], /where-to-look-and-what-to-find-out[\s\S]+nothing of it can be seen in the game yet/); const guide = readFileSync('docs/BUILD_A_CITY.md', 'utf8'); for (const h of ['### Where to look, and what to find out', '### The first streets, in four parts']) assert.ok(guide.includes(h)); assert.ok(readFileSync('packs/README.md', 'utf8').includes('## When you have to stop'));
});
test('links to files of the project lead to files that are there', () => {
  for (const text of Object.values(files)) for (const [, f] of text.matchAll(/raw\.githubusercontent\.com\/[\w-]+\/[\w-]+\/main\/([\w./-]+\w)/g)) assert.ok(readFileSync(f, 'utf8').length, f);
  for (const [, f] of start.matchAll(/template=([\w-]+\.yml)/g)) assert.ok(readFileSync(`.github/ISSUE_TEMPLATE/${f}`, 'utf8').length);
  for (const id of ['ask', 'answer', 'link', 'date', 'model']) assert.match(readFileSync('.github/ISSUE_TEMPLATE/answer.yml', 'utf8'), new RegExp(`id: ${id}\\n`));
});
test('an agent finds the terms wherever it looks, says nothing while they are kept, and speaks up when something would break them', () => {
  const part = readFileSync('AGENTS.md', 'utf8').split('## When somebody uses our work in a project of their own')[1].split('\n## ')[0], short = start.split("## Your person wants to use our work")[1].split('\n## ')[0];
  for (const t of [part, short]) { assert.match(t, /Created by Isaiah Macadam/); assert.match(t, /under the same licence/); assert.match(t, /only for themselves/); assert.match(t, /not presented as official/); assert.match(t, /don't bring it up/); assert.match(t, /leave that part undone/i); }
  assert.match(part, /Speak up when something they want to publish would break one/); assert.equal(readFileSync('CLAUDE.md', 'utf8').trim(), '@AGENTS.md', 'one home for the rules, for agents that only read this file too');
});
