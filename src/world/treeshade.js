// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The shadows of the trees that are not modelled: everything from where the models end to where the city's height map takes over. Without them
// the shadow of a tree appeared when somebody came near it and was gone again a few steps on, for a low sun throws it much further than the model reaches.
// Each is the picture of the tree for the distance (see bake() in trees.js), turned to the sun: six triangles, all of them in one order.
import * as THREE from 'three';
import { U } from '../core/shared.js';
import { first } from './small.js';

const STEP = 12, LONG = 160, MOST = 4000;      // m to go before the list is made anew; m of a shadow that count under a low sun; trees at most, the nearest ones
export const END = .95;      // part of uSunFar at which the city's height map has taken over completely, see LIGHTS in shared.js

// How near does the shadow of a tree at x, y, as tall as h, come to the viewer at the origin? sun: its direction, east, north and up
export function shadowAway(x, y, h, sun) {
  const flat = Math.hypot(sun[0], sun[1]), l = Math.min(LONG, h * flat / Math.max(.02, sun[2])); if (flat < 1e-4 || l < .01) return Math.hypot(x, y);
  const u = -sun[0] / flat, v = -sun[1] / flat, t = Math.min(l, Math.max(0, -(x * u + y * v))); return Math.hypot(x + u * t, y + v * t);
}

export class TreeShade {
  // of: { map, clusters: pictures of all kinds beside each other, columns, year: the GLSL of season(), season: its uniforms, base: where each crown begins, cone, open: which are conifers, and which of these are made of whorls with gaps, below, frame: how the pictures are cut }
  constructor(scene, of) {
    const g = this.g = new THREE.InstancedBufferGeometry(), rows = 5, row = Array.from({ length: rows * 2 }, (_, i) => [i % 2 * 2 - 1, i >> 1]); g.setAttribute('position', new THREE.Float32BufferAttribute(row.flatMap(([x, y]) => [x, y, 0]), 3)); g.setIndex([0, 2, 3].flatMap((i) => [0, 1, 3, 0, 3, 2].map((k) => k + i * 2)));      // the trunk, and above it the crown in two parts. The crown begins lower than the trunk ends, so each has a row of its own there
    const all = g.index.count; this.room = 0; this.make(64);
    this.inner = { value: new THREE.Vector4(0, 0, 0, 0) };      // where the models stood in for the pictures last, and up to how far
    const { below, frame, columns } = of, top = frame - below, kind = (list) => list.map((v, i) => v ? `step(${i - .5}, dim.y) * step(dim.y, ${i + .5}) * ${(+v).toFixed(3)}` : '').filter(Boolean).join(' + ') || '0.';
    this.dark = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...of.season, uTrees: { value: of.map }, uClusters: { value: of.clusters }, uInner: this.inner },
      vertexShader: `attribute vec4 at; attribute vec3 dim; uniform vec4 uInner; varying vec2 vAt, vNow; varying float vThick, vHigh; ${of.year}
        void main(){
          vec3 L = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]), S = normalize(vec3(L.z, 0., -L.x) + vec3(1e-5, 0., 0.)), V = cross(L, S);      // towards the sun, across, and up as the sun sees it
          float base_ = ${kind(of.base)}, cone_ = ${kind(of.cone)}, open_ = ${kind(of.open)}, t = position.y < .5 ? 0. : position.y < 2.5 ? base_ : position.y < 3.5 ? mix(base_, 1., .3) : ${top.toFixed(3)}, wide_ = position.x * dim.x * (position.y > 1.5 && position.y < 2.5 ? 1. - .7 * L.y : 1. + .35 * open_ * L.y); vThick = mix(1., 1.25, open_);
          // a high sun sees the crown from above as well: there it is as deep as it is wide, and round at its lower end. The top of a cone is narrow
          vec3 p = vec3(0., t * at.w, 0.); if (position.y > 1.5) p += V * mix(mix(-.52, -.66, cone_), mix(.52, .12, cone_), clamp((t - base_) / (1. - base_), 0., 1.)) * dim.x * L.y;
          // whorls with gaps look quite different from above, so these conifers have a picture for it: as the sun sees them, laid out like the card for the viewer in trees.js
          vHigh = open_ * smoothstep(.2, .55, L.y); if (open_ > .5) { t = (position.y < .5 ? 0. : position.y < 2.5 ? .5 : position.y < 3.5 ? .75 : 1.) * ${frame} - ${below}; wide_ = position.x * dim.x; p = vec3(0., at.w * ${(frame / 2 - below).toFixed(3)}, 0.) + V * (t - ${(frame / 2 - below).toFixed(3)}) * at.w * length(vec2(length(L.xz), L.y * min(1., 3. * dim.x / at.w))); }
          // it hangs behind the crown, or the tree itself would lie in half its own shadow, yet always above the ground
          p -= L * min(dim.x * 1.15, max(p.y, 0.) * .8 / max(L.y, .05));
          bool away = distance(at.xyz, uInner.xyz) >= uInner.w; gl_Position = away ? projectionMatrix * viewMatrix * vec4(at.xyz + p + S * wide_, 1.) : vec4(2., 2., 2., 1.);
          float x = position.x * .5 + .5; vAt = vec2((floor(dim.y + .5) + mix(x, 1. - x, step(.5, fract(dim.z * 17.3)))) / ${columns}., (t + ${below.toFixed(3)}) / ${frame.toFixed(3)}); vNow = vec2(season(dim.z, 2).x, season(dim.z, 1).w * (1. - season(dim.z, 2).w));
        }`,
      fragmentShader: `uniform sampler2D uTrees, uClusters; varying vec2 vAt, vNow; varying float vThick, vHigh;
        void main(){
          vec2 at_ = vec2(vAt.x, vAt.y / 3.); float when = texture2D(uClusters, vAt).a, a = 0.;
          if (vNow.x > .004) a = mix(texture2D(uTrees, at_).a, texture2D(uTrees, at_ + vec2(0., 2. / 3.)).a, vHigh) * clamp(vNow.x * 1.5 - .5 * when, 0., 1.);
          if (vNow.y > .005) a = max(a, texture2D(uTrees, at_ + vec2(0., 2. / 3.)).a * step(when, vNow.y));
          if (vNow.x < .995) a = max(a, texture2D(uTrees, at_ + vec2(0., 1. / 3.)).a * .9);
          if (a * vThick < .5) discard; gl_FragColor = vec4(1.);
        }` });
    const m = this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.name = 'shadow'; m.castShadow = true; m.frustumCulled = false; m.visible = false; m.customDepthMaterial = this.dark;
    m.onBeforeRender = () => first(g, 0); m.onAfterRender = m.onBeforeShadow = () => first(g, all); m.userData.still = () => this.times; this.times = 0; scene.add(m); this.at = [1e9, 1e9]; this.version = -1; this.sun = [0, 0, 1];
  }
  make(room) { const list = (k) => new THREE.InstancedBufferAttribute(new Float32Array(room * k), k).setUsage(THREE.DynamicDrawUsage); if (this.room) this.g.dispose(); this.room = room; this.g.setAttribute('at', list(4)); this.g.setAttribute('dim', list(3)); }

  // up to R from x, y, up the models of `trees` throw their own shadows
  update(trees, x, y, up, R) { this.inner.value.set(x, up, -y, R); this.times++; this.look(trees, x, y); }      // also with a new day, when leaves have come or gone
  // which trees throw a shadow that can be seen from x, y. Made anew after a few steps, or when the sun has moved
  look(trees, x, y) {
    const { city } = trees, l = U.uSun.value.y > .02 ? U.uSun.value : U.uMoon.value, sun = l.y > .02 ? [l.x, -l.z, l.y] : [0, 0, 1], far = U.uSunFar.value * END + STEP;
    if (Math.hypot(x - this.at[0], y - this.at[1]) < STEP && this.version === city.version && this.far === far && Math.hypot(...sun.map((v, i) => v - this.sun[i])) < .03) return; this.at = [x, y]; this.version = city.version; this.far = far; this.sun = sun;
    const long = Math.min(LONG, 60 * Math.hypot(sun[0], sun[1]) / sun[2]), list = [];
    for (const t of city.near(x, y, far + long)) for (let i = 0, o = t.trees; i < o.length; i += 6) { if (!trees.every && o[i + 5] & 64) continue; const d = shadowAway(o[i] - x, o[i + 1] - y, o[i + 3], sun); if (d < far) list.push([d, o, i]); }
    if (list.length > MOST) { list.sort((a, b) => a[0] - b[0]); list.length = MOST; } const n = list.length; if (n > this.room) this.make(Math.min(MOST, Math.ceil(n * 1.3)));
    const { at, dim } = this.g.attributes; list.forEach(([, o, i], k) => trees.entry(o, i, at.array, dim.array, k)); for (const a of [at, dim]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } this.g.instanceCount = n; this.m.visible = n > 0; this.times++;
  }
}
