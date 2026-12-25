// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Opens the game on a computer the way a visitor does, with everything that the start draws ahead (src/core/warm.js), and looks at one whole picture from four sides:
// does each thing that is drawn know where its corners are? What is drawn before three.js has taken it up is connected to nothing, for good: its triangles then
// go from one block of the city to another, as black shards across buildings. The other checks begin with ?hold, which skips that part of the start, so they can't see it.
// usage: npm run build, then: node tools/check-connected.mjs        DIST=folder looks at another version. It needs Playwright, see tools/views.mjs
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, wrong = [];
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage(); page.on('pageerror', (e) => wrong.push(e.message));
await page.goto(`http://localhost:${server.address().port}/?sky=64`); await page.waitForFunction(() => globalThis.game?.way && game.way.now === null, null, { timeout: 300000, polling: 250 }).catch(() => wrong.push('nobody can ever start'));
const [count, bad] = await page.evaluate(async () => {
  const g = game, r = g.renderer, gl = r.getContext(), draw = r.renderBufferDirect, bad = {}, seen = new Set(); g.stop = true; g.begin(); g.set('quality', 'high');
  r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    draw.call(this, camera, scene, geometry, material, object, group); const p = gl.getParameter(gl.CURRENT_PROGRAM), a = geometry.attributes; if (!p || geometry.drawRange.count <= 0) return; seen.add(object);      // nothing of it is wanted in this picture: three.js connects nothing either
    for (const k of ['position', 'place']) { const at = a[k] ? gl.getAttribLocation(p, k) : -1; if (at >= 0 && !gl.getVertexAttrib(at, gl.VERTEX_ATTRIB_ARRAY_ENABLED)) { const own = [object.material].flat()[0], n = `${object.name || own.customProgramCacheKey().slice(0, 30) || own.type}, drawn with ${material.type}`; bad[n] = (bad[n] || 0) + 1; } }
  };
  for (let i = 0; i < 4; i++) { g.rider.a = g.rider.a + Math.PI / 2; g.head.reset(g.rider.a); g.step(.05); g.draw(); await new Promise((go) => setTimeout(go)); } r.renderBufferDirect = draw; return [seen.size, bad];
}).catch((e) => { wrong.push(e.message); return [0, {}]; });
for (const [k, n] of Object.entries(bad)) wrong.push(`${k}: its corners are connected to nothing (${n} times)`); if (count < 100) wrong.push(`only ${count} things were drawn`);
await browser.close(); server.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : `all ${count} things that were drawn know where their corners are`); process.exit(wrong.length ? 1 : 0);
