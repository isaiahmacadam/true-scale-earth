// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Night light. Every street lamp and lit shop window adds a pool of light to one map of the city, which any material can
// read. Lamps also glow from afar and draw streaks on the water beside them.
import { SHOP } from '../city/shine.js';
import * as THREE from 'three';
import { U, COMMON } from '../core/shared.js';
import { LIGHTS } from './props.js';
import { TYPES } from '../city/shopfronts.js';

const DIM = TYPES.indexOf('home');      // from here on in the list of types: doors that throw no light on the sidewalk
const SHORE = 42;      // how close to the water a lamp must be to mirror in it

export class Lamps {
  constructor(renderer, scene, man, terrain, CELL = 3) {      // metres, the size of a map cell
    this.r = renderer; this.scene = scene; this.terrain = terrain; this.sea = man.seaLevel; this.list = []; this.bulbs = []; const [x0, y0, x1, y1] = man.extent;
    // For each spot: the light that falls on it, and weighted by that light the height of its lamps and the way to them.
    this.rt = new THREE.WebGLRenderTarget(Math.round((x1 - x0) / CELL), Math.round((y1 - y0) / CELL), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.uLamps.value = this.rt.texture;
    this.cam = new THREE.OrthographicCamera(x0, x1, y1, y0, -1, 1); this.sc = new THREE.Scene();
    this.pool = new THREE.ShaderMaterial({ blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, transparent: true,
      vertexShader: 'attribute vec4 lamp; varying vec4 vL; void main(){ vL = lamp; gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, 0., 1.); gl_PointSize = lamp.x * 2. / ' + CELL.toFixed(1) + '; }',
      fragmentShader: `varying vec4 vL;      // reach, height above its ground, height above the sea, strength
        void main(){ vec2 to = vec2(.5 - gl_PointCoord.x, gl_PointCoord.y - .5) * 2. * vL.x; float d = length(to), h = max(vL.y, 2.8), w = max(1. - pow(d / vL.x, 4.), 0.);
          float e = vL.w * 1.35 * w * w * pow(1. + d * d / (h * h * .62), -1.5);      // bright below the lamp and dark between two of them
          gl_FragColor = e * vec4(1., vL.z, to); }` });
    this.glow = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { ...U, uPx: { value: 1 } },
      vertexShader: 'uniform float uPx, uRain; attribute float red; varying float vF, vR; void main(){ vR = red; vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float d = -p.z, s = uPx * (1.5 + uRain * 1.3) / d; gl_PointSize = clamp(s, 1.6, 120.); vF = smoothstep(3., 14., d) * clamp(s / 1.6, red > .5 ? .75 : .12, 1.); if (red > .5) gl_PointSize = clamp(s * 1.4, 3.2, 22.); }',
      fragmentShader: 'uniform float uNight; varying float vF, vR; void main(){ float d = length(gl_PointCoord - .5) * 2., k = pow(max(1. - d, 0.), 2.6); gl_FragColor = vec4(mix(vec3(1., .85, .64) * .75, vec3(1.6, .05, .03), vR) * k * vF * uNight, 1.); }' });
    // A lamp mirrored in rippled water is a long streak towards you. Each one lies where a flat sea would mirror the lamp, so
    // the shore, boats and quays cover it by themselves.
    this.quad = new THREE.PlaneGeometry(1, 1);
    this.streak = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { ...U, uSea: { value: man.seaLevel + .04 }, uPx: this.glow.uniforms.uPx },
      vertexShader: `attribute vec3 at; varying vec2 vQ; varying float vF; varying vec3 vP; uniform float uSea, uPx;
        void main(){ vec3 e = cameraPosition; float a = max(e.y - uSea, .1), b = max(at.y - uSea, .1); vec2 to = at.xz - e.xz; float D = length(to); vec2 f = to / max(D, .01);
          float m = D * a / (a + b), slope = (a + b) / max(D, 1.), len = min(D * .5, clamp(m * .16 / max(slope, .12), 2., 90.)), px = D / uPx, wide = max(.35 + m * .012, px * 1.1);
          vec2 p = e.xz + f * (m + position.y * len) + vec2(-f.y, f.x) * position.x * wide; vP = vec3(p.x, uSea, p.y); vQ = position.xy * 2.; vF = min(1., (.35 + m * .012) / (px * 1.1)) * smoothstep(1.2, .25, slope) * exp(-D * .0006);
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec2 vQ; varying float vF; varying vec3 vP; ${COMMON}
        void main(){ float l = length(vP - cameraPosition), s = exp(-l * .004); vec2 p = vP.xz;
          float w = vnoise(p * vec2(1.1, 1.1) + vec2(uTime * .9, -uTime * .5)) * .6 + vnoise(p * 2.7 - uTime * 1.1) * .4, gaps = mix(.62, smoothstep(.42, .66, w) * 1.5, s);
          float x = vQ.x + (vnoise(vec2(p.x + p.y, uTime * .8)) - .5) * .8 * s, k = pow(max(1. - x * x, 0.), 2.) * pow(max(1. - vQ.y * vQ.y, 0.), 1.5); gl_FragColor = vec4(vec3(1., .83, .62) * k * gaps * vF * uNight * .55, 1.); }` });
    renderer.setRenderTarget(this.rt); const was = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.clear(); renderer.setClearColor(was, al); renderer.setRenderTarget(null);
  }

  wet(x, y) { return this.terrain.ground(x, y) < this.sea + .25; }
  byWater(x, y) { for (let a = 0; a < 8; a++) for (const r of [SHORE / 3, SHORE]) if (this.wet(x + Math.cos(a * Math.PI / 4) * r, y + Math.sin(a * Math.PI / 4) * r)) return true; return false; }

  addTile(t) {
    const list = []; for (let i = 0, o = t.objs; i < o.length; i += 5) { const l = LIGHTS[o[i + 4]]; if (l) list.push({ x: o[i] + Math.cos(o[i + 3]) * l[0], y: o[i + 1] + Math.sin(o[i + 3]) * l[0], z: o[i + 2] + l[1], h: l[1], reach: l[2], power: 1, glow: true }); }
    this.shops(t, list); this.add(list, t.group, this.tall(t));
  }
  // where the red lamps for aircraft stand: at two corners of the highest part of every tall building, see tipsOf() in box.js
  tall({ boxes, at: [X, Y] }) {
    const tops = [], t = boxes?.tips ?? []; for (let i = 0; i < t.length; i += 2) tops.push([...t[i], t[i + 1]]);
    return tops.sort((p, q) => q[4] - p[4]).filter((p, i, all) => all.slice(0, i).every((q) => Math.hypot(p[0] + p[2] - q[0] - q[2], p[1] + p[3] - q[1] - q[3]) > 60))
      .flatMap(([a, b, c, d, z]) => [X + a, z + 1.8, -Y - b, X + c, z + 1.8, -Y - d]);
  }
  // lights of a tile or a landmark: { x, y, z: height of the light, h: that height above its ground, reach, power, glow: seen from afar }
  add(list, group, red = []) {
    if (!list.length && !red.length) return; const seen = list.filter((l) => l.glow), at = (l) => l.flatMap(({ x, y, z }) => [x, z, -y]), shore = at(seen.filter((l) => this.byWater(l.x, l.y)));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((l) => [l.x, l.y, 0]), 3)); g.setAttribute('lamp', new THREE.Float32BufferAttribute(list.flatMap((l) => [l.reach, l.h, l.z, l.power]), 4)); this.sc.clear(); const p = new THREE.Points(g, this.pool); p.frustumCulled = false; this.sc.add(p);
    const old = this.r.getRenderTarget(), ac = this.r.autoClear; this.r.autoClear = false; this.r.setRenderTarget(this.rt); this.r.render(this.sc, this.cam); this.r.setRenderTarget(old); this.r.autoClear = ac; g.dispose();
    if (seen.length) this.bulbs.push([group, at(seen)]);
    if (seen.length || red.length) { const h = new THREE.BufferGeometry(), p = [...at(seen), ...red]; h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('red', new THREE.Float32BufferAttribute(Array.from({ length: p.length / 3 }, (_, i) => +(i >= seen.length)), 1)); this.show(group, new THREE.Points(h, this.glow)); }
    if (shore.length) { const s = new THREE.InstancedBufferGeometry(); s.index = this.quad.index; s.setAttribute('position', this.quad.attributes.position); s.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(shore), 3)); s.instanceCount = shore.length / 3; const m = new THREE.Mesh(s, this.streak); m.frustumCulled = false; this.show(group, m, 4); }
  }
  show(group, m, order = 5) { m.renderOrder = order; m.visible = U.uNight.value > .05; group.add(m); this.list.push(m); }

  // lit shop windows shine on the sidewalk: a few soft lights along every shop front
  shops(t, list) {
    for (const { x, y, t: [tx, ty], o: [ox, oy], W, z, type } of t.shops ?? []) if (!(type >= DIM)) for (let n = Math.max(1, Math.round(W / SHOP.every)), k = 0; k < n; k++) { const f = ((k + .5) / n - .5) * W; list.push({ x: x + tx * f + ox * SHOP.out, y: y + ty * f + oy * SHOP.out, z: z + SHOP.height, h: SHOP.height, reach: SHOP.reach, power: SHOP.power, glow: false }); }
    const [X, Y] = t.at, l = t.shine ?? []; for (let i = 0; i < l.length; i += 3) list.push({ x: X + l[i], y: Y + l[i + 1], z: l[i + 2] + SHOP.height, h: SHOP.height, reach: SHOP.reach, power: SHOP.power, glow: false });
  }
  update(px) { this.glow.uniforms.uPx.value = px; const on = U.uNight.value > .05; for (const m of this.list) m.visible = on; }
}
