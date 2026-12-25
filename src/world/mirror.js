// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What still water mirrors: a map of how high everything stands, and a search through it along a ray. The map holds the highest
// point of every 4 m, and of every 8, 16, 32 m and so on above that. The search crosses open water in big strides and looks
// closely only where something is high enough to be met, so it is quick and never strides over a tower.
import * as THREE from 'three'; import { count } from '../core/order.js';
export const CELL = 4, LEVELS = 7; const LOW = 1.8;          // m; how many sizes of squares, the largest is 256 m; what is lower than this is no more than shore

// sky: see skyline.js. Returns the squares of each size, whole metres above zero.
// Boats count only as high as their hulls, and only where they lie: for pilots skyline.js keeps a wide circle up to the top of the mast free.
export function heights(sky) {
  const [x0, y0, x1, y1] = sky.e, most = 1 << LEVELS - 1, fit = (v) => Math.ceil(v / CELL / most) * most, w = fit(x1 - x0), h = fit(y1 - y0), first = new Uint8Array(w * h), k = CELL / 2, t = sky.t;
  for (let j = 0; j < sky.h; j++) { const J = Math.floor(j / k), g = Math.min(t.h - 1, Math.round((j + .5) / sky.h * t.h - .5)) * t.w; for (let i = 0; i < sky.w; i++) { const z = t.cm[g + Math.min(t.w - 1, Math.round((i + .5) / sky.w * t.w - .5))] / 100 - 20 + sky.built(j * sky.w + i), q = J * w + Math.floor(i / k); if (z > LOW && z > first[q]) first[q] = Math.min(255, Math.round(z)); } }
  const b = sky.man.boats || []; for (let i = 0; i < b.length; i += 6) { const c = Math.cos(b[i + 2]), n = Math.sin(b[i + 2]), hull = Math.min(3, 1.2 + b[i + 3] * .09), all = Math.max(1, Math.round(b[i + 3] / CELL)); for (let k = 0; k < all; k++) { const f = ((k + .5) / all - .5) * b[i + 3], I = Math.floor((b[i] + c * f - x0) / CELL), J = Math.floor((b[i + 1] + n * f - y0) / CELL); if (I >= 0 && J >= 0 && I < w && J < h) first[J * w + I] = Math.max(first[J * w + I], Math.round(hull)); } }
  const out = [{ data: first, width: w, height: h }];
  for (let l = 1; l < LEVELS; l++) { const a = out[l - 1], W = a.width / 2, H = a.height / 2, d = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * 2 * a.width + i * 2; d[j * W + i] = Math.max(a.data[q], a.data[q + 1], a.data[q + a.width], a.data[q + a.width + 1]); } out.push({ data: d, width: W, height: H }); }
  return out;
}
export function tall(sky) {
  const m = heights(sky), t = new THREE.DataTexture(m[0].data, m[0].width, m[0].height, THREE.RedFormat, THREE.UnsignedByteType); t.mipmaps = m; t.generateMipmaps = false; t.minFilter = THREE.NearestMipmapNearestFilter; t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  t.onUpdate = () => { t.image = { ...t.image, data: null }; t.mipmaps = m.map((q) => ({ ...q, data: null })); t.onUpdate = null; }; return t;      // from then on only the graphics card holds it: 5 MB
}

// from: a place on the water, to: the direction of the mirrored ray, soft: how much its end is blurred with the distance, s: how many metres on the search begins.
// Returns how surely something is met, how far away and how high; `at` is where, in metres from the corner of the city.
// The squares only say where to look. How high something really stands there is read from the city's maps, whose edges are smooth:
// roofs and trees to 2 m, and the squares, blended into each other, for what is low: quays, docks and the hulls of boats.
export const MIRROR = /* glsl */`uniform sampler2D uTall, uTone; uniform float uLevel;
float stands(vec2 a, vec2 all, out bool low){
  vec4 m = texture2D(uMaps, a / all); float g = texture2D(uTone, a / all).a * 255., built = max(m.g * 255., m.b * 52.); vec2 c = a / ${CELL}. - .5, f = fract(c); ivec2 i = ivec2(floor(c)), end = textureSize(uTall, 0) - 1; ivec2 j = min(i + 1, end); i = max(i, ivec2(0));
  float b = min(mix(mix(texelFetch(uTall, i, 0).r, texelFetch(uTall, ivec2(j.x, i.y), 0).r, f.x), mix(texelFetch(uTall, ivec2(i.x, j.y), 0).r, texelFetch(uTall, j, 0).r, f.x), f.y) * 255., g + 3.); low = b > g + built; return low ? b : built > .6 ? g + built : 0.;
}
vec3 mirrored(vec3 from, vec3 to, float soft, float s, out vec2 at, out bool low){
  vec2 q = vec2(from.x - uExt.x, -from.z - uExt.y), all = uExt.zw - uExt.xy; float l = max(length(to.xz), 1e-4), up = to.y / l; vec2 d = vec2(to.x, -to.z) / l; d += vec2(lessThan(abs(d), vec2(1e-5))) * 2e-5; vec3 best = vec3(0.); int level = 1, parts = uLevel < .5 ? 2 : 3; at = q;
  float own = stands(q, all, low); low = false;      // the wall beside this very place must not be met by a ray that leaves it: only what is higher than here counts
  for (int i = 0; i < 52; i++) {
    vec2 a = q + d * s; float y = from.y + up * s; if (a.x < 0. || a.y < 0. || a.x >= all.x || a.y >= all.y || y > 230.) break;
    float c = float(${CELL} << level); ivec2 cell = ivec2(a / c); vec2 e = ((vec2(cell) + step(0., d)) * c - a) / d; float top = texelFetch(uTall, cell, level).r * 255., run = max(min(e.x, e.y), 0.) + .02, w = .35 + s * soft;
    if (top + w * .6 <= y) { s += run; level = min(level + 1, ${LEVELS - 1}); } else if (level > 0) level--;
    else {
      ${count('k', 'parts', 3)} float sk = s + run * (float(k) + .5) / float(parts), yk = from.y + up * sk; bool lo; vec2 p = q + d * sk; float h = stands(p, all, lo), n = smoothstep(-w, w, h - yk - w * .4) * smoothstep(.1, .7, h - own); if (n > best.x) { best = vec3(n, sk, yk); at = p; low = lo; } }
      if (best.x > .95) break; s += run;
    }
  }
  return best;
}
`;
