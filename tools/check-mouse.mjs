// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Looks around with a real mouse in a real browser: dragging, which never takes the pointer, the camera locked to the mouse, everything
// that needs the pointer back, a menu, the map, a pause and photo mode, and Escape. Also inside another page that doesn't allow the lock.
// usage: npm run build, then: node tools/check-mouse.mjs [folder for pictures]        It needs Playwright, see tools/views.mjs.
import { createServer } from 'node:http'; import { readFileSync, existsSync, mkdirSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), out = process.argv[2], MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, wrong = []; if (out) mkdirSync(out, { recursive: true });
const FRAME = '<!doctype html><body style="margin:0"><iframe src="/?hold&sky=128" sandbox="allow-scripts allow-same-origin" style="border:0;width:100vw;height:100vh"></iframe>';
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (path === '/frame') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(FRAME); } const f = join(root, path.replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }); let looked = 0;

await Promise.all(['by itself', 'inside another page'].map(async (where) => {
  const cx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await cx.newPage(), alone = where === 'by itself'; page.on('pageerror', (e) => wrong.push(`${where}: ${e.message}`));
  await page.goto(`http://localhost:${server.address().port}/${alone ? '?hold&sky=128' : 'frame'}`); const g = alone ? page.mainFrame() : await page.waitForSelector('iframe').then((e) => e.contentFrame());
  await g.waitForFunction(() => globalThis.game?.fly !== undefined, null, { timeout: 90000 }); await g.evaluate(async () => { await game.loaded; game.set('auto', false); game.begin(); });
  const run = (n = 12, dt = .05) => g.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) { game.pads(dt); if (!document.querySelector('.map')) game.step(dt); } }, [n, dt]), is = async (what, want, f) => { looked++; const got = await g.evaluate(f); if (got !== want) wrong.push(`${where}: ${what}: ${got}, not ${want}`); };
  const { mouse, keyboard } = page, rest = (ms = 80) => page.waitForTimeout(ms), yaw = () => g.evaluate(() => { const d = game.camera.getWorldDirection(new game.THREE.Vector3()); return [Math.atan2(-d.z, d.x), Math.asin(d.y)].map((v) => v * 57.3); }), turned = async (what, f, least, most = 400) => { looked++; await run(); const [a] = await yaw(); await f(); await run(); const [b] = await yaw(), d = ((a - b) % 360 + 540) % 360 - 180; if (!(d >= least && d <= most)) wrong.push(`${where}: ${what} turned the view by ${d.toFixed(1)} degrees`); };
  const drag = async (x, y) => { await mouse.move(500, 300); await mouse.down(); await mouse.move(500 + x, 300 + y, { steps: 6 }); await mouse.up(); await rest(250); }, click = async () => { await mouse.move(600, 320); await mouse.down(); await mouse.up(); await rest(200); }, shot = async (n) => { if (!out || !alone) return; await g.evaluate(() => { game.step(.02); game.draw(); }); await page.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 88 }); };
  const mine = () => !!document.pointerLockElement, open = () => document.querySelector('.panel') ? 'sheet' : document.querySelector('.map') ? 'map' : document.querySelector('.photobars') ? 'photo' : document.querySelector('.paused') ? 'pause' : '';
  const city = async () => { for (let i = 0; i < 40 && await g.evaluate(() => game.city.ready(game.rider.x, game.rider.y, 260)) < 1; i++) { await run(2); await rest(100); } }; await city();      // the ride is put in its place once the streets around are there

  await is('the word about looking, before anybody looks', false, () => !!document.querySelector('.looks'));
  // the word goes by itself after 7 seconds, on a slow computer before anybody has looked: it is held as soon as it is there
  await g.evaluate(() => addEventListener('animationstart', (e) => { if (e.target.matches('.looks')) for (const a of e.target.getAnimations()) { a.pause(); a.currentTime = 2000; } }));
  await turned('a drag to the right on wheels', () => drag(300, 0), 25, 60); await g.waitForSelector('.looks', { timeout: 3000 }).catch(() => wrong.push(`${where}: no word at the first look`)); const gone = () => g.evaluate(() => document.querySelector('.looks')?.getAnimations().forEach((a) => a.finish())); await shot('first-look'); await gone();
  await g.evaluate(() => game.ui.on.go('walk')); await turned('a drag to the right on foot', () => drag(300, 0), 35, 48); await turned('moving without a button', async () => { await mouse.move(300, 200); await mouse.move(700, 260, { steps: 5 }); }, -1, 1);
  await is('a second word', false, () => document.querySelectorAll('.looks').length > 1); await is('dragging takes no pointer', false, mine); await click(); await run(1); await is('nor does a click', false, mine);
  const esc = async () => { await keyboard.press('Escape'); await rest(200); await run(1); }, line = () => !document.querySelector('.gone').matches('.off');
  // the cursor is out of the way as soon as you move through the world, and back with the mouse or a pause
  const cursor = () => getComputedStyle(document.elementFromPoint(300, 300)).cursor !== 'none'; await mouse.move(500, 300); await mouse.move(560, 300); await run(30); await is('the cursor while standing', true, cursor); await keyboard.down('KeyW'); await run(10); await is('the cursor while walking', false, cursor); await mouse.move(620, 330); await is('the cursor when the mouse moves', true, cursor); await run(30); await is('and at rest again, still walking', false, cursor); await esc(); await is('the cursor in a pause', true, cursor); await keyboard.up('KeyW'); await esc(); await run(40);
  await esc(); await is('Escape', 'pause', open); await turned('dragging in a pause', () => drag(200, 0), 20, 40); await esc(); await is('and again', '', open); await keyboard.press('KeyM'); await run(1); await esc(); await is('Escape closes the map', '', open);
  await esc(); await g.evaluate(() => game.ui.panel('set')); await g.waitForSelector('[data-k=lock]'); await esc(); await is('Escape in the settings during a pause', 'pause', open); await esc(); await is('and once more', '', open);

  // the switch, on the first page of the settings and without scrolling
  await g.evaluate(() => { game.ui.panel('set'); }); await g.waitForSelector('[data-k=lock]'); await is('the switch at first', false, () => document.querySelector('[data-k=lock]').checked); await g.click('[data-k=lock]'); await shot('settings'); await is('the settings scroll', false, () => { const p = document.querySelector('.panel'); return p.scrollHeight > p.clientHeight + 1; }); await is('the pointer while the settings are open', false, mine);
  await g.click('[data-p=set]'); await run(1); await rest(300); await is('the pointer, locked to the camera', alone, mine); await is('the line that says how to get it back', alone, line);
  await mouse.move(400, 330); await rest(); const look = async () => { await mouse.move(420, 330); await mouse.move(620, 330, { steps: 8 }); await rest(250); }; await turned('moving the mouse without a button', look, 15, 60);
  await g.waitForSelector('.looks', { timeout: 3000 }).catch(() => wrong.push(`${where}: no word about the locked camera`)); await shot('locked'); await gone();
  await turned('a click, locked', click, -45, 45); await is('the pointer after a click', alone, mine); await mouse.click(600, 320, { button: 'right' }); await is('and after a right click', alone, mine);
  if (alone) {
    // whatever is opened gets the pointer, and closing it gives it back to the city
    for (const [name, on, off, what] of [['the map', () => keyboard.press('KeyM'), () => keyboard.press('KeyM'), 'map'], ['a pause', () => keyboard.press('KeyP'), () => keyboard.press('KeyP'), 'pause'], ['the settings', () => g.evaluate(() => game.ui.panel('set')), () => keyboard.press('Escape'), 'sheet']]) {
      await on(); await run(1); await rest(250); await is(`${name} is open`, what, open); await is(`the pointer while ${name} is open`, false, mine); await is(`the line while ${name} is open`, false, line); await off(); await run(1); await rest(250); await is(`${name} is closed`, '', open); await is(`the pointer after ${name}`, true, mine);
    }
    // one Escape does both, also in a browser that keeps the key to itself and only lets go of the pointer
    const back = async (what) => { await is(`${what} gives the pointer back`, false, mine); await is(`${what} pauses`, 'pause', open); await rest(1500); await esc(); await is('the next one goes on', '', open); await keyboard.press('KeyL'); await run(1); await rest(250); await is('the pointer after the next key', true, mine); };
    await esc(); await back('Escape'); await g.evaluate(() => document.exitPointerLock()); await rest(250); await run(1); await back('an Escape that only the browser hears');
    await g.evaluate(() => game.ui.on.photo()); await g.waitForSelector('.photobars'); await run(1); await is('the pointer in photo mode', false, mine); await turned('dragging in photo mode', () => drag(200, 0), 15, 60); await esc(); await is('photo mode closes', '', open);
  }
  await g.evaluate(() => { game.set('lock', false); }); await run(1); await rest(250); await is('the pointer with the switch off again', false, mine); await mouse.move(400, 330); await turned('moving with the switch off', look, -1, 1); await turned('dragging with the switch off', () => drag(300, 0), 35, 48);

  // the arrow keys
  const arrow = async (k) => { await keyboard.down(k); await run(16); await keyboard.up(k); }; await turned('an arrow key', () => arrow('ArrowRight'), 20); await g.evaluate(() => game.set('arrows', false)); await turned('an arrow key that is switched off', () => arrow('ArrowRight'), -1, 1); await keyboard.down('ArrowUp'); await is('the nose of a plane still answers', 1, () => game.input.read(.016, false, { up: true, gas: .5 }).pitch); await keyboard.up('ArrowUp');
  await cx.close();
}));
await browser.close(); server.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : ''); console.log(`${looked} looks with a mouse: ${wrong.length} things wrong`); process.exit(wrong.length ? 1 : 0);
