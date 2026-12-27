// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// On a phone trees flashed while somebody rode up to them: half way from the picture for the distance to the model their leaves were half transparent, and the
// dark blue of the web page behind the game shone through. This rides up to trees of every kind at the settings of a phone, step by step, with a screen that has
// four samples to a dot and with the lighter start after a crash, which has one. No step may change how bright a crown is, what colour it has or how much of the
// view it fills by more than a little, and nothing of the page may show: here the page behind the game is bright pink.
// usage: npm run build, then: node tools/check-ride-up.mjs [picture.jpg]        about a minute without a graphics card. Needs Playwright, like tools/check-trees.mjs
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const JUMP = [.10, .10, .16], PINK = .02, STEP = .75;      // from one step to the next, at most: brightness, green to red, cover; how much of the page may show, and metres to a step: a bike at 40 km/h rides that far in four pictures
const TREES = [[0, 3, 13, 'maple', 205], [3, 8, 9, 'cherry', 103], [4, 2, 18, 'tall open tree', 205], [6, 0, 30, 'old conifer', 205], [1, 0, 24, 'conifer', 15], [0, 3, 13, 'bare maple', 15]], TALL = [3.3, 6.2, 7, 2.3, 3.5, 6, 8, 2.7];      // shape, kind, height, day of the year; how tall each shape is drawn
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);

async function ride(browser, cuts) {
  const cx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), page = await cx.newPage(); page.on('pageerror', (e) => console.error('ERROR', e.message));
  await page.addInitScript((n) => { if (n) localStorage.setItem('tsc.cuts', JSON.stringify({ n, at: Date.now() })); }, cuts);
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=128&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 240000 });
  const result = await page.evaluate(async ([TREES, TALL, STEP]) => {
    const g = globalThis.game, T = g.trees, { THREE, scene, sky, renderer: gl, camera: cam } = g, W = 200, H = 150, { x: X, y: Y } = g.rider, Z = 300, rows = [];
    await g.loaded; await new Promise((r) => setTimeout(r, 6000)); g.stop = true; g.set('quality', 'low'); for (let i = 0; i < 2; i++) { g.step(.05); g.draw(); }
    gl.setPixelRatio(1); gl.setSize(W, H, false); gl.setRenderTarget(null); const flat = document.createElement('canvas'), pen = flat.getContext('2d', { willReadFrequently: true }), sheet = document.createElement('canvas'), film = sheet.getContext('2d'); flat.width = W; flat.height = H; sheet.width = W * 8; sheet.height = H * 4 * TREES.length;
    // what somebody sees: the picture of the game laid over the page
    const shoot = (bg) => { gl.setClearColor(bg, 1); gl.clear(); gl.render(scene, cam); pen.fillStyle = '#ff00ff'; pen.fillRect(0, 0, W, H); pen.drawImage(gl.domElement, 0, 0); return pen.getImageData(0, 0, W, H).data; };
    Object.assign(sky, { hour: 14, cloud: .3, rain: 0 }); const pools = T.near.flat(), R = 62 * T.reach;
    // Each step moves the camera by hand, outside the game clock. Use the span of the ride at 40 km/h.
    if (T.motion) T.motion.value.set(T.band.value / (.2 * 40 / 3.6), 1);
    T.shift?.value.set(0, 0, 0, 0);
    for (const [i, [s, k, h, name, day]] of TREES.entries()) {
      sky.day = day; sky.rt = null; sky.update(0, true); T.on(day); scene.background = null; scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) o.visible = false; });
      const o = new Float32Array([X, Y, Z, h, h / TALL[s & 7], s | k << 8]), card = T.tileMesh(o); card.frustumCulled = false; scene.add(card); T.reachU.value = R; const sun = g.U.uSun.value, a = Math.atan2(sun.z, sun.x) + 1.2; let shot = 0;
      for (let d = R + 5; d > R - 19; d -= STEP) {
        for (const p of pools) p.begin(); if (d < R + 5) T.plant(o); for (const p of pools) { p.end(); p.m.visible = p.m.count > 0; } card.visible = true;
        cam.aspect = W / H; cam.fov = 2 * Math.atan(h * .56 / d) * 57.3; cam.updateProjectionMatrix(); cam.position.set(X - d * Math.cos(a), Z + 1.7, -Y - d * Math.sin(a)); cam.lookAt(X, Z + h * .5, -Y); cam.updateMatrixWorld(true); g.U.uEye.value.copy(cam.position); if (d === R + 5) shoot(0);
        const dark = shoot(0).slice(), light = shoot(0xffffff), c = [0, 0, 0, 0]; let pink = 0; for (let q = 0; q < dark.length; q += 4) { c[3] += 1 - (light[q + 1] - dark[q + 1]) / 255; for (let e = 0; e < 3; e++) c[e] += dark[q + e]; pink += Math.max(0, dark[q + 2] - Math.max(dark[q], dark[q + 1])); }
        // Keep all 32 steps, eight across, so even a jump in one picture has both neighbours.
        film.drawImage(flat, (shot % 8) * W, (i * 4 + (shot >> 3)) * H); shot++;
        const n = c[3] || 1; rows.push([name, d, (c[0] * .3 + c[1] * .59 + c[2] * .11) / n + 10, (c[1] / n + 10) / (c[0] / n + 10), c[3] / W / H, pink / n / 255]);
      }
      scene.remove(card); card.geometry.dispose();
    }
    const x = gl.getContext(); return { rows, samples: x.getParameter(x.SAMPLES), picture: sheet.toDataURL('image/jpeg', .85) };
  }, [TREES, TALL, STEP]);
  await cx.close(); return result;
}
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), rides = await Promise.all([0, 2].map((cuts) => ride(browser, cuts))); await browser.close(); server.close(); let wrong = 0;
rides.forEach(({ rows, samples, picture }, i) => {
  if (process.argv[2]) writeFileSync(process.argv[2].replace(/(\.\w+)?$/, `-${['phone', 'light'][i]}$1`), Buffer.from(picture.split(',')[1], 'base64'));
  const signed = v => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;
  const bad = [], most = [0, 0, 0, 0], largest = new Set();
  const steps = rows.map((r, k) => {
    const p = rows[k - 1], same = p?.[0] === r[0];
    const by = same ? [2, 3, 4].map(e => Math.log(r[e] / p[e])) : [0, 0, 0];
    by.push(r[5]);
    by.forEach((v, e) => { if (Math.abs(v) > Math.abs(most[e])) most[e] = v; });
    if (by.some((v, e) => !Number.isFinite(v) || Math.abs(v) > (e < 3 ? JUMP[e] : PINK))) bad.push(k);
    return by;
  });
  for (const [e, v] of most.entries()) if (v) largest.add(steps.findIndex(by => by[e] === v));
  console.log(`${bad.length ? 'WRONG' : 'ok   '} ride up to trees on ${['a phone', 'a phone with the lighter start'][i]}, ${samples || 'no'} samples, ${rows.length} steps: largest log changes ${most.slice(0, 3).map(signed).join(', ')} in brightness, green to red and cover; ${(most[3] * 100).toFixed(1)}% of the page shows through`);
  for (const k of new Set([...largest, ...bad])) {
    const [name, d] = rows[k], [light, green, cover, pink] = steps[k];
    const shot = k % 32, from = rows[k - 1]?.[0] === name ? `${shot - 1}→${shot}, ${rows[k - 1][1].toFixed(2)}→` : `${shot}, `;
    console.log(`      ${name}, shots ${from}${d.toFixed(2)} m: brightness ${signed(light)}, green to red ${signed(green)}, cover ${signed(cover)}, page ${(pink * 100).toFixed(1)}%`);
  }
  wrong += bad.length;
}); process.exitCode = wrong ? 1 : 0;
