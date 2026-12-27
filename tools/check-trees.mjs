// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Riding up to a tree, its picture for the distance gives way to the model with all its leaves. Nobody should see that happen. This draws every kind of
// tree both ways, where the change happens on a slow and on a fast computer, over the year, with the sun behind, beside and in front of it, under clouds
// and from a plane. It compares how much of the view they fill, how bright they are and what colour. One tree at a time, so that none shades another.
// usage: npm run build, then: node tools/check-trees.mjs [picture.jpg]        about 3 minutes without a graphics card. Needs Playwright, like tools/views.mjs
// SWAP=medium (or another level) compares picture, model and the change in between at a fixed distance for each variant.
// The first five sets of six rows cover a 14 m change, the next five cover 39.5 m in flight.
// Across five levels, only maple 0/2 stayed within three points in every view. The middle opened most on old conifer 6/9 and filled in most on willow 7/11.
import { SHAPES, VARIANTS } from '../src/world/trees.js';
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), root = resolve(process.env.DIST || 'dist'), city = process.env.CITY || 'vancouver', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const COVER = [.5, 1.35], LIGHT = [.8, 1.2], COLOUR = [.75, 1.33], BLUE = [.7, 1.4], SHADE = .27, BARK = [.72, 1.3];      // the picture against the model. Colour: green to red, and green to blue: pictures without the grey shine of leaves are as green as a lime. Brightness and colour run from 0 to 255 with 10 added, because next to black no eye tells them apart
const TREES = [[0, 3, 13, 'maple'], [11, 6, 9, 'purple plum'], [2, 1, 16, 'narrow tree'], [3, 7, 9, 'early cherry'], [3, 8, 9, 'late cherry'], [4, 2, 18, 'tall open tree'], [4, 5, 18, 'plane tree'], [1, 12, 24, 'larch'], [1, 0, 24, 'conifer'], [5, 0, 14, 'dense conifer'], [6, 0, 30, 'old conifer'], [7, 22, 13, 'weeping willow']], TALL = [3.3, 6.2, 7, 2.3, 3.5, 6, 8, 2.7], FREE = [.27, 0, .2, .3, .33, 0, .42, 0];      // shape (+ 8 for dark red leaves), kind, height; how tall each shape is drawn; how much of its height is bare trunk
const LIGHTS = { 'sun beside': [14, .3, 90], 'sun ahead': [9, .3, 0], 'sun behind you': [9, .3, 180], clouds: [14, .86, 90], shade: [14, .3, 90, 1] };      // hour, clouds, where you look, from the sun, and whether it stands in the shade between towers
const CASES = [['low', [103, 205]], ['high', [15, 290]]].flatMap(([level, days]) => days.flatMap((day) => Object.keys(LIGHTS).map((light) => [level, day, light, 'street']))).concat([15, 103, 205, 290].map((day) => ['high', day, 'sun beside', 'plane']));
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
// Check just before halfway too. At 30 frames a second the middle of a crown can open up for a single frame here.
const STAGES = [0, .25, .4, .5, .75, 1], MIDDLE = .03;      // even three points of sky in the middle of a crown can show
const swap = process.env.SWAP, kinds = VARIANTS.map(([kind, seed], i) => {
  const [, k, h] = TREES.find(([s, t]) => s === kind && (!SHAPES[kind].needles || !t)) || [kind, SHAPES[kind].needles ? 0 : 3, SHAPES[kind].tall * 3];
  return [kind, k, h, `tree ${kind}/${seed}`, i];
});
async function measure(cases) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=128&city=${city}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 240000 });
  const result = await page.evaluate(async ([TREES, TALL, LIGHTS, CASES, FREE, swap, STAGES]) => {
    const g = globalThis.game, T = g.trees, { THREE, scene, sky, renderer: gl, camera: cam } = g, W = swap ? 144 : 180, H = swap ? W : 300, { x: X, y: Y } = g.rider, Z = 300, rows = [];
    await g.loaded; await new Promise((r) => setTimeout(r, 9000)); g.stop = true;      // what still loads would put things into the view, and the game's own clock would move the sun
    // four samples to a dot, as in the game: without them the soft edges of leaves let the picture before shine through
    const film = new THREE.WebGLRenderTarget(W, H, { samples: 4, internalFormat: 'RGBA8', colorSpace: 'srgb' }), raw = new Uint8Array(W * H * 4), sheet = document.createElement('canvas'), pen = sheet.getContext('2d'); film.isXRRenderTarget = true; sheet.width = W * TREES.length; sheet.height = CASES.length * H * (swap ? STAGES.length : 2);
    const shoot = (bg) => { gl.setRenderTarget(film); gl.setClearColor(bg, 1); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(film, 0, 0, W, H, raw); gl.setRenderTarget(null); return raw.slice(); };
    const seen = (x, y) => {
      const dark = shoot(0), light = shoot(0xffffff), im = pen.createImageData(W, H), s = Array(swap ? 8 : 4).fill(0);
      if (swap) s.push(new Float32Array(W * H));
      for (let q = 0; q < raw.length; q += 4) {
        const to = ((H - 1 - (q / 4 / W | 0)) * W + q / 4 % W) * 4, weight = 1 - (light[q + 1] - dark[q + 1]) / 255; s[3] += weight;
        if (swap) { const u = q / 4 % W, v = q / 4 / W | 0; s[4] += weight * u; s[5] += weight * v; s[6] += weight * u * u; s[7] += weight * v * v; s[8][q / 4] = weight; }
        for (let k = 0; k < 3; k++) { s[k] += dark[q + k]; im.data[to + k] = dark[q + k] + (light[q + k] - dark[q + k]) * [.55, .68, .82][k]; } im.data[to + 3] = 255;
      }
      pen.putImageData(im, x * W, y * H); return s;
    };
    // Whole-tree cover can stay level while the view opens through the middle.
    // Fix the box from both ends together. A hole must not move the region being tested.
    function middleThird(views) {
      let left = W, right = 0, bottom = H, top = 0;
      for (const view of [views[0], views.at(-1)]) {
        for (let i = 0; i < W * H; i++) if (view[8][i] > .1) {
          const x = i % W, y = i / W | 0;
          left = Math.min(left, x); right = Math.max(right, x + 1);
          bottom = Math.min(bottom, y); top = Math.max(top, y + 1);
        }
      }
      const dx = Math.round((right - left) / 3), dy = Math.round((top - bottom) / 3);
      const area = (right - left - 2 * dx) * (top - bottom - 2 * dy);
      if (left >= right || bottom >= top || area <= 0) throw Error('Missing middle of tree');
      for (const view of views) {
        let sum = 0;
        for (let y = bottom + dy; y < top - dy; y++) for (let x = left + dx; x < right - dx; x++) sum += view[8][y * W + x];
        view[8] = sum / area;
      }
    }
    const lots = TREES.map(([s, k, h, name, variant]) => {
      const o = new Float32Array([X, Y, Z, h, h / TALL[s & 7], s | k << 8]);
      // The position chooses between different models of the same shape. Use a root on the card's grid.
      if (swap) for (let n = 0; ; n++) {
        if (n === 100) throw Error(`No position gives ${name}`);
        o[0] = (Math.round(X * 25) + n) / 25; o[1] = Math.round(Y * 25) / 25;
        if (T.variant(o[0], o[1], o[5], o[3] / o[4]) === variant) break;
      }
      const m = T.tileMesh(o); m.frustumCulled = false; scene.add(m); return [o, m];
    });
    // between towers: 45% of the sky is open, the roofs around end 60 m above the ground, and their walls hardly throw any light back
    const { uMaps, uShade, uStrip, uSunCol, uGround } = g.U, open = [uMaps.value, uShade.value, uStrip.value], small = (...of) => { const t = new uGround.value.constructor(...of); t.needsUpdate = true; return t; };
    const closed = [small(new Uint8Array([115, 0, 0, 0]), 1, 1), small(new Float32Array([.03, Z + 60]), 2, 1, uGround.value.format, THREE.FloatType), uStrip.value.clone().set(1, .5, .25, .5)], between = (maps) => { [uMaps.value, uShade.value, uStrip.value] = maps; };
    let level; for (const [line, [quality, day, light, from, width]] of CASES.entries()) {
      if (quality !== level) {
        g.set('quality', level = quality);
        if (swap && g.pace.name !== level) throw Error(`Asked for ${level}, got ${g.pace.name}`);
        if (level === 'ultra') for (let n = 0; !g.ultra?.live; n++) { if (n === 500) throw Error('Ultra did not start'); await new Promise(r => setTimeout(r, 20)); }
        for (let i = 0; i < 2; i++) { g.step(.05); g.draw(); }
        g.shown?.end(); T.first.instanceCount = 0;      // draw the pools below, without the lists made for the street
      }
      if (swap && T.band) { T.band.value = width; T.motion?.value.set(1, 1); T.shift?.value.set(0, 0, 0, 0); }      // sample the whole change, even with the camera fixed
      const pools = T.near.flat();
      const [hour, cloud, off, shade] = LIGHTS[light], far = from === 'plane' ? 200 : 62 * T.reach - 7, tilt = from === 'plane' ? .7 : 0; between(open); Object.assign(sky, { hour, day, cloud, rain: 0 }); sky.rt = null; sky.update(0, true); if (shade) { sky.sun.intensity = 0; uSunCol.value.setScalar(0); between(closed); } T.on(day); scene.background = null; scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) o.visible = false; });
      TREES.forEach(([s, , h, name], i) => {
        const sun = g.U.uSun.value, a = Math.atan2(sun.z, sun.x) + off * Math.PI / 180;
        if (swap) {
          // Keep the eye, light, tree and wind still. Move the line between the two forms past the root.
          // In flight the drone can have models further out than on the street, even on a phone.
          const [o, m] = lots[i], [x, y, z] = o, angle = from * Math.PI / 180, reach = T.full?.far ?? 62 * T.reach;
          const range = (width > 14 ? Math.max(62, reach) : reach) - width / 2;
          // Aim above the root. Allow room for tall trees when the camera would be among their branches.
          const rise = from ? h * .53 : 1.7, side = Math.max(h * 1.4, Math.sqrt(Math.max(0, range ** 2 - (rise * Math.cos(angle)) ** 2)) - rise * Math.sin(angle));
          const up = rise + side * Math.sin(angle), flat = side * Math.cos(angle);
          cam.position.set(x - flat * Math.cos(a), z + up, -y - flat * Math.sin(a)); g.U.uEye.value.copy(cam.position);
          cam.aspect = 1; cam.fov = 2 * Math.atan(h * .8 / side) * 180 / Math.PI; cam.updateProjectionMatrix(); cam.lookAt(x, z + h * .53, -y); cam.updateMatrixWorld(true);
          for (const p of pools) p.begin(); T.plant(o); for (const p of pools) p.end(); m.visible = true;
          const views = STAGES.map((f, j) => { T.reachU.value = Math.hypot(flat, up) + width * f; return seen(i, line * STAGES.length + j); });
          middleThird(views);
          m.visible = false; rows.push([name, day, light, from, width, ...views]); return;
        }
        const flat = far * Math.cos(tilt); cam.position.set(X - flat * Math.cos(a), Z + 1.7 + far * Math.sin(tilt), -Y - flat * Math.sin(a)); g.U.uEye.value.copy(cam.position);
        const aim = (mid, half) => { cam.aspect = W / H; cam.fov = 2 * Math.atan(h * half / far) * 57.3; cam.updateProjectionMatrix(); cam.lookAt(X, Z + h * mid, -Y); cam.updateMatrixWorld(true); }, low = from === 'street' && level === 'low' && FREE[s & 7];
        // the trunk alone, from just above the ground to just below the crown
        const trunk = () => { if (!low) return null; aim(low * .5, low * .36); const c = seen(i, line * 2); aim(.55, .64); return c; }; aim(.55, .64); let bark = null;
        const near = [0, 0, 0, 0]; T.reachU.value = 1e9; for (const turn of [0, Math.PI]) { for (const p of pools) p.begin(); T.plant(lots[i][0], turn); for (const p of pools) { p.end(); p.m.visible = p.m.count > 0; } if (!i && !turn) shoot(0); bark ||= trunk(); seen(i, line * 2).forEach((v, k) => { near[k] += v / 2; }); }      // the same tree, turned half round
        for (const p of pools) p.m.visible = false; T.reachU.value = 0; lots[i][1].visible = true; if (!i) shoot(0); const far_ = trunk(), card = seen(i, line * 2 + 1); lots[i][1].visible = false;
        const [r, b] = [near, card].map(([r, g, b, n]) => [(r * .3 + g * .59 + b * .11) / n + 10, (g / n + 10) / (r / n + 10), (g / n + 10) / (b / n + 10)]); rows.push([name, day, light, from, level, card[3] / near[3], b[0] / r[0], b[1] / r[1], r[0] - 10, b[0] - 10, ...[near, card].map(([r, g, b]) => r > g * 1.1 && b < g * .95), bark && [bark, far_].map(([r, g, b, n]) => (r * .3 + g * .59 + b * .11) / n + 10), b[2] / r[2]]);
      });
    }
    return { rows, adjustable: !!T.band, picture: sheet.toDataURL('image/jpeg', .85) };
  }, [swap ? kinds : TREES, swap ? SHAPES.map(s => s.tall) : TALL, LIGHTS, cases, FREE, swap, STAGES]);
  await browser.close(); return result;
}
if (swap) await change(); else await endpoints();

async function change() {
  const angles = [[205, 'sun ahead', 0], [15, 'clouds', 0], [103, 'shade', 40], [290, 'sun behind you', 60], [205, 'sun beside', 82]];
  const cases = [14, 39.5].flatMap(width => angles.map(row => [swap, ...row, width]));
  const { rows, picture, adjustable } = await measure(cases); server.close();
  if (!rows.length || rows.length !== cases.length * VARIANTS.length) throw Error('Missing views of the change');
  if (!adjustable) console.log('This version changes over 14 m. On the 39.5 m approach the change is complete at 35.4%, so halfway shows the model alone.');
  if (process.argv[2]) writeFileSync(process.argv[2], Buffer.from(picture.split(',')[1], 'base64'));
  const stats = ([r, g, b, n, x, y, xx, yy]) => [n, (.3 * r + .59 * g + .11 * b) / n + 10, (g + 10 * n) / (r + 10 * n), (g + 10 * n) / (b + 10 * n),
    Math.sqrt(xx / n - (x / n) ** 2), Math.sqrt(yy / n - (y / n) ** 2), x / n, y / n];
  const signed = v => `${v >= 0 ? '+' : ''}${(100 * v).toFixed(1)}%`;
  for (const [name, day, light, angle, width, ...views] of rows) {
    if (views.length !== STAGES.length) throw Error('Missing stage of the tree change');
    const card = views[0], model = views.at(-1), a = stats(card), b = stats(model);
    // Mix the raw light and cover first. The colour and spread of two overlapping crowns
    // cannot be averaged separately, especially if one of the two lets more sky through.
    const changes = views.slice(1, -1).map((view, j) => {
      const f = STAGES[j + 1], mix = card.map((v, k) => v * (1 - f) + model[k] * f), want = stats(mix);
      const by = stats(view).slice(0, 6).map((v, i) => v / want[i] - 1);
      by.push(view[8] - mix[8]);      // fraction of the middle that opens or closes, also on a nearly bare tree
      return by;
    });
    const ratios = a.slice(0, 6).map((v, i) => v / b[i]), shift = Math.hypot((a[6] - b[6]) / b[4], (a[7] - b[7]) / b[5]);
    const ok = ratios.every((v, i) => { const [lo, hi] = [COVER, LIGHT, COLOUR, BLUE, [.75, 1.25], [.75, 1.25]][i]; return v >= lo && v <= hi; }) && shift <= .5 && changes.every(row => row.every((v, i) => Math.abs(v) <= (i === 6 ? MIDDLE : .08)));
    const detail = changes.map((row, j) => `${STAGES[j + 1] * 100}% ${row.slice(0, 6).map(signed).join(' ')}, middle third ${signed(row[6])}`).join(' | ');
    console.log(`${ok ? 'ok   ' : 'WRONG'} ${name} day ${day}, ${light}, ${angle}°, ${width} m: cover, light, green/red, green/blue, width, height ×${ratios.map(v => v.toFixed(2)).join(' ')}, centre off by ${shift.toFixed(2)} spreads, halfway error ${(Math.max(...changes[STAGES.indexOf(.5) - 1].map(Math.abs)) * 100).toFixed(1)}% | ${detail}`);
    if (!ok) process.exitCode = 1;
  }
}

async function endpoints() {
  const half = CASES.findIndex(([level]) => level === 'high'), parts = await Promise.all([measure(CASES.slice(0, half)), measure(CASES.slice(half))]), rows = parts.flatMap((p) => p.rows); server.close();      // two browsers at once
  if (process.argv[2]) parts.forEach((p, i) => writeFileSync(process.argv[2].replace(/(\.\w+)?$/, `-${['low', 'high'][i]}$1`), Buffer.from(p.picture.split(',')[1], 'base64')));
  const out = (v, [a, b]) => !(v >= a && v <= b), bad = rows.filter((r) => out(r[5], COVER) || out(r[6], LIGHT) || out(r[7], COLOUR) || out(r[13], BLUE)), span = (k) => `${Math.min(...rows.map((r) => r[k])).toFixed(2)} to ${Math.max(...rows.map((r) => r[k])).toFixed(2)}`, mean = (k) => (rows.reduce((s, r) => s + Math.abs(Math.log(r[k])), 0) / rows.length * 100).toFixed(1);
  console.log(`${bad.length ? 'WRONG' : 'ok   '} distant trees against close ones, ${rows.length} cases: ${span(5)} of the cover, ${span(6)} of the brightness, ${span(7)} of green to red, ${span(13)} of green to blue. On average ${mean(5)}, ${mean(6)}, ${mean(7)} and ${mean(13)}% apart`);
  for (const [n, d, l, f, q, c, b, h, , , , , , u] of bad) console.log(`      ${n} on day ${d}, ${l}, from the ${f}, ${q}: cover ${c.toFixed(2)}, brightness ${b.toFixed(2)}, green to red ${h.toFixed(2)}, green to blue ${u.toFixed(2)}`);
  // A tree in the shade between towers still sees some blue sky: darker than in the sun, but green and round, never a black hole.
  const dark = rows.filter((r) => r[2] === 'shade' && r[1] !== 15).flatMap(([n, d, , , q, , , , near, card]) => { const [, , , , , , , , sun, sunCard] = rows.find((r) => r[0] === n && r[1] === d && r[2] === 'sun behind you' && r[4] === q); return [[n, d, q, 'close', near / sun], [n, d, q, 'distant', card / sunCard]]; }), black = dark.filter((r) => !(r[4] >= SHADE));
  console.log(`${black.length ? 'WRONG' : 'ok   '} crowns in the shade: ${Math.min(...dark.map((r) => r[4])).toFixed(2)} to ${Math.max(...dark.map((r) => r[4])).toFixed(2)} of their brightness in the sun, at least ${SHADE}`);
  for (const [n, d, q, w, v] of black) console.log(`      ${w} ${n} on day ${d}, ${q}: ${v.toFixed(2)}`);
  // In summer leaves are green, or a purple with more blue than green in it. A brown tree looks dead.
  const brown = rows.filter((r) => r[1] === 205 && r[2] !== 'shade' && (r[10] || r[11])); console.log(`${brown.length ? 'WRONG' : 'ok   '} ${brown.length} views of a tree that is brown in July`);
  for (const [n, , l, f, q, , , , , , near] of brown) console.log(`      ${near ? 'close' : 'distant'} ${n}, ${l}, from the ${f}, ${q}`);
  // The trunk stands at eye level, so it is compared by itself: it was a pale, flat post once, up to twice as bright as the bark close by.
  const wood = rows.filter((r) => r[12]).map((r) => [...r.slice(0, 5), r[12][1] / r[12][0]]), pale = wood.filter((r) => out(r[5], BARK)); console.log(`${pale.length ? 'WRONG' : 'ok   '} distant trunks against close ones, ${wood.length} cases: ${Math.min(...wood.map((r) => r[5])).toFixed(2)} to ${Math.max(...wood.map((r) => r[5])).toFixed(2)} of the brightness`);
  for (const [n, d, l, , , v] of pale) console.log(`      ${n} on day ${d}, ${l}: ${v.toFixed(2)}`); process.exitCode = bad.length || black.length || brown.length || pale.length ? 1 : 0;
}
