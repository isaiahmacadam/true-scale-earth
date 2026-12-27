// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The ground of a forest and its trails, for groundMaterial in materials.js. All sizes in metres.
// Source: own design, after photos of Stanley Park's trails from 2008 to 2021: grey-brown gravel under red-brown cedar needles, trodden pale
// in the middle, dark and loose along the edges, and a floor of old needles with moss in patches.

// fallen needles: short streaks, each one lying its own way, 0 to 1. n: the share of places with one. w: half the width of a dot of the picture
export const NEEDLES = `
float strewn_(vec2 p, float s, float n, float w){ vec2 q = p / s, i = floor(q), h = h22(i + 7.); if (h21(i + 3.) > n) return 0.; float a = h.x * 6.2832; vec2 d = q - i - .5 - (h - .5) * .3; d = vec2(cos(a) * d.x + sin(a) * d.y, abs(cos(a) * d.y - sin(a) * d.x + d.x * d.x * (h.y - .5) * .5)); return (1. - smoothstep(.030, .030 + w / s + .02, d.y)) * step(abs(d.x), .42) * (.55 + .45 * h.y); }
float needles_(vec2 p, float n, float w){ return max(strewn_(p, .062, n, w), max(strewn_(mat2(.8, -.6, .6, .8) * p + 3.7, .085, n, w), strewn_(mat2(.4, .9165, -.9165, .4) * p + 9.1, .110, n * .8, w))); }`;

// surface 33. In: way_ (metres inside the edge, how earthy); changes col, r, wear_ and dip
export const TRAIL = `
      if (m == 33) {
        float in_ = way_.x, near_ = 1. - smoothstep(5., 24., dist), trod_ = smoothstep(.25, 1.15, in_ + (fbm(p * .9 + 4.) - .5) * .9), grit_ = dot(col, vec3(.3, .55, .15)) / .30, fine_ = vnoise(p * 48.) * .5 + vnoise(p * 120.) * .5;
        vec3 dry_c = mix(vec3(.205, .192, .172), vec3(.158, .128, .094), way_.y), dark_c = mix(vec3(.105, .092, .072), vec3(.054, .038, .023), way_.y); col = mix(dark_c, dry_c, trod_ * .75 + .25 * macro) * mix(.72, 1.2, clamp(grit_, 0., 1.4) * .7) * mix(.86, 1.12, fbm(p * .4 + 8.)) * (1. + (fine_ - .5) * .5 * near_);
        // old needles: thick along the edges, swept by feet from the middle
        float bed_ = way_.y * (.25 + .75 * (1. - trod_)) * smoothstep(.22, .62, fbm(p * 1.1 + 17.) + .25 * (1. - trod_)); col = mix(col, vec3(.098, .052, .026) * (.7 + .6 * vnoise(p * 31.)), bed_ * .62); if (near_ > 0.) col = mix(col, vec3(.170, .092, .042), needles_(p, .12 + .75 * bed_, dist * .0006) * near_ * way_.y * .75);
        // single stones that feet have pressed in, and roots that cross under a thin cover of earth
        if (near_ > 0.) { float st_ = smoothstep(.80, .92, vnoise(p * 26.) + .05 * trod_); col = mix(col, vec3(.20, .19, .172) * (.55 + .7 * vnoise(p * 6.)), st_ * near_ * .5); wear_ += (vec2(vnoise(p * 26. + .8), vnoise(p * 26. + 40.)) - .5) * st_ * near_ * .8; }
        float ro_ = way_.y * smoothstep(.56, .70, vnoise(p * .23 + 31.)) * smoothstep(.42, .60, vnoise(p * 1.15 + 60.)); if (ro_ > 0. && dist < 40.) { vec2 w1_ = p * .9 + (vec2(vnoise(p * 1.4), vnoise(p * 1.4 + 9.)) - .5) * .9; float a_ = vnoise(w1_) - .5, w2_ = .030 + .025 * vnoise(p * .7), on_ = (1. - smoothstep(w2_ * .6, w2_, abs(a_))) * ro_; col = mix(col, mix(vec3(.085, .058, .040), vec3(.19, .145, .11), smoothstep(w2_, 0., abs(a_))) * (.8 + .4 * vnoise(p * 40.)), on_ * .9); col *= 1. - .45 * smoothstep(w2_ * 2.6, w2_, abs(a_)) * (1. - on_) * ro_; r = mix(r, .8, on_); dip -= on_ * .3; }
        dip += (vnoise(p * .55 + 12.) - .40) * .55 * smoothstep(.3, .9, in_); r = mix(.97, .9, trod_);
      }`;

// surface 9, and the first metre beside a trail
export const FLOOR = `
      if (m == 9 && vert < .5) {
        float near_ = 1. - smoothstep(6., 26., dist), moss_ = smoothstep(.42, .60, fbm(p * .24 + 3.) * .62 + vnoise(p * 1.7) * .24 + vnoise(p * 7.) * .14), edge_ = smoothstep(-1.5, -.1, way_.x), far_ = smoothstep(16., 60., dist); vec3 duff_ = mix(vec3(.036, .024, .014), vec3(.088, .054, .028), vnoise(p * 2.1) * .6 + vnoise(p * 9.) * .4) * (.62 + .9 * dot(col, vec3(.3, .55, .15)) / .12 * .4);
        if (near_ > 0.) { duff_ = mix(duff_, vec3(.150, .084, .040), needles_(p, .85, dist * .0006) * near_ * .5); duff_ = mix(duff_, vec3(.030, .020, .014), strewn_(p, .62, .30, dist * .0006) * near_); }
        vec3 green_ = vec3(.040, .066, .014) * (.55 + .9 * vnoise(p * 2.3)) * (.7 + .6 * vnoise(p * 38.) * near_ + .3 * (1. - near_)); col = mix(duff_, green_, max(moss_ * (1. - .6 * edge_) * .85, .55 * far_)); r = .96;
      }
      if (m == 2 && way_.x > -1.4) col = mix(col, vec3(.085, .062, .038) * (.6 + .8 * vnoise(p * 9.)), smoothstep(-1.1, 0., way_.x) * smoothstep(.35, .6, vnoise(p * 3.3) * .6 + vnoise(p * 13.) * .4) * .8);
      // dark wet earth along a lake: in the woods from some metres before the water, under a lawn only on the bank itself
      if (way_.z > 0. && (m == 2 || m == 9)) { float n_ = fbm(p * .9) - .5, mud_ = m == 9 ? smoothstep(.09, .40, way_.z + n_ * .5) : smoothstep(.535, .64, way_.z + n_ * .16 + (vnoise(p * 11.) - .5) * .06); col = mix(col, mix(vec3(.030, .026, .017), vec3(.058, .047, .031), m == 2 ? vnoise(p * 1.7) : 0.) * (.7 + .6 * vnoise(p * 7.)), mud_ * .85); r = mix(r, .90, mud_); }`;
