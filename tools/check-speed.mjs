// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Rides a fixed route through the finished build and measures what the graphics card has to draw, for a laptop and a phone.
// usage: npm run build && npm run speed            counts triangles, draw calls and memory, limits are in tools/limits.json
//        npm run speed -- --save before.json, and later --against before.json     prints a table of before and after for the pull request
//        npm run build && npm run speed -- --fps    also times every frame, in a window, on your own graphics card
// Counting gives the same numbers on every computer. Frame times don't, so compare your change with main on one computer.
// It also plays for a moment in a small window that keeps changing, and fails if a single picture reaches the screen empty.
// Needs Chrome or Chromium. If it isn't found, set CHROME to its path.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, normalize } from 'node:path';
import { FIRST, limitsOf, measured } from './limits.mjs';
import { textureUnits } from './texture-units.mjs';
import { builtProgram } from './program-size.mjs';

const root = new URL('..', import.meta.url).pathname, dist = resolve(process.env.DIST || join(root, 'dist')), LIMIT = limitsOf(FIRST).speed, fps = process.argv.includes('--fps');
const after = (flag) => { const i = process.argv.indexOf(flag); return i < 0 ? null : process.argv[i + 1]; }, SAVE = after('--save'), AGAINST = after('--against');
const city = process.argv.slice(2).find((a, i, all) => !a.startsWith('-') && !/^--(save|against)$/.test(all[i - 1])) || 'vancouver', { route, pressed = [] } = JSON.parse(readFileSync(join(root, `cities/${city}/city.json`)));      // pressed: places that were slow once, each with one view: name, x, y, compass heading in degrees
const DEVICES = { laptop: { width: 1440, height: 900, quality: 'high', dpr: 2 }, phone: { width: 844, height: 390, quality: 'low', dpr: 3, mobile: true, touch: true }, memory: { width: 844, height: 390, quality: 'low', dpr: 3, mobile: true, touch: true } };      // memory: what the page of a phone holds, for a phone's browser closes a page that takes too much. With a touch screen, for only then the game takes it for a phone, and held sideways, as it is played: that way more of a street is in view
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((f) => f && existsSync(f));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' };

// a browser page that this script can talk to, over Chrome's own remote control
async function page(address, { width, height, dpr, mobile = false, touch = false, scale = fps ? dpr : .2 }) {
  const profile = mkdtempSync(join(tmpdir(), 'speed-')), looks = fps ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const chrome = spawn(CHROME, [...looks, ...(process.env.CI || process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--no-proxy-server', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const socket = await new Promise((done, fail) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/[^/]+/); if (m) done(m[0].slice(5)); }); chrome.once('exit', () => fail(new Error(`Chrome did not start: ${s.slice(-300)}`))); });
  let tab; for (let i = 0; i < 100 && !tab; i++) { if (i) await new Promise((r) => setTimeout(r, 100)); tab = (await (await fetch(`http://${socket}/json`)).json()).find((t) => t.type === 'page'); }      // Chrome answers before its first page is open
  const ws = new WebSocket(tab.webSocketDebuggerUrl), wait = new Map(); let n = 0; await new Promise((r) => { ws.onopen = r; });
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); wait.get(m.id)?.(m); wait.delete(m.id); };
  const send = (method, params = {}) => new Promise((done, fail) => { wait.set(++n, (m) => m.error ? fail(new Error(m.error.message)) : done(m.result)); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }); if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${pictures})(); (${textureUnits})()` }); await send('Page.navigate', { url: address });
  return {
    send, async run(f, ...args) { const r = await send('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    async close() { const gone = new Promise((r) => chrome.once('exit', r)); chrome.kill(); await gone; try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* a leftover temporary folder does no harm */ } },
  };
}

// --- these five run inside the page ---
// Counts what the pictures on the graphics card take up, by their size there: a small file can be a large picture. It has to be there before the game is.
function pictures() {
  const card = globalThis.card = { bytes: 0 }, P = WebGL2RenderingContext.prototype, held = new WeakMap(), BYTES = { 0x8229: 1, 0x8232: 1, 0x822B: 2, 0x822D: 2, 0x81A5: 2, 0x881A: 8, 0x822F: 4, 0x8230: 8, 0x8814: 16, 0x8CAD: 8 }, BOUND = { 0x0DE1: 0x8069, 0x8C1A: 0x8C1D, 0x806F: 0x806A, 0x8513: 0x8514 };      // four bytes a dot, except these
  const put = (o, n) => { if (!o) return; card.bytes += n - (held.get(o) || 0); held.set(o, n); }, wrap = (name, f) => { const own = P[name]; P[name] = function (...a) { f(this, a); return own.apply(this, a); }; }, size = (levels, kind, dots) => dots * (BYTES[kind] || 4) * (levels > 1 ? 4 / 3 : 1);
  wrap('texStorage2D', (gl, [at, levels, kind, w, h]) => put(gl.getParameter(BOUND[at]), size(levels, kind, w * h) * (at === 0x8513 ? 6 : 1))); wrap('texStorage3D', (gl, [at, levels, kind, w, h, d]) => put(gl.getParameter(BOUND[at]), size(levels, kind, w * h * d)));
  // Array render targets such as the skies are allocated with texImage3D. Count every layer.
  wrap('texImage3D', (gl, [at, level, kind, w, h, d]) => { if (!level) put(gl.getParameter(BOUND[at]), size(1, kind, w * h * d)); });
  wrap('texImage2D', (gl, a) => { if (!a[1] && a[0] in BOUND) put(gl.getParameter(BOUND[a[0]]), size(1, a[2], a.length > 8 ? a[3] * a[4] : a[5].width * a[5].height)); }); wrap('deleteTexture', (gl, [o]) => put(o, 0));
  // The limit counts texImage targets at level zero. Show what the smaller copies add to the two
  // surface arrays too, using the format that the browser received and the same layer count at every level.
  card.surfaces = () => {
    let base = 0, chain = 0;
    for (const { value: map } of [game.U.uSurf, game.U.uSurfN]) {
      const bytes = held.get(game.renderer.properties.get(map).__webglTexture);
      if (!bytes) throw new Error('A surface map is missing from the memory count');
      base += bytes; chain += bytes;
      if (map.generateMipmaps) {
        let { width, height } = map.image;
        const layerStack = bytes / (width * height);
        while (width > 1 || height > 1) { width = Math.max(1, width >> 1); height = Math.max(1, height >> 1); chain += width * height * layerStack; }
      }
    }
    return { base, chain };
  };
}
async function ready(quality) {
  const rest = () => new Promise((r) => setTimeout(r, 50)); while (!globalThis.game) await rest(); await game.loaded; await game.across?.(); await game.peaks?.(); for (let i = 0; i < 200 && !game.porches; i++) await rest(); game.set('quality', quality); game.begin();      // out of the opening flight, to where the rider looks from
  game.city.update(game.rider.x, game.rider.y); while (game.city.busy || game.city.queue?.length) await rest();
}
// all shapes, once each, and here: the detailed ones come and go with the rider
function shapes() {
  let bytes = 0; const seen = new Set(); game.scene.traverse((o) => { for (const a of [...Object.values(o.geometry?.attributes || {}), o.geometry?.index, o.instanceMatrix]) { const d = a?.data || a; if (d && !seen.has(d)) { seen.add(d); bytes += d.count * (d.stride || d.itemSize) * (d.elementSize || d.array.BYTES_PER_ELEMENT); } } }); return bytes / 1e6;      // counted by size, for the array itself may live on the graphics card alone
}
// false: the places are streets, so where a bridge runs above one, it is measured below it, as it always was
async function look(x, y, turn, frames, spot) {      // spot: stand exactly there and look that way, instead of on the nearest street
  const { rider, renderer, head, city } = game, gl = renderer.getContext(); game.travel(x, y, false); const until = performance.now() + 240000; while (city.update(x, y), city.busy || city.queue?.length) { if (performance.now() > until) throw new Error('the city was not complete after 4 minutes, so counting makes no sense'); await new Promise((r) => setTimeout(r, 25)); } await game.plants?.(); await game.fields?.(); await game.stones?.(); await game.dirt?.(); await game.rough?.fill(); if (game.rough) game.rough.rush = true; if (game.parks) game.parks.rush = true; if (game.gardens) game.gardens.rush = true; if (spot) { rider.place(x, y); rider.a = turn; } else rider.a += turn; head.reset(rider.a); game.step(.3); game.porches?.all(x, y, rider.z + 2); game.step(.016); game.draw(); const { calls, triangles } = renderer.info.render, ms = [], pixel = new Uint8Array(4);
  for (let i = 0; i < frames; i++) { const t = performance.now(); game.step(.001); game.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); ms.push(performance.now() - t); }       // reading a pixel waits until the card is done
  return { where: game.streets.where(rider.x, rider.y).filter(Boolean).join(' at '), calls, triangles, ms };
}
// Plays while the window, the level and the sharpness change, and looks at every picture just before it is shown. A canvas is
// empty from the moment it gets a new size until something is drawn on it, which shows as a black flash.
async function flashes(frames) {
  await new Promise((r) => { const t = setInterval(() => { if (globalThis.game?.loaded) { clearInterval(t); r(); } }, 50); });
  game.set('rate', 'auto'); game.set('sharp', 0);      // the resolution that computers begin with is the same on every level. Here the size has to change, and without a graphics card so many dots take minutes
  await game.loaded; const ui = document.getElementById('ui'), t0 = performance.now(); while (performance.now() - t0 < 40000 && (!game.city.ready(game.rider.x, game.rider.y, 200) || document.querySelector('.intro'))) await new Promise((r) => setTimeout(r, 100)); game.begin(); game.set('sound', false);
  const from = performance.now(), c = game.renderer.domElement, gl = game.renderer.getContext(), p = new Uint8Array(4), box = document.documentElement.style, seen = { frames: 0, sizes: 0, empty: 0 }; let was = '', fresh = false;
  const size = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width'); Object.defineProperty(c, 'width', { get() { return size.get.call(this); }, set(v) { fresh = true; size.set.call(this, v); } });
  return new Promise((done) => requestAnimationFrame(function eye() {
    requestAnimationFrame(eye); if (document.getElementById('intro')) { fresh = false; return; }      // behind the curtain sizes are tried that nobody sees
    if (++seen.frames % 3 === 0) game.set('quality', ['low', 'ultra', 'phone', 'auto'][seen.frames / 3 % 4]);
    if (fresh) { fresh = false; seen.sizes++; const old = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let any = 0; for (const x of [.1, .5, .9]) for (const y of [.2, .8]) { gl.readPixels(c.width * x, c.height * y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); any += p[0] + p[1] + p[2]; } gl.bindFramebuffer(gl.FRAMEBUFFER, old); if (!any) seen.empty++; }
    if (seen.sizes >= 6 || seen.frames >= frames || performance.now() - from > 6e5) done(seen);      // ten minutes at most, for without a graphics card a picture can take many seconds
  }));
}
const heap = () => performance.memory.usedJSHeapSize / 1e6, painted = () => globalThis.card.bytes / 1e6, threads = () => game.city.workers.length;
// what the graphics card refused to compile: whatever is drawn with it is invisible, and the counts above don't show that
const refused = () => game.renderer.info.programs.filter((p) => p.diagnostics && !p.diagnostics.runnable).map((p) => (p.diagnostics.vertexShader.log || p.diagnostics.fragmentShader.log || p.diagnostics.programLog).split('\n')[0]);
// shapes in the full form with a material for the small one (see slim.js), or the other way round: the graphics card reads 0, and they come out black
const unfed = () => {
  const { renderer, scene } = game, found = new Set(); scene.traverse((o) => { if (o.geometry) for (const m of [o.material].flat()) { const p = renderer.properties.get(m).currentProgram; if (p) for (const k of Object.keys(p.getAttributes())) if (/^(kit|look|color|normal)/.test(k) && !o.geometry.attributes[k]) found.add(`${m.customProgramCacheKey?.().slice(0, 24) || m.type} without ${k}`); } }); return [...found];
};
// ---

if (!CHROME) { console.error('Chrome was not found. Install it, or set CHROME to its path.'); process.exit(1); }
if (!existsSync(join(dist, 'index.html'))) { console.error('Run "npm run build" first.'); process.exit(1); }
console.error(`      measuring ${dist}`); const server = createServer((q, r) => { const f = normalize(join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname))), file = f.endsWith('/') ? `${f}index.html` : f; if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[file.split('.').at(-1)] || 'application/octet-stream' }).end(readFileSync(file)); }).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r)); let wrong = 0;

// Three.js checks against the fragment limit even when a vertex texture gets a unit of its own.
async function checkUnits(tab, name) {
  const { count, names } = await tab.run(() => globalThis.texturePeak), ok = count > 0 && count <= 16;
  if (!ok) wrong++;
  console.log(`${ok ? 'ok   ' : 'WRONG'} ${name}: ${count} texture units at most in one draw, limit 16 (${names.join(', ')})`);
}

async function measure(name) {
  const device = DEVICES[name], tab = await page(`http://127.0.0.1:${server.address().port}/?hold&city=${city}`, device);
  try {
    const all = []; let geometryMB = 0; await tab.run(ready, device.quality); for (const [i, [x, y]] of route.entries()) { console.error(`      ${name}: place ${i + 1} of ${route.length}`); for (let q = 0; q < 4; q++) all.push(await tab.run(look, x, y, q * Math.PI / 2, fps ? 12 : 0)); geometryMB = Math.max(geometryMB, await tab.run(shapes)); }
    const spots = []; for (const [what, x, y, a] of pressed) { console.error(`      ${name}: ${what}`); spots.push({ what, ...await tab.run(look, x, y, (90 - a) * Math.PI / 180, fps ? 30 : 0, true) }); }
    await checkUnits(tab, name); await tab.send('HeapProfiler.collectGarbage'); return { name, spots, geometryMB, programMB: await tab.run(heap), looks: await tab.run(() => game.looks), all, broken: await tab.run(refused), hungry: await tab.run(unfed) };
  } finally { await tab.close(); }
}
async function steady() {
  const tab = await page(`http://127.0.0.1:${server.address().port}/?city=${city}`, { width: 180, height: 120, scale: 4 });
  try { const { frames, sizes, empty } = await tab.run(flashes, 200), ok = sizes >= 6 && !empty; await checkUnits(tab, 'changing quality'); if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${empty} of ${frames} pictures reached the screen empty, while the size changed ${sizes} times`); } finally { await tab.close(); }
}
// a street of shops, the island and the bridge: the places that ask for most
async function memory() {
  const tab = await page(`http://127.0.0.1:${server.address().port}/?hold&city=${city}`, DEVICES.memory); let shape = 0, picture = 0;
  try {
    await tab.run(ready, DEVICES.memory.quality); for (const i of [0, 2, 6]) if (route[i]) { console.error(`      memory of a phone: place ${i + 1} of ${route.length}`); await tab.run(look, ...route[i], 0, 0); shape = Math.max(shape, await tab.run(shapes)); picture = Math.max(picture, await tab.run(painted)); }
    const { base, chain } = await tab.run(() => globalThis.card.surfaces());
    console.log(`      phone surface maps, ${base} bytes counted, ${chain} bytes including all mip levels before driver padding`);
    await checkUnits(tab, 'phone memory run'); await tab.send('HeapProfiler.collectGarbage'); const program = await tab.run(heap); if (!await tab.run(() => matchMedia('(pointer: coarse)').matches)) throw new Error('This browser was not taken for a phone');
    return [['MB of pictures on the graphics card', picture, 'pictureMB'], ['MB of shapes, pictures and program together', shape + picture + program, 'allMB'], ['threads that build the city', await tab.run(threads), 'threads']];
  } finally { await tab.close(); }
}
const results = [], numbers = {}, RIDES = ['laptop', 'phone'], held = fps ? [] : await memory(); if (fps) for (const d of RIDES) results.push(await measure(d)); else results.push(...await Promise.all(RIDES.map(measure)));      // one at a time when timing
await steady(); server.close();
for (const [what, value, key] of held) { const limit = LIMIT.memory[key], ok = value <= limit; if (!ok) wrong++; numbers[`phone's memory: ${what}`] = +value.toFixed(2); console.log(`${ok ? 'ok   ' : 'WRONG'} phone's memory: ${+value.toFixed(2)} ${what}, limit ${limit}${measured(limit, value)}`); }
for (const { name, spots, geometryMB, programMB, looks, all, broken, hungry } of results) {
  if (hungry.length) wrong++; console.log(`${hungry.length ? 'WRONG' : 'ok   '} ${name}: ${hungry.length} kinds of shapes that don't fit their material${hungry.length ? `: ${hungry.join('; ').slice(0, 300)}` : ''}`);
  if (broken.length) wrong++; console.log(`${broken.length ? 'WRONG' : 'ok   '} ${name}: ${broken.length} materials that the graphics card refuses${broken.length ? `: ${broken.join('; ').slice(0, 300)}` : ''}`);
  const top = (k) => all.reduce((a, b) => b[k] > a[k] ? b : a), t = top('triangles'), c = top('calls');
  for (const [what, value, limit, at, mark] of [['million triangles', t.triangles / 1e6, LIMIT[name].triangles / 1e6, t.where, measured(LIMIT[name].triangles, t.triangles)], ['draw calls', c.calls, LIMIT[name].calls, c.where], ['MB of shapes in memory', geometryMB, LIMIT[name].geometryMB], ['MB used by the program', programMB, LIMIT[name].programMB], ['of the 9216 colours that all shapes share, the most at any time on the route', looks, LIMIT.looks]]) {
    const ok = value <= limit; if (!ok) wrong++; numbers[`${name}: ${what}`] = +value.toFixed(2); console.log(`${ok ? 'ok   ' : 'WRONG'} ${name}: ${+value.toFixed(2)} ${what}${at ? `, at most, at ${at}` : ''}, limit ${limit}${mark ?? measured(limit, value)}`);
  }
  // these may not get heavier than they are: most rides that felt slow went through a park
  for (const { what, triangles, calls, ms } of spots) { const l = LIMIT[name].pressed?.[what], ok = !l || triangles / 1e6 <= l[0] && calls <= l[1]; if (!ok) wrong++; numbers[`${name}: million triangles at ${what}`] = +(triangles / 1e6).toFixed(2); numbers[`${name}: draw calls at ${what}`] = calls; console.log(`${ok ? 'ok   ' : 'WRONG'} ${name}: ${(triangles / 1e6).toFixed(2)} million triangles and ${calls} draw calls at ${what}${l ? `, limits ${l[0]} and ${l[1]}${measured(l[0], triangles / 1e6)}${measured(l[1], calls)}` : ''}${fps ? `, ${ms.sort((a, b) => a - b)[ms.length >> 1].toFixed(1)} ms a picture` : ''}`); }
  if (fps) { const ms = all.flatMap((a) => a.ms).sort((a, b) => a - b), p = (q) => ms[Math.floor(ms.length * q)]; console.log(`time  ${name}: ${(1000 / p(.5)).toFixed(0)} frames a second usually, ${(1000 / p(.95)).toFixed(0)} in the slowest places. Screen as on a ${name}, but on your own graphics card`); }
}
const { start, parts } = builtProgram(dist); numbers['program at the start, KB'] = +start.toFixed(1); numbers['program that loads later, KB'] = +parts.reduce((n, [, kb]) => n + kb, 0).toFixed(1);
if (SAVE) { writeFileSync(SAVE, JSON.stringify(numbers, null, 2)); console.log(`Saved to ${SAVE}`); }
if (AGAINST) { const was = JSON.parse(readFileSync(AGAINST)); console.log(['', '| At most | Before | After | Change |', '|---|---|---|---|', ...Object.entries(numbers).map(([k, v]) => `| ${k} | ${was[k] ?? ''} | ${v} | ${was[k] ? `${v > was[k] ? '+' : ''}${((v / was[k] - 1) * 100).toFixed(1)}%` : ''} |`)].join('\n')); }
process.exitCode = wrong ? 1 : 0;
