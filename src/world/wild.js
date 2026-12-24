// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The colour of grass that nobody mows, once for the ground (FINISH.meadow in site.js) and once for the blades on it (tall-grass.js):
// straw, rust and fresh green in patches of a few metres. c: the colour of the surface, p: metres east and north.
// Source: seen in photos of the planted banks at the convention centre, taken in summer. The share of dry grass is a guess.
export const WILD = /* glsl */`vec3 wild(vec3 c, vec2 p){ float g = fbm(p * .085 + 4.), m = fbm(p * .42 + 7.), k = g * .62 + m * .38;
  vec3 o = mix(c * vec3(.62, .98, .62), c * vec3(1.02, 1.12, .82), smoothstep(.26, .42, k)); o = mix(o, c * vec3(1.62, 1.26, 1.18), smoothstep(.43, .56, k)); return mix(o, c * vec3(1.42, .86, .92), smoothstep(.58, .72, g * .4 + vnoise(p * .23 + 30.) * .6) * .75) * mix(.82, 1.14, m); }`;
