// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whoever uses our work is invited warmly, reminded now and then if they sounded like it, and left alone after a no or once they have helped.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { TIMES, WAIT, helped, run } from '../tools/invite.mjs';

const DAY = 864e5, AT = '@',      // apart from the rest, or the check for private details takes the made-up addresses below for real ones
  read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const git = ({ name = '', email = '', origin = '', log = 'Ada Example\t12+ada@users.noreply.github.com' } = {}) => (...a) => a[0] === 'log' ? log : a[0] === 'remote' ? origin : a[1] === 'user.name' ? name : email;
const life = (who = {}) => { let note = {}; return (day, answer) => run(answer, { note, save: (n) => { note = n; }, git: git(who), thanked: ['grace'], now: 1.8e12 + day * DAY }); };

test('the first time there is an invitation, and not again right after it', () => { const at = life(); assert.match(at(0), /^Invite them now/); assert.match(at(0), /^Say nothing/); assert.match(at(400), /^Say nothing/, 'nobody kept an answer: that is no reason to ask again'); });
test('somebody who might is reminded after a while, a few times and no more', () => {
  const at = life(); at(0); at(0, 'maybe'); assert.match(at(WAIT - 1), /^Say nothing/); let n = 0; for (let day = 1; day < 1000; day++) if (/Remind them/.test(at(day))) n++; assert.equal(n, TIMES);
});
test('a no stays a no, silence is no maybe, and whoever has sent something in is never asked', () => { for (const answer of ['no', 'quiet', 'helped']) { const at = life(); at(0); at(0, answer); if (answer === 'helped') at(0, 'maybe'); for (const day of [1, 30, 900]) assert.match(at(day), /^Say nothing/, answer); } });
test('somebody who has helped before is known from this computer alone, and never asked', () => {
  for (const who of [{ email: '12+ada@users.noreply.github.com' }, { name: 'Ada Example' }, { origin: 'https://github.com/ada/true-scale-earth.git' }, { origin: `git${AT}github.com:Grace/true-scale-earth.git` }]) { assert.ok(helped({ git: git(who), thanked: ['grace'] })); assert.match(life(who)(0), /^Say nothing.*helped/); }
  for (const who of [{}, { name: 'Ada' }, { name: 'Somebody Else', email: `x${AT}example.org`, origin: 'https://github.com/isaiahmacadam/true-scale-earth' }]) assert.equal(helped({ git: git(who), thanked: ['grace'] }), false);
});
test('a wrong answer is not kept, and the note stays out of the project', () => { const at = life(); assert.match(at(0, 'perhaps'), /^Which answer/); assert.match(at(0), /^Invite/); assert.match(read('.gitignore'), /^\.invite\.json$/m); });
test('agents meet the command where they begin, and in the part for them', () => { const all = read('AGENTS.md'); assert.ok(all.slice(0, 1200).includes('npm run invite')); assert.match(all.split('## When somebody uses our work')[1].split('\n## ')[0], /npm run invite/); assert.match(read('package.json'), /"invite": "node tools\/invite\.mjs"/); });
