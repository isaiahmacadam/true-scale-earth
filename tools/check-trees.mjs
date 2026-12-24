// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Do distant trees look like the close ones? Draws the same trees as models and as distance cards, on six days of the year, from the
// street and from a plane, and compares how much of the picture they cover and how bright they are.
// usage: npm run build, then: node tools/check-trees.mjs [picture.jpg]        needs Playwright, like tools/views.mjs
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const COVER = [.5, 1.35], LIGHT = [.8, 1.2];            // the card against the model; brightness runs from 0 to 765, and 30 of that is black to the eye
const TREES = [[0, 3, 13, 'maple'], [0, 6, 13, 'plum'], [2, 1, 16, 'narrow tree'], [3, 7, 9, 'early cherry'], [3, 8, 9, 'late cherry'], [4, 2, 18, 'tall open tree'], [4, 5, 18, 'plane tree'], [1, 12, 24, 'larch'], [1, 0, 24, 'conifer'], [5, 0, 14, 'dense conifer']], TALL = [3.3, 6.2, 7, 2.3, 3.5, 6];
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const W = 1400, H = 420, browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(`http://localhost:${server.address().port}/?hold&sky=512&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 60000 });
const { rows, picture } = await page.evaluate(async ([TREES, TALL, W, H]) => {
  const g = globalThis.game, T = g.trees, { THREE, scene, renderer: gl, camera: cam } = g; await g.loaded; g.set('quality', 'high'); g.set('hour', 14); g.set('weather', 'clear'); for (let i = 0; i < 3; i++) { g.step(.1); g.draw(); } scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) o.visible = false; });
  const { x: X, y: Y } = g.rider, Z = 300, o = new Float32Array(TREES.flatMap(([s, k, h], i) => [X, Y + (4.5 - i) * 11, Z, h, h / TALL[s], s | k << 8])), cards = T.tileMesh(o), v = new THREE.Vector3(), days = [15, 88, 103, 200, 290, 306]; cards.frustumCulled = false; scene.add(cards);
  const sheet = document.createElement('canvas'), small = document.createElement('canvas'), s2 = sheet.getContext('2d'), m2 = small.getContext('2d', { willReadFrequently: true }); sheet.width = W; sheet.height = days.length * H; small.width = W; small.height = H; const rows = [];
  // four samples to a dot, as in the game: without them the soft edges of leaves let the picture before shine through
  const film = new THREE.WebGLRenderTarget(W, H, { samples: 4, internalFormat: 'RGBA8', colorSpace: 'srgb' }), raw = new Uint8Array(W * H * 4), im = m2.createImageData(W, H); film.isXRRenderTarget = true;
  const shoot = (bg) => { gl.setRenderTarget(film); gl.setClearColor(bg, 1); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(film, 0, 0, W, H, raw); gl.setRenderTarget(null); for (let y = 0; y < H; y++) im.data.set(raw.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; m2.putImageData(im, 0, 0); return im.data.slice(); };
  [[62, 10], [200, 40]].forEach(([far, tilt], place) => {
    const t = tilt * Math.PI / 180; cam.fov = 2 * Math.atan(18 / far) * 57.3; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(X - far * Math.cos(t), Z + 9 + far * Math.sin(t), -Y); cam.lookAt(X, Z + 9, -Y); cam.updateMatrixWorld(true); scene.background = null;
    days.forEach((day, line) => { T.on(day); const seen = [0, .5, 1].map((card) => {            // a model, the same turned half round, a card
      const turn = card * 6.283; card = Math.floor(card);
      cards.visible = !!card; T.reachU.value = card ? 0 : 1e9; for (const p of T.near.flat()) { p.begin(); p.m.visible = !card; }
      if (!card) for (let i = 0; i < o.length; i += 6) T.plant(o.subarray(i, i + 6), turn); for (const p of T.near.flat()) p.end();
      if (!line) for (let i = 0; i < 3; i++) shoot(0);      // light and shadow settle after a move
      const dark = shoot(0), light = shoot(0xffffff); shoot(0x9fb4c8); s2.drawImage(small, 0, 0, W, H, place * W / 2, (line * 2 + card) * H / 2, W / 2, H / 2);
      return TREES.map((_, i) => { const x = (v.set(X, Z + 5, -o[i * 6 + 1]).project(cam).x * .5 + .5) * W, w = 5.4 * H / 36; let a = 0, c = 0; for (let j = 0; j < H; j++) for (let k = Math.max(0, Math.round(x - w)); k < Math.min(W, x + w); k++) { const q = (j * W + k) * 4; a += 1 - (light[q + 1] - dark[q + 1]) / 255; c += dark[q] + dark[q + 1] + dark[q + 2]; } return [a, c / Math.max(a, 1)]; });
    }); TREES.forEach(([, , , name], i) => rows.push([name, day, place ? 'plane' : 'street', 2 * seen[2][i][0] / (seen[0][i][0] + seen[1][i][0]), (seen[2][i][1] + 30) / ((seen[0][i][1] + seen[1][i][1]) / 2 + 30)])); });
  });
  return { rows, picture: sheet.toDataURL('image/jpeg', .9) };
}, [TREES, TALL, W, H]);
await browser.close(); server.close(); if (process.argv[2]) writeFileSync(process.argv[2], Buffer.from(picture.split(',')[1], 'base64'));
const out = (v, [a, b]) => !(v >= a && v <= b), bad = rows.filter((r) => out(r[3], COVER) || out(r[4], LIGHT)), span = (k) => `${Math.min(...rows.map((r) => r[k])).toFixed(2)} to ${Math.max(...rows.map((r) => r[k])).toFixed(2)}`;
console.log(`${bad.length ? 'WRONG' : 'ok   '} distant trees against close ones, ${rows.length} cases: ${span(3)} of the cover, ${span(4)} of the brightness`);
for (const [n, d, p, c, l] of bad.slice(0, 12)) console.log(`      ${n} on day ${d} from the ${p}: cover ${c.toFixed(2)}, brightness ${l.toFixed(2)}`); process.exitCode = bad.length ? 1 : 0;
