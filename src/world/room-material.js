// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How a room you can walk into is lit and what its surfaces look like. The light is worked out for the room alone: its lamps, the
// daylight through its real windows, the sun when it reaches them, and what the walls throw back. It costs nothing until a room is open.
// Everything is in the room's own metres: x along the street front, y up from its floor, z out to the street (so inside is negative).
import * as THREE from 'three';
import { U, COMMON, closer } from '../core/shared.js'; import { count } from '../core/order.js';

// surfaces drawn in code; `run` is the way the grain goes: along x, y or z. A brace leans at 45 degrees from front to back
export const ROOM = { wood: 1, planks: 2, concrete: 3, plaster: 4, tiles: 5, copper: 6, crumbs: 7, leaf: 8, cloth: 9, boards: 10, brace: 11 };
export const RUN = { x: 0, y: Math.PI / 3, z: Math.PI * 2 / 3 };
export const LAMPS = 12, PANES = 4;                      // the most lamps and window openings of one room

const LIGHT = /* glsl */`
uniform vec3 uLamp[${LAMPS}]; uniform vec4 uPane[${PANES}]; uniform float uPaneAt[${PANES}]; uniform vec3 uRoom; uniform int uLamps_, uPanes; uniform vec3 uWall, uWarm; uniform sampler2D uFloor; uniform mat3 uTurn, uTurnBack; uniform vec3 uFrom;      // uTurn: from the world to the room
#define EYE (uTurn * (cameraPosition - uFrom))
varying vec3 vP, vL_;
// daylight outside the windows as seen from in here: the street and the sky over it
vec3 day_(vec3 out_){ vec3 s = skyBase(normalize(vec3(out_.x, .35, out_.z))); return (s * .85 + uSunCol * max(uSun.y, 0.) * .10) * (1. - .25 * uRain); }
float pane_(vec2 q, vec4 r, float soft){ vec2 a = smoothstep(r.xy - soft, r.xy + soft, q) * (1. - smoothstep(r.zw - soft, r.zw + soft, q)); return a.x * a.y; }
// what a shiny surface sees of the room in direction r
vec3 around_(vec3 p, vec3 r, float rough, vec3 day){
  vec3 k = vec3(r.x > 0. ? uRoom.x - p.x : p.x, r.y > 0. ? uRoom.y - p.y : p.y, r.z > 0. ? -p.z : uRoom.z + p.z) / max(abs(r), vec3(1e-3)); float t = min(k.x, min(k.y, k.z)); vec3 h = p + r * max(t, 0.);
  vec3 c = t == k.y ? (r.y > 0. ? vec3(.055, .032, .018) : vec3(.10, .09, .08)) : uWall * mix(.16, .30, smoothstep(0., uRoom.y, h.y)); c *= uWarm;
  if (r.z > .02) ${count('i', 'uPanes', PANES)} float s = (uPaneAt[i] - p.z) / r.z; if (s > 0.) { vec3 q = p + r * s; c = mix(c, day * 1.1, pane_(q.xy, uPane[i], .03 + rough * s * .5)); } }
  float tight = mix(900., 14., sqrt(rough)); ${count('i', 'uLamps_', LAMPS)} vec3 v = uLamp[i] - p; float l = length(v); c += uWarm * pow(max(dot(r, v / l), 0.), tight) * mix(7., .35, sqrt(rough)); }
  return c;
}
// all the light that falls on a spot. shade: how much of the lamps, and of the rest, is not blocked by furniture
vec3 room_(vec3 p, vec3 n, vec3 day, vec2 shade){
  vec3 lamp = vec3(0.); ${count('i', 'uLamps_', LAMPS)} vec3 v = uLamp[i] - p; float d = dot(v, v), l = sqrt(d), down = v.y / l; lamp += uWarm * (smoothstep(.30, .80, down) * 2.1 + .06) * max(dot(n, v) / l * .85 + .15, 0.) / (d + .35); }
  vec3 sky_ = vec3(0.); ${count('i', 'uPanes', PANES)} vec4 r = uPane[i]; float wide = r.z - r.x, area = wide * (r.w - r.y) * .5; for (int k = 0; k < 2; k++) { vec3 v = vec3(r.x + wide * (.25 + .5 * float(k)), (r.y + r.w) * .5, uPaneAt[i]) - p; float d = dot(v, v), l = sqrt(d); sky_ += max(dot(n, v) / l * .8 + .2, 0.) * max(v.z / l, 0.) * area / (3.14 * d + area); } }
  float deep = clamp(-p.z / uRoom.z, 0., 1.), edge = min(min(p.x, uRoom.x - p.x), uRoom.z + p.z), corner = mix(.62, 1., smoothstep(0., .7, edge + step(.5, abs(n.x) + abs(n.z)) * 9.)) * mix(.55, 1., smoothstep(-.02, .5, p.y + step(.5, abs(n.y)) * 9.)) * mix(1., .72, smoothstep(uRoom.y - .6, uRoom.y, p.y));
  vec3 back = mix(vec3(1.), uWall * 1.7, .65) * (uWarm * mix(.21, .15, abs(n.y)) * (1. - .25 * step(.5, n.y)) + day * mix(.13, .05, deep)); vec3 e = lamp * shade.x + sky_ * day * 2.1 * mix(shade.y, 1., .3) + back * corner * shade.y;
  if (uSun.y > .02 && uNight < .5) { vec3 s = uTurn * uSun; if (s.z > .04 && dot(n, s) > 0.) ${count('i', 'uPanes', PANES)} float t = (uPaneAt[i] - p.z) / s.z; vec2 q = (p + s * t).xy; float a = pane_(q, uPane[i], .012 + t * .004); if (a > 0.) { float bar = abs(fract((q.x - uPane[i].x) / 1.24 + .5) - .5) * 1.24; a *= smoothstep(.02, .045, bar); e += uSunCol * dot(n, s) * a * .55 * cityShadow(vW + uSun * (t + .6)) * (1. - uCover * uCover) * shade.y; } } }
  return e;
}`;

const SURFACE = /* glsl */`
float finish = floor(vKit.w + .001), run = finish > 0. ? floor((vKit.w - finish - .05) / .3 + .5) : 0.; vec3 col = vTint, n = normalize(vN), bump = vec3(0.); float rough = vKit.x, metal = vKit.y, dist = length(vW - cameraPosition), fine = 1. - smoothstep(4., 11., dist); if (!gl_FrontFacing) n = -n;
vec3 g = finish == 11. ? vec3(vP.y + (run < .5 ? 1. : -1.) * vP.z, vP.y - (run < .5 ? 1. : -1.) * vP.z, vP.x * 1.4) * .71 : run < .5 ? vP.xyz : run < 1.5 ? vP.yzx : vP.zxy, gn = abs(run < .5 ? n.xyz : run < 1.5 ? n.yzx : n.zxy); float across = finish == 11. ? (abs(n.x) > .6 ? g.y : g.z) : gn.y > gn.z ? g.z : g.y; vec2 shade = vec2(1.);
vec2 q = abs(n.y) > .6 ? vP.xz : abs(n.x) > abs(n.z) ? vP.zy : vP.xy;
if (finish == 1. || finish == 11.) { float id = h21(floor(vTint.rg * 977.)), r = vnoise(vec2(g.x * 1.1 + id * 40., across * 26.)) * .6 + vnoise(vec2(g.x * 5., across * 120.)) * .4 * fine; if (gn.x > .7 && finish == 1.) r = .5 + .5 * sin(length(g.yz * vec2(70., 74.)) * 1.7 + vnoise(g.yz * 30.) * 2.); col *= mix(.62, 1.28, r); float crack = smoothstep(.80, .86, vnoise(vec2(g.x * .9 + id * 9., across * 17.))) * .55; col *= 1. - crack; rough += .12 * r; }
else if (finish == 2. || finish == 10.) { float w = finish == 2. ? .135 : .19, b = across / w, i = floor(b), k = h21(vec2(i, finish)), e = abs(fract(b) - .5) * 2., j = floor(g.x / 1.9 + k * 7.), t = h21(vec2(i + 3., j)); float end_ = abs(fract(g.x / 1.9 + k * 7.) - .5) * 2.; float r = vnoise(vec2(g.x * 1.6 + t * 60., across * 30.)) * .65 + vnoise(vec2(g.x * 7. + t * 9., across * 150.)) * .35 * fine; vec3 tone = finish == 2. ? mix(mix(vec3(1.25, 1.1, .92), vec3(.62, .55, .50), t), vec3(.95, 1.02, 1.0), step(.82, t)) : vec3(mix(.78, 1.12, t)); col *= tone * mix(.68, 1.22, r); float gap = smoothstep(.93, .985, e) + smoothstep(.992, .998, end_); col *= 1. - .75 * min(gap, 1.) * (1. - smoothstep(9., 22., dist)); if (finish == 2.) { vec2 nail = vec2((1. - end_) * .95 - .05, (fract(b) - .5) * w); nail.y = abs(nail.y) - .035; col *= 1. - .6 * smoothstep(.006, .003, length(nail)) * fine; } rough += .15 * (r - .5); }
else if (finish == 3.) { float a = fbm(vP.xz * .55 + 3.), b = vnoise(vP.xz * 9.), c = vnoise(vP.xz * 70.) * fine; col *= .62 + .55 * a + .12 * b + .16 * (c - .5); col = mix(col, vec3(.30, .28, .25), step(.86, vnoise(vP.xz * 130.)) * .35 * fine); vec2 s = abs(fract(vP.xz / vec2(3.5, 3.) + vec2(.02, .3)) - .5) * vec2(3.5, 3.); float cut = min(1.75 - s.x, 1.5 - s.y); col *= 1. - .5 * smoothstep(.006, .002, cut) * (1. - smoothstep(6., 16., dist)); float wear = smoothstep(.45, .75, fbm(vP.xz * .8 + 11.)); rough = mix(.30, .50, wear) + .06 * b; vec4 f = texture2D(uFloor, vec2(vP.x / uRoom.x, -vP.z / uRoom.z)); shade = f.rg; }
else if (finish == 4.) { float a = fbm(q * 1.3 + 5.), b = vnoise(q * 11.); col *= .90 + .16 * a + .05 * b; bump = vec3(b - .5) * .05 * fine; }
else if (finish == 5.) { vec2 s = q / vec2(.075, .20), i; s.y += .5 * mod(floor(s.x), 2.); i = floor(s); vec2 e = abs(fract(s) - .5) * 2.; float k = h21(i), line = max(smoothstep(.90, .97, e.x), smoothstep(.965, .99, e.y)) * (1. - smoothstep(5., 14., dist)); col *= mix(.62, 1.45, k * k); col = mix(col, vec3(.40, .37, .32), line * .8); rough = mix(.10 + .1 * h11(k * 31.), .8, line); bump = (vec3(h21(i + 7.), h21(i + 13.), h21(i + 19.)) - .5) * .16 * (1. - line); }
else if (finish == 6.) { float r = vnoise(vec2(vP.y * 160., atan(n.z, n.x) * 3.)); col *= .9 + .2 * r * fine; rough += .08 * r; }
else if (finish == 7.) { float a = vnoise(vP.xz * 90. + vP.y * 40.), b = vnoise(q * 30.); col *= .7 + .5 * a * b + .2 * b; }
else if (finish == 8.) { col *= .75 + .5 * vnoise(vP.xz * 14. + vP.y * 9.); }
else if (finish == 9.) { col *= .86 + .22 * vnoise(q * vec2(260., 90.)) * fine + .06 * vnoise(q * 7.); }
#ifdef WRITING
vec4 ink = texture2D(uText, vUv_); col = pow(ink.rgb, vec3(2.2)); if (ink.a < .03) discard; cover = ink.a;
#endif
vec3 day = day_(vL_), v = normalize(vP - EYE), N = normalize(n + bump), R = reflect(v, N); float up = max(dot(-v, N), 0.), fres = pow(1. - up, 5.);
vec3 light_ = room_(vP, N, day, shade), glow = vTint * vKit.z * 1.9; vec3 f0 = mix(vec3(.04), col, metal), spec = around_(vP, R, clamp(rough, .02, 1.), day) * (f0 + (max(vec3(1. - rough), f0) - f0) * fres) * mix(1., .35, rough * (1. - metal)) * mix(shade.y, 1., .35);
vec3 c = col * (1. - metal) * light_ + spec + col * metal * light_ * .10 + glow; c += col * uBeam.w * max(dot(N, uTurn * normalize(uBeam.xyz - vW)), 0.) * smoothstep(.86, .985, dot(normalize(vW - uBeam.xyz), uBeamDir)) * 3. / (4. + dot(vW - uBeam.xyz, vW - uBeam.xyz) * .16);`;

const VERT = /* glsl */`attribute vec3 color; attribute vec4 kit; varying vec3 vN, vTint, vW; varying vec4 vKit; varying vec3 vP, vL_; uniform mat3 uTurnBack;
#ifdef WRITING
varying vec2 vUv_;
#endif
void main(){ vP = position; vN = normal; vTint = color; vKit = vec4(mod(kit.x, 2.), kit.yzw); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vL_ = uTurnBack * vec3(0., 0., 1.); 
#ifdef WRITING
vUv_ = uv;
#endif
gl_Position = projectionMatrix * viewMatrix * w; ${closer('floor(kit.x * .5)')} }`;
const END = 'gl_FragColor = vec4(c, cover);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// `own` holds the uniforms of one room, see Room in rooms.js
export const roomMaterial = (own, text) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...own, ...(text && { uText: { value: text } }) }, defines: text ? { WRITING: 1 } : {}, side: text ? THREE.DoubleSide : THREE.FrontSide, transparent: !!text, polygonOffset: !!text, polygonOffsetFactor: -1, polygonOffsetUnits: -2, vertexShader: VERT,
  fragmentShader: `varying vec3 vN, vTint, vW; varying vec4 vKit; \n#ifdef WRITING\nvarying vec2 vUv_; uniform sampler2D uText;\n#endif\nfloat cover = 1.;\n${COMMON}${LIGHT}\nvoid main(){ ${SURFACE} ${END} }`,
});

// The panes themselves: clear, with the street mirrored in them from outside and the lit room from inside.
export const paneMaterial = (own) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...own }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec3 vP, vN, vW, vL_; uniform mat3 uTurnBack; void main(){ vP = position; vN = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vL_ = uTurnBack * vec3(0., 0., 1.); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vN, vW; ${COMMON}${LIGHT}
    void main(){ vec3 v = normalize(vP - EYE), n = normalize(vN); if (dot(v, n) > 0.) n = -n; float f = .05 + .95 * pow(1. - abs(dot(v, n)), 5.); vec3 r = reflect(v, n), c;
      if (abs(n.z) > .5 ? n.z > 0. : EYE.z > -.9) { vec3 w = uTurnBack * r; float az = atan(w.z, w.x), lim = mix(.12, .75, vnoise(vec2(az * 7., 3.))); c = skyBase(w) * mix(mix(.16, .05, uNight) * (.7 + .6 * vnoise(vec2(az * 22., w.y * 26.))), 1., smoothstep(lim - .02, lim + .02, w.y)); f = min(1., f * 1.6); }
      else c = around_(vP, r, .02, day_(vL_)) * .8;
      gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor = vec4(gl_FragColor.rgb * f, f * .9 + .03); }`,
});
