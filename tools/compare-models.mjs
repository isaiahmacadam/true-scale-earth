// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Shows an old and a new model side by side, in the same spot of the game: by day and in the evening, near and far, still and moving,
// with the settings of a laptop and of a phone, and with the number of triangles. The result is one web page. Never commit it.
// The models that can be replaced, and what each must be able to do, are in tools/models.json.
// usage: npm run compare-models -- [people cars ...] [--against main] [--out models.html]
//        without names it takes every model whose files changed since then
// It needs Playwright with Chromium, which is not part of this project: npm install --no-save playwright
import { execFileSync } from 'node:child_process'; import { createServer } from 'node:http'; import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { extname, join, resolve } from 'node:path'; import { createRequire } from 'node:module';

const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; }, AGAINST = flag('--against', 'main'), OUT = resolve(flag('--out', 'models.html')), CITY = flag('--city', 'vancouver'), root = resolve(new URL('..', import.meta.url).pathname);
const { _help, _places, ...MODELS } = JSON.parse(readFileSync(join(root, 'tools/models.json'))), git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const base = git('merge-base', AGAINST, 'HEAD'), changed = git('diff', '--name-only', base).split('\n'), touched = Object.keys(MODELS).filter((k) => MODELS[k].files.some((f) => changed.some((c) => c === f || (f.endsWith('/') && c.startsWith(f))))), kinds = args.length ? args : touched;
const say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n'); };
for (const k of kinds) if (!MODELS[k]) { console.error(`There is no model called "${k}". Choose from: ${Object.keys(MODELS).join(', ')}`); process.exit(2); }
if (!kinds.length) { say('No model changed.'); process.exit(0); }

// What stands in the picture. Runs inside the game: `at` is the middle, `far` says whether the plain versions are wanted, t is a moment of 0 to 1.
// Everything else of that kind is taken away first, so that only the line-up counts. It gives back what to clear afterwards.
function lineup(kind, at, far, t) {
  const g = globalThis.game, face = at.a, row = (n, gap) => Array.from({ length: n }, (_, i) => { const s = (i - (n - 1) / 2) * gap; return [at.x - Math.sin(face) * s, at.y + Math.cos(face) * s]; }), z = (x, y) => at.z ?? g.terrain.surface(x, y, 1e3);
  const pools = (list, put) => { for (const p of list) p.begin(); put(); for (const p of list) p.end(); }, side = face + .75, tones = [[.5, .03, .03, 1], [.03, .1, .3, 1], [.75, .75, .72, 1], [.05, .05, .06, 1], [.35, .37, .4, 1], [.05, .2, .12, 1]];
  const solo = (list, gap, up) => { row(list.length, gap).forEach(([x, y], i) => { const o = list[i].g; if (!o) return; o.visible = true; o.position.set(x, z(x, y) + up, -y); o.rotation.set(0, side, 0); }); };
  for (const r of Object.values(g.garage.rides)) r.g.visible = false;
  if (kind === 'people') {
    const P = g.crowd.people; P.clear(); P.seed = 11; const roles = ['walk', 'walk', 'elder', 'visit', 'walk', 'jog', 'child'], clips = ['walk', 'stand', 'slow', 'talk', 'brisk', 'jog', 'walk'];
    row(7, .95).forEach(([x, y], i) => { const p = P.add(roles[i], P.walks[0], 0, 1); p.holds = ''; Object.assign(p, { x, y, z: z(x, y), a: face + (i - 3) * -.28 + (i % 3 === 1 ? .5 : 0), ox: 0, oy: 0, grow: 1, look: 0, d: far ? 30 : 5, seen: true, clip: '' }); P.clipTo(p, clips[i], true); p.phase = (t + i * .17) % 1; P.pose(p, 0); });
    g.crowd.dogs.draw([]); g.crowd.figures.draw(P.list, far ? 500 : 1400);
  } else if (kind === 'cars') pools(g.scatter.cars.flat(), () => row(g.scatter.cars.length, 3.4).forEach(([x, y], i) => g.scatter.cars[i][+far].put(x, y, z(x, y), side, 1, 1, 1, tones[i % 6])));
  else if (kind === 'boats') { const list = far ? g.fleet.mid : g.fleet.near; pools(g.fleet.all, () => { let s = -34; list.forEach((p, i) => { p.g.computeBoundingBox(); const w = 2.5 + (p.g.boundingBox.max.x - p.g.boundingBox.min.x) * .5; s += w / 2; p.put(at.x - Math.sin(face) * s, at.y + Math.cos(face) * s, at.z, side, 1, 1, 1, tones[i % 6]); s += w / 2; }); }); }
  else if (kind === 'seaplane') solo([g.garage.rides.seaplane], 0, 0); else if (kind === 'helicopter') solo([g.garage.rides.helicopter], 0, 0); else if (kind === 'motorboat') solo([g.garage.rides.motorboat], 0, 0); else if (kind === 'rides') solo([g.garage.rides.bike, g.garage.rides.scooter], 1.6, 0);
  else if (kind === 'dogs') pools([g.crowd.dogs.pool, g.crowd.dogs.lead], () => row(5, .9).forEach(([x, y], i) => { const s = [.7, .85, 1, 1.1, .6][i]; g.crowd.dogs.pool.put(x, y, z(x, y), side, s, s, s * .95, [.3 - i * .06, .2 - i * .04, .1, i === 1 ? .25 : (t + i * .2) % 1]); }));
  else if (kind === 'animals') { const S = g.sealife, o = far ? 1 : 0; for (const d of S.divers) d.begin(); const r = row(6, 1.5); S.seal?.put(...r[0], at.z, side, 1, [.1, 0, 0, o], 0, true); [0, 2, 6].forEach((sp, i) => S.fowl?.put(...r[i + 1], at.z, side, 1, [sp, .3, 0, 0], 0, true)); S.heron?.put(...r[4], at.z, side, 1, [.6, 0, 0, -1], 0, true); S.orca?.put(at.x - Math.cos(face) * 9, at.y - Math.sin(face) * 9, at.z, side + .8, 1, [0, 0, 1, 0], 0, false); for (const d of S.divers) d.end(); }
  else if (kind === 'furniture') { const P = g.scatter.pools, names = ['bench', 'hydrant', 'waste', 'rack', 'shelter', 'planter', 'signal', 'lampLow', 'lantern', 'post'].filter((n) => P[n]); pools(Object.values(P), () => row(names.length, 1.7).forEach(([x, y], i) => P[names[i]].put(far ? 60 : 5, x, y, z(x, y), side))); }
}
function emptied(kind) {
  const g = globalThis.game, clear = (l) => { for (const p of l) { p.begin(); p.end(); } }; for (const r of Object.values(g.garage.rides)) r.g.visible = false;
  g.crowd.people.clear(); g.crowd.figures.draw([], 900); clear([g.crowd.dogs.pool, g.crowd.dogs.lead]); if (kind === 'cars') clear(g.scatter.cars.flat()); else if (kind === 'boats') clear(g.fleet.all); else if (kind === 'animals') clear(g.sealife.divers); else if (kind === 'furniture') clear(Object.values(g.scatter.pools));
}
async function settle(spot, quality) {
  const g = globalThis.game, rest = () => new Promise((r) => setTimeout(r, 40)), [x, y] = spot; await g.loaded; g.begin(); for (let i = 0; i < 500 && !(g.crowd?.figures.near && g.sealife && g.porches && g.parks); i++) { g.step(.02); await rest(); } await g.crowd.figures.ready; g.set('quality', quality); g.rider.place(x + 60, y, [x, y]);
  for (let i = 0; i < 900 && (g.city.update(x, y), g.city.ready(x, y, 300) < 1); i++) await rest(); for (let i = 0; i < 300 && !g.crowd.people.walks.length; i++) { g.step(.05); await rest(); }
  await g.fields?.(); await g.plants?.(); await g.dirt?.(); await g.rough?.fill(); await g.boat;
}
function look({ cam, hour }) {
  const g = globalThis.game, c = g.camera, [x, y, h, tx, ty, th] = cam; g.set('hour', hour); g.set('day', 165); g.sky.day = 165; g.set('weather', 'clear'); Object.assign(g.sky, { hour, rain: 0, cloud: .3 }); g.sky.update(0, true); g.step(.001);
  c.position.set(x, h, -y); c.lookAt(tx, th, -ty); c.fov = 45; c.updateProjectionMatrix(); c.updateMatrixWorld(); g.U.uEye.value.copy(c.position); for (const k of ['trees', 'scatter', 'fleet']) g[k].update(x, y, h); g.parks.rush = true; g.parks.update(x, y, h);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const serve = (dir) => new Promise((ok) => { const s = createServer((q, r) => { const f = join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); if (!f.startsWith(dir) || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0, () => ok(s)); });
const SCREENS = { laptop: { viewport: { width: 960, height: 540 }, quality: 'high' }, phone: { viewport: { width: 640, height: 296 }, quality: 'phone' } }, FACE = -.6;

async function shoot(browser, dir, screen) {
  const server = await serve(dir), page = await browser.newPage({ viewport: SCREENS[screen].viewport }), out = {}, errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${server.address().port}/?hold&sky=512&city=${CITY}`); await page.waitForFunction(() => globalThis.game, null, { timeout: 90000 }); await page.addStyleTag({ content: '#ui { display: none } #view { translate: none !important; transition: none !important }' }); let was = '';
  for (const kind of kinds) {
    console.log(`${new Date().toISOString().slice(11, 19)} ${screen}: ${MODELS[kind].name}`);
    const m = MODELS[kind], shots = out[kind] = {}, list = [];
    if (m.spots) m.spots.forEach((cam, i) => list.push({ name: `spot ${i + 1}, day`, cam, hour: 15, spot: cam }, ...(screen === 'laptop' ? [{ name: `spot ${i + 1}, evening`, cam, hour: 21.4, spot: cam }] : [])));
    else { const at = _places[m.place || 'land'], shot = (name, d, hour, more) => list.push({ name, d, hour, spot: at, ...more }); shot('near, day', m.near, 15); if (screen === 'laptop') shot('near, evening', m.near, 21.4); shot('far, day', m.far, 15, { far: true }); if (m.moves && screen === 'laptop') for (const t of [.25, .5, .75]) shot(`moving, ${t * 100}%`, m.near, 15, { t }); }
    for (const s of list) {
      const key = s.spot.slice(0, 2).join(); if (key !== was) { await page.evaluate(`(${settle})(${JSON.stringify(s.spot)}, ${JSON.stringify(SCREENS[screen].quality)})`); was = key; }
      const r = await page.evaluate(`(() => { const lineup = ${lineup}, emptied = ${emptied}, look = ${look}, s = ${JSON.stringify(s)}, g = globalThis.game; const count = () => { g.draw(); const i = g.renderer.info.render; return [i.triangles, i.calls]; }, picture = () => g.renderer.domElement.toDataURL('image/jpeg', .85);
        if (!s.d) { const top = (x, y) => Math.max(g.terrain.surface(x, y, 1e3), .35), c = s.cam; look({ hour: s.hour, cam: [c[0], c[1], top(c[0], c[1]) + c[2], c[3], c[4], top(c[3], c[4]) + c[5]] }); return [...count(), picture()]; }
        const [x, y] = s.spot, water = ${JSON.stringify(m.place === 'water')}, z = water ? g.fleet.z : g.terrain.surface(x, y, 1e3), a = ${FACE}, kind = ${JSON.stringify(kind)}, high = ${JSON.stringify(kind)} === 'people' ? 1.6 : Math.max(1.2, s.d * .22);
        look({ hour: s.hour, cam: [x + Math.cos(a) * s.d, y + Math.sin(a) * s.d, z + high, x, y, z + Math.min(1.2, s.d * .16)] }); emptied(kind); const [t0, c0] = count(); lineup(kind, { x, y, z: water ? z : undefined, a }, !!s.far, s.t || 0); const [t1, c1] = count(); return [t1 - t0, c1 - c0, picture()]; })()`);
      shots[s.name] = { picture: r[2], triangles: r[0], calls: r[1], scene: !s.d };
    }
  }
  await page.close(); server.close(); return { out, errors };
}

const old = mkdtempSync(join(tmpdir(), 'models-')), vite = join(root, 'node_modules/vite/bin/vite.js'); let result;
try {
  git('worktree', 'add', '--detach', old, base); symlinkSync(join(root, 'node_modules'), join(old, 'node_modules'));
  for (const [cwd, to] of [[old, join(old, 'dist')], [root, join(old, 'new')]]) execFileSync(process.execPath, [vite, 'build', '--outDir', to, '--emptyOutDir', '--logLevel', 'error'], { cwd, stdio: 'inherit' });
  const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright'), browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const jobs = Object.keys(SCREENS).flatMap((s) => [[s, 'old', join(old, 'dist')], [s, 'new', join(old, 'new')]]), done = []; for (const [s, , dir] of jobs) done.push(await shoot(browser, dir, s));        // one after the other: four games at once on a machine without a graphics card took longer to start than the check waits
  await browser.close(); result = jobs.map(([screen, age], i) => ({ screen, age, ...done[i] }));
} finally { try { git('worktree', 'remove', '--force', old); } catch { rmSync(old, { recursive: true, force: true }); } }

const get = (screen, age) => result.find((r) => r.screen === screen && r.age === age), esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`), n = (v) => v.toLocaleString('en-CA'); let bad = 0, page = '', table = '| Model | Screen | Picture | Triangles before | after | Draw calls before | after |\n|---|---|---|---|---|---|---|\n';
for (const kind of kinds) {
  const m = MODELS[kind]; page += `<h2>${esc(m.name)}</h2><p>${esc(m.must)}</p>`;
  for (const screen in SCREENS) for (const name of Object.keys(get(screen, 'new').out[kind])) {
    const a = get(screen, 'old').out[kind][name], b = get(screen, 'new').out[kind][name], most = b.scene ? 0 : m.most?.[name.startsWith('far') ? 'far' : 'near'], over = most && b.triangles > most, was = over && a.triangles > most && b.triangles <= a.triangles; if (over && !was) bad++;           // a kind that was over the limit before isn't your doing, as long as it doesn't grow
    const row = (s) => `<figure><img src="${s.picture}" alt=""><figcaption>${n(s.triangles)} triangles, ${n(s.calls)} draw calls</figcaption></figure>`;
    page += `<h3>${esc(screen)}: ${esc(name)}${over ? ` <b>over the limit of ${n(most)} triangles</b>` : ''}</h3><div>${row(a)}${row(b)}</div>`; table += `| ${m.name} | ${screen} | ${name} | ${n(a.triangles)} | ${n(b.triangles)}${over ? ` (limit ${n(most)}${was ? ', and it was over before: getting below it is part of making it better' : ''})` : ''} | ${n(a.calls)} | ${n(b.calls)} |\n`;
  }
}
const errors = result.filter((r) => r.age === 'new').flatMap((r) => r.errors); if (errors.length) { bad++; page = `<p><b>The game reported an error: ${esc(errors[0])}</b></p>` + page; }
writeFileSync(OUT, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Old and new models</title><style>body{font:16px/1.5 system-ui,sans-serif;margin:24px auto;max-width:1500px;padding:0 16px;background:#14181b;color:#eef1f2}div{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0}img{width:100%;display:block;border-radius:4px}figcaption{color:#aeb8bd;font-size:14px}h3{font-size:16px;margin:24px 0 8px}b{color:#ff9d7a}@media(max-width:700px){div{gap:4px}}</style><h1>Old on the left, new on the right</h1><p>Same spot, same light, same moment. Pictures come from the check and are not part of the project.</p>${page}</html>\n`);
say(`### ${kinds.map((k) => MODELS[k].name).join(', ')}: ${bad ? 'something needs a look' : 'within the limits'}\n\n${table}`); if (errors.length) say(`The game reported an error: ${errors[0]}`); console.log(`Open ${OUT}`); process.exitCode = bad ? 1 : 0;
