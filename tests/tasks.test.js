// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { NOW, about, ours, spots, tell } from '../tools/about.mjs';
import { COLUMNS, LOVE, QUALITY, listed, models, nextSteps } from '../tools/next-steps.mjs';
import { answers, claims, free, give, read, lowered, readAll, regions, weight, wrongDiff, wrongPacks, wrongRegions, wrongStep, wrongTasks, begun, why } from '../tools/tasks.mjs';
const root = new URL('..', import.meta.url).pathname;
const task = (id, o = {}) => read(`town/old/${id}`, `# ${id}\n\n- State: ${o.state || 'open'}\n- Size: ${o.size || 'small'}\n- Reach: ${o.reach || 'area'}\n- 3D: ${o.three || 'no'}\n${o.by ? `- By: ${o.by}\n` : ''}- After: ${o.after || 'nothing'}\n- Files: ${o.files || `\`packs/town/old/${id}.csv\``}\n\nText.\n\n## Done when\n\n- [ ] It is.\n`);

test('the real list is complete, and nobody shares a file', () => { const all = readAll(root); assert.ok(all.length > 20); assert.deepEqual([...wrongTasks(all), ...wrongRegions(regions(root)), ...wrongPacks(regions(root), root)], []); });
test('two tasks on one file are found, also through a folder', () => {
  const a = task('a', { files: '`packs/x/one.js`' }), b = task('b', { files: '`packs/x/*`' }); assert.match(wrongTasks([a, b])[0], /both change/);
  assert.deepEqual(wrongTasks([a, task('b', { files: '`packs/x/*`', after: 'a' })]), []);                 // one after the other is fine
  assert.deepEqual(wrongTasks([{ ...a, state: 'done', by: 'Robin' }, b]), []);
});
test('incomplete tasks, unknown names and circles are found', () => {
  assert.ok(wrongTasks([read('town/old/x', '# x\n')]).length >= 6); assert.match(wrongTasks([task('a', { after: 'zzz' })])[0], /doesn't exist/);
  assert.ok(wrongTasks([task('a', { after: 'b' }), task('b', { after: 'a' })]).some((w) => /waits for itself/.test(w)));
  assert.match(wrongTasks([task('a', { files: '`tools/limits.json`' })])[0], /not for a task/); assert.match(wrongTasks([task('a', { state: 'done' })])[0], /to thank/);
});
test('a claim ends after 7 days, and the first one counts', () => {
  const now = Date.parse('2027-01-20'), q = (number, who, made, last, name = 'town/old/a') => ({ number, user: { login: who }, created_at: made, updated_at: last, body: `### Task\n\n${name}\n\n### Which agent` });
  const held = claims([q(2, 'late', '2027-01-15', '2027-01-19'), q(1, 'first', '2027-01-14', '2027-01-18'), q(3, 'gone', '2027-01-01', '2027-01-10', 'town/old/b')], now);
  assert.equal(held.get('town/old/a').by, 'first'); assert.equal(held.has('town/old/b'), false);
  assert.deepEqual(claims([q(1, 'ada', '2027-01-14', '2027-01-18'), q(2, 'ben', '2027-01-15', '2027-01-19', 'town/old/a: the lamps')], now).get('town/old/a').also.map((h) => [h.by, h.part]), [['ben', 'the lamps']]);
  const all = [task('a'), task('b'), task('c', { after: 'b' })]; assert.deepEqual(all.filter((t) => free(t, all, held)).map((t) => t.id), ['town/old/b']);
});
test('a finished task may change only its own files, by the list from before', () => {
  const was = [task('a')], now = [task('a', { state: 'done', by: 'anonymous', files: '`src/main.js`' })];
  assert.deepEqual(wrongDiff(was, now, ['packs/town/old/a.csv', 'packs/town/old/tasks/a.md', 'CREDITS.md']), []);
  assert.equal(wrongDiff(was, now, ['src/main.js']).length, 1); assert.deepEqual(wrongDiff(was, was, ['src/main.js']), []);
});

test('the gaps in the city files become asks that stand alone', () => {
  const { asks, levels } = nextSteps(root.replace(/\/$/, '')), all = readAll(root); assert.equal(new Set([...asks, ...all].map((t) => t.id)).size, asks.length + all.length); assert.ok(asks.length > 50 && levels.length);
  for (const t of asks) { assert.match(t.id, /^[\w./-]+$/); assert.ok(t.title && t.text.length > 150 && !/undefined|NaN|\[object/.test(t.title + t.text), t.id); assert.ok(t.size === 'tiny' ? !t.files.length : t.files.length, t.id); }
  assert.deepEqual([...new Set(asks.map((t) => t.size))].filter((s) => !['tiny', 'small', 'large'].includes(s)), []);
});
test('everybody gets an ask that fits, and the ones that help most places come up more often', () => {
  const list = [task('one', { reach: 'place' }), task('all', { reach: 'everywhere' }), task('shape', { three: 'yes', reach: 'everywhere' }), task('long', { size: 'large' })], n = { one: 0, all: 0 };
  for (let k = 0; k < 90; k++) n[give(list, 'small', { no3d: true, random: () => k / 90 }).title]++; assert.ok(n.one > 0 && n.all > 5 * n.one); assert.equal(give(list, 'large').title, 'long');
  assert.equal(give(list, 'tiny'), undefined); assert.equal(give(list, 'small', { inside: 'elsewhere' }), undefined);
});
test('real details come first, and a place that was begun is finished before the next one starts', () => {
  const all = [...readAll(root).filter((t) => t.state === 'open'), ...nextSteps(root.replace(/\/$/, '')).asks], sum = (l) => l.reduce((n, t) => n + weight(t), 0);
  for (const size of ['tiny', 'small', 'medium']) { const fit = all.filter((t) => t.size === size); assert.ok(sum(fit.filter((t) => t.detail)) > .75 * sum(fit), size); }
  const a = task('a'); assert.ok(weight({ ...a, begun: true }) > weight(a)); assert.ok(weight({ ...a, detail: true }) > weight(a));
});
test('every text that an agent copies says what we would love most, in the same words', () => {
  const read = (f) => readFileSync(root + f, 'utf8'), texts = [...read('packs/README.md').matchAll(/```\n(Please[\s\S]+?)```/g)].map((m) => m[1]); assert.equal(texts.length, 2); for (const t of texts) assert.ok(t.includes(QUALITY));
  assert.ok(QUALITY.startsWith(LOVE)); assert.ok(read('docs/REVIEWS.md').match(/```\n(Please[\s\S]+?)```/)[1].includes(LOVE)); for (const t of nextSteps(root.replace(/\/$/, '')).asks) if (t.size === 'tiny') { assert.ok(t.text.includes(LOVE), t.id); assert.match(t.text, /^Check your own model and version first\. .+never into our chat/, t.id); }
  const list = listed(models(read('APPROVED_MODELS.md'))); assert.match(list, /^Claude Opus 5\.6 or higher, GPT Astra 6\.3 or higher and /); assert.ok(read('docs/REVIEWS.md').includes(`Only ${list} may review`)); for (const t of texts) assert.ok(/^1\. Check your own model and version against APPROVED_MODELS\.md/m.test(t) && t.includes('"AI model: '));
  for (const f of ['answer', 'mistake']) assert.ok(read(`.github/ISSUE_TEMPLATE/${f}.yml`).includes(LOVE), f); assert.ok(read('.github/ISSUE_TEMPLATE/claim.yml').includes(LOVE.split('. ')[0]), 'short, because whoever starts should start');
});
test('a city that the project builds itself is offered to nobody, under any name of its parts', () => {
  const home = root.replace(/\/$/, ''), real = regions(home), all = { regions: real, spots: spots(home), tasks: nextSteps(home).asks }, ones = real.flatMap((r) => r.cities).filter((c) => c.ours); assert.ok(ones.some((c) => c.id === 'victoria'));
  for (const c of ones) { assert.ok(!all.tasks.some((t) => t.id.startsWith(`${c.id}/`)), c.id); for (const n of [c.id, c.name, ...(c.also || [])]) { const f = about(n, all), p = f.places.find((p) => p.id === c.id); assert.ok(p, n); assert.match(p.now, new RegExp(`choose another place[\\s\\S]+issues/${c.ours}$`)); } }
  for (const t of ['victoria/data-check', 'Victoria/data-check', 'victoria/skeleton: ground', 'sooke/data-check', 'greater-victoria/data-check', 'new city Sooke', 'New city: Victoria, BC', 'Victoria BC', 'Saanich, British Columbia, Canada']) { assert.equal(ours(t, real)?.id, 'victoria', t); assert.match(about(t, all).places[0].now, /choose another place/, t); }
  for (const t of ['vancouver/victoria-drive', 'new city Victoria, Seychelles', 'new city Nanaimo', 'nanaimo/data-check', 'new city Sidney, Ohio', 'new city Sidney/Ohio', 'new city Highland', 'Highland', '']) { assert.equal(ours(t, real), undefined, t); assert.ok(!about(t, all).places.some((p) => p.id === 'victoria'), t); }
});
test('an exact city id wins, and a named centre does not mean its streets are built', () => {
  const town = { id: 'bay', name: 'Greater Bay', state: 'idea' }, other = { id: 'north', name: 'North', places: [{ id: 'bay-road', name: 'Bay Road', state: 'open' }] };
  const published = new Set(), find = (name) => about(name, { published, regions: [{ cities: [other, town] }], tasks: [], spots: [{ id: 'bay/Centre', name: 'Centre, Greater Bay', at: [0, 0] }] }).places;
  assert.deepEqual(find('bay').map((p) => p.id), ['bay']);
  assert.equal(find('Centre')[0].now, NOW.check);
  town.state = 'data-checked'; assert.equal(find('Centre')[0].now, NOW.checked);
  town.ours = 123; assert.equal(find('Centre')[0].now, find('bay')[0].now);
  delete town.ours; town.state = 'core-started';
  assert.equal(find('Centre')[0].now, NOW.local); assert.equal(find('bay')[0].now, NOW.local);
  published.add('bay');
  assert.equal(find('Centre')[0].now, NOW['under-way']); assert.equal(find('bay')[0].now, NOW.city);
});

test('"I want to build Kitsilano" leads to what is free there, and an unknown name to a way to begin', () => {
  const home = root.replace(/\/$/, ''), all = { regions: regions(home), spots: spots(home), tasks: nextSteps(home).asks }, find = (name, o) => about(name, { ...all, ...o }), ids = (f) => f.tasks.map((t) => t.id);
  const kits = find('Kitsilano'); assert.equal(kits.places.length, 1); assert.ok(kits.tasks.length && kits.tasks.some((t) => !/kitsilano/i.test(t.id + t.title)), 'also by where it is on the map'); assert.deepEqual(find('kitsilano', { held: new Map([[ids(kits)[0], {}]]) }).taken.map((t) => t.id), ids(kits).slice(0, 1));
  assert.deepEqual(find('victoria').places.map((p) => p.id), ['victoria']); assert.match(find('Gastown').places[0].now, /on the map already/); assert.match(find('Seattle').places[0].now, /open data/); assert.deepEqual(ids(about('boats', { regions: [], tasks: [task('better-boat')] })), [task('better-boat').id]);
  for (const r of all.regions) for (const c of r.cities) for (const p of c.places || []) assert.ok(NOW[p.state], p.state); assert.match(tell('Tokyo', find('Tokyo'), 'a/b'), /open data[\s\S]+template=idea\.yml/); assert.deepEqual(find('?!').tasks, []);
});
test('a better source replaces a weaker one, and never the other way round', () => {
  const box = [[0, 0], [10, 0], [10, 10], [0, 10]], city = (all, pier) => ({ town: { areas: [{ name: 'Town', outline: 'all', label: all }, ...(pier ? [{ name: 'Pier', outline: box, label: pier }] : [])] } });
  assert.deepEqual(lowered(city('mapped', 'estimated'), city('measured', 'measured')), []); assert.deepEqual(lowered(city('mapped', 'estimated'), city('mapped')), [], 'the whole town is surer than the pier was'); assert.match(lowered(city('mapped', 'measured'), city('mapped'))[0], /Pier: was measured and would be mapped/); assert.match(lowered(city('measured'), city('estimated'))[0], /report with a link/); assert.match(lowered(city('mapped'), {})[0], /gone/);
});
test('answers are counted for each ask', () => { const q = (id) => ({ body: `### Ask\n\n${id}\n\n### Answer\n\nx` }), n = answers([q('a/scan/-3_4'), q('a/scan/-3_4'), q('b/story/x'), { body: null }]); assert.equal(n.get('a/scan/-3_4'), 2); assert.equal(n.get('b/story/x'), 1); });
test('facts about a street are complete, and never from a map that we may not use', () => {
  const file = (row) => `${COLUMNS}\n${row}\n`, name = 'homer-street_6_-2.csv', ok = '49.28305,-123.11098,500,4,brick,#8f4a37,bakery,round corner,https://commons.wikimedia.org/a,Robin,2026-05,,,';
  assert.deepEqual(wrongStep(name, file(ok)), []); assert.deepEqual(wrongStep(name, file('49.28305,-123.11098,,,,,,,,,,,,')), []);
  for (const [a, b] of [['#8f4a37', 'red'], ['brick', 'marzipan'], ['2026-05', 'May'], [',Robin', ','], ['commons.wikimedia.org/a', 'www.google.com/maps/@1'], [',,,', ',https://b.org,Robin,2026,'], ['bakery', 'bakery, cafe'], ['49.28305', '49.2']]) assert.ok(wrongStep(name, file(ok.replace(a, b))).length, b);
  assert.ok(wrongStep('photo.png', '').length); assert.ok(wrongStep(name, 'a,b\n').length);
});
test('anybody may start any city, and what stands behind it is known before the first street', () => {
  const r = (c) => wrongRegions([{ cities: [{ id: 'x', state: 'core-started', at: [0, 0], maintainer: 'a', position: 'b', heights: 'c', ...c }] }]); assert.deepEqual(r({}), []); assert.match(r({ heights: '' })[0], /heights are measured from/); assert.match(r({ maintainer: null })[0], /needs a maintainer/); assert.deepEqual(r({ state: 'data-checked', maintainer: null }), [], 'checking the data is no duty for later');
  const dir = root.replace(/\/$/, ''), all = regions(root).flatMap((q) => q.cities), checks = nextSteps(dir).asks.filter((a) => a.id.endsWith('/data-check')); assert.equal(checks.length, all.filter((c) => c.state === 'idea' && !c.ours).length); for (const a of checks) assert.match(a.text, /[Ss]tage 1 can follow as soon as this is accepted[\s\S]+Good place to stop/, a.id);
});
test('what somebody had to leave is offered first, and says how to carry on', () => {
  const q = (issue, task, label, more = {}) => ({ number: issue, user: { login: 'ada' }, body: `### Task\n\n${task}\n\n### More\n\nx`, labels: [{ name: 'claim' }, { name: label }], created_at: '2027-01-14', updated_at: '2027-01-19', ...more }), now = Date.parse('2027-01-20');
  assert.deepEqual([...begun([q(3, 'town/old/a', 'carry-on'), { ...q(9, 'x', 'carry-on'), body: null, pull_request: {} }])], [['town/old/a', [{ by: 'ada', issue: 3, pull: false }]], ['issues/9', [{ by: 'ada', issue: 9, pull: true }]]]); assert.equal(begun([q(3, 'town/old/a: the leaves', 'carry-on')]).get('town/old/a')[0].part, 'the leaves');
  assert.deepEqual([...claims([q(3, 'town/old/a', 'carry-on'), q(4, 'town/old/b', 'passed-on')], now).keys()], [], 'it is free'); assert.equal(claims([q(3, 'town/old/a', 'passed-on'), q(4, 'town/old/a', 'taken', { user: { login: 'ben' } })], now).get('town/old/a').by, 'ben');
});
test('a guess to settle says what the game shows today, where that comes from and where it stands, under a title that means something alone', () => {
  const dir = root.replace(/\/$/, ''), all = nextSteps(dir).asks.filter((a) => a.id.includes('/guess/')); assert.ok(all.length > 5); assert.equal(new Set(all.map((a) => a.title)).size, all.length);
  for (const a of all) {
    const [, f, line] = a.text.match(/blob\/main\/(cities\/[\w/-]+\.json)#L(\d+)/), guess = a.text.match(/\n\n"([\s\S]+?)"\n\n/)[1]; assert.ok(readFileSync(`${dir}/${f}`, 'utf8').split('\n')[line - 1].includes(JSON.stringify(guess).slice(1, -1)), a.id);
    assert.match(a.title, /^[^.]+\. To settle: \S.{5,}/); assert.ok(a.title.length < 200, a.title); assert.match(a.text, /One part is answered/); assert.doesNotMatch(a.text, /undefined|\[object/);
  }
  assert.ok(all.filter((a) => /What the game has today/.test(a.text)).length > all.length * .7); assert.ok(all.filter((a) => /Where the rest comes from/.test(a.text)).length > all.length * .6);
});
test('every ask says why it is worth the time, counted from the list, and work that players see soon comes up more often', () => {
  const all = [...readAll(root).filter((t) => t.state === 'open'), ...nextSteps(root.replace(/\/$/, '')).asks]; for (const t of all.filter((t) => ['medium', 'large'].includes(t.size))) assert.ok(why(t, all).length > 20 || t.three === 'no', t.id);
  const a = task('town/new/a'); assert.ok(weight({ ...a, detail: true, later: 'New' }) < weight({ ...a, detail: true })); assert.match(why({ ...a, later: 'New' }, []), /as soon as New joins the map/); assert.match(why({ ...a, left: [{}] }, []), /began it already/);
  const drive = readAll(root).find((t) => t.id === 'vancouver/commercial-drive/10-street'); assert.equal(drive.later, 'Commercial Drive');
});

test('every holiday is a file of its own with a source, and a city that is open for building is asked for its own days', () => {
  const dir = root.replace(/\/$/, ''), all = readAll(root), days = all.filter((t) => t.id.includes('/holidays/')); assert.ok(days.length > 5);
  for (const t of days.filter((t) => t.three === 'yes')) { assert.equal(t.files.filter((f) => /^cities\/[\w-]+\/festive\/[\w-]+\.json$/.test(f)).length, 1, t.id); assert.match(t.text, /\]\(https:\/\//, `${t.id} needs a source`); }
  const asked = nextSteps(dir).asks.filter((a) => a.id.endsWith('/holidays')).map((a) => a.id.split('/')[0]), building = regions(root).flatMap((r) => r.cities).filter((c) => c.building).map((c) => c.id);
  for (const c of building) assert.ok(asked.includes(c) !== days.some((t) => t.id.startsWith(`${c}/`)), `${c}: a tiny question, or a pack of its own`);
});

test('a city that is open for building is asked who lives there, until its people are written down', () => {
  const dir = root.replace(/\/$/, ''), asks = nextSteps(dir).asks.filter((a) => a.id.endsWith('/people')), building = regions(root).flatMap((r) => r.cities).filter((c) => c.building);
  assert.deepEqual(asks.map((a) => a.id).sort(), building.filter((c) => !existsSync(`${dir}/packs/${c.id}/people.md`) && !existsSync(`${dir}/cities/${c.id}/people.json`)).map((c) => `${c.id}/people`).sort());
  for (const a of asks) assert.match(a.text, /never say which streets or homes belong to which people/);
});
