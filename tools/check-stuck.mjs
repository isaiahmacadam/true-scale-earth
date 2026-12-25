// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Breaks the start in each way that has been thought of. The page has to get over it by itself, or say what is wrong and offer a way on: it must never just sit there.
// published: a new version took the place of the files this page asks for. program: the program never comes. silent: a file of the city that nothing answers for, once. dead: nothing ever
// answers for it. worker: the thread that builds the streets doesn't start at first. threads: it never does. part: a part of that thread's program is refused at first. square: each square of the map is refused twice. graphics: no 3D graphics. old: a browser from before 2023.
// app: an app such as Instagram puts a script of its own into the page, which the page refuses: nothing of the game is missing.
// usage: npm run build, then: node tools/check-stuck.mjs [published,program,...]        It needs Playwright, see tools/views.mjs. SHOTS=folder keeps a picture of each message.
import { createServer } from 'node:http'; import { existsSync, readFileSync } from 'node:fs'; import { basename, extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, wrong = [];
// gone and mute: whether this request is refused or never answered, n: how often this file was asked for, opened: how often the page was. says: what has to stand there, starts: whether the game has to get ready
const KINDS = {
  published: { gone: (f, n, opened) => /^assets\/.*\.js$/.test(f) && opened < 2, starts: true, opened: 2 }, program: { gone: (f) => /^assets\/main-/.test(f), says: /did not arrive/, ways: 1, opened: 2 },
  silent: { mute: (f, n) => /maps\.\w+$/.test(f) && n === 1, says: /waiting for the connection/i, starts: true, opened: 1 }, dead: { mute: (f) => /maps\.\w+$/.test(f), says: /waiting for the connection/i, ways: 2, opened: 1 },
  worker: { gone: (f, n) => /tile\.worker/.test(f) && n < 4, starts: true, opened: 1 }, threads: { gone: (f) => /tile\.worker/.test(f), says: /did not arrive/, ways: 1, opened: 2 },
  part: { gone: (f, n) => /assets\/(coarse|seams|shopfronts)-/.test(f) && n < 2, starts: true, opened: 1, whole: true }, square: { gone: (f, n) => /tiles\//.test(f) && n < 3, starts: true, opened: 1, whole: true },
  graphics: { before: () => { HTMLCanvasElement.prototype.getContext = () => null; }, says: /3D graphics/, ways: 1, opened: 1 }, old: { before: () => { delete globalThis.DecompressionStream; }, says: /too old/, ways: 0, opened: 1 },
  app: { before: () => addEventListener('DOMContentLoaded', () => { document.head.appendChild(document.createElement('script')).src = 'https://app.invalid/own.js'; }), starts: true, opened: 1, quiet: /did not arrive/ },
}, names = process.argv[2]?.split(',') || Object.keys(KINDS), AT = 2;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });

async function look(name) {
  const kind = KINDS[name], asked = new Map(), from = Date.now(); let opened = 0;
  const server = createServer((q, r) => {
    const f = decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html').slice(1), full = join(root, f); if (basename(f) === 'index.html' && q.headers['sec-fetch-mode'] === 'navigate') opened++; const n = (asked.get(f) || 0) + 1; asked.set(f, n);
    if (!full.startsWith(root) || !existsSync(full) || kind.gone?.(f, n, opened)) { r.writeHead(404); r.end(); return; } if (kind.mute?.(f, n)) return; r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(readFileSync(full));
  }).listen(0);
  const cx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), page = await cx.newPage(), said = new Set(); if (kind.before) await page.addInitScript(kind.before); await page.goto(`http://localhost:${server.address().port}/?sky=128`, { waitUntil: 'commit' });
  const now = () => page.evaluate(() => ({ ready: !!globalThis.game?.way?.ready, failed: globalThis.game?.city?.failed, says: document.querySelector('#guard p')?.textContent, ways: document.querySelectorAll('#guard button').length })).catch(() => ({})); let s = {}, met = false;
  while (Date.now() - from < 200000) { s = await now(); if (s.says && !said.has(s.says)) { said.add(s.says); if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `stuck-${name}-${said.size}.png`) }); } met = kind.starts ? s.ready && !(kind.whole && s.failed) : kind.says.test(s.says) && s.ways === kind.ways; if (met) break; await new Promise((go) => setTimeout(go, 250)); }
  if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `stuck-${name}.png`) }).catch(() => {});
  if (!met) wrong.push(`${name}: ${kind.starts ? 'the start button never works' : `it should say ${kind.says} with ${kind.ways} buttons`}, it says ${JSON.stringify(s)}`); if (kind.says && ![...said].some((t) => kind.says.test(t))) wrong.push(`${name}: it never said ${kind.says}`); if (kind.quiet && [...said].some((t) => kind.quiet.test(t))) wrong.push(`${name}: it says that a file is missing`); if (opened !== kind.opened) wrong.push(`${name}: the page was opened ${opened} times, not ${kind.opened}`);
  console.log(`${name}: ${met ? 'fine' : 'WRONG'} after ${Math.round((Date.now() - from) / 1000)} s, opened ${opened} times, said: ${[...said].join(' | ') || 'nothing'}`); await cx.close(); server.closeAllConnections(); server.close();
}
const todo = [...names]; await Promise.all(Array.from({ length: AT }, async () => { while (todo.length) await look(todo.shift()); }));
await browser.close(); console.log(wrong.length ? wrong.map((w) => `WRONG ${w}`).join('\n') : 'the start always goes on, or says why not'); process.exit(wrong.length ? 1 : 0);
