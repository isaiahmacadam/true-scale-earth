// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Every surface in the city, drawn by the graphics card when the game starts. There are no picture files: a surface is
// the few lines of code below that say how it is laid, joined and worn. Each one repeats seamlessly.
// To change or add a surface, edit SURFACES. `c` is the colour, `h` the height that makes the relief, both at `uv` 0..1.
import * as THREE from 'three';

const NOISE = /* glsl */`
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
uint cell(ivec2 p, ivec2 k, uint seed){ p = ((p % k) + k) % k; return pcg(uint(p.x) + pcg(uint(p.y) + pcg(seed))); }
float unit(uint h){ return float(h >> 8u) / 16777215.; }
// smooth noise with kx by ky cells across the tile, mean 0, deviation about 1
float wave(vec2 uv, ivec2 k, uint seed){
  vec2 p = uv * vec2(k), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 i = ivec2(floor(p)); float v[4];
  for (int n = 0; n < 4; n++) { ivec2 o = ivec2(n & 1, n >> 1); float a = unit(cell(i + o, k, seed)) * 6.2831853; v[n] = dot(vec2(cos(a), sin(a)), f - vec2(o)); }
  return mix(mix(v[0], v[1], u.x), mix(v[2], v[3], u.x), u.y) * 4.2;
}
// layers of noise from lo to hi cells; a high beta is cloudy, a low one is grainy
float noise(vec2 uv, float beta, float lo, float hi, uint seed){ float s = 0., n = 0., k = lo; for (int i = 0; i < 16; i++) { if (k > hi) break; float a = pow(k, 1. - beta); s += a * wave(uv, ivec2(int(k)), seed + uint(k) * 17u); n += a * a; k *= 2.; } return s / sqrt(n); }
// stones: distance to the nearest centre, distance to the edge, a number that is the same all over one stone
vec3 stones(vec2 uv, int n, uint seed){
  vec2 p = uv * float(n), f = fract(p); ivec2 i = ivec2(floor(p)); float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { uint h = cell(i + ivec2(x, y), ivec2(n), seed); vec2 o = vec2(x, y) + vec2(unit(h), unit(pcg(h))) - f; float d = length(o); if (d < a) { b = a; a = d; id = unit(pcg(h + 7u)); } else if (d < b) b = d; }
  return vec3(a, b - a, id);
}
float cracks(vec2 uv, int n, uint seed, float width, float amount){ vec2 w = vec2(noise(uv, 1.8, 2., 32., seed), noise(uv, 1.8, 2., 32., seed + 9u)) * .02; return (1. - smoothstep(0., width, stones(uv + w, n, seed).y)) * smoothstep(1. - amount * 2., 1.2 - amount, noise(uv, 2., 1., 4., seed + 5u) * .5 + .5); }
// bricks laid in running bond, nx by ny: inside a brick 0..1, a number per brick
vec2 bond(vec2 uv, float nx, float ny, float gap, uint seed){ float r = floor(uv.y * ny), u = uv.x * nx + mod(r, 2.) * .5; vec2 q = vec2(fract(u), fract(uv.y * ny)); q = min(q, 1. - q); return vec2(smoothstep(gap, gap * 2.2, min(q.x * ny / nx, q.y)), unit(cell(ivec2(int(floor(u)), int(r)), ivec2(int(nx), int(ny)), seed))); }
// bricks twice as long as wide, laid at right angles to each other; n cells across, a multiple of 4
vec2 herring(vec2 uv, int n, float gap, uint seed){
  vec2 p = uv * float(n), q = fract(p); ivec2 i = ivec2(floor(p)), a = i; int k = ((i.x - i.y) % 4 + 4) % 4;
  if (k < 2) { a.x -= k; q.x = (q.x + float(k)) * .5; } else { a.y -= 3 - k; q.y = (q.y + float(3 - k)) * .5; }
  q = min(q, 1. - q); q *= k < 2 ? vec2(2., 1.) : vec2(1., 2.); return vec2(smoothstep(gap, gap * 2.4, min(q.x, q.y)), unit(cell(a, ivec2(n), seed)));
}
// blades of mown grass, a few centimetres long, lying over each other: a number of its own for the top one, how high it lies
vec2 blades(vec2 uv, uint seed){
  vec2 best = vec2(.5, 0.);
  for (int l = 0; l < 5; l++) { int n = 46 + l * 5; vec2 p = uv * float(n), f = fract(p); ivec2 i = ivec2(floor(p));
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) for (int k = 0; k < 2; k++) {
      uint h = cell(i + ivec2(x, y), ivec2(n), seed + uint(l * 2 + k)); vec2 o = vec2(x, y) + vec2(unit(h), unit(pcg(h))) - f; float a = unit(pcg(h + 3u)) * 6.2831853, z = .35 + .65 * unit(pcg(h + 5u)); vec2 d = vec2(cos(a), sin(a)); float s = dot(o, d) / .62, w = abs(dot(o, vec2(-d.y, d.x)) + s * s * .12);
      if (abs(s) < 1. && w < .085 * (1. - s * s * .7) && z > best.y) best = vec2(unit(pcg(h + 7u)), z); } }
  return best;
}
// footprints that have lost their shape: below 0 in a pit, a little above 0 on the rim around it; n cells across
float pits(vec2 uv, int n, uint seed){
  vec2 p = uv * float(n), f = fract(p); ivec2 i = ivec2(floor(p)); float s = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { uint h = cell(i + ivec2(x, y), ivec2(n), seed); vec2 o = vec2(x, y) + vec2(unit(h), unit(pcg(h))) - f; float a = unit(pcg(h + 3u)) * 6.2831853, r = .30 + .22 * unit(pcg(h + 5u)), d = length(vec2(dot(o, vec2(cos(a), sin(a))) * .62, dot(o, vec2(-sin(a), cos(a))))) / r; s += (exp(-(d - 1.25) * (d - 1.25) * 9.) * .35 - smoothstep(1.1, .25, d)) * (.45 + .55 * unit(pcg(h + 7u))); }
  return s;
}
vec3 tone(vec3 c, float v){ return clamp(c * (1. + v), 0., 1.); }
`;

const hex = (h) => `vec3(${[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(', ')})`;

// name, roughness, how strongly the relief shows, and the code. Order is the layer number used by the materials.
export const SURFACES = [
  ['asphalt', .87, 1.1, `vec3 s = stones(uv, 95, 1u); h = (s.z > .35 ? 1. - s.x : .2) * .5 + noise(uv, .6, 32., 256., 2u) * .1; float k = cracks(uv, 3, 11u, .035, .42);
    c = tone(${hex('#54555a')}, .05 * noise(uv, 1.6, 1., 16., 3u) + (s.z - .5) * .3 * step(s.x, .55) + noise(uv, .2, 64., 256., 4u) * .07); c = mix(c, ${hex('#2b2b2d')}, k * .55); h -= k * 1.4;`],
  ['sidewalk', .89, 1., `vec2 q = fract(uv * 2.); q = min(q, 1. - q); float j = 1. - smoothstep(.004, .011, min(q.x, q.y)), slab = unit(cell(ivec2(uv * 2.), ivec2(2), 4u)) - .5;
    c = mix(tone(${hex('#a9a69e')}, slab * .10 + noise(uv, 1.5, 1., 64., 5u) * .045 + noise(uv, .2, 64., 256., 6u) * .035), ${hex('#6e6b65')}, j * .8); h = noise(uv, .4, 64., 256., 7u) * .10 - j * 2.4;`],
  ['grass', .93, .3, `vec2 b = blades(uv, 80u); float m = noise(uv, 1.4, 1., 16., 11u), n = noise(uv, .7, 24., 200., 12u), t = noise(uv, .5, 14., 56., 13u);      // t: tufts, so that the lawn has a grain where single blades are too small to see
    c = mix(tone(${hex('#47602c')}, (b.x - .5) * .8 + m * .08 + n * .07 + t * .24), tone(${hex('#8b8a4b')}, (b.x - .5) * .5), clamp(smoothstep(1.1, 2.6, m) * .45 + step(.94, b.x) * .5, 0., 1.)); c = mix(c, ${hex('#2a3218')}, (1. - b.y) * .7); h = b.y * .75 + m * .12 + t * .22;`],
  ['path', .9, 1., `c = tone(${hex('#6f6c67')}, noise(uv, 1.5, 1., 32., 12u) * .06 + noise(uv, .2, 64., 256., 13u) * .08); h = noise(uv, .5, 32., 256., 14u) * .22;`],
  // dry sand that people walked over: soft pits with a low rim, big ones and small ones over each other
  ['sand', .97, 1., `float a = pits(uv, 9, 15u), b = pits(uv, 13, 18u), d = pits(uv, 25, 19u), n = noise(uv, 1., 4., 256., 16u); h = a * 3.4 + b * 2.4 + d * .8 + n * .25;
    c = tone(${hex('#95846e')}, clamp(a * .26 + b * .20 + d * .09, -.42, .14) + noise(uv, 1.5, 1., 16., 17u) * .03 + noise(uv, 0., 64., 256., 20u) * .075);`],
  ['worn', .88, 1., `vec3 s = stones(uv, 3, 21u); float k = cracks(uv, 5, 23u, .04, .6); c = tone(${hex('#5e5c59')}, (s.z - .5) * .28 + noise(uv, 1.6, 1., 32., 24u) * .07 + noise(uv, .2, 64., 256., 25u) * .08);
    c = mix(c, ${hex('#2a2928')}, clamp(k * .7 + (1. - smoothstep(0., .03, s.y)) * .5, 0., 1.)); h = noise(uv, .5, 32., 256., 26u) * .3 - k * 1.3;`],
  ['pavers', .87, 1., `vec2 b = bond(uv, 8., 16., .035, 5u); float n = noise(uv, .6, 16., 256., 27u); c = mix(${hex('#5b544c')}, tone(${hex('#97877a')}, (b.y - .5) * .35 + n * .05), b.x); h = b.x * 1.2 + n * .15;`],
  ['gravel', .95, 1., `vec3 s = stones(uv, 51, 31u); c = tone(${hex('#8b857b')}, (s.z - .5) * .6 - s.x * .35 + .1); h = (1. - s.x) * 1.8;`],
  ['forest', .97, 1.3, `vec3 s = stones(uv, 30, 41u); float n = noise(uv, .4, 32., 256., 42u); c = mix(tone(${hex('#4a3b29')}, (s.z - .5) * .7 + n * .16), tone(${hex('#3f5226')}, n * .25), smoothstep(.2, 1.2, noise(uv, 1.3, 1., 32., 43u))); h = (1. - s.x) * .9 + noise(uv, .8, 8., 256., 44u) * .5;`],
  ['brick', .88, 1., `vec2 b = bond(uv, 9., 28., .06, 6u); float n = noise(uv, .7, 16., 256., 45u); c = mix(tone(${hex('#b9b1a6')}, n * .06), tone(${hex('#e6e6e6')}, (b.y - .5) * .5 + n * .10 - .1), b.x); h = b.x * 1.3 + n * .22;`],
  ['plaster', .92, 1., `c = tone(${hex('#e6e6e6')}, noise(uv, 1.7, 1., 32., 46u) * .045 + noise(uv, .3, 64., 256., 47u) * .035); h = noise(uv, .3, 64., 256., 48u) * .5;`],
  ['granite', .9, 1.2, `vec2 b = bond(uv, 3., 5., .03, 12u); c = mix(${hex('#4d4b46')}, tone(${hex('#8d8a83')}, (b.y - .5) * .35 + noise(uv, 1.4, 4., 64., 49u) * .09 + noise(uv, .2, 64., 256., 52u) * .08), b.x); h = b.x * 2.2 + noise(uv, 1.6, 8., 64., 50u) * .24 + noise(uv, .3, 64., 256., 51u) * .13;`],
  ['concrete', .85, 1., `float d = abs(fract(uv.y * 2.) - .5) * 2., l = 1. - smoothstep(0., .012, 1. - d); c = tone(${hex('#d9d9d6')}, noise(uv, 1.8, 1., 32., 51u) * .06 + wave(uv, ivec2(48, 5), 52u) * .025 + wave(uv, ivec2(17, 3), 53u) * .025 - l * .16); h = -l + noise(uv, .5, 32., 256., 54u) * .16;`],
  ['planks', .9, 1., `float v = uv.y * 14., k = unit(cell(ivec2(0, int(v)), ivec2(1, 14), 55u)), e = min(fract(v), 1. - fract(v)), gap = 1. - smoothstep(.02, .06, e), g = (wave(vec2(fract(uv.x + k), uv.y), ivec2(9, 230), 56u) + wave(uv, ivec2(5, 120), 57u)) * .7;
    c = mix(tone(${hex('#8a7d6c')}, (k - .5) * .35 + g * .10), ${hex('#2d2822')}, gap); h = g * .25 - gap * 2.2;`],
  // long plates that lean against each other, with furrows between them and finer ones along them
  ['bark', .97, 1.3, `vec2 w = uv + vec2(noise(uv, 1.5, 2., 16., 58u) * .010, 0.); float g = (wave(w, ivec2(46, 9), 59u) + wave(uv, ivec2(90, 20), 60u) * .6) * .85, n = noise(uv, .7, 16., 256., 61u);
    float f = 1. - smoothstep(0., .30, stones(vec2(w.x * 4., uv.y + wave(uv, ivec2(24, 6), 62u) * .03), 8, 64u).y); c = tone(${hex('#6b5a4a')}, .06 + g * .11 - f * .26 + n * .07); h = g * .9 - f * 1.9 + n * .25;`],
  ['siding', .8, 1., `float v = fract(uv.y * 13.), s = smoothstep(.90, 1., v); c = tone(${hex('#e6e6e6')}, -s * .38 + noise(uv, 1.6, 1., 32., 62u) * .03); h = (1. - v) * 1.6 - s;`],
  ['metal', .5, 1., `float r = smoothstep(.72, .86, abs(fract(uv.x * 10.) - .5) * 2.); c = tone(${hex('#dcdcdc')}, r * .05 + noise(uv, 1.7, 1., 32., 63u) * .03); h = r * 1.6;`],
  // pale on purpose: the ground material gives each place its own colour
  ['herring', .86, 1.1, `vec2 b = herring(uv, 16, .035, 71u); float n = noise(uv, .6, 16., 256., 72u); c = mix(${hex('#77726c')}, tone(${hex('#d6d6d6')}, (b.y - .5) * .30 + n * .06 + noise(uv, 1.6, 1., 8., 73u) * .03), b.x); h = b.x * 1.1 + n * .15 + (b.y - .5) * .25;`],
  ['upright', .86, 1.1, `vec2 b = bond(uv, 16., 8., .035, 74u); float n = noise(uv, .6, 16., 256., 85u); c = mix(${hex('#77726c')}, tone(${hex('#d6d6d6')}, (b.y - .5) * .30 + n * .06), b.x); h = b.x * 1.1 + n * .15 + (b.y - .5) * .25;`],
  ['pebble', .9, 1.1, `vec3 s = stones(uv, 132, 75u); float j = 1. - smoothstep(.002, .006, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y))); c = mix(tone(${hex('#726f68')}, (s.z - .5) * .5 - s.x * .3 + noise(uv, 1.5, 1., 16., 76u) * .04), ${hex('#4b4843')}, j); h = (1. - s.x) * .9 - j * 2.;`],
  ['setts', .8, 1.5, `vec2 w = vec2(noise(uv, 1.8, 2., 16., 77u), noise(uv, 1.8, 2., 16., 78u)) * .0035, b = bond(uv + w, 7., 14., .055, 79u); float n = noise(uv, .8, 16., 256., 80u); c = mix(${hex('#3f3c37')}, tone(${hex('#8f8c86')}, (b.y - .5) * .42 + n * .09), b.x); h = b.x * 3.2 + (b.y - .5) * 1.1 + n * .3;`],
  ['slab', .8, .8, `float r = floor(uv.y * 4.), u = fract(uv.x * 2. + mod(r, 2.) * .5), v = fract(uv.y * 4.), j = 1. - smoothstep(.004, .012, min(min(u, 1. - u) * 2., min(v, 1. - v))), id = unit(cell(ivec2(int(floor(uv.x * 2. + mod(r, 2.) * .5)), int(r)), ivec2(2, 4), 81u));
    c = mix(tone(${hex('#aaa59c')}, (id - .5) * .10 + noise(uv, .1, 64., 256., 82u) * .10 + noise(uv, 1.5, 1., 16., 83u) * .03), ${hex('#5c5852')}, j); h = noise(uv, .3, 64., 256., 84u) * .2 - j * 2.2;`],
];

// Colour carries roughness in its linear alpha. The two slopes fit in RG8. The last layer holds
// the same noise for every surface, so adding a surface leaves all existing layer numbers alone.
// It takes a moment on purpose: the graphics card translates
// the code on its own while the files of the city arrive, and the page stays free in between.
export async function drawSurfaces(renderer, size = 512) {
  const n = SURFACES.length, layered = (depth, format, colorSpace) => { const t = new THREE.WebGLArrayRenderTarget(size, size, depth, { depthBuffer: false, format, colorSpace, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = 8; return t; };
  const color = layered(n, THREE.RGBAFormat, THREE.SRGBColorSpace), relief = layered(n + 1, THREE.RGFormat, THREE.NoColorSpace), work = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const pass = (body, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp int; out vec4 o;\n${body}` });
  // one small program for each surface: all of them in one took Windows 8.5 s to translate, one by one it is 2.3 s, with the page free in between
  const draws = SURFACES.map(([, , , code]) => pass(`uniform float uSize;\n${NOISE}\nvoid main(){ vec2 uv = gl_FragCoord.xy / uSize; vec3 c = vec3(0.); float h = 0.;\n${code}\no = vec4(clamp(c, 0., 1.), h); }`, { uSize: { value: size } }));
  const paint = pass('uniform sampler2D uWork; uniform float uRough; void main(){ vec3 c = texelFetch(uWork, ivec2(gl_FragCoord.xy), 0).rgb; o = vec4(mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)), uRough); }', { uWork: { value: work.texture }, uRough: { value: 0 } });
  const carve = pass(`${NOISE}
uniform sampler2D uWork; uniform bool uPattern; uniform float uStrength, uSize; float at(ivec2 d){ int s = int(uSize); return texelFetch(uWork, (ivec2(gl_FragCoord.xy) + d + s) % s, 0).a; }
    void main(){
      if (uPattern) { o = vec4(unit(cell(ivec2(gl_FragCoord.xy), ivec2(uSize), 99u)), 0., 0., 1.); return; }
      float k = uStrength * uSize / 512.; vec3 v = normalize(vec3(at(ivec2(-1, 0)) - at(ivec2(1, 0)), at(ivec2(0, -1)) - at(ivec2(0, 1)), 1. / k)); o = vec4(v.xy * .5 + .5, 0., 1.); }`, { uWork: { value: work.texture }, uPattern: { value: false }, uStrength: { value: 0 }, uSize: { value: size } });
  const scene = new THREE.Scene(), eye = new THREE.OrthographicCamera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), pause = () => new Promise((go) => setTimeout(go)); quad.frustumCulled = false; scene.add(quad);
  // whatever else is drawn in between finds the renderer as it was
  const own = (f) => { const was = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false; try { return f(); } finally { renderer.setRenderTarget(was); renderer.autoClear = auto; } };
  await Promise.all([...draws.map((m) => [m, work]), [paint, color], [carve, relief]].map(([mat, target]) => own(() => { quad.material = mat; renderer.setRenderTarget(target, 0); return renderer.compileAsync(scene, eye); }))).catch(() => {});
  const go = (mat, target, layer) => { quad.material = mat; renderer.setRenderTarget(target, layer); renderer.render(scene, eye); };
  for (const [i, [, rough, strength]] of SURFACES.entries()) { color.texture.generateMipmaps = i === n - 1; own(() => { paint.uniforms.uRough.value = rough; carve.uniforms.uStrength.value = strength; go(draws[i], work, 0); go(paint, color, i); go(carve, relief, i); }); await pause(); }
  own(() => { relief.texture.generateMipmaps = true; carve.uniforms.uPattern.value = true; go(carve, relief, n); });
  quad.geometry.dispose(); work.dispose(); for (const m of [...draws, paint, carve]) m.dispose();
  return { color: color.texture, relief: relief.texture };
}
