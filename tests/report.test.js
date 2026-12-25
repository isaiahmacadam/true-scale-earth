// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Reports from players: they say what is needed to find the place again, show everything that is sent, and are never lost on the way. And the inbox takes nothing else.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { KINDS, STUCK, base64, device, github, inbox, list, send, shelf, text, title } from '../src/core/reports.js'; import { MOST, clean } from '../inbox/rules.js'; import { PAGE } from '../inbox/page.js'; import { HOME, INBOX, SOURCE } from '../src/settings.js'; import { policy } from '../tools/policy.mjs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), facts = [['Place', 'Denman Street, English Bay, Vancouver'], ['Spot', 'x 1.0  y 2.0'], ['Device', 'Mac, Safari 26.1']], one = { id: 5, kind: 'wrong', note: 'The railing is green.', facts, picture: new Uint8Array([255, 216, 255, 224]) };

test('the device is named in plain words, and nothing in it points to one person', () => {
  const S = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1', M = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15', W = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
  for (const [userAgent, maxTouchPoints, want] of [[S, 5, 'iPhone, Safari 26.1'], [M, 0, 'Mac, Safari 26.1'], [M, 5, 'iPad, Safari 26.1'], [W, 0, 'Windows, Chrome 143'], [`${W} Edg/143.0.0.0`, 0, 'Windows, Edge 143'], ['Mozilla/5.0 (Windows NT 10.0; rv:146.0) Gecko/20100101 Firefox/146.0', 0, 'Windows, Firefox 146'], [S.replace('Version/26.1 ', 'CriOS/143.0.1 '), 5, 'iPhone, Chrome 143'], [`${S} Instagram 400.0`, 5, 'iPhone, inside Instagram'], ['Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36', 5, 'Android phone, Chrome 143'], ['', 0, 'Unknown device, unknown browser']]) assert.equal(device({ userAgent, maxTouchPoints }), want);
});
test('only what is known goes along', () => assert.deepEqual(list([['A', 0], ['B', 'x'], ['C', undefined], ['D', '']]), [['B', 'x']]));
test('a report reads as text by itself, one or several', () => {
  assert.equal(title(one), 'Not accurate, Denman Street, English Bay, Vancouver'); assert.equal(title({ kind: STUCK, facts: [] }), 'Trouble loading'); assert.equal(title({ kind: null, facts: [] }), 'Report');
  assert.match(text([one]), /^Not accurate, .*\nThe railing is green\.\nPlace: Denman Street/); assert.match(text([one, { ...one, note: '' }]), /^1\. Not[\s\S]*\n\n2\. Not/);
});
test('each kind opens a form on GitHub that exists, with fields that exist, and an address that GitHub opens', () => {
  for (const kind of [...Object.keys(KINDS), STUCK, null]) for (const note of ['short', 'é "quoted" & <b>\n'.repeat(120)]) { const u = new URL(github({ ...one, kind, note })), form = read(`.github/ISSUE_TEMPLATE/${u.searchParams.get('template')}`); assert.ok(u.href.startsWith(SOURCE)); assert.ok(u.href.length <= 6000, `${u.href.length}`); for (const k of u.searchParams.keys()) if (k !== 'template') assert.match(form, new RegExp(`id: ${k}\\n`)); assert.doesNotThrow(() => decodeURIComponent(u.search)); }
});
test('what has arrived is gone from the device, and what has not stays', async () => {
  const s = shelf(null); s.kept = false; for (const id of [1, 2, 3]) await s.keep({ ...one, id }); const seen = [], get = async (u, o) => { seen.push([u, JSON.parse(o.body)]); return { ok: seen.length < 2 }; };
  assert.deepEqual((await s.all()).map((r) => r.id), [3, 2, 1]); assert.equal(await send(await s.all(), s, { to: 'https://in.example/', get }), 1); assert.deepEqual((await s.all()).map((r) => r.id), [2, 1]); assert.equal(seen[0][0], 'https://in.example/report');
  assert.deepEqual(Object.keys(seen[0][1]).sort(), ['facts', 'id', 'kind', 'note', 'picture'], 'nothing is sent that the sheet does not show'); assert.equal(await send(await s.all(), s, { to: 'https://in.example/', get: () => Promise.reject(new Error('offline')) }), 0); assert.equal(await send([one], s, { to: '' }), 0);
});
test('a browser that keeps nothing holds the reports until the page closes, and says so', async () => { const s = shelf({ open() { throw new Error('not allowed'); } }); await s.keep(one); assert.equal(s.kept, false); assert.equal((await s.all()).length, 1); await s.drop(one.id); assert.equal((await s.all()).length, 0); });
test('only the website has an inbox, and it is the one that takes its reports', () => {
  const box = 'https://in.example/', from = JSON.parse(read('inbox/wrangler.json')).vars.FROM.split(' '); assert.ok(from.length); for (const o of from) assert.equal(inbox(o, box), box, o);
  for (const o of ['https://claude.ai', 'http://localhost:5173', 'https://truescale.earth.example', 'null', undefined]) assert.equal(inbox(o, box), '', String(o)); assert.equal(inbox(from[0], ''), ''); assert.equal(inbox('http://localhost:5173', 'http://localhost:8787/'), 'http://localhost:8787/');
  if (INBOX) assert.match(INBOX, new RegExp(`^https://${JSON.parse(read('inbox/wrangler.json')).name}\\.[a-z0-9-]+\\.workers\\.dev/$`));
});
test('the page may only talk to the inbox when there is one', () => { assert.match(policy('', '', '', ''), /connect-src 'self';/); assert.match(policy('', '', '', 'https://in.example/'), /connect-src 'self' https:\/\/in\.example;/); });
test('the inbox takes what the game sends, tidied, and nothing else', () => {
  const sent = JSON.stringify({ ...one, picture: base64(one.picture) }), r = clean(sent); assert.equal(r.note, one.note); assert.deepEqual(r.facts, facts); assert.equal(new Uint8Array(r.picture)[1], 216);
  for (const bad of ['', 'null', '[]', '{}', JSON.stringify({ ...one, facts: [] , picture: null }), JSON.stringify({ ...one, note: 5 }), JSON.stringify({ ...one, id: 'x' }), JSON.stringify({ ...one, note: '', picture: 'aGFsbG8=' })]) assert.equal(clean(bad), null, bad); assert.equal(clean(JSON.stringify({ ...one, kind: 'x', picture: 'aGFsbG8=' })).picture, null);
  const long = clean(JSON.stringify({ ...one, picture: null, note: 'a'.repeat(1e5), facts: Array(100).fill(['k'.repeat(99), 'v'.repeat(9999)]) })); assert.ok(long.note.length === MOST.note && long.facts.length === MOST.facts && long.facts[0][1].length === MOST.value); assert.ok(clean(JSON.stringify({ ...one, kind: STUCK, note: '', picture: null })));
});
test('the page of the inbox never makes markup out of what players wrote, and only the game may send', () => { assert.doesNotMatch(PAGE, /innerHTML|insertAdjacent|document\.write/); assert.ok(read('inbox/wrangler.json').includes(HOME.replace(/\/$/, ''))); assert.doesNotMatch(read('inbox/wrangler.json') + read('inbox/worker.js'), /KEY\s*[:=]\s*['"]\w/); });
test('it can be reached from the pause, the settings and the loading screen, and a controller steps through it', () => {
  assert.equal(read('src/ui/pause.js').match(/class="report"/g).length, 2); assert.match(read('src/ui/sheets.js'), /data-do="report"/); assert.match(read('src/ui/ui.js'), /<\/small><button>Trouble loading\?/); assert.match(read('public/guard.js'), /me\.tell/); assert.match(read('src/ui/steps.js'), /'\.tell'/);
});
