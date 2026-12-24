// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Shows one person in the game for somebody to judge: pictures from sidewalk distance, close up and across the street, by day, in the
// evening and in rain, with the settings of a computer and of a phone, and a short clip in which that person walks and then runs past.
// The person is marked with `star: true`, and the address has ?person=new, so figures.js can draw the new one for exactly this person
// (packs/game/tasks/better-people.md). Without a new one you see how people look today.
// usage: npm run build, then: node tools/show-person.mjs <folder outside the project> [--no-clip] [--role walk] [--old] [--gpu]
//        roles: walk, elder, visit, jog, child. --old leaves ?person=new out. --gpu is many times faster on a
//        computer with a graphics card; without one the clip takes ten minutes or more. Open index.html in that folder.
// It needs Playwright, which is not part of this project: npm install --no-save playwright. CHROME names a browser to use.
// The clip needs ffmpeg. Without it the single pictures of the clip stay in the folder.
import { spawnSync } from 'node:child_process'; import { createServer } from 'node:http'; import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { CLIPS } from '../src/life/gait.js';

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist'), args = process.argv.slice(2), has = (n) => args.includes(n), at = args.indexOf('--role'), ROLE = at < 0 ? 'walk' : args[at + 1], out = args[0]?.startsWith('--') ? '' : args[0], FPS = 30, SECONDS = 4;
if (!out || `${resolve(out)}/`.startsWith(resolve(root) + '/')) { console.error('Name a folder outside the project: it holds no pictures. Example: node tools/show-person.mjs ../person'); process.exit(2); }
if (!existsSync(join(dist, 'index.html'))) { console.error('Run "npm run build" first.'); process.exit(2); }
const [X, Y] = JSON.parse(readFileSync(join(root, 'tools/models.json')))._places.land;

// --- these run inside the page ---
async function settle([x, y], quality) {
  const g = globalThis.game, rest = () => new Promise((r) => setTimeout(r, 40)); await g.loaded; g.begin(); for (let i = 0; i < 500 && !(g.crowd?.figures.near && g.parks); i++) { g.step(.02); await rest(); } await g.crowd.figures.ready; g.set('quality', quality); g.rider.place(x + 60, y, [x, y]);
  for (let i = 0; i < 900 && (g.city.update(x, y), g.city.ready(x, y, 300) < 1); i++) await rest(); for (let i = 0; i < 300 && !g.crowd.people.walks.length; i++) { g.step(.05); await rest(); }
}
// s: clip and moment of the movement, how far along the way, camera distance d, its height, what it looks at, side it stands on, hour, rain
function shot(s, [x, y], role, encoded) {
  const g = globalThis.game, P = g.crowd.people, c = g.camera, z = (u, v) => g.terrain.surface(u, v, 1e3), a = -.6, px = x + Math.cos(a) * (s.along || 0), py = y + Math.sin(a) * (s.along || 0), b = a + s.side, cx = x + Math.cos(b) * s.d, cy = y + Math.sin(b) * s.d;
  if (!s.go) { g.set('hour', s.hour); g.set('day', 165); g.set('weather', s.rain ? 'rain' : 'clear'); Object.assign(g.sky, { day: 165, hour: s.hour, rain: s.rain ? 1 : 0, cloud: s.rain ? 1 : .3, wet: s.rain ? 1 : 0 }); g.sky.update(0, true); g.step(.001); }
  P.clear(); P.seed = 11; const p = P.add(role, P.walks[0], 0, 1); Object.assign(p, { x: px, y: py, z: z(px, py), a, ox: 0, oy: 0, grow: 1, look: s.look || 0, seen: true, clip: s.clip, phase: s.t % 1, holds: '', star: true, d: Math.hypot(cx - px, cy - py) }); P.pose(p, 0);
  for (const r of Object.values(g.garage.rides)) r.g.visible = false; g.crowd.dogs.draw([]); const eye = z(cx, cy) + s.high; c.position.set(cx, eye, -cy); c.lookAt(s.follow ? px : x, z(x, y) + s.at, -(s.follow ? py : y)); c.fov = s.fov || 45; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.U.uEye.value.copy(c.position);
  if (!s.go) for (const k of ['trees', 'scatter', 'fleet']) g[k].update(x, y, eye); g.crowd.figures.draw([p], innerHeight / 2 / Math.tan(c.fov * Math.PI / 360)); g.draw(); return g.renderer.domElement.toDataURL(...encoded);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer((q, r) => { const f = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dist) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }); await new Promise((ok) => server.listen(0, ok));
const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright'), browser = await chromium.launch({ executablePath: process.env.CHROME, args: [...(has('--gpu') ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']), '--ignore-gpu-blocklist'] });
mkdirSync(out, { recursive: true }); const errors = [], save = (name, url) => writeFileSync(join(out, name), Buffer.from(url.split(',')[1], 'base64')), rows = [];
const street = { d: 4, high: 1.6, at: 1, side: .5, clip: 'stand', t: .2, hour: 15, fov: 34 }, close = { ...street, d: 1.5, high: 1.6, at: 1.42, side: .45, fov: 27 }, SHOTS = [
  ['sidewalk', '4 m away, by day', street], ['sidewalk-walking', '4 m away, walking', { ...street, clip: 'walk', t: .12, side: 1.1 }], ['sidewalk-running', '4 m away, running', { ...street, clip: 'jog', t: .3, side: 1.1 }], ['back', '4 m away, from behind', { ...street, side: 2.7 }],
  ['close', 'Close up', close], ['close-side', 'Close up, from the side', { ...close, side: 1.45 }], ['close-evening', 'Close up, in the evening', { ...close, hour: 20.6 }], ['street', '20 m away', { ...street, d: 20, fov: 24 }], ['rain', '4 m away, in rain', { ...street, rain: true }]];
try {
  for (const [screen, viewport, quality] of [['computer', { width: 1280, height: 720 }, 'high'], ['phone', { width: 844, height: 390 }, 'phone']]) {
    const page = await browser.newPage({ viewport }); page.on('pageerror', (e) => errors.push(e.message)); await page.goto(`http://localhost:${server.address().port}/?hold&sky=512${has('--old') ? '' : '&person=new'}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 90000 }); await page.addStyleTag({ content: '#ui { display: none } #view { translate: none !important; transition: none !important }' });
    await page.evaluate(`(${settle})(${JSON.stringify([X, Y])}, '${quality}')`); const take = (s, type = ['image/jpeg', .9]) => page.evaluate(`(${shot})(${JSON.stringify(s)}, ${JSON.stringify([X, Y])}, ${JSON.stringify(ROLE)}, ${JSON.stringify(type)})`);
    for (const [name, what, s] of SHOTS) { const f = `${screen}-${name}.jpg`; save(f, await take(s)); rows.push([f, `${what}, ${screen}`]); console.log(f); }
    if (screen === 'computer' && !has('--no-clip')) {
      const dir = join(out, 'clip'); mkdirSync(dir, { recursive: true }); let n = 0; await take({ ...street, clip: 'walk' });
      for (const [clip, v] of [['walk', 1.35], ['jog', 2.9]]) for (let i = 0; i < SECONDS * FPS; i++) { const along = (i / FPS - SECONDS / 2) * v, s = { clip, t: along / CLIPS[clip].far + 10, along, d: 4.6, high: 1.5, at: .95, side: 1.57, fov: 34, follow: true, go: true }; save(`clip/${String(n++).padStart(4, '0')}.jpg`, await take(s)); if (!(n % 40)) console.log(`clip ${n} of ${SECONDS * FPS * 2}`); }
      const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', `${FPS}`, '-i', join(dir, '%04d.jpg'), '-crf', '18', '-pix_fmt', 'yuv420p', join(out, 'clip.mp4')], { stdio: 'inherit' }); if (made.status === 0) rmSync(dir, { recursive: true }); else console.log(`note  ffmpeg made no clip, its pictures are in ${dir}`);
    }
    await page.close();
  }
} finally { await browser.close(); server.close(); }
writeFileSync(join(out, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>One person</title><style>body{font:16px/1.5 system-ui,sans-serif;margin:24px auto;max-width:1300px;padding:0 16px;color:#16202a}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:16px}figure{margin:0}img,video{width:100%;display:block;border-radius:6px}figcaption{color:#586573}</style><h1>One person</h1>${existsSync(join(out, 'clip.mp4')) ? '<video controls loop muted src="clip.mp4"></video>' : ''}<main>${rows.map(([f, t]) => `<figure><img src="${f}" alt="${t}"><figcaption>${t}</figcaption></figure>`).join('')}</main></html>\n`);
if (errors.length) { console.error(`The game reported an error: ${errors[0]}`); process.exitCode = 1; } console.log(`Open ${join(resolve(out), 'index.html')}`);
