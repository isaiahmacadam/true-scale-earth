// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The picture of a far tree is mostly empty: that of a fir to three quarters. The graphics card works out the empty part as well, for every tree and layer after layer in a forest.
// So a picture is not drawn as a rectangle but with five corners close around the tree. This finds them from the pictures the game bakes, and says whether those written down in
// src/world/trees.js (CUT) still hold every leaf. Run it after changing the shape of a tree: a corner that is too narrow would cut off branches.
// usage: npm run build, then: node tools/outline.mjs        a minute without a graphics card. Needs Playwright, like tools/views.mjs
import { createServer } from 'node:http'; import { existsSync, readFileSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';
import { CUT, VARIANTS } from '../src/world/trees.js';

const FAINT = 7, TURNS = 40, CORNERS = 5, SPARE = .006;      // FAINT: of 255, less is left out when the game draws. TURNS: so many directions a side may have. SPARE: so far off the tree stands a side, because the corners are written down in hundredths
const cross = (a, b, i, j) => a[i] * b[j] - a[j] * b[i], area = (P) => P.reduce((s, p, i) => s + cross(p, P[(i + 1) % P.length], 0, 1), 0) / 2, inCell = (p) => p && p.every((v) => v > -2 * SPARE && v < 1 + 2 * SPARE);
export const holds = (P, x, y, by = 0) => P.every((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1]; return dx * (y - p[1]) - dy * (x - p[0]) >= -by * Math.hypot(dx, dy); });
// The five straight sides that touch the tree and leave the least room
export function fit(dots) {
  const a = Array.from({ length: TURNS }, (_, i) => i / TURNS * 2 * Math.PI), n = a.map((t) => [Math.cos(t), Math.sin(t)]), far = n.map(([c, s]) => dots.reduce((m, [x, y]) => Math.max(m, x * c + y * s), -9) + SPARE); let least = 9, best;
  const meet = n.map((p, i) => n.map((q, j) => { const d = cross(p, q, 0, 1); return d < 1e-6 ? null : [(far[i] * q[1] - far[j] * p[1]) / d, (p[0] * far[j] - q[0] * far[i]) / d]; })).map((l) => l.map((p) => inCell(p) ? p : null));
  const go = (l) => { const last = l.at(-1); if (l.length === CORNERS) { if (!meet[last][l[0]]) return; const P = l.map((i, k) => meet[i][l[(k + 1) % CORNERS]]), A = area(P); if (A > 0 && A < least && P.every((p, i) => Math.hypot(p[0] - P[(i + 1) % CORNERS][0], p[1] - P[(i + 1) % CORNERS][1]) > .03)) [least, best] = [A, P]; return; } for (let i = last + 1; i < TURNS; i++) if (meet[last][i]) go([...l, i]); };
  for (let i = 0; i < TURNS / 2; i++) go([i]); return best.map((p) => p.map((v) => Math.min(1, Math.max(0, v))));
}

if (process.argv[1]?.endsWith('outline.mjs')) {
  const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }).end(readFileSync(f)); }).listen(0);
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 320, height: 200 } });
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=128`); await page.waitForFunction(() => globalThis.game?.trees?.atlas, null, { timeout: 240000 });
  const { w, h, l } = await page.evaluate(() => { const { THREE, renderer: R, shade, trees: { atlas } } = game, w = atlas.image.width / 2, h = atlas.image.height / 2, rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), d = new Uint8Array(w * h * 4), s = new THREE.Scene(), l = [];
    const q = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new shade.mat.constructor({ depthTest: false, uniforms: { m: { value: atlas } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D m; varying vec2 v; void main(){ gl_FragColor = vec4(textureLod(m, v, 1.).a); }' })); q.frustumCulled = false; s.add(q);
    R.setRenderTarget(rt); R.render(s, game.camera); R.readRenderTargetPixels(rt, 0, 0, w, h, d); R.setRenderTarget(null); for (let i = 0; i < d.length; i += 4) l.push(d[i]); return { w, h, l }; }); await browser.close(); server.close();
  const W = w / VARIANTS.length, H = h / 3; let wrong = 0; const lines = VARIANTS.map((_, v) => { const dots = []; for (let r = 0; r < 3; r++) for (let y = 0; y < H; y++) { const row = l.slice((r * H + y) * w + v * W, (r * H + y) * w + (v + 1) * W), a = row.findIndex((q) => q > FAINT), b = row.findLastIndex((q) => q > FAINT) + 1; if (b) for (const x of [a, b]) dots.push([x / W, y / H], [x / W, (y + 1) / H]); }
    const out = dots.filter(([x, y]) => !holds(CUT[v] || [], x, y, SPARE / 2)).length; if (out || !CUT[v]) wrong++; const P = fit(dots); console.log(`${out || !CUT[v] ? 'FAIL' : 'ok  '} tree ${v}: ${out} of ${dots.length} places at its edge lie outside, it fills ${Math.round(100 * area(CUT[v] || [[0, 0], [1, 0], [1, 1], [0, 1]]))}% of the rectangle, ${Math.round(100 * area(P))}% are possible`); return '  ' + JSON.stringify(P.map((p) => p.map((v) => +v.toFixed(2)))).replaceAll('0.', '.') + ','; });
  if (wrong) { console.log(`\nWrite this into src/world/trees.js:\nexport const CUT = [\n${lines.join('\n')}\n];`); process.exitCode = 1; }
}
