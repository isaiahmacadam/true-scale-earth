// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The sky with its clouds, painted into a square map of the upper half of the sky. It is painted a small block at a time, so
// it costs little per picture however fine the clouds are. Every material then reads the finished map: the sky itself, haze,
// water, windows. Two finished maps are blended while the next one is painted, so clouds drift without steps.
import * as THREE from 'three';
import { U, SKY, SKY_BLEND } from '../core/shared.js';
import { AIR, DUSK, USED } from './air.js';

// the map without its detail, for haze and for everything that mirrors the sky only roughly: one small picture, read once
const SOFT = /* glsl */`${SKY_BLEND}uniform float uSize, uFrom; void main(){ vec2 u = gl_FragCoord.xy / uSize; vec4 c = vec4(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 q = u + vec2(i, j) * 1.2 / uSize; c += skyAt(q, uFrom) * (i == 0 ? 2. : 1.) * (j == 0 ? 2. : 1.); } gl_FragColor = c / 16.; }`;
const VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', CELLS = 64, RATE = 60;
// Billows that repeat on every side. r: large soft shapes, g and b: finer ones for the edges, a: plain noise.
const BILLOWS = /* glsl */`uniform float uSlice;
vec3 h33(ivec3 p, int k){ p = ((p % k) + k) % k; uvec3 v = uvec3(p) * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v & 0xffffu) / 65535.; }
float cells(vec3 p, int k){ p *= float(k); ivec3 i = ivec3(floor(p)); vec3 f = fract(p); float d = 1.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec3 o = ivec3(x, y, z); vec3 q = vec3(o) + h33(i + o, k) - f; d = min(d, dot(q, q)); } return 1. - sqrt(d); }
float grad(vec3 p, int k){ p *= float(k); ivec3 i = ivec3(floor(p)); vec3 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); float v[8]; for (int n = 0; n < 8; n++) { ivec3 o = ivec3(n & 1, (n >> 1) & 1, n >> 2); v[n] = dot(normalize(h33(i + o, k) * 2. - 1.), f - vec3(o)); } return mix(mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y), mix(mix(v[4], v[5], u.x), mix(v[6], v[7], u.x), u.y), u.z); }
void main(){ vec3 p = vec3(gl_FragCoord.xy / ${CELLS}., uSlice); float n = grad(p, 4) + grad(p, 8) * .5 + grad(p, 16) * .25, w = cells(p, 4) * .62 + cells(p, 8) * .26 + cells(p, 16) * .12;
  gl_FragColor = vec4(clamp((n * .55 + .5) * .5 + w * .62 - .08, 0., 1.), cells(p, 8) * .65 + cells(p, 16) * .35, cells(p, 16) * .6 + cells(p, 32) * .4, n * .6 + .5); }`;

const PAINT = /* glsl */`
precision highp sampler3D;
uniform sampler3D uNoise; uniform vec3 uSun, uLamp, uMoonlight, uWhite; uniform float uCover, uRain, uNight, uWhen, uPower, uSize, uDawn, uLow, uIce; ${AIR} ${SKY}
// how thick the cloud is at p (km), 0 to 1: a field of billows cut off by the cover, flat below and round on top
float cloud(vec3 p, float h, bool fine){
  float field = textureLod(uNoise, vec3(p.xz / 47., .37), 0.).a, cover = mix(uCover * (1.42 - .62 * uCover) + (field - .5) * 1.5 * (1. - uCover * .8), 1.05, uRain * .6);
  float round_ = smoothstep(0., .10, h) * mix(smoothstep(1., .25, h), smoothstep(1., .75, h), smoothstep(.6, 1., uCover)); vec4 a = textureLod(uNoise, p / vec3(7.4, 6., 7.4), 0.); float d = clamp((a.r - (1. - cover)) / max(cover, .05), 0., 1.) * round_;
  if (d <= 0. || !fine) return d; vec4 b = textureLod(uNoise, p / 1.7 + a.g * .10, 0.), c = textureLod(uNoise, p / .47, 0.); float edge = mix(b.g, 1. - b.g, clamp(h * 3., 0., 1.) * .6) * .62 + c.b * .38;
  return clamp((d - edge * .62 * (1. - d * .8)) / (1. - edge * .5 + 1e-3), 0., 1.) * mix(1., .55 + .9 * b.a, uCover);
}
vec3 used(vec3 c){ float m = max(max(c.r, c.g), max(c.b, 1e-6)); return pow(c / m, vec3(${USED})) * m; }      // sunlight on a cloud, see USED in air.js
float hg(float m, float g){ return .0795775 * (1. - g * g) / pow(1. + g * g - 2. * g * m, 1.5); }
void main(){
  vec3 d = skyDirection(gl_FragCoord.xy / uSize), o = vec3(0., EARTH + .02, 0.), left_; d = normalize(vec3(d.x, max(d.y, .0012), d.z));
  vec3 air = airLight(o, d, uSun, 1e6, left_) * uPower; float open_ = 1.;
  // Before the sun comes up, and after it has gone, the light that has come the long way through the low air stands over the place where it
  // is: orange at the horizon, gold above, then a breath of rose. The sums above follow single rays and miss it. More dust, more of it.
  float side = pow(.5 + .5 * dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)), 5.); air = air * mix(vec3(1.), vec3(1., .76, .46), uLow * side * exp(-d.y * 4.5) * min(uDust, 1.25) * .8) + uDawn * side * (vec3(2.9, .74, .02) * exp(-d.y * 15.) * mix(.7, 1.15, uDust * .5) + vec3(.80, .44, .06) * .55 * exp(-d.y * 6.5) + vec3(.40, .22, .20) * .07 * exp(-d.y * 2.4));
  // at night: a faint glow of the air itself, and the city's light on the haze low down
  vec3 dark = uNight * (vec3(.0016, .0026, .0052) + vec3(.0152, .0128, .0108) * exp(-d.y * 5.)), sky = air + dark, wind = vec3(uWhen * .0105, 0., uWhen * .0042);
  float mu = dot(d, uSun); vec3 above = vec3(0., EARTH + 9., 0.), dir = uLamp, sun = used(sunThrough(vec3(0., EARTH + 2., 0.), uSun)) * uPower + uMoonlight, high = used(sunThrough(above, uSun)) * uPower + uMoonlight; mu = dot(d, dir);
  float zenith = max(uSun.y, 0.); vec3 roof = airLight(o, vec3(0., 1., 0.), uSun, 1e6, left_) * uPower * 2.2 + sun * .035 + uNight * vec3(.0022, .003, .005), glowUp = uNight * vec3(.0275, .0225, .0180) * mix(.5, 1., uCover);
  { // thin ice clouds, 9 km up
    float L = exitAt(o, d, EARTH + 9.); vec3 p = (o + d * L + wind * 1.6); vec2 q = vec2(p.x * .9 + p.z * .35, p.z - p.x * .3) / vec2(95., 34.); float w = textureLod(uNoise, vec3(q * .5, .6), 0.).a; q += w * .16; float s = textureLod(uNoise, vec3(q, .2), 0.).a * .55 + textureLod(uNoise, vec3(q * 3.1, .7), 0.).a * .28 + textureLod(uNoise, vec3(q * 9.3, .4), 0.).a * .17;
    float k = smoothstep(.53 - .10 * uLow * uIce * (.35 + .65 * side), .86, s + (textureLod(uNoise, vec3(p.xz / 210., .9), 0.).a - .5) * .5) * .55 * mix(.7, 1.25, uIce) * (1. - uCover * .5) * exp(-L * .0035); vec3 c = high * (1. + 1.6 * smoothstep(.0, .4, uDawn)) * (hg(mu, .75) * .8 + .055) + roof * .42 + glowUp * .12; sky = mix(sky, c, k); open_ *= 1. - k * .8;
  }
  float lo = mix(1.35, .75, uRain), hi = lo + mix(1.15, 1.9, uCover), a = exitAt(o, d, EARTH + lo), b = exitAt(o, d, EARTH + hi); b = min(b, a + 14.);
  if (a < 160.) {
    const int N = 44; float dt = (b - a) / float(N), T = 1., from = a + dt * (.25 + .5 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))))), amount = 0., at = 0.; vec3 c = vec3(0.); float thick = mix(26., 15., uCover);
    float ph = mix(hg(mu, .8) * .55 + hg(mu, -.25) * .6, .09, uCover * .5);
    for (int i = 0; i < N; i++) { float t = from + dt * float(i); vec3 p = o + d * t; float h = (length(p) - EARTH - lo) / (hi - lo); p += wind; float k = cloud(p, h, true); if (k < .004) continue;
      float s = 0., st = .09; vec3 q = p; for (int j = 0; j < 5; j++) { q += dir * st; s += cloud(q, h + dir.y * st * float(j + 1) / (hi - lo), j < 2) * st; st *= 1.75; }
      float tau = s * thick, beer = exp(-tau) * .86 + exp(-tau * .22) * .22 + exp(-tau * .05) * .05, powder = 1. - exp(-k * 9. - s * 14.) * .55, under = exp(-(1. - h) * k * mix(2.2, 3.4, uCover)); float e = 1. - exp(-k * thick * dt);
      vec3 light = sun * (ph * 3.4 * beer * powder + .020 * exp(-tau * .06)) + roof * mix(.22, 1., under) * mix(1., .72, uCover) + sun * .05 * zenith * (1. - h) * (1. - uCover) + glowUp * (1. - h * .8);
      c += T * e * light; at += T * e * t; amount += T * e; T *= 1. - e; if (T < .01) break; }
    if (amount > .001) { float far = at / amount, f = exp(-far * mix(.017, .030, uRain)); vec3 mist = air * mix(1., .9, uCover) + dark; float seen = f; sky = sky * mix(1., T, seen) + mix(vec3(0.), c, seen) ; open_ *= mix(1., T, seen); if (uCover > .5) { float l = dot(c / max(amount, .01), vec3(.3, .5, .2)); sky = mix(sky, mix(sky, vec3(.96, .99, 1.03) * l, smoothstep(.5, 1., uCover) * (1. - f)), amount); } }
  }
  sky *= mix(1., .82, uCover * uCover) * (1. - .28 * uRain) * (1. - .16 * uLow); sky = max(mix(vec3(dot(sky, vec3(.3, .5, .2))), sky, mix(1.16, .95, uNight)), 0.) * uWhite;      // the film curve pales strong colours, blue above all
  gl_FragColor = vec4(min(sky, vec3(60.)), open_);
}`;

export class SkyMap {
  constructor(renderer, size = 1024) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const pass = (f, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: f, uniforms, depthTest: false, depthWrite: false });
    this.noise = new THREE.WebGL3DRenderTarget(CELLS, CELLS, CELLS, { depthBuffer: false }); const t = this.noise.texture; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter;
    const b = pass(BILLOWS, { uSlice: { value: 0 } }); this.quietly(() => { for (let i = 0; i < CELLS; i++) { b.uniforms.uSlice.value = (i + .5) / CELLS; this.go(b, this.noise, i); } }); b.dispose();
    this.own = { uNoise: { value: t }, uWhen: { value: 0 }, uPower: { value: 20 }, uSize: { value: size }, uDust: { value: 1 }, uDawn: { value: 0 }, uLow: { value: 0 }, uIce: { value: .7 }, uSun: { value: new THREE.Vector3() }, uLamp: { value: new THREE.Vector3(0, 1, 0) }, uMoonlight: { value: new THREE.Color(0) }, uWhite: { value: new THREE.Vector3(1, 1, 1) }, uCover: { value: 0 }, uRain: { value: 0 }, uNight: { value: 0 } };
    this.now = { power: 20, dust: 1, dawn: 0, low: 0, ice: .7, lamp: new THREE.Vector3(0, 1, 0), moonlight: new THREE.Color(0), white: new THREE.Vector3(1, 1, 1) };
    this.softs = [0, 1].map(() => new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType, depthBuffer: false })); this.blur = pass(SOFT, { uSky: U.uSky, uSkyMix: U.uSkyMix, uSize: { value: 64 }, uFrom: { value: 4 } }); U.uSkySoft.value = this.softs[0].texture; this.due = 0; this.late = false;
    this.mat = pass(PAINT, this.own); this.resize(size);
  }
  resize(size) {
    if (size === this.size) return; this.maps?.dispose(); this.size = size; this.own.uSize.value = size; this.blur.uniforms.uFrom.value = Math.log2(size / 64);
    // One sampler for both skies, even on wet ground where every texture unit counts. Paint only into the third layer.
    this.maps = new THREE.WebGLArrayRenderTarget(size, size, 3, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.layers = [0, 1, 2]; this.at = -1; this.stale = true;
  }
  quietly(f) { const r = this.r, was = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; f(); r.setRenderTarget(was); r.autoClear = auto; }
  go(mat, target, layer = 0) { this.quad.material = mat; this.r.setRenderTarget(target, layer); this.r.render(this.scene, this.cam); }

  // a map is painted over many pictures, so it keeps the sun and the weather it began with
  begin(t) { const o = this.own, n = this.now; o.uWhen.value = t; const s = o.uSun.value.copy(U.uSun.value), y = Math.sin(DUSK); if (s.y < y) { const k = Math.cos(DUSK) / Math.max(Math.hypot(s.x, s.z), 1e-6); s.set(s.x * k, y, s.z * k); } for (const k of ['uCover', 'uRain', 'uNight']) o[k].value = U[k].value; o.uPower.value = n.power; o.uDust.value = n.dust; o.uDawn.value = n.dawn; o.uLow.value = n.low; o.uIce.value = n.ice; o.uLamp.value.copy(n.lamp); o.uMoonlight.value.copy(n.moonlight); o.uWhite.value.copy(n.white); }

  // everything at once: at the start, or when the hour or the weather jumps
  whole(t) {
    this.begin(t); const m = this.maps; m.scissorTest = false;
    this.quietly(() => { for (let i = 0; i < 2; i++) { m.texture.mipmapsAutoUpdate = i === 1; this.go(this.mat, m, this.layers[i]); } });
    this.at = -1; this.show(1); this.soften(true); this.stale = false; return true;
  }
  show(k) { U.uSky.value = this.maps.texture; U.uSkyMix.value.set(this.layers[0], this.layers[1], k); }
  // The map without its detail is also read where the corners of far trees are placed. Painted in the same picture, a Mac had to finish the whole picture before this one until
  // it could begin with those corners: up to 2 of 12 ms, in every street. So there are two: one is painted while the other, from a moment ago, is read.
  soften(now) { const [read, next] = this.softs; this.quietly(() => this.go(this.blur, now ? read : next)); U.uSkySoft.value = read.texture; if (!now) this.softs = [next, read]; }

  // One block of the next map, `blocks` a side. Says when a map is finished. A block in each picture, but never more than sixty in a second (RATE), and half as many soft maps.
  // While time stands still, a block each time.
  update(t, dt = 0, blocks = 9) {
    if (this.stale) return this.whole(t); this.due = dt ? Math.min(this.due + dt * RATE, 1.5) : 1; const paint = this.due > .98; if (this.late) { this.late = false; this.soften(); } if (!paint) return false;
    this.due = Math.max(this.due - 1, 0); if (this.at < 0) { this.at = 0; this.begin(t); } this.late = this.at % 2 === 0;
    const n = blocks * blocks, w = Math.ceil(this.size / blocks), m = this.maps; m.scissorTest = true; m.scissor.set(this.at % blocks * w, Math.floor(this.at / blocks) * w, w, w); m.texture.mipmapsAutoUpdate = this.at === n - 1; this.quietly(() => this.go(this.mat, m, this.layers[2])); this.at++;
    if (this.at >= n) { this.layers.push(this.layers.shift()); this.at = -1; this.show(0); return true; } this.show(this.at / n); return false;
  }
}
