// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Takes pictures from the fixed viewpoints in tools/views.json, and says which of them changed since an earlier set.
// Look at every picture that changed before you publish: a check can pass while a place is visibly broken.
// usage: npm run build, then: node tools/views.mjs <folder for the pictures> [folder of the earlier set] [names, with commas]
// The picture for shared links is taken by name only (preview). Its .05 seconds of live time give the lights one step to settle after the camera moves.
// A viewpoint gives heights above the ground, or above the sea with "flat": true, for places inside a building.
// It needs Playwright with Chromium, which is not part of this project: npm install --no-save playwright
import { oneColour } from './one-colour.mjs';
import { contrast, FLAT } from './contrast.mjs';
import { tooSimple } from './too-simple.mjs';
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), [out, before, only] = process.argv.slice(2), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver';
if (!out) { console.error('Say where the pictures go: node tools/views.mjs <folder> [earlier folder]'); process.exit(2); }
const VIEWS = JSON.parse(readFileSync(process.env.VIEWS || new URL('views.json', import.meta.url)))[city].filter((v) => only ? only.split(',').includes(v.name) : !v.link), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const [W, H] = (process.env.SIZE || '960x540').split('x').map(Number); mkdirSync(out, { recursive: true });
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });

async function shoot(views) {
  const page = await browser.newPage({ viewport: { width: W, height: H } }); await page.addInitScript(`globalThis.tooSimple = ${tooSimple}`);      // handed over before the page opens, because the website lets no text run as code
  page.on('pageerror', (e) => { console.error('ERROR', e.message); process.exitCode = 1; }); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) { console.error('ERROR', m.text().slice(0, 300)); process.exitCode = 1; } });
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=512&city=${city}`, { timeout: 0 }); await page.waitForFunction(() => globalThis.game, null, { timeout: 240000 }); await page.evaluate(async (q) => {
    const g = globalThis.game;
    if (q === 'xultra') await g.set('experimental', true);
    if (g.set('quality', q) === false) throw new Error('Graphics unavailable: ' + q);
    if (q === 'xultra' && !g.detail.finish) throw new Error('XUltra was not applied');
  }, process.env.QUALITY || 'high'); await page.addStyleTag({ content: '#ui { display: none } #view { translate: none !important; transition: none !important }' });
  for (const v of views) {
    const n = await page.evaluate(async (v) => {
      const g = globalThis.game, [x, y, h, tx, ty, th] = v.cam, top = (x, y) => v.flat ? 0 : Math.max(g.terrain.surface(x, y, 1e3), .35); g.set('hour', v.hour ?? 15); g.set('day', v.day ?? 165); g.sky.day = g.state.day; g.set('weather', v.weather || 'clear'); g.rider.place(...v.at, v.cam.slice(3, 5)); await g.loaded; await g.across?.(); await g.peaks?.();
      const until = v.link && performance.now() + 300000;
      for (let i = 0; v.link || i < 600; i++) {
        g.city.update(g.rider.x, g.rider.y);
        if (g.city.ready(g.rider.x, g.rider.y, v.reach || 600) >= 1 && (!v.link || !g.city.busy && !g.city.queue?.length && !g.city.failed)) break;
        if (v.link && performance.now() >= until) throw new Error(`${v.name}: the city did not finish loading in five minutes`);
        await new Promise((r) => setTimeout(r, 50));
      }
      g.sky.hour = g.state.hour; g.sky.rain = g.state.weather === 'rain' ? 1 : 0; g.sky.cloud = { rain: 1, cloudy: .86 }[g.state.weather] ?? .3; g.sky.fog = g.state.weather === 'fog' ? 1 : 0; g.sky.ground = g.terrain.ground(x, y); g.U.uEye.value.set(x, top(x, y) + h, -y); g.sky.update(0, true); g.step(.016); g.step(.016);
      // a room you can walk into is built once you are near it
      for (let i = 0; i < 200 && !g.rooms; i++) await new Promise((r) => setTimeout(r, 50)); const open = (r) => r.state === 'here' && Array.isArray(r.tile.fine) && r.tile.fine.every((m) => r.done.has(m)), near = g.rooms?.list.filter((r) => Math.hypot(r.spec.at[0] - g.rider.x, r.spec.at[1] - g.rider.y) < 40) || [];
      for (let i = 0; i < 300 && near.some((r) => r.state !== 'broken' && !open(r)); i++) { const { x, y, z } = g.rider; g.shops.update(x, y, z + 2, g.state.hour); g.rooms.update(.3, { x, y, z, hour: g.state.hour }); await new Promise((r) => setTimeout(r, 20)); }
      // the same for a whole building, with the people in it
      for (let i = 0; i < 200 && g.rooms?.man?.insides?.length && !g.rooms.whole; i++) await new Promise((r) => setTimeout(r, 50)); const all = g.rooms?.whole, whole = all?.list.filter((r) => Math.hypot(r.spec.at[0] - g.rider.x, r.spec.at[1] - g.rider.y) < r.spec.r + 60) || []; for (let i = 0; i < 4000 && whole.some((r) => r.state === 'away' || r.state === 'comes'); i++) { all.update(.3, { ...g.rider, hour: g.state.hour }); await new Promise((r) => setTimeout(r, 20)); }
      // `live`: seconds that go by first, so that people and cars are where they belong. Whoever sits beside things needs to see them, so everything is set up once before. `sit`: benches, as [x, y], on which somebody sits by then: otherwise that is luck
      const c = g.camera; let folk = null; if (v.live) { for (let i = 0; i < 1200 && !g.crowd?.figures.cast; i++) await new Promise((r) => setTimeout(r, 50)); const w = g.crowd, turn = w.update; w.figures.canStream = () => true; w.update = (...a) => turn.apply(w, folk = a); }      // the detailed people come with the start of a ride, and here nobody starts one
      for (let first = !!v.live; ; first = false) {
      c.position.set(x, top(x, y) + h, -y); c.lookAt(tx, top(tx, ty) + th, -ty); c.fov = v.fov || 62; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.garage.ride.g.visible = false; g.U.uEye.value.copy(c.position); for (const r of whole) r.b?.around(c.position.y); g.scene.traverse((o) => o.userData.settle?.());
      // trees, furniture, cars and shop signs belong to where the camera is
      for (let i = 0; i < 200 && !g.porches; i++) await new Promise((r) => setTimeout(r, 50)); g.porches?.all(x, y, c.position.y);
      await g.moments?.dress?.(g.sky.day); for (const l of g.moments?.lightsUp || []) { l.at = [1e9, 0, 0]; l.update(x, y, c.position.y); }
      await g.fleet.ready; for (const k of ['trees', 'scatter', 'fleet']) g[k].update(x, y, c.position.y); for (let n = g.trees.lots.size; n > 0; n--) g.trees.arrange(x, y); await g.plants?.(); g.trees.update(x, y, c.position.y); await g.fields?.(); await g.stones?.(); await g.paths?.(); await g.dirt?.(); await g.rough?.fill(); if (g.trails) { g.trees.fell = null; do g.trees.fall(x, y, c.position.y); while (g.trees.filling); g.trails.rush = true; g.trails.at = [1e9, 1e9]; g.trails.update(x, y, c.position.y, 1, g.state.day); g.undergrowth.floors = -1; } g.undergrowth?.update(x, y, c.position.y); if (g.parks) { g.parks.rush = true; g.parks.update(x, y, c.position.y); } if (g.rough) { g.rough.rush = true; g.rough.update(x, y, c.position.y); } if (g.seawall) { g.seawall.rush = true; g.seawall.at = [1e9, 1e9]; g.seawall.update(x, y, c.position.y); } if (g.gardens) { g.gardens.rush = true; g.gardens.update(x, y, c.position.y, g.state.day); } g.marina?.update(x, y, g.city); g.marina?.tie?.(g.fleet); g.shops?.update(x, y, c.position.y, g.state.hour); for (let i = 0; i < 100 && [...g.city.tiles.values()].some((t) => t.fine === 'asked' || t.shell === 'asked'); i++) await new Promise((r) => setTimeout(r, 50));
      // a large building comes back in full a moment after a jump. Until then it stands there in the shape for two kilometres away, full of holes
      const dot = 2 / (c.projectionMatrix.elements[5] * (g.renderer.tall || g.renderer.domElement.height)); for (let i = 0; i < 600 && tooSimple(g.scene, c.position, dot); i++) { g.city.beside?.(g.rider.x, g.rider.y, g.rider.z); await new Promise((r) => setTimeout(r, 50)); }
      if (tooSimple(g.scene, c.position, dot)) throw new Error(`${v.name}: a building still stands there in its shape for far away`);
      if (!first) break; for (let i = 0; i < v.live * 20; i++) { g.step(.05); if (!i) for (const [x, y] of v.sit || []) { const P = g.crowd.people, b = P.seats?.find((b) => Math.hypot(b.x - x, b.y - y) < 1), sits = () => P.list.some((p) => p.key === b.key); if (!b) throw new Error(`No seat at ${x}, ${y}: ` + v.name); for (let k = 0; k < 50 && !sits(); k++) P.bench(b); } if (i % 10 === 0) await new Promise((r) => setTimeout(r, 30)); } }
      // While time went by the game looked through its own camera. Who is in view, and how finely each is drawn, belongs to this one, and what that needs has to arrive
      if (folk) {
        const w = g.crowd, F = w.figures, px = g.renderer.domElement.height / 2 / Math.tan(c.fov * Math.PI / 360), here = () => { const l = F.harbour?.lib; return !F.requested || l && !l.busy && !l.loading && !l.queue.size && [...l.pictures].every((id) => l.resident.has(id)); }; delete w.update;
        for (let i = 0; i < 1200 && (w.update(0, folk[1], c, px, folk[4]), !here()); i++) await new Promise((r) => setTimeout(r, 50)); if (!here()) throw new Error('People still missing: ' + v.name);
      }
      if (v.link) g.draw();      // the water mirrors the previous picture
      g.draw(); const small = new OffscreenCanvas(160, 90), s = small.getContext('2d'); s.drawImage(g.renderer.domElement, 0, 0, 160, 90); return { tris: g.renderer.info.render.triangles, url: g.renderer.domElement.toDataURL('image/jpeg', v.link ? .95 : .88), px: [...s.getImageData(0, 0, 160, 90).data], day: g.U.uSun.value.y > .1 };
    }, v);
    if (v.link && await page.evaluate(oneColour, n.url)) throw new Error(`${v.name}: picture is all one color, nothing was drawn or read back`);
    writeFileSync(join(out, v.name + '.jpg'), Buffer.from(n.url.split(',')[1], 'base64')); v.tris = n.tris; v.light = contrast(n.px); if (n.day && v.light.times < FLAT) console.log(`FLAT?    ${v.name}  the brightest tenth has only ${v.light.times.toFixed(0)} times the light of the darkest, see docs/LIGHT.md`);
  }
  await page.close();
}
// PAGES=1 for a computer with little memory or no graphics card, QUALITY=medium to be quicker
const pages = +process.env.PAGES || 3, share = Math.ceil(VIEWS.length / pages); await Promise.all(Array.from({ length: pages }, (_, k) => shoot(VIEWS.slice(k * share, (k + 1) * share))));

if (before) {
  const page = await browser.newPage(), url = (f) => 'data:image/jpeg;base64,' + readFileSync(f).toString('base64');
  for (const v of VIEWS) {
    const a = join(before, v.name + '.jpg'), b = join(out, v.name + '.jpg'); if (!existsSync(a)) { console.log(`new      ${v.name}`); continue; }
    // the share of the picture, in blocks of 8 pixels, that looks different
    v.diff = await page.evaluate(async ([a, b]) => { const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(120, 68), g = c.getContext('2d'); g.drawImage(i, 0, 0, 120, 68); return g.getImageData(0, 0, 120, 68).data; }; const p = await px(a), q = await px(b); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 45) n++; return n / (p.length / 4); }, [url(a), url(b)]);
  }
  for (const v of [...VIEWS].sort((a, b) => (b.diff ?? 9) - (a.diff ?? 9))) if (v.diff !== undefined) console.log(`${v.diff > .01 ? 'CHANGED' : 'same   '}  ${v.name}  ${(v.diff * 100).toFixed(1)}%`);
} else console.log(`${VIEWS.length} pictures in ${out}`);
await browser.close(); server.close();
