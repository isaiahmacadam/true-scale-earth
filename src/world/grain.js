// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The look of the stones on every shore: their surface and their colours, one for the map's boulders and for those that a hand-made model lays.
import { special } from './kit.js';

// boulders, known by a roughness that nothing else has: clouded and speckled stone, dark and smooth where the sea reaches
special('prop', { finish: `if (abs(vKit.x - .97) < .008) {
  vec3 n_ = abs(normalize(cross(dFdx(vW), dFdy(vW)))); vec2 v_ = n_.y > .6 ? vW.xz : n_.x > n_.z ? vW.zy : vW.xy; float a_ = exp(-length(vW - cameraPosition) * .03), g_ = vnoise(v_ * 21.) * .5 + vnoise(v_ * 67.) * .5; diffuseColor.rgb *= mix(vec3(.62, .62, .59), vec3(1.10, 1.10, 1.08), fbm(vW.xz * 2.1 + vW.y * vec2(1.3, -1.9))) * mix(1., mix(.45, 1.45, g_), a_);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .095, .040) * mix(.6, 1.3, g_), smoothstep(.55, .85, n_.y) * smoothstep(.50, .70, fbm(vW.xz * 1.7 + 20.)) * smoothstep(1.9, 2.6, vW.y) * step(vKit.x, .9725) * .6);      // moss on top, out of the reach of the sea
  float up_ = vW.y + (vnoise(vW.xz * .8) - .5) * .7, sea_ = smoothstep(1.45, .85, up_); diffuseColor.rgb *= mix(vec3(1.), vec3(.50, .50, .46), sea_);      // barnacles in the reach of every tide, brown weed below them
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .345, .31), smoothstep(.54, .72, vnoise(v_ * 38.) * .55 + vnoise(v_ * 7. + 5.) * .45) * smoothstep(1.7, 1.3, up_) * smoothstep(.45, .85, up_) * .8 * a_);
  float weed_ = smoothstep(1.05, .65, up_) * smoothstep(.30, .52, vnoise(v_ * 3.1) * .6 + vnoise(v_ * 17.) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.045, .032, .010), vec3(.155, .098, .026), vnoise(v_ * vec2(31., 19.))), weed_ * .9); rough_ = mix(rough_, .5, sea_); }` });
// granite of the coast: grey, dark, pale, tan and nearly white
export const TONES = [[1, .99, .96, 1], [.78, .79, .78, 1], [1.16, 1.13, 1.06, 1], [.64, .65, .65, 1], [1.08, 1.0, .89, 1], [1.32, 1.31, 1.26, 1]];
