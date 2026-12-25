// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The paths of light that lamps draw on the water beside them, for street lamps and ships. Loaded after the start.
import * as THREE from 'three';
import { FOG, U, COMMON } from '../core/shared.js';
import { RUFFLE } from './ruffle.js';
import { GLITTER } from './glitter.js';
import { SEA } from './water.js';
import { SHELTERED } from './swell.js';
import { SHORE } from './lamps.js';
import { first } from './small.js';

const FAR = 1100;      // m from a lamp, where the last of its path fades away
const SEEN = 8;      // steps along its path on the water where it is asked whether the lamp can be seen from there

// How far from a lamp the water has to be to see it over the edge of the quay, the wall or the slope in front, in 12 directions: the closer the water
// lies below a wall, the less it sees of the lamps behind. z: height of the lamp, 1e4: it is never seen in that direction.
export function over(ground, sea, x, y, z) {
  return Array.from({ length: 12 }, (_, k) => { const c = Math.cos(k * Math.PI / 6), s = Math.sin(k * Math.PI / 6), b = z - sea; let far = 0; for (let d = 1; d < SHORE * 1.5; d += d < 12 ? 1 : 2) { const h = ground(x + c * d, y + s * d) - sea; if (h > .3) far = Math.max(far, h < b - .1 ? d * b / (b - h) : 1e4); } return Math.min(far, 1e4); });
}

export class Paths {
  constructor(lamps) {
    this.lamps = lamps;
    // A lamp mirrored in rippled water is a long path of glitter towards you. Its piece of water lies around the spot where a flat sea would mirror the
    // lamp, as far as ripples lean, so the shore, boats and quays in front cover it by themselves. Whether that water can see the lamp at all is asked at
    // each of the SEEN steps along the path: over the edge of the quay or slope the lamp stands on (`near`, see over()), and past the buildings of the last 60 m.
    this.quad = new THREE.PlaneGeometry(1, 1, 1, SEEN);
    this.look = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { ...U, uRuffle: SEA.uRuffle, uGone: SEA.uGone, uVeer: SEA.uVeer, uShelter: SEA.uShelter, uShelterAt: SEA.uShelterAt, uSea: { value: lamps.sea + .04 }, uPx: lamps.glow.uniforms.uPx },
      vertexShader: `attribute vec3 at; attribute vec4 near0, near1, near2; varying vec3 vP, vAt; varying float vF; uniform float uSea, uPx, uNight; uniform vec4 uExt; uniform sampler2D uMaps, uTone; ${FOG}
        float house(vec2 p){ vec2 u = (vec2(p.x, -p.y) - uExt.xy) / (uExt.zw - uExt.xy); float h = texture2D(uMaps, u).g * 255.; return h < 2.5 ? 0. : h + texture2D(uTone, u).a * 255.; }
        float nearest(vec2 d){ float a = fract(atan(-d.y, d.x) / 6.2831853 + 1.) * 12.; int i = int(a) % 12, j = (i + 1) % 12; vec4 q[3] = vec4[3](near0, near1, near2); float m = max(q[i / 4][i % 4], 6.) / 8., n = max(q[j / 4][j % 4], 6.) / 8.; return 1. / mix(1. / (m * m), 1. / (n * n), fract(a)); }
        void main(){ vec3 e = cameraPosition; float a = max(e.y - uSea, .1), b = max(at.y - uSea, .1); vec2 to = at.xz - e.xz; float D = length(to); vec2 f = to / max(D, .01); vAt = at; vF = smoothstep(${FAR}., 500., D) * uNight * exp(-fogOn(e, at)); vP = vec3(0.); gl_Position = vec4(2., 2., 2., 1.);
          if (vF < .01) return;
          float lean = .62, m = D * a / (a + b), x0 = m, x1 = m; for (int i = 0; i < 3; i++) { x0 = a / tan(min(atan(b, D - x0) + lean, 1.5)); x1 = D - b / tan(min(atan(a, x1) + lean, 1.5)); }      // where the water would have to lean by half of that to show the lamp
          float x = mix(x0, max(x1, x0), position.y + .5), slope = max((a + b) / max(D, 1.), .03), wide = max(2. * lean * max(a / max(x, .5), slope) * max(x, .5) * max(D - x, .5) / max(D, 1.), x / uPx * 2.);
          vec2 p = e.xz + f * x + vec2(-f.y, f.x) * position.x * wide; vP = vec3(p.x, uSea, p.y);
          vec2 q = e.xz + f * x; float l = max(D - x, .1), part = min(.98, 60. / l), away = nearest((q - at.xz) / l); vF *= smoothstep(away * .94 - .3, away * 1.06 + .3, l); for (int i = 0; i < 12; i++) { float s = 1. - part * (float(i) + 1.) / 12.; vF *= 1. - smoothstep(-.3, .5, house(mix(q, at.xz, s)) - uSea - b * s); }
          gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      fragmentShader: `varying vec3 vP, vAt; varying float vF; ${COMMON} ${SHELTERED} ${RUFFLE} ${GLITTER}
        void main(){ if (vF < .004) discard; vec3 v = normalize(vP - cameraPosition), to = vAt - vP; float l = length(to), dist = length(vP - cameraPosition), w = .22 / l; vec2 p = vP.xz; float room = sheltered(p).y; vec3 q = ruffle(p, 0., .5, room); if (dist < 45.) q += ruffleLayer(p, 2.31, 2.2, 2., .6 * mix(.55, 1., room)) * (1. - smoothstep(12., 45., dist));
          gl_FragColor = vec4(min(glitter(v, to / l, q.xy, q.z + .0005 + w * w, vec3(1., .83, .62) * (8. / l + .75) / l), 1.3) * vF, 1.); }` });
  }
  // the paths of some street lamps
  add(list, group) {
    const { terrain, sea } = this.lamps, at = new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(({ x, y, z }) => [x, z, -y])), 3);
    const m = this.show(group, at, list.map((l) => over((x, y) => terrain.ground(x, y), sea, l.x, l.y, l.z)));
    // from further away than FAR nothing of them shows, so they aren't drawn there at all
    const [x0, x1, z0, z1] = [Math.min(...list.map((l) => l.x)), Math.max(...list.map((l) => l.x)), Math.min(...list.map((l) => -l.y)), Math.max(...list.map((l) => -l.y))], all = m.geometry.index.count;
    m.onBeforeRender = (r, _, { matrixWorld: { elements: e } }, g) => first(g, Math.hypot(Math.max(x0 - e[12], e[12] - x1, 0), Math.max(z0 - e[14], e[14] - z1, 0)) < FAR ? all : 0);
  }
  show(group, at, near) { const m = new THREE.Mesh(this.shape(at, near), this.look); m.frustumCulled = false; this.lamps.show(group, m, 4); return m; }
  // at: where the lamps are. near: for each lamp what over() says, nothing for one with free water all around. Kept as one byte a direction, exact close by and coarse far off
  shape(at, near = []) {
    const g = new THREE.InstancedBufferGeometry(), n = at.count, d = new Uint8Array(n * 12), all = new THREE.InstancedInterleavedBuffer(d, 12); near.forEach((v, i) => d.set(v.map((m) => Math.min(255, Math.round(Math.sqrt(m) * 8))), i * 12));
    g.index = this.quad.index; g.setAttribute('position', this.quad.attributes.position); g.setAttribute('at', at); g.instanceCount = n;
    for (let k = 0; k < 3; k++) g.setAttribute('near' + k, new THREE.InterleavedBufferAttribute(all, 4, k * 4)); return g;
  }
}
