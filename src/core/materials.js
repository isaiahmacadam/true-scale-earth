// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ground, facade and paint materials. All detail is computed in metres, so nothing stretches.
import { SAND, SANDY, SHORE, SURF } from '../world/shore.js';
import * as THREE from 'three';
import { BLOCK } from '../city/tuck.js';
import { patch } from './shared.js'; import { count } from './order.js';
import { SURFACES } from './surfaces.js';
import { BAY, BELOW, PAINTS, TRIM, paintOf } from '../city/styles.js';
import { LITTER, WAYS } from '../world/litter.js';
import { GRIME } from '../world/grime.js';
import { TRODDEN, TURF, TURF_AT } from '../world/turf.js';
import { GLASS } from './glass.js';
import { STREET, WALLS, WEAR } from './wear.js';
import { FLOOR, NEEDLES, TRAIL } from './forest.js';

const f = (n) => (Number.isInteger(n) ? n + '.' : String(n));
const LAYER = SURFACES.map(([name]) => name);
const L = (n) => f(LAYER.indexOf(n));

const BIKE = /* glsl */`
      float bar_(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
      // the bike on a bike lane: 1.2 m wide, drawn long, because one sees it from low down. Above it a diamond, or two chevrons (more)
      float bike_(vec2 u, bool more){
        vec2 q = vec2(u.x * 1.2 - .6, u.y * 2.), b = vec2(abs(q.x), q.y * .5) - vec2(.36, .2); float d = abs(length(b) - .17) - .028;
        q.y *= .5; vec2 k = vec2(-.07, .2), s = vec2(-.16, .47), h = vec2(.22, .47); d = min(d, min(min(bar_(q, vec2(-.36, .2), k), bar_(q, k, s)), min(min(bar_(q, s, h), bar_(q, k, h)), min(bar_(q, vec2(-.36, .2), s), bar_(q, h + vec2(-.03, .08), vec2(.36, .2))))) - .026);
        d = min(d, min(bar_(q, s + vec2(-.08, .05), s + vec2(.07, .05)), bar_(q, h + vec2(-.03, .08), h + vec2(.11, .08))) - .028);
        q.y = u.y; float e = more ? min(abs(q.y - .92 + abs(q.x) * .3), abs(q.y - .77 + abs(q.x) * .3)) - .028 : abs(abs(q.x) * .55 + abs(q.y - .81) - .14) - .032; return min(d, max(e, abs(q.x) - .42)); }`;

// Each cell lists the strokes crossing it. The fragment already belongs to the
// drawn road, so a stroke has neither a depth of its own nor a second surface.
const MARKINGS = /* glsl */`
#ifdef ROAD_MARKINGS
uniform highp sampler2D batchingTexture;
flat varying vec3 vInk;
${BIKE}
vec4 inkAt(int i, int width) { return texelFetch(batchingTexture, ivec2(i % width, i / width), 0); }
float footprint(vec2 dx, vec2 dy, vec2 n) {
  return clamp(abs(dot(dx, n)) + abs(dot(dy, n)), .001, 3.5);
}
// Signed area between an edge and the left side of the pixel, clipped to
// its unit square. Summing the three edges gives the exact fraction covered,
// even when the entire arrowhead fits in a single pixel.
float edgeArea(vec2 a, vec2 b) {
  vec2 y = clamp(vec2(a.y, b.y), 0., 1.);
  if (y.x == y.y) return 0.;
  vec2 x = a.x + (y - a.y) * ((b.x - a.x) / (b.y - a.y));
  float lo = min(x.x, x.y), hi = max(x.x, x.y);
  if (hi <= 0.) return 0.;
  if (lo >= 1.) return y.y - y.x;
  if (hi - lo < .00001) return (y.y - y.x) * clamp(lo, 0., 1.);
  float l = max(0., lo), h = min(1., hi);
  return (y.y - y.x) * ((h - l) * .5 * (h + l) + hi - h) / (hi - lo);
}
float arrowArea(vec2 a, vec2 b, vec2 c, vec2 dx, vec2 dy) {
  vec2 u = normalize(dot(dx, dx) > dot(dy, dy) ? dx : dy), v = vec2(-u.y, u.x);
  u /= footprint(dx, dy, u); v /= footprint(dx, dy, v);
  vec2 A = vec2(dot(a, u), dot(a, v)) + .5, B = vec2(dot(b, u), dot(b, v)) + .5, C = vec2(dot(c, u), dot(c, v)) + .5;
  return clamp(edgeArea(A, B) + edgeArea(B, C) + edgeArea(C, A), 0., 1.);
}
float onStreet(int m, bool deck, bool bike, float dz) {
  if (m == 17) return deck || abs(dz) < .4 ? 1. : 0.;
  if (m == 0 || (m >= 26 && m <= 30)) return !deck || abs(dz) < .4 ? 1. : 0.;
  // A track, path or ramp can be on either level.
  if (abs(dz) > 1.) return 0.;
  return m == 6 || m == 12 || m == 5 || (bike && (m == 1 || m == 3 || m == 11 || m == 18 || m == 19 || m == 24)) ? 1. : 0.;
}
float stripe(vec2 p, vec2 dir, vec2 halfSize, bool join_, float pixel, float alongPixel) {
  float end_ = abs(dot(p, dir)) - halfSize.x, across = abs(dot(p, vec2(dir.y, -dir.x)));
  float d = join_ && end_ > 0. ? length(vec2(across, end_)) : across;
  float side = min(clamp(.5 + (halfSize.y - d) / pixel, 0., 1.), 2. * halfSize.y / pixel);
  return join_ ? side : side * min(clamp(.5 - end_ / alongPixel, 0., 1.), 2. * halfSize.x / alongPixel);
}
float markings(vec2 p, float dist, int m, inout vec3 col, inout float r) {
  vec2 dx = dFdx(p), dy = dFdy(p);
  if (vInk.z == 0. || (m != 17 && onStreet(m, false, true, 0.) == 0.)) return 0.;
  vec2 q = p - vInk.xy;
  ivec2 cell = clamp(ivec2(q * .25), ivec2(0), ivec2(99));
  int start = int(vInk.z), width = textureSize(batchingTexture, 0).x, i = cell.y * 100 + cell.x;
  int head = int(inkAt(start + i / 4, width)[i % 4]), n = head & 255;
  float cover = 0., green = 0.; int colour = 0; vec4 refs = vec4(0.);
  ${count('j', 'n', 255)}
    int address = head >> 8;
    if (n > 1) {
      if (j % 4 == 0) refs = inkAt(start + address + j / 4, width);
      address = int(refs[j % 4]);
    }
    int at = start + address;
    vec4 a = inkAt(at, width), b = inkAt(at + 1, width);
    int flags = int(b.z), k = flags & 15;
    bool deck = (flags & 16) != 0;
    if (onStreet(m, deck, (flags & 32) != 0, vW.y - b.w) == 0.) continue;
    float alpha;
    if (k == 8) {
      alpha = arrowArea(a.xy - q, a.zw - q, b.xy - q, dx, dy);
    } else {
      vec2 normal_ = vec2(a.w, -a.z);
      float pixel = footprint(dx, dy, normal_);
      float along = dot(q - a.xy, a.zw);
      alpha = stripe(q - a.xy, a.zw, b.xy, (flags & (along < 0. ? 64 : 128)) != 0, pixel, footprint(dx, dy, a.zw));
      if (alpha <= 0.) continue;
      if (k == 5 || k == 6) {
        float across = dot(q - a.xy, normal_);
        float d = bike_(vec2(across, along) * .5 / b.yx + .5, k == 6);
        alpha *= clamp(.5 - d / pixel, 0., 1.) * min(1., .1 / pixel);
      }
    }
    if (k == 7) green = max(green, alpha);
    else if (alpha > cover) { cover = alpha; colour = k; }
  }
  if (cover <= 0. && green <= 0.) return 0.;
  if (dist < 24. && vnoise(p * 9.) * .6 + vnoise(p * 31.) * .4 < mix(.2, .0, smoothstep(8., 24., dist))) return 0.;
  float tone_ = mix(.75, 1.05, vnoise(p * 1.3));
  col = mix(col, vec3(.035, .27, .13) * tone_, green);
  vec3 dye = colour == 1 ? vec3(.72, .47, .06) : vec3(.68, .68, .66);
  col = mix(col, dye * tone_, cover);
  cover = mix(green, 1., cover);
  r = mix(r, .65, cover);
  return cover;
}
#endif
`;

export function groundMaterial() {
  // surface id -> texture layer, metres per tile, brightness, colour (for the pale layers that take one)
  const rows = [['asphalt', 4, 1], ['sidewalk', 3, 1], ['grass', 2.1, 1], ['path', 3, .95], ['sand', 3.2, 1], ['worn', 7, .95], ['path', 3, .8], ['pavers', 2.4, 1], ['gravel', 2.2, 1], ['forest', 4, 1], ['grass', 1.9, 1.08], ['sidewalk', 4, .95], ['concrete', 2, .64], ['granite', 2.4, 1], ['concrete', 4, .75], ['planks', 2.6, 1], ['metal', 2, .5], ['asphalt', 4, .97],
    ['herring', 1.6, 1, '#7d756d'], ['slab', 2.4, 1, '#d8d4cc'], ['herring', 1.6, 1, '#985e4e'], ['pebble', 2.4, 1], ['upright', 1.6, 1, '#8c5548'], ['upright', 1.6, 1, '#8c5548'], ['path', 2.3, 2.05], ['planks', 2.1, .92], ['setts', 1.6, .92], ['herring', 1.6, 1, '#7b7a79'], ['herring', 1.6, 1, '#8d5145'], ['setts', 1.6, 1.12, '#fffaf0'], ['herring', 1.6, 1, '#985e4e'], ['gravel', 2.6, .62], ['sand', 3.2, 1], ['gravel', 1.9, 1]];
  const tint = (h) => { const c = new THREE.Color(h || '#fff'); return `vec3(${f(c.r)}, ${f(c.g)}, ${f(c.b)})`; };
  return patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
    key: 'ground', contact: true, uniforms: { ...SHORE, ...TURF_AT }, shadowAt: 'vW + vec3(0., .6, 0.)',
    after(s) { if (s.batching) s.fragmentShader = '#define ROAD_MARKINGS\n' + s.fragmentShader; },
    vPars: 'attribute vec4 mat; flat varying float vMat; flat varying float vAng; flat varying vec2 vHub; varying float vShoreSand; flat varying vec3 vInk;',
    vMain: `vMat = mat.x; vShoreSand = float(mat.x == 32.); vAng = mat.y / 255. * 3.1415927; vHub = mat.zw;
      #ifdef USE_BATCHING
        vInk = textureSize(batchingTexture, 0).y > 1 ? texelFetch(batchingTexture, ivec2(gl_VertexID / ${BLOCK}, 1), 0).xyz : vec3(0.);
      #endif
    `,
    fPars: `${GLASS}
${MARKINGS}
flat varying float vMat; flat varying float vAng; flat varying vec2 vHub; varying float vShoreSand; vec3 gN; uniform sampler2D uLitter; uniform sampler2DArray uScatter; uniform vec4 uLitterAt;
      const vec3 SURF[${rows.length}] = vec3[](${rows.map(([n, s, b]) => `vec3(${L(n)}, ${f(s)}, ${f(b)})`).join(',')});
      const vec3 HUE[${rows.length}] = vec3[](${rows.map((r) => tint(r[3])).join(',')});\n${WEAR}${LAID}\n${TURF}\n${TRODDEN}\n${SURF}\n${SAND}\n${STREET}\n${NEEDLES}`,
    fColor: `
      int m = int(vMat + .5); float vert = step(abs(N.y), .5); vec2 p = vec2(vW.x, -vW.z), q; float lay_ = vAng;
      // A shore triangle can have sand and rock at different corners. Follow
      // their shared edge across the face instead of giving it one corner's finish.
      if ((m == 31 || m == 32) && vShoreSand > .001 && vShoreSand < .999) {
        float edge_ = (vnoise(p * 2.1) - .5) * .42 + (vnoise(p * 8.) - .5) * .18;
        m = vShoreSand + edge_ > .5 ? 32 : 31;
      }
      bool bar_ = m == 32; if (bar_) m = 4;
      // where a lawn and a beach meet, tufts and drifts of sand reach into each other instead of a line
      vec4 sea_ = vec4(0., 99., 9., -8.); float dry_ = 0.; if (vert < .5 && (m == 2 || m == 3 || m == 4 || m == 6 || m == 7 || m == 10 || m == 11 || m == 31)) { sea_ = beachAt(p); if (sea_.w > -3. && (m == 2 || m == 4 && sea_.w < 3. || m == 10)) { float e_ = sea_.w + (hfbm(p * .45) - .5) * 3.4 + (hnoise(p * 2.7) - .5) * 1.5 + (hnoise(p * 19.) - .5) * 1.1; m = e_ > 0. ? 4 : m == 10 ? 10 : 2; dry_ = m == 4 ? 0. : smoothstep(-2.2, 0., e_); } }
${WAYS}
      vec3 sf = SURF[m];
      if (vert > .5) q = vec2(dot(p, vec2(-N.z, -N.x)) + (m > 11 && m < 15 ? vAng / 3.1415927 * (m == 13 ? 2.4 : 4.) : 0.), vW.y);      // along the wall; built walls say where their stones begin
      else if (m == 0 || m == 2 || m == 4 || m == 5 || m == 10 || m == 17) q = p;                   // asphalt, grass and sand have no direction
      else if (m == 1 && vHub.x > 0.) bend(p, lay_, q);
      else { float c = cos(vAng), s = sin(vAng); q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
      if (m == 25) q = q.yx;                                          // boards lie across the walk
      vec2 uv = q / sf.y;
      float dist = length(vW - cameraPosition), macro = hfbm(p * .045), mid = vnoise(p * .37);
      vec4 finish_ = texture(uSurf, vec3(uv, sf.x));
      vec3 col = finish_.rgb, det = vec3(texture(uSurfN, vec3(uv, sf.x)).rg, finish_.a);
      // break up repetition with a second, larger, rotated copy
      vec2 uv2 = mat2(.8, -.6, .6, .8) * q / (sf.y * (m == 2 || m == 10 || m == 4 ? 1.43 : 3.7));      // blades of grass stay as small as they are
      bool laid = m == 1 || m == 11 || m == 7 || m == 12 || m == 13 || m == 14 || m == 15 || (m >= 18 && m < 31);    // keep stone courses and concrete pour joints horizontal
      bool tar_ = m == 0 || m == 5 || m == 17;      // asphalt: the larger copy comes without cracks, they would be as wide as a foot
      if (!laid) col = mix(col, tar_ ? texture(uSurf, vec3(uv2, ${L('path')})).rgb * vec3(.80, .83, .88) : texture(uSurf, vec3(uv2, sf.x)).rgb, .45);
      if (tar_) { vec3 even = texture(uSurf, vec3(p / 6.3, ${L('path')})).rgb * vec3(.80, .83, .88); col = mix(even, col, m == 17 ? 0. : (m == 5 ? .12 : .05) + .55 * smoothstep(.68, .86, vnoise(p * .05 + 11.))); }   // mostly sound asphalt, cracked in places
      bool stones_ = m == 18 || m == 20 || m == 22 || m == 23 || (m >= 26 && m < 31), tar = false; float dip = 0.; vec2 lean = vec2(0.); vec3 hue = HUE[m];
      if (stones_ && vert < .5 && (dist < 40. || m == 27 || m == 28)) lay(m, p, q, vHub * .1, vAng, dist, col, hue, det.b, lean, dip, tar);
      col *= hue * sf.z * mix(.86, 1.12, macro * 1.05) * mix(.96, 1.04, mid);
      float r = det.b;
      vec2 wear_ = vec2(0.);
      if (vert < .5) { vec2 dx = dFdx(p), dy = dFdy(p); float px = max(length(dx), length(dy)); if (m == 0 || m == 5 || m == 17) road(p, vAng, px, dist, m == 17, col, r, wear_, dip); else if (m == 1 || m == 11) walk(q, vec2(m == 1 ? 1.5 : 2.), m == 1, px, col, r, wear_); }
      if (m == 0 || m == 17 || m == 5) {
        float oil = smoothstep(.45, .7, vnoise(p * .13)); if (oil > 0.) oil *= smoothstep(.62, .85, vnoise(p * .9 + 40.));
        col *= 1. - oil * .28; r -= oil * .12;
// stones in the surface, visible close to the wheel
        if (dist < 22.) { float near_ = 1. - smoothstep(5., 22., dist), g1 = vnoise(p * 62.), g2 = vnoise(p * 140. + 9.); col *= 1. + ((g1 - .5) * .22 + (g2 - .5) * .26) * near_; col += vec3(.10, .10, .095) * smoothstep(.80, 1., g2) * near_ * .28; r -= smoothstep(.8, .95, g2) * near_ * .15; }
      }
      // a path of asphalt: finer stones than a road, rolled smooth, patched here and there
      bool trail_ = m == 3 || m == 6, lawn_ = (m == 2 || m == 10) && vert < .5; vec2 edge_ = vec2(0.); vec3 path_ = vert < .5 && (lawn_ || trail_ || m == 1 || m == 7 || m == 11 || m == 24) ? paths(p, edge_) : vec3(-1.5, 0., 0.);
      if (trail_ && vert < .5) {
        trodden(p, dist, path_.x, col, r, wear_); }
${TRAIL}
      if (m == 2 || m == 10 || m == 9) col *= mix(vec3(.92, 1., .85), vec3(1.12, 1.03, .92), hnoise(p * .021 + 5.));      // hnoise, hfbm: the blades of grass follow the same pattern
      // a lawn: worn, dry, mossy and with clover in places, see turf.js. It is a little uneven, and paving that borders on it is overgrown at its edge
      if (lawn_) { vec4 g_ = turf(p, path_); float near_ = 1. - smoothstep(3., 20., dist), k_ = g_.x, mist_ = smoothstep(uMist.x, uMist.y, dist); if (dist < 30.) { float n_ = vnoise(p * 17.) * .55 + vnoise(p * 43.) * .45; k_ = mix(k_, smoothstep(n_ - .20, n_ + .20, k_), 1. - smoothstep(12., 30., dist)); } col = turfHue(col, p, g_) * mix(.68, 1., smoothstep(3., 16., dist)); if (k_ < 1.) col = mix(soil(p, near_), col, k_); if (mist_ > 0.) { vec3 f_ = colonies(p, g_); col = mix(col, vec3(.62, .60, .54), dot(f_, vec3(.085, 0., .05)) * mist_); col = mix(col, vec3(.60, .38, .02), f_.y * .035 * mist_); } r = mix(.96, r, k_); g_.x = k_; wear_ += (vec2(vnoise(p * 1.3), vnoise(p * 1.3 + 40.)) - .5) * .20; near_ *= 1. - k_; if (near_ > 0.) wear_ += (vec2(vnoise(p * 9.), vnoise(p * 9. + 40.)) - .5) * .5 * near_; }
      else if (edge_.y > 0.) col = mix(col, overgrown(p, dist, vec3(edge_.x, path_.yz), col, trail_ ? 1. : m == 24 ? .7 : .45, textureLod(uSurf, vec3(p / 2.1, ${L('grass')}), clamp(log2(max(dist, 1.) * .6), 0., 7.)).rgb), edge_.y);
${FLOOR}
      // sandstone: the smooth pale cliffs above the seawall, streaked and stained (a lawn holds on a steeper bank); and the dark cobbles on the shore below it
      float crag = m == 9 && N.y < .88 || m == 2 && N.y < .75 ? smoothstep(.76, .62, N.y + (m == 2 ? .13 : 0.) + (vnoise(p * .31 + vW.y * .2) - .5) * .22) * (1. - smoothstep(.05, .3, way_.z)) : 0.; vec3 bump_ = N;
      if (crag > 0.) {
        float near_c = 1. - smoothstep(18., 60., dist), side = N.x * N.x / (N.x * N.x + N.z * N.z + 1e-4); side = smoothstep(.35, .65, side); vec2 a_ = vec2(vW.x, vW.y), b_ = vec2(vW.z + 71., vW.y);
        side = side < .001 ? 0. : side > .999 ? 1. : side;
        #define SIDES(f) (side <= 0. ? f(a_) : side >= 1. ? f(b_) : mix(f(a_), f(b_), side))
        #define BULGE(v) (fbm(v * vec2(.16, .22)) * 1.5 + fbm(v * vec2(.7, .5) + 5.) * .25)
        // cracks along the beds of the rock and a few across them
        #define CRACK(v) min(abs(vnoise(v * vec2(.05, .55) + fbm(v * vec2(.5, 1.3)) * .22) - .5) * 1.4 + step(vnoise(v * .17 + 3.), .56), abs(vnoise(v * vec2(.42, .035) + fbm(v * vec2(1.3, .5) + 7.) * .20 + 60.) - .5) * 1.4 + step(vnoise(v * vec2(.21, .1) + 80.), .60))
        // blocks that broke away leave edges and corners, not only soft bulges
        #define CREASE(v) (1. - abs(vnoise(v * vec2(.62, .95) + fbm(v * vec2(.9, .7) + 23.) * 1.1) * 2. - 1.))
        #define CHIP(v) (1. - abs(vnoise(v * vec2(2.3, 3.4) + fbm(v * 2.9 + 41.) * .9) * 2. - 1.))
        #define STAIN(v) fbm(v * vec2(.55, .13) + fbm(v * vec2(.8, .5)) * .7 + 31.)
        #define LICHEN(v) (fbm(v * vec2(.62, .16) + 13.) * .62 + fbm(v * vec2(2.6, 1.1) + 3.) * .22 + vnoise(v * vec2(9., 6.)) * .16)
        #define WASH(v) fbm(v * vec2(.10, .13) + 47.)
        #define GRIT(v) (vnoise(v * 7.) * .35 + vnoise(v * 23.) * .35 + vnoise(v * 71.) * .3)
        #define SPECK(v) (texture(uSurf, vec3(v / 2.3, ${L('path')})).rgb * texture(uSurf, vec3(v.yx / 7.9 + .37, ${L('path')})).rgb)
        float dot_ = length(dFdx(vW)) + length(dFdy(vW)), fine_ = 1. - smoothstep(.03, .11, dot_), high = 0., stain = 0., wash = 0., crease_ = 0., chip_ = 0., lichen_ = 0., grain_ = 0., split_ = 0.;
        // Seen from two sides, and mixed where the rock turns. As a loop, because all this noise written out four times took Windows two minutes to translate, and nobody gets into the city before
        int end_ = side > 0. ? 2 : 1; ${count('k', 'end_', 2, 'side < 1. ? 0 : 1')}
          vec2 v = k == 0 ? a_ : b_; float w = k == 0 ? 1. - side : side; high += BULGE(v) * w; stain += STAIN(v) * w; wash += WASH(v) * w; crease_ += CREASE(v) * w; lichen_ += LICHEN(v) * w; if (fine_ > 0.) chip_ += CHIP(v) * w;
          if (near_c > 0.) { float crack = CRACK(v); high += near_c * (fbm(v * vec2(2.3, 1.7) + 9.) * .11 + fbm(v * 9.) * .028 - .05 * (1. - smoothstep(0., .035, crack))) * w; split_ += crack * w; grain_ += GRIT(v) * w; }
        }
        crease_ *= 1. - smoothstep(.12, .45, dot_); chip_ *= fine_; high -= crease_ * .42 + chip_ * .10;
        // it broke along its beds: a groove in the shade under each ledge, and ferns and grass where soil lies on it
        float along_ = vW.x - vW.z, bed_ = vW.y * .46 + (vW.x + vW.z) * .03 + vnoise(vec2(vW.y * .33, 3.)) * 1.3 + fbm(vec2(along_ * .055, vW.y * .04)) * 3.4 + fbm(vec2(along_ * .42, vW.y * .3) + 9.) * .75, step_ = floor(bed_), up_ = bed_ - step_, ledge_ = smoothstep(.44, .66, vnoise(vec2(along_ * .15 + step_ * 7.3, step_ * 3.1))) * (1. - smoothstep(.12, .4, length(vec2(dFdx(vW.y), dFdy(vW.y))))), lip_ = smoothstep(.0, .16, up_) * (1. - smoothstep(.80, 1., up_)), tuft_ = ledge_ * (1. - smoothstep(.05, .34, min(up_, (1. - up_) * 1.5))) * smoothstep(.50, .64, vnoise(vec2(along_ * .7 + step_ * 5., vW.y * .5)) * .55 + vnoise(vec2(along_ * 3.1, vW.y * 4.)) * .45);
        high += ledge_ * lip_ * .6;
        vec3 stone_ = mix(vec3(.235, .185, .138), vec3(.455, .375, .275), smoothstep(.3, .72, stain)); stone_ = mix(stone_, vec3(.235, .24, .25), smoothstep(.52, .70, wash) * .65);
        stone_ *= SIDES(SPECK) / vec3(.0250, .0228, .0192) * mix(1.10, .66, smoothstep(.70, 1., crease_)) * mix(1.06, .78, smoothstep(.72, 1., chip_)) * mix(.85, 1.1, fract(high * 3.) * .15 + high * .5); stone_ = mix(stone_, vec3(.088, .080, .070), smoothstep(.50, .66, lichen_) * .72); stone_ = mix(stone_, vec3(.07, .10, .035), smoothstep(.62, .5, stain) * smoothstep(.5, .7, wash) * .5); stone_ *= mix(1., mix(.42, 1.08, smoothstep(.0, .22, up_) * (1. - .6 * smoothstep(.93, 1., up_))), ledge_ * .8); stone_ = mix(stone_, mix(vec3(.040, .070, .018), vec3(.10, .125, .038), vnoise(vW.xz * 5. + vW.y * 7.)), tuft_ * .9); if (near_c > 0.) { stone_ *= mix(1., mix(.70, 1.24, grain_), near_c) * mix(1., .45, (1. - smoothstep(.0, .022, split_)) * near_c); }
        vec3 dx_ = dFdx(vW), dy_ = dFdy(vW), r1 = cross(dy_, N), r2 = cross(N, dx_); float dt_ = dot(dx_, r1); bump_ = normalize(abs(dt_) * N - clamp(sign(dt_) * (dFdx(high) * r1 + dFdy(high) * r2), -abs(dt_), abs(dt_)) * .8);
        bump_ = normalize(mix(N, bump_, mix(.35, 1., smoothstep(.02, .30, dot(N, uSun)))));      // where the sun only grazes the rock, a bump would shine alone
        col = mix(col, stone_, crag); r = mix(r, .92, crag);
      }
      vec2 tip_ = vec2(0.); float film_ = 0.;
      // the shore below the wall: dark cobbles and slabs of rock, barnacles where the sea reaches every day, brown and green weed further down, wet stones and pools
      if (m == 31) {
        float near4 = 1. - smoothstep(26., 70., dist), grit = vnoise(p * 9.) * .45 + vnoise(p * 37.) * .55, stone1 = 0., own_ = .5, deep_ = 1.; vec2 lean_ = vec2(0.);
        // two layers: cobbles as big as a hand to a head, and between them broken rocks up to half a metre wide
        if (dist < 70.) for (int l = 0; l < 2; l++) {
          vec2 c1 = p * (l == 0 ? 4.6 : 1.9) + (vec2(vnoise(p * 2.3), vnoise(p * 2.3 + 40.)) - .5) * .5 + float(l) * 17., g_ = floor(c1), f_ = c1 - g_, to_ = vec2(0.), id1 = vec2(0.); float d1 = 9., d2 = 9.;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o_ = vec2(i, j), h_ = h22(g_ + o_ + 5.), q_ = o_ + .14 + h_ * .72 - f_; float an_ = h_.x * 6.3; vec2 r_ = vec2(q_.x * cos(an_) + q_.y * sin(an_), (q_.y * cos(an_) - q_.x * sin(an_)) * (1.15 + h_.y * .5)); float d_ = length(r_); if (d_ < d1) { d2 = d1; d1 = d_; to_ = q_; id1 = g_ + o_; } else d2 = min(d2, d_); }
          float k_ = h21(id1 + 3.), wide_ = l == 0 ? .62 : (k_ > .66 ? .26 + .40 * fract(k_ * 7.) : 0.), in_ = min((wide_ - d1) * 1.4, d2 - d1), on_ = smoothstep(0., .07, in_); if (l == 1 && vnoise(p * .21 + 50.) < .38) on_ = 0.;
          if (l == 1) deep_ *= mix(1., .45, smoothstep(-.10, 0., in_) * (1. - on_)); stone1 = mix(stone1, 1., on_); own_ = mix(own_, fract(k_ * 13.7), on_); lean_ = mix(lean_, -to_ * smoothstep(.34, .02, in_) * 1.9, on_); if (l == 0) deep_ = mix(.38, 1., smoothstep(-.02, .12, in_)); else deep_ = mix(deep_, 1., on_); }
        float big_ = 1., tide = vW.y + (vnoise(p * .9) - .5) * .6 + stone1 * .08;
        vec3 rock_ = mix(vec3(.050, .048, .046), vec3(.185, .178, .165), own_ * own_ * .8 + grit * .2); rock_ *= own_ > .84 ? vec3(1.18, .98, .80) : own_ < .2 ? vec3(.92, 1., 1.08) : vec3(1.); vec3 gravel_ = mix(vec3(.050, .046, .040), vec3(.185, .172, .150), h21(floor(p * 27.)) * .6 + grit * .4); col = mix(gravel_, rock_ * (.62 + .76 * grit), mix(.6, stone1, near4)) * mix(.78, 1.2, fbm(p * .12 + 3.)) * mix(.8, deep_, near4);
        float shell_ = smoothstep(.62, .78, vnoise(p * 41.) * .6 + vnoise(p * 9. + 5.) * .4) * smoothstep(1.7, 1.25, tide) * smoothstep(.45, .8, tide) * stone1; col = mix(col, vec3(.33, .32, .29), shell_ * .7 * near4);
        float weed1 = smoothstep(1.25, .75, tide) * smoothstep(.36, .56, vnoise(p * 1.1 + 4.) * .55 + vnoise(p * 4.3) * .25 + vnoise(p * 19.) * .2), kind1 = smoothstep(.44, .60, vnoise(p * .23 + 9.)) * smoothstep(1.05, .7, tide); col = mix(col, mix(mix(vec3(.045, .032, .010), vec3(.150, .098, .026), vnoise(p * 23.)), mix(vec3(.035, .066, .012), vec3(.095, .165, .030), vnoise(p * 17.)), kind1), weed1 * .92);
        float damp1 = smoothstep(1.35, .55, tide); col *= mix(1., .62, damp1); r = mix(.93, .42, damp1); tip_ = lean_ * near4 * (1. - weed1 * .6) + (vec2(vnoise(p * 21.), vnoise(p * 21. + 30.)) - .5) * .35 * near4;
        // where the stones border on a beach, sand fills the gaps between them and buries the smaller ones
        float in_sand = smoothstep(.35, .75, 1.12 + sea_.w * .26 + (vnoise(p * .8 + 6.) - .5) * .7 + (vnoise(p * 7.) - .5) * .25 - stone1 * (.18 + .55 * own_) * near4); if (in_sand > 0.) { col = mix(col, vec3(.300, .240, .172) * (.85 + .3 * vnoise(p * 41.)) * mix(1., .55, damp1), in_sand); r = mix(r, mix(.97, .6, damp1), in_sand); tip_ *= 1. - in_sand; } }
      // away from the beaches, whose waves wet the sand, rock and sand get dark towards the water and end in a film of it: without that the shore's
      // large triangles stick out of the sea as pale shards with straight edges
      if (bar_ || m == 31) {
        float up_ = vW.y - .35 + (fbm(p * 1.1) - .5) * .24 + (vnoise(p * 6.) - .5) * .08, own_ = bar_ ? 1. - smoothstep(.02, .25, sea_.x) : 1.; film_ = smoothstep(.13, .02, up_) * own_;
        if (bar_) { float damp_ = smoothstep(.60, .14, up_) * own_; col = mix(col, vec3(.200, .175, .140) * (.7 + .6 * vnoise(p * 41.)), .5 * own_) * mix(1., .5, damp_); r = mix(r, .5, damp_); }
        col = mix(col, vec3(.018, .032, .032), film_ * .72); r = mix(r, .32, film_); }
      if (m == 13) { float low_ = vW.y + (fbm(vec2(dot(p, vec2(.8, .6)), dot(p, vec2(-.6, .8))) * .7) - .5) * .5; col = mix(col, mix(vec3(.075, .080, .040), vec3(.17, .105, .030), vnoise(vec2(p.x + p.y, vW.y * 2.) * 3.)), smoothstep(1.75, 1.35, low_) * .85); }      // rockweed up to the tide line
      if (m == 1 || m == 11) { float gum = step(.985, h21(floor(q * 5.))); col *= 1. - gum * .12; }
      if (crag < .35) {
${LITTER}
${GRIME}
      }
      vec2 nx = stones_ && dist < 45. ? mix(lean, det.rg * 2. - 1., tar ? 1. : smoothstep(14., 40., dist)) : (det.rg * 2. - 1.) * exp(-dist * .02) * (trail_ || m == 24 ? .16 : m == 9 ? .28 : 1.) + wear_;
      float paint_ = 0.;
      #ifdef ROAD_MARKINGS
        paint_ = markings(p, dist, vert < .5 ? int(vMat + .5) : -1, col, r);
      #endif
      // rain: darker, shinier, with puddles in the low spots
      float flat_ = 1. - vert, hard = (m == 2 || m == 9 || m == 10 || m == 4) ? .25 : 1.;
      float pud = uWet > .25 ? smoothstep(.56, .66, fbm(p * .22 + 3.) + (det.b - .85) * .5 * exp(-dist * .05) + dip) * flat_ * hard * uWet * smoothstep(.25, .8, uWet) : 0.;
      bool road_ = m == 0 || m == 5 || m == 17; float film = uWet > 0. ? uWet * flat_ * smoothstep(.5, 1., hard) * (road_ ? 1. : .8) * mix(.55, 1., smoothstep(.3, .62, fbm(p * .5 + 60.))) : 0.;
      col *= mix(1., mix(road_ ? .21 : .40, .7, paint_), uWet * (.4 + .6 * hard)) * mix(1., .72, pud * (1. - paint_)); r = mix(r, .30, uWet * hard * .85); r = mix(r, .04, pud); nx *= 1. - pud * .97;
      if (uRain > 0. && pud > .1 && dist < 20.) { vec2 g = p * 3.; vec2 ic = floor(g), o = h22(ic); float t = fract(uTime * 1.4 + o.x * 7.); vec2 dd = fract(g) - .3 - o * .4; float rd = length(dd); float ring = sin((rd - t * .5) * 42.) * exp(-abs(rd - t * .5) * 24.) * (1. - t); nx += normalize(dd + 1e-4) * ring * .5 * uRain * (1. - smoothstep(6., 20., dist)); }
${SANDY}
      col = mix(col, vec3(.235, .195, .095) * (.6 + .8 * vnoise(p * 23.)), dry_ * .6);
      diffuseColor.rgb = col; rough_ = clamp(r, .03, 1.); float ao = skyOpen(vW); occ = ambient(ao); occS = mix(ao, 1., .2) * mix(1., .75, pud);
      float ang_ = (m == 0 || m == 5 || m == 17) ? 0. : lay_, ca = cos(ang_), sa = sin(ang_); gN = vert > .5 ? normalize(N + vec3(-N.z, 0., N.x) * nx.x + vec3(0., nx.y, 0.)) : normalize(N + vec3(ca * nx.x - sa * nx.y, 0., -(sa * nx.x + ca * nx.y))); if (crag > 0.) gN = normalize(mix(gN, bump_, crag));
      if (m == 31) gN = normalize(gN + vec3(tip_.x, 0., tip_.y)); if (film_ > 0.) gN = normalize(mix(gN, vec3(0., 1., 0.), film_ * .85));
      occ *= relief(gN, N);
      if (film > .02 || pud > .02) { float F; vec3 v_ = normalize(vW - cameraPosition), w_ = wetSeen(vW, normalize(mix(N, gN, mix(.09, .5, pud) * exp(-dist * .05))), v_, film, pud, ao, F); emi += w_ * F; col *= 1. - F; diffuseColor.rgb = col; occS *= 1. - min(film + pud, 1.); lampy = 1. - min(film + pud, 1.); }
      if ((m == 2 || m == 10) && vert < .5) { gloss = .25; vec3 thr_ = through(vW); diffuseColor.rgb *= thr_; occ *= 1.2 / thr_.g; gN = normalize(gN + vec3(uSun.x, 0., uSun.z) * .34 * smoothstep(-.02, .12, uSun.y) * (1. - crag)); }      // blades stand up: they catch a low sun that only grazes the ground
    `,
    fNormal: 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
  });
}

// Bricks, blocks and setts, worked out one by one close to the eye: each has its own colour, height and tilt, rounded
// edges and a joint with dirt in it. Further away the drawn surface of the same pattern takes over.
const LAID = /* glsl */`
// the stone under a point: place in it (metres from its middle), half its size, a number of its own, the way it points
void stone(int kind, vec2 q, vec2 size, out vec2 e, out vec2 s, out vec2 id, out vec2 ax){
  ax = vec2(1., 0.); s = size * .5;
  if (kind == 0) { vec2 c = q / size.y, i = floor(c); float k = mod(i.x - i.y, 4.); if (k < 2.) { id = vec2(i.x - k, i.y); e = (c - id - vec2(1., .5)) * size.y; } else { id = vec2(i.x, i.y - 3. + k); e = (c - id - vec2(.5, 1.)) * size.y; s = s.yx; } }        // herringbone
  else if (kind == 1) { float r = floor(q.y / size.y), u = q.x / size.x + mod(r, 2.) * .5; id = vec2(floor(u), r); e = vec2(fract(u) - .5, fract(q.y / size.y) - .5) * size; }                                                                                              // rows, joints staggered
  else { float l = length(q), r = floor(l / size.y), n = max(3., floor(6.2831853 * (r + .5) * size.y / size.x)), a = (atan(q.y, q.x) / 6.2831853 + .5) * n + mod(r, 2.) * .5; id = vec2(mod(floor(a), n), r); s.x = 3.14159265 * (r + .5) * size.y / n; e = vec2((fract(a) - .5) * 2. * s.x, l - (r + .5) * size.y); ax = l > 0. ? vec2(-q.y, q.x) / l : ax; }      // rings
}
void lay(int m, vec2 p, vec2 q, vec2 hub, float ang, float dist, inout vec3 col, inout vec3 hue, inout float shine, inout vec2 lean, inout float dip, out bool tar){
  tar = false; vec2 at = q, size = vec2(.2, .1), turn = vec2(cos(ang), sin(ang)); int kind = 0; bool old = m == 26 || m == 29, road = m >= 26; float gap = .0035, soft = .007, dark = 0.;
  if (m == 22) { kind = 1; size = vec2(.1, .2); } else if (old) { kind = 1; size = vec2(.23, .115); gap = .007; soft = .024; }
  else if (m == 23) { kind = 2; size = vec2(.105, .21); at = p - hub; at -= 25.6 * floor(at / 25.6 + .5); }
  else if (m == 28) { vec2 c = (floor(p / 10.4) + .5) * 10.4; at = p - c; float l = length(at), w = h21(c); if (l < 5.2) { kind = 2; float arm = fract(atan(at.y, at.x) / 6.2831853 + w); dark = l > 4.6 || l < 1. || arm < .22 && l > 2.4 ? 1. : 0.; } else at = q; }
  vec2 dx = dFdx(q), dy = dFdy(q); float px = max(length(dx), length(dy)), near = 1. - smoothstep(14., 40., dist);
  vec3 eye = normalize(cameraPosition - vW); vec2 look = vec2(eye.x, -eye.z) / max(eye.y, .16); if (kind != 2) look = vec2(dot(look, turn), dot(look, vec2(-turn.y, turn.x)));
  if (old) at += (vec2(vnoise(at * 3.1), vnoise(at * 3.1 + 40.)) - .5) * .03;
  vec2 e, s, id, ax; stone(kind, at, size, e, s, id, ax); vec2 b = s - gap - abs(e); float in_ = min(b.x, b.y);
  if (dist < 14. && in_ < soft) { stone(kind, at - look * (1. - clamp(in_ / soft, 0., 1.)) * (old ? .012 : .005), size, e, s, id, ax); b = s - gap - abs(e); }                                   // the far side of a joint hides behind its near edge
  if (kind == 2) id += floor(m == 23 ? hub * 10. : (floor(p / 10.4)) * 37.);
  vec2 mid = m == 23 ? p : q - (kind == 2 ? vec2(0.) : e); float n1 = h21(id + 1.3), n2 = h21(id + 7.9), n3 = h21(id * 1.31 + 17.), wear = vnoise(p * 23.), grit = vnoise(p * 210.);
  if (m == 27 || m == 28) { float hole = patchwork(m == 28 ? p + (kind == 2 ? vec2(0.) : vec2(0.)) : mid, m == 28 ? .5 : .18 + .34 * smoothstep(.4, .62, vnoise(p * .021 + 3.))); if (m == 28) hole += (vnoise(p * 5.) - .5) * .12;
    if (hole > 0.) { tar = true; hue = vec3(1.); float edge = 1. - smoothstep(.0, .05, hole); vec3 a = texture(uSurf, vec3(p / 3., ${L('path')})).rgb; col = a * mix(vec3(1.12), vec3(.62), edge * .8) * mix(.86, 1.1, h21(floor(p / 9.))); lean = vec2(0.); return; } }
  float r_ = .02 * n3 + .85, corner = .006 + (old ? .02 : 0.) + .006 * n1; vec2 k = corner - b; float d = min(max(-k.x, -k.y), 0.) ; d = corner - length(max(k, 0.)) + max(min(b.x, b.y) - corner, 0.); d += (wear - .5) * (old ? .010 : .005) * step(d, .02);        // chipped, worn edges
  float aa = clamp(px * .6, .0008, .03), top = smoothstep(-aa, aa + .0015, d), round_ = 1. - clamp(d / (soft * mix(.7, 1.5, n2)), 0., 1.); round_ *= round_;
  vec2 out_ = normalize(max(k, 0.) + vec2(1e-5)) * sign(e); if (k.x < 0. && k.y < 0.) out_ = b.x < b.y ? vec2(sign(e.x), 0.) : vec2(0., sign(e.y));
  float fine = 1. - smoothstep(.02, .10, px); lean = (h22(id + 3.) - .5) * (old ? .16 : .075) + out_ * round_ * .85 + (old ? e / s * .10 : vec2(0.)) + (vec2(vnoise(p * 90.), vnoise(p * 90. + 31.)) - .5) * .16; lean *= top; lean = ax * lean.x + vec2(-ax.y, ax.x) * lean.y;
  if (kind == 2) lean = vec2(dot(lean, turn), dot(lean, vec2(-turn.y, turn.x)));
  vec3 c = vec3(.68) * (1. + (n1 - .5) * (old ? .50 : .42)) * (1. + (wear - .5) * .16 + (grit - .5) * .26 * (1. - smoothstep(2., 9., dist)));
  if (!old && m != 18 && m != 27 && dark < .5) c *= n2 > .88 ? vec3(.62, .60, .66) : n2 < .10 ? vec3(1.18, 1.08, .94) : mix(vec3(1.06, .98, .94), vec3(.92, .96, 1.), n3); else c *= mix(vec3(1.05, 1.01, .95), vec3(.94, .98, 1.05), n3);
  if (dark > .5) hue = vec3(.105, .105, .118);
  float dirt = smoothstep(.35, .75, vnoise(p * .8 + 5.)), moss = road ? 0. : smoothstep(.62, .8, vnoise(p * .33 + 60.)); vec3 soil = mix(vec3(.10, .088, .072), vec3(.26, .24, .21), dirt) / max(hue, .06) * .62; soil = mix(soil, vec3(.05, .075, .025) / max(hue, .06), moss * .7);
  c = mix(soil, c * (1. - round_ * .22), top); c *= mix(1., .80, dirt * smoothstep(.03, .0, d)); if (road) c *= mix(1., 1.10, smoothstep(.45, .7, vnoise(p * .22)));                                 // dirt also creeps over the edges
  col = mix(col, c, near * mix(.35, 1., fine)); shine = mix(shine, mix(.96, r_ - .10 * wear, top), near); dip = near * (mix(.16, 0., top) - (n2 - .5) * .07 * top);
}
`;

// Open railings on bridges: posts, upright bars and a low rail, drawn on a thin sheet. `at`: metres along it, and up from its foot.
// Each bar covers its true share of a pixel, so that from afar the railing is a thin veil and never flickers. Seen along the bridge
// the bars stand closer together until they shut.
export function railingMaterial() {
  return patch(new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), {
    key: 'railing', shadowAt: 'vW + vec3(0., .5, 0.)', vPars: 'attribute vec2 at; varying vec2 vAt;', vMain: 'vAt = at;', fPars: `varying vec2 vAt;
      float share_(float x, float every, float half_, float w){ float d = abs(fract(x / every) - .5) * every, h_ = min(half_, every * .5), one = clamp((min(d + w * .5, h_) - max(d - w * .5, -h_)) / w, 0., 1.); return mix(one, 2. * h_ / every, smoothstep(.4, .9, w / every)); }`,
    fColor: `vec2 w_ = max(fwidth(vAt), vec2(1e-4)); float turn_ = max(abs(dot(normalize(cameraPosition - vW), normalize(N))), .06);
      float a_ = max(max(share_(vAt.x, .13, .009 / turn_, w_.x), share_(vAt.x, 2.6, .032 / max(turn_, .7), w_.x)), share_(vAt.y + .74, 1.6, .02, w_.y) * step(vAt.y, .5)); if (a_ < .01) discard;
      diffuseColor = vec4(vec3(.20, .205, .21) * (.9 + .2 * vnoise(vW.xz * 3.)), a_); rough_ = .5; occ = ambient(skyOpen(vW)); occS = occ;`,
  });
}

// Paint always faces up, so its shapes don't say so corner by corner: that was 4 of the 20 bytes of each. Without this three.js would shade such a shape facet by facet
const LEVEL = '#undef FLAT_SHADED\n#undef HAS_NORMAL\n';
export function paintMaterial() {
  return patch(new THREE.MeshStandardMaterial({ roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, transparent: false }), {
    key: 'paint', contact: true, shadowAt: 'vW + vec3(0., .6, 0.)', vPars: `${LEVEL}#define HAS_NORMAL\n#define normal vec3(0., 1., 0.)\nattribute vec4 mat; varying vec4 vK;`, vMain: 'vK = mat;', fPars: `${LEVEL}varying vec4 vK;${GLASS}`,
    fColor: `vec2 p = vec2(vW.x, -vW.z); float dist = length(vW - cameraPosition);
      // Only gravel bands, footpaths and tree pits belong in this layer.
      if (vK.x < 1.5 || vK.x > 4.5) discard;
      bool pebbles = vK.x < 2.5;
      if (pebbles) { vec2 q = p / .017, id = floor(q); float k = h21(id), near_ = 1. - smoothstep(5., 16., dist); vec2 e = fract(q) - .5 - (vec2(h21(id + 7.), h21(id + 19.)) - .5) * .3; vec3 stone_ = mix(vec3(.20, .185, .165), vec3(.40, .38, .345), k) * mix(.45, 1., smoothstep(.55, .28, length(e))); diffuseColor.rgb = mix(vec3(.262, .248, .224), stone_, near_) * mix(.82, 1.1, vnoise(p * 1.7)) * mix(1., .7, uWet); }      // washed gravel in concrete
      else diffuseColor.rgb = (vK.x < 3.5 ? vec3(.40, .39, .37) * mix(.82, 1.06, fbm(p * 4.)) * (vK.y > .5 ? 1. - .45 * step(.49, abs(vK.z / 255. - .5)) : 1.) : mix(vec3(.018, .013, .009), vec3(.075, .050, .031), vnoise(p * vec2(47., 31.)) * mix(.4, 1., vnoise(p * 13.))) + vec3(.010, .022, .004) * smoothstep(.5, .8, vnoise(p * 2.7))) * mix(1., .7, uWet);      // the curb of a tree pit or a paved way in panels, and bark and moss
      rough_ = mix(.9, .25, uWet); float ao = skyOpen(vW); occ = ambient(ao);
      if (uWet > .05) { float F; vec3 w_ = wetSeen(vW, N, normalize(vW - cameraPosition), uWet * .8, 0., ao, F); emi += w_ * F; diffuseColor.rgb *= 1. - F; occS = 1. - uWet; lampy = 0.; }`,
  });
}

// boxes: for one box a building part, see world/blocks.js
export function facadeMaterial(boxes = false) {
  return patch(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), {
    key: boxes ? 'facadebox' : 'facade', shadowAt: 'vW + (N.y > .5 ? vec3(0., .9, 0.) : N * 3.4)',
    vPars: `attribute vec4 ${boxes ? 'at, dim, lid' : 'fac'}, sty, tint; varying vec4 vF; flat varying vec4 vS; varying vec4 vC;`,
    vMain: `${boxes ? `float ca_ = cos(at.w), sa_ = sin(at.w), wide_ = abs(normal.x) > .5 ? dim.z : dim.x; bool top_ = normal.y > .5, below_ = top_ && cameraPosition.y < at.y; vec3 q_ = position * dim.xyz;
      // From under a raised box its roof is hidden. Use those same two triangles for the underside, with the winding reversed.
      if (below_) { q_.x = -q_.x; q_.y = 0.; }
      transformed = vec3(ca_ * q_.x + sa_ * q_.z, q_.y, ca_ * q_.z - sa_ * q_.x) + at.xyz; objectNormal = vec3(ca_ * normal.x + sa_ * normal.z, below_ ? -1. : normal.y, ca_ * normal.z - sa_ * normal.x);
      vec4 fac = top_ ? vec4(0.) : vec4((dot(position, vec3(normal.z, 0., -normal.x)) + .5) * wide_, q_.y - dim.w, wide_, dim.y - dim.w), hue_ = top_ ? lid : tint;` : 'vec4 hue_ = tint;'}
      vF = ${boxes ? 'fac' : `fac * .01 - vec4(0., ${f(BELOW)}, 0., 0.)`}; vS = sty; vC = vec4(max(pow(hue_.rgb / 255., vec3(2.2)), vec3(.02)), hue_.a / 255.);`,
    fPars: FACADE_PARS, fColor: facade(boxes ? '' : ROOMS),
    fNormal: 'occ *= relief(gN, N); normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
  });
}

const FACADE_PARS = /* glsl */`
varying vec4 vF; flat varying vec4 vS; varying vec4 vC; vec3 gN;
const float BAY[9] = float[](${BAY.map(f).join(',')});
// the paint of frames and gables of old houses
const vec3 DYE[${PAINTS.length}] = vec3[](vec3(0.), ${PAINTS.slice(1).map((_, k) => `vec3(${paintOf(k + 1).map((v) => f((v / 255) ** 2.2)).join(',')})`).join(',')});
// how far a window sits behind the wall, in metres, by style
const vec3 HUE[10] = vec3[10](${TRIM.map((h) => `vec3(${[1, 3, 5].map((i) => (h ? (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 : 0).toFixed(3))})`)});
const float DEEP[9] = float[](.11, .0, .16, .20, .11, .07, .20, .10, .28);
${GLASS}${WEAR}${WALLS}
// which bays of a wall have a balcony; the same rule as BAYS in city/homes.js
bool porch(int k, float c, float n){ return k == 1 ? c < .5 || c > n - 1.5 : k == 2 ? abs(c * 2. - n + 1.) < 1.5 : k == 3 ? mod(c, 3.) == 1. : k == 4 ? c < .5 : k == 5 ? c > n - 1.5 : k == 6 ? mod(c, 4.) == 1. || mod(c, 4.) == 2. : k == 8 ? c > .5 && c < n - 1.5 && !(n > 6. && c == floor(n * .5)) : k == 7; }
float e_(int st){ return st == 2 ? .05 : .14; }
// a bright painted strip up a tower, our own pattern: small tiles, the same left and right, with a big ringed diamond every few floors
vec3 mural(vec2 p, float seed){
  const vec3 P[7] = vec3[](vec3(.80, .79, .74), vec3(.83, .48, .05), vec3(.60, .07, .05), vec3(.06, .22, .42), vec3(.02, .02, .03), vec3(.17, .50, .52), vec3(.78, .33, .36));
  float a = abs(p.x), d = a + abs(mod(p.y, 11.2) - 5.6), k = floor(p.y / 11.2); if (d < 4.1) return P[int(mod(floor(d / .82) * (2. + mod(k, 3.)) + k, 7.))];
  vec2 c = floor(vec2(a, p.y) / 1.4), q = fract(vec2(a, p.y) / 1.4) - .5; float h = h21(c + seed), s = h < .25 ? step(length(q), .34) : h < .5 ? step(q.x, q.y) : h < .7 ? step(.5, fract(q.y * 3.)) : 0.;
  return P[int(mix(floor(h11(h * 71.) * 7.), h < .5 ? 0. : floor(h11(h * 37.) * 7.), s))];
}
float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
float rect(vec2 p, vec2 a, vec2 b, vec2 w){ return clamp(band(p.x, a.x, b.x, w.x), 0., 1.) * clamp(band(p.y, a.y, b.y, w.y), 0., 1.); }
// windows too small to see: groups of them, always a few pixels large, some brighter than others
float some(vec2 c, float k, float seed){ float h = h21(floor(c / exp2(k)) + seed * 7. + k * 31.); return mix(1., h * h * h * 4., exp(-k * .10)); }
float crowd(vec2 c, vec2 fw, float seed){ float k = log2(max(max(fw.x, fw.y) * 2.6, 1.)), a = floor(k); return mix(some(c, a, seed), some(c, a + 1., seed), smoothstep(.2, .8, k - a)); }
// a room behind the glass: intersect the view ray with a box, no extra geometry. kind: 0 a home, 1 a shop, 2 an office
vec3 room(vec3 rd, vec2 p, vec2 size, float depth, float seed, float lit, int kind, vec3 warm, out float curtain){
  vec3 inv = 1. / (abs(rd) + 1e-4) * sign(rd + 1e-6); bool shop = kind == 1, office = kind == 2;
  vec3 t = vec3(((rd.x > 0. ? size.x : 0.) - p.x) * inv.x, ((rd.y > 0. ? size.y : 0.) - p.y) * inv.y, depth * abs(inv.z));
  float tm = min(t.x, min(t.y, t.z)), glow = 0.; vec3 h = vec3(p, 0.) + rd * tm;
  vec3 wall = mix(vec3(.62, .58, .52), mix(vec3(.45, .5, .55), vec3(.7, .6, .48), h11(seed * 7.1)), h11(seed * 3.7)); if (office) wall = mix(vec3(.66, .66, .64), vec3(.50, .47, .43), h11(seed * 3.7));
  vec3 c = wall; if (tm == t.y) c = rd.y > 0. ? vec3(.75) : office ? vec3(.24, .25, .27) : mix(vec3(.28, .2, .14), vec3(.35, .34, .33), step(.5, h11(seed * 9.3)));
  else if (tm == t.z && office) { float x = h.x / 1.9; vec2 q = vec2(fract(x), h.y); float k = h11(floor(x) + seed * 5.), door = step(.62, k) * step(q.x, .55) * step(q.y, 2.15), glassy = step(k, .28) * step(q.y, 2.5); c = mix(c, vec3(.30, .20, .12) + .1 * k, door); c = mix(c, vec3(.34, .40, .42), glassy); c *= mix(1., .72, step(q.y, .95) * step(.2, fract(x * 1.7 + seed)) * step(.3, k)); }
  else if (tm == t.z) { vec2 q = h.xy / size; vec3 art = vec3(h11(seed * 5.), h11(seed * 6.), h11(seed * 8.)); art = mix(vec3(dot(art, vec3(.33))), art, .3); float pic = rect(q, vec2(.3 + .2 * h11(seed), .45), vec2(.62 + .2 * h11(seed), .75), vec2(.01)); c = mix(c, art * .5, pic * .8); float sofa = rect(q, vec2(.15, 0.), vec2(.75, .28), vec2(.02)); c = mix(c, vec3(.2, .22, .26) + .25 * vec3(h11(seed * 2.), h11(seed * 4.), h11(seed * 11.)), sofa); }
  if (shop && (tm == t.z || tm == t.x)) {                // goods on shelves, clothes on rails, or a counter with bottles or a lit board behind it
    float what = h11(seed * 2.3), along = tm == t.z ? h.x : h.z; vec2 q = vec2(along, h.y);
    if (what < .42) {
      vec2 e = vec2(.34, .46), id = floor(q / e), f = fract(q / e); float k = h21(id + seed * 13.), item = step(.12, f.x) * step(f.x, .88) * step(.1, f.y) * step(f.y, .35 + .5 * k) * step(q.y, 2.3) * step(.18, k);
      c = mix(c * mix(1., .5, step(f.y, .07) * step(q.y, 2.4)), mix(vec3(h11(k * 71.)), vec3(h11(k * 37.), h11(k * 59.), h11(k * 83.)), .32) * .6 + .08, item);
    } else if (what < .66) {
      float row = step(1.25, h.y), id = floor(along / .09), k = h21(vec2(id, row + seed)), part = step(.18, fract(along / 2.6 + row * .4)), y = h.y - row * 1.25;
      c = mix(c, mix(vec3(h11(floor(id / 5.) + seed)), vec3(h11(floor(id / 7.) + seed), .35, h11(floor(id / 4.) + seed * 3.)), .35) * (.25 + .3 * k), part * step(.25 + .2 * h11(floor(id / 6.)), y) * step(y, 1.05)); c *= 1. - .7 * part * step(abs(y - 1.1), .02);
    } else {
      float board = step(1.9, h.y) * step(h.y, 2.6) * step(.12, fract(along / 2.1)); vec2 id = floor(vec2(along / .11, h.y / .42)); float bottle = step(1.25, h.y) * step(h.y, 1.8) * step(.3, fract(along / .11)) * step(fract(h.y / .42), .35 + .4 * h21(id + seed));
      c *= vec3(.62, .52, .44); vec2 line_ = vec2(floor(along / 2.1 * 4.), floor(h.y / .085)); c = mix(c, vec3(.03, .034, .033) + .22 * step(fract(along / 2.1 * 4.), .25 + .5 * h21(line_ + seed)) * step(.6, fract(h.y / .085)) * step(.12, fract(along / 2.1 * 4.)), board); c = mix(c, vec3(.10, .16, .11) + vec3(.25, .12, .03) * h21(id), bottle); c = mix(c, mix(vec3(.16, .09, .05), vec3(.4, .4, .38), step(.83, what)) * (1. - .3 * step(fract(along / .7), .03)), step(h.y, 1.08));
    }
  }
  if (kind > 0 && tm == t.y && rd.y > 0.) { vec2 cell = office ? vec2(2.4, 2.9) : vec2(1.8, 2.4), l = abs(fract(h.xz / cell) - .5); float w = .01 + tm * .0015; glow = office ? (1. - smoothstep(.125 - w, .125 + w, l.x)) * (1. - smoothstep(.21 - w, .21 + w, l.y)) : (1. - smoothstep(.04, .07, l.x)) * step(l.y, .36); }      // lamps in the ceiling
  if (office && min(p.y, p.y + rd.y * tm) < 1.65) {        // desks with screens, chairs and plants, in two rows across the room
    for (int back = 0; back < 2; back++) { int row = 1 - back;
      float z = row == 0 ? 1.5 : 4.4, to = z * abs(inv.z); if (to > tm) continue; vec2 q = p + rd.xy * to; float x = q.x / 1.9 + h11(seed + float(row)) * 3., i = floor(x), f = (x - i) * 1.9, k = h21(vec2(i, seed * 7. + float(row))), w = .008 + to * .002; vec4 o = vec4(0.);
      if (k < .70) { vec3 desk = mix(vec3(.55, .54, .51), vec3(.38, .27, .18), step(.45, k)); o = vec4(desk, max(rect(vec2(f, q.y), vec2(.12, .70), vec2(1.62, .75), vec2(w)), max(rect(vec2(f, q.y), vec2(.14, 0.), vec2(.19, .72), vec2(w)), rect(vec2(f, q.y), vec2(1.55, 0.), vec2(1.60, .72), vec2(w)))));
        float s_ = rect(vec2(f, q.y), vec2(.55, .86), vec2(1.12, 1.20), vec2(w)); o = mix(o, vec4(vec3(.05, .055, .065), 1.), s_); o = mix(o, vec4(vec3(.06, .065, .07) + .05 * k, 1.), max(rect(vec2(f, q.y), vec2(.62, .42), vec2(1.08, .98), vec2(w * 2.)), rect(vec2(f, q.y), vec2(.83, 0.), vec2(.87, .45), vec2(w))) * step(.22, k)); }
      else if (k < .80) o = vec4(vec3(.10, .17, .06) * (.7 + .6 * vnoise(q * 14.)), max(1. - smoothstep(.8, 1., length((vec2(f, q.y) - vec2(.9, 1.1)) / vec2(.36, .52))), rect(vec2(f, q.y), vec2(.76, 0.), vec2(1.04, .5), vec2(w))));
      float tt = (.75 - p.y) * inv.y, fx = (p.x + rd.x * tt) / 1.9 + h11(seed + float(row)) * 3., kt = h21(vec2(floor(fx), seed * 7. + float(row)));       // from above one looks onto the tops of the desks
      if (rd.y < 0. && tt < tm && tt > 0. && kt < .70 && o.a < .5) { vec2 top_ = vec2(fract(fx) * 1.9, tt * abs(rd.z) - z); float on_ = rect(top_, vec2(.12, -.05), vec2(1.62, .75), vec2(w)), paper = rect(top_, vec2(.3 + .3 * kt, .3), vec2(.52 + .3 * kt, .6), vec2(w)); vec3 desk = mix(vec3(.55, .54, .51), vec3(.38, .27, .18), step(.45, kt)); o = vec4(mix(desk, vec3(.8), paper), on_); }
      if (o.a > .01) { c = mix(c, o.rgb, o.a); glow *= 1. - o.a; if (o.a > .5) { tm = to; h.z = z; } }
    }
  }
  float fall = exp(-tm * (kind > 0 ? .10 : .16)); vec3 day = c * mix(uHorizon, uZenith, .4) * (.055 + .30 * exp(-h.z * .30));      // daylight reaches the first metres behind the window
  curtain = step(.62, h11(seed * 17.));
  if (kind == 0) {                                       // one lamp in the room: bright near it, dim in the corners, and to be seen itself
    vec3 at = vec3(size.x * (.2 + .6 * h11(seed * 19.)), mix(1.2, size.y - .5, step(.5, h11(seed * 21.))), depth * (.3 + .5 * h11(seed * 29.))), v = at - vec3(p, 0.), e = h - at; float b = dot(v, rd);
    c *= .17 + 2.1 / (1. + dot(e, e) * .75); glow = lit > .09 && b > 0. && b < tm ? (1. - smoothstep(.10, .17 + b * .002, length(v - rd * b))) * 1.1 : 0.;
  }
  return day * (1. - uNight * .95) + (c * (.55 + .45 * smoothstep(size.y * .2, size.y, h.y)) + glow * (office ? mix(1., 3.2, smoothstep(.04, .3, lit + 1. - uNight)) : 5.)) * warm * (lit + (shop ? .045 : 0.)) * fall;
}
`;

// The rooms behind the windows, up to 260 m away. The boxes that stand for buildings from a kilometre on do without this part: nobody can see it there,
// and Windows needs seconds to translate it.
const ROOMS = /* glsl */`
  if (gl > 0. && far_ < 1.) {
  inside = room(normalize(rd), vec2(x + (ci - rb * bays) * bw, y), vec2(sz.x * bays, sz.y), front_ ? 6. : office ? 8.5 : 4.5, (office && !front_ ? rs : wid) * 97. + rb * 3. + fl, lit, front_ ? 1 : office ? 2 : 0, bulb, cur);
  if (!front_) { float bl = h11(wid * 23.); float cover = bl < (office ? .55 : .35) ? 0. : bl < .75 ? smoothstep(-aa.y, aa.y, y - mix(w.w, w.y, h11(wid * 29.) * .75)) : cur * (1. - band(x, w.x + (w.z - w.x) * .28, w.z - (w.z - w.x) * .28, aa.x)); vec3 bc = mix(vec3(.62, .6, .56), vec3(.75), h11(wid * 31.)); inside = mix(inside, bc * (skyL * .34 * (1. - night * .95) + lit * bulb * vec3(.75, .70, .66) * (.35 + .95 * exp(-dot(vec2(x - bw * (.25 + .5 * wid), y - 1.7), vec2(x - bw * (.25 + .5 * wid), y - 1.7)) * .55))), cover * .85 * (st == 1 ? .5 : 1.)); }
  inside = mix(inside, avg, far_);
  }
`;

const facade = (rooms) => /* glsl */`
int st = int(vS.x + .5); float seed = vS.z, fh = vS.w / 25.; float flags = vS.y; bool shop = mod(flags, 2.) > .5, busy = mod(floor(flags / 2.), 2.) > .5, plain = shop && mod(floor(flags / 32.), 2.) < .5, lane_ = st != 5 && mod(floor(flags / 16.), 2.) > .5;       // plain: made-up shop windows, not beside real fronts
float dist = length(vW - cameraPosition), rough = .85, metal = 0., nk = exp(-dist * .03); vec3 col = vC.rgb; vec2 nx = vec2(0.); gN = N;
vec3 T = vec3(N.z, 0., -N.x); if (abs(N.y) > .5) T = vec3(1., 0., 0.); T = normalize(T + 1e-6);
float open_ = wallOpen(vW + N * 3.); float up = clamp((vF.y) / 60., 0., 1.); occ = ambient(open_) * mix(.5, 1., smoothstep(-.2, 1.8, vF.y)); occS = open_;
if (st == 5 && mod(floor(flags / 8.), 2.) > .5) {      // a painted part of a house, or a pane or lamp on it, see world/porches.js
  bool pane = mod(floor(flags / 16.), 2.) > .5; col = vC.rgb * (pane ? .3 : mix(.88, 1.04, fbm(vW.xz * 1.7 + vW.y))); rough = pane ? .12 : .62; if (pane) emi = vec3(1., .62, .32) * uNight * mix(.1, 1., step(.4, h11(seed * 3.7))) * .8;
} else if (vC.a > .5 && vF.x > .5) {                   // the edge of a flat roof, see city/flats.js: its top, and the inner side, dirtier towards the roof
  float up_ = vF.x - 1.; if (up_ < .999) { vec3 e = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); N = gN = normalize((vec4(e, 0.) * viewMatrix).xyz * vec3(1., 0., 1.) + 1e-5); }
  col *= mix(.86, 1.06, fbm(vW.xz * 1.7 + vW.y)) * mix(.72, 1., smoothstep(0., .5, up_)); rough = mix(.7, .3, uWet * .6); occ = mix(.8, .95, up_); occS = .8;
} else if (vC.a > .5) {                                // roofs
  vec2 p = vec2(vW.x, -vW.z); bool pitched = N.y < .98 && st == 5;
  float g = fbm(p * .13), k = texture(uSurf, vec3(p / 3., ${L('gravel')})).g;
  col *= pitched ? mix(.84, 1.06, h21(floor(vec2(dot(p, normalize(N.xz + 1e-5) * vec2(1., -1.)) * 5., dot(p, vec2(-N.z, -N.x)) * 3.)))) * mix(.92, 1.05, g) : mix(.8, 1.15, g) * mix(1., k * 1.7, .4 * nk);
  float worn_ = .92; if (!pitched) flatRoof(p, seed, max(length(dFdx(p)), length(dFdy(p))), col, worn_);
  col *= .78 * mix(1., .62, uWet); rough = mix(worn_, .3, uWet * (pitched ? .5 : .9)); occ = .95; occS = .8;
} else {
  float u = vF.x, v = vF.y, len = floor(vF.z * 100. + .5) * .01, top = vF.w; vec2 fw = max(fwidth(vF.xy), vec2(1e-4)); vec2 aa = fw * .7 + .004;
  // the way the eye looks into the wall: along it, up, and in; and how far it moves sideways for every metre of depth
  vec3 vd = normalize(vW - cameraPosition), rd = vec3(dot(vd, T), vd.y, -dot(vd, N)); rd.z = max(rd.z, .02); vec2 lean = rd.xy / max(rd.z, .05); float close_ = 1. - (uLevel > .5 ? smoothstep(70., 140., dist) : smoothstep(45., 90., dist));
  vec3 sunIn = vec3(dot(uSun, T), uSun.y, dot(uSun, N)); vec2 cast_ = sunIn.xy / max(sunIn.z, .04);       // the same for the sunlight
  float n = max(1., floor(len / BAY[st] + .5)), bw = len / n, raised = st == 5 && mod(floor(flags / 64.), 4.) == 1. && vF.w > 5. ? .75 : 0., gh = shop ? max(4.2, fh) : max(fh, 3.4) + raised;       // the main floor of an old house lies up some steps
  if (!shop && top > 10. && (st == 1 || st == 3 || st == 6 || st == 8)) gh = max(gh, 4.5);      // a public building: its ground floor is higher than the rest
  // office fronts: upright bars that stand out from the glass. Four kinds: capped frames, bands of windows, fins, and plain glass with thin joints
  float make = st == 1 ? h11(seed * 2.3 + .17) : 0., bar = 0., barw = .05, proud = 0.; vec3 barc = vec3(.1), barn = N;
  if (st == 1 && v > gh && v < top - .3) {
    bool fins = make > .58 && make < .80; barw = fins ? .07 : make < .34 ? .055 : .018; proud = (fins ? .30 : make < .34 ? .10 : .012) * close_;
    float ux = mod(u, bw), d = lean.x > 0. ? bw - barw * .5 - ux : ux - barw * .5, front = 1. - smoothstep(barw * .5 - aa.x, barw * .5 + aa.x, min(ux, bw - ux)), side = proud > .004 ? smoothstep(-aa.x, aa.x, abs(lean.x) * proud - d) : 0.;
    front = mix(front, barw / bw, smoothstep(.12, .5, fw.x / bw)); side = mix(side, min((barw + abs(lean.x) * proud) / bw, 1.) * .8, smoothstep(.10, .35, fw.x / bw)); bar = max(front, side); barn = normalize(mix(N, -sign(rd.x) * T, smoothstep(-.35, .35, side - front)) + N * .02);
    float t = h11(seed * 5.9); barc = t < .42 ? vec3(.36, .37, .38) : t < .85 ? vec3(.075, .078, .085) : vec3(.44, .44, .43); barc = mix(barc, vC.rgb * .6 + .02, .35) * mix(1., .55, smoothstep(-.35, .35, side - front));
    u = clamp(u + lean.x * proud, 0., len); v = max(v + lean.y * proud, gh + .001);
  }
  float ci = min(floor(u / bw), n - 1.), x = u - ci * bw, fl, y, flh;
  bool gf = v < gh; if (gf) { fl = 0.; y = max(v, 0.); flh = gh; } else { float t = v - gh; fl = floor(t / fh) + 1.; y = t - (fl - 1.) * fh; flh = fh; }
  float upper = gh + (fl - 1.) * fh + fh; bool crown = !gf && upper > top + .25;       // no half windows under the roof line
  float face = h21(vec2(floor(N.x * 20. + 20.5) + floor(N.z * 20. + 20.5) * 97., floor(len * 100. + .5)));       // a round tower is made of many short walls: each has windows of its own
  float id = h21(vec2(ci + face * 37. + seed * 3.1, fl + seed)), wid = h11(id * 91.7 + seed);
  vec4 w = vec4(.6, .9, bw - .6, 2.5);                                                 // window: x0 y0 x1 y1
  float frame = .06, mull = 0.; vec3 fc = vec3(.10, .11, .12), wallc = vC.rgb; float lay = ${L('plaster')}, sc = 3.; bool blank = len < 1.7 || crown;
  float slab = 0., blind = 0., spandrel = 0.; vec3 gt = vec3(.72, .86, .84);
  bool steps = false, terrace = !gf && st != 5 && porch(int(vC.a * 255. + .5) % 12, ci, n), punched = false, block = false; float era = floor(flags / 64.), pane = 0.;
  float round_ = 0., base_ = 0., entry = 0., bar2 = -9.;       // how round a window's head is; a low panel or a canopy; the way in; the height of a level bar
  float gate_ = 0., casing = 0., pale = 0., f0 = .09, wavy = .011, bulge = .010;      // how much the glass mirrors face on, and how uneven its panes hang and bend
  if (st == 0) {                                        // apartment towers, by the decade in homes.js: 1 pale frames and green glass, 2 blue-green, 3 today's
    float kind = h11(seed * 1.7), e = era == 1. ? .19 : .11; punched = !terrace && n > 2. && h21(vec2(ci, seed)) < (era == 1. ? .36 : .13); blank = len < .6 || crown;
    w = punched ? vec4(.62, .8, bw - .62, 2.35) : vec4(.03, .13, bw - .03, fh - .12); sc = 4.; slab = band(y, -.1, e, aa.y) + band(y, fh - e * .8, fh + .2, aa.y); mull = punched ? (bw - 1.24) * .5 : bw / 3.; frame = .035;
    fc = era == 1. ? vec3(.52, .55, .54) : kind < .3 ? vec3(.30, .33, .35) : vec3(.10, .12, .14); if (!punched && !terrace && kind > .35) pane = .72;
    gt = era == 1. ? mix(vec3(.36, .66, .60), vec3(.44, .66, .68), kind) : era == 3. ? mix(vec3(.40, .58, .72), vec3(.50, .60, .66), kind) : mix(vec3(.34, .62, .66), vec3(.34, .54, .74), kind);
    f0 = era == 1. ? .09 : mix(.10, .19, h11(seed * 4.3)); wavy = .006; bulge = .008;
    if (int(vC.a * 255. + .5) > 11) {                     // piers of brick or stone from the street to the roof between bays of greenish glass, seen on a photo
      bool pier = !terrace && n > 2. && mod(ci, 3.) == 1.; punched = pier; w = pier ? vec4(.75, .7, bw - .75, 2.3) : vec4(.03, .13, bw - .03, fh - .12); mull = pier ? 0. : bw / 3.; frame = .05; if (pier) slab = 0.; else if (int(vC.a * 255. + .5) % 12 != 9) wallc = vec3(.30, .30, .29); pane = 0.; f0 = .07; fc = vec3(.09, .10, .10); gt = mix(vec3(.42, .64, .56), vec3(.46, .64, .60), kind);
    }
  }
  else if (st == 1) {
    bool bands = make >= .34 && make <= .58; w = vec4(.0, bands ? .95 : make > .80 ? .55 : .80, bw, fh - (bands ? .25 : .10)); frame = bands ? .05 : .028; mull = 0.; gt = clamp(vC.rgb * 1.6, vec3(.10), vec3(.9)); wallc = vC.rgb * .5 + .03; lay = ${L('plaster')}; fc = barc; blank = crown;
    spandrel = bands ? 0. : 1.; f0 = mix(.13, .32, h11(seed * 7.7)) * mix(.55, 1., smoothstep(.02, .14, max(vC.g, vC.b))); wavy = .006; bulge = .012;
  }
  else if (st == 2) {                                   // concrete towers of the 60s and 70s; here era is the kind of front, see homes.js
    int k = int(vC.a * 255. + .5), hue = k / 12; k %= 12; sc = 4.; fc = vec3(.55, .55, .53); w = terrace ? vec4(.25, .12, bw - .25, 2.35) : vec4(.62, .9, bw - .62, 2.3);
    if (k == 9) { blank = true; wallc *= .55; }
    else if (k == 10) { if (ci == floor(n * .5)) w = vec4(bw * .5 - .4, 1., bw * .5 + .4, 2.2); else blank = true; }
    else if (era == 1.) { blank = len < .6 || crown; if (!terrace) w = vec4(-.1, .98, bw + .1, 2.42); }
    else if (k == 11) { float m = u - len * .5; if (abs(m) < min(len * .33, 7.)) { wallc = mural(vec2(m, v), seed); w = vec4(bw * .5 - .7, 1., bw * .5 + .7, 2.2); } else w = vec4(.1, .5, bw - .1, 2.5); }
    else if (era == 2.) { if (n < 1.5 || (n > 2. ? !porch(8, ci, n) : ci < .5)) { w = vec4(bw * .5 - .5, .9, bw * .5 + .5, 2.2); blank = blank || h21(vec2(ci, seed)) < .5; } else { wallc = vec3(.72, .70, .66); if (!terrace) w = vec4(.12, .8, bw - .12, 2.4); } }
    if (hue > 0 && !blank && k < 9 && (!gf || era == 1.)) wallc = mix(wallc, HUE[hue], era == 0. || era == 3. ? band(x, w.x - .08, w.z + .08, aa.x) : era == 2. ? step(.6, wallc.b) : 1.);      // the panels between the windows of one floor and the next, in a second colour
    mull = (w.z - w.x) * .5; slab = terrace ? band(y, -.1, .16, aa.y) : 0.;
  }
  else if (st == 3) {
    float half_ = h11(seed * 9.1) < .5 ? .58 : .85; w = vec4(bw * .5 - half_, .75, bw * .5 + half_, fh - .55); lay = ${L('brick')}; sc = 2.; mull = half_ > .6 ? half_ : 0.; round_ = era > 0. || h11(seed * 6.3) < .45 ? 0. : .20; fc = h11(seed) < .5 ? vec3(.05, .07, .06) : vec3(.45, .42, .36); wavy = .016;
    if (era == 2.) {                                    // an apartment block from before 1931: sash windows under pale lintels, a stone base, a band under the top floor, the door in the middle
      float kind = h21(vec2(ci, seed)); fc = h11(seed * 9.1) < .6 ? vec3(.70, .68, .62) : vec3(.07, .11, .09); blank = blank || kind > .95; if (kind < .55) { w = vec4(bw * .5 - .92, .8, bw * .5 + .92, 2.35); mull = .92; } else { w = vec4(bw * .5 - .5, .8, bw * .5 + .5, 2.35); mull = 0.; } if (gf) w.yw += .35;
      steps = gf && n > 4. && ci == floor(n * .5); pale = max(blank || steps ? 0. : rect(vec2(x, y), vec2(w.x - .18, w.w), vec2(w.z + .18, w.w + .3), aa) * (1. - smoothstep(.3, .9, fw.y / .3)), 1. - smoothstep(.85 - aa.y, .85 + aa.y, v));
      pale = max(pale, max(band(v, gh - .28, gh - .02, aa.y), steps ? rect(vec2(x, y), vec2(bw * .5 - .95, 0.), vec2(bw * .5 + .95, 3.), aa) : 0.)); block = true;
    } else if (era > 0.) {                              // a warehouse: wide windows in pairs between pilasters, under lintels of concrete
      bool left = mod(ci, 2.) < .5; w = gf ? vec4(left ? .45 : .1, .5, bw - (left ? .1 : .45), 3.3) : vec4(left ? .45 : .1, .95, bw - (left ? .1 : .45), fh - .55); mull = (w.z - w.x) * .5; blank = len < 2.2 || crown;
      if (!gf) slab = band(y, fh - .55, fh - .2, aa.y) * step(.35, left ? x : bw - x);
    }
  }
  else if (st == 4) {                                   // stucco; walk-ups have an age, see homes.js: 1 until 1959, 2 until 1979, 3 after that
    w = vec4(.55, .9, bw - .55, 2.35); mull = (bw - 1.1) * .5; fc = vec3(.6);
    if (era > 0.) {
      float kind = h21(vec2(ci, seed)); lay = ${L('plaster')}; bool wide = kind < (era == 1. ? .45 : .6); fc = era == 2. ? vec3(.42, .42, .41) : vec3(.78, .78, .75);
      if (terrace) { w = vec4(.35, .1, bw - .35, 2.2); mull = (bw - .7) / 3.; slab = band(y, -.13, .08, aa.y); }
      else if (era == 1. && n > 4. && ci == floor(n * .5) && h21(vec2(len, seed)) < .4) { w = vec4(bw * .5 - .6, -.1, bw * .5 + .6, crown ? .6 : fh + .1); mull = .3; steps = true; }       // the tall window of the stairs, in small panes
      else { w = wide ? vec4(.4, .85, bw - .4, 2.2) : vec4(bw * .5 - .65, 1.05, bw * .5 + .65, 2.2); mull = wide && era != 2. ? (w.z - w.x) / 3. : (w.z - w.x) * .5; }
      if (!gf && era == 2. && wide && !terrace) { float k = rect(vec2(x, y), vec2(w.x, -.05), vec2(w.z, w.y), aa); wallc = mix(wallc, h11(seed * 3.3) < .5 ? vec3(.16, .10, .06) : wallc * .62, k); }      // painted panels below the windows
      if (era == 3.) slab = max(slab, band(y, fh - .12, fh + .1, aa.y) * float(!gf));
      if (era == 1.) wallc *= mix(1., .7, 1. - smoothstep(.95 - aa.y, .95 + aa.y, v));       // a darker base
      float eaves = smoothstep(top - (era == 2. ? .55 : .28) - aa.y, top - (era == 2. ? .55 : .28) + aa.y, v); wallc = mix(wallc, era == 2. ? mix(vec3(.13, .09, .06), vec3(.62), step(.6, h11(seed * 7.7))) : vec3(.72, .71, .67), eaves); if (eaves > .5) blank = true;
    }
  }
  else if (st == 5) {                                   // houses by age, see pipeline/houses.py: 1 wood until 1945, 2 stucco until 1989, 3 today's
    float k = h21(vec2(ci + 3., fl * 5. + seed)), half_ = era == 2. ? (k < .6 ? .95 : .5) : k < .45 ? .42 : k < .85 ? .82 : 1.2; half_ = min(half_, bw * .5 - .3); lay = era == 2. ? (v < 1.1 && h11(seed * 5.1) < .4 ? ${L('brick')} : ${L('plaster')}) : ${L('siding')}; sc = 2.; frame = era == 1. ? .06 : .05;
    float sill = gf ? .75 + raised : .8; w = vec4(bw * .5 - half_, sill + (half_ < .5 ? .15 : 0.), bw * .5 + half_, (gf ? 2.3 + raised : 2.15)); mull = half_ < .5 ? 0. : half_ > 1.1 ? half_ * 2. / 3. : half_; blank = blank || k > .93 || half_ < .3; bool dark = era == 3. && h11(seed * 9.1) < .4; fc = dark ? vec3(.05) : era == 1. && h11(seed * 9.1) < .25 ? vec3(.07, .10, .08) : vec3(.72, .70, .65);
    int dye = int(vC.a * 255. + .5);                    // its paint, where that is written down: the frames, and 8 times the gable
    if (lay == ${L('brick')}) wallc = vec3(.30, .13, .09); else if (era == 1.) { if (!gf && dye == 0 && h11(seed * 2.9) < .4) wallc = mix(wallc, vec3(.34, .27, .20), .45); if (v < raised) wallc = vec3(.36, .35, .33); }       // shingles above, a concrete base below
    casing = era == 2. ? .05 : .12;
    if (dye > 95) { gate_ = float(dye - 96); frame = .05; w = vec4(bw * .5 - .42, 1.2, bw * .5 + .42, 2.); mull = 0.; blank = gate_ > 0. || ci != floor(n * .5) || h21(vec2(face, seed)) > .3 || !gf; }      // a garage: plain walls, a small window here and there, the door on the side of the lane
    else { if (dye % 8 > 0) fc = DYE[dye % 8]; if (dye > 7) wallc = mix(wallc, DYE[dye / 8], smoothstep(top - .3 - aa.y, top - .3 + aa.y, v)); }       // the gable begins above the lower corner of its wall
  }
  else if (st == 6) {
    w = vec4(.0, 1., bw, fh - .7); sc = 4.; mull = 0.; frame = .05; gt = vec3(.42, .47, .48); f0 = mix(.12, .24, h11(seed * 7.7)); wavy = .007; bulge = .013;
    if (era > 0.) {                                     // shops and offices by decade, see trade() in pipeline/13_homes.py: 1 until 1979, painted panels under bands of windows between piers; 2 until 1999, stucco with coloured frames; 3 dark frames and cladding
      float k = h11(seed * 5.3); sc = 3.; if (len < 2.2) blank = true; f0 = .11; gt = vec3(.62, .70, .70);
      if (era == 1.) { w = vec4(.16, 1., bw - .16, fh - .55); mull = (bw - .32) * .5; fc = k < .5 ? vec3(.40, .40, .39) : vec3(.62, .61, .57); if (!gf && !crown && !blank) { vec3 pc = k < .22 ? vec3(.10, .19, .20) : k < .42 ? vec3(.20, .10, .06) : k < .58 ? vec3(.33, .25, .12) : k < .78 ? wallc * .55 : vec3(.62, .61, .57); wallc = mix(wallc, pc, rect(vec2(x, y), vec2(.16, .12), vec2(bw - .16, 1.), aa)); } }
      else if (era == 2.) { w = vec4(.32, .85, bw - .32, fh - .65); mull = (bw - .64) * .5; fc = k < .35 ? vec3(.06, .20, .19) : k < .7 ? vec3(.68, .67, .63) : vec3(.20, .06, .06); float trim_ = max(gf ? 0. : band(y, -.12, .10, aa.y), smoothstep(top - .38 - aa.y, top - .38 + aa.y, v)); wallc = mix(wallc, k < .7 ? wallc * 1.25 + .04 : wallc * .6, trim_); }
      else { bool clad = h21(vec2(ci, seed)) < .24; w = vec4(.07, clad ? .95 : .22, bw - .07, fh - .32); mull = bw * .5 - .07; fc = vec3(.045, .047, .05); if (!gf && clad) wallc = k < .4 ? vec3(.24, .13, .07) : k < .75 ? vec3(.07, .075, .08) : wallc * .7; slab = gf ? 0. : band(y, -.10, .12, aa.y); }
    }
  }
  else if (st == 7) { w = vec4(1., max(2.6, flh - 2.4), bw - 1., flh - 1.2); lay = ${L('metal')}; sc = 2.2; mull = 1.; if (h21(vec2(ci, seed)) < .45) blank = true;
    if (era > 0.) {                                     // workshops by decade: 1 until 1959, wide windows in small panes; 2 until 1979, painted blocks with a stripe; 3 concrete panels, windows only at one end
      float k = h11(seed * 5.3), t = top - v; lay = ${L('plaster')}; sc = 3.; f0 = .10; blank = len < 3. || crown;
      if (era == 1.) { w = vec4(.45, 1.15, bw - .45, min(flh - .75, 3.7)); mull = (bw - .9) / max(4., floor((bw - .9) / .5 + .5)); fc = k < .5 ? vec3(.05, .09, .08) : vec3(.42, .42, .40); frame = .035; blank = blank || h21(vec2(ci, seed)) < .22; wallc *= mix(1., .72, 1. - smoothstep(.9 - aa.y, .9 + aa.y, v)); wallc = mix(wallc, wallc * .6, smoothstep(-aa.y, aa.y, .22 - t)); }
      else if (era == 2.) { w = vec4(bw * .5 - 1.4, 1.5, bw * .5 + 1.4, 2.6); mull = 1.4; fc = vec3(.45); blank = blank || h21(vec2(ci, seed)) < .55; vec3 pc = k < .3 ? vec3(.06, .16, .26) : k < .5 ? vec3(.28, .07, .05) : k < .7 ? vec3(.07, .20, .15) : wallc * .5; wallc = mix(wallc, pc, max(band(v, top - 1.15, top - .55, aa.y), k > .5 ? 1. - smoothstep(1.1 - aa.y, 1.1 + aa.y, v) : 0.)); vec2 q = vec2(mod(u + .2 * mod(floor(v * 5.), 2.), .4), mod(v, .2)); wallc *= 1. - .22 * max(1. - step(.014, q.x), 1. - step(.014, q.y)) * (1. - smoothstep(.02, .08, fw.y)); }
      else { bool glass = k < .5 ? ci < 2. : ci > n - 2.5; w = glass ? vec4(.12, .5, bw - .12, min(flh - .6, 3.4)) : vec4(.8, flh - 1.7, bw - .8, flh - .8); mull = glass ? (bw - .24) / 4. : (bw - 1.6) / 3.; fc = vec3(.06, .065, .07); blank = blank || !glass && h11(seed * 7.1) < .6; wallc *= 1. - .45 * (1. - band(u, .03, len - .03, .02)); wallc *= 1. - .5 * max(1. - smoothstep(.012, .012 + aa.x, x), 1. - smoothstep(.012, .012 + aa.x, bw - x)); wallc = mix(wallc, k < .4 ? vec3(.07, .15, .22) : k < .6 ? vec3(.24, .06, .045) : vec3(.085, .09, .095), band(v, top - 1.5, top - .7, aa.y)); }
    } }
  else { w = vec4(.75, .8, bw - .75, fh - .7); lay = ${L('plaster')}; sc = 3.; mull = (bw - 1.5) * .5; fc = vec3(.16, .14, .12); wavy = .014; }
  bool front_ = false; vec2 sz = vec2(bw, flh); float deep = casing > .1 ? 0. : DEEP[st];
  if (gf) {
    spandrel = 0.; f0 = max(f0, .10); round_ = 0.; bool mid_ = ci == floor(n * .5) && len > 5.;
    if (plain) {                                        // made-up shops: a low panel, panes up to a level bar, a door in most of them, small panes above
      float nb = max(1., floor(len / 5.4 + .5)), b2 = len / nb; ci = min(floor(u / b2), nb - 1.); x = u - ci * b2; sz.x = b2; id = h21(vec2(ci + seed * 5., 2.)); float k = h21(vec2(ci, seed + 4.)), dx = k < .5 ? .42 : b2 - 1.52; entry = k > .16 && b2 > 3. ? rect(vec2(x, 1.), vec2(dx, 0.), vec2(dx + 1.1, 2.), aa) : 0.;
      w = entry > .5 ? vec4(dx, .05, dx + 1.1, 3.15) : vec4(.30, .45, b2 - .30, 3.15); mull = entry > .5 ? 0. : (b2 - .6) / max(1., floor(b2 / 1.8)); frame = .055; bar2 = 2.42; fc = h11(seed * 8.3) < .6 ? vec3(.030, .031, .034) : vec3(.22, .22, .21); base_ = rect(vec2(x, y), vec2(.30, .02), vec2(b2 - .30, .45), aa) * (1. - entry);
      front_ = true; blank = len < 3.; gt = vec3(.9); slab = 0.; deep = .30; }
    else if (st == 0 || st == 1 || st == 6) { w = vec4(.05, .12, bw - .05, gh - .75); blank = len < 1.7; front_ = busy; gt = vec3(.8, .88, .88); deep = .22; frame = .06; bar2 = 2.5; mull = mid_ ? bw * .5 : 0.; if (mid_) { w.y = .03; frame = .09; } base_ = blank ? 0. : band(v, gh - .62, gh - .30, aa.y); if (st == 6 && era > 0. && era < 3. && !mid_) { w = vec4(.22, .75, bw - .22, gh - .8); front_ = false; base_ = 0.; bar2 = 0.; } }
    else if (steps || !mid_ && h21(vec2(ci, seed + 2.)) < .10 && st != 7 && !block && (st != 5 || era < 1.)) { w = vec4(bw * .5 - .55, .05, bw * .5 + .55, 2.3); mull = 0.; }
    else if ((st == 3 || st == 8 || st == 2) && era != 1. && !terrace && !block) {      // brick, stone and concrete: tall windows over a base, and one way in
      w = vec4(.45, 1.05, bw - .45, gh - .8); mull = bw > 2.6 ? (bw - .9) * .5 : 0.; bar2 = gh - 1.5; blank = len < 1.7; deep = max(deep, .24);
      if (mid_) { w = vec4(bw * .5 - .9, .04, bw * .5 + .9, min(3.2, gh - .7)); mull = .9; bar2 = 2.35; frame = .08; entry = rect(vec2(x, y), vec2(w.x - .32, -.02), vec2(w.z + .32, w.w + .34), aa); }
    }
    if (lane_) {                                        // along a lane: a plain wall with a high window here and there
      w = vec4(.7, gh - 1.5, max(1.5, bw - .7), gh - .7); blank = bw < 2.4 || h21(vec2(ci, seed + 7.)) > .22; front_ = false; entry = 0.; base_ = 0.; mull = 0.; bar2 = 0.; frame = .05; if (st == 0 || st == 1 || st == 6) { lay = ${L('plaster')}; sc = 3.; wallc = mix(vec3(.30, .295, .285), vec3(.46, .45, .43), h11(seed * 6.3)); }
    }
  }
  vec2 a = vec2(w.x, w.y), b = vec2(w.z, w.w); float win = blank ? 0. : rect(vec2(x, y), a, b, aa); win *= 1. - clamp(slab, 0., 1.); if (round_ > 0.) { float c_ = (x - bw * .5) / (w.z - w.x) * 2.; win *= 1. - smoothstep(-aa.y, aa.y, y - w.w + round_ * c_ * c_); }
  float tiny = smoothstep(.35, .9, max(fw.x / sz.x, fw.y / flh)); if (tiny > 0. && !crown && len > (st == 0 ? .6 : 1.7)) win = mix(win, clamp((w.z - w.x) * (w.w - w.y) / (sz.x * flh), 0., 1.), tiny);       // windows smaller than a pixel: their share of the wall, so that nothing sparkles
  // Windows lie behind the wall: from the side one sees the wall's thickness, and the sun throws the edge's shadow in.
  float jamb = 0., D = deep * close_; vec3 jn = N; vec2 X = vec2(x, y);
  if (D > .004 && win > .001) {
    vec2 E = X + lean * D, over = max(a - E, E - b), way = (mix(a, b, step(0., lean)) - X) / (lean + (step(0., lean) * 2. - 1.) * 1e-3); vec2 cut = smoothstep(-aa, aa, over); jamb = max(cut.x, cut.y);
    bool side = way.x < way.y; float z = min(max(min(way.x, way.y), 0.), D); vec2 P = jamb > .5 ? X + lean * z : E; if (jamb > .5) jn = side ? -sign(lean.x) * T : vec3(0., -sign(lean.y), 0.);
    if (sunIn.z > .02 && uSun.y > 0.) sunny = mix(1., rect(P + cast_ * (jamb > .5 ? z : D), a, b, aa + .012), win); else if (jamb > .5) sunny = 0.;
    X = clamp(E, a + 1e-3, b - 1e-3); x = X.x; y = X.y;
  }
  float fr = win * mix(1. - rect(vec2(x, y), a + frame, b - frame, aa), st == 0 ? .08 : st == 1 ? .03 : .14, tiny);
  if (mull > .3) { float mx = mod(x - w.x, mull); fr = max(fr, win * (1. - tiny) * (1. - band(mx, frame * .5, mull - frame * .5, aa.x)) ); }
  if (bar2 < 0. && (st == 3 || st == 8 || st == 5 && era < 2.)) fr = max(fr, win * (1. - tiny) * band(y, (w.y + w.w) * .5 - .04, (w.y + w.w) * .5 + .04, aa.y));
  if (st == 7 && era == 1. && !lane_) fr = max(fr, win * (1. - tiny) * (1. - band(mod(y - w.y, .5), .017, .483, aa.y)));       // steel windows in small panes
  if (bar2 > 0.) fr = max(fr, win * (1. - tiny) * band(y, bar2 - frame * .5, bar2 + frame * .5, aa.y));
  // wall surface, left out where there is only glass
  float gl = win * (1. - fr); vec2 wuv = vec2(dot(vW, T), vW.y) / sc; vec4 finish_ = texture(uSurf, vec3(wuv, lay));
  vec3 wc = vec3(0.), tx = finish_.rgb, dt = vec3(texture(uSurfN, vec3(wuv, lay)).rg, finish_.a);
  float back_ = spandrel * (1. - win) * (crown ? 0. : 1.);       // painted glass in front of the floors
  if (gl < 1.) {
  float grime = fbm(vec2(dot(vW, T) * .23, vW.y * .07) + seed); wc = wallc * tx * mix(.84, 1.12, grime) * 1.12;
  if (st == 1) { vec2 q = vec2(u / bw, (y - w.w + fh) / fh); wc = wallc * mix(.90, 1.06, h21(floor(q) + seed)) * mix(.92, 1.04, grime) * (1. - .5 * (1. - smoothstep(.006, .006 + aa.x, abs(fract(q.x + .5) - .5) * bw)) * nk); nx = vec2(0.); rough = .42; }
  if (st == 3) wc = mix(vec3(.42, .39, .35), wallc * tx * 1.25, smoothstep(.0, .5, tx.g)) * mix(.8, 1.1, grime);
  wc *= 1. - .22 * smoothstep(.9, 0., abs(v)) ; nx = (dt.rg * 2. - 1.) * nk * (st == 1 ? 0. : st == 0 || st == 2 || st == 6 ? .35 : 1.); rough = st == 1 ? .42 : dt.b;
  age((st == 6 || st == 7) && era > 0. ? 4 : st, wuv * sc, vec2(x, y), w, sz.x, flh, v, top, blank, seed, fw, grime, wc, nx, rough);
  vec3 slc = vec3(st == 0 && era == 1. || st == 4 && era == 3. ? .74 : .62) * mix(.85, 1.08, grime); wc = mix(wc, slc, clamp(slab, 0., 1.));
  // trim: sills, lintels, cornice, shop sign band
  if (!blank && (st == 3 || st == 8 || st == 4)) { float sill = rect(vF.xy - vec2(u - x, v - y) , vec2(w.x - .12, w.y - .16), vec2(w.z + .12, w.y), aa) + rect(vec2(x, y), vec2(w.x - .1, w.w), vec2(w.z + .1, w.w + .22), aa) * (st == 4 ? 0. : 1.); wc = mix(wc, wallc * 1.0 + .16, clamp(sill, 0., 1.) * .7); }
  if (casing > 0.) { float c_ = blank ? 0. : rect(vec2(x, y), a - casing, b + vec2(casing, casing * 1.5), aa); if (era != 2.) c_ = max(c_, max(1. - band(u, .11, len - .11, aa.x), era == 1. && !gf ? top - v + y > .9 ? band(y, -.02, .2, aa.y) : band(v, top - .4, top - .18, aa.y) : 0.)); wc = mix(wc, fc * .92, c_ * (1. - tiny)); }
  if (gf) { float under = 1. - smoothstep(-aa.y, aa.y, v); wc = mix(wc, vec3(.27, .265, .25) * tx * 1.25 * mix(.8, 1.05, grime), under); }       // on a slope: the footing that shows below the floor
  if (gate_ > 0. && gf) {                              // garage doors: one or two, of boards, a plain leaf or panels by their age. Their kind and colour are guesses
    float two = len > 6.3 && h11(seed * 3.3) < .55 ? 2. : 1., part = len / two, dw = two > 1.5 ? 2.45 : len > 5.3 ? 4.8 : min(2.6, len - .5), gx = mod(u, part) - part * .5, hi = min(2.12, top - .32), k = h11(seed * 6.7), c = h11(seed * 8.9), thin = 1. - smoothstep(.012, .05, max(fw.x, fw.y));
    float leaf = (1. - smoothstep(dw * .5 - aa.x, dw * .5 + aa.x, abs(gx))) * (1. - smoothstep(hi - aa.y, hi + aa.y, v)), rim = (1. - smoothstep(dw * .5 + .1 - aa.x, dw * .5 + .1 + aa.x, abs(gx))) * (1. - smoothstep(hi + .1 - aa.y, hi + .1 + aa.y, v));
    vec3 dc = c < .46 ? vec3(.60, .59, .55) : c < .62 ? wallc * .75 : c < .76 ? vec3(.19, .11, .065) : c < .9 ? vec3(.27, .28, .28) : vec3(.07, .11, .09); float line = 0., q = gx + dw * .5;
    if (era == 1. && k < .5) line = max(1. - smoothstep(.008, .008 + aa.x, abs(mod(q, .15) - .075)), 1. - smoothstep(.015, .015 + aa.x, abs(gx)));      // boards that swing open in the middle
    else if (era == 3. || k > .7) { vec2 cell = vec2(dw / floor(dw / .6), hi / 4.), p = mod(vec2(q, v), cell); line = max(1. - smoothstep(.008, .008 + aa.y, min(p.y, cell.y - p.y)), .55 * (rect(p, vec2(.07), cell - .07, aa) - rect(p, vec2(.09), cell - .09, aa))); if (era == 3. && k < .3 && v > hi - cell.y) dc = mix(dc, vec3(.03, .04, .045), rect(p, vec2(.08), cell - .08, aa)); }
    else line = .7 * (1. - smoothstep(.007, .007 + aa.y, abs(mod(v, .3) - .15)));
    dc *= (1. - .6 * line * thin) * mix(.82, 1.06, grime) * (1. - .5 * band(v, hi - .13, hi + .02, .04)); wc = mix(mix(wc, fc * .92, rim), dc, leaf); nx *= 1. - rim; rough = mix(rough, .55, leaf); }
  if (gf && base_ > 0.) { wc = mix(wc, plain ? fc * 1.3 + .01 : vec3(.045, .047, .05), base_); rough = mix(rough, .45, base_); }
  if (gf && !plain && !lane_ && !block && (st == 3 || st == 8 || st == 2)) { vec3 stone = mix(vec3(.42, .40, .36), wallc * .9 + .06, st == 3 ? .15 : .7) * mix(.86, 1.06, grime); float k = max(entry, max(1. - smoothstep(.80, .80 + aa.y, v), band(v, gh - .34, gh - .06, aa.y))); wc = mix(wc, stone, k * .92); nx *= 1. - k * .6; wc *= 1. - .38 * band(v, gh - .52, gh - .34, .05) - .25 * band(v, .80, .86, .01); }
  float cor = smoothstep(top - .75, top - .7, v) * (st == 3 || st == 8 ? 1. : 0.); wc = mix(wc, wallc * .7 + .1, cor * .8); if (block) wc = mix(wc, vec3(.50, .47, .41) * mix(.8, 1.1, grime), max(pale, cor)); wc *= 1. - .4 * band(v, top - 1.0, top - .74, .04) * (st == 3 || st == 8 ? 1. : 0.);
  if (gf && plain) { float sh_ = h11(id * 3.), sb = band(v, 3.36, 4.0, aa.y) * step(.12, x) * step(x, sz.x - .12); vec3 sc_ = sh_ < .34 ? vec3(.022, .023, .026) : sh_ < .58 ? wallc * .5 + .03 : sh_ < .72 ? vec3(.50, .48, .44) : sh_ < .81 ? vec3(.025, .055, .042) : sh_ < .89 ? vec3(.15, .035, .028) : sh_ < .96 ? vec3(.03, .05, .10) : vec3(.10, .06, .035); wc = mix(wc, sc_, sb * .92); rough = mix(rough, .45, sb); wc *= 1. - .5 * band(v, 3.15, 3.36, .03); wc = mix(wc, wc * 1.25 + .03, band(v, 4.0, 4.12, aa.y)); wc *= 1. - .3 * band(v, 4.12, 4.2, .02); }
  wc *= mix(1., .72, uWet * .7 * smoothstep(.2, .9, grime + .15));
  if (st == 1 && !crown) { wc = mix(wc, gt * .20 + .015, back_); rough = mix(rough, .4, 1. - back_); nx *= .3; }
  }
  // glass
  float far_ = smoothstep(70., 260., dist), night = uNight, cur = 0.; bool office = st == 1 || st == 6;       // offices light whole stretches of a floor, homes one room at a time
  float bays = office && !gf ? min(6., n) : 1., rb = floor(ci / bays), rs = office ? h21(vec2(rb + seed * 3.1 + face * 37., fl + seed)) : wid;       // an office room is several windows wide
  // After dark most floors of an office are empty, some have a few people left, a few are bright from end to end. In a home nobody is in, or some of its rooms are lit.
  float floor_ = h21(vec2(fl * 1.7 + seed, seed + 3.)), home = h21(vec2(floor((ci + fl) * .5) + face * 53., fl * 1.3 + seed)); bool lobby = gf && !front_ && top > 18. && st != 5;
  float share = front_ ? .88 : lobby ? .95 : office ? (floor_ < .66 ? .04 : floor_ < .89 ? .36 : .88) : home > .42 ? .56 : .05, on = step(1. - share, front_ ? id : office ? rs : wid), many = front_ || lobby ? share : mix(share, office ? .21 : .35, office ? smoothstep(.35, .9, fw.y / flh) : 1.);
  float dim = h11((office ? floor_ + rs * .2 : wid) * 41.); dim = front_ ? mix(.35, 1.9, dim * dim) : lobby ? .62 : office ? mix(.22, 1.15, dim * dim) : mix(.06, 2.7, dim * dim * dim);
  dim = mix(mix(.002, .034, pow(h11(wid * 13.), 3.)) * (office ? .6 : 1.), dim, on);       // light from the corridor and the street reaches the dark rooms too
  float lit = night * mix(dim, .008 + many * (front_ ? 1.2 : office ? .78 : .70) * (tiny > 0. ? crowd(vec2((ci + face * 64.) * (office ? .3 : 1.), fl), fw / vec2(sz.x * (office ? 3.3 : 1.), flh), seed) : 1.), tiny);
  if (office && !front_) lit = max(lit, (1. - night) * .11 * mix(step(.25, rs), .72, tiny));       // lamps are on by day too, faint behind the mirrored sky
  float hue = h11((office ? floor_ : wid) * 53.); vec3 bulb = office ? mix(vec3(1., .74, .46), vec3(.90, 1., .97), hue) : hue < .60 ? mix(vec3(1., .49, .17), vec3(1., .62, .29), hue * 1.6) : hue < .92 ? vec3(1., .70, .40) : vec3(1., .84, .66);
  if (!office && !front_ && h11(wid * 67.) > .95) { bulb = vec3(.66, .80, 1.); lit *= .3 * (1. - tiny); } if (lobby) bulb = vec3(1., .82, .60); if (front_) bulb = mix(vec3(1., .50, .20), h11(id * 19.) > .8 ? vec3(.86, .97, 1.) : vec3(1., .80, .54), h11(id * 19.));       // a television, the way in, a shop
  bulb = mix(bulb, office ? vec3(1., .90, .73) : vec3(1., .62, .32), tiny); bulb = mix(vec3(1., .95, .88), bulb, night);
  vec3 skyL = mix(uHorizon, uZenith, .4), avg = skyL * .085 * (1. - night) + bulb * lit * mix(.42, .95, smoothstep(250., 900., dist)), inside; if (!office && !front_) { vec2 q = vec2(x - bw * (.25 + .5 * wid), (y - 1.6) * .8); avg = mix(avg, avg * 2. * exp(-dot(q, q) * .55), night * (1. - tiny)); } if (office && !front_) avg *= mix(1., (mix(.35, .9, smoothstep(.1, .7, y / flh)) + 1.5 * band(y, flh * .72, flh * .80, aa.y)) * mix(.35, 1.15, h21(vec2(ci, fl + seed))), 1. - tiny); inside = avg;      // from afar the eye sees the lamps, not the dim walls of the room
${rooms}  vec3 fcol = fc; if (jamb > 0.) fcol = mix(fc, (st == 0 && !punched) || front_ ? fc * .8 : wc, jamb);
  col = mix(wc, fcol, max(fr, win * jamb)); gl *= 1. - jamb; col = mix(col, vec3(.012), gl); emi = inside * mix(gt, vec3(max(dot(gt, vec3(.3, .5, .2)), .45)), night * .6) * gl;
  float back = gl * band(y, -1., pane, aa.y) * step(.01, pane); emi *= 1. - back; col = mix(col, gt * .22 + .02, back);       // coloured glass in front of the floor's edge
  float under = 0.; if (terrace) { under = (1. - clamp(slab, 0., 1.)) * mix(.62, .30, clamp(y / fh, 0., 1.)); float rail = band(y, e_(st), 1.12, aa.y) * smoothstep(150., 270., dist); vec3 rc = st == 2 ? wallc * .85 : gt * .42 + .10; col = mix(col, rc, rail); emi *= 1. - rail; gl *= 1. - rail; under *= 1. - rail; }
  if (front_) emi = emi * mix(vec3(.72), vec3(1., .86, .68), night) + gl * night * vec3(.034, .022, .011) * mix(on, share, tiny);      // a shop is bright beside a dark street, but no lamp: more than this turns white
  rough = mix(rough, .45, max(fr, win * jamb)); nx *= 1. - win; if (jamb > .5) gN = jn; occ *= 1. - .35 * jamb * win - .25 * fr * step(.004, D);
  if (bar > 0.) { col = mix(col, barc, bar); emi *= 1. - bar; gl *= 1. - bar; back_ *= 1. - bar; rough = mix(rough, .38, bar); nx *= 1. - bar; gN = normalize(mix(gN, barn, bar) + N * .02); sunny = mix(sunny, smoothstep(0., .15, dot(barn, uSun)), bar); }
  col *= 1. - under; occ *= 1. - under * .5;
  // What the glass mirrors. Every pane hangs a little askew and bends a little, so the picture breaks from pane to pane.
  float mir = gl + back_; if (mir > .004) {
    float pw = mull > .3 ? mull : st == 1 ? bw : sz.x, px = mull > .3 ? floor((x - w.x) / mull) : 0., ph = back_ > gl ? .9 : w.w - w.y; vec2 c_ = vec2(fract((mull > .3 ? x - w.x : x) / pw), clamp((y - w.y) / ph, 0., 1.)) - .5; if (back_ > gl) c_.y = 0.;
    float whole = 1. - smoothstep(.18, .60, max(fw.x / pw, fw.y / flh)), key = h21(vec2(ci * 5. + px + seed * 1.7, fl * 3. + (back_ > gl ? 1. : 0.) + seed)); vec2 ask = (vec2(h11(key * 57.), h11(key * 91.)) - .5) * 2. * wavy + c_ * bulge * (h11(key * 23.) < .8 ? 1. : -.7) + (vnoise(vec2(u, v) * .11 + seed) - .5) * .008;
    vec3 M = normalize(N + (T * ask.x + vec3(0., ask.y, 0.)) * whole), R = reflect(vd, M); R -= N * min(dot(R, N) - .01, 0.); float face_ = clamp(-dot(vd, M), 0., 1.), F = f0 + (1. - f0) * pow(1. - face_, 5.); F *= (1. - .6 * under) * mix(.76, mix(.56, 1.06, h11(key * 37.)), whole);
    vec3 seen; if (uLevel < .5) seen = roughMirror(vW, R, open_, up); else seen = cityMirror(vW + N * 5., R, mix(.016, .004, whole) + .0008, uLevel > 1.5 ? 32 : dist > 400. ? 10 : 16, uLevel > 1.5 || dist < 25. ? 0 : dist < 160. ? 1 : 2);
    seen = mix(seen, uHorizon * .5 + vec3(.004, .004, .005), .3 * night);       // at night the haze on the panes veils what they mirror
    vec3 tone = mix(vec3(1.), gt * mix(vec3(1.), mix(vec3(.88, .97, 1.), vec3(1.05, 1., .90), h11(key * 71.)), whole) / max(max(gt.r, gt.g), max(gt.b, .05)), .45); emi = emi * (1. - F * .85) + seen * F * tone * mir; col *= 1. - F * mir;
    rough = mix(rough, mix(.16, .07, whole), min(mir, 1.)); occS *= 1. - min(mir, 1.); gloss = mix(1., min(f0 / .04, 5.), min(mir, 1.)); if (gl + back_ > .5) gN = M;
  }
  if (night > .01 && st < 2 && top > 55. && h11(seed * 8.3) < .22) emi += night * band(v, top - .42, top - .16, aa.y) * (h11(seed * 3.1) < .6 ? vec3(.80, .92, 1.) : vec3(1., .80, .56)) * 1.3;       // a line of light along the edge of some roofs
  gN = normalize(gN + T * nx.x + vec3(0., 1., 0.) * nx.y);
}
diffuseColor.rgb = col; rough_ = clamp(rough, .04, 1.); metal_ = metal;
`;
