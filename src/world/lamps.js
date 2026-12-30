// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Night light. Every street lamp and lit shop window adds a pool of light to one map of the city, which any material can
// read. Lamps also glow from afar and draw streaks on the water beside them.
import { SHOP } from '../city/shine.js';
import * as THREE from 'three';
import { FOG, U } from '../core/shared.js';
import { LIGHTS } from './props.js';
import { TYPES } from '../city/shopfronts.js';

const DIM = TYPES.indexOf('home');      // from here on in the list of types: doors that throw no light on the sidewalk
export const SHORE = 42;      // how close to the water a lamp must be to mirror in it

const HIGH = 1200;      // m, from where on all lamps are drawn as one
export class Lamps {
  constructor(renderer, scene, man, terrain, CELL = 3) {      // metres, the size of a map cell
    this.r = renderer; this.scene = scene; this.terrain = terrain; this.sea = man.seaLevel; this.list = []; this.bulbs = []; this.halos = []; const [x0, y0, x1, y1] = man.extent;
    this.map = [Math.round((x1 - x0) / CELL), Math.round((y1 - y0) / CELL)]; this.rt = null; this.waits = [];      // the map of light is made at the first dusk, see pour()
    this.cam = new THREE.OrthographicCamera(x0, x1, y1, y0, -1, 1); this.sc = new THREE.Scene();
    this.pool = new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, transparent: true,
      vertexShader: 'attribute vec4 lamp; varying vec4 vL; void main(){ vL = lamp; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0., 1.); gl_PointSize = lamp.x * 2. / ' + CELL.toFixed(1) + '; }',
      fragmentShader: `varying vec4 vL;      // reach, height above its ground, height above the sea, strength
        void main(){ vec2 to = vec2(.5 - gl_PointCoord.x, gl_PointCoord.y - .5) * 2. * vL.x; float d = length(to), h = max(vL.y, 2.8), w = max(1. - pow(d / vL.x, 4.), 0.);
          float e = vL.w * 1.35 * w * w * pow(1. + d * d / (h * h * .62), -1.5);      // bright below the lamp and dark between two of them
          gl_FragColor = e * vec4(1., vL.z, to); }` });
    this.glow = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { ...U, uPx: { value: 1 } },
      vertexShader: FOG + 'uniform float uPx, uRain; attribute float red; varying float vF, vR; void main(){ vR = red; vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float d = -p.z, t = fogOn(cameraPosition, position), near_ = min(fogAt(position.y) * 1300., 3.5), s = uPx * (1.5 + uRain * 1.3 + near_) / d; gl_PointSize = clamp(s, 1.6, 120. + 100. * min(near_, 1.)); vF = exp(-t * .75) * (1. + near_ * .1) * smoothstep(3., 14., d) * clamp(s / 1.6, red > .5 ? .75 : .12, 1.); if (red > .5) gl_PointSize = clamp(s * 1.4, 3.2, 22.); }',
      fragmentShader: 'uniform float uNight; varying float vF, vR; void main(){ float d = length(gl_PointCoord - .5) * 2., k = pow(max(1. - d, 0.), 2.6); gl_FragColor = vec4(mix(vec3(1., .85, .64) * .75, vec3(1.6, .05, .03), vR) * k * vF * uNight, 1.); }' });
    this.paths = import('./lamp-paths.js').then(({ Paths }) => new Paths(this)).catch((e) => { console.error('lamp paths', e); return { add() {}, show() {} }; });      // the paths of light on the water, not needed for the start
  }

  wet(x, y) { return this.terrain.ground(x, y) < this.sea + .25; }
  byWater(x, y) { for (let a = 0; a < 8; a++) for (const r of [SHORE / 3, SHORE]) if (this.wet(x + Math.cos(a * Math.PI / 4) * r, y + Math.sin(a * Math.PI / 4) * r)) return true; return false; }

  addTile(t) {
    const list = []; for (let i = 0, o = t.objs; i < o.length; i += 5) { const l = LIGHTS[o[i + 4]]; if (l) list.push({ x: o[i] + Math.cos(o[i + 3]) * l[0], y: o[i + 1] + Math.sin(o[i + 3]) * l[0], z: o[i + 2] + l[1], h: l[1], reach: l[2], power: 1, glow: true }); }
    const { group, ref } = t;
    this.shops(t, list); this.add(list, group, this.tall(t), ref);
    // City.drop disposes the geometry. Release its lists too, including work waiting for dusk.
    group.addEventListener('removed', () => {
      this.bulbs = this.bulbs.filter(([g]) => g !== group);
      this.list = this.list.filter(m => m.parent !== group);
      this.halos = this.halos.filter(m => m.parent !== group); this.gathered = null;
      this.waits = this.waits.filter(w => w.ref !== ref);
    });
  }
  // where the red lamps for aircraft stand: at two corners of the highest part of every tall building, see tipsOf() in box.js
  tall({ boxes, at: [X, Y] }) {
    const tops = [], t = boxes?.tips ?? []; for (let i = 0; i < t.length; i += 2) tops.push([...t[i], t[i + 1]]);
    return tops.sort((p, q) => q[4] - p[4]).filter((p, i, all) => all.slice(0, i).every((q) => Math.hypot(p[0] + p[2] - q[0] - q[2], p[1] + p[3] - q[1] - q[3]) > 60))
      .flatMap(([a, b, c, d, z]) => [X + a, z + 1.8, -Y - b, X + c, z + 1.8, -Y - d]);
  }
  // lights of a tile or a landmark: { x, y, z: height of the light, h: that height above its ground, reach, power, glow: seen from afar }
  add(list, group, red = [], ref) {
    if (!list.length && !red.length) return; const seen = list.filter((l) => l.glow), at = (l) => l.flatMap(({ x, y, z }) => [x, z, -y]), shore = seen.filter((l) => this.byWater(l.x, l.y));
    // The city-wide light map survives a tile leaving and coming back. Only the visible bulbs and reflections need rebuilding.
    if (list.length && !ref?.lit) this.waits.push({ ref, points: new Float32Array(list.flatMap((l) => [l.x, l.y, l.reach, l.h, l.z, l.power])) });
    if (seen.length) this.bulbs.push([group, at(seen)]);
    if (seen.length || red.length) { const h = new THREE.BufferGeometry(), p = [...at(seen), ...red]; h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('red', new THREE.Float32BufferAttribute(Array.from({ length: p.length / 3 }, (_, i) => +(i >= seen.length)), 1)); this.halos.push(this.show(group, new THREE.Points(h, this.glow))); }
    if (shore.length) this.paths.then((p) => { if (!ref || group.parent) p.add(shore, group); });
  }
  // Before each picture. By day nothing reads the map of light, and it takes 54 MB of the graphics card: nearly every visit begins by day. So the lamps wait in a list until dusk
  // and then go onto it all at once, later ones as they come.
  pour() {
    if (!(U.uNight.value > 0) || !this.waits.length) return; const r = this.r, old = r.getRenderTarget(), ac = r.autoClear;
    if (!this.rt) {      // For each spot: the light that falls on it, and weighted by that light the height of its lamps and the way to them.
      this.rt = new THREE.WebGLRenderTarget(...this.map, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.uLamps.value = this.rt.texture;
      const was = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(); r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(); r.setClearColor(was, al);
    }
    const all = this.waits.splice(0), n = all.reduce((a, l) => a + l.points.length, 0) / 6, at = new Float32Array(n * 3), lamp = new Float32Array(n * 4); let k = 0;
    for (const { ref, points: l } of all) {
      if (ref) ref.lit = true;
      for (let i = 0; i < l.length; i += 6, k++) { at.set([l[i], l[i + 1]], k * 3); lamp.set(l.subarray(i + 2, i + 6), k * 4); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('lamp', new THREE.BufferAttribute(lamp, 4)); this.sc.clear(); const p = new THREE.Points(g, this.pool); p.frustumCulled = false; this.sc.add(p);
    r.autoClear = false; r.setRenderTarget(this.rt); r.render(this.sc, this.cam); r.setRenderTarget(old); r.autoClear = ac; this.sc.clear(); g.dispose();
  }
  show(group, m, order = 5) { m.renderOrder = order; m.visible = U.uNight.value > .05; group.add(m); this.list.push(m); return m; }

  // lit shop windows shine on the sidewalk: a few soft lights along every shop front
  shops(t, list) {
    for (const { x, y, t: [tx, ty], o: [ox, oy], W, z, type } of t.shops ?? []) if (!(type >= DIM)) for (let n = Math.max(1, Math.round(W / SHOP.every)), k = 0; k < n; k++) { const f = ((k + .5) / n - .5) * W; list.push({ x: x + tx * f + ox * SHOP.out, y: y + ty * f + oy * SHOP.out, z: z + SHOP.height, h: SHOP.height, reach: SHOP.reach, power: SHOP.power, glow: false }); }
    const [X, Y] = t.at, l = t.shine ?? []; for (let i = 0; i < l.length; i += 3) list.push({ x: X + l[i], y: Y + l[i + 1], z: l[i + 2] + SHOP.height, h: SHOP.height, reach: SHOP.reach, power: SHOP.power, glow: false });
  }
  update(px) {
    this.glow.uniforms.uPx.value = px; const on = U.uNight.value > .05, high = on && U.uEye.value.y > HIGH; for (const m of this.list) m.visible = on;
    if (high) { this.gather(); for (const m of this.halos) m.visible = false; } if (this.all) this.all.visible = high;
  }
  // From high up the lamps of the whole city are in sight, a drawing for every tile. There all of them together are one: the same points in the same places.
  gather() {
    const { halos } = this, there = (m) => { for (m = m.parent; m && m.visible; m = m.parent) if (m === this.scene) return true; return false; }; let now = 0; for (let i = 0; i < halos.length; i++) if (there(halos[i])) now = Math.imul(now, 31) + i + 1 | 0; if (now === this.gathered) return; this.gathered = now;
    const from = halos.filter(there).map((m) => m.geometry.attributes), g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['red', 1]]) { const to = new Float32Array(from.reduce((s, a) => s + a[k].array.length, 0)); let o = 0; for (const a of from) { to.set(a[k].array, o); o += a[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(to, n)); }
    if (this.all) { this.all.geometry.dispose(); this.all.geometry = g; } else { this.all = new THREE.Points(g, this.glow); this.all.renderOrder = 5; this.all.frustumCulled = false; this.scene.add(this.all); }
  }
}
