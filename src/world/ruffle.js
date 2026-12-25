// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The small waves that the wind draws on the water, too fine for the mesh: ripples of 20 cm up to swells of 50 m, as three
// repeating pictures of their slope. They are worked out beforehand and then only looked up, which is cheaper than adding
// waves up for every pixel, and from afar the lookup blends them the way the eye does. What gets blended away is not lost: it is
// kept as roughness, so distant water glitters broadly instead of sparkling pixel by pixel.
// Working them out takes a Mac about 2 ms, however little water there is. So it happens at most 40 times a second, and in between the
// pictures travel along with their waves. While no water is in sight 4 times are enough.
import * as THREE from 'three';

const TAU = Math.PI * 2, G = 9.81, SIZE = 256, COUNT = 34;
// tile in metres (odd sizes, turned against each other, so that no repetition shows), waves per tile from and to, slope (mean square)
const LAYERS = [[211, 4, 26, .0022, .0], [37.3, 4, 27, .0085, .61], [7.7, 4, 36, .0120, 1.37]];
const OFTEN = 1 / 41, SELDOM = 1 / 4;      // s between two rounds
const random = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// whole waves per tile in both directions (so that the picture repeats), slope, speed; mostly along the wind, spread wider the shorter they are
export function waves([tile, from, to, slope], toward, seed = 7) {
  const r = random(seed), out = [], seen = new Set(); let sum = 0;
  while (out.length < COUNT) {
    const n = from * (to / from) ** ((out.length + r()) / COUNT), a = toward + (r() + r() + r() - 1.5) * (.9 + .9 * n / to), i = Math.round(Math.cos(a) * n), j = Math.round(Math.sin(a) * n), key = `${i},${j}`; if ((!i && !j) || (seen.has(key) && r() < .9)) continue; seen.add(key);
    const k = TAU / tile * Math.hypot(i, j), s = .55 + r() * .9; sum += s * s / 2; out.push({ i, j, s, w: Math.sqrt(G * k + 7.4e-5 * k ** 3), at: r() * TAU });
  }
  for (const w of out) w.s *= Math.sqrt(slope / sum); return out;
}

// How far a picture has to travel in a second (in tiles) to follow its waves as closely as one push for all of them can: long waves run faster than short ones, and the steep ones count most
export function pace(list) {
  let a = 0, b = 0, c = 0, x = 0, y = 0; for (const { i, j, s, w } of list) { const q = s * s; a += q * i * i; b += q * i * j; c += q * j * j; x += q * i * w / TAU; y += q * j * w / TAU; } const d = a * c - b * b; return [(c * x - b * y) / d, (a * y - b * x) / d];
}

const PAINT = /* glsl */`uniform vec4 uWaves[${COUNT}];
void main(){ vec2 u = gl_FragCoord.xy / ${SIZE}. * 6.2831853, g = vec2(0.); for (int n = 0; n < ${COUNT}; n++) { vec4 w = uWaves[n]; float a = dot(w.xy, u) + w.z; g += normalize(w.xy) * w.w * cos(a) * exp(sin(a) - 1.) * 2.155; }      // narrow crests, wide troughs
  gl_FragColor = vec4(g, dot(g, g), 1.); }`;

export class Ruffle {
  constructor(renderer, toward = .1) {
    this.r = renderer; this.layers = LAYERS.map((l, i) => waves(l, -toward - l[4], 7 + i)); this.pace = this.layers.map(pace); this.at = NaN; this.gone = LAYERS.map(() => new THREE.Vector2()); this.rt = new THREE.WebGLArrayRenderTarget(SIZE, SIZE, 3, { type: THREE.HalfFloatType, depthBuffer: false }); const t = this.rt.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.list = Array.from({ length: COUNT }, () => new THREE.Vector4()); this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(); const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: PAINT, uniforms: { uWaves: { value: this.list } }, depthTest: false, depthWrite: false })); m.frustumCulled = false; this.scene.add(m);
  }
  // before the picture itself is drawn. seen: whether there is water in sight
  update(t, seen = true) {
    const old = !(Math.abs(t - this.at) < (seen ? OFTEN : SELDOM)); if (old) this.at = t; this.gone.forEach((g, n) => g.fromArray(this.pace[n]).multiplyScalar(t - this.at)); if (!old) return;
    const r = this.r, was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false;
    this.layers.forEach((l, n) => { l.forEach((w, i) => this.list[i].set(w.i, w.j, (w.at - w.w * t) % TAU, w.s)); this.rt.texture.generateMipmaps = n === 2; r.setRenderTarget(this.rt, n); r.render(this.scene, this.cam); }); r.setRenderTarget(was); r.autoClear = auto;
  }
}

// xy: slope of the water at p, z: how much of it is too fine to see from here (mean square). `long_` fades the longest layer out
// where real waves are drawn, `open_` is 0 to 1 for sheltered to open water. The steepness of the ripples grows with the wind as
// measured from the glitter of the sun (Cox and Munk 1954: mean square slope .003 + .00512 for each m/s), and below 3 m/s the water goes smooth. The pictures are turned
// with the wind, see veer() in swell.js. room is 0 in a small basin and 1 on wide water: waves need a long way over the water to grow, so in a basin only the smallest are left.
// uGone: how far each picture has travelled since it was worked out.
export const RUFFLE = /* glsl */`uniform mediump sampler2DArray uRuffle; uniform vec4 uVeer, uWind; uniform vec2 uGone[${LAYERS.length}];
vec3 ruffleLayer(vec2 p, float tile, float turn, float i, float amount){ mat2 m = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)); vec3 a = texture(uRuffle, vec3(m * p / tile - uGone[int(i)], i)).xyz; return vec3(a.xy * m * amount, max(a.z - dot(a.xy, a.xy), 0.) * amount * amount); }
vec2 downwind(vec2 p){ return vec2(uVeer.x * p.x - uVeer.y * p.y, uVeer.y * p.x + uVeer.x * p.y) + uVeer.zw; }
vec3 ruffle(vec2 p, float long_, float open_, float room){
  float puff = vnoise(p * .0043 + uTime * .012) * .65 + vnoise(p * .017 - uTime * .02) * .35, wind = mix(.45, 1.35, smoothstep(.2, .8, puff)) * mix(.55, 1., open_), still = sqrt((.003 + .00512 * uWind.z) / .0209) * mix(.4, 1., smoothstep(.3, 3., uWind.z)); p = downwind(p);      // gusts darken the water in patches
  wind *= still; float big = long_ * mix(.3, 1.2, open_) * mix(.15, 1., room) * .72 * still;      // the longest twice, at two sizes: alone, its repetition shows from high up
  vec3 q = ruffleLayer(p, ${LAYERS[0][0]}., ${LAYERS[0][4].toFixed(2)}, 0., big) + ruffleLayer(p, 587., .93, 0., big) + ruffleLayer(p, ${LAYERS[1][0]}, ${LAYERS[1][4]}, 1., wind * mix(.18, 1., room)) + ruffleLayer(p, ${LAYERS[2][0]}, ${LAYERS[2][4]}, 2., wind * mix(.5, 1., room)); return vec3(uVeer.x * q.x + uVeer.y * q.y, uVeer.x * q.y - uVeer.y * q.x, q.z);
}
`;
