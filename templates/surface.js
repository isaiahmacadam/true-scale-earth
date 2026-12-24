// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Read first what went wrong before: docs/COMMON_FAULTS.md#surfaces-light-and-night
// TEMPLATE: round river stones, for a surface drawn in code. Add the line at the end of SURFACES in src/core/surfaces.js.
// Its place in that list is its number. To use it on the ground, add it to `rows` in groundMaterial (src/core/materials.js)
// with the metres that one tile covers. For landmarks, add a finish in src/world/site.js.
// Name, roughness 0..1, strength of the relief, and the code: set the colour `c` and the height `h` from `uv` (0..1).
// Helpers: noise, wave, stones, cracks, bond and tone, explained at the top of surfaces.js. Whole numbers of cells keep it seamless.
export default ['riverstone', .8, 1.6, `vec3 s = stones(uv, 14, 71u); float edge = smoothstep(.02, .16, s.y);
    c = mix(vec3(.16, .15, .14), tone(vec3(.50, .49, .47), (s.z - .5) * .5 + noise(uv, 1.2, 4., 64., 72u) * .06), edge); h = edge * (1.4 - s.x);`];
