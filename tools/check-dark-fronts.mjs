// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Can you still make out a dark shop front at night? Paint that only takes up light turns into a black hole. At 9 PM this check looks straight at
// the darkest fronts of the city twice, once in the blackest paint there is and once grey like a sidewalk, in the same light: the black one has to
// give back a share of it, as the smooth coat on real paint does.
// usage: npm run build, then: node tools/check-dark-fronts.mjs        needs Playwright, like tools/views.mjs. DIST=<folder> and CITY=<city> choose what to look at
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';
import { buildDetails, plan, isShop, TYPES } from '../src/city/shopfronts.js'; import { readShops } from '../tests/shops-read.js';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const LEAST = .025, MEAN = .04, DARK = .03, SPOTS = 3, EACH = 8;      // the share that has to come back from each front and from all together (without the coat it is .018), how much light dark paint throws back at most, and how many fronts to look at in how many streets
const lum = (c) => c.reduce((s, v, i) => s + (v / 255) ** 2.2 * [.3, .55, .15][i], 0), TOP = 4.4;

// the darkest fronts, one street after the other, each as a shape of its own on level ground
const fronts = readShops(new URL(`../public/data/${city}/`, import.meta.url)).all.filter((s) => isShop(TYPES.indexOf(s.type)) && s.name && s.no > 0 && s.W < 14).map((s) => {
  const f = { ...s, type: TYPES.indexOf(s.type), o: [s.t[1], -s.t[0]], a: [0, 0], z: 0, low: 0, high: 0, top: TOP, H: TOP, walk: 2 }, q = plan(f); return { f, x: s.x, y: s.y, dark: q.wood || q.tile || q.awning ? 1 : Math.max(lum(q.board), lum(q.frame)) };
}).filter((s) => s.dark < DARK).sort((a, b) => a.dark - b.dark);
const spots = []; for (const s of fronts) if (spots.length < SPOTS && spots.every((p) => Math.hypot(p.x - s.x, p.y - s.y) > 500)) spots.push(s);
const jobs = spots.map((p) => ({ x: p.x, y: p.y, fronts: fronts.filter((s) => Math.hypot(p.x - s.x, p.y - s.y) < 150).slice(0, EACH).map((s) => { const d = buildDetails([s.f]); return { name: `${s.f.name}, number ${s.f.no}`, x: s.x, y: s.y, t: s.f.t, o: s.f.o, W: s.f.W, pos: [...d.pos], nor: [...d.nor], loc: [...d.loc], kind: [...d.kind], tint: [...d.tint], idx: [...d.idx] }; }) }));

const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 320, height: 200 } });
await page.goto(`http://localhost:${server.address().port}/?hold&sky=512&city=${city}`, { timeout: 0 }); await page.waitForFunction(() => globalThis.game, null, { timeout: 240000 });
const rows = []; for (const job of jobs) rows.push(...await page.evaluate(async ({ x, y, fronts, TOP, DARK }) => {
  const g = globalThis.game, T = g.THREE, Shape = Object.getPrototypeOf(T.BoxGeometry), rest = (ms) => new Promise((r) => setTimeout(r, ms)); g.set('quality', 'low'); g.rider.place(x, y, [x + 9, y]); await g.loaded; for (let i = 0; i < 600 && (g.city.update(x, y), g.city.ready(x, y, 200) < 1); i++) await rest(50);
  g.set('hour', 21); g.set('day', 355); g.set('weather', 'clear'); g.sky.day = g.state.day; g.sky.hour = 21; g.sky.rain = 0; g.sky.update(0, true); g.step(.016); g.draw();
  const w = 96, h = 48, scene = new T.Scene(), rt = new T.WebGLRenderTarget(w, h, { type: T.FloatType }), light = (v) => (v / 255) ** 2.2, out = [];
  for (const f of fronts) {
    const z = Math.max(g.terrain.surface(f.x + f.o[0], f.y + f.o[1], 1e3), .35), kind = Uint8Array.from(f.kind), tint = Uint8Array.from(f.tint), grey = tint.slice(), black = tint.slice(); for (let k = 0; k < kind.length; k += 4) if ([0, 5, 7].includes(kind[k]) && Math.max(...[0, 1, 2].map((i) => light(tint[k + i]))) < DARK * 1.5) { grey.fill(148, k, k + 3); black.fill(0, k, k + 3); }
    const s = new Shape(); for (const [n, a, c, norm] of [['position', new Float32Array(f.pos), 3], ['normal', new Int8Array(f.nor), 4, true], ['loc', new Int16Array(f.loc), 4], ['kind', kind, 4], ['tint', tint, 4]]) s.setAttribute(n, new T.BufferAttribute(a, c, !!norm)); s.setIndex(f.idx);
    const m = new T.Mesh(s, g.city.mats.shops), at = [f.x - f.t[0] * f.W / 2, f.y - f.t[1] * f.W / 2]; m.position.set(at[0], z, -at[1]); m.frustumCulled = false; scene.add(m);
    const eye = new T.OrthographicCamera(-f.W / 2, f.W / 2, TOP - 1.6, -1.6, .1, 9), look = (t) => { s.setAttribute('tint', new T.BufferAttribute(t, 4)); const px = new Float32Array(w * h * 4); g.renderer.setRenderTarget(rt); g.renderer.clear(); g.renderer.render(scene, eye); g.renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); g.renderer.setRenderTarget(null); return px; };
    eye.position.set(f.x + f.o[0] * 5, z + 1.6, -(f.y + f.o[1] * 5)); eye.lookAt(f.x, z + 1.6, -f.y); const a = look(black), b = look(grey); let n = 0, dark = 0, pale = 0;
    for (let i = 0; i < a.length; i += 4) { const p = a[i] * .3 + a[i + 1] * .55 + a[i + 2] * .15, q = b[i] * .3 + b[i + 1] * .55 + b[i + 2] * .15; if (q - p > 1e-5) { n++; dark += p; pale += q; } }
    out.push({ name: f.name, x: f.x, y: f.y, paint: n / (w * h), share: dark / pale }); scene.remove(m); s.dispose();
  }
  return out;
}, { ...job, TOP, DARK }));
await browser.close(); server.close();
const seen = rows.filter((r) => r.paint > .1), mean = seen.reduce((n, r) => n + r.share, 0) / seen.length, bad = seen.filter((r) => r.share < LEAST), ok = seen.length >= 5 && !bad.length && mean >= MEAN, pc = (v) => (v * 100).toFixed(1) + '%';
console.log(`${ok ? 'ok   ' : 'WRONG'} black paint on ${seen.length} shop fronts at 9 PM gives back ${pc(mean)} of what grey paint does, at least ${pc(MEAN)} is needed to make out its frames and edges`);
for (const r of bad.slice(0, 10)) console.log(`      as good as black: ${r.name} at ${r.x.toFixed(0)}, ${r.y.toFixed(0)}, ${pc(r.share)}`); process.exitCode = ok ? 0 : 1;
