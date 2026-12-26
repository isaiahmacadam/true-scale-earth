// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Sea and lakes: waves, moving ripples, sky and skyline reflections, city lights at night. The waves themselves are in swell.js,
// the ruffles the wind makes in ruffle.js, and what stirs the water near you in ripples.js. Close to the viewer the sea is a fine round net that really goes up and down (net.js);
// further out it is flat.
import * as THREE from 'three';
import { U, COMMON, VERTEX } from '../core/shared.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COUNT, FINE, SWELL, WAKE, WAKES, phases, sea, settle, wakes } from './swell.js';
import { CELL, N, RIPPLES } from './ripples.js';
import { SLICES, Shores, net } from './net.js';
import { RUFFLE, Ruffle } from './ruffle.js';
import { MIRROR, tall } from './mirror.js'; import { PAST } from './past.js'; import { GLITTER } from './glitter.js';
import { SHOW, SHOWN } from './show.js';
import { COMING, SHORE, SURF, Shore } from './shore.js';
import { FIRE } from './fireworks.js'; import { Sight } from '../core/sight.js';
export { breeze, swell } from './swell.js';

// uSwell and uShelter: the waves, uFine: middle of the fine water and its radius, uNet: one bit for each slice of it that is there (net.js), uRipple: wakes and rings, all read through the
// functions in SWELL and RIPPLES
export const SEA = { uSwell: { value: Array.from({ length: COUNT }, () => new THREE.Vector4()) }, uShelter: { value: null }, uShelterAt: { value: new THREE.Vector4() }, uFine: { value: new THREE.Vector3(0, 0, FINE) }, uNet: { value: 0 }, uRipple: { value: null }, uRippleAt: { value: new THREE.Vector4() }, uRuffle: { value: null }, uGone: { value: [0, 1, 2].map(() => new THREE.Vector2()) }, uVeer: { value: sea.veer }, uBoat: { value: Array.from({ length: WAKES * 2 }, () => new THREE.Vector4()) }, uTall: U.uTall };
const tex = (data, w, h, format, type, filter) => { const t = new THREE.DataTexture(data, w, h, format, type); t.magFilter = t.minFilter = filter; t.needsUpdate = true; return t; };
const both = ({ map, room }) => { const o = new Uint8Array(map.length * 2); for (let i = 0; i < map.length; i++) { o[i * 2] = map[i]; o[i * 2 + 1] = room[i]; } return o; };
// once the city's height maps are there
export function fill(sky, ripples, set) { SEA.uTall.value = tall(sky); shore = new Shore(sky.sea); land = new Shores(sky); const s = settle(sky, set); SEA.uShelter.value = tex(both(s), s.w, s.h, THREE.RGFormat, THREE.UnsignedByteType, THREE.LinearFilter); SEA.uShelter.value.unpackAlignment = 1; SEA.uShelterAt.value.set(s.x, s.y, 1 / (s.w * s.cell), 1 / (s.h * s.cell)); SEA.uRipple.value = tex(ripples.data, N, N, THREE.RGBAFormat, THREE.FloatType, THREE.NearestFilter); }
let seen = 0, wind = null, shore = null, land = null;
export const sight = new Sight();      // is any water in sight? Whoever makes a surface of water has it asked
// tell(wave) is called whenever a small wave breaks on the beach near the viewer
export function listen(tell) { if (shore) shore.heard = tell; }
// the map of the beaches, once it is loaded
export const chart = (d) => shore.chart(d);
// every frame before it is drawn, with the camera's place: x east, y north
export function flow(renderer, t, ripples, x, y, fine) { wind ||= new Ruffle(renderer, sea.base); wind.update(t, sight.any(renderer)); SEA.uRuffle.value = wind.rt.texture; SEA.uGone.value = wind.gone; shore?.update(t, x, y, sea.rough); wakes.lay?.(SEA.uBoat.value, x, y, Math.min(.1, t - sea.t)); sea.t = t; phases(SEA.uSwell.value); SEA.uVeer.value = sea.veer; SEA.uFine.value.set(x, -y, FINE); if (land) { land.around(x, y); SEA.uNet.value = land.mask; } fine.position.x = x; fine.position.z = -y; if (seen !== ripples.version) { seen = ripples.version; SEA.uRipple.value.needsUpdate = true; } SEA.uRippleAt.value.set(ripples.x, ripples.y, 1 / CELL, ripples.awake > 0 ? 1 : 0); }

// kind: 'fine' for the round mesh near the viewer, 'sea' for the flat sea around it, 'lake'
export function waterMaterial(kind = 'lake') {
  return new THREE.ShaderMaterial({
    defines: { [kind.toUpperCase()]: 1 }, uniforms: Object.assign(Object.create(null), U, SEA, SHORE, SHOW, FIRE),
    vertexShader: `varying vec3 vW;
      #ifdef LAKE
      attribute float open; varying float vOpen;
      #endif
      ${VERTEX} ${SWELL} ${RIPPLES} ${SURF} ${COMING}
      void main(){ vec4 w = modelMatrix * vec4(position, 1.);
        #ifdef FINE
        vec4 b = beachAt(vec2(w.x, -w.z)); w.y += (swell(w.xz, distance(w.xz, uFine.xy)) + ripples(w.xz).x) * mix(1., smoothstep(-1., 16., b.y), min(b.x * 3., 1.)); if (b.x > .02 && b.y < 60.) w.y += coming(vec2(w.x, -w.z), b.y, b.x, b.z).x;
        #endif
        #ifdef LAKE
        vOpen = open;
        #endif
        vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW;
      #ifdef LAKE
      varying float vOpen;
      #endif
      uniform uint uNet; uniform vec4 uFireAt[3]; uniform vec3 uFireCol[3]; uniform float uFire; ${COMMON} ${SWELL} ${WAKE} ${RIPPLES} ${RUFFLE} ${MIRROR} ${PAST} ${SHOWN} ${SURF} ${COMING}
      const vec3 CLEAR = vec3(.70, .42, .58);      // how fast the water of the harbour swallows red, green and blue, for each metre of the way
      ${GLITTER}
      // Whitecaps: crests that break in the open wind, a few in a gentle breeze, everywhere in a strong one. Each one tears up, trails off
      // down the wind and is gone after some seconds. Where one is smaller than a dot of the picture it becomes a paler spot instead.
      float caps(vec2 p, float dist, float down){
        float much = smoothstep(4.5, 15., uWind.z * exposed(p)) * .6, o = 0.; if (much < .002) return 0.; vec2 w = downwind(p); much *= .35 + 1.3 * smoothstep(.3, .7, vnoise(w * vec2(.021, .009) - uTime * .02)); w.x += (vnoise(w * .23) + vnoise(w * .9) * .3) * 2.6; float dot_ = dist * .0011, tall_ = dot_ / max(down, .10);
        for (int i = 0; i < 2; i++) {
          float size = i == 0 ? 13. : 7.3; vec2 q = w / size + vec2(-uTime * .055, float(i) * 3.7), c = floor(q), h = h22(c + float(i) * 17.); float t = uTime * .21 + h.x * 9., n = floor(t); t -= n; vec2 r = h22(c * 1.31 + n * 5.17); if (r.x > much) continue;
          vec2 d = (fract(q) - .5 - (h - .5) * .36) * size; float long_ = size * (.05 + .13 * r.y * r.y), thin = long_ * (.20 + .55 * t), wide = max(thin, tall_), side = max(long_, dot_); d.x += d.y * d.y * .06; o += exp(-d.x * d.x / (wide * wide) - d.y * d.y / (side * side)) * thin * long_ / (wide * side) * smoothstep(0., .06, t) * (1. - t) * (1. - t);
        }
        return min(o * 1.6, .9) * (dist < 200. ? mix(1.5 * smoothstep(.3, .66, vnoise(p * vec2(2.1, 2.9)) * .55 + vnoise(p * 8.7) * .45), 1., smoothstep(70., 200., dist)) : 1.);
      }
      void main(){
        #ifdef SEA
        { vec2 d = vW.xz - uFine.xy; if (length(d) < uFine.z - 40. && (uNet >> (int(floor(atan(-d.y, d.x) / 6.2832 * ${SLICES}. + ${SLICES}.)) % ${SLICES}) & 1u) == 1u) discard; }      // so much overlap because this plane is 120 km wide: a place on it is known to a few metres only, and the bright sky showed through the gap as thin lines below the horizon
        #endif
        vec3 v = vW - cameraPosition; float dist = length(v); v /= dist; vec2 p = vW.xz;
        float flat_ = 1., foam = 0., surf = 0.;
        #ifdef FINE
        float far = distance(p, uFine.xy); flat_ = smoothstep(uFine.z * .45, uFine.z * .95, far);
        #endif
        #ifdef LAKE
        float wide = .38 * vOpen, room = 1.;
        #else
        vec2 at_ = sheltered(p); float wide = at_.x, room = at_.y;
        #endif
        vec3 q3 = ruffle(p, flat_, wide, room); if (dist < 45.) q3 += ruffleLayer(p, 2.31, 2.2, 2., .6 * mix(.55, 1., room)) * (1. - smoothstep(12., 45., dist));
        #ifdef LAKE
        q3 *= vec3(vec2(mix(.30, 1., vOpen)), mix(.10, 1., vOpen));
        #endif
        vec2 g = q3.xy; float s2 = q3.z + .0005;
        #ifdef FINE
        vec4 q = ripples(p); g += swellSlope(p, far) + q.zw; foam = q.y;
        #endif
        float shallow = 0., high = 0., rears = 0., thin = 0.; vec4 sh = vec4(0., 99., 9., 0.); vec2 c0 = vec2(p.x, -p.y);
        #ifndef LAKE
        vec3 wk = wake(p, dist * .0011 / max(-v.y, .02)); g += wk.xy; foam = max(foam, wk.z * .95);
        // near a beach: calmer, the small waves that come in, and the bottom that shows through
        sh = beachAt(c0); shallow = sh.x * (1. - smoothstep(30., 60., sh.y)); if (shallow > .01) { vec2 to = vec2(beachAt(c0 + vec2(3., 0.)).y - beachAt(c0 - vec2(3., 0.)).y, beachAt(c0 + vec2(0., 3.)).y - beachAt(c0 - vec2(0., 3.)).y); to /= max(length(to), .5);
          float calm = mix(1., .4, sh.x * (1. - smoothstep(1., 14., sh.y))); g *= calm; s2 *= calm * calm;
          #ifdef FINE
          grain = 1. - smoothstep(4., 20., dist); vec3 w = coming(c0, sh.y, sh.x, sh.z) * (1. - flat_); g -= vec2(to.x, -to.y) * clamp(w.y, -.7, .7); surf = w.z; high = w.x; rears = smoothstep(.03, .15, high);
          #endif
        }
        #endif
        if (uRain > 0. && dist < 60.) { vec2 q = p * 2., ic = floor(q), o = h22(ic); float t = fract(uTime * 1.3 + o.x * 9.); vec2 dd = fract(q) - .3 - o * .4; float r = length(dd); g += normalize(dd + 1e-4) * sin((r - t * .5) * 40.) * exp(-abs(r - t * .5) * 22.) * (1. - t) * .35 * uRain; }
        // of rough water one sees mostly the slopes that lean towards the eye, the more so the flatter one looks across it
        float sd = sqrt(s2); vec2 lean = normalize(v.xz + 1e-5) * min(s2 / max(-v.y, .05), .16); vec3 n = normalize(vec3(-g.x - lean.x, 1., -g.y - lean.y)), r = reflect(v, n); r.y = abs(r.y) + .01; float f = .02 + .98 * pow(1. - clamp(dot(-v, n), 0., 1.), 5. * exp(-2.69 * sd)) / (1. + 22.7 * s2 / sqrt(sd));
        vec3 sky = skyMap(r, clamp(log2(float(textureSize(uSky, 0).x) * sd * .42), 1., 7.)).rgb; if (uFog.x > 0.) sky = fogged(sky, vW, vW + r * 5000.); float cs = cityShadow(vW + vec3(0., .5, 0.)) * cloudShade(vW);
        // what stands around: from the picture itself, see past.js, and what lies outside of it from the map of the city, see mirror.js
        // From high up the picture tells too little about the mirror's view from below: there the map alone answers.
        float bent = mix(.55, .4, smoothstep(15., 120., dist)), veil_ = smoothstep(20., 90., dist), seen_ = 1. - smoothstep(9., 24., cameraPosition.y - vW.y); vec3 rr = reflect(v, normalize(vec3(-g.x * bent, 1., -g.y * bent))); rr = normalize(vec3(rr.x, max(rr.y, .004), rr.z)); vec2 at; bool low_; float soft = .03 + max(sd, .06) * .7, far_ = .6; vec4 pic = vec4(0.);
        if (seen_ > 0. && veil_ == 0.) pic = pictured(vW, rr, soft, far_);
        // far away every dot of the screen holds many ripples: a few rays as they lean, instead of one that hits or misses by chance, or the water is full of flecks
        else if (seen_ > 0.) { float b_ = bent * (1. - .75 * veil_), way_; vec2 to_ = normalize(v.xz) * max(sd, .05) * .8 * veil_; for (int i = 0; i < 4; i++) { vec2 g_ = g * b_ - to_ * (float(i) * .42 - .1); vec3 r_ = reflect(v, normalize(vec3(-g_.x, 1., -g_.y))); r_.y = max(r_.y, .004); vec4 q = pictured(vW, normalize(r_), soft, way_); pic += vec4(q.rgb * q.a, q.a) * .25; if (i == 1) far_ = way_; } pic.rgb /= max(pic.a, 1e-4); }
        if (seen_ < 1.) { pic.a *= seen_; far_ = .6; }
        vec3 met = vec3(0.); if (pic.a < .99 && far_ > 0.) met = mirrored(vW, rr, soft, far_, at, low_); float hit = met.x, t = met.y, hy = met.z;
        if (hit > .02 && seen_ > 0.) { vec4 q = picturedAt(vec3(at.x + uExt.x, hy, -at.y - uExt.y), vW.y, soft, t, hit) * vec4(1., 1., 1., seen_); float all = pic.a + q.a * (1. - pic.a); pic = vec4((pic.rgb * pic.a + q.rgb * q.a * (1. - pic.a)) / max(all, 1e-4), all); }
        if (hit > .02) { vec2 all_ = uExt.zw - uExt.xy, d_ = normalize(vec2(rr.x, -rr.z) + 1e-5); vec4 m = texture2D(uMaps, at / all_), wall = texture2D(uTone, (at + d_ * 2.) / all_); float tree = low_ ? 0. : step(m.g * 255. + .5, m.b * 52.); vec3 air = mix(uHorizon, uZenith, .4);
          // walls in their own colour and the sky in their windows, trees green; what is low is a wall of stone, or the pale hull of a boat where there is no ground behind it
          float light_ = wall.r * wall.r, warm_ = wall.g * 2. - 1.; light_ *= light_; vec3 c = mix(light_ * vec3(1. + .42 * warm_, 1., 1. - .55 * warm_), vec3(.25, .33, .38), wall.b * .6); if (low_) c = mix(vec3(.62, .63, .63), mix(vec3(.40, .375, .33), vec3(.14, .105, .045), .75 * smoothstep(1.9, 1.2, hy)), step(.004, max(wall.a, texture2D(uTone, (at + d_ * 9.) / all_).a)));      // weed grows on the stone up to the tide line
          vec3 stone_ = c;
          c = mix(c * (air * .8 + uSunCol * .13), vec3(.05, .08, .035) * (uHorizon * .7 + uSunCol * .12), tree);
          // lit windows and lamps, drawn out into upright streaks by the ripples: narrow across, long down
          float wide_ = max(3.2, (dist + t) * .007), lit = floor(log2(wide_)), more = fract(log2(wide_)); lit = exp2(lit); vec2 e = vec2(lit, lit * 2.); float win = mix(vnoise(at / e.x + hy / 40.), vnoise(at / e.y + hy / 40.), more) * .62 + vnoise(at / 31. + 7. + hy / 60.) * .38; c = c * (1. - .55 * uNight) + (1. - tree) * (low_ ? 0. : 1.) * uNight * vec3(1., .66, .36) * (.02 + 1.2 * win * win * win * win * mix(1.25, .55, smoothstep(0., 90., hy))) * mix(1., .55, smoothstep(200., 900., t));
          // walls of quays, docks and hulls in the light of the lamps around them, as lampLight() shines on what faces the water: mostly thrown back from the ground
          if (low_ && uNight > .02) c += stone_ * lampHue(vec2(at.x + uExt.x, -at.y - uExt.y)) * (lampSum(textureLod(uLamps, at / all_, 1.).r) * .25 + min(textureLod(uLamps, at / all_, 4.).r, .26) * .5) * uNight;
          if (uNight > .02) { vec4 lit_ = shown(vec3(at + uExt.xy, hy)); c = mix(c, lit_.rgb * (.45 + 1.1 * win), min(lit_.a, 1.) * uNight); }      // buildings lit in changing colours
          sky = mix(sky, c, hit * .8 * (1. - smoothstep(300., 3500., t))); }
        // What comes out of the water. The bent ray that enters it dives less where the surface leans towards the eye: it stays near the light, so
        // crests are paler and greener than troughs, most of all against the sun, whose light is spread mainly forwards. Shadows on murky water are soft.
        // More sun gets in through the side of a ripple that faces it (into): looking straight down, where water mirrors next to nothing, that shows them.
        vec3 in_ = refract(v, normalize(vec3(-g.x, 1., -g.y)), .75); float dive = max(-in_.y, .05), up_ = vW.y - uSea, on = max(dot(v, uSun), 0.); on *= on; on *= on;
        float pale = clamp(.5 + 2.2 * (sqrt(1. - .56 * (1. - v.y * v.y)) - dive) + .5 * up_, 0., 1.3); float into = clamp(1. - 4. * dot(g, uSun.xz) / max(uSun.y, .4), .2, 2.8); vec3 light = uHorizon * .9 + uSunCol * mix(.55, 1., cs) * (.12 * into + .22 * on * pale * (1. - uCover));
        vec3 deep = mix(vec3(.010, .034, .036), vec3(.030, .060, .055), pale) * light * (1. - uNight * .75);
        #ifndef LAKE
        deep *= mix(vec3(1.35, .80, .68), vec3(1.), room);      // a small basin is murky: less of the clear green of the open sea
        // under foam the water is full of bubbles, which throw the light back before the water can swallow it: milky green around whitecaps and behind boats
        float cap = caps(p, dist, -v.y) * (1. - shallow); surf = max(surf, cap); deep = mix(deep, vec3(.052, .120, .105) * light * (1. - uNight * .75), min(foam * 1.8 + cap * 1.5, 1.) * .75);
        #endif
        #ifdef LAKE
        deep *= mix(vec3(.62, .46, .30), vec3(1.), vOpen * vOpen);      // lakes in the woods are brown from leaves, larger ones still olive
        #endif
        deep += uNight * vec3(.0021, .0026, .0034);      // the glow of the city, from all over the sky
        if (uNight > .02) { vec2 u = cityUV(vW); vec4 l_ = textureLod(uLamps, u, 3.); if (inCity(u)) deep += (1. - smoothstep(14., 40., l_.g / max(l_.r, 1e-4) - vW.y)) * vec3(.019, .025, .018) * lampHue(p) * (lampSum(textureLod(uLamps, u, 2.).r) + min(textureLod(uLamps, u, 4.).r, .26)) * uNight * (1. - f); }      // and of the lamps beside it, thrown back by the murky water. Lamps on a high bridge don't reach it
        if (shallow > .01) {
          // the bottom: sand in ripples with dark patches, seen bent through the surface, under a moving net of light; the water over it is murky and green
          float down = max(sh.z + up_, 0.) + .03, way = down * (1. + 1. / sqrt(1. - .56 * (1. - v.y * v.y))); vec2 b = c0 + vec2(v.x, -v.z) * down * .8 / max(-v.y, .35) + vec2(-g.x, g.y) * down * .6; vec3 sun = uHorizon * .9 + uSunCol * .3 * mix(.35, 1., cs) * max(uSun.y, 0.);
          float near = 1. - smoothstep(25., 90., dist), net = near > 0. ? 1. - abs(vnoise(b * 1.5 + uTime * .23) + vnoise(b.yx * 1.9 - uTime * .19) - 1.) * 2.4 : 0.; vec3 bed = vec3(.200, .162, .112) * mix(.62, 1.1, smoothstep(.3, .62, vnoise(b * .16) * .7 + vnoise(b * .9) * .3)) * (1. + near * .13 * smoothstep(.35, .65, vnoise(b * .31 + 4.)) * sin(sh.y * 17. + vnoise(b * .55) * 14. + vnoise(b * 2.1) * 4.));
          bed *= 1. + near * max(net, 0.) * net * 1.5 * cs * uSun.y * (1. - uCover) * smoothstep(.02, .35, down); deep = mix(deep, vec3(.050, .066, .046) * sun, shallow * exp(-sh.y * .045)); deep = mix(deep, bed * sun * (1. - uNight * .6), exp(-way * CLEAR) * shallow); }
        #ifdef FINE
        // light shines through a wave that rears up, the more the less water is in the way: across it at this height, and longer for a ray that dives below its foot
        if (rears > 0.) { float l = thick + (2. * thick * thick + .5 * bulk) * dive / (length(in_.xz) * high) + .25; vec3 behind = skyMap(normalize(vec3(v.x, abs(v.y) + .12, v.z)), 4.).rgb * .8 + uSunCol * cs * (1. - uCover) * (.04 + .3 * on); deep = mix(deep, behind, exp(-l * CLEAR * 1.6) * rears); thin = exp(-l * 3.) * rears; }
        #endif
        // the picture already holds the haze of the whole way, so it is added at the very end. Ripples that lean away show the far shore longer than the sky, and at night
        // the eye, used to the dark, sees more of it in the black water
        float calm_ = .02 + .98 * pow(1. - clamp(-v.y, 0., 1.), 5. - 1.6 * uNight), own_ = min(mix(f, calm_, .75) * (1.15 + .35 * uNight), .65) * pic.a; vec3 c = mix(deep, sky, max(f - own_, 0.) / (1. - own_)); float cover_ = 1.;
        c += glitter(v, uSun, g, s2, uSunCol) * cs * (1. - uCover) + glitter(v, uMoon, g, s2, vec3(.62, .74, 1.) * .16 * abs(uMoonLit)) * (uMoon.y > .12 ? cs : 1.) * uNight * (1. - uCover);
        #ifndef LAKE
        // fireworks: a burst is a wide light, so its path on the water is wide too
        if (uFire > 0.) for (int i = 0; i < 3; i++) { vec3 to = uFireAt[i].xyz - vW; float l = length(to), w = uFireAt[i].w / l; c += glitter(v, to / l, g, s2 + w * w * .22, uFireCol[i] * w * w * 80.) * uNight; }
        #endif
        #ifndef LAKE
        if (foam > .003) { float n = vnoise(p * 3.1) * .6 + mix(vnoise(p * 9.3 + 5.), vnoise(p * .9), smoothstep(30., 110., dist)) * .4; float k = smoothstep(.78 - foam * .85, 1.2 - foam * .45, n) * min(.85, foam * 2.2); cover_ *= 1. - k; c = mix(c, (uHorizon * .8 + uSunCol * .42 * cs) * .92 + uNight * .012, k); }
        #endif
        if (surf > .003) c = mix(c, (mix(uHorizon, uZenith, .45) * .9 + uSunCol * .3 * cs * max(mix(uSun.y, (dot(n, uSun) + .5) / 1.5, shallow * .8), .1)) * (1. - .25 * uCover) * (1. - shallow * (.35 * vnoise(p * 3.7 + uTime * .8) + rears * (.08 + .22 * vnoise(vec2(p.x + p.y, p.x - p.y) * 5.3 + vnoise(p * 2.9) * 2. - uTime)))) + thin * uSunCol * cs * (1. - uCover) * (.05 + .25 * on) + uNight * .010, min(surf, 1.) * .92); cover_ *= 1. - min(surf, 1.) * .92;
        gl_FragColor = vec4(mix(haze(c, vW), pic.rgb, own_ * cover_), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// How far the wind can raise waves on a lake of this many m², from .05 to 1 for the open sea. Lost Lagoon (16 ha, among trees) gets .4: it used to count as sea,
// with its waves and its blue. Only a lake of 700 m and more across is rough like the sea.
export const sheltered = (area) => Math.max(.05, Math.min(1, (area / 725000) ** .6));

export function waterMeshes(man) {
  const mat = waterMaterial('sea'), lake = waterMaterial(), out = [], half = 60000, [x0, y0, x1, y1] = man.extent, z = man.seaLevel;
  // the sea of the city and the open sea around it, as one shape and so one order
  const parts = [], plane = (ax, ay, bx, by, n) => { const g = new THREE.PlaneGeometry(bx - ax, by - ay, n, n); g.rotateX(-Math.PI / 2); g.translate((ax + bx) / 2, 0, -(ay + by) / 2); parts.push(g); };
  plane(x0, y0, x1, y1, 24); plane(-half, y1, half, half, 1); plane(-half, -half, half, y0, 1); plane(-half, y0, x0, y1, 1); plane(x1, y0, half, y1, 1); out.push(new THREE.Mesh(mergeGeometries(parts), mat)); out[0].position.y = z;
  // all lakes and ponds as one shape: a map has dozens, mostly far away, and each of its own would be an order for a handful of triangles
  // the wind needs room to raise waves: a small lake stays smooth (`open`)
  const at = [], tri = [], open = []; for (const l of man.lakes) { const p = []; for (let i = 0; i < l.p.length; i += 2) p.push(new THREE.Vector2(l.p[i], l.p[i + 1])); if (THREE.ShapeUtils.isClockWise(p)) p.reverse(); const n = at.length / 3; for (const t of THREE.ShapeUtils.triangulateShape(p, [])) for (const i of t) tri.push(n + i); const o = sheltered(Math.abs(THREE.ShapeUtils.area(p))); for (const q of p) { at.push(q.x, l.z + .22, -q.y); open.push(o); } }
  if (tri.length) out.push(new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('open', new THREE.Float32BufferAttribute(open, 1)).setIndex(tri), lake));
  out.fine = net(waterMaterial('fine'), () => land); out.fine.position.y = z; out.push(out.fine); for (const m of out) sight.ask(m); return out;
}
