// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Do shadows come and go while somebody rides by? A camera stands still high above the ground, and the viewer whom everything is arranged
// around moves away step by step. Trees, lamps and cars themselves are left out of the pictures, so what is left to change is their shadows, and
// those must stay. Says how much of the ground looks different from the first picture.
// usage: npm run build, then: node tools/check-shadows.mjs [folder for the pictures] [--at x,y;x,y] [--hour 9.5] [--level low]
// It needs Playwright with Chromium, which is not part of this project: npm install --no-save playwright
import { createServer } from 'node:http'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, out = args[0]?.startsWith('--') ? null : args[0], root = resolve(process.env.DIST || 'dist'), W = 400;
const city = process.env.CITY || 'vancouver', { route } = JSON.parse(readFileSync(new URL(`../cities/${city}/city.json`, import.meta.url))), places = opt('at')?.split(';').map((s) => s.split(',').map(Number)) || (city === 'vancouver' ? [[-1010, 1060], [866, -112]] : route.slice(0, 2)), hour = +opt('hour', 9.5), level = opt('level', 'low'), AWAY = [0, 20, 40, 60, 90, 120], MOST = 5;      // % of the ground that may change: the shadow of a model is a little different from that of a picture
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: W, height: W } }); let bad = 0; page.on('pageerror', (e) => { console.error('ERROR', e.message); bad++; });
await page.goto(`http://localhost:${server.address().port}/?hold&sky=128&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 90000 });
await page.evaluate(async ([hour, level]) => { const g = globalThis.game; document.getElementById('ui').style.display = 'none'; g.set('quality', level); g.set('hour', hour); g.set('weather', 'clear'); await g.loaded; g.sky.hour = hour; g.sky.rain = 0; g.sky.cloud = .3; g.sky.update(0, true); g.garage.ride.g.visible = false; }, [hour, level]);
for (const [x, y] of places) {
  const [url, changed] = await page.evaluate(async ([X, Y, AWAY, W]) => {
    const g = globalThis.game, cam = g.camera, z = g.terrain.ground(X, Y), sheet = new OffscreenCanvas(W * 3, W * Math.ceil(AWAY.length / 3)), c = sheet.getContext('2d', { willReadFrequently: true }), changed = []; let first = null;
    for (const d of [0, 90]) { g.rider.place(X + d, Y); for (let n = 0; n < 900 && (g.city.update(X + d, Y), g.city.ready(X + d, Y, 450) < 1); n++) await new Promise((r) => setTimeout(r, 40)); }
    const gone = [...g.trees.near.flat().map((p) => p.m.material), g.trees.farMat, ...Object.values(g.scatter.pools).flatMap((l) => l.pools.map((p) => p.m.material)), ...g.scatter.cars.flat().map((p) => p.m.material), g.scatter.contact.m.material, g.scatter.block.mat]; for (const m of gone) { m.colorWrite = m.depthWrite = false; } g.scene.traverse((o) => { if (o.name === 'cover') o.layers.mask = 0; });      // 'cover': twins of trees that hide what lies behind them
    for (const [i, d] of AWAY.entries()) {
      for (const o of [g.trees, g.scatter]) o.update(X + d * .8, Y - d * .6, z + 2); cam.up.set(0, 0, -1); cam.position.set(X, z + 85, -Y); cam.lookAt(X, z, -Y); cam.fov = 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (g.sky.kept) g.sky.kept.on = false; g.draw(); cam.up.set(0, 1, 0);
      const u = i % 3 * W, v = Math.floor(i / 3) * W; c.drawImage(g.renderer.domElement, u, v, W, W); const now = c.getImageData(u, v, W, W).data; first ||= now; let n = 0; for (let k = 1; k < now.length; k += 4) if (Math.abs(now[k] - first[k]) > 12) n++; changed.push(n / W / W * 100); c.fillStyle = '#fff'; c.font = '20px sans-serif'; c.fillText(`${d} m`, u + 8, v + 24);
    }
    for (const m of gone) { m.colorWrite = m.depthWrite = true; } const b = await sheet.convertToBlob({ type: 'image/jpeg', quality: .88 }); return [await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }), changed];
  }, [x, y, AWAY, W]);
  const worst = Math.max(...changed), wrong = worst > MOST; if (wrong) bad++; console.log(`${wrong ? 'WRONG' : 'fine '} ${x},${y}: ${changed.map((v, i) => `${AWAY[i]} m ${v.toFixed(1)} %`).slice(1).join(', ')} of the ground changed (at most ${MOST} %)`); if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, `shadows${x}_${y}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
}
await browser.close(); server.close(); process.exitCode = bad ? 1 : 0;
