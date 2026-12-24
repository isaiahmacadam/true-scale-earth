// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Light from a small round source mirrored by water whose slopes scatter around g with a mean square of s2: a path of glitter. The sun, the moon,
// fireworks (water.js) and every lamp by the water (lamp-paths.js) go through the same ripples, so all of them break up in the same way.
export const GLITTER = /* glsl */`vec3 glitter(vec3 v, vec3 to, vec2 g, float s2, vec3 light){ if (to.y < -.03) return vec3(0.); vec3 h = normalize(to - v); vec2 d = -h.xz / h.y - g; float f = .02 + .98 * pow(1. - max(dot(-v, h), 0.), 5.); return light * min(f * exp(-dot(d, d) / s2) / (3.1416 * s2 * 4. * h.y * h.y * h.y * h.y * max(-v.y, .07)), 14.) * smoothstep(-.03, .03, to.y); }`;
