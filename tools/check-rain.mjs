// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Stands in covered and in open places while it rains, and asks the game itself whether drops are drawn overhead. No roof may let
// rain through, clear glass included, and no open street may stay dry. The places are listed in cities/<city>/covered.json.
// usage: npm run build, then: node tools/check-rain.mjs [city] [names, with commas]        It needs Playwright, see tools/views.mjs.
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), [city = 'vancouver', only] = process.argv.slice(2), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const { dry, wet } = JSON.parse(readFileSync(new URL(`../cities/${city}/covered.json`, import.meta.url))), PLACES = [...dry.map((p) => ({ ...p, dry: true })), ...wet].filter((p) => !only || only.split(',').includes(p.name));
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });

// in the page: the share of the 2 by 2 metres round your head that some roof keeps dry, read from the same picture as the rain
async function visit({ at: [x, y, z] }) {
  const g = globalThis.game, wait = (ms) => new Promise((r) => setTimeout(r, ms)), N = 16, { THREE: T, renderer: r, camera: c, rain } = g;
  g.set('weather', 'rain'); g.set('hour', 14); g.rider.place(x, y, [x + 5, y], z); await g.loaded; for (let i = 0; i < 600 && (g.city.update(x, y), g.city.ready(x, y, 200) < 1); i++) await wait(50);
  g.sky.hour = 14; g.sky.rain = 1; g.sky.cloud = 1; g.sky.update(0, true); g.step(.016); g.garage.ride.g.visible = false;
  // An upper floor may belong to a room that opens only when someone walks in. The terrain alone can put us back on the street.
  const h = (z ?? g.terrain.surface(x, y, g.rider.z + 1.5)) + 1.7;
  c.position.set(x, h, -y); c.lookAt(x + 9, h, -y); c.updateMatrixWorld(); g.U.uEye.value.copy(c.position); g.scene.traverse((o) => o.userData.settle?.()); for (let i = 0; i < 100 && [...g.city.tiles.values()].some((t) => t.fine === 'asked' || t.shell === 'asked'); i++) await wait(50);
  rain.update(new T.Vector3()); for (let i = 0; i < 200 && !rain.shelter?.look; i++) await wait(30); rain.shelter.when = -1e9; rain.shelter.at.set(1e9, 0, 0); g.draw();
  const { map, matrix } = rain.roof, probe = new rain.m.material.constructor({ depthTest: false, side: 2, uniforms: { uRoof: map, uRoofAt: matrix, uAt: { value: c.position } }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = vec4(q, .5, 1.); }',
    fragmentShader: 'varying vec2 q; uniform vec3 uAt; uniform highp sampler2DShadow uRoof; uniform mat4 uRoofAt; void main(){ gl_FragColor = vec4(1. - texture(uRoof, (uRoofAt * vec4(uAt + vec3(q.x, 0., q.y), 1.)).xyz)); }' });
  const s = new T.Scene(), m = new T.Mesh(new T.BoxGeometry(1, 1, 1), probe), to = new T.WebGLRenderTarget(N, N), out = new Uint8Array(N * N * 4), auto = r.shadowMap.autoUpdate; m.frustumCulled = false; s.add(m); r.shadowMap.autoUpdate = false;
  r.setRenderTarget(to); r.render(s, new T.OrthographicCamera()); r.readRenderTargetPixels(to, 0, 0, N, N, out); r.setRenderTarget(null); r.shadowMap.autoUpdate = auto; to.dispose(); probe.dispose(); m.geometry.dispose(); return out.reduce((n, v, i) => n + (i % 4 === 0 && v > 127), 0) / N / N;
}
const wrong = []; async function go(places) {
  const page = await browser.newPage({ viewport: { width: 160, height: 90 } }); page.on('pageerror', (e) => wrong.push(`the page stopped with ${e.message}`));
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=512&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 60000 }); await page.evaluate(() => globalThis.game.set('quality', 'high'));
  for (const p of places) { const share = await page.evaluate(visit, p), ok = p.dry ? share > .98 : share < .02; if (!ok) wrong.push(p.name); console.log(`${ok ? 'ok   ' : 'WRONG'} ${p.name}: ${Math.round(share * 100)}% under a roof, should be ${p.dry ? 'covered' : 'open'}`); }
  await page.close();
}
const pages = +process.env.PAGES || 2; await Promise.all(Array.from({ length: pages }, (_, k) => go(PLACES.filter((_, i) => i % pages === k)))); await browser.close(); server.close();
console.log(wrong.length ? `\n${wrong.length} to fix: ${wrong.join('; ')}` : `\nRain stays out of ${PLACES.filter((p) => p.dry).length} covered places and falls in ${PLACES.filter((p) => !p.dry).length} open ones.`); process.exitCode = wrong.length ? 1 : 0;
