// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The light of the city for what is rough, not made of metal, and stands there in great numbers: the pictures of far trees. From the air a dozen of them lie behind each other
// in one dot, each with soft edges, and each asked the maps for shade, clouds, haze and the light thrown back all over again. That was 40 percent of the time for a picture.
// But a whole tree far away stands in the same shade, below the same cloud and behind the same haze. So this is asked at its corners (ONCE), and what is left for a dot
// (PLAIN) is the same sum as in shared.js and three.js, without what only metal, lacquer and glass need. Fog alone is asked dot by dot: its top lies between the foot of a tree and its tip. Whoever changes the light there changes it here too: tests/plain.test.js.
export const LIT = 'varying vec4 vLit, vClear; varying vec3 vAir;';      // vLit: how open the sky is, how closed in it is, the sun's light past roofs, past clouds. vClear: how clear the air is, and in alpha the sunlight that ground and walls around throw back

// For the corners, where `open_` is known. from: the place whose shade counts
export const ONCE = (from) => `vLit = vec4(open_, deep_, cityShadow(${from}), uFog.x > 0. ? 1. : cloudShade(vW)); vec2 lit_ = cityUV(vW); vAir = farHaze(vec3(0.), vW); vClear = vec4(farHaze(vec3(1.), vW) - vAir, uSun.y < -.02 || !inCity(lit_) ? 0. : around(lit_, 0.));`;

// For a dot, after its colour. shade: the light past roofs, there. soft: how far the way it looks is turned towards the viewer
export const PLAIN = (shade, soft) => `vec3 v_ = normalize(cameraPosition - vW), n_ = normalize(fN + v_ * ${soft}), shine_, lamp_ = lampLight(vW, n_, -v_, rough_, shine_), glow_ = emi + diffuseColor.rgb * lamp_ + shine_ * lampy + nightGlow(diffuseColor.rgb, occ) * mix(.4, 1., dark_);
  vec3 sun_ = sunLights[0].color, l_ = inverseTransformDirection(sunLights[0].direction, viewMatrix), h_ = normalize(l_ + v_); sunny *= mix(1., .3 + .7 * dark_, uNight);
  float nl_ = clamp(dot(n_, l_), 0., 1.), nv_ = clamp(dot(n_, v_), 0., 1.), nh_ = clamp(dot(n_, h_), 0., 1.), vh_ = clamp(dot(v_, h_), 0., 1.);
  #if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
  if ((veiled() > 0. || nl_ > 0.) && sun_.g > 0.) {
    float out_ = smoothstep(uSunFar * .75, uSunFar * .95, vSunShadowWorldPosition.w), near_ = 1.; if (out_ < 1. && receiveShadow) { far_ = veiled() > 0. || uSoft <= 0. ? 0. : uSoft * castFar(vW); near_ = getSunShadow(sunShadowMap[0], sunLightShadows[0], 0); }
    sun_ *= (out_ > 0. ? mix(near_, ${shade}, out_) : near_) * (uFog.x > 0. ? cloudShade(vW) : vLit.w); under_ = mix(1., .7 + .3 * near_, veiled());
  }
  #endif
  vec3 sky_ = ambientLightColor, seen_ = vec3(0.);
  #ifdef USE_ENVMAP
  sky_ += PI * envMapIntensity * textureLod(envMap, envMapRotation * n_, ENVMAP_MAX_LOD).rgb; seen_ = envMapIntensity * textureLod(envMap, envMapRotation * normalize(mix(reflect(-v_, n_), n_, pow4(rough_))), roughnessToMip(rough_)).rgb;
  #endif
  // how much a rough skin mirrors: of the sun (three.js: BRDF_GGX), and of the sky (computeMultiscattering)
  vec2 lobe_ = textureLod(dfgLUT, vec2(rough_, nv_), 0.).rg; float all_ = lobe_.x + lobe_.y, once_ = .04 * lobe_.x + lobe_.y, mirror_ = once_ + once_ * .085714 / (1. - (1. - all_) * .085714) * (1. - all_);
  float a_ = pow4(rough_), f_ = mix(.04, 1., exp2((-5.55473 * vh_ - 6.98316) * vh_)), d_ = nh_ * nh_ * (a_ - 1.) + 1.; d_ = f_ * RECIPROCAL_PI * a_ / (d_ * d_) * .5 / max(nl_ * sqrt(a_ + (1. - a_) * nv_ * nv_) + nv_ * sqrt(a_ + (1. - a_) * nl_ * nl_), EPSILON) * (1. + .04 * (1. / all_ - 1.));
  vec3 thrown_ = uHorizon * .2 * max(-N.y, 0.) * (1. - uNight) + uSunCol * vec3(1.04, .98, .88) * (1. - veiled()) * vClear.a * (.7 - .45 * N.y) * mix(.3, 1., deep_) * .8;
  vec3 outgoingLight = (diffuseColor.rgb * RECIPROCAL_PI * (sun_ * nl_ * (1. - f_) * sunny + under_ * (occ * (1. - mirror_) * sky_ + thrown_ * bounce_ * mix(1., occ, .5))) + sun_ * nl_ * d_ * gloss * sunny * (1. - veiled()) * mix(1., .1, uNight) + seen_ * mirror_ * occS * under_ + glow_) * vClear.rgb + vAir; if (uFog.x > 0.) outgoingLight = fogged(outgoingLight, cameraPosition, vW);`;
