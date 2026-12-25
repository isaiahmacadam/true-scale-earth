// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Goes along routes at the eye height of a rider and takes pictures: ahead at every stop, and to each side in turn. Look at every
// sheet as somebody who knows the place would: bent or gaping ground, things that float, sink, stick out or face the wrong way.
// usage: npm run build, then: node tools/look-around.mjs <folder> [--routes words,to,match] [--every 20] [--hour 15] [--weather clear|rain]
//        [--at x,y,heading;x,y,heading] looks at single spots instead, all the way round.
// Every sheet holds 12 pictures and every picture says where it was taken. Keep the pictures out of the repository.
// It needs Playwright with Chromium, which is not part of this project: npm install --no-save playwright
import { createServer } from 'node:http'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { cpus } from 'node:os'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';
import { readRoutes, stops } from './routes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; }, out = args[0];
if (!out || out.startsWith('--')) { console.error('Say where the pictures go: node tools/look-around.mjs <folder>'); process.exit(2); }
const city = process.env.CITY || 'vancouver', root = resolve(process.env.DIST || 'dist'), every = +opt('every', 20), hour = +opt('hour', 15), weather = opt('weather', 'clear'), spots = opt('at'), W = 640, H = 360, COLS = 3, ROWS = 4, DEG = Math.PI / 180;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

// what to photograph: { x, y, a: heading, name }, twelve to a sheet
const sheets = []; const sheet = (name, shots) => { for (let i = 0; i < shots.length; i += COLS * ROWS) sheets.push({ name: `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${String(i / (COLS * ROWS) + 1).padStart(2, '0')}`, shots: shots.slice(i, i + COLS * ROWS) }); };
if (spots) sheet('spots', spots.split(';').flatMap((s) => { const [x, y, a = 0] = s.split(',').map(Number); return [0, 90, 180, 270].map((d) => ({ x, y, a: (a + d) * DEG, say: `${a + d}°` })); }));
else for (const r of readRoutes(city, opt('routes')?.split(','))) sheet(r.name, stops(r, every).flatMap((o, i) => { const s = { ...o, high: r.high }; const side = i % 2 ? 1 : -1; return [{ ...s, say: `${s.s} m` }, { ...s, a: s.a + side * 75 * DEG, say: `${s.s} m ${side > 0 ? 'left' : 'right'}` }]; }));
if (!sheets.length) { console.error('No route has a name like that. They are in cities/' + city + '/inspect.json'); process.exit(2); }
mkdirSync(out, { recursive: true });

const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
let next = 0, bad = 0;
async function worker() {
  const page = await browser.newPage({ viewport: { width: W, height: H } }); page.on('pageerror', (e) => { console.error('ERROR', e.message); bad++; }); page.on('console', (m) => { if (m.text().startsWith('not in the pictures')) console.error(m.text()); });
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=128&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 90000 });
  await page.evaluate(async ([hour, weather]) => { const g = globalThis.game; document.getElementById('ui').style.display = 'none'; g.set('quality', 'high'); g.set('hour', hour); g.set('weather', weather); await g.loaded; g.sky.hour = hour; g.sky.rain = weather === 'rain' ? 1 : 0; g.sky.cloud = { rain: 1, cloudy: .86, clear: .3 }[weather]; g.sky.update(0, true); g.garage.ride.g.visible = false;
    // the seawall, gardens, parks, front doors and beaches come after the start: without waiting for them the pictures show less than the game
    await Promise.all([g.plants?.(), g.fields?.(), g.stones?.(), g.dirt?.().then(() => g.rough?.fill())]); for (let n = 0; n < 400 && !(g.porches && g.beach); n++) await new Promise((r) => setTimeout(r, 50));
    const late = ['seawall', 'gardens', 'parks', 'porches', 'beach', 'undergrowth'].filter((k) => !g[k]); if (late.length) console.warn('not in the pictures: ' + late.join(', ')); }, [hour, weather]);
  while (next < sheets.length) {
    const s = sheets[next++];
    const url = await page.evaluate(async ([shots, W, H, COLS, ROWS]) => {
      const g = globalThis.game, sheet = new OffscreenCanvas(W * COLS, H * ROWS), c = sheet.getContext('2d'); let was = null;
      for (const [i, s] of shots.entries()) {
        if (!was || Math.hypot(s.x - was.x, s.y - was.y) > .1) { g.rider.place(s.x, s.y, [s.x + Math.cos(s.a), s.y + Math.sin(s.a)], s.high ? g.rider.t.deck(s.x, s.y) ?? undefined : undefined); for (let n = 0; n < 900 && (g.city.update(s.x, s.y), g.city.ready(s.x, s.y, 450) < 1); n++) await new Promise((r) => setTimeout(r, 40)); g.step(.016); was = s; }
        const z = g.rider.z + 1.65, cam = g.camera; cam.position.set(s.x, z, -s.y); cam.lookAt(s.x + Math.cos(s.a) * 10, z - 1.2, -s.y - Math.sin(s.a) * 10); cam.fov = 66; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); g.U.uEye.value.copy(cam.position); 
        // the game's camera is still up in the air while it is held: what depends on the distance to the eyes is told where they really are
        for (const o of [g.trees, g.scatter, g.shops]) o.update(s.x, s.y, z, g.state.hour);
        for (let n = g.trees.lots.size; n > 0; n--) g.trees.arrange(s.x, s.y);      // the game puts one group of far trees in order per frame, a picture needs all of them: else sky shows round every tree
        g.fleet.update(s.x, s.y, z); g.marina?.update(s.x, s.y, g.city);
        g.porches?.all(s.x, s.y, z); g.undergrowth?.update(s.x, s.y, z); g.beach?.update(s.x, s.y, z, g.state.day);
        for (const o of [g.parks, g.seawall, g.ponds, g.gardens]) if (o) { o.rush = true; o.at = [1e9, 1e9]; o.update(s.x, s.y, z, ...(o === g.gardens ? [g.state.day] : [])); }
        for (let n = 0; n < 250 && [...g.city.tiles.values()].some((t) => t.shell === 'asked' || t.fine === 'asked'); n++) await new Promise((r) => setTimeout(r, 40));          // shop fronts arrive a moment later
        g.scene.traverse((o) => o.userData.settle?.()); g.garage.ride.g.visible = false; g.draw();
        const x = i % COLS * W, y = Math.floor(i / COLS) * H; c.drawImage(g.renderer.domElement, x, y, W, H); c.fillStyle = '#000b'; c.fillRect(x, y, 250, 20); c.fillStyle = '#fff'; c.font = '14px monospace'; c.fillText(`${Math.round(s.x)},${Math.round(s.y)}  ${s.say}`, x + 5, y + 15);
      }
      const b = await sheet.convertToBlob({ type: 'image/jpeg', quality: .85 }); return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
    }, [s.shots, W, H, COLS, ROWS]);
    writeFileSync(join(out, s.name + '.jpg'), Buffer.from(url.split(',')[1], 'base64')); if (args.includes('--say')) console.log(s.name);
  }
  await page.close();
}
await Promise.all(Array.from({ length: Math.min(sheets.length, Math.max(1, Math.floor(cpus().length / 2))) }, worker)); await browser.close(); server.close();
console.log(`${sheets.reduce((n, s) => n + s.shots.length, 0)} pictures on ${sheets.length} sheets in ${out}`); process.exitCode = bad ? 1 : 0;
