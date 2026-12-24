// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Opens the game on a phone with a bad connection. Nobody may start before the landmarks around stand: without the plaza the ride begins in the
// air over open water. slow: three of them come very late. broken: each third one fails the first time. missing: one never comes, then the page
// opens itself afresh once and goes on without it.
// usage: npm run build, then: node tools/check-arrival.mjs [slow,broken,missing]        It needs Playwright, see tools/views.mjs. SHOTS=folder keeps a picture of each start.
import { createServer } from 'node:http'; import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { basename, extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';
import { NEAR, away } from '../src/world/raising.js';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, KINDS = ['slow', 'broken', 'missing'], names = process.argv[2]?.split(',') || KINDS, LATE = 42000, wrong = [];
const man = JSON.parse(readFileSync(join(root, 'data/vancouver/city.json'))), files = readdirSync(join(root, 'assets')), marks = new Map((man.models || []).flatMap((n) => files.filter((f) => f.startsWith(`${n}-`) && f.length === n.length + 12).map((f) => [f, n])));      // a landmark and the rooms inside it can have the same name
// the ones that have to stand before the ride, as the game itself picks them; the rest comes while you look or ride
const { at } = JSON.parse(readFileSync(join(root, 'data/vancouver/ahead.json'))), near = [...marks].filter(([, n]) => away(at[n], ...man.spawn.xy) < NEAR), late = near.map(([f]) => f).filter((f, i) => i % 10 === 2);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
if (marks.size < 20) wrong.push(`only ${marks.size} landmark files found in ${root}`);

await Promise.all(names.map(async (name) => {
  const asked = new Map(), came = new Set(), never = near[0][0]; let opened = 0;
  const server = createServer(async (q, r) => {
    const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')), mark = marks.get(basename(f)); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; }
    if (basename(f) === 'index.html') { opened++; came.clear(); }
    if (mark) { const n = asked.get(mark) || 0; asked.set(mark, n + 1); if ((name === 'missing' && basename(f) === never) || (name === 'broken' && !n && [...marks.values()].indexOf(mark) % 3 === 0)) { r.writeHead(503, { 'cache-control': 'no-store' }); r.end(); return; } if (name === 'slow' && late.includes(basename(f))) await new Promise((go) => setTimeout(go, LATE)); came.add(mark); }
    r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
  }).listen(0);
  const cx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), page = await cx.newPage(), from = Date.now(); page.on('pageerror', (e) => wrong.push(`${name}: ${e.message}`)); let standing = 0; page.on('console', (m) => { if (m.text() === 'the landmarks around are settled') standing = opened; });
  await page.addInitScript(() => { const t = setInterval(() => { if (globalThis.game?.sites) { clearInterval(t); game.sites.first.then(() => console.log('the landmarks around are settled')); } }, 20); });
  await page.goto(`http://localhost:${server.address().port}/?sky=128`); const ready = await page.waitForFunction(() => globalThis.game?.way && [null, 'light'].includes(game.way.now), null, { timeout: 240000, polling: 50 }).then(() => true, () => false), took = Math.round((Date.now() - from) / 1000), short = [...new Set(near.map(([, n]) => n))].filter((n) => !came.has(n));
  if (!ready) wrong.push(`${name}: nobody can ever start`); if (standing !== opened) wrong.push(`${name}: the ride begins before the landmarks stand`);
  if (short.length > (name === 'missing' ? 1 : 0)) wrong.push(`${name}: the ride begins without ${short.length} landmarks, such as ${short.slice(0, 3).join(', ')}`); if (opened !== (name === 'missing' ? 2 : 1)) wrong.push(`${name}: the page was opened ${opened} times`);
  if (process.env.SHOTS && ready) { await page.evaluate(() => { game.stop = true; game.begin(); for (let i = 0; i < 4; i++) game.step(.05); game.draw(); }); await page.screenshot({ path: join(process.env.SHOTS, `arrival-${name}.png`) }); }
  console.log(`${name}: ready after ${took} s, ${near.length - short.length} of ${near.length} landmarks around, opened ${opened} times`); await cx.close(); server.close();
}));
await browser.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : 'nobody starts before the landmarks stand'); process.exit(wrong.length ? 1 : 0);
