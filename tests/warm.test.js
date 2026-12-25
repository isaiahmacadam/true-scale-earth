// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { inView, kinds, later, only, preparing } from '../src/core/warm.js'; import { Pool } from '../src/world/scatter.js';
const world = () => { const scene = new THREE.Scene(), box = new THREE.BoxGeometry(), a = new THREE.MeshBasicMaterial(), b = new THREE.MeshBasicMaterial(), away = new THREE.Group(), lamp = new THREE.DirectionalLight(), off = new THREE.PointLight(), one = new THREE.Mesh(box, a), two = new THREE.Mesh(box, a), hid = new THREE.Mesh(box, b), many = new THREE.InstancedMesh(box, a, 5); many.count = 0; away.visible = false; away.add(hid, off); scene.add(one, two, away, many, lamp); return { scene, one, two, hid, many, away, lamp, off, camera: new THREE.PerspectiveCamera() }; };
test('one thing of each kind is drawn, those out of sight first', () => { const w = world(), l = kinds(w.scene); assert.equal(l.length, 3); assert.equal(l[0], w.hid); assert.ok(l.includes(w.many)); });
test('only the chosen things are drawn, with the lights that shine anyway, and everything is as before', () => {
  const w = world(), look = () => { const l = []; w.scene.traverse((o) => l.push([o.visible, o.frustumCulled, o.layers.mask, o.count])); return JSON.stringify([l, w.camera.layers.mask]); }, was = look(); let seen;
  only([w.hid, w.many], w.scene, w.camera, () => { seen = []; w.scene.traverseVisible((o) => { if (o.layers.test(w.camera.layers)) seen.push(o); }); assert.equal(w.many.count, 1); }); assert.deepEqual(new Set(seen), new Set([w.hid, w.many, w.lamp])); assert.equal(look(), was);
  assert.throws(() => only([w.hid], w.scene, w.camera, () => { throw new Error('no'); })); assert.equal(look(), was);
});
test('an empty pool is drawn once although it counts itself anew after its shadow, and so is the cover that lies on it', () => {
  const w = world(), scene = new THREE.Scene(), pool = new Pool(scene, new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), 9, { covers: true }), [on] = pool.m.children; assert.equal(on.count, 0);
  for (const one of [pool.m, on]) { only([one], scene, w.camera, () => { pool.m.onBeforeShadow(null, null, null, null); pool.m.onAfterShadow(); assert.equal(one.count, 1); }); assert.equal(one.count, 0); } pool.m.count = 5; pool.m.onAfterShadow(); assert.equal(pool.m.count, 0);
});
const named = (name) => Object.assign(new THREE.MeshBasicMaterial(), { customProgramCacheKey: () => name });
// a camera that looks along -z at houses, the ground, a flag and a boat; one more house stands behind it
const street = () => { const scene = new THREE.Scene(), box = new THREE.BoxGeometry(), camera = new THREE.PerspectiveCamera(), put = (name, z, size = 1) => { const m = new THREE.Mesh(box, named(name)); m.position.z = z; m.scale.setScalar(size); m.name = name; scene.add(m); return m; }; return { scene, camera, flag: put('flag', -4), ground: put('ground', -60, 50), boat: put('kitboat', -30), house: put('facade', -40, 9), behind: put('kitsite', 40, 9) }; };
// a graphics card that needs `slow` ms for each program and notes what it was given
const card = (w, slow = () => 1) => { const asked = [], drawn = []; return { asked, drawn, renderer: { compileAsync: (list) => { let o; list.traverse((q) => { o = q; }); asked.push(o.name); return new Promise((go) => { const ms = slow(o.name); if (ms < Infinity) setTimeout(go, ms); }); } }, draw: () => { w.scene.traverseVisible((o) => { if (o.isMesh && o.layers.test(w.camera.layers)) drawn.push(o.name); }); } }; };
const seen = (w) => { const l = []; w.scene.traverseVisible((o) => { if (o.isMesh && o.layers.test(w.camera.layers)) l.push(o.name); }); return l.sort(); };

test('what fills the picture comes first, and what the camera does not see is left out', () => { const w = street(), l = inView(w.scene, w.camera).map((o) => o.name); assert.equal(l[0], 'ground'); assert.equal(l.length, 4); assert.ok(!l.includes('kitsite')); });
test('ground and houses are waited for, small things may come later, and whatever has no name is waited for', () => { const w = street(); assert.ok(later(w.flag) && later(w.boat)); assert.ok(!later(w.ground) && !later(w.house) && !later(w.behind)); assert.ok(!later(new THREE.Mesh(w.ground.geometry, new THREE.MeshBasicMaterial()))); });
test('before the first picture only what it shows is translated, the rest once the city is open', async () => {
  const w = street(), c = card(w), p = preparing({ ...w, ...c }), said = []; await p.first(() => true, () => false, (k) => said.push(k)); assert.deepEqual([...c.asked].sort(), ['facade', 'flag', 'ground', 'kitboat']); assert.equal(said.at(-1), 1); assert.ok(said.length > 2 && said.every((k, i) => !i || k >= said[i - 1]), 'the bar hears of every lot'); assert.equal(p.hidden, 0);
  let stop = false; const rest = p.rest(() => stop); await new Promise((go) => setTimeout(go, 250)); stop = true; assert.ok(c.asked.includes('kitsite')); assert.equal(c.asked.length, 5, 'nothing twice'); await rest;
});
test('when the time is up the city opens with its houses, and the small things follow by themselves', async () => {
  const w = street(), c = card(w, (n) => n === 'facade' ? 60 : /flag|boat/.test(n) ? 400 : 1), p = preparing({ ...w, ...c }); await p.first(() => true, () => true);
  assert.deepEqual(seen(w), ['facade', 'ground', 'kitsite']); assert.equal(p.hidden, 2); let stop = false; const rest = p.rest(() => stop); await new Promise((go) => setTimeout(go, 900)); assert.equal(p.hidden, 0); assert.equal(seen(w).length, 5); assert.equal(w.flag.layers.mask, 1); stop = true; await rest;
});
test('a graphics card that never answers holds nobody', async () => { const w = street(), c = card(w, () => Infinity), p = preparing({ ...w, ...c, patience: 50 }); await p.first(() => true, () => true); let stop = false; const rest = p.rest(() => stop); await new Promise((go) => setTimeout(go, 600)); assert.equal(p.hidden, 0); stop = true; await rest; });
test('what comes to stand there while the start waits is prepared as well', async () => { const w = street(), c = card(w), p = preparing({ ...w, ...c }); let ready = false; const first = p.first(() => ready, () => false); await new Promise((go) => setTimeout(go, 200)); const late = w.house.clone(); late.material = named('farb'); late.name = 'farb'; w.scene.add(late); await new Promise((go) => setTimeout(go, 200)); assert.ok(c.asked.includes('farb')); ready = true; await first; });
test('what comes during the ride is never drawn before its program is ready, and what is known already is there at once', async () => {
  const w = street(), c = card(w, (n) => n === 'new house' ? 80 : 1), p = preparing({ ...w, ...c }), wait = (ms) => new Promise((go) => setTimeout(go, ms)), tile = new THREE.Group(), own = (material, name) => Object.assign(new THREE.Mesh(w.house.geometry, material), { name }); await p.first(() => true, () => false);
  let stop = false; const rest = p.rest(() => stop); w.scene.add(tile); await wait(400); tile.add(own(named('kitnew'), 'new house'), own(w.house.material, 'same house'));      // added to a group that was empty when it came
  assert.ok(seen(w).includes('same house')); assert.ok(!seen(w).includes('new house')); await wait(30); assert.ok(c.asked.includes('new house')); assert.ok(!seen(w).includes('new house')); await wait(300); assert.ok(seen(w).includes('new house')); assert.equal(p.hidden, 0); stop = true; await rest;
});
test('of all that waits, what the camera sees comes first', async () => {
  const w = street(), c = card(w, () => 20), p = preparing({ ...w, ...c }); await p.first(() => true, () => false); let stop = false; const rest = p.rest(() => stop); await new Promise((go) => setTimeout(go, 300)); const from = c.asked.length, put = (name, z) => { const m = new THREE.Mesh(w.house.geometry, named(name)); m.position.z = z; m.name = name; m.updateMatrixWorld(); return m; }, g = new THREE.Group();
  g.add(...['a', 'b', 'c', 'd'].map((n, i) => put(n, 50 + i)), put('ahead', -20)); w.scene.add(g); await new Promise((go) => setTimeout(go, 60)); assert.equal(c.asked[from], 'ahead'); stop = true; await rest;
});
test('while nobody rides, one of each kind is drawn unseen, and none of them during the ride', async () => {
  const w = street(), c = card(w), wait = (ms) => new Promise((go) => setTimeout(go, ms)), alone = [], bare = () => { const l = seen(w); if (l.length === 1) alone.push(l[0]); }, p = preparing({ ...w, ...c, bare }); await p.first(() => true, () => false);
  let stop = false, quiet = false; const rest = p.rest(() => stop, () => quiet), add = (name, z) => { const m = new THREE.Mesh(w.house.geometry, named(name)); m.position.z = z; m.name = name; w.scene.add(m); return m; }, gone = add('kitgone', 60); await wait(300); add('kitnew', 50); await wait(300);
  assert.deepEqual(alone, []); gone.removeFromParent(); quiet = true; await wait(900); assert.deepEqual(alone.sort(), ['kitnew', 'kitsite'], 'each once, and not what has left the city'); assert.equal(c.drawn.at(-1) !== undefined && seen(w).length, 6, 'everything is there again'); stop = true; await rest;
});
test('whoever has already tapped gets what stands out of view before the city opens too, but never waits long for it', async () => {
  const w = street(), c = card(w), p = preparing({ ...w, ...c }); await p.first(() => true, () => false, undefined, () => true); assert.ok(c.asked.includes('kitsite')); assert.equal(c.asked.length, 5, 'nothing twice');
  const v = street(), d = card(v, (n) => n === 'kitsite' ? 4000 : 1), t = performance.now(), q = preparing({ ...v, ...d }); await q.first(() => true, () => true, undefined, () => true); assert.ok(performance.now() < t + 3200);
  let stop = false; const rest = q.rest(() => stop); assert.ok(!seen(v).includes('kitsite'), 'it stays hidden until it is ready'); await new Promise((go) => setTimeout(go, 4600)); assert.ok(seen(v).includes('kitsite')); stop = true; await rest;
});
