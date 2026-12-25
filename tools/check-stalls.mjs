// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Starts like a visitor on an iPhone who taps at once, rides for a minute and counts the surfaces that are drawn for the first time meanwhile. On Apple's cards the first
// drawing with each new text for the dots holds the picture: 70 ms on a fast Mac, longer on a phone. A text that was drawn before costs nothing, so only new ones count,
// and small ones, for shadows, lines and the like, take a tenth of that. Nothing is really drawn here: only which program would be, and when.
// usage: npm run build, then: node tools/check-stalls.mjs [seconds]        It needs Playwright, see tools/views.mjs. DIST names another folder. The limit is `stalls` in tools/limits.json
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), secs = +process.argv[2] || 60, most = JSON.parse(readFileSync(new URL('limits.json', import.meta.url))).stalls, root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' })).newPage(); page.setDefaultTimeout(240000);
await page.addInitScript(() => {
  globalThis.eager = 90000;      // see src/core/warm.js
  const G = WebGL2RenderingContext.prototype, text = new WeakMap(), of = new WeakMap(), known = new Set(), list = globalThis.FIRST = []; let program = null;
  // two texts that differ only in what is switched on at their top, and off again right after it, are the same to the card
  const plain = (s) => { const off = s.indexOf('#undef FLAT_SHADED\n#undef OPAQUE'); return off < 0 ? s : s.replace(/^#define (FLAT_SHADED|OPAQUE|FLIP_SIDED|DOUBLE_SIDED) *$/gm, ''); };
  const over = (k, f) => { const was = G[k]; G[k] = function (...a) { f(this, ...a); return was.apply(this, a); }; }; over('shaderSource', (g, s, t) => text.set(s, t)); over('useProgram', (g, p) => { program = p; }); over('attachShader', (g, p, s) => { if (g.getShaderParameter(s, g.SHADER_TYPE) === g.FRAGMENT_SHADER) of.set(p, s); });
  const note = () => { const t = plain(text.get(of.get(program)) || ''); if (known.has(t)) return; known.add(t); list.push([performance.now(), t.length, program]); };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) G[k] = note;
  const ask = G.getExtension; G.getExtension = function (n) { const e = ask.call(this, n); if (n === 'WEBGL_multi_draw' && e) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = note; return e; };
});
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForFunction(() => document.querySelector('.go')?.disabled === false); await page.evaluate(() => document.querySelector('.go').click());
await page.waitForFunction(() => { const c = document.querySelector('#ui')?.classList; return globalThis.game?.prepared && c && !c.contains('title') && !c.contains('waits'); }, null, { polling: 50 });
const from = await page.evaluate(async () => { const t = performance.now(), { pilot } = game; if (typeof pilot.net === 'function') pilot.net = await pilot.net(); setTimeout(() => pilot.start(), 3000); return t; }); await page.waitForTimeout(secs * 1000);
const [before, during] = await page.evaluate((from) => { game.stop = true; const name = (p) => { const q = game.renderer.info.programs.find((q) => q.program === p); return q?.cacheKey.match(/([\w.]+)(?: firm)?(?:cover)?$/)?.[1] || q?.name || 'gone'; }, big = FIRST.filter((e) => e[1] > 40000); return [big.filter((e) => e[0] < from).length, big.filter((e) => e[0] >= from).map((e) => [((e[0] - from) / 1000).toFixed(1), name(e[2])])]; }, from);
await browser.close(); server.close(); for (const [t, n] of during) console.log(`      after ${t} s: ${n}`);
const ok = during.length <= most; console.log(`${ok ? 'ok   ' : 'WRONG'} ${during.length} large surfaces are drawn for the first time in the first ${secs} s of a ride, ${before} before it, limit ${most}`); process.exit(ok ? 0 : 1);
