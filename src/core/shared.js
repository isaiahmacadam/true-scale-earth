// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Light, sky, weather and distance haze shared by every material, so the whole city agrees.
import * as THREE from 'three';
import { SURFACES } from './surfaces.js';

// The film curve (AgX) keeps bright colours from tearing, but it leaves everything a little pale. Its own remedy is a "look" after
// the curve: some contrast and colour back.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('// Apply AgX look', 'color = pow( max( color, 0. ), vec3( 1.14 ) ); color = mix( vec3( dot( color, vec3( .2627, .678, .0593 ) ) ), color, 1.26 );');

export const U = {
  uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
  uOldLamps: { value: new THREE.Vector3(0, 0, -1e3) }, uNight: { value: 0 }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uMoonLit: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uCover: { value: .3 }, uHaze: { value: 3e-5 }, uFog: { value: new THREE.Vector4(0, 20, 0, 40) },
  uSky: { value: null }, uSkyMix: { value: new THREE.Vector3(0, 1, 1) }, uSkySoft: { value: null }, uMaps: { value: null }, uShade: { value: null }, uStrip: { value: new THREE.Vector4(1, 1, 0, 0) }, uGround: { value: null }, uLamps: { value: null }, uLitter: { value: null }, uScatter: { value: null }, uLitterAt: { value: new THREE.Vector4() }, uBeam: { value: new THREE.Vector4() }, uBeamDir: { value: new THREE.Vector3(1, 0, 0) }, uExt: { value: new THREE.Vector4() }, uSurf: { value: null }, uSurfN: { value: null }, uEye: { value: new THREE.Vector3() },
  uTall: { value: null }, uTone: { value: null }, uLevel: { value: 1 }, uSoft: { value: .42 }, uSunFar: { value: 170 }, uGlints: { value: 0 }, uGlint: { value: [] }, uGlintCol: { value: [] },      // what mirrors look things up in, and the quality level, see glass.js
  uBurst: { value: new THREE.Vector4() }, uBurstCol: { value: new THREE.Vector3() },
};

// The sky is kept in a square map (see skymap.js): the middle is straight up, the edges are the horizon, with more room for what
// is low. These two turn a direction into a place on it and back.
export const SKY = /* glsl */`
vec2 skyPlace(vec3 d){ d.y = max(d.y, 0.); d /= abs(d.x) + d.y + abs(d.z); float k = 1. - (d.y + sqrt(d.y)) * .5, l = max(abs(d.x) + abs(d.z), 1e-5); vec2 p = d.xz * k / l; return vec2(p.x + p.y, p.x - p.y) * .4985 + .5; }
vec3 skyDirection(vec2 u){ u = clamp((u - .5) / .4985, -1., 1.); vec2 p = vec2(u.x + u.y, u.x - u.y) * .5; float l = abs(p.x) + abs(p.y), q = -.5 + sqrt(.25 + 2. * max(1. - l, 0.)), y = q * q; return normalize(vec3(p * (1. - y) / max(l, 1e-5), y).xzy); }
`;

// Two finished layers of the same texture, and how far the clouds have moved from the first to the second.
export const SKY_BLEND = `uniform highp sampler2DArray uSky; uniform vec3 uSkyMix;
vec4 skyAt(vec2 u, float soft){ return mix(textureLod(uSky, vec3(u, uSkyMix.x), soft), textureLod(uSky, vec3(u, uSkyMix.y), soft), uSkyMix.z); }`;

// How much fog lies between two places: 0 none, 1 when a third of the light still gets through, 3 when next to nothing does. There are two
// layers, a thick one on the water and a thin one that reaches up into the streets. uFog: for each of them how much per metre at the
// water, and in how many metres upwards it thins to a third. fogAt: how much per metre at a height
export const FOG = 'uniform vec4 uFog; float fogAt(float y){ y = max(y, 0.); return uFog.x * exp(-y / uFog.y) + uFog.z * exp(-y / uFog.w); } float fogOn(vec3 a, vec3 b){ if (uFog.x <= 0.) return 0.; vec2 h = 1. / uFog.yw, p = exp(-max(a.y, 0.) * h), q = exp(-max(b.y, 0.) * h), x = (max(b.y, 0.) - max(a.y, 0.)) * h; return distance(a, b) * dot(uFog.xz, mix((p - q) / (abs(x) + 1e-5) * sign(x), p, step(abs(x), vec2(.01)))); }\n';
// noise: how vnoise and fbm come by their pattern, see HASHED and TABLE below
const common = (noise, surfaces = 'uniform highp sampler2DArray uSurf, uSurfN;') => /* glsl */`
uniform float uSoft; uniform float uSunFar, uTime, uNight, uWet, uRain, uCover, uHaze, uMoonLit;
uniform vec3 uSun, uMoon, uSunCol, uZenith, uHorizon, uGlow, uEye;
uniform vec4 uExt; uniform vec3 uOldLamps;
uniform sampler2D uMaps, uShade, uLamps; uniform vec4 uStrip;
uniform vec4 uBeam; uniform vec3 uBeamDir;
uniform vec4 uBurst; uniform vec3 uBurstCol;
${surfaces}
${FOG}float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
// The noise is in every surface, over two hundred times in the ground alone. So the four corners are worked out together, and in fbm() the four sizes too: the same numbers from a third
// of the steps. Windows translates each of these steps by itself, and needed minutes for the ground.
vec4 h21x4(vec4 x, vec4 y){ x = fract(x * .1031); y = fract(y * .1031); vec4 d = x * (y + 33.33) + y * (x + 33.33) + x * (x + 33.33); return fract((x + d + (y + d)) * (x + d)); }
float hnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = h21x4(i.x + vec4(0., 1., 0., 1.), i.y + vec4(0., 0., 1., 1.)); h.xy = mix(h.xz, h.yw, f.x); return mix(h.x, h.y, f.y); }
float hfbm(vec2 p){
  vec4 x = p.x * vec4(1., 2.03, 4.1, 8.3) + vec4(0., 17., 31., 7.), y = p.y * vec4(1., 2.03, 4.1, 8.3) + vec4(0., 17., 31., 7.), i = floor(x), j = floor(y); x -= i; y -= j; x = x * x * (3. - 2. * x); y = y * y * (3. - 2. * y);
  return dot(mix(mix(h21x4(i, j), h21x4(i + 1., j), x), mix(h21x4(i, j + 1.), h21x4(i + 1., j + 1.), x), y), vec4(.5, .25, .125, .0625));
}
${noise}
${SKY}${SKY_BLEND}uniform sampler2D uSkySoft;
// rgb: the light of the sky with its clouds, a: how much of the sun, moon and stars shows through
vec4 skyMap(vec3 d, float soft){ return skyAt(skyPlace(d), soft); }
// the sky, softened, for haze and reflections
vec3 skyBase(vec3 d){ return textureLod(uSkySoft, skyPlace(d), 0.).rgb; }
vec2 cityUV(vec3 p){ return vec2((p.x - uExt.x) / (uExt.z - uExt.x), (-p.z - uExt.y) / (uExt.w - uExt.y)); }
bool inCity(vec2 u){ return u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.; }
// soft building and tree shadows at any distance, from a height map of the city
float cityShadow(vec3 p){ vec2 u = cityUV(p); if (!inCity(u)) return 1.; float h = texture2D(uShade, vec2(u.x, u.y * uStrip.x)).r; return smoothstep(-1.4, 1.4, p.y - h); }
// how far away stands what throws a shadow at p: 0 for a person or a lamp post, 1 for a tower more than 25 m away, whose edge is soft
float castFar(vec3 p){ vec2 u = cityUV(p + uSun * vec3(24., 0., 24.)); return inCity(u) && uSun.y > 0. ? smoothstep(-3., 3., texture2D(uShade, vec2(u.x, u.y * uStrip.x)).r - p.y - uSun.y * 24.) : 0.; }
// 0 to 1: how much of the daylight comes softly from above, because clouds hide the sun. The same limits as in sky.js
float veiled(){ return smoothstep(.76, .853, uCover) * smoothstep(-.035, .035, uSun.y); }
// light that reaches a spot from the open sky. What the sunlit walls and the ground throw back comes on top, see thrown()
float ambient(float open_){ return .02 + .98 * open_ * mix(1., open_, .72); }
// The shadow of the clouds. The painted sky knows how much of the sun shines through in every direction. The line from a spot
// to the sun meets the clouds, about 1.9 km up, a little beside where it does in the middle of the city, so that is where to
// look. Low sun shines in below the clouds, and under a closed sky the sun is already gone.
float cloudShade(vec3 p){
  float mist = uFog.x > 0. ? exp(-dot(uFog.xz * uFog.yw, exp(-max(p.y, 0.) / uFog.yw)) / max(uSun.y, .1) * .7) : 1.;      // fog keeps the sun off, the more so the lower both of them are
  float k = smoothstep(.12, .34, uSun.y) * (1. - smoothstep(.55, .95, uCover)); if (k <= 0.) return mist;
  float through = textureLod(uSkySoft, skyPlace(uSun + vec3(p.x, 0., p.z) * uSun.y / 1900.), 0.).a; return mist * (1. - k * .9 * smoothstep(.96, .5, through));
}
// The coarse half of what shade.js knows: around(u, 0.) is the sunlight that walls and ground there throw back, around(u, 1.) the
// height at which the roofs around that place end.
float around(vec2 u, float which){ u = clamp(u, uStrip.zw, 1. - uStrip.zw); return texture2D(uShade, vec2((u.x + which) * uStrip.y, mix(uStrip.x, 1., u.y))).r; }
// how much one is closed in at p, 0 above the roofs and near 1 deep down in a street
float deep_ = 1.;      // the last answer, so that thrown() need not ask again
float deep(vec3 p, vec2 u){ float d = max(around(u, 1.) - p.y, 0.); return deep_ = d / sqrt(d * d + 36.); }
// how open the sky is at p: known for the ground, and it opens on the way up. Right beside a wall it is darker
// still, but below a roof light always comes in from the sides
float skyOpen(vec3 p){ vec2 u = cityUV(p); if (!inCity(u)) return 1.; vec4 m = texture2D(uMaps, u); float d = deep(p, u); return max((1. - (1. - m.r) * d) * (1. - .4 * d * smoothstep(0., .035, m.g)), .36 * smoothstep(.02, .05, m.g)); }
// The same for a wall, asked a few metres in front of it. Above a lower roof the map only knows the ground below that roof, so there it counts as open.
// A nearby tower can hold deep() near one even at the top of a narrow court. Let light reach the upper walls
// from the sides as it does over a low roof. In the darkest courts the same transition spans 8 to 40 m above
// the pavement (estimated). cityMaps() in main.js puts the starting level in the fourth channel, in steps of two metres.
float wallOpen(vec3 p){ vec2 u = cityUV(p); if (!inCity(u)) return 1.; vec4 m = texture2D(uMaps, u); return 1. - (1. - mix(m.r, .8, smoothstep(.004, .02, max(m.g, p.y * .0005 - m.a * .255)))) * deep(p, u); }
// Sunlight thrown back by the walls and the ground around p, on a face that looks towards n. It is what makes one shade differ from another.
// In the shade the light comes from the whole sky, but never evenly: the side towards the sun is many times brighter than the one behind you.
// So grain, joints and folds show there too, only softer. n: the surface with its relief, plain: without it. For the light from the sky alone (occ)
float relief(vec3 n, vec3 plain){ vec2 s = uSun.xz / max(length(uSun.xz), .15); return clamp(1. + dot(n - plain, vec3(s.x, .5, s.y)) * mix(1.05, .5, uCover) * (1. - .7 * uNight), .4, 1.7); }
// Grass lets a low sun through: looking towards the sun a lawn shines yellow green, with the sun behind you it is deeper and cooler. For the sun's own light
vec3 through(vec3 w){ vec3 v = normalize(w - cameraPosition); float low = smoothstep(-.02, .10, uSun.y) * smoothstep(.95, .35, uSun.y) * (1. - uCover) , a = dot(v.xz, uSun.xz) / max(length(uSun.xz), .15); return mix(vec3(1.), a > 0. ? vec3(1.85, 1.72, .85) : vec3(.90, .97, .98), a * a * low); }
vec3 thrown(vec3 p, vec3 n){
  vec3 low = uHorizon * .2 * max(-n.y, 0.) * (1. - uNight); if (uSun.y < -.02) return low; vec3 q = p + vec3(n.x, 0., n.z) * 7.; vec2 u = cityUV(q); if (!inCity(u)) return low;      // the underside of a roof gets what the ground below throws up, on grey days too
  return low + uSunCol * vec3(1.04, .98, .88) * (1. - veiled()) * around(u, 0.) * (.7 - .45 * n.y) * mix(.3, 1., deep_) * .8;
}
// Street lamps and shop windows, from the map in lamps.js: the light on a spot, the height its lamps hang at and the way to
// them. Lamps shine down, so nothing above them is lit directly. What does reach higher up is the soft light that streets
// and walls throw back, on faces that look down or sideways, and it fades with height.
// The eye gets used to a bright street: where many lamps and windows shine on one spot, each one more adds less.
float lampSum(float i){ return .72 * (1. - exp(-i * .7)); }
// The city has changed nearly all of its orange street lamps for warm white ones; here and there a few streets still have the
// old, and so does the old town: warm_lamps in city.json, east, north and radius
vec3 lampHue(vec2 p){ return mix(vec3(1.62, .98, .46), vec3(1.36, 1.13, .84), smoothstep(.05, .13, .5 + .25 * (sin(p.x * .0061 + p.y * .0023 + 2.) + sin(p.y * .0079 - p.x * .0017 + 4.))) * smoothstep(-40., 40., distance(vec2(p.x, -p.y), uOldLamps.xy) - uOldLamps.z)); }
float dark_ = 1.;      // how far this place is from any lamp, for nightGlow()
vec3 lampLight(vec3 p, vec3 n, vec3 v, float rough, out vec3 shine){
  shine = vec3(0.); if (uNight < .02) return vec3(0.); vec2 u = cityUV(p); vec3 c = vec3(0.);
  if (inCity(u)) {
    vec4 m = texture2D(uLamps, u), far = textureLod(uLamps, u + vec2(n.x, -n.z) * 7. / (uExt.zw - uExt.xy), 3.); float i = max(m.r, 1e-4), over = p.y - far.g / max(far.r, 1e-4);
    vec3 to = vec3(m.b / i, m.g / i - p.y, -m.a / i); vec3 LAMP = lampHue(p.xz) * mix(vec3(1.18, .98, .72), vec3(1.), n.y > .5 ? smoothstep(2.4, 6., to.y) : 1.);      // light that comes from low down comes out of a shop, and is warmer
    m.r = lampSum(m.r); dark_ = (1. - smoothstep(.004, .05, m.r)) * (1. - .9 * smoothstep(.004, .06, far.r)); far.r = min(far.r, .26); float under = smoothstep(-.5, .8, to.y); to = normalize(vec3(to.x, max(to.y, .4), to.z));
    c = LAMP * m.r * under * min((.14 + .86 * max(dot(n, to), 0.)) / max(to.y, .38), 1.9) * mix(.55, 1., abs(n.y));
    float low = smoothstep(4., -4., over); over = max(over, 0.); c += LAMP * far.r * .60 * mix(max(.5 - n.y * (n.y > 0. ? .55 : .2), 0.), .36, low) / (1. + over * over * .006);
    c *= 1. + 2.2 * smoothstep(25., 160., uEye.y - p.y);      // from the air the eye is used to the dark, and lit streets stand out
    if (rough < .5) { vec3 h = normalize(to - v); float a = max(rough * rough, .012); shine = LAMP * m.r * under * pow(max(dot(n, h), 0.), 2. / a) * min(.10 / a, 7.) * (.04 + .96 * pow(1. - max(dot(-v, h), 0.), 5.)); }
  }
  if (uBeam.w > 0.) { vec3 d = p - uBeam.xyz; float l = length(d); d /= max(l, .01); float k = smoothstep(.84, 1., dot(d, uBeamDir)); k *= k; c += vec3(1., .95, .86) * k * uBeam.w * 9. / (4. + l * l * .16) * (.25 + .75 * max(dot(n, -d), 0.)); }
  if (uBurst.w > 0.) { vec3 d = uBurst.xyz - p; float l = length(d); c += uBurstCol * uBurst.w * (.3 + .7 * max(dot(n, d / l), 0.)) * skyOpen(p) / (1. + l * l * 6e-6); }      // fireworks, see world/fireworks.js
  shine *= uNight; return c * uNight;
}
// Where no lamp stands a night is not black: the city lights the sky, and the eye gets used to the dark. Beside a lamp it
// doesn't, so in lit streets this glow and the moon count for little.
vec3 nightGlow(vec3 c, float open_){ return uNight * (mix(vec3(dot(c, vec3(.3, .5, .2))), c, .5) * .9 + .013) * mix(.6, 1., open_) * vec3(.042, .052, .070) * 1.5; }
// Fog lies on the water and in low streets, and its top is soft: towers, bridges and hills stand out of it. Seen through it things pale
// towards the light around: white by day, gold on the side of a low sun, and at night lit from within by the lamps of the place.
vec3 fogged(vec3 c, vec3 from, vec3 to){
  float t = fogOn(from, to); if (t < .003) return c; float l = distance(from, to); vec3 d = (to - from) / l; t *= 1. - smoothstep(24000., 42000., l) * smoothstep(500., 1800., from.y); 
  float s = min(max(from.y - 40., 0.) / max(-d.y, .001), l); vec2 m = from.xz + d.xz * (s + min((l - s) * .6, 260.));      // where one looks into it: from above that is far away
  t *= mix(1., .6 + hnoise(m * .007 + uTime * vec2(.011, .006)) * .5 + hnoise(m * .023 - uTime * .013) * .3, smoothstep(6000., 1500., s));      // it drifts in slow banks, the same for every material: hnoise
  float f = exp(-t), mu = max(dot(d, uSun), 0.); vec3 air = skyBase(normalize(vec3(d.x, .24, d.z))); if (from.y > 200.) air = mix(air, mix(uHorizon, uZenith, .35), smoothstep(200., 1200., from.y));      // from high up the clouds in that sky would draw stripes
  air = mix(air, vec3(dot(air, vec3(.3, .5, .2))) * vec3(.98, 1., 1.03), .4) * .78 + uSunCol * (.010 + .055 * pow(mu, 5.) + .13 * pow(mu, 40.));
  if (uNight > .02) { vec3 q = from + d * min(l * .7, 90.); vec2 u = cityUV(q); air += uNight * (vec3(.0065, .0085, .012) + (inCity(u) ? lampHue(q.xz) * lampSum(textureLod(uLamps, u, 4.).r) * .75 * exp(-max(q.y - 14., 0.) * .04) : vec3(0.))); u = cityUV(to); if (l < 3000. && inCity(u)) air += uNight * lampHue(to.xz) * lampSum(textureLod(uLamps, u, 5.).r) * .5 * exp(-max(to.y, 0.) * .02) * smoothstep(60., 400., l); }
  return c * f + air * (1. - f);
}
vec3 farHaze(vec3 c, vec3 w){
  vec3 d = w - cameraPosition; float l = length(d); d /= max(l, 1e-4);
  // haze lies low: its thickness halves every 600 m or so, counted here along the whole way from the eye to the spot
  float a = max(cameraPosition.y, 0.) / 900., x = max(w.y, 0.) / 900. - a, dens = uHaze * exp(-a) * (abs(x) < .001 ? 1. : (1. - exp(-x)) / x);
  // from high up the eye sees past the haze to where the world ends, so there the last stretch goes over into the horizon
  float end_ = cameraPosition.y > 500. ? smoothstep(24000., 42000., l) * smoothstep(500., 1800., cameraPosition.y) : 0.;
  if (l * dens < .002 && end_ <= 0.) return c; vec3 f = exp(-l * dens * mix(vec3(.62, .92, 1.45), vec3(1.), uCover * uCover)) * (1. - end_);      // clear air takes the blue light first
  return c * f + skyBase(normalize(vec3(d.x, max(d.y, .02), d.z))) * (1. - f);
}
// what every material ends with: the far haze, and before it the fog, which lies close by
vec3 haze(vec3 c, vec3 w){ c = farHaze(c, w); return uFog.x > 0. ? fogged(c, cameraPosition, w) : c; }
`;

// HASHED works the random numbers of a spot out. TABLE looks the same kind of noise up: the relief of the surfaces carries a random number in red
// in its last layer (surfaces.js), and the graphics card blends four of them in one look. Another pattern than hnoise and hfbm: whatever the corners of a
// shape, two materials or the game itself must agree on (waves, blades of grass and the lawn under them) asks for those by name. Put together here, not
// exchanged later in the finished text: the build takes the spaces out of shaders (tools/tight.mjs), and a search for the old words then finds nothing without saying so.
const HASHED = /* glsl */`float vnoise(vec2 p){ return hnoise(p); }
float fbm(vec2 p){ return hfbm(p); }`;
const TABLE = /* glsl */`float vnoise(vec2 p){ vec2 i = floor(p), f = p - i; return textureLod(uSurfN, vec3((i + f * f * (3. - 2. * f) + .5) / vec2(textureSize(uSurfN, 0).xy), ${SURFACES.length}.), 0.).r; }
float fbm(vec2 p){ return vnoise(p) * .5 + vnoise(p * 2.03 + 17.) * .25 + vnoise(p * 4.1 + 31.) * .125 + vnoise(p * 8.3 + 7.) * .0625; }`;
export const COMMON = common(HASHED), LOOKED = common(TABLE), VERTEX = common(HASHED, '');

// In the dark the eye sees little colour, and beside a lamp all the more of it.
const FRAG_FOG = '#ifndef NO_HAZE\n outgoingLight = haze(outgoingLight, vW);\n#endif\n { float l_ = dot(outgoingLight, vec3(.3, .55, .15)); outgoingLight = max(mix(vec3(l_), outgoingLight, 1. + uNight * mix(-.4, .32, smoothstep(.004, .06, l_))), 0.); }\n#include <opaque_fragment>';

// Draws something as if it were nearer by a tiny share of its distance, less than a pixel wide, so that of two surfaces in one
// place the same one always wins. rank: 0 for nearly everything, 1 and up for what lies on top.
export const closer = (rank) => `gl_Position.z += projectionMatrix[3][2] * (${rank}) * 1.6e-4;`;

// Adds the shared code to a built-in material. Hooks are GLSL snippets; `occ` darkens
// ambient light, `N` is the world normal, `vW` the world position.
// On a phone nothing mirrors the city and the edges of shadows stay firm, as on Low: these numbers are 0 all the time. Told as fixed numbers and not as
// something that may change, all that hangs on them drops out when the card translates a surface, which then takes about half as long. Whoever
// sets `firm.on` back has to have every surface translated again.
export const firm = { on: false };
// On Apple's cards the first thing drawn with a new text for its dots holds the picture, for 70 ms on a fast Mac and longer on a phone. A second surface with the very same
// text costs nothing, whatever its corners do. So there surfaces that differ little share one text, and a number says which is meant. On other cards every surface is
// translated by itself, and a longer text only takes longer. ALIKE goes in front: what three.js would tell apart, though it makes no difference to these dots. The sides
// that are seen always count as the front, also where back and front are drawn one after the other.
export const together = { on: typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent) };
export const ALIKE = '#undef FLAT_SHADED\n#undef OPAQUE\n#undef FLIP_SIDED\n#undef DOUBLE_SIDED\n#define DOUBLE_SIDED\n';
export const fix = (text) => ['uLevel', 'uSoft'].reduce((s, n) => { let had = false; return s.replaceAll(`uniform float ${n};`, () => had ? '' : (had = true, `const float ${n} = 0.;`)); }, text);

export function patch(mat, h = {}) {
  const same = /noise\(|fbm\(/.test([h.vPars, h.vMain, h.vEnd].join());      // corners and dots look at one pattern
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, h.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN;\n${h.vBegin ? VERTEX : ''}\n${h.vPars || ''}`)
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
    if (h.light) s.fragmentShader = s.fragmentShader.replace(/#include <roughnessmap_fragment>[^]*(?=#include <opaque_fragment>)/, () => `${h.fColor || ''}\n${h.light}\n#define NO_HAZE\n`);      // its own light instead of all of this, haze and all, see plain.js
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN;\n${same ? COMMON : LOOKED}\n${h.fPars || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\nfloat occ = 1., occS = 1., gloss = 1., sunny = 1., lampy = 1., under_ = 1., bounce_ = 1.; vec3 N = ${h.light ? 'vec3(0., 1., 0.)' : 'normalize(vWN)'}; vec3 emi = vec3(0.); float rough_ = roughness; float metal_ = metalness;`)
      .replace('#include <roughnessmap_fragment>', `${h.fColor || ''}\nfloat roughnessFactor = rough_;`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal_;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${h.fNormal || ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec3 shine_, lamp_ = lampLight(vW, inverseTransformDirection(normal, viewMatrix), normalize(vW - cameraPosition), rough_, shine_); totalEmissiveRadiance += emi + diffuseColor.rgb * lamp_ + shine_ * lampy;\n totalEmissiveRadiance += nightGlow(diffuseColor.rgb, occ) * mix(.4, 1., dark_); sunny *= mix(1., .3 + .7 * dark_, uNight);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= occ; reflectedLight.indirectDiffuse += BRDF_Lambert(diffuseColor.rgb * (1. - metal_)) * thrown(vW, N) * bounce_ * mix(1., occ, .5);reflectedLight.indirectSpecular *= occS; reflectedLight.directSpecular *= gloss * sunny * (1. - veiled()) * mix(1., .1, uNight); reflectedLight.indirectDiffuse *= under_; reflectedLight.indirectSpecular *= under_; reflectedLight.directDiffuse *= sunny;')
      .replace('#include <opaque_fragment>', h.indoors ? `#define NO_HAZE\n${FRAG_FOG}` : FRAG_FOG);      // no haze and no fog inside a building
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', h.contact ? CONTACT : REACH); if (h.noCityShadow) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'sunny *= cloudShade(vW);\n#include <lights_fragment_begin>');
    else s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', LIGHTS.replaceAll('SHADOW_AT', h.shadowAt || 'vW + N * 3.2'));
    if (h.after) h.after(s); if (firm.on) s.fragmentShader = fix(s.fragmentShader);
  };
  mat.customProgramCacheKey = () => (h.key || mat.uuid) + (firm.on ? ' firm' : ''); mat.userData.holes = /\bdiscard\b/.test(Object.values(h).join());      // see order.js
  return mat;
}

// The stock light loop, with the far city shadow blended in where the shadow map ends. Neither is asked where the other
// decides alone, on sides that face away from the sun, or while no sun or moon comes through (see Sky).
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getSunShadow\([^;]*;/,
  (m) => `if ((veiled() > 0. || dot(geometryNormal, directLight.direction) > 0.) && directLight.color.g > 0.) { float out_ = smoothstep(SHADOW_FAR * .75, SHADOW_FAR * .95, vSunShadowWorldPosition.w), near_ = 1.; far_ = veiled() > 0. ? 0. : uSoft > 0. ? uSoft * castFar(vW) : 0.; if (out_ < 1. && directLight.visible && receiveShadow) near_ = getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ); directLight.color *= out_ > 0. ? mix(near_, cityShadow(SHADOW_AT), out_) : near_; under_ = mix(1., .7 + .3 * near_, veiled()); directLight.color *= cloudShade(vW); }`,
).replace('IncidentLight directLight;', '#define SHADOW_FAR uSunFar\nIncidentLight directLight;').replaceAll('RE_Direct(', 'if (directLight.color.g > 0.) RE_Direct(');

// Under a grey sky a wall is as light as the spot one metre in front of it: in shade below an awning, but not below a ledge
const REACH = THREE.ShaderChunk.shadowmap_pars_fragment.replace('vSunShadowWorldNormal * sunLightShadow.shadowNormalBias', 'vSunShadowWorldNormal * mix(vec3(1.), vec3(5., 1., 5.), veiled()) * sunLightShadow.shadowNormalBias')
  .replace(/for \( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- \) \{/, 'for (int n = 0; n < SUN_LIGHT_CASCADES; n++) { int i = SUN_LIGHT_CASCADES - 1 - n;')      // counted up, see core/order.js
  .replace('float cascadeShadow = getShadow(', 'mat4 M_ = sunShadowMatrix[ cascadeOffset + i ]; wide_ = far_ * length(vec3(M_[0][0], M_[1][0], M_[2][0])); float cascadeShadow = getShadow(')
  // The stock sampling turns its pattern for every dot, with a sine and a cosine for each of five looks. These stand still: cheaper, and no grain at the edges
  .replace('float getShadow( sampler2DShadow', `float wide_ = 0., far_ = 0.;
    float four(sampler2DShadow m, vec3 c, vec2 a){ return texture(m, c + vec3(a, 0.)) + texture(m, c - vec3(a, 0.)) + texture(m, c + vec3(-a.y, a.x, 0.)) + texture(m, c + vec3(a.y, -a.x, 0.)); }
    float getShadow( sampler2DShadow`)
  .replace('vec2 radius = shadowRadius * texelSize;', `vec2 radius = shadowRadius * texelSize; vec3 at = shadowCoord.xyz; float r = max(radius.x, wide_);
    if (veiled() > 0.) { r = radius.x * 1.7; return (four(shadowMap, at, vec2(.35, .88) * r) + four(shadowMap, at, vec2(.62, .12) * r) + four(shadowMap, at, vec2(.2, -.24) * r)) / 12.; }
    shadow = four(shadowMap, at, vec2(.35, .85) * r); if (uSoft <= 0.) return shadow * .25; shadow += texture(shadowMap, at); if (wide_ <= radius.x || shadow < .001 || shadow > 4.999) return shadow * .2;
    return (shadow + four(shadowMap, at, vec2(.52, .06) * r) + four(shadowMap, at, vec2(.38, -.66) * r)) / 13.;`);

// Keep the same normal lift and sampling pattern. A shoe need only clear one depth step.
// The two-sided sheets that could shade themselves carry the remaining offset when they cast.
const CONTACT = REACH.replace('sunLightShadow.shadowBias,', '-1.0 / 65535.0,');
if (CONTACT === REACH) console.error('three.js changed its sun shadow lookup: the contact patch no longer applies');
if (REACH.split('veiled').length < 3 || !REACH.includes('n < SUN_LIGHT_CASCADES') || !LIGHTS.includes('out_')) console.error('three.js changed its light loop: the far shadow patch no longer applies');
