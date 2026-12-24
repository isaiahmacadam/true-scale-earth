// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How sunlight travels through the air: the same few numbers for the graphics card, which paints the sky with them, and for
// the program, which takes the colour of the sun and of the sky from them. Distances in kilometres.
// How far below the horizon the sun still colours the sky, in radians. Below that only single rays are left in these sums, and those
// are deep red, while a real late dusk stays blue: the light that reaches it has bounced through the ozone high up.
export const DUSK = -7.5 * Math.PI / 180;
// To what power the colour of sunlight is taken: 1 is what a meter shows. A camera and an eye get used to the warm light of an
// evening, so that sunlight is gold rather than orange, bark and brick don't glow like embers, and clouds are cream.
export const USED = .78;
const EARTH = 6360, TOP = 6460, RAY = [.005802, .013558, .0331], MIE = .0045, OZONE = [.00065, .001881, .000085], RAY_H = 8, MIE_H = 1.2;

export const AIR = /* glsl */`
const float EARTH = ${EARTH}., TOP = ${TOP}.; const vec3 RAY = vec3(${RAY}), OZONE = vec3(${OZONE}); uniform float uDust;
float exitAt(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; return h < 0. ? -1. : -b + sqrt(h); }
float hitAt(vec3 o, vec3 d, float r){ float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; return h < 0. ? -1. : -b - sqrt(h); }
vec3 airAt(float h){ return vec3(exp(-h / ${RAY_H}.), exp(-h / ${MIE_H.toFixed(1)}) * uDust, max(0., 1. - abs(h - 25.) / 15.)); }      // gas, dust, ozone
vec3 dimmed(vec3 a){ return exp(-(RAY * a.x + ${(MIE * 1.11).toFixed(6)} * a.y + OZONE * a.z)); }
// what is left of the sunlight at a place; nothing in the shadow of the earth
vec3 sunThrough(vec3 p, vec3 s){ if (hitAt(p, s, EARTH) > 0.) return vec3(0.); float L = exitAt(p, s, TOP), t = 0.; vec3 a = vec3(0.); for (int i = 0; i < 10; i++) { float n = pow(float(i + 1) / 10., 2.) * L, dt = n - t; a += airAt(length(p + s * (t + dt * .5)) - EARTH) * dt; t = n; } return dimmed(a); }
// the light the air itself sends along a ray of length far (km), and how much of what lies behind still gets through
vec3 airLight(vec3 o, vec3 d, vec3 s, float far, out vec3 left_){
  float L = min(exitAt(o, d, TOP), far), g = hitAt(o, d, EARTH); if (g > 0.) L = min(L, g); float mu = dot(d, s), t = 0.; vec3 a = vec3(0.), c = vec3(0.);
  float pr = .0596831 * (1. + mu * mu), G = .76, pm = .1193662 * (1. - G * G) * (1. + mu * mu) / ((2. + G * G) * pow(1. + G * G - 2. * G * mu, 1.5));
  for (int i = 0; i < 18; i++) { float n = pow(float(i + 1) / 18., 2.) * L, dt = n - t; vec3 p = o + d * (t + dt * .5); float h = length(p) - EARTH; vec3 q = airAt(h); a += q * dt * .5; vec3 T = dimmed(a), S = sunThrough(p, s);
    vec3 up = p / length(p), soft = sunThrough(up * (EARTH + h + 6.), normalize(s + up * .25));                     // light that has bounced around in the air already
    c += T * dt * (q.x * RAY * (pr * S + .055 * soft) + q.y * ${MIE} * (pm * S + .05 * soft)); a += q * dt * .5; t = n; }
  left_ = dimmed(a); return c;
}
`;

// These sums follow light that bounces once, and a little of what bounces twice. What bounces more often is mostly blue, so without
// it the low sky turns green, the more so the lower the sun. This makes up for it, [r, g, b] for a sun e degrees high. Compared with
// photos of the same shores by day and in the evening.
export function whiteAt(e) { const s = (a, b) => { const t = Math.min(1, Math.max(0, (e - a) / (b - a))); return t * t * (3 - 2 * t); }, k = s(-4, 3), low = k * (1 - s(8, 40)); return [1, 1 + .03 * low, 1 + .08 * k + .13 * low]; }

// the same sunThrough, for the program: [r, g, b] left of the sunlight for a sun `e` radians above the horizon, seen from h km up
export function sunThrough(e, h = .05, dust = 1) {
  const s = [Math.cos(e), Math.sin(e)], p = [0, EARTH + h], b = p[1] * s[1], cut = b * b - (p[1] ** 2 - EARTH ** 2); if (cut > 0 && -b - Math.sqrt(cut) > 0) return [0, 0, 0];
  const L = -b + Math.sqrt(b * b - (p[1] ** 2 - TOP ** 2)), a = [0, 0, 0]; let t = 0; for (let i = 0; i < 24; i++) { const n = ((i + 1) / 24) ** 2 * L, dt = n - t, m = t + dt / 2, z = Math.hypot(s[0] * m, p[1] + s[1] * m) - EARTH; a[0] += Math.exp(-z / RAY_H) * dt; a[1] += Math.exp(-z / MIE_H) * dust * dt; a[2] += Math.max(0, 1 - Math.abs(z - 25) / 15) * dt; t = n; }
  return RAY.map((r, i) => Math.exp(-(r * a[0] + MIE * 1.11 * a[1] + OZONE[i] * a[2])));
}

// the same airLight without the middle steps: the colour of the clear sky at (dx, dy) for a sun at height `e`, `mu` the cosine between them
export function airLight(dy, mu, e, dust = 1) {
  const o = [0, EARTH + .02], b = o[1] * dy, L = -b + Math.sqrt(b * b - (o[1] ** 2 - TOP ** 2)), dx = Math.sqrt(1 - dy * dy), a = [0, 0, 0], c = [0, 0, 0], G = .76, add = (h, dt) => { a[0] += Math.exp(-h / RAY_H) * dt; a[1] += Math.exp(-h / MIE_H) * dust * dt; a[2] += Math.max(0, 1 - Math.abs(h - 25) / 15) * dt; };
  const pr = .0596831 * (1 + mu * mu), pm = .1193662 * (1 - G * G) * (1 + mu * mu) / ((2 + G * G) * (1 + G * G - 2 * G * mu) ** 1.5); let t = 0;
  for (let i = 0; i < 18; i++) {
    const n = ((i + 1) / 18) ** 2 * L, dt = n - t, m = t + dt / 2, h = Math.hypot(dx * m, o[1] + dy * m) - EARTH; add(h, dt / 2); const S = sunThrough(e, Math.max(h, 0), dust), f = sunThrough((e + .245) / 1.03, Math.min(Math.max(h, 0) + 6, 99), dust);
    for (let k = 0; k < 3; k++) { const T = Math.exp(-(RAY[k] * a[0] + MIE * 1.11 * a[1] + OZONE[k] * a[2])); c[k] += T * dt * (Math.exp(-h / RAY_H) * RAY[k] * (pr * S[k] + .055 * f[k]) + Math.exp(-h / MIE_H) * dust * MIE * (pm * S[k] + .05 * f[k])); }
    add(h, dt / 2); t = n;
  }
  return c;
}
