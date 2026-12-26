// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Makes films of the game: takes the shots of a city (cities/<city>/shots.json) picture by picture in the film mode (src/intro/film.js).
// usage: npm run build, then: node tools/film.mjs <folder> [--shots a,b] [--list file] [--size 1920x1080] [--fps 30] [--samples 8]
//        (an upright size films the shots that have a `tall`, with what is different there) [--shutter .5] [--quality high] [--workers 1]        --at 0,.5,1 takes only single pictures at those shares of each shot
//        An empty file <folder>/<shot>.done says that a shot is finished, although its pictures were moved elsewhere.
//        --use file: { "shot-name": [from, to], ... } takes only these seconds of each shot, and only these shots: what the cut of a film really shows
// Every shot gets a folder of numbered pictures, and what is already there is kept, so a stopped run carries on. A picture on which nothing was drawn, all one color, stops the run. ffmpeg makes the film:
//   ffmpeg -framerate 30 -i <folder>/<shot>/%04d.jpg -crf 16 -pix_fmt yuv420p shot.mp4
// Keep pictures and films out of the repository. It needs Playwright, which is not part of this project: npm install --no-save playwright
// CHROME names a browser to use. On a computer with a graphics card add --gpu: many times faster.
import { createServer } from 'node:http'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module'; import { oneColour } from './one-colour.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, out = args[0];
if (!out || out.startsWith('--')) { console.error('Say where the pictures go: node tools/film.mjs <folder>'); process.exit(2); }
const city = process.env.CITY || 'vancouver', root = resolve(process.env.DIST || 'dist'), [W, H] = opt('size', '1920x1080').split('x').map(Number), fps = +opt('fps', 30), only = opt('shots')?.split(','), at = opt('at')?.split(',').map(Number), use = opt('use') && JSON.parse(readFileSync(opt('use'))), how = { fps, ...(opt('samples') && { samples: +opt('samples') }), ...(opt('shutter') && { shutter: +opt('shutter') }) };
const id = (s) => s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), shots = JSON.parse(readFileSync(opt('list', new URL(`../cities/${city}/shots.json`, import.meta.url)))).shots.filter((s) => only ? only.includes(id(s)) : use ? use[id(s)] : s.film !== false && (H <= W || s.tall)).map((s) => H > W && s.tall ? { ...s, ...s.tall } : s);
if (!shots.length) { console.error('No shot has that name'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
// a browser for each worker: without a graphics card one browser keeps only a processor or two busy
const launch = () => chromium.launch({ executablePath: process.env.CHROME, args: args.includes('--gpu') ? ['--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });

const queue = [...shots].sort((a, b) => b.seconds - a.seconds);
async function worker() {
  const browser = await launch(), page = await browser.newPage({ viewport: { width: W, height: H } }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { console.error('ERROR', e.message); process.exitCode = 1; }); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 200)); });
  await page.goto(`http://localhost:${server.address().port}/?film&hold&person=new&sky=${opt('sky', 1024)}&city=${city}`, { timeout: 0 }); await page.waitForFunction(() => globalThis.game?.film, null, { timeout: 240000 }); await page.evaluate((q) => globalThis.game.set('quality', q), opt('quality', 'high'));
  while (queue.length) {
    const s = queue.shift(), dir = join(out, id(s)), N = Math.round(s.seconds * fps), file = (n) => join(dir, `${at ? 'look-' : ''}${String(n).padStart(4, '0')}.jpg`), want = new Set(at ? at.map((k) => Math.round(k * (N - 1))) : Array.from({ length: N }, (_, n) => n).filter((n) => !existsSync(`${dir}.done`) && !existsSync(file(n)) && (!use?.[id(s)] || n >= Math.floor(use[id(s)][0] * fps) && n <= Math.ceil(use[id(s)][1] * fps)))); if (!want.size) continue;
    mkdirSync(dir, { recursive: true }); let t0 = Date.now(), done = 0; await page.evaluate((s) => globalThis.game.film.open(s), at ? { ...s, before: s.before ?? 3 } : s); const opened = (Date.now() - t0) / 1000; t0 = Date.now();
    // for single pictures along a path nothing has to happen in between; a ride is ridden in bigger steps
    for (let n = 0; n <= Math.max(...want); n++) { const draw = want.has(n); if (at && !draw && (!(s.ride || s.follow || s.live) || n % 3)) continue; const url = await page.evaluate(([n, o]) => globalThis.game.film.take(n, o), at && !draw ? [n / 3, { ...how, fps: fps / 3, draw }] : [n, { ...how, draw, sure: !!at }]); if (!url) continue; if (await page.evaluate(oneColour, url)) { console.error(`${id(s)}: picture ${n} is all one color: nothing was drawn, or it was not read back. The film stops here`); process.exitCode = 1; queue.length = 0; break; } writeFileSync(file(n), Buffer.from(url.split(',')[1], 'base64')); done++; }
    console.log(`${id(s)}: ${done} pictures, ready in ${opened.toFixed(0)} s, then ${((Date.now() - t0) / 1000 / Math.max(1, done)).toFixed(2)} s each`);
  }
  await browser.close();
}
await Promise.all(Array.from({ length: Math.min(queue.length, +opt('workers', 1)) }, worker)); server.close();
