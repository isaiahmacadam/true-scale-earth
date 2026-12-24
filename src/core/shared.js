// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Light, sky, weather and distance haze shared by every material, so the whole city agrees.
import * as THREE from 'three';

// The film curve (AgX) keeps bright colours from tearing, but it leaves everything a little pale. Its own remedy is a "look" after
// the curve: some contrast and colour back.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('// Apply AgX look', 'color = pow( max( color, 0. ), vec3( 1.14 ) ); color = mix( vec3( dot( color, vec3( .2627, .678, .0593 ) ) ), color, 1.26 );');

export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
  uOldLamps: { value: new THREE.Vector3(0, 0, -1e3) }, uNight: { value: 0 }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uMoonLit: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uCover: { value: .3 }, uHaze: { value: 3e-5 },
  uSkyA: { value: null }, uSkyB: { value: null }, uSkyMix: { value: 1 }, uSkySoft: { value: null }, uMaps: { value: null }, uShade: { value: null }, uGround: { value: null }, uLamps: { value: null }, uLitter: { value: null }, uScatter: { value: null }, uLitterAt: { value: new THREE.Vector4() }, uBeam: { value: new THREE.Vector4() }, uBeamDir: { value: new THREE.Vector3(1, 0, 0) }, uExt: { value: new THREE.Vector4() }, uSurf: { value: null }, uSurfN: { value: null }, uEye: { value: new THREE.Vector3() },
  uTall: { value: null }, uTone: { value: null }, uLevel: { value: 1 }, uGlints: { value: 0 }, uGlint: { value: [] }, uGlintCol: { value: [] },      // what mirrors look things up in, and the quality level, see glass.js
  uBurst: { value: new THREE.Vector4() }, uBurstCol: { value: new THREE.Vector3() },
};

// The sky is kept in a square map (see skymap.js): the middle is straight up, the edges are the horizon, with more room for what
// is low. These two turn a direction into a place on it and back.
export const SKY = /* glsl */`
vec2 skyPlace(vec3 d){ d.y = max(d.y, 0.); d /= abs(d.x) + d.y + abs(d.z); float k = 1. - (d.y + sqrt(d.y)) * .5, l = max(abs(d.x) + abs(d.z), 1e-5); vec2 p = d.xz * k / l; return vec2(p.x + p.y, p.x - p.y) * .4985 + .5; }
vec3 skyDirection(vec2 u){ u = clamp((u - .5) / .4985, -1., 1.); vec2 p = vec2(u.x + u.y, u.x - u.y) * .5; float l = abs(p.x) + abs(p.y), q = -.5 + sqrt(.25 + 2. * max(1. - l, 0.)), y = q * q; return normalize(vec3(p * (1. - y) / max(l, 1e-5), y).xzy); }
`;

export const COMMON = /* glsl */`
uniform float uTime, uNight, uWet, uRain, uCover, uHaze, uMoonLit;
uniform vec3 uSun, uMoon, uSunCol, uZenith, uHorizon, uGlow, uEye;
uniform vec4 uExt; uniform vec3 uOldLamps;
uniform sampler2D uMaps, uShade, uLamps;
uniform vec4 uBeam; uniform vec3 uBeamDir;
uniform vec4 uBurst; uniform vec3 uBurstCol;
uniform highp sampler2DArray uSurf, uSurfN;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return vnoise(p) * .5 + vnoise(p * 2.03 + 17.) * .25 + vnoise(p * 4.1 + 31.) * .125 + vnoise(p * 8.3 + 7.) * .0625; }
${SKY}uniform sampler2D uSkyA, uSkyB, uSkySoft; uniform float uSkyMix;
// rgb: the light of the sky with its clouds, a: how much of the sun, moon and stars shows through
vec4 skyMap(vec3 d, float soft){ vec2 u = skyPlace(d); return mix(textureLod(uSkyA, u, soft), textureLod(uSkyB, u, soft), uSkyMix); }
// the sky, softened, for haze and reflections
vec3 skyBase(vec3 d){ return textureLod(uSkySoft, skyPlace(d), 0.).rgb; }
vec2 cityUV(vec3 p){ return vec2((p.x - uExt.x) / (uExt.z - uExt.x), (-p.z - uExt.y) / (uExt.w - uExt.y)); }
bool inCity(vec2 u){ return u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.; }
// soft building and tree shadows at any distance, from a height map of the city
float cityShadow(vec3 p){ vec2 u = cityUV(p); if (!inCity(u)) return 1.; float h = texture2D(uShade, u).r; return smoothstep(-1.4, 1.4, p.y - h); }
// 0 to 1: how much of the daylight comes softly from above, because clouds hide the sun. The same limits as in sky.js
float veiled(){ return smoothstep(.76, .853, uCover) * smoothstep(-.035, .035, uSun.y); }
// light that reaches a spot from the open sky plus what the walls around it bounce back
float ambient(float open_){ return mix(.42, 1., open_); }
// The shadow of the clouds. The painted sky knows how much of the sun shines through in every direction. The line from a spot
// to the sun meets the clouds, about 1.9 km up, a little beside where it does in the middle of the city, so that is where to
// look. Low sun shines in below the clouds, and under a closed sky the sun is already gone.
float cloudShade(vec3 p){
  float k = smoothstep(.12, .34, uSun.y) * (1. - smoothstep(.55, .95, uCover)); if (k <= 0.) return 1.;
  float through = textureLod(uSkySoft, skyPlace(uSun + vec3(p.x, 0., p.z) * uSun.y / 1900.), 0.).a; return 1. - k * .9 * smoothstep(.96, .5, through);
}
float skyOpen(vec3 p){ vec2 u = cityUV(p); return inCity(u) ? texture2D(uMaps, u).r : 1.; }
// Street lamps and shop windows, from the map in lamps.js: the light on a spot, the height its lamps hang at and the way to
// them. Lamps shine down, so nothing above them is lit directly. What does reach higher up is the soft light that streets
// and walls throw back, on faces that look down or sideways, and it fades with height.
// The eye gets used to a bright street: where many lamps and windows shine on one spot, each one more adds less.
float lampSum(float i){ return .43 * (1. - exp(-i * 1.3)); }
// The city has changed nearly all of its orange street lamps for warm white ones; here and there a few streets still have the
// old, and so does the old town: warm_lamps in city.json, east, north and radius
vec3 lampHue(vec2 p){ return mix(vec3(1.62, .98, .46), vec3(1.33, 1.13, .87), smoothstep(.12, .24, vnoise(p * .0043 + 7.)) * smoothstep(-40., 40., distance(vec2(p.x, -p.y), uOldLamps.xy) - uOldLamps.z)); }
float dark_ = 1.;      // how far this place is from any lamp, for nightGlow()
vec3 lampLight(vec3 p, vec3 n, vec3 v, float rough, out vec3 shine){
  shine = vec3(0.); if (uNight < .02) return vec3(0.); vec2 u = cityUV(p); vec3 c = vec3(0.);
  if (inCity(u)) {
    vec4 m = texture2D(uLamps, u), far = textureLod(uLamps, u, 4.); vec3 LAMP = lampHue(p.xz); float i = max(m.r, 1e-4), over = p.y - far.g / max(far.r, 1e-4);
    vec3 to = vec3(m.b / i, m.g / i - p.y, -m.a / i); m.r = lampSum(m.r); dark_ = (1. - smoothstep(.004, .05, m.r)) * (1. - .9 * smoothstep(.004, .06, far.r)); far.r = min(far.r, .26); float under = smoothstep(-.5, .8, to.y); to = normalize(vec3(to.x, max(to.y, .4), to.z));
    c = LAMP * m.r * under * min((.14 + .86 * max(dot(n, to), 0.)) / max(to.y, .38), 1.9);
    float low = smoothstep(4., -4., over); over = max(over, 0.); c += LAMP * far.r * .60 * mix(max(.5 - n.y * (n.y > 0. ? .55 : .2), 0.), .8, low) / (1. + over * over * .0039);
    if (rough < .5) { vec3 h = normalize(to - v); float a = max(rough * rough, .012); shine = LAMP * m.r * under * pow(max(dot(n, h), 0.), 2. / a) * min(.10 / a, 7.) * (.04 + .96 * pow(1. - max(dot(-v, h), 0.), 5.)); }
  }
  if (uBeam.w > 0.) { vec3 d = p - uBeam.xyz; float l = length(d); d /= max(l, .01); float k = smoothstep(.86, .985, dot(d, uBeamDir)); c += vec3(1., .95, .86) * k * uBeam.w * 9. / (4. + l * l * .16) * (.25 + .75 * max(dot(n, -d), 0.)); }
  if (uBurst.w > 0.) { vec3 d = uBurst.xyz - p; float l = length(d); c += uBurstCol * uBurst.w * (.3 + .7 * max(dot(n, d / l), 0.)) * skyOpen(p) / (1. + l * l * 6e-6); }      // fireworks, see world/fireworks.js
  shine *= uNight; return c * uNight;
}
// Where no lamp stands a night is not black: the city lights the sky, and the eye gets used to the dark. Beside a lamp it
// doesn't, so in lit streets this glow and the moon count for little.
vec3 nightGlow(vec3 c, float open_){ return uNight * (mix(vec3(dot(c, vec3(.3, .5, .2))), c, .5) * .9 + .013) * mix(.6, 1., open_) * vec3(.042, .052, .070); }
vec3 haze(vec3 c, vec3 w){
  vec3 d = w - cameraPosition; float l = length(d); d /= max(l, 1e-4);
  // haze lies low: its thickness halves every 600 m or so, counted here along the whole way from the eye to the spot
  float a = max(cameraPosition.y, 0.) / 900., x = max(w.y, 0.) / 900. - a, dens = uHaze * exp(-a) * (abs(x) < .001 ? 1. : (1. - exp(-x)) / x);
  if (l * dens < .002) return c; vec3 f = exp(-l * dens * mix(vec3(.62, .92, 1.45), vec3(1.), uCover * uCover));      // clear air takes the blue light first
  return c * f + skyBase(normalize(vec3(d.x, max(d.y, .02), d.z))) * (1. - f);
}
`;

const FRAG_FOG = '#ifndef NO_HAZE\n outgoingLight = haze(outgoingLight, vW);\n#endif\n#include <opaque_fragment>';

// Draws something as if it were nearer by a tiny share of its distance, less than a pixel wide, so that of two surfaces in one
// place the same one always wins. rank: 0 for nearly everything, 1 and up for what lies on top.
export const closer = (rank) => `gl_Position.z += projectionMatrix[3][2] * (${rank}) * 1.6e-4;`;

// Adds the shared code to a built-in material. Hooks are GLSL snippets; `occ` darkens
// ambient light, `N` is the world normal, `vW` the world position.
export function patch(mat, h = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, h.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN;\n${h.vBegin ? COMMON.replace(/uniform highp sampler2DArray[^;]*;/, '') : ''}\n${h.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${h.vMain || ''}`)
      .replace('#include <project_vertex>', `
        vec4 wp_ = vec4(transformed, 1.); vec3 wn_ = objectNormal;
        #ifdef USE_BATCHING
          wp_ = batchingMatrix * wp_;
        #endif
        #ifdef USE_INSTANCING
          wp_ = instanceMatrix * wp_; wn_ = mat3(instanceMatrix) * wn_;
        #endif
        wp_ = modelMatrix * wp_; vW = wp_.xyz; vWN = mat3(modelMatrix) * wn_;
        #include <project_vertex>\n${h.vEnd || ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN;\n${COMMON}\n${h.fPars || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\nfloat occ = 1., occS = 1., gloss = 1., sunny = 1., lampy = 1., under_ = 1.; vec3 N = normalize(vWN); vec3 emi = vec3(0.); float rough_ = roughness; float metal_ = metalness;`)
      .replace('#include <roughnessmap_fragment>', `${h.fColor || ''}\nfloat roughnessFactor = rough_;`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal_;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${h.fNormal || ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 shine_, lamp_ = lampLight(vW, inverseTransformDirection(normal, viewMatrix), normalize(vW - cameraPosition), rough_, shine_); totalEmissiveRadiance += emi + diffuseColor.rgb * lamp_ + shine_ * lampy;\n totalEmissiveRadiance += nightGlow(diffuseColor.rgb, occ) * dark_; sunny *= mix(1., .3 + .7 * dark_, uNight);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occS; reflectedLight.directSpecular *= gloss * sunny * (1. - veiled()); reflectedLight.indirectDiffuse *= under_; reflectedLight.indirectSpecular *= under_; reflectedLight.directDiffuse *= sunny;')
      .replace('#include <opaque_fragment>', FRAG_FOG);
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', REACH); if (h.noCityShadow) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'sunny *= cloudShade(vW);\n#include <lights_fragment_begin>');
    else s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', LIGHTS.replaceAll('SHADOW_AT', h.shadowAt || 'vW + N * 3.2'));
    if (h.after) h.after(s);
  };
  mat.customProgramCacheKey = () => (h.key || mat.uuid); mat.userData.holes = /\bdiscard\b/.test(Object.values(h).join());      // see order.js
  return mat;
}

// The stock light loop, with the far city shadow blended in where the shadow map ends. Neither is asked where the other
// decides alone, on sides that face away from the sun, or while no sun or moon comes through (see Sky).
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getSunShadow\([^;]*;/,
  (m) => `if ((veiled() > 0. || dot(geometryNormal, directLight.direction) > 0.) && directLight.color.g > 0.) { float out_ = smoothstep(SHADOW_FAR * .75, SHADOW_FAR * .95, vSunShadowWorldPosition.w), near_ = 1.; if (out_ < 1. && directLight.visible && receiveShadow) near_ = getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ); directLight.color *= out_ > 0. ? mix(near_, cityShadow(SHADOW_AT), out_) : near_; under_ = mix(1., .7 + .3 * near_, veiled()); directLight.color *= cloudShade(vW); }`,
).replace('IncidentLight directLight;', '#define SHADOW_FAR 170.\nIncidentLight directLight;').replaceAll('RE_Direct(', 'if (directLight.color.g > 0.) RE_Direct(');

// Under a grey sky a wall is as light as the spot one metre in front of it: in shade below an awning, but not below a ledge
const REACH = THREE.ShaderChunk.shadowmap_pars_fragment.replace('vSunShadowWorldNormal * sunLightShadow.shadowNormalBias', 'vSunShadowWorldNormal * mix(vec3(1.), vec3(5., 1., 5.), veiled()) * sunLightShadow.shadowNormalBias')
  .replace('vec2 radius = shadowRadius * texelSize;', 'vec2 radius = shadowRadius * texelSize; if (veiled() > 0.) { shadow = 0.; for (int i = 0; i < 12; i++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 12, 0.) * radius * 1.7, shadowCoord.z)) / 12.; return shadow; }');

if (REACH.split('veiled').length < 3 || !LIGHTS.includes('out_')) console.error('three.js changed its light loop: the far shadow patch no longer applies');
