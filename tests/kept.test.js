// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Shadows that are kept: whatever stands still is drawn once, whatever moves in every picture, and a map that no longer fits is drawn anew.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Kept, Still, covers } from '../src/core/kept.js';

const box = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); m.castShadow = true; m.updateMatrixWorld(); return m; };
const light = (wide = 100) => { const c = new THREE.OrthographicCamera(-wide / 2, wide / 2, wide / 2, -wide / 2, 1, 500); c.position.set(0, 300, 0); c.lookAt(0, 0, 0); c.updateMatrixWorld(); return c; };
const map = (c, room = 6) => ({ wide: c.right - c.left, room, at: c.position.clone(), turn: c.quaternion.clone() });

test('a change of place, of copies, of shape or of being there at all is noticed', () => {
  const home = new THREE.Group(), o = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2); home.add(o); home.updateMatrixWorld(true); const s = new Still(o, 0), again = (f) => { assert.ok(s.same(o)); f(); assert.ok(!s.same(o)); s.look(o, 1); };
  again(() => { o.position.x = .3; home.updateMatrixWorld(true); }); again(() => { o.instanceMatrix.needsUpdate = true; }); again(() => { o.geometry.attributes.position.needsUpdate = true; }); again(() => { home.visible = false; }); again(() => { home.visible = true; }); assert.ok(s.same(o));
  o.userData.stays = true; s.look(o, 2); o.instanceMatrix.needsUpdate = true; assert.ok(s.same(o), 'a list of lamp posts that is filled anew'); o.position.y = 1; home.updateMatrixWorld(true); assert.ok(!s.same(o));
});
test('a kept map holds while the view stays inside it, and not once the view, its size or the sun has moved on', () => {
  const c = light(), k = map(c); assert.ok(covers(k, c)); assert.ok(!covers(null, c));
  c.position.x = 5.9; c.updateMatrixWorld(); assert.ok(covers(k, c)); c.position.x = 6.1; c.updateMatrixWorld(); assert.ok(!covers(k, c)); c.position.set(0, 300, 0); c.updateMatrixWorld(); assert.ok(covers(k, c));
  assert.ok(!covers(k, light(110))); c.rotateX(.001); c.updateMatrixWorld(); assert.ok(!covers(k, c));
});
// the maps are drawn by a stand-in that writes down which things would throw a shadow
function city(...things) {
  const sun = { shadow: { mapSize: { x: 64, y: 64 }, camera: {}, autoUpdate: true, map: null, _cameras: [light(20), light(100)], _matrices: [0, 0], _frustums: [0, 0], _viewports: [0, 0], _updateMatrix() {}, updateMatrices() {}, getViewportCount: () => 2, getCamera: () => 0, getFrustum: () => 0, getViewport: () => 0 } }, scene = new THREE.Scene(); scene.add(...things); scene.updateMatrixWorld(true);
  const log = [], s = sun.shadow, r = { getRenderTarget: () => null, setRenderTarget() {}, state: { buffers: { depth: { getReversed: () => false } }, bindFramebuffer() {} }, properties: { get: () => ({}) }, getContext: () => ({ blitFramebuffer() {}, framebufferTexture2D() {}, drawBuffers() {}, deleteTexture() {} }), shadowMap: { enabled: true, autoUpdate: true, render() { if (!s.autoUpdate && !s.needsUpdate) return; s.needsUpdate = false; for (let i = 0; i < s.getViewportCount(); i++) { s.getCamera(i); s.getViewport(i); log.push([s.map.depthTexture.name === 'sun' ? 'live' : 'kept', ...things.filter((o) => o.castShadow).map((o) => things.indexOf(o))].join(' ')); } } } };
  const kept = new Kept(r, scene, sun), eye = new THREE.PerspectiveCamera(); return { kept, s, log, picture() { log.length = 0; scene.updateMatrixWorld(true); s._cameras[0].from = 0; const was = s._cameras.map((c) => c.clone()); r.shadowMap.render([sun], scene, eye); s._cameras.forEach((c, i) => { c.copy(was[i]); c.updateMatrixWorld(); }); return log.join(', '); } };
}
test('what stands still goes into the kept map, what moves is drawn in every picture, and both together are always all', () => {
  const a = box(), b = box(), c = city(a, b); let last = ''; for (let i = 0; i < 90; i++) { b.position.x += .1; last = c.picture(); const live = last.split(', ').filter((l) => l.startsWith('live')); assert.equal(live.length, 2); assert.ok(live.every((l) => l.includes(' 1')), last); if (/kept/.test(last)) assert.ok(!/kept[^,]* 1/.test(last), last); }
  assert.equal(c.kept.still[0].includes(a), true); assert.equal(c.kept.still[1].includes(a), true); while (/kept/.test(last)) last = c.picture(); assert.equal(last, 'live 1, live 1'); assert.ok(a.castShadow && b.castShadow);
  a.position.y = 2; assert.equal(c.picture(), 'kept, kept, live 0 1, live 0 1', 'it moved: its old shadow is gone in the same picture');
});
// The far trees have a shadow material of their own, but they stand still: they say when their list has changed
test('a thing that tells when its shadow changes is kept too, and a change is seen at once where it is close', () => {
  const a = box(), b = box(), c = city(a, b); let n = 0; a.customDepthMaterial = b.customDepthMaterial = new THREE.MeshDepthMaterial(); a.userData.still = () => n; c.picture(); assert.ok(c.kept.still.every((l) => l.includes(a) && !l.includes(b)), 'from its first picture on');
  for (let i = 0; i < 5; i++) assert.doesNotMatch(c.picture(), /kept/); n++; assert.equal((c.picture().match(/kept/g) || []).length, 1); assert.doesNotMatch(c.picture(), /kept/); assert.ok(a.castShadow && b.castShadow);
});
test('no picture draws both maps anew only because they are old', () => { const c = city(box(), box()); for (let i = 0; i < 60; i++) c.picture(); for (let i = 0; i < 100; i++) assert.ok((c.picture().match(/kept/g) || []).length < 2); });
// three.js passes over a shadow map that asks for no picture. With neither sun nor moon in the sky ours only asks while there is no map at all.
test('a new map is drawn once on a rainy night too: one that never was drawn stops every material that reads it', () => {
  const c = city(box()), { s } = c; let lit = false; Object.defineProperty(s, 'autoUpdate', { get: () => lit || !s.map }); assert.equal(c.picture(), 'kept, kept, live 0, live 0'); assert.ok(s.map); assert.equal(c.picture(), '', 'nothing to draw for a shadow that nobody sees');
  lit = true; c.picture(); lit = false; s.mapSize.x = 32; s.map = null; assert.match(c.picture(), /live/, 'the map gets another size at dusk');
});

test('XUltra checks each new shadow target and replaces a failed pair before use', async () => {
  const { experiments } = await import('../src/experimental.js'), { Sky } = await import('../src/world/sky.js');
  for (const [maxTextureSize, fail, dots] of [[16384, 0, 8192], [16384, 1, 4608], [16384, 2, 4608], [8192, 2, 2304]]) {
    const { kept, s, picture } = city(box()), r = kept.r, gl = r.getContext(), e = experiments(false);
    r.capabilities = { maxTextureSize };
    const sky = Object.assign(Object.create(Sky.prototype), { kept, renderer: r, veil: 0 });
    let checks = 0, disposed = 0, target;
    const seen = new Set(), errors = [2, 3];      // unrelated errors from before this allocation
    r.setRenderTarget = t => {
      target = t;
      if (t && !seen.has(t)) {
        assert.deepEqual(errors, []);
        seen.add(t); t.addEventListener('dispose', () => disposed++);
        if (fail === 2 && seen.size === fail) errors.push(3, gl.OUT_OF_MEMORY, 4);
      }
    };
    Object.assign(gl, { NO_ERROR: 0, FRAMEBUFFER_COMPLETE: 1, OUT_OF_MEMORY: 2, isContextLost: () => false,
      checkFramebufferStatus() {
        assert.ok(target && target.width <= maxTextureSize);
        return ++checks === fail && fail === 1 ? 0 : 1;
      },
      getError: () => errors.shift() ?? 0 });
    r.getContext = () => gl;
    const q = e.detail({ quality: 'xultra' }, { reach: 1.5, far: 1e6 });
    e.shadows(sky, q); s.mapSize = new THREE.Vector2(sky.dots(), sky.dots());
    assert.match(picture(), /live/); assert.deepEqual(errors, []);
    assert.equal(checks, fail + 2); assert.equal(disposed, fail);
    assert.equal(s.map.width, 2 * dots); assert.equal(kept.store.height, dots);
    e.shadows(sky, q); assert.equal(sky.dots(), dots);
    picture(); assert.equal(checks, fail + 2, 'no readback on the next picture');
    e.shadows(sky, {}); assert.equal(kept.check, null); assert.equal(kept.smaller, null); assert.equal(kept.clearErrors, null);
    s.mapSize.set(1024, 1024); picture(); assert.equal(checks, fail + 2); assert.equal(disposed, fail + 2);
  }
});

test('the restored level must also find two usable shadow targets or leave shadows off', async () => {
  const { experiments } = await import('../src/experimental.js'), { Sky } = await import('../src/world/sky.js');
  for (const limit of [0, 2304]) {
    const { kept, s, picture } = city(box()), r = kept.r, gl = r.getContext(), e = experiments(false, 8);
    r.capabilities = { maxTextureSize: 16384 };
    const sky = Object.assign(Object.create(Sky.prototype), { kept, renderer: r, veil: 0 });
    let fits = 0, checks = 0, hints = 0;
    Object.assign(gl, { NO_ERROR: 0, FRAMEBUFFER_COMPLETE: 1, getError: () => 0, isContextLost: () => false,
      checkFramebufferStatus() { checks++; return +(s.mapSize.x <= fits); } });
    r.getContext = () => gl;
    const state = { quality: 'xultra', experimental: true };
    const game = { state, ui: { hint() { hints++; } }, set(k, v) { e.change(game, k, v, () => {}, apply); state[k] = v; apply(); } };
    function apply() {
      const q = e.detail(state, { shadow: 4096, reach: 1.5, far: 1e6 });
      sky.sharp = q.shadow; e.shadows(sky, q, game, apply); s.mapSize = new THREE.Vector2(sky.dots(), sky.dots());
    }
    apply(); assert.equal(picture(), ''); await Promise.resolve();
    fits = limit; const frame = picture(); await Promise.resolve();
    assert.equal(hints, 1); assert.equal(state.quality, 'ultra');
    if (limit) {
      assert.match(frame, /live/); assert.equal(s.map.height, limit); assert.equal(kept.store.height, limit);
      const before = checks; picture(); assert.equal(checks, before);
    } else {
      assert.equal(frame, ''); assert.equal(s.map, null); assert.equal(kept.store, null); assert.equal(kept.sun.castShadow, false);
      fits = 8192; game.set('quality', 'xultra'); assert.equal(kept.sun.castShadow, true);
      assert.match(picture(), /live/); assert.equal(s.map.height, fits);
    }
  }
});

test('when no shadow size fits, XUltra restores the preceding choice and photo mode preserves the saved level', async () => {
  const { experiments } = await import('../src/experimental.js'), { Sky } = await import('../src/world/sky.js');
  const levels = ['auto', 'low', 'medium', 'high', 'ultra'];
  for (const previous of [...levels, null, 'photo']) {
    const best = previous === 'photo', level = best ? 'medium' : previous || 'ultra';
    const { kept, s, picture } = city(box()), r = kept.r, gl = r.getContext(), e = experiments(false, 8);
    r.capabilities = { maxTextureSize: 16384 };
    const sky = Object.assign(Object.create(Sky.prototype), { kept, renderer: r, veil: best ? 1 : 0 });
    const state = { experimental: true, quality: previous ? level : 'xultra' }, hints = [], saved = [];
    let fits = false, checks = 0, detail;
    Object.assign(gl, { NO_ERROR: 0, FRAMEBUFFER_COMPLETE: 1, getError: () => 0, isContextLost: () => false,
      checkFramebufferStatus() { checks++; return +fits; } });
    r.getContext = () => gl;
    const buttons = [...levels, 'xultra'].map(v => ({ dataset: { v }, setAttribute(k, value) { this[k] = String(value); } }));
    const game = { sky, state, rider: {}, ui: { hint: t => hints.push(t), p: { querySelector: () => ({ parentElement: { querySelectorAll: () => buttons } }) } },
      set(k, v) { e.change(game, k, v, () => {}, apply); state[k] = v; saved.push(v); apply(); } };
    function apply() {
      detail = e.detail(state, { reach: 1.5, far: 1e6, shadow: 4096 }, best);
      sky.sharp = detail.shadow; e.shadows(sky, detail, game, apply);
      s.mapSize = new THREE.Vector2(sky.dots(), sky.dots());
    }
    if (previous && !best) { game.set('quality', 'xultra'); saved.length = 0; }
    else apply();
    assert.ok(detail.finish);
    assert.equal(picture(), ''); assert.equal(s.map, null); assert.equal(kept.sun.castShadow, false);
    assert.equal(checks, best ? 3 : 5); assert.equal(hints.length, 0);
    await Promise.resolve();
    assert.equal(kept.sun.castShadow, true); assert.equal(detail.finish, undefined);
    assert.deepEqual(saved, best ? [] : [level]); assert.equal(state.quality, level);
    const name = best ? 'Ultra' : level[0].toUpperCase() + level.slice(1);
    assert.deepEqual(hints, [`No room for XUltra shadows. Back to ${name}.`]);
    if (best) assert.equal(detail.factor, 2);
    else assert.deepEqual(buttons.map(b => b['aria-checked']), buttons.map(b => String(b.dataset.v === level)));
    for (const fn of [kept.check, kept.smaller, kept.clearErrors]) assert.equal(typeof fn, 'function');
    fits = true; assert.match(picture(), /live/); assert.equal(checks, best ? 5 : 7, 'both restored targets were checked');
    picture(); assert.equal(checks, best ? 5 : 7, 'no readback between allocations');
    game.set('experimental', false); assert.equal(state.quality, level); assert.equal(state.beforeTrial, undefined);
    game.set('experimental', true);
    game.set('quality', 'xultra');
    assert.ok(detail.finish); assert.equal(kept.sun.castShadow, true); assert.match(picture(), /live/);
  }
});
