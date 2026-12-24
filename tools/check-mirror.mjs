// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Does the water mirror what stands beside it? Looks at walls and painted silos and at the place in the water where a mirror would show each
// of them, by night and by day, as a computer and as a phone draws them. A lit wall must not turn black in the water, and red stays redder than green.
// usage: npm run build, then: node tools/check-mirror.mjs [computer,phone]        It needs Playwright, see tools/views.mjs. SHOTS=folder keeps the pictures.
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, KINDS = { computer: [960, 540], phone: [852, 393] }, names = process.argv[2]?.split(',') || Object.keys(KINDS), wrong = [];
// eye: x, y, metres above the sea. to: what it looks at. walls: spots on the shore, found by going from the eye this many degrees left or right of there.
// spots: [name, x, y, metres above the sea], pairs: the first is redder than the second, on land and in the water
const PLACES = [
  { name: 'Yaletown', eye: [139, -1294, 2.3], to: [150, -1262], walls: [-18, 4, 16] },
  { name: 'Coal Harbour', eye: [60, 640, 3], to: [-120, 520], walls: [-26, -8, 14] },
  { name: 'Granville Island', eye: [-826, -1420, 4.5], to: [-872, -1458], walls: [-16, 12], spots: [['first silo', -857.6, -1470.4, 11], ['third silo', -867.6, -1458.7, 8.5], ['fourth silo', -872.2, -1452.8, 9]] },
], LEAST = .10;      // the light in the water, as a share of the light on the wall
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });

await Promise.all(names.map(async (kind) => {
  const [width, height] = KINDS[kind], phone = kind === 'phone', cx = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, deviceScaleFactor: 1, ...(phone ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } : {}) }), page = await cx.newPage(); page.on('pageerror', (e) => wrong.push(`${kind}: ${e.message}`));
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=256`); await page.waitForFunction(() => globalThis.game?.loaded, null, { timeout: 90000 }); await page.evaluate(async (phone) => { await game.loaded; game.begin(); game.stop = true; if (!phone) game.set('quality', 'low'); game.set('drops', false); game.set('weather', 'clear'); game.set('auto', false); }, phone);
  for (const p of PLACES) for (const hour of [22, 13]) {
    const { url, seen } = await page.evaluate(async ([p, hour]) => {
      const g = game, sea = g.skyline.sea, [x, y, h] = p.eye, [tx, ty] = p.to, c = g.camera, V = g.THREE.Vector3; g.set('hour', hour); g.set('day', 357); g.rider.place(tx, ty); for (let i = 0; i < 1200 && (g.city.update(x, y, 0, 0, h), g.city.ready(x, y, 300) < 1); i++) await new Promise((r) => setTimeout(r, 25));
      g.sky.hour = hour; g.sky.rain = 0; g.sky.cloud = .3; g.sky.update(0, true); if (g.rider.wind) g.rider.wind.mean = g.rider.wind.gale = 2.5; for (let i = 0; i < 4; i++) g.step(.05);
      const look = () => { c.position.set(x, sea + h, -y); c.up.set(0, 1, 0); c.lookAt(tx, sea + h - 5, -ty); c.updateMatrixWorld(); g.U.uEye.value.copy(c.position); g.garage.ride.g.visible = false; g.scene.traverse((o) => { if (o.material?.defines?.FINE !== undefined) { o.position.x = x; o.position.z = -y; o.material.uniforms.uFine.value.set(x, -y, o.material.uniforms.uFine.value.z); } }); };
      look(); for (let i = 0; i < 4; i++) g.draw(); const w = document.createElement('canvas'), { width: W, height: H } = g.renderer.domElement; w.width = W; w.height = H; const k = w.getContext('2d', { willReadFrequently: true }); k.drawImage(g.renderer.domElement, 0, 0);
      const mean = (X, Y, Z, rx, ry) => { const q = new V(X, Z, -Y).project(c), a = Math.round((q.x * .5 + .5) * W), b = Math.round((.5 - q.y * .5) * H), d = k.getImageData(a - rx, b - ry, rx * 2, ry * 2).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j] += (d[i + j] / 255) ** 2.2 / (d.length / 4); return s; };
      const list = (p.spots || []).map(([n, ...a]) => [n, ...a]); for (const turn of p.walls) { const a = Math.atan2(ty - y, tx - x) + turn * Math.PI / 180; for (let s = 4; s < 200; s += .25) { const X = x + Math.cos(a) * s, Y = y + Math.sin(a) * s; if (g.terrain.ground(X, Y) > sea + 1.5) { list.push([`wall ${turn}°`, X, Y, 1.9]); break; } } }
      return { url: g.renderer.domElement.toDataURL('image/jpeg', .9), seen: list.map(([n, X, Y, up]) => ({ n, land: mean(X, Y, sea + up, 12, 5), water: mean(X, Y, sea - up, 16, 6) })) };
    }, [p, hour]);
    const at = `${kind}, ${p.name}, ${hour === 22 ? 'night' : 'day'}`, sum = (a) => a[0] * .3 + a[1] * .59 + a[2] * .11, red = (a) => a[0] / Math.max(a[1], 1e-4); if (process.env.SHOTS) writeFileSync(join(process.env.SHOTS, `mirror-${at.replace(/\W+/g, '-')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    for (const s of seen) { const part = sum(s.water) / Math.max(sum(s.land), 1e-4); console.log(`${at}, ${s.n}: ${(part * 100).toFixed(0)}% of the light, red to green ${red(s.land).toFixed(2)} on land, ${red(s.water).toFixed(2)} in the water`); if (part < LEAST) wrong.push(`${at}: ${s.n} is nearly black in the water`); }
    const [a, b] = seen; if (p.spots && hour === 22 && !(red(a.water) > red(b.water) * 1.15 === red(a.land) > red(b.land) * 1.15)) wrong.push(`${at}: the colours of the silos are lost in the water`);
  }
  await cx.close();
}));
await browser.close(); server.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : 'the water mirrors what stands beside it'); process.exit(wrong.length ? 1 : 0);
