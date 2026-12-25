// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A graphics card has to translate the small programs that draw a material before anything is drawn with it, and the picture waits for that.
// The city has more than a hundred of them and a phone needs a good part of a second for a big one, so all of them in one go hold the page
// for half a minute, and with it the bar that shows how far the start is. The first picture needs only a third. Therefore those come
// first, a few at a time with a breath in between, and the rest one by one while the city can already be seen.
import * as THREE from 'three';
const LAYER = 9, MOST = 16, SHORT = 60, LONG = 250;     // kinds drawn at once at most; ms for one lot: below it the next may be larger, above it has to be smaller
const pause = (ms) => new Promise((go) => setTimeout(go, ms)), within = (work, ms) => Promise.race([work, pause(ms)]);

// what makes a program its own: a material with the same sort of shape
const names = (o) => [o.material].flat().map((m) => `${m.uuid} ${!!o.isInstancedMesh} ${o.castShadow} ${Object.keys(o.geometry.attributes).sort()}`), drawn = (o) => o.material && o.geometry && o.geometry.drawRange.count !== 0;

// what makes the card translate anew: things of the same name share their program, however many materials there are
const alike = (o) => [o.material].flat().map((m) => `${Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : m.uuid} ${[!!o.isInstancedMesh, o.castShadow, o.receiveShadow, m.side, m.transparent, m.blending, m.alphaTest > 0]} ${Object.keys(o.geometry.attributes).sort()}`).join();

// one thing for each kind, without the kinds that are `done`. What can't be seen right now comes first, the first picture draws the rest
export function kinds(scene, done = new Set()) {
  const met = new Map(), there = new Set(); scene.traverseVisible((o) => there.add(o));
  scene.traverse((o) => { if (drawn(o)) for (const k of names(o)) if (!done.has(k) && (!met.has(k) || there.has(o) && !there.has(met.get(k)))) met.set(k, o); });
  return [...new Set(met.values())].sort((a, b) => there.has(a) - there.has(b));
}

// only the kinds that this camera sees from where it stands, the one that fills most of the picture first
const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), ball = new THREE.Sphere();
const large = (o, eye) => { const b = o.boundingSphere || o.geometry.boundingSphere; if (!o.frustumCulled || !b || b.radius < 0) return 1; ball.copy(b).applyMatrix4(o.matrixWorld); return Math.min(1, ball.radius / Math.max(ball.radius, ball.center.distanceTo(eye))); };
const eye = new THREE.Vector3(), lookFrom = (camera) => { camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); eye.setFromMatrixPosition(camera.matrixWorld); };
export function inView(scene, camera, done = new Set()) {
  scene.updateMatrixWorld(); lookFrom(camera); const met = new Map();
  scene.traverseVisible((o) => { if (!drawn(o) || !o.layers.test(camera.layers)) return; const open = names(o).filter((k) => !done.has(k)); if (!open.length || (o.frustumCulled && !frustum.intersectsObject(o))) return; const size = large(o, eye); for (const k of open) if (!(met.get(k)?.[1] >= size)) met.set(k, [o, size]); });
  const best = new Map(); for (const [o, size] of met.values()) best.set(o, size); return [...best].sort((x, y) => y[1] - x[1]).map((e) => e[0]);
}

// draws these things and nothing else, and leaves everything as it was. `draw` is the game's own, so that the whole way to the screen is prepared
export function only(list, scene, camera, draw) {
  const back = [], put = (o, k, v) => { const was = o[k]; back.push(() => { o[k] = was; }); o[k] = v; }, layer = (o, f) => { const was = o.layers.mask; back.push(() => { o.layers.mask = was; }); f(o.layers); };
  scene.traverseVisible((o) => { if (o.isLight) layer(o, (l) => l.enable(LAYER)); }); layer(camera, (l) => l.set(LAYER));
  for (const o of list) { layer(o, (l) => l.enable(LAYER)); put(o, 'frustumCulled', false); for (let q = o; q; q = q.parent) if (!q.visible) put(q, 'visible', true); for (let q = o; q; q = q.parent) if (q.isInstancedMesh && !q.count) { put(q, 'count', 1); for (const k of ['onBeforeShadow', 'onAfterShadow']) put(q, k, () => {}); }      // an empty pool of scatter.js would count itself down to none again, and a cover (cover.js) counts what it lies on
    if (o.geometry.isInstancedBufferGeometry && !o.geometry.instanceCount) put(o.geometry, 'instanceCount', 1); }
  try { draw(); } finally { for (const f of back.reverse()) f(); }
}

// Prepares the city in lots. draw() is the game's own, so that the whole way to the screen is prepared with it.
// first(enough, over, said): what the camera sees, also what comes to stand there meanwhile, until enough() says that nothing more is waited for.
// Once over() says that the time is up, the small things that aren't ready stay hidden and the city opens without them. said(share) hears how far it is.
// eager(): 1 once somebody has already tapped, 2 while there is more to come for that. They ride off the moment the city opens, and
// from then on nothing can be drawn unseen. So what is out of view comes before that as well, for EAGER ms at most.
// rest(stop, quiet): what was hidden, which shows as soon as it is ready, then all the others. It goes on for as long as the game does, because pieces of city come in all the time.
// On Apple's cards a translated program is not enough: the first thing drawn with it still holds the picture, for 50 to 400 ms on a fast Mac and longer on a phone.
// So one of each kind is drawn unseen while quiet() says that nobody rides: on the start page, in a pause, under the map.
// bare(): draw() without its choice of what the camera sees, which would leave out what stands behind it.
// One lot gets `patience` ms: a graphics card that never says that it is ready must not hold anybody. Where the browser translates in the background it says so, and gets
// longer: whoever draws with a program that isn't ready stops the whole page until it is, and on Windows a large one can take half a minute.
const SOON = 8000, SAYS = 60000;
const EAGER = globalThis.eager || 2500;                 // ms. tools/check-stalls.mjs gives more: without a graphics card each one takes ten times as long there
const FEW = 3, REST = 100, BRIEF = 20;                  // so many are translated at the same time once the city is open, and ms between two, or while nobody rides
const AHEAD = 12;                                       // before it. A phone that ran out of memory gets fewer, see `ahead`
// What may come a moment after the city has opened, by the name its material gives to its program: things people look at from close by. Everything
// else is waited for, also what nobody has thought of yet: a city without houses is no city.
const LATER = /^(kit|kitboat|kitbike|kitmoving|kitprop|kitcopies|kitship|kitlace|kitdog|kitblock|cloth|flag|mast|wire|people|kitsmall|paint|shops|siteglass0\.3)$/;
export const later = (o) => [o.material].flat().every((m) => LATER.test((m.customProgramCacheKey?.() ?? '').replace(/ firm$/, '')));
export function preparing({ renderer, scene, camera, draw, bare = draw, patience = renderer.extensions?.has?.('KHR_parallel_shader_compile') ? SAYS : SOON, ahead = AHEAD }) {
  const done = new Set(), used = new Set(), gl = renderer.getContext?.(), hidden = new Map(); let count = 0;
  const translate = (list) => within(renderer.compileAsync({ traverse: (f) => list.forEach(f), traverseVisible() {} }, camera, scene), patience).catch((e) => console.error('surfaces', e));
  // the card works on its own time: has it really drawn what it was given?
  const through = async () => { if (!gl?.fenceSync) return; const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), end = performance.now() + Math.min(patience, SOON); gl.flush(); if (!f) return; do await pause(4); while (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() < end && !gl.isContextLost()); gl.deleteSync(f); };
  const mark = (o, l = names(o)) => { for (const k of l) done.add(k); return l; };
  const hide = (kinds) => scene.traverse((o) => { if (!drawn(o) || hidden.has(o)) return; const l = names(o).filter((k) => kinds.has(k)); if (l.length) { hidden.set(o, [new Set(l), o.layers.mask]); o.layers.mask = 0; } });
  const show = (kinds) => { for (const [o, [l, mask]] of hidden) { for (const k of kinds) l.delete(k); if (!l.size) { o.layers.mask = mask; hidden.delete(o); } } };
  return {
    get count() { return count; }, get hidden() { return hidden.size; },
    async first(enough, over, said = () => {}, eager = () => false) {
      const coming = new Set(); let ready = [], wake = () => {}, few = 2, all = 0; const others = () => { const l = new Set(); scene.traverse((o) => { if (drawn(o) && (all || later(o))) for (const k of names(o)) if (!done.has(k)) l.add(k); }); return l; };
      for (;;) {
        const near = inView(scene, camera, done), seen = all ? [...new Set([...near, ...kinds(scene, done)])] : near, small = seen.filter(later), open = [...seen.filter((o) => !small.includes(o)), ...small], left = open.length + coming.size + ready.length;
        if (all && (!left && !(eager() > 1) || performance.now() > all)) { for (const o of [...coming, ...ready]) for (const k of names(o)) done.delete(k); return hide(others()); }
        if (!left) { said(1); if (enough()) { if (!all && !eager()) return; all ||= performance.now() + EAGER; } await pause(50); continue; }
        if (!all && over() && [...open, ...coming, ...ready].every(later)) { if (eager()) all = performance.now() + EAGER; else return hide(new Set([...[...open, ...coming, ...ready].flatMap(names), ...others()])); }      // also what stands beside the picture: the first look around would have to wait for it
        for (const o of open.slice(0, Math.max(0, ahead - coming.size - ready.length))) { mark(o); coming.add(o); translate([o]).then(() => { coming.delete(o); ready.push(o); ready.sort((a, b) => later(a) - later(b)); wake(true); }); }
        if (!ready.length) { await Promise.race([new Promise((go) => { wake = go; }), pause(250)]); continue; }
        const lot = ready.splice(0, few), t = performance.now(); only(lot, scene, camera, all ? bare : draw); for (const o of lot) used.add(alike(o)); await through(); count += lot.length; if (!all) said(count / (count + left - lot.length));
        const ms = performance.now() - t; few = ms > LONG ? Math.max(1, few >> 1) : ms < SHORT ? Math.min(MOST, few * 2) : few;
      }
    },
    async rest(stop = () => false, quiet = () => false) {
      const busy = new Set(), work = new Set(), owed = [], owe = (o, soon) => { const k = alike(o); if (used.has(k)) return; used.add(k); if (soon) owed.unshift(o); else owed.push(o); }, there = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; let wake = () => {}; const woken = () => new Promise((go) => { wake = go; });
      // Whatever comes from now on is looked at as it arrives: if its program isn't ready yet, it stays hidden until it is
      const heard = (e) => arrive(e.child), arrive = (top) => { top.traverse((o) => { if (!o.material) return o.addEventListener('childadded', heard); if (!o.geometry || hidden.has(o)) return; const l = names(o).filter((k) => !done.has(k)); if (l.length) { hidden.set(o, [new Set(l), o.layers.mask || 1]); o.layers.mask = 0; } }); wake(); };
      // what is in view goes first, and of that what fills most of the picture
      const next = () => { if (!hidden.size) return null; lookFrom(camera); let best = null, most = -Infinity; for (const [o, [l]] of hidden) { if (![...l].some((k) => !busy.has(k))) continue; const rank = large(o, eye) + (there(o) ? 4 : 0) + (!o.frustumCulled || frustum.intersectsObject(o) ? 2 : 0); if (rank > most) { most = rank; best = o; } } return best; };
      // several are translated at the same time, but only one a time is put up, because its first picture may take a moment
      const put = async (o) => { const l = [...hidden.get(o)[0]].filter((k) => !busy.has(k)); for (const k of l) busy.add(k); await translate([o]); for (const k of l) { done.add(k); busy.delete(k); } show(l); owe(o, true); count++; await pause(quiet() ? BRIEF : REST); };
      const one = async (o) => { const t = performance.now(); mark(o); await translate([o]); owe(o); count++; await pause(quiet() ? BRIEF : Math.max(REST, (performance.now() - t) * 3)); };
      // the first of its kind, drawn alone and then covered by the whole picture. What has left the city meanwhile is left out
      const unseen = async () => { const o = owed.shift(); let top = o; while (top.parent) top = top.parent; if (top !== scene || !drawn(o)) return; only([o], scene, camera, bare); draw(); await through(); await pause(BRIEF); };
      for (const o of inView(scene, camera, done)) mark(o); arrive(scene);      // what has been drawn already stays
      for (let idle = 0; !stop();) {
        const o = work.size < FEW ? next() : null; if (o) { idle = 0; const p = put(o).finally(() => work.delete(p)); work.add(p); continue; }
        if (owed.length && quiet()) { idle = 0; await unseen(); continue; }
        if (work.size) { await Promise.race([...work, woken()]); continue; }
        const open = idle < 20 ? kinds(scene, done).reverse() : []; if (open.length) { idle = 0; for (const o of open) { if (stop() || hidden.size) break; await one(o); if (owed.length && quiet()) await unseen(); } continue; }      // something that was there before has got another surface
        idle++; await Promise.race([woken(), pause(owed.length ? 500 : 3000)]);
      }
    },
  };
}
