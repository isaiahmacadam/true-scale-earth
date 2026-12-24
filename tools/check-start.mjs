// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How long the last step of the start takes on a phone, from the first streets to the first picture of the real city. A graphics card has to
// translate a small program for each kind of surface before it can draw with it. All of them in one go hold the page and its bar for many seconds.
// This machine has no graphics card, so each picture is drawn 16 dots wide here: then drawing costs little and translating costs a lot, as on a phone.
// Seconds depend on the machine, so they are only for comparing two versions on the same one. What has to hold everywhere is counted:
//   no more than MOST programs before the city shows, and the bar never stands still for more than a third of this step.
// usage: npm run build, then: node tools/check-start.mjs        DIST=folder measures another version. SHOTS=folder keeps pictures, drawn in full. It needs Playwright, see tools/views.mjs
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium, devices } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), shots = process.env.SHOTS, MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, MOST = 80, wrong = [];
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage(); page.on('pageerror', (e) => wrong.push(e.message));
await page.addInitScript((full) => {
  const G = WebGL2RenderingContext.prototype, link = G.linkProgram, port = G.viewport, now = () => performance.now() / 1000, s = globalThis.measured = { programs: 0, held: 0, bar: 0 }; let last = now(), moved = 0, p = '';
  G.linkProgram = function (...a) { if (!s.shown) s.programs++; return link.apply(this, a); }; if (!full) G.viewport = function (x, y, w, h) { port.call(this, x, y, Math.min(w, 16), Math.min(h, 16)); };
  setInterval(() => {
    const t = now(), g = globalThis.game, bar = document.documentElement.style.getPropertyValue('--p'), drawing = document.querySelector('#intro'); if (bar !== p) { p = bar; if (s.streets && !s.shown) s.bar = Math.max(s.bar, t - moved); moved = t; }
    if (!s.streets && g?.city && g.city.ready(g.rider.x, g.rider.y, 260) >= 1 && (g.sites?.near ?? 1) >= 1) { s.streets = t; moved = last = t; }
    if (s.streets && !s.shown) s.held = Math.max(s.held, t - last); last = t;
    if (s.streets && !s.shown && (!drawing || drawing.style.transition)) { s.shown = t; s.bar = Math.max(s.bar, t - moved); s.hidden = g.prepared?.hidden ?? 0; s.landmarks = g.sites?.share ?? 1; } if (s.shown && !s.whole && !g.prepared?.hidden) s.whole = t;
  }, 30);
}, !!shots);
await page.goto(`http://localhost:${server.address().port}/`); const there = (k, ms) => page.waitForFunction((k) => globalThis.measured?.[k], k, { timeout: ms, polling: 250 }).then(() => true, () => false);
const picture = async (name) => { if (!shots) return; const cdp = await page.context().newCDPSession(page), { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }); (await import('node:fs')).writeFileSync(join(shots, `start-${name}.png`), Buffer.from(data, 'base64')); };
if (!await there('shown', 400000)) wrong.push('the city never shows'); else { await picture('first'); if (!await there('whole', 240000)) wrong.push('something stays hidden'); await picture('whole'); }
const m = await page.evaluate(() => measured), step = m.shown - m.streets, f = (v) => v?.toFixed(1); console.log(`from opening the page: streets after ${f(m.streets)} s, the city after ${f(m.shown)} s, everything in view after ${f(m.whole)} s\nlast step ${f(step)} s: the page held for ${f(m.held)} s at most, the bar for ${f(m.bar)} s; ${m.programs} programs, ${m.hidden} things came a little later, ${Math.round(m.landmarks * 100)}% of the landmarks`);
if (m.programs > MOST) wrong.push(`${m.programs} programs before the first picture, ${MOST} at most`); if (m.held > step / 3) wrong.push(`the page stood still for ${f(m.held)} of ${f(step)} s`); if (m.bar > Math.max(3, step / 3)) wrong.push(`the bar stood still for ${f(m.bar)} of ${f(step)} s`);
await browser.close(); server.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : 'the last step of the start is short and shows how far it is'); process.exit(wrong.length ? 1 : 0);
