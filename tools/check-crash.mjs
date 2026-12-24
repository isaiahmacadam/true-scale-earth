// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Lets the page of a phone die in the middle of a ride, once as when the phone runs out of memory and once by taking the graphics card away, and looks at
// what comes next: the game has to start by itself, lighter than before, at the place where the rider was.
// usage: npm run build, then: node tools/check-crash.mjs        It needs Playwright, see tools/views.mjs.
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, wrong = [];
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), url = `http://localhost:${server.address().port}/?hold&sky=128`, PLACE = [-480, 180];

// each way to die on a phone of its own, so that the first crash doesn't count for the second
async function check(name, die) {
  const cx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); let page = await cx.newPage();
  const there = (p) => p.waitForFunction(() => globalThis.game?.fly !== undefined, null, { timeout: 90000 }), look = (p) => p.evaluate(() => ({ spare: game.spare, level: game.pace.name, x: game.rider.x, y: game.rider.y, tiles: game.city.radius, lost: game.renderer.getContext().isContextLost() }));
  await page.goto(url); await there(page); const first = await look(page); if (first.spare) wrong.push(`${name}: a first visit is a lighter one already`);
  await page.evaluate(async ([x, y]) => { const g = game; g.set('sound', false); g.set('quality', 'high'); g.begin(); g.travel(x, y); for (let i = 0; i < 1200 && (g.city.update(x, y), g.city.ready(x, y, 120) < 1); i++) await new Promise((r) => setTimeout(r, 50)); for (let i = 0; i < 25; i++) g.step(.05); }, PLACE); const was = await look(page);
  page = await die(page, cx) || page; await there(page); const now = await look(page);
  if (!now.spare || now.level !== 'phone' || !(now.tiles < 1e4)) wrong.push(`${name}: the next start is as heavy as before (${JSON.stringify(now)})`); if (now.lost) wrong.push(`${name}: the graphics card is still gone`);
  if (Math.hypot(now.x - was.x, now.y - was.y) > 15) wrong.push(`${name}: the ride goes on ${Math.round(Math.hypot(now.x - was.x, now.y - was.y))} m from where it stopped`); await cx.close();
}
await Promise.all([
  check('the phone closes the page', async (page, cx) => { const gone = page.waitForEvent('crash'); (await cx.newCDPSession(page)).send('Page.crash').catch(() => {}); await gone; const next = await cx.newPage(); await next.goto(url); return next; }),
  check('the graphics card is taken away', async (page) => { const again = page.waitForEvent('load', { timeout: 60000 }); await page.evaluate(() => { game.renderer.getContext().getExtension('WEBGL_lose_context').loseContext(); }); await again; }),
]);
await browser.close(); server.close(); for (const w of wrong) console.log(`WRONG ${w}`); console.log(`2 crashes on a phone: ${wrong.length} things wrong`); process.exit(wrong.length ? 1 : 0);
