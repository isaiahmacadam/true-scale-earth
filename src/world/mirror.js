// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What still water mirrors: a map of how high everything stands, and a search through it along a ray. The map holds the highest
// point of every 4 m, and of every 8, 16, 32 m and so on above that. The search crosses open water in big strides and looks
// closely only where something is high enough to be met, so it is quick and never strides over a tower.
import * as THREE from 'three';
export const CELL = 4, LEVELS = 7; const LOW = 1.8;          // m; how many sizes of squares, the largest is 256 m; what is lower than this is no more than shore

// sky: see skyline.js. Returns the squares of each size, whole metres above zero.
export function heights(sky) {
  const [x0, y0, x1, y1] = sky.e, most = 1 << LEVELS - 1, fit = (v) => Math.ceil(v / CELL / most) * most, w = fit(x1 - x0), h = fit(y1 - y0), first = new Uint8Array(w * h), k = CELL / 2, t = sky.t;
  for (let j = 0; j < sky.h; j++) { const J = Math.floor(j / k), g = Math.min(t.h - 1, Math.round((j + .5) / sky.h * t.h - .5)) * t.w; for (let i = 0; i < sky.w; i++) { const z = t.z[g + Math.min(t.w - 1, Math.round((i + .5) / sky.w * t.w - .5))] + sky.stands(j * sky.w + i), q = J * w + Math.floor(i / k); if (z > LOW && z > first[q]) first[q] = Math.min(255, Math.round(z)); } }
  const out = [{ data: first, width: w, height: h }];
  for (let l = 1; l < LEVELS; l++) { const a = out[l - 1], W = a.width / 2, H = a.height / 2, d = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * 2 * a.width + i * 2; d[j * W + i] = Math.max(a.data[q], a.data[q + 1], a.data[q + a.width], a.data[q + a.width + 1]); } out.push({ data: d, width: W, height: H }); }
  return out;
}
export function tall(sky) {
  const m = heights(sky), t = new THREE.DataTexture(m[0].data, m[0].width, m[0].height, THREE.RedFormat, THREE.UnsignedByteType); t.mipmaps = m; t.generateMipmaps = false; t.minFilter = THREE.NearestMipmapNearestFilter; t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

// from: a place on the water, to: the direction of the mirrored ray, soft: how much its end is blurred with the distance.
// Returns how surely something is met, how far away and how high; `at` is where, in metres from the corner of the city.
export const MIRROR = /* glsl */`uniform sampler2D uTall;
vec3 mirrored(vec3 from, vec3 to, float soft, out vec2 at){
  vec2 q = vec2(from.x - uExt.x, -from.z - uExt.y), all = uExt.zw - uExt.xy; float l = max(length(to.xz), 1e-4), up = to.y / l, s = 5.; vec2 d = vec2(to.x, -to.z) / l; d += vec2(lessThan(abs(d), vec2(1e-5))) * 2e-5; vec3 best = vec3(0.); int level = 3; at = q;
  for (int i = 0; i < 48; i++) {
    vec2 a = q + d * s; float y = from.y + up * s; if (a.x < 0. || a.y < 0. || a.x >= all.x || a.y >= all.y || y > 230.) break;
    float c = float(${CELL} << level); ivec2 cell = ivec2(a / c); vec2 e = ((vec2(cell) + step(0., d)) * c - a) / d; float top = texelFetch(uTall, cell, level).r * 255., next = s + max(min(e.x, e.y), 0.) + .02;
    if (top <= y) { s = next; level = min(level + 1, ${LEVELS - 1}); } else if (level > 0) level--;
    else { float k = min((top - y) / (1.5 + s * soft), 1.); if (k > best.x) { best = vec3(k, s, y); at = a; if (k > .95) break; } s = next; }
  }
  return best;
}
`;
