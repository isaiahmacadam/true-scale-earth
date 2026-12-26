// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Is the light at night where it belongs? Holds a white card near the ground and high above the same street lamps, and compares
// how bright it gets. Street light must not reach planes, roofs or upper floors from below.
// usage: npm run build, then: node tools/check-light.mjs        needs Playwright, like tools/views.mjs
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';
import { fold, PLACES } from '../src/world/slim.js';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const ABOVE = .12;                                      // a card 30 m above the lamps may get this share of the light at the ground, no more
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 320, height: 200 } });
await page.goto(`http://localhost:${server.address().port}/?hold&sky=512&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 60000 });
const sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => fold(...n));      // the six directions of a box, as shapes store them
const rows = await page.evaluate(async ({ sides, PLACES }) => {
  const g = globalThis.game, T = g.THREE, rest = (ms) => new Promise((r) => setTimeout(r, ms)); await g.loaded; g.set('quality', 'high'); for (let i = 0; i < 600 && (g.city.update(g.rider.x, g.rider.y), g.city.ready(g.rider.x, g.rider.y, 500) < 1); i++) await rest(50);
  g.set('hour', 23.5); g.set('weather', 'clear'); g.sky.hour = 23.5; g.sky.update(0, true); g.step(.016);
  // the card is painted with a look from the game's own list (see src/world/slim.js): the palest one that neither shines nor glows
  g.draw(); let mat; g.scene.traverse((o) => { if (o.isMesh && o.material.customProgramCacheKey?.() === 'kitboat' && g.renderer.properties.get(o.material).uniforms?.uLooks) mat = o.material; }); const L = g.renderer.properties.get(mat).uniforms.uLooks.value.image.data; let pale = 0, most = -1; for (let i = 0; i < L.length / 8; i++) { const [r, gr, b, , , metal, glow] = L.subarray(i * 8, i * 8 + 8); if (metal === 0 && glow === 0 && Math.min(r, gr, b) > most) { most = Math.min(r, gr, b); pale = i; } }
  const box = new T.BoxGeometry(2, .1, 2), look = new Uint16Array(48); for (let v = 0; v < 24; v++) { const n = pale + sides[v >> 2] * PLACES; look[v * 2] = n & 65535; look[v * 2 + 1] = n >>> 16; } box.setAttribute('look', new T.BufferAttribute(look, 2)); box.deleteAttribute('normal');
  const card = new T.Mesh(box, mat), scene = new T.Scene(), eye = new T.OrthographicCamera(-.5, .5, .5, -.5, .1, 9), rt = new T.WebGLRenderTarget(4, 4, { type: T.FloatType }), px = new Float32Array(64); scene.add(card); eye.up.set(0, 0, -1);
  const light = (x, y, z, up) => { card.position.set(x, z, -y); card.updateMatrixWorld(); eye.position.set(x, z + up * 3, -y); eye.lookAt(x, z, -y); g.renderer.setRenderTarget(rt); g.renderer.render(scene, eye); g.renderer.readRenderTargetPixels(rt, 0, 0, 4, 4, px); g.renderer.setRenderTarget(null); return px[0] + px[1] + px[2]; };
  const out = []; for (const t of g.city.tiles.values()) for (let i = 0, k = 0, o = t.objs; i < o.length && k < 3; i += 5) if (o[i + 4] === 8) { k++; const [x, y, z] = [o[i] + Math.cos(o[i + 3]) * 3, o[i + 1] + Math.sin(o[i + 3]) * 3, o[i + 2]]; out.push([x, y, light(x, y, z + 1, 1), light(x, y, z + 38, 1), light(x, y, z + 38, -1), light(x, y, z + 150, -1)]); }
  return out;
}, { sides, PLACES });
await browser.close(); server.close();
const bad = rows.filter(([, , low, top, under, plane]) => Math.max(top, under) > low * ABOVE || plane > low * .02), mean = (k) => rows.reduce((s, r) => s + r[k] / r[2], 0) / rows.length * 100;
console.log(`${bad.length || rows.length < 10 ? 'WRONG' : 'ok   '} light at ${rows.length} lamps. Against the ground, 30 m above the lamps: ${mean(3).toFixed(1)}% on top, ${mean(4).toFixed(1)}% from below, and ${mean(5).toFixed(1)}% under a plane at 150 m`);
for (const [x, y] of bad.slice(0, 10)) console.log(`      too much light above the lamp at ${x.toFixed(0)}, ${y.toFixed(0)}`); process.exitCode = bad.length || rows.length < 10 ? 1 : 0;
