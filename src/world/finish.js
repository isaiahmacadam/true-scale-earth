// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The last touch on every picture. The city is drawn into a buffer first; from its depth this file works out what the light
// in the city can't know by itself: the soft shade where things meet or stand close together, and the shafts of low sun in the
// air between towers and trees. Then the glow around bright lights and a light grade of the colours. Where the city is drawn with fewer
// dots than the screen has, the picture is then enlarged along its edges, not across them. Phones do without this file and draw straight
// to the screen.
import * as THREE from 'three';
import { U, COMMON } from '../core/shared.js';

// what each graphics setting gets. shade: samples for the soft shade, air: steps through the air, glow: sizes of glow around lights, grow: fill every dot of the screen
export const TOUCH = { low: { shade: 0, air: 0, glow: 0, grow: true }, medium: { shade: 10, air: 0, glow: 2, grow: true }, high: { shade: 14, air: 8, glow: 3, grow: true }, ultra: { shade: 30, air: 24, glow: 4, grow: true } };

const VERT = 'out vec2 v; void main(){ v = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
export const DEPTH = `uniform sampler2D tDepth; uniform vec4 uLens; uniform vec2 uZ;
// metres from the eye, straight ahead; huge where there is only sky
float far_(float d){ return uLens.w / max(d * uZ.x + uZ.y + uLens.z, 1e-7); }
vec3 spot(vec2 u, float l){ return vec3((u * 2. - 1.) * uLens.xy * l, -l); }`;

// half size. red: how open a spot is, green: sunlight in the air on the way there, blue: how far away it is
const SHADE = `${COMMON}\n${DEPTH}
in vec2 v; layout(location = 0) out vec4 o; uniform vec2 uSize; uniform mat4 uTurn;
float at(ivec2 i){ return far_(texelFetch(tDepth, clamp(i, ivec2(0), ivec2(uSize) - 1), 0).r); }
bool thin(float l, float a, float a2, float b, float b2){ float m = (a + b) * .5, off = abs(l - m); return off > l * 1e-4 && off < .4 && max(abs(2. * a - a2 - m), abs(2. * b - b2 - m)) < off * .8; }
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy) * 2; float l = at(i); vec2 u = (vec2(i) + .5) / uSize; vec3 p = spot(u, l); ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
  float turn = float((cell.x * 5 + cell.y * 11 + ((cell.x ^ cell.y) & 1) * 6) & 15) / 16., open_ = 1.;      // sixteen neighbours look in different directions and are averaged afterwards
  if (l < 1500.) {
    float a = at(i + ivec2(1, 0)), b = at(i - ivec2(1, 0)), c = at(i + ivec2(0, 1)), d = at(i - ivec2(0, 1)); vec2 e = 1. / uSize;
    float a2 = at(i + ivec2(2, 0)), b2 = at(i - ivec2(2, 0)), c2 = at(i + ivec2(0, 2)), d2 = at(i - ivec2(0, 2));
    vec3 x = abs(2. * a - a2 - l) < abs(2. * b - b2 - l) ? spot(u + vec2(e.x, 0.), a) - p : p - spot(u - vec2(e.x, 0.), b);
    vec3 y = abs(2. * c - c2 - l) < abs(2. * d - d2 - l) ? spot(u + vec2(0., e.y), c) - p : p - spot(u - vec2(0., e.y), d);
    // a joint between two stones as thin as one pixel: what lies on both its sides is one surface, and the joint belongs to it
    if (thin(l, a, a2, b, b2)) { x = (spot(u + vec2(e.x, 0.), a) - spot(u - vec2(e.x, 0.), b)) * .5; p = (spot(u + vec2(e.x, 0.), a) + spot(u - vec2(e.x, 0.), b)) * .5; }
    if (thin(l, c, c2, d, d2)) { y = (spot(u + vec2(0., e.y), c) - spot(u - vec2(0., e.y), d)) * .5; p = (spot(u + vec2(0., e.y), c) + spot(u - vec2(0., e.y), d)) * .5; }
    vec3 n = normalize(cross(x, y)); float R = 1.4 + l * .026, px = min(R / l / uLens.y * uSize.y * .5, uSize.y * .16), sum = 0.;
    if (px > 2.) {
      for (int k = 0; k < SAMPLES; k++) {
        float f = (float(k) + .5 + turn * .8) / float(SAMPLES), r = f * f * px + 1., g = (float(k) * 2.399963 + turn * 6.2831853); ivec2 j = i + ivec2(vec2(cos(g), sin(g)) * r); vec3 q = spot((vec2(j) + .5) / uSize, at(j)) - p;
        float w = dot(q, q), in_ = max(1. - w / (R * R), 0.); sum += in_ * max(dot(q, n) - .012 - l * .0015, 0.) / (w + .004 * R) * sqrt(max(w, 1e-6)) ;
      }
      open_ = 1. - sum / float(SAMPLES) * 2.3; open_ = mix(max(open_, 0.), 1., 1. - exp(-l * (uHaze * 14. + fogAt(cameraPosition.y) * 1.6))); open_ = mix(1., open_, smoothstep(2., 5., px));
    }
  }
  float air_ = 0.;
  #if STEPS > 0
  if (uSun.y > -.03 && uSun.y < .36 && uCover < .97) { // a low sun lights the air too, except where a tower or a tree keeps it off
    vec3 d = mat3(uTurn) * spot(u, 1.); float s = length(d); d /= s; float end = min(l * s, 1100.), to = max(dot(d, uSun), 0.), was = 0.;
    for (int k = 0; k < STEPS; k++) { float f = (float(k) + turn) / float(STEPS), t = end * f * f, w = exp(-t * .0016); air_ += cityShadow(cameraPosition + d * t) * w * (end * 2. * f / float(STEPS)); }
    air_ *= .0016 * (.05 + .30 * pow(to, 6.) + .65 * pow(to, 40.)) * (1. - smoothstep(.06, .36, uSun.y)) * (1. - uCover);
  }
  #endif
  o = vec4(open_, air_, min(l, 6e4), 1.);
}`;
const SMOOTH = `in vec2 v; layout(location = 0) out vec4 o; uniform sampler2D tIn;
void main(){ ivec2 i = ivec2(gl_FragCoord.xy), m = textureSize(tIn, 0) - 1; vec4 c = texelFetch(tIn, i, 0); vec3 s = vec3(0.);
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texelFetch(tIn, clamp(i + ivec2(x, y), ivec2(0), m), 0); float w = max(1. - abs(q.b - c.b) / (c.b * .04 + .05), .0); s += vec3(q.r * w, q.g, w); }
  o = vec4(s.z > 0. ? s.r / s.z : c.r, s.g / 16., c.b, 1.); }`;
// the glow: only what is close to white, made small step by step and then put back together
const SMALL = `in vec2 v; layout(location = 0) out vec4 o; uniform sampler2D tIn; uniform float uFrom;
void main(){ vec2 e = 1. / vec2(textureSize(tIn, 0)); vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 q = texture(tIn, v + vec2(x, y) * e * 1.4).rgb; if (uFrom > 0.) { float l = max(q.r, max(q.g, q.b)); q = pow(q, vec3(2.2)) * smoothstep(uFrom, 1., l); } c += q * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); } o = vec4(c / 16., 1.); }`;
const LARGE = `in vec2 v; layout(location = 0) out vec4 o; uniform sampler2D tIn, tBase; void main(){ vec2 e = 1. / vec2(textureSize(tIn, 0)); vec3 c = vec3(0.); for (int k = 0; k < 4; k++) c += texture(tIn, v + (vec2(k & 1, k >> 1) - .5) * e * 1.5).rgb; o = vec4(texture(tBase, v).rgb + c * .25 * .85, 1.); }`;
const GRAIN = 'float grain_(){ return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.; }';      // too fine to see, against steps in the sky
const LAST = `${DEPTH}${GRAIN}
in vec2 v; layout(location = 0) out vec4 o; uniform sampler2D tColour, tSoft, tGlow; uniform vec3 uSunCol, uSun; uniform float uNight, uCover, uGlowing, uTime, uCrisp;
void main(){
  ivec2 i = ivec2(gl_FragCoord.xy); vec3 c = texelFetch(tColour, i, 0).rgb;
  if (uCrisp > 0.) { // before it is enlarged: a little more contrast to the four neighbours, never beyond what they and the dot itself hold
    ivec2 m = textureSize(tColour, 0) - 1; vec3 a = texelFetch(tColour, min(i + ivec2(1, 0), m), 0).rgb, b = texelFetch(tColour, max(i - ivec2(1, 0), ivec2(0)), 0).rgb, e = texelFetch(tColour, min(i + ivec2(0, 1), m), 0).rgb, f = texelFetch(tColour, max(i - ivec2(0, 1), ivec2(0)), 0).rgb;
    vec3 lo = min(min(a, b), min(e, f)), hi = max(max(a, b), max(e, f)), k = max(-lo / (4. * hi + 1e-3), (hi - 1.) / (4. - 4. * lo + 1e-3)); float w = max(-.1875, min(max(k.r, max(k.g, k.b)), 0.)) * uCrisp; c = (c + (a + b + e + f) * w) / (1. + 4. * w);
  }
  float l = min(far_(texelFetch(tDepth, i, 0).r), 6e4);
  // the soft shade was worked out at half the size: take it from the neighbours that lie equally far away, so that it keeps to edges
  vec2 h = vec2(textureSize(tSoft, 0)), q = v * h - .5, f = fract(q); ivec2 b = ivec2(floor(q)); vec2 s = vec2(0.); float all = 0.;
  for (int k = 0; k < 4; k++) { ivec2 d = ivec2(k & 1, k >> 1); vec3 t = texelFetch(tSoft, clamp(b + d, ivec2(0), ivec2(h) - 1), 0).rgb; float w = (d.x == 1 ? f.x : 1. - f.x) * (d.y == 1 ? f.y : 1. - f.y) + .02; w /= abs(t.b - l) / (l * .01 + .01) + .06; s += t.rg * w; all += w; }
  s /= all; float light = dot(c, vec3(.3, .55, .15));
  // it is shade from the sky: strong where only the sky lights a spot, weak where the sun does; and what is dark is a little warmer, from the light the walls throw at each other
  float open_ = mix(s.x, 1., smoothstep(.45, .95, light) * .55); c *= mix(vec3(open_), vec3(1.), vec3(.10, .05, .02) * (1. - open_));
  vec3 sun = uSunCol / max(max(uSunCol.r, uSunCol.g), .2); c = 1. - (1. - c) * (1. - min(sun * s.y, .85));
  if (uGlowing > 0.) c = 1. - (1. - c) * (1. - min(pow(texture(tGlow, v).rgb, vec3(1. / 1.8)) * uGlowing, .9));
  // grade: a little more depth in the dark, more of it and fuller colours on a clear day, warm lights and cool shade when the sun is low
  float low = smoothstep(.45, .05, uSun.y) * smoothstep(-.06, .03, uSun.y), y = dot(c, vec3(.3, .55, .15)); float rich = smoothstep(-.06, .06, uSun.y) * (1. - smoothstep(.5, .95, uCover)); c = mix(c, c * c * (3. - 2. * c), .16 + .36 * rich); c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1. + .10 * rich), 0.); c *= mix(vec3(1.), mix(vec3(.95, .985, 1.07), vec3(1.045, 1.0, .93), smoothstep(.12, .62, y)), low * .35);
  vec2 e = v - .5; c *= 1. - dot(e, e) * .16; if (uCrisp == 0.) c += grain_();
  o = vec4(c, 1.);
}`;

// Enlarges the picture. Around each dot the way of the edge there is found from the light and dark next to it, and twelve dots are mixed with
// weights that reach far along that edge and hardly across it: a roof line stays a line instead of a soft staircase. The way of weighing is
// that of AMD's FidelityFX Super Resolution 1 (see CREDITS.md), the code is our own. It runs for every dot of the screen, millions of them, so it is written out
// without lists and loops, which a graphics card is slow with: a fifth of the time. Where the four nearest dots are the same, the answer is known without the other eight.
const AROUND = [[0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]], dot_ = ([x, y]) => `c${(y + 1) * 4 + x + 1}`, near_ = ([x, y]) => x >= 0 && x < 2 && y >= 0 && y < 2;
const fetch_ = (list) => list.map((d) => `vec3 ${dot_(d)} = at(b + ivec2(${d}), m);`).join(' ');
const GROW = `${GRAIN}in vec2 v; layout(location = 0) out vec4 o; uniform sampler2D tIn;
vec3 at(ivec2 i, ivec2 m){ return texelFetch(tIn, clamp(i, ivec2(0), m), 0).rgb; }
void lean(float w, vec3 above, vec3 left, vec3 c, vec3 right, vec3 below, inout vec2 way, inout float edge){ vec3 k = vec3(.5, 1., .5); float u = dot(above, k), l = dot(left, k), h = dot(c, k), r = dot(right, k), d = dot(below, k); vec2 g = vec2(r - l, d - u), e = min(abs(g) / max(vec2(max(abs(r - h), abs(h - l)), max(abs(d - h), abs(h - u))), 1e-4), 1.); way += g * w; edge += dot(e, e) * w; }
void mix_(vec2 d, vec3 c, vec2 way, vec2 far, float lobe, inout vec3 s, inout float all){ d = vec2(dot(d, way), dot(d, vec2(-way.y, way.x))) * far; float r = min(dot(d, d), 1. / lobe), a = .4 * r - 1., z = lobe * r - 1., w = (1.5625 * a * a - .5625) * z * z; s += c * w; all += w; }
void main(){
  ivec2 m = textureSize(tIn, 0) - 1; vec2 p = v * vec2(m + 1) - .5, f = fract(p), way = vec2(0.); ivec2 b = ivec2(floor(p)); float edge = 0., sum = 0.; vec3 s = vec3(0.);
  ${fetch_(AROUND.filter(near_))} vec3 lo = min(min(c5, c6), min(c9, c10)), hi = max(max(c5, c6), max(c9, c10)); if (all(lessThan(hi - lo, vec3(.003)))) { o = vec4(c5 + grain_(), 1.); return; }
  ${fetch_(AROUND.filter((d) => !near_(d)))}
  lean((1. - f.x) * (1. - f.y), c1, c4, c5, c6, c9, way, edge); lean(f.x * (1. - f.y), c2, c5, c6, c7, c10, way, edge); lean((1. - f.x) * f.y, c5, c8, c9, c10, c13, way, edge); lean(f.x * f.y, c6, c9, c10, c11, c14, way, edge);
  way = dot(way, way) < 1e-5 ? vec2(1., 0.) : normalize(way); edge *= .5; edge *= edge; vec2 far = vec2(1. + (1. / max(abs(way.x), abs(way.y)) - 1.) * edge, 1. - .5 * edge); float lobe = .5 - .29 * edge;
  ${AROUND.map((d) => `mix_(vec2(${d}) - f, ${dot_(d)}, way, far, lobe, s, sum);`).join(' ')}
  o = vec4(clamp(s / sum, lo, hi) + grain_(), 1.);
}`;

const COPY = 'layout(location = 0) out vec4 o; uniform sampler2D tColour; void main(){ o = vec4(texelFetch(tColour, ivec2(gl_FragCoord.xy), 0).rgb, 1.); }';

export class Finish {
  constructor(renderer) {
    this.r = renderer; this.level = null; this.size = new THREE.Vector2(); this.cam = new THREE.OrthographicCamera(); this.scene = new THREE.Scene(); this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const own = { tDepth: { value: null }, uLens: { value: new THREE.Vector4() }, uZ: { value: new THREE.Vector2(...(renderer.capabilities.reversedDepthBuffer ? [1, 0] : [2, -1])) }, uSize: { value: new THREE.Vector2() }, uTurn: { value: new THREE.Matrix4() }, tColour: { value: null }, tSoft: { value: null }, tGlow: { value: null }, tIn: { value: null }, tBase: { value: null }, uCrisp: { value: 0 }, uFrom: { value: 0 }, uGlowing: { value: 0 } }; this.u = own;
    this.make = (fragmentShader, defines = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, defines, uniforms: { ...U, ...own }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.smooth = this.make(SMOOTH); this.small = this.make(SMALL); this.large = this.make(LARGE); this.last = this.make(LAST); this.copy = this.make(COPY); this.grow = this.make(GROW); this.share = 1; this.crisp = .3; this.reads = `${DEPTH} uniform sampler2D tColour;`; this.after = null;      // after(camera): once the city is drawn, see past.js
    this.blur = null;      // see blur.js
  }

  // a level of TOUCH
  set(level) { if (level === this.level) return; this.level = level; this.free(); this.shade?.dispose(); this.shade = level.shade ? this.make(SHADE, { SAMPLES: level.shade, STEPS: level.air }) : null; }
  free() { for (const t of this.all || []) t.dispose(); this.all = this.whole = null; }

  fit(w, h) {
    if (this.all && this.w === w && this.h === h) return; this.free(); this.w = w; this.h = h; this.u.uSize.value.set(w, h);
    const target = (w, h, o) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { depthBuffer: false, ...o }), near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType };
    const depthTexture = new THREE.DepthTexture(w, h, THREE.FloatType); this.main = target(w, h, { depthBuffer: true, samples: 4, depthTexture, internalFormat: 'RGBA8', minFilter: THREE.NearestFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.SRGBColorSpace }); this.main.isXRRenderTarget = true;      // three.js then finishes the colours here just as it does for the screen
    this.all = [this.main]; if (!this.level.shade) return;
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2); this.a = target(W, H, near); this.b = target(W, H, near); this.down = []; this.up = []; for (let i = 0; i < this.level.glow; i++) { this.down.push(target(w >> (i + 2), h >> (i + 2), { type: THREE.HalfFloatType })); if (i) this.up.push(target(w >> (i + 1), h >> (i + 1), { type: THREE.HalfFloatType })); }
    this.all = [this.main, this.a, this.b, ...this.down, ...this.up];
  }
  // a picture as large as the city's own, made when it is first needed
  soft() { if (!this.blurred || !this.all.includes(this.blurred)) this.all.push(this.blurred = new THREE.WebGLRenderTarget(this.w, this.h, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); return this.blurred; }
  end(less) {
    this.u.uCrisp.value = less ? this.crisp : 0; if (!less) return this.pass(this.last, null);
    if (!this.whole) this.all.push(this.whole = new THREE.WebGLRenderTarget(this.w, this.h, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.pass(this.last, this.whole); this.pass(this.grow, null, this.whole);
  }
  pass(mat, to, from) { this.quad.material = mat; if (from) { this.u.tIn.value = from.texture; mat.uniformsNeedUpdate = true; } this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }

  // share: how much of the screen's sharpness the city is drawn with, 1 for all of it
  draw(scene, camera) {
    const r = this.r; r.getDrawingBufferSize(this.size); const less = this.share < .98; if (less) this.size.multiplyScalar(this.share).round(); r.tall = this.size.y; this.fit(this.size.x, this.size.y); const u = this.u; r.setRenderTarget(this.main); r.render(scene, camera);
    const P = camera.projectionMatrix.elements; u.uLens.value.set(1 / P[0], 1 / P[5], P[10], P[14]); u.uTurn.value.copy(camera.matrixWorld); this.cam.position.copy(camera.position); this.cam.updateMatrixWorld(); u.tDepth.value = this.main.depthTexture; u.tColour.value = this.main.texture;
    const auto = r.autoClear, shadow = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; this.after?.(camera); let shown = this.main;
    if (this.blur?.moves(camera)) { if (!this.shade && !less) shown = this.blur.draw(null); else u.tColour.value = (shown = this.blur.draw(this.soft())).texture; }      // the blur along the movement, see blur.js
    if (!this.shade) { if (less) this.pass(this.grow, null, shown); else if (shown) this.pass(this.copy, null); r.autoClear = auto; r.shadowMap.autoUpdate = shadow; return; }
    this.pass(this.shade, this.a); this.pass(this.smooth, this.b, this.a); u.tSoft.value = this.b.texture;
    const night = U.uNight.value; u.uGlowing.value = this.down.length ? .16 + .30 * night : 0; u.uFrom.value = .93 - .25 * night; let from = this.main; for (const d of this.down) { this.pass(this.small, d, from); u.uFrom.value = 0; from = d; }
    for (let i = this.up.length - 1; i >= 0; i--) { u.tBase.value = this.down[i].texture; this.pass(this.large, this.up[i], from); from = this.up[i]; } u.tGlow.value = from.texture; if (this.lens?.on) { u.uCrisp.value = 0; this.pass(this.last, this.lens.before(this)); this.lens.after(this); } else this.end(less); r.autoClear = auto; r.shadowMap.autoUpdate = shadow;
  }
}
