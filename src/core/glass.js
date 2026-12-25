// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What glass and wet streets mirror: the sky with its clouds, and the city itself. A ray is followed through the map of how high
// everything stands (world/mirror.js), with roofs to 2 m from the city's maps, and what it meets is coloured from the map of wall
// colours (world/tones.js): sun and shade, rows of windows, lit rooms at night, the glow of the street. It costs only where
// something mirrors, and stops at the first thing it meets.
//
// uLevel is the quality: 0 phones and Low (soft sky and a guessed skyline, no search), 1 Medium and High, 2 Ultra.
import { LEVELS } from '../world/mirror.js'; import { count } from './order.js';

export const GLINTS = 24;      // lights that wet ground mirrors at once
const STEPS = 34;      // the most that a mirrored ray may take

export const GLASS = /* glsl */`
uniform sampler2D uTall, uTone; uniform float uLevel; uniform int uGlints; uniform vec4 uGlint[${GLINTS}]; uniform vec3 uGlintCol[${GLINTS}];
float hitAt = 1e4;      // hitAt: metres to the wall the last mirrored ray met
// the sky towards r, softened by blur (the spread of the mirrored rays, about radians)
vec3 skySeen(vec3 r, float blur){ return skyMap(vec3(r.x, max(r.y, .004), r.z), clamp(log2(float(textureSize(uSkyA, 0).x) * blur * .42), 0., 7.)).rgb; }

// what stands at p (metres from the corner of the city) at the height y, seen along d from s metres away; foot: metres that one dot covers there
vec3 citySeen(vec2 p, vec2 d, float y, float s, float foot, bool flat_, bool tree){
  vec2 all = uExt.zw - uExt.xy, u = p / all; vec4 t = texture2D(uTone, (p + d * 2.) / all); float light = t.r * t.r, warm = t.g * 2. - 1.; light *= light;
  vec3 c = light * vec3(1. + .42 * warm, 1., 1. - .55 * warm), air = mix(uHorizon, uZenith, .4), n = vec3(0., 1., 0.); float over = y - t.a * 255., shine = 1. - smoothstep(.55, 1., uCover) * .97;
  if (tree) c = vec3(.050, .078, .026); else if (flat_ && over < 2.5) c = mix(vec3(.105, .105, .102), vec3(.17, .18, .135) * (.8 + .4 * vnoise(p / 41.)), smoothstep(60., 350., s));       // a street, from far off blocks of streets, roofs and trees
  else if (flat_) c = mix(c, vec3(.24, .235, .225), .7);
  else if (!flat_) { vec2 e = vec2(2.2, 0.); vec2 g = vec2(texture2D(uMaps, (p + e.xy) / all).g - texture2D(uMaps, (p - e.xy) / all).g, texture2D(uMaps, (p + e.yx) / all).g - texture2D(uMaps, (p - e.yx) / all).g); float l = length(g); g = l > .004 ? -g / l : -d; n = vec3(g.x, 0., -g.y); }
  float sun = max(dot(n, uSun), 0.); if (sun > 0.) sun *= cityShadow(vec3(p.x + uExt.x, y + .5, -p.y - uExt.y) + n * 3.);
  float low = flat_ ? exp(-s * .012) * step(over, 2.5) : exp(-max(over, 0.) * .05), open_ = mix(1., .55, low); vec3 lit = air * .95 * open_ + uSunCol * sun * shine * .318; vec3 o = c * lit;
  if (!flat_ && !tree) {
    float f = y / 3.5, w = foot / 3.5 + .05, fr = fract(f), a = atan(-n.z, n.x), q = floor(a * 2.546479 + .5) / 2.546479, along = dot(p, vec2(-sin(q), cos(q))) / 3.2, wx = foot / 3.2 + .06, x = fract(along);
    float rows = mix(smoothstep(.22 - w, .22 + w, fr) - smoothstep(.86 - w, .86 + w, fr), .62, smoothstep(.25, .7, w)), cols = mix(smoothstep(.18 - wx, .18 + wx, x) - smoothstep(.82 - wx, .82 + wx, x), .62, smoothstep(.25, .7, wx)), pane = clamp(rows, 0., 1.) * mix(clamp(cols, 0., 1.), 1., smoothstep(.55, .8, t.b));
    vec3 back = skyBase(normalize(vec3(-d.x, .22, d.y))) * vec3(.62, .74, .80) * mix(.36, .62, t.b) * mix(1., .45, low); o = mix(o, back, pane * .84);
    if (uNight > .01) {
      o += (c + .06) * uNight * vec3(.030, .026, .024);       // the glow of the city on its walls
      vec2 id = floor(vec2(along, f)); float h = h21(id + floor(p / 61.)), on = mix(step(.70, h), .30, max(.55, smoothstep(.3, 1., max(w, wx)))), big = vnoise(p / 23. + y / 31.); vec3 bulb = mix(vec3(1., .60, .30), vec3(1., .84, .60), h21(id + 7.));
      o = mix(o, bulb * (.06 + .55 * fract(h * 17.)) * (.35 + 1.1 * big), on * pane * uNight);
      float base = 1. - smoothstep(3.2, 4.6, over); if (base > 0.) { float glow = textureLod(uLamps, (p - d * 3.) / all, 1.).r; o += base * smoothstep(.12, .5, glow) * vec3(1., .74, .47) * .2 * (.62 + .38 * vnoise(vec2(along * .5, 1.))) * uNight; }      // shop windows
    }
  }
  if (uNight > .01) { float glow = textureLod(uLamps, u, flat_ ? 1. : 3.).r; o += c * lampHue(vec2(p.x + uExt.x, -p.y - uExt.y)) * lampSum(glow) * uNight * (flat_ ? 1. : .4 * low); }
  return o;
}

// the colour of what a ray from q (at the height y0, climbing up for every metre) meets after S metres
vec3 metAt(vec2 q, vec2 d, float y0, float up, float S, float blur, bool ground, vec3 r, vec3 sky){
  vec2 all = uExt.zw - uExt.xy, at = clamp(q + d * S, vec2(1.), all - 1.); float Y = y0 + up * S; vec4 m = texture2D(uMaps, at / all); float g = texture2D(uTone, at / all).a * 255.; bool tree = !ground && m.b * 52. > m.g * 255. + .5, flat_ = ground;
  if (!tree && up < 0. && !ground) { float next = g + texture2D(uMaps, (at + d * 3.) / all).g * 255.; flat_ = next - Y < 1.8; }       // does it go on level behind the edge, or up a wall?
  if (!tree && !flat_) hitAt = min(hitAt, S); if (ground) Y = g; vec3 c;
  if (flat_ && Y < 1.5 && texelFetch(uTall, ivec2(at / 4.), 0).r < .002) c = mix(vec3(.02, .045, .05) * mix(uHorizon, uZenith, .4), skyBase(normalize(vec3(r.x, .16 - r.y, r.z))), .05 + .6 * pow(1. - clamp(-r.y, 0., 1.), 5.));       // the sea
  else c = citySeen(at, d, Y, S, S * (blur * 1.2 + .0012) + length(vW - cameraPosition) * .0016, flat_, tree);
  return mix(c, skyBase(vec3(r.x, max(r.y, .02), r.z)), 1. - exp(-S * (uHaze * 1.3 + fogAt(Y) * .6)));
}

// how far the roof or the crown at u stands above a ray at height y. For a mirror in the street (low > 0) the road itself is no wall, and below a crown one sees through
float overAt(vec2 u, float y, float low){ vec4 m = texture2D(uMaps, u); float g = texture2D(uTone, u).a * 255.; float h = max(m.g * 255., m.b * 52.); return h < low || low > 0. && m.b * 52. > m.g * 255. && y - g < 2.4 ? -99. : g + h - y; }

// what a mirror at \`from\` sees towards r. most: how many steps the search may take, coarse: 0 for full detail, 1 or 2 from far away
vec3 cityMirror(vec3 from, vec3 r, float blur, int most, int coarse){
  hitAt = 1e4; vec3 sky = skySeen(r, blur); vec2 all = uExt.zw - uExt.xy, q = vec2(from.x - uExt.x, -from.z - uExt.y), d = vec2(r.x, -r.z); float l = max(length(d), 2e-2), up = r.y / l; d /= l; d += vec2(lessThan(abs(d), vec2(1e-4))) * 2e-4;
  float s = .4, S = -1., thin = 0., thinS = 0., g = 0., low = up > -.002 ? 2.6 : 0.; vec2 at = q; int level = coarse; bool spent = true;
  ${count('i', 'most', STEPS)}
    vec2 a = q + d * s; float y = from.y + up * s; if (y > 232. || a.x < 0. || a.y < 0. || a.x >= all.x || a.y >= all.y) { spent = false; break; }
    int fine = min(coarse + (s > 260. ? 1 : 0) + (i * 5 > most * 2 ? 1 : 0) + (i * 10 > most * 7 ? 1 : 0), 3);      // far along, the search takes larger squares, so that it gets to an end
    level = max(level, fine); float c = float(4 << level); ivec2 cell = ivec2(a / c); vec2 e = ((vec2(cell) + step(0., d)) * c - a) / d; float run = max(min(e.x, e.y), 0.) + .03, top = texelFetch(uTall, cell, level).r * 255.;
    if (top + 1. <= y + min(up * run, 0.)) { s += run; level = min(level + 1, ${LEVELS - 1}); continue; }
    if (level > fine) { level = max(level - 2, fine); continue; }
    // Something in this square is high enough. Where exactly the ray meets it says the finer map of roofs, whose edges are smooth: the squares themselves never show
    float was = s; int parts = low > 0. ? 4 : 2 + level; ${count('k', 'parts + 1', 9, 1)}
      float sk = s + run * float(k) / float(parts); float over = overAt((q + d * sk) / all, from.y + up * sk, low), soft = .3 + min(sk * blur, .7);
      if (over > soft) { float lo = was; S = sk; ${count('n', '3 + coarse', 5)} float mid = (lo + S) * .5; if (overAt((q + d * mid) / all, from.y + up * mid, low) > 0.) S = mid; else lo = mid; } break; }
      if (over > -soft) { float w = over / soft * .5 + .5; if (w > thin) { thin = w; thinS = sk; } } was = sk;
    }
    if (S >= 0.) break; s += run;
  }
  // Out of steps among many roofs: the rest of the way in long strides, no tower is thinner than they are
  if (S < 0. && spent) for (int i = 0; i < 9; i++) {
    float stride = 14. + float(i) * 8., sk = s + stride; vec2 p = q + d * sk; float y = from.y + up * sk; if (y > 232. || p.x < 0. || p.y < 0. || p.x >= all.x || p.y >= all.y) break;
    if (overAt(p / all, y, low) > 0.) { float lo = s; S = sk; for (int n = 0; n < 5; n++) { float mid = (lo + S) * .5; if (overAt((q + d * mid) / all, from.y + up * mid, low) > 0.) S = mid; else lo = mid; } break; }
    s = sk;
  }
  // Nothing met: the sky, or on the way down the ground far off, in the haze of its distance. It is never left empty.
  vec3 far = sky; bool ground = false;
  if (S < 0. && up < -.002) { at = clamp(q + d * s, vec2(2.), all - 2.); g = texture2D(uTone, at / all).a * 255.; S = min(s + max(from.y + up * s - g, 0.) / -up, 9e3); ground = true; }
  if (S >= 0.) far = metAt(q, d, from.y, up, S, blur, ground, r, sky);
  if (thin > .12 && thinS < S - 1. || thin > .12 && S < 0.) { float was = hitAt; far = mix(far, metAt(q, d, from.y, up, thinS, blur, false, r, sky), thin); if (thin < .5) hitAt = was; }       // a ray that only grazes an edge sees part of it and part of what lies behind
  return far;
}

// The same for wet ground, where rays only climb. Its picture is blurred anyway, so walls and crowns fade in softly over the squares: an exact
// outline would end the light of the lamps in a ragged line.
vec3 streetMirror(vec3 from, vec3 r, float blur, int most){
  hitAt = 1e4; vec3 sky = skySeen(r, blur); vec2 all = uExt.zw - uExt.xy, q = vec2(from.x - uExt.x, -from.z - uExt.y), d = vec2(r.x, -r.z); float l = max(length(d), 2e-2), up = r.y / l; d /= l; d += vec2(lessThan(abs(d), vec2(1e-4))) * 2e-4;
  float s = .4, seen = 0., S = 0., gap = 0., edge = 0.; bool tree = false; int level = 0;
  ${count('i', 'most', STEPS)}
    vec2 a = q + d * s; float y = from.y + up * s; if (y > 232. || a.x < 0. || a.y < 0. || a.x >= all.x || a.y >= all.y) break;
    int fine = (i * 2 > most ? 1 : 0) + (i * 4 > most * 3 ? 1 : 0); level = max(level, fine); float c = float(4 << level); ivec2 cell = ivec2(a / c); vec2 e = ((vec2(cell) + step(0., d)) * c - a) / d; float run = max(min(e.x, e.y), 0.) + .03, top = texelFetch(uTall, cell, level).r * 255.;
    if (top <= y) { s += run; level = min(level + 1, ${LEVELS - 1}); continue; }
    if (level > fine) { level--; continue; }
    float g = texture2D(uTone, a / all).a * 255., H = top - g; if (H < 2.6) { s += run; continue; }          // no more than the street itself
    for (int k = 0; k < 3; k++) {
      float sk = s + run * (float(k) + .5) / 3., yk = from.y + up * sk; vec4 m = texture2D(uMaps, (q + d * sk) / all); float R = m.g * 255., t = m.b * 52., w = smoothstep(.10, .72, max(R, t) / H) * clamp((top + .5 - yk) / (.9 + sk * blur * 1.5), 0., 1.); if (t > R) w *= smoothstep(1.6, 3.2, yk - g);
      if (w > seen) { seen = w; S = sk; tree = t > R; gap = run / 3.; edge = H * .4 / 255.; }
    }
    if (seen > .9) break; s += run;
  }
  if (seen < .02) return sky;
  if (gap > .15 && !tree) { float a = max(S - gap, .1); for (int i = 0; i < 4; i++) { float m = (a + S) * .5; if (texture2D(uMaps, (q + d * m) / all).g > edge) S = m; else a = m; } }      // exactly where the wall begins, so that its picture glides instead of stepping
  if (!tree && seen > .5) hitAt = S;
  return mix(sky, mix(citySeen(q + d * S, d, from.y + up * S, S, S * (blur * 1.2 + .0012) + length(from - cameraPosition) * .0016, false, tree), skyBase(vec3(r.x, max(r.y, .02), r.z)), 1. - exp(-S * (uHaze * 1.3 + fogAt(from.y + up * S * .5) * .7))), seen);
}

// the light version: the sky above a soft, uneven line of roofs, darker the more is built around p
float patches(vec3 r, float n){ float a = r.x / (abs(r.x) + abs(r.z) + 1e-4); return .5 + .5 * sin(a * n + 2. * sin(a * n * .37 + r.y * 5.)); }      // lights here and there around the horizon
vec3 roughMirror(vec3 p, vec3 r, float open_, float up){ float lim = mix(.95, .08, open_) * (1. - up); lim *= mix(.7, 1.2, vnoise(vec2(atan(r.z, r.x) * 5., p.y * .02))); vec3 sky = skyBase(vec3(r.x, max(r.y, .01), r.z)); 
  vec3 town = skyBase(normalize(vec3(r.x, .7, r.z))) * mix(.16, .34, vnoise(vec2(atan(r.z, r.x) * 11., p.y * .05 + r.y * 2.5))) * vec3(1.06, 1., .93) * mix(.55, 1., smoothstep(-.25, .05, r.y));      // the houses opposite, in the light of the sky above, and the street
  if (uNight > .02) town += uNight * mix(vec3(.010, .011, .014), vec3(.085, .056, .030), smoothstep(.35, -.5, r.y) * smoothstep(.1, .9, patches(r, 9.)));
  return mix(town, sky, smoothstep(lim - .12, lim + .12, r.y)); }

// Wet ground. film: how wet the surface is, pud: 1 where water stands. The mirrored picture is blurred on a damp street and sharp in
// a puddle. The lights near by come on top (world/glints.js), each through the usual formula for a rough mirror, which draws long
// streaks towards the eye by itself.
vec3 wetSeen(vec3 p, vec3 n, vec3 v, float film, float pud, float open_, out float F){
  float ndv = max(dot(-v, n), .02); F = (.02 + .98 * pow(1. - ndv, 5.)) * mix(film * .62, 1., pud); if (F < .012) return vec3(0.);
  vec3 r = reflect(v, n); r.y = max(r.y, .012); r = normalize(r); vec3 c; hitAt = 1e4;
  if (uLevel < .5) {
    c = roughMirror(p, r, open_, 0.);
    if (uNight > .02) { vec2 u = cityUV(p + vec3(r.x, 0., r.z) * clamp(2.2 / r.y, 3., 46.)); if (inCity(u)) c += vec3(1., .66, .34) * uNight * smoothstep(.10, .9, textureLod(uLamps, u, 1.).r) * .42 * smoothstep(.62, .12, r.y) * mix(.25, 1., patches(r, 34.)); }      // the lit fronts across the street
  } else c = streetMirror(p + vec3(0., .12, 0.), r, mix(.055, .005, pud), uLevel > 1.5 ? 34 : 18);
  if (uGlints > 0) {
    vec3 sum = vec3(0.); float a = mix(.085, .02, pud); a *= a; vec3 tilt = normalize(mix(vec3(0., 1., 0.), n, .5));
    ${count('i', 'uGlints', GLINTS)}
      vec3 to = uGlint[i].xyz - p; float d = length(to); to /= d; if (to.y >= .004) { float k = max(dot(normalize(to - v), tilt), 0.), t = 1. - k * k * (1. - a), D = a / (t * t) / (d * d + 60.) / max(ndv, .12);
      sum += uGlintCol[i] * D / (1. + D * mix(2.6, 1., pud)) * smoothstep(.6, 1.05, hitAt / d); }
    }
    c += sum * uNight;
  }
  return c;
}
`;
