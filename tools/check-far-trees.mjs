// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The same as check-trees.mjs, but where the trees stand: in a forest they shade each other, stand against the sun and take the colour of the sky. There the picture of a
// tree for the distance was a bright, flat green, and turned grey and dark on the way to you, though each tree by itself had passed. Every view is drawn twice, once as
// it is and once with the models reaching twice as far. Between the two reaches lie the trees that are a picture in one and a model in the other. The city around them
// only hides what is behind it: against black and against white it shows how much of each dot is tree and of what colour, or the sky between the twigs would count as leaves.
// usage: npm run build, then: node tools/check-far-trees.mjs [folder for pictures]        about 7 minutes without a graphics card. Needs Playwright, like tools/views.mjs
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const W = 640, H = 320, LIGHT = [.75, 1.3], RED = [.85, 1.18], BLUE = [.75, 1.33];
// where you stand (east, north) and which way you look. Each place gets three of the times, so that all of them come up at several places
const PLACES = process.env.AT ? JSON.parse(process.env.AT) : [['Lagoon Drive, west', -1700, 945, 3.14], ['Lagoon Drive, east', -1700, 945, 0], ['Lost Lagoon', -1580, 1345, 3.14], ['Pipeline Road', -1120, 2380, 0], ['Stanley Park Drive', -2500, 1480, 2.36], ['West 6th Avenue', -220, -2060, 2.36], ['East 16th Avenue', 1700, -3140, 2.36], ['Stanley Park Causeway', -1780, 2380, 0]];
const TIMES = process.env.WHEN ? JSON.parse(process.env.WHEN) : [[196, 16.2, 'clear'], [196, 9, 'clear'], [196, 14, 'cloudy'], [290, 15, 'clear'], [15, 13, 'clear'], [110, 11, 'rain'], [172, 20.4, 'clear']], PART = !process.env.AT && !process.env.WHEN;
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);

async function look(places) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: W, height: H } }), out = [];
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=256&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 240000 });
  await page.evaluate(async () => { await game.loaded; game.stop = true; game.set('quality', 'high'); });
  for (const [name, x, y, a] of places) for (const [t, [day, hour, weather]] of TIMES.entries()) {
    if (PART && (t + 2 * PLACES.findIndex((p) => p[0] === name)) % TIMES.length > 2) continue;
    const [rows, card, model] = await page.evaluate(async ([x, y, a, day, hour, weather, W, H]) => {
      const g = game, T = g.trees, c = g.camera, V = c.position.clone(); g.set('day', day); g.set('hour', hour); g.set('weather', weather); g.rider.place(x, y, [x + Math.cos(a), y + Math.sin(a)]);
      for (let i = 0; i < 1200 && (g.city.update(x, y), g.city.ready(x, y, 400) < 1); i++) await new Promise((r) => setTimeout(r, 50));
      Object.assign(g.sky, { day, hour, rain: +(weather === 'rain'), cloud: { rain: 1, cloudy: .86, clear: .3 }[weather] }); T.on(day); g.sky.update(0, true); g.step(.016);
      const z = g.terrain.surface(x, y, 1e3) + 1.7; c.position.set(x, z, -y); c.lookAt(x + Math.cos(a) * 50, z + 3, -y - Math.sin(a) * 50); c.fov = 55; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.garage.ride.g.visible = false; g.U.uEye.value.copy(c.position);
      const flat = document.createElement('canvas'); flat.width = W; flat.height = H; const pen = flat.getContext('2d', { willReadFrequently: true }), shot = () => { g.draw(); pen.drawImage(g.renderer.domElement, 0, 0, W, H); return pen.getImageData(0, 0, W, H).data; };
      const mine = new Set([T.farMat, ...T.near.flat().map((p) => p.m.material)]), other = new Set(); g.scene.traverse((o) => { for (const m of [o.material ?? []].flat()) if (m.colorWrite && !mine.has(m)) other.add(m); });
      const reach = T.reach, shoot = (k) => {
        T.reach = k; T.at = [1e9, 1e9]; T.version = -1; T.update(x, y, z); for (let n = T.lots.size; n > 0; n--) T.arrange(x, y); T.update(x, y, z); g.draw(); shot(); const seen = flat.toDataURL('image/jpeg', .85), { background } = g.scene;
        for (const m of other) m.colorWrite = false; const on = (c) => { g.scene.background = g.U.uSunCol.value.clone().setHex(c); return shot(); }, black = on(0), white = on(0xffffff); g.scene.background = background; for (const m of other) m.colorWrite = true; return [black, white, seen];
      };
      const [A, Aw, card] = shoot(reach), R = T.reachU.value, [B, Bw, model] = shoot(reach * 2); T.reach = reach;
      const rows = [], lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), full = (D, W, k) => 1 - (W[k + 1] - D[k + 1]) / 255, taken = new Uint8Array(W * H), wide = H / 2 / Math.tan(c.fov * Math.PI / 360);
      for (const t of g.city.near(x, y, 2.2 * R)) for (let i = 0, o = t.trees; i < o.length; i += 6) {
        const d = Math.hypot(o[i] - x, o[i + 1] - y); if (d < R + 2 || d > R * 1.7 || o[i + 5] & 64) continue;
        V.set(o[i], o[i + 2] + o[i + 3] * .6, -o[i + 1]).project(c); const e = o[i + 4] * .5 / d * wide, f = o[i + 3] * .2 / d * wide, u0 = (V.x + 1) / 2 * W, v0 = (1 - V.y) / 2 * H; if (V.z > 1 || u0 + e < 0 || u0 - e > W || v0 + f < 0 || v0 - f > H) continue;
        const m = [0, 0, 0, 0, 0, 0]; let n = 0; for (let v = Math.max(0, v0 - f | 0); v < Math.min(H, v0 + f); v++) for (let u = Math.max(0, u0 - e | 0); u < Math.min(W, u0 + e); u++) {
          const p = v * W + u, k = p * 4, a = full(A, Aw, k), b = full(B, Bw, k); if (taken[p] || a < .6 || b < .6 || Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]) < 6) continue; taken[p] = 1; n++; for (let h = 0; h < 3; h++) { m[h] += lin[Math.min(255, A[k + h] / a | 0)]; m[h + 3] += lin[Math.min(255, B[k + h] / b | 0)]; }      // what is the same in both is a closer tree in front
        }
        if (n > 30) rows.push([n, ...m]);
      }
      return [rows, card, model];
    }, [x, y, a, day, hour, weather, W, H]);
    const sum = rows.reduce((s, r) => s.map((v, i) => v + r[i]), Array(7).fill(0)), [n, r1, g1, b1, r2, g2, b2] = sum, dim = (r, g, b) => (r * .21 + g * .72 + b * .07) / n + .006;      // next to black no eye tells them apart
    out.push([name, day, hour, weather, rows.length, dim(r1, g1, b1) / dim(r2, g2, b2), (g1 + .006 * n) / (r1 + .006 * n) / ((g2 + .006 * n) / (r2 + .006 * n)), (g1 + .006 * n) / (b1 + .006 * n) / ((g2 + .006 * n) / (b2 + .006 * n))]);
    if (process.argv[2]) { mkdirSync(process.argv[2], { recursive: true }); for (const [k, u] of [['picture', card], ['model', model]]) writeFileSync(join(process.argv[2], `${name}-${day}-${hour}-${weather}-${k}.jpg`.replace(/[ ,]+/g, '-')), Buffer.from(u.split(',')[1], 'base64')); }
  }
  await browser.close(); return out;
}
const rows = (await Promise.all([0, 1, 2].map((k) => PLACES.filter((_, i) => i % 3 === k)).filter((l) => l.length).map(look))).flat(); server.close();      // three browsers at once
const seen = rows.filter((r) => r[4] > 3), off = (v, [a, b]) => !(v >= a && v <= b), bad = seen.filter((r) => off(r[5], LIGHT) || off(r[6], RED) || off(r[7], BLUE)), span = (k) => `${Math.min(...seen.map((r) => r[k])).toFixed(2)} to ${Math.max(...seen.map((r) => r[k])).toFixed(2)}`;
if (!seen.length) bad.push(['no trees', '', '', '', 0, 0, 0, 0]);
console.log(`${bad.length ? 'WRONG' : 'ok   '} distant trees against close ones where they stand, ${seen.length} views: ${span(5)} of the brightness, ${span(6)} of green to red, ${span(7)} of green to blue`);
for (const [n, d, h, w, k, l, r, b] of process.env.ALL ? rows : bad) console.log(`      ${n}, day ${d}, ${h} h, ${w}, ${k} trees: brightness ${l.toFixed(2)}, green to red ${r.toFixed(2)}, green to blue ${b.toFixed(2)}`);
process.exitCode = bad.length ? 1 : 0;
