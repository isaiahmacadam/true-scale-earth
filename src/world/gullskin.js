// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the feathers, the bill, the eye and the legs of a near gull look like, worked out in the shader from the place on the body.
// 3D made with: Claude Opus 5.6. Colours after https://allaboutbirds.org/guide/Glaucous-winged_Gull/species-compare and photos of
// living birds on Wikimedia Commons, looked at on 2026-12-24 and not copied: grey back, white edges, wing tips a darker grey with
// white spots, dark eye with a pinkish ring, tan smudges on the head in winter.
import * as THREE from 'three';
import { kitMaterial } from './kit.js';
import { Pool } from './scatter.js';

// vColor: kind of surface and number of the feather, place along it, place across it. vRest: where the point lies on a gull that
// spreads its wings. Everything finer than a dot of the screen fades out (fine_), so that nothing flickers from further away.
const SKIN = /* glsl */`varying vec3 vRest; uniform float uWinter, uFold, uYoung; float fine_, high_;
// Feathers that lie over each other like tiles, tips towards +x: how far it is to the tip of the one seen here, how far behind the tip of the one above, place across
vec3 tiles(vec2 q, float wide, float more){ float n = floor(q.x), a = fract(q.y / (wide + more * (n - 1.)) + .5 * mod(n - 1., 2.) + .21 * sin(n * 4.1 - 4.1)) - .5, tip = n + .55 * (1. - 4. * a * a); if (q.x < tip) return vec3(tip - q.x, 1., a); float b = fract(q.y / (wide + more * n) + .5 * mod(n, 2.) + .21 * sin(n * 4.1)) - .5; return vec3(n + 1. + .55 * (1. - 4. * b * b) - q.x, q.x - tip, b); }
// how well a pattern with this many rows and feathers can be seen: 1 up close, 0 when they get narrower than two dots
float seen(vec2 q){ return 1. - smoothstep(.22, .75, max(fwidth(q.x), fwidth(q.y))); }
// height of the feather that lies on top, without a jump at its edge
float lap(vec3 f){ return max(smoothstep(.6, .0, f.x), exp(-f.y * 7.)); }
float plume(vec3 f, float s){ return mix(1., (1. + .11 * s * smoothstep(.34, .04, f.x)) * (1. - .27 * s * exp(-f.y * 9.)) * (1. - .10 * s * smoothstep(.05, .0, abs(f.z))) * mix(1. + .05 * s, 1. - .10 * s, smoothstep(.0, 1.3, f.x)), 1.); }
vec4 gull(vec3 k, vec3 o){
  int zn = int(k.x + .001); float id = floor(fract(k.x + .001) * 16.3), u = k.y, v = k.z, r = .85, big = vnoise(o.xz * 31. + o.y * 27.), px = fine_; high_ = 0.; vec3 white = vec3(.76, .76, .745) * (.96 + .04 * big), grey = vec3(.150, .168, .190) * (.92 + .14 * big), c = white;
  if (zn == 0) {
    // soft, short feathers without edges: clumps that run backwards, hardly to be seen
    vec2 h = o.xy - vec2(.232, .020); float around = atan(o.z, o.y - .13 * max(0., o.x - .05)), soft = vnoise(vec2(o.x * 95., around * 15.)) * .6 + vnoise(vec2(o.x * 260., around * 46.)) * .4; high_ = soft * .00016; c *= mix(1., .945 + .10 * soft, px); c *= mix(.93, 1., smoothstep(-.09, .01, o.y));
    float ragged = (vnoise(vec2(o.x * 60., around * 26.)) * .65 + vnoise(vec2(o.x * 160., around * 70.)) * .35 - .5) * .034, back = smoothstep(.008, .016, o.y - .30 * max(0., o.x - .02) + ragged * .5) * smoothstep(-.172, -.165, o.x + ragged + uFold * .09) * smoothstep(.078, .071, o.x + ragged);
    vec2 t = vec2((.10 - o.x) * 40., o.z); t += (vec2(vnoise(o.xz * 48.), vnoise(o.zx * 57.)) - .5) * vec2(.75, .008); vec3 f = tiles(t, .023, .0006); c = mix(c, grey * plume(f, seen(vec2(t.x, t.y / .024))), back); high_ += back * lap(f) * .0004;
    float s = smoothstep(.42, .80, vnoise(vec2(o.x * 60., around * 9.)) * .6 + vnoise(vec2(o.x * 170., around * 26.)) * .4) * uWinter * smoothstep(.12, .18, o.x); c = mix(c, vec3(.34, .285, .215), s * .55);
    // the corner of the mouth runs back below the eye, and the feathers lie darker in the hollow in front of it
    float gape = abs(h.y - mix(-.0175, -.0078, smoothstep(.034, .064, h.x))), side = smoothstep(.006, .010, abs(o.z)); c = mix(c, vec3(.30, .13, .10), side * smoothstep(.0013, .0005, gape) * smoothstep(.035, .040, h.x) * .85); c *= 1. - .12 * side * exp(-dot(h - vec2(.031, .0085), h - vec2(.031, .0085)) * 22000.); }
  if (zn == 2) { float low = step(.4, fract(k.x + .01)), red = low * smoothstep(.17, .10, length(vec2(u - .60, (v - .75) * .50))); c = mix(vec3(.74, .43, .055), vec3(.74, .56, .22), smoothstep(.72, 1., u)); c *= .93 + .12 * vnoise(vec2(u * 26., v * 9.)); c = mix(c, vec3(.56, .045, .018), red * (1. - .45 * uWinter)); c = mix(c, vec3(.70, .36, .16), smoothstep(.14, .0, u) * .6); r = .36; float slit = (1. - low) * smoothstep(.022, .012, abs(abs(v - .25) - .135)) * smoothstep(.24, .27, u) * smoothstep(.44, .40, u); c *= 1. - .85 * slit; }
  if (zn == 3) return vec4(mix(vec3(.004), vec3(.050, .026, .014), smoothstep(.42, .50, u) * smoothstep(1., .86, u)), .04);
  if (zn == 4) return vec4(mix(vec3(.36, .10, .085), vec3(.56, .40, .37), smoothstep(.55, 1., u)), .5);
  if (zn == 5) {
    float g = v * 2. - 1., cc = g * g, under = step(0., g), rag = vnoise(vec2(u * 60., cc * 14.)) * .6 + vnoise(vec2(u * 170., cc * 26.)) * .4; vec2 t = vec2(6.2 * pow(cc, .74) + .2, o.z); t += (vec2(vnoise(o.xz * 44.), vnoise(o.zx * 52.)) - .5) * vec2(.75, .008); vec3 f = tiles(t, .0190, .0022); float see = seen(vec2(t.x, t.y / .026)); c = grey * plume(f, see); high_ = (1. - under) * lap(f) * .0006;
    c = mix(c, white * (.90 + .10 * plume(f, see * .5)), under); c = mix(c, white, (1. - under) * smoothstep(.07, .035, cc + rag * .03) * (1. - uFold));
    // on the folded wing the feathers of the breast and the flank lie over its edges
    c = mix(c, white * (.95 + .06 * rag), uFold * max(smoothstep(.20, .10, cc + (rag - .3) * .20) * smoothstep(.50, .66, u), smoothstep(.86, .95, u + (rag - .4) * .12))); }
  if (zn >= 6 && zn <= 9) {
    float a = abs(v), barb = sin((u * 150. - a * 24.) * 3.1) * .5 + .5, shaft = smoothstep(.085, .02, a), edge = smoothstep(.70, 1., a), vane = smoothstep(-.9, .9, v); high_ = shaft * .0004 + barb * .00007;
    if (zn == 6) { float far = id / 9.; c = mix(grey * .96, vec3(.060, .066, .074), smoothstep(.30, .92, u) * (.45 + .50 * far)); float tip = smoothstep(.935, .950, u + .02 * a); if (id > 7.5) tip = max(tip, smoothstep(.72, .735, u - .02 * a) * smoothstep(.845, .830, u) * step(a, .86) * step(.12, a)); c = mix(c, white, tip); }
    if (zn == 7) c = mix(grey * .97, white, smoothstep(.80, .835, u + a * a * .03)); if (zn == 8) c = mix(grey, white, smoothstep(.80, .86, u + a * a * .05)); if (zn == 9) c = white * .97;
    float dim = zn == 9 ? .6 : 1., see = seen(vec2(v * .5, u * 2.)); c *= mix(1., .965 + .05 * barb, px) * (1. - .26 * dim * shaft * px) * (1. - .42 * dim * edge * see) * mix(1. - .20 * dim * see, 1. + .08 * dim * see, vane) * mix(.74, 1., smoothstep(.0, .5, u)); r = .7; }
  if (zn == 10) { float scale = abs(fract(u * 11.) - .5) * 2., old = vnoise(vec2(u * 9., v * 5. + o.x * 90.)); c = mix(vec3(.47, .215, .20), vec3(.36, .15, .145), smoothstep(.72, .98, scale) * px); c *= .82 + .3 * old; if (u > 1.9) c = vec3(.46, .21, .20) * (.8 + .3 * old); r = .48; high_ = -smoothstep(.8, 1., scale) * .0002; }
  // in its first year brown and mottled all over, every feather with a pale edge, and the bill dark; before that, from 1.5 on, grey down with spots
  if (uYoung > 0.) {
    float lum = dot(c, vec3(.33)), spot = vnoise(vec2(o.x * 95., atan(o.z, o.y) * 9.)) * .6 + vnoise(o.xz * 230. + o.y * 90.) * .4; vec3 b = mix(vec3(.100, .074, .052), vec3(.40, .335, .265), smoothstep(.34, .66, spot)); if (zn == 0) b = mix(b, vec3(.30, .245, .19), smoothstep(.12, .20, o.x) * .5);
    if (zn >= 5 && zn <= 9) b = mix(vec3(.082, .062, .046), vec3(.40, .34, .27), max(smoothstep(.62, .95, abs(v)) * .55, smoothstep(.30, .72, spot) * (zn == 5 ? .75 : .25))) * (.85 + .5 * lum); if (zn == 6) b *= .55; if (zn == 2) b = mix(vec3(.030, .026, .024), vec3(.30, .19, .15), smoothstep(.35, .0, u) * .7); if (zn == 10) b = vec3(.26, .17, .15) * (.8 + .4 * spot);
    if (uYoung > 1.5 && zn != 2 && zn != 10) b = mix(vec3(.36, .335, .30), vec3(.055, .048, .042), smoothstep(.60, .70, vnoise(vec2(o.x * 42., atan(o.z, o.y) * 4.)))) * (.85 + .3 * spot); c = b; r = .9; }
  return vec4(c, r); }`;

// The drawn sand lies up to 2 cm above or below its measured height. So feet, and the shade under them, are compared with it as if
// they were that much higher; where they are on the picture doesn't change
const above = (m, w) => `{ vec3 to_ = cameraPosition - ${w}; float far_ = length(to_); vec4 q_ = projectionMatrix * viewMatrix * vec4(${w} + to_ / far_ * min(${m} / max(.12, to_.y / far_), far_ * .3), 1.); gl_Position.z = q_.z / q_.w * gl_Position.w; }`;
// winter: 1 while the head is streaked. Every gull needs a material of its own, because its wings are folded or not
export function gullMaterial(winter) {
  const fold = { value: 0 }, young = { value: 0 }, mat = kitMaterial({
    key: 'gullNear', std: { side: THREE.DoubleSide }, vPars: 'attribute vec3 rest; varying vec3 vRest;', vMain: 'vRest = rest;',
    // light in the down along the outline; the sun also comes through open vanes, most where only one lies over another (thin_)
    finish: 'fine_ = 1. - smoothstep(.0010, .0042, length(fwidth(vRest))); vec4 s_ = gull(vColor.xyz, vRest); diffuseColor.rgb = s_.rgb; rough_ = min(s_.a, mix(1., .42, uWet)); if (!gl_FrontFacing) N = -N; if (!gl_FrontFacing && vColor.x > 5.9 && vColor.x < 9.9) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .80, .78), .62); if (vColor.x < 1.) { float rim_ = 1. - abs(dot(normalize(cameraPosition - vW), N)); diffuseColor.rgb = min(diffuseColor.rgb * (1. + .22 * rim_ * rim_), vec3(.86)); }',
    patch: { uniforms: { uWinter: winter, uFold: fold, uYoung: young }, vEnd: `if (color.x > 9.9 && color.y > .95 && position.y < -.10) ${above('.024', 'vW')}`, fPars: `varying vec4 vKit; varying vec3 vTone; ${SKIN}`, fNormal: 'float thin_ = vColor.x > 5.9 && vColor.x < 9.9 ? .15 * mix(1., 1. - uFold, step(vColor.x, 8.9)) : vColor.x > 4.9 && vColor.x < 5.9 ? .07 * (1. - uFold) : 0.; emi += diffuseColor.rgb * uSunCol * thin_ * max(-dot(N, uSun), 0.) * (1. - .8 * uCover); if (fine_ > .01) { vec3 p_ = -vViewPosition, x_ = dFdx(p_), y_ = dFdy(p_), a_ = cross(y_, normal), b_ = cross(normal, x_); float d_ = dot(x_, a_); vec3 g_ = sign(d_) * (dFdx(high_) * a_ + dFdy(high_) * b_); normal = normalize(abs(d_) * normal - g_ * fine_ * .8); }' },
  }); mat.userData.fold = fold; mat.userData.young = young; return mat;
}
// The shadow of its legs. The shadow of the sun begins 5 cm above the ground everywhere in the city, too high for a foot, and it
// swallows thin things: so the legs cast theirs from a little higher and a little thicker
export const gullShade = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); gullShade.customProgramCacheKey = () => 'gullShade';
gullShade.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 color;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (color.x > 9.9) { transformed.y += .05; transformed.xz += normal.xz * .007; }'); };
// The soft dark place on the ground where hardly any sky gets to: a wide faint one under the body and a small one under each foot.
// Without it a gull seems to float wherever it has no sharp shadow, in the shade, in the rain and at night
export class Footing extends Pool {
  constructor(scene, cap) {
    super(scene, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: `attribute vec4 tone; varying vec3 vP; void main(){ vP = vec3(position.xz * 2., tone.x); vec4 w = instanceMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; ${above('.020', 'w.xyz')} }`,
      fragmentShader: 'varying vec3 vP; void main(){ float a = max(0., 1. - dot(vP.xy, vP.xy)); gl_FragColor = vec4(0., 0., 0., a * a * vP.z); }' }), cap * 3, { cast: false }); this.m.receiveShadow = false; this.m.renderOrder = 2; this.dark = [0, 0, 0, 0];
  }
  // m: the drawn body, legs: its two legs with the place of each foot, floor: height of the ground, slope: how it rises to the east and to the north, swim: no feet to be seen,
  // firm: 1 on a wide surface, less near an edge, 0 on a head or a lamp, where a flat patch would hang in the air
  under(m, legs, floor, slope, swim, firm = 1) {
    if (firm < .2) return;
    const k = m.scale.x, x = m.position.x, y = -m.position.z, a = m.rotation.y, c = Math.cos(a), s = Math.sin(a), h = Math.max(0, m.position.y - floor) / k; if (h > 1) return;
    const along = slope[0] * c + slope[1] * s, across = slope[0] * s - slope[1] * c, spot = (X, Z, l, w, dark) => { if (dark < .01) return; this.dark[0] = dark; this.put(x + (X * c + Z * s) * k, y + (X * s - Z * c) * k, floor + .004 + (X * along + Z * across) * k, a, l * k, 1, w * k, this.dark, Math.atan(along), false, across * w * k); };
    spot(-.03 * firm, 0, (.46 + h * .5) * firm, (.24 + h * .5) * firm, .62 * (1 - h) ** 2.5); if (!swim) for (const { at } of legs) spot(at[0] + .028, at[2], .12, .10, .55 * Math.max(0, 1 - Math.max(0, h + at[1]) / .05));
  }
}
