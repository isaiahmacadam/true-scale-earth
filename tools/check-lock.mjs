// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Holds an iPhone on its side in a browser with bars, on either side, and turns its rotation lock on while the game runs: the line about
// the lock comes, covers nothing and can be closed for good, and with the lock on the game stays as it lay on the glass, gets
// taller, and a finger lands where it touches.
// usage: npm run build, then: node tools/check-lock.mjs [folder for pictures] [90,270,rest]        Each part takes about a minute, run them side by side. It needs Playwright, see tools/views.mjs.
import { createServer } from 'node:http'; import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2], root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }; if (out) mkdirSync(out, { recursive: true });
// what Safari leaves for the page: on its side, and upright with the row of tabs or without it
const SIDE = [852, 283], UPRIGHT = [[393, 635], [393, 695]], EDGE = 59, TYPE = { 0: 'portraitPrimary', 90: 'landscapePrimary', 270: 'landscapeSecondary' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), wrong = [], parts = process.argv[3]?.split(',') || ['90', '270', 'rest'];

const cx = await browser.newContext({ viewport: { width: SIDE[0], height: SIDE[1] }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), page = await cx.newPage(), cdp = await cx.newCDPSession(page); page.on('pageerror', (e) => wrong.push(e.message));
await page.addInitScript(() => { delete Element.prototype.requestFullscreen; });                                     // as on an iPhone
const hold = async (a, [width, height]) => { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: a ? { left: EDGE, right: EDGE, bottom: 21 } : {} }); await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true, screenWidth: a ? 852 : 393, screenHeight: a ? 393 : 852, screenOrientation: { type: TYPE[a], angle: a } }); };
const still = async () => { await page.waitForTimeout(200); await page.waitForFunction(() => !document.body.classList.contains('turning'), null, { timeout: 30000 }); }, finger = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p });
const picture = async (name, now) => { if (!out) return; if (!now) await page.evaluate(() => { game.step(.05); game.draw(); }); writeFileSync(join(out, `${name}.png`), Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
// the line is asked for by hand, without the wait at the start of a ride
const word = () => page.evaluate(() => { const e = document.querySelector('.room'), R = (e) => { const { left, top, right, bottom } = e.getBoundingClientRect(); return [left, top, right, bottom]; }; if (!e?.checkVisibility()) return null; const r = R(e), under = []; for (const o of document.querySelectorAll('#ui button, #ui .where b, #ui .mini, #ui .pad, #ui .speed b')) { if (e.contains(o) || !o.checkVisibility({ opacityProperty: true })) continue; const q = R(o); if (q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]) under.push(o.className || o.parentElement.className || o.tagName); } return { r, under, inside: r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight, text: e.textContent }; });
const come = () => page.waitForSelector('.room', { state: 'attached', timeout: 20000 }).catch(() => {}), rides = () => page.evaluate(() => JSON.parse(localStorage['tsc.room'] || '0'));
const begin = async () => { await page.goto(`http://localhost:${server.address().port}/?hold&sky=128`); await page.waitForFunction(() => globalThis.game?.fly !== undefined, null, { timeout: 90000 }); await page.evaluate(async () => { const g = game; for (let i = 0; i < 1200 && (g.city.update(g.rider.x, g.rider.y), g.city.ready(g.rider.x, g.rider.y, 250) < 1); i++) await new Promise((r) => setTimeout(r, 50)); await g.loaded; g.set('sound', false); }); if (await word()) wrong.push('the line stands on the start page'); await page.evaluate(() => { game.begin(); for (let i = 0; i < 4; i++) game.step(.05); }); await still(); };

for (const a of [90, 270]) {
  if (!parts.includes(`${a}`)) continue;
  const say = (t) => wrong.push(`held at ${a}: ${t}`); await page.goto('about:blank'); await hold(a, SIDE); await begin(); await page.evaluate(() => game.draw()); await come(); const w = await word(); await picture(`side-${a}`, true);
  if (!w) say('no line about the rotation lock'); else { if (w.under.length) say(`the line covers ${w.under}`); if (!w.inside) say('the line is cut off'); }
  for (const [k, size] of UPRIGHT.entries()) {
    await hold(0, size); await still(); await picture(`locked-${a}-${size[1]}`);
    const [x0, y0] = [size[1] * .2, size[0] * .6], spot = (x, y) => a === 90 ? [size[0] - y, x] : [y, size[1] - x], [x, y] = spot(x0, y0), [X, Y] = spot(x0, y0 - 60);
    const lies = await page.evaluate(() => { const m = getComputedStyle(document.querySelector('#ui')).transform.match(/-?\d[\d.e-]*/g)?.map(Number) || [1, 0]; return (Math.round(Math.atan2(m[1], m[0]) * 180 / Math.PI) + 360) % 360; }); if (lies !== a) say(`with the lock on, the game lies by ${lies} degrees`);
    const view = await page.evaluate(() => game.camera.aspect); if (Math.abs(view - size[1] / size[0]) > .01) say(`with the lock on, the view is ${view.toFixed(2)} wide`); if (await page.evaluate(() => !!document.querySelector('.room') || !!document.querySelector('.sideways')?.checkVisibility())) say('a line stays although the lock is on'); if (await rides() < 3) say('the line would come again');
    await finger('touchStart', { id: 1, x, y }); await finger('touchMove', { id: 1, x: X, y: Y }); await page.waitForTimeout(60); const go = await page.evaluate(() => { for (let i = 0; i < 6; i++) game.step(.05); return [game.input.go, game.input.turn]; }); await finger('touchEnd'); if (!(go[0] > .9 && Math.abs(go[1]) < .1)) say(`with the lock on, a thumb pushed ahead gives ${go}`);
  }
  await page.evaluate(() => localStorage.removeItem('tsc.room'));
}
// closed is closed, and a start upright says which way to hold the phone
if (parts.includes('rest')) {
  await page.goto('about:blank'); await hold(90, SIDE); await begin(); await come(); await page.evaluate(() => document.querySelector('.room button').click()); if (await word() || await rides() < 3) wrong.push('the line cannot be closed for good');
  await page.goto('about:blank'); await hold(0, UPRIGHT[1]); await begin(); if (!/rotation lock/.test(await page.evaluate(() => document.querySelector('.sideways')?.textContent || ''))) wrong.push('no word about the lock on an upright phone'); if (out) { await page.addStyleTag({ content: '.sideways, .sideways svg { animation: none !important; }' }); await picture('upright'); }
}
await browser.close(); server.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : ''); console.log(`An iPhone with bars, held on both sides: ${wrong.length} things wrong`); process.exit(wrong.length ? 1 : 0);
