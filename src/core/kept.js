// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Near shadows are kept from picture to picture. Buildings, lamp posts and parked cars don't move, yet their shadows were drawn anew in every
// picture, a quarter of all that a phone draws. Now they go into a shadow map of their own that is a little wider than needed, and it holds until
// the view leaves it or something in it changes. For each picture it is copied, and only what moves is drawn on top. The sun has two
// maps, one close by and one further off, and each is renewed by itself. What stands still is not a list to keep up by hand: it is
// whatever has not moved for a while.
import * as THREE from 'three';

export const SPARE = 1 / 16;      // how much wider a kept map is on each side, as a part of itself. It gets as many dots more, so a dot stays as large as it was
const QUIET = 20, OLD = 30, DEEP = 40, TURNED = 2e-5;      // pictures without a change before something counts as still, pictures a map is kept at most; metres along the light to spare; how far the sun may move

// Move the old allowance from the receiver to two-sided sheets (world/small.js).
// The receiver keeps one step of the 16-bit depth map to cover rounding.
export function sheetGuard(s, c) { return Math.max(0, -s.bias - 1 / 65535) * (c.far - c.near); }

// Everything a shadow depends on that can change: place, copies, shape, and whether it is there at all. What has a shadow material of its own but doesn't move inside
// its shape says so with `userData.still`, a number that changes with it (world/treeshade.js). A list of things that never move is filled anew
// as you ride, but what comes and goes in it is at its far end: that waits for the next time (`stays`, see Pool in world/scatter.js). A building that changes to its simple shape does so where no shadow of it can be seen (`whole`, see world/packed.js).
const seen = (o) => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true; };
const stamp = (o) => { const g = o.userData.whole || o.geometry, p = g.attributes.position; return [g, ...(o.userData.stays ? [] : [o.instanceMatrix, o.instanceMatrix?.version]), p?.data?.version ?? p?.version, seen(o), o.userData.still?.()]; };
export class Still {
  constructor(o, now) { this.look(o, now); }
  look(o, now) { this.at = Float32Array.from(o.matrixWorld.elements); this.of = stamp(o); this.since = now; }
  same(o) { const e = o.matrixWorld.elements, a = this.at; for (let k = 0; k < 16; k++) if (a[k] !== Math.fround(e[k])) return false; const s = stamp(o); return this.of.every((v, i) => v === s[i]); }
}

// Does the kept map k still cover what the map c of this picture would show? Both look along the light; `room` metres to spare on each side
const right = new THREE.Vector3(), top = new THREE.Vector3(), back = new THREE.Vector3(), way = new THREE.Vector3(), was = new THREE.Vector3();
export function covers(k, c) {
  if (!k || Math.abs(k.wide - (c.right - c.left)) > 1e-3 * k.wide || k.turn.angleTo(c.quaternion) > TURNED) return false;
  c.matrixWorld.extractBasis(right, top, back); way.subVectors(c.position, k.at); return Math.abs(way.dot(right)) <= k.room && Math.abs(way.dot(top)) <= k.room && Math.abs(way.dot(back)) <= DEEP;
}

export class Kept {
  // sun: the SunLight, whose shadow has its last word on the cameras in `updateMatrices`; dots(): how many dots a map has across
  constructor(renderer, scene, sun) {
    this.r = renderer; this.scene = scene; this.sun = sun; this.on = true; this.now = 0; this.drawn = [0, 0]; this.known = new WeakMap(); this.maps = [null, null]; this.still = [[], []]; this.store = null; this.short = new THREE.Object3D(); this.short.layers.mask = 0; const s = this.s = sun.shadow, m = renderer.shadowMap, raw = m.render.bind(m);
    this.fresh = s.updateMatrices.bind(s); this.plain = { getViewportCount: s.getViewportCount, getCamera: s.getCamera, getFrustum: s.getFrustum, getViewport: s.getViewport, updateMatrices: s.updateMatrices };
    m.render = (lights, what, camera) => { if (this.on && lights.length === 1 && lights[0] === sun && what === scene && camera.isPerspectiveCamera && camera.layers.mask === 1 && m.enabled && m.autoUpdate && s.autoUpdate) this.draw(raw, lights, camera); else raw(lights, what, camera); };
  }
  // One number for the depth of a dot is all a shadow map needs: 16 bits, a centimetre and a half, and no colour at all
  make(name) {
    const s = this.s, w = s.mapSize.x * 2, h = s.mapSize.y, t = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }), d = t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedShortType);
    d.name = name; d.format = THREE.DepthFormat; d.compareFunction = this.r.state.buffers.depth.getReversed() ? THREE.GreaterEqualCompare : THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return this.plainly(t);
  }
  // three.js can't make a target without a colour, and nobody looks at this one: 21 MB for the two maps of a computer. So the card gives it back, and is told that only the depth counts
  plainly(t) {
    const { r } = this, gl = r.getContext(), was = r.getRenderTarget();
    this.clearErrors?.(gl);
    r.setRenderTarget(t); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.drawBuffers([gl.NONE]);
    gl.deleteTexture(r.properties.get(t.texture).__webglTexture);
    const failed = this.check && !this.check(gl); r.setRenderTarget(was);
    if (failed) { t.dispose(); return null; }
    return t;
  }
  draw(raw, lights, camera) {
    const { s, r } = this, now = ++this.now; s.camera._reversedDepth = r.state.buffers.depth.getReversed();
    if (!s.map || s.map !== this.live || s.map.width !== s.mapSize.x * 2) {
      s.map?.dispose(); this.store?.dispose(); this.maps = [null, null];
      for (;;) {
        this.live = s.map = this.make('sun'); this.store = this.live && this.make('sun, what stands still');
        if (this.store) break;
        this.live?.dispose(); this.live = s.map = null;
        if (r.getContext().isContextLost() || !this.smaller(s)) return;
      }
    }
    this.fresh(this.sun, camera); const { plain } = this, off = [], hide = (l) => { for (const o of l) if (o.castShadow) { o.castShadow = false; off.push(o); } }, show = () => { for (const o of off) o.castShadow = true; off.length = 0; };
    // renewed at once where the view has left a map or something in it changed; for its age only one in a picture, so that no picture has all the work
    const moved = this.moved(), due = this.maps.map((k, i) => !covers(k, s._cameras[i]) || this.still[i].some((o) => moved.has(o) && !(i && o.userData.still)));      // the pictures of trees change with each few steps, but only close by: the wide map can wait until it is old
    if (!due[0] && !due[1]) { const i = now - this.drawn[0] > now - this.drawn[1] ? 0 : 1; if (now - this.drawn[i] > OLD) due[i] = true; }
    s.updateMatrices = () => {}; const live = s.map, [all, tops] = this.casters(), what = this.kind === r.shadowMap.type ? this.short : this.scene; this.kind = r.shadowMap.type;      // another kind of shadow is news for every surface, so that once three.js goes through all of them
    try {
      for (let i = 0; i < 2; i++) {
        if (!due[i]) { this.back(i); continue; }
        this.widen(i); const l = this.still[i] = all.filter((o) => this.calm(o)), set = new Set(l); hide(all.filter((o) => !set.has(o))); this.only(tops);
        const t = s.map = this.store; t.scissorTest = true; t.scissor.set(i * s.mapSize.x, 0, s.mapSize.x, s.mapSize.y); s.getViewportCount = () => 1; s.getCamera = () => s._cameras[i]; s.getFrustum = () => s._frustums[i]; s.getViewport = () => s._viewports[i];
        s.needsUpdate = true; raw(lights, what, camera); show(); this.drawn[i] = now;      // also with no sun or moon in the sky: a map that was never drawn stops every material that reads it
      }
      s.map = live; s.getViewportCount = plain.getViewportCount; s.getFrustum = plain.getFrustum;
      s.getCamera = (i) => { show(); hide(this.still[i]); this.only(tops); return s._cameras[i]; }; s.getViewport = (i) => { if (!i) this.copy(live); return s._viewports[i]; };      // asked for right after the map was emptied
      s.needsUpdate = true; raw(lights, what, camera);
    } finally { show(); s.map = live; Object.assign(s, plain); }
  }
  copy(to) {
    const { r, store } = this, gl = r.getContext(), of = (t) => r.properties.get(t).__webglFramebuffer; r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, of(store)); gl.blitFramebuffer(0, 0, to.width, to.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, of(to));
  }
  // Whatever throws a shadow now, and of it what doesn't hang on something else that does. three.js would go through all the thousands of things in the city for each map
  // and each picture: it gets only these (`short`), and what hangs on them comes along by itself. First the single things, then those with many copies:
  // both share one material, and with each change from one to the other three.js looks for its program again
  casters() { const all = [], tops = [], go = (o, below) => { if (!o.visible) return; const c = o.castShadow && (o.isMesh || o.isLine || o.isPoints); if (c) { if (o.isMesh) all.push(o); if (!below) tops.push(o); } for (const k of o.children) go(k, below || c); }; go(this.scene, false); return [all, [...tops.filter((o) => !o.isInstancedMesh), ...tops.filter((o) => o.isInstancedMesh)]]; }
  only(tops) { this.short.children = tops.filter((o) => o.castShadow || o.children.length); }
  // people, flags and leaves move inside their shape, which can't be seen from here: they have a shadow material of their own. Who tells its changes needn't be watched for a while first
  calm(o) { const told = !!o.userData.still; if (o.customDepthMaterial && !told) return false; const k = this.known.get(o); if (!k) { this.known.set(o, new Still(o, this.now)); return told; } if (!k.same(o)) { k.look(o, this.now); return told; } return told || this.now - k.since >= QUIET; }
  moved() { const l = new Set(); for (const o of new Set([...this.still[0], ...this.still[1]])) { const k = this.known.get(o); if (!o.castShadow || !k.same(o)) { k.look(o, this.now); l.add(o); } } return l; }
  // the map of this picture, a little wider and on the raster of its own dots, is the one that is kept
  widen(i) {
    const { s } = this, c = s._cameras[i], wide = c.right - c.left, room = wide * SPARE, half = wide / 2 + room, dot = 2 * half / s.mapSize.x; c.matrixWorld.extractBasis(right, top, back); was.copy(c.position);
    const x = was.dot(right), y = was.dot(top); c.position.addScaledVector(right, Math.round(x / dot) * dot - x).addScaledVector(top, Math.round(y / dot) * dot - y).addScaledVector(back, DEEP);
    c.left = c.bottom = -half; c.right = c.top = half; c.far += 2 * DEEP; c.from -= 2 * room; c.to += 2 * room; this.maps[i] = { wide, room: room - dot, at: was.clone(), turn: c.quaternion.clone(), stand: c.position.clone(), half, near: c.near, far: c.far, from: c.from, to: c.to, dot: c.dot }; this.set(i);
  }
  back(i) { const c = this.s._cameras[i], k = this.maps[i]; c.position.copy(k.stand); c.quaternion.copy(k.turn); c.left = c.bottom = -k.half; c.right = c.top = k.half; for (const n of ['near', 'far', 'from', 'to', 'dot']) c[n] = k[n]; this.set(i); }
  set(i) { const { s } = this, c = s._cameras[i]; c.sheetGuard = sheetGuard(s, c); c.updateProjectionMatrix(); c.updateMatrixWorld(); s._updateMatrix(c, s._matrices[i], s._frustums[i], s._viewports[i]); }
}
