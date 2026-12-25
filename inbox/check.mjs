// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whether the inbox that is online works: it leaves one report the way the game does, reads it with the key and deletes it again, and makes sure that nobody else can read or send.
// usage: KEY=... node inbox/check.mjs https://name.account.workers.dev [origin of the game]
import { readFileSync } from 'node:fs';

const [, , where = '', from = JSON.parse(readFileSync(new URL('./wrangler.json', import.meta.url))).vars.FROM.split(' ')[0]] = process.argv, at = where.replace(/\/$/, ''), wrong = [];
if (!/^https?:\/\//.test(at)) { console.log(`WRONG no address: "${where}"`); process.exit(1); }
const ask = (path, o = {}) => fetch(at + path, { ...o, signal: AbortSignal.timeout(15000) }), key = { Authorization: `Bearer ${process.env.KEY}` }, wait = (ms) => new Promise((go) => setTimeout(go, ms));
const is = (what, got, want) => { if (got !== want) wrong.push(`${what}: ${got}, it should be ${want}`); };
// a new address needs a few minutes until it has its certificate
for (let i = 0; ; i++) { const ok = await ask('/').then((a) => a.ok, () => false); if (ok) break; if (i === 30) { console.log('WRONG the inbox does not answer'); process.exit(1); } await wait(10000); }
const id = Date.now(), note = `Test ${id} of the inbox, it deletes itself`, body = JSON.stringify({ id, kind: 'other', note, facts: [['Place', 'Nowhere']], picture: null }), leave = (Origin) => ask('/report', { method: 'POST', headers: { Origin }, body }).then((a) => a.status);
is('a report from another website', await leave('https://example.com'), 403); is('a report from the game', await leave(from), 201); is('reading without a key', (await ask('/list')).status, 401); is('reading with a wrong key', (await ask('/list', { headers: { Authorization: 'Bearer wrong wrong wrong wrong' } })).status, 401);
const list = await ask('/list', { headers: key }).then((a) => a.ok ? a.json() : []), mine = list.find((r) => r.note === note); is('the report in the list', !!mine, true);
if (mine) { is('deleting it', (await ask(`/done/${mine.n}`, { method: 'POST', headers: key })).status, 204); is('the report after that', (await (await ask('/list', { headers: key })).json()).some((r) => r.note === note), false); }
console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : 'the inbox takes reports from the game, and only the key reads them'); if (wrong.length) process.exit(1);
