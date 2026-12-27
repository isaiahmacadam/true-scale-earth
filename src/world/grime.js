// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Ground that nobody polishes: stains, old gum, cigarette butts and scraps of paper, slabs that were mended, and alleys with their patches and
// their wet middle. The ground draws all of it by itself, where the fifth part of the leaf map (litter.js) says so; rough.js fills that part from
// cities/<city>/rough.json. Nothing here is a model, so a dirty street costs next to nothing more than a clean one.
// How much lies there: the City of Vancouver's street litter audit of 2023 counted 218 small pieces on 61 x 5.5 m of a busy sidewalk, 35 of 100 of them
// gum and 34 cigarette butts. What the pieces look like is our own drawing. No needles: rough.json says why.
// 3D made with: Claude Opus 5.6, GPT Astra 6.3

// The sixth band is present only for fine lawn edges. Read the size of the bound texture
// so all its users change together when the graphics level changes.
export const BANDS = 6, layers = 'float(textureSize(uLitter, 0).y / textureSize(uLitter, 0).x)';

// The second layer of the leaves' texture (512 points for 2 metres). Colour: what lies there. Alpha: which piece lies there first, 0 for bare ground.
export function scraps(S, r) {
  const data = new Uint8Array(S * S * 4); for (let i = 0; i < data.length; i += 4) { data[i] = 150; data[i + 1] = 140; data[i + 2] = 124; }
  const put = (count, long, wide, paint, from = 40) => {
    for (let n = 0; n < count; n++) {
      const x = r() * S, y = r() * S, a = r() * 6.283, L = long * (.75 + r() * .5) / 2, W = wide * (.75 + r() * .5) / 2, level = from + Math.floor((n + r()) / count * (255 - from)), c = Math.cos(a), s = Math.sin(a), R = Math.ceil(Math.hypot(L, W)) + 1, q = r(), t = r();
      for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const u = (k * c + j * s) / L, v = (j * c - k * s) / W, p = paint(u, v, q, t); if (!p) continue; const o = (((Math.round(y + j) + S) % S) * S + (Math.round(x + k) + S) % S) * 4; data[o] = p[0]; data[o + 1] = p[1]; data[o + 2] = p[2]; data[o + 3] = level; }
    }
  };
  const box = (u, v) => Math.abs(u) < 1 && Math.abs(v) < 1, dim = (c, k) => c.map((v) => v * k);
  const PAPER = [[196, 193, 184], [205, 203, 196], [168, 144, 110], [186, 180, 166], [150, 104, 88], [96, 112, 128], [176, 160, 128]];
  // torn paper, receipts, wrappers and flat cups: with a fold, and an edge that is not straight
  put(26, 24, 14, (u, v, q, t) => box(u * (1 + v * .12 * q) + Math.sin(v * 3 + q * 9) * .04, v + u * (t - .5) * .3) && !(q > .5 && u + v * (t < .5 ? 1 : -1) > 1.5) && dim(PAPER[Math.floor(q * q * 7)], u * (t - .5) > v * .3 ? 1 : .76), 90);
  put(30, 8, 4.5, (u, v, q) => box(u, v + u * .3 * q) && dim(PAPER[Math.floor(q * 7)], .92));
  // bottle caps, bits of foil and glass
  put(16, 7, 7, (u, v, q) => u * u + v * v < 1 && (q < .4 ? [150, 152, 150] : q < .6 ? [112, 52, 44] : q < .8 ? [96, 112, 84] : [186, 188, 190]));
  // butts: 27 mm long, a tan or white filter and a burnt end, stepped on
  put(230, 7.2, 2.4, (u, v, q) => box(u, v) && (u > .82 ? [58, 52, 46] : u < -.12 ? (q < .62 ? [186, 132, 78] : [214, 208, 196]) : [212, 208, 198]));
  return data;
}

// For the ground's shader, after the leaves. col, r, q, m, vert, dist and tar_ are its own
export const GRIME = `
  if (uLitterAt.w > 3.5 && vert < .5 && (tar_ || m == 1 || m == 11 || m == 7 || m == 12 || m == 14 || m >= 18 && m < 31)) {
    vec2 at_ = (p - uLitterAt.xy) * uLitterAt.z + .5; vec4 soot_ = max(abs(at_.x - .5), abs(at_.y - .5)) < .49 ? texture(uLitter, vec2(at_.x, (at_.y + 4.) / ${layers})) : vec4(0.);
    float g_ = soot_.r; if (g_ > .01) {
      float near_ = 1. - smoothstep(14., 42., dist), px_ = max(length(dFdx(p)), length(dFdy(p))), wall_ = soot_.b, n1_ = vnoise(p * .62 + 13.), n2_ = vnoise(p * 2.3 + 4.), n3_ = vnoise(p * 8.7), lane_ = step(.05, soot_.g);
      // slabs that were broken up and mended: other concrete, or a square of asphalt that was meant to be for a while
      if (m == 1) { vec2 s_ = floor(q / 1.5); float h_ = h21(s_ + 31.); col *= mix(1., .80 + .30 * h21(s_ + 7.), g_); if (h_ > 1. - .035 * g_) { col = vec3(.088, .087, .088) * (.75 + .5 * vnoise(p * 47.)); r = .93; } }
      if (lane_ > .5 && tar_) {      // an alley: a = metres from its middle, b = metres along it
        float t_ = (soot_.g - .1) / .9 * 3.1415927, a_ = (soot_.a - .5) * 12.; vec2 d_ = vec2(cos(t_), sin(t_)); float b_ = dot(p, d_);
        col = mix(col, vec3(dot(col, vec3(.3, .6, .1))) * vec3(1.42, 1.36, 1.27) + .012, .75);      // old tar has gone pale and a little brown
        vec2 c_ = vec2(b_ / 5.3 + step(0., a_) * .43, step(0., a_)), i_ = floor(c_); float h_ = h21(i_ + 11.), w_ = .16 + .32 * h21(i_ + 3.), l_ = .15 + .75 * h21(i_ + 5.);
        vec2 e_ = vec2((w_ - abs(fract(c_.x) - .5)) * 5.3, l_ * 2.2 - abs(abs(a_) - 1.15 - .5 * h21(i_ + 9.))); float in_ = min(e_.x, e_.y);
        if (h_ < .62) { float on_ = smoothstep(-px_, px_, in_); col = mix(col, col * mix(.52, 1.22, step(.24, h_) * h21(i_ + 21.)), on_); col *= 1. - .5 * (1. - smoothstep(.012, .03 + px_, abs(in_))) * step(-.03, in_); }      // patches, with a dark seam of tar around them
        float gut_ = abs(a_ + (vnoise(vec2(b_ * .23, 2.)) - .5) * .7), damp_ = (1. - smoothstep(.10, .42 + .5 * n1_, gut_)) * smoothstep(.30, .62, vnoise(vec2(b_ * .19, 9.)) + .25 * n2_); col *= 1. - .58 * damp_ * g_; r = mix(r, .42, damp_ * g_ * .8);      // the middle is the lowest: there it stays wet
      }
      // what was spilled, dragged and slept on: darkest at the foot of the walls
      float old_ = smoothstep(.42, .80, n1_ * .5 + n2_ * .32 + n3_ * .18 + wall_ * .20), drop_ = smoothstep(.80, .87, vnoise(p * 3.4 + 21.) * .8 + n3_ * .2);
      col *= mix(vec3(1.), vec3(.60, .565, .52), clamp(old_ * g_ * 1.25 + wall_ * g_ * .42, 0., 1.2)); col *= 1. - .34 * drop_ * g_ * near_; r = mix(r, .72, drop_ * g_ * near_ * .6);
      // gum: black by now, everywhere that people stand
      if (!tar_ && near_ > 0.) { for (int k = 0; k < 2; k++) { vec2 u_ = mat2(.8, -.6, .6, .8) * p * (k == 0 ? 3.1 : 5.7) + float(k) * 9.3, i_ = floor(u_), o_ = h22(i_ + 3.); float h_ = h21(i_ + 41.), s_ = .006 + .012 * o_.y * o_.x, d_ = length((fract(u_) - .06 - .88 * o_) * vec2(1., .8 + .4 * o_.x) / (k == 0 ? 3.1 : 5.7)); col = mix(col, vec3(.07, .067, .064), step(h_, .42 * g_ * (.35 + n1_)) * (1. - smoothstep(s_ - .5 * px_, s_ + .003 + px_, d_)) * near_ * (.30 + .5 * fract(h_ * 91.))); } }
      // butts and scraps, in drifts: most at the walls and wherever the broom does not get to
      float much_ = g_ * (.13 + .80 * wall_ + .34 * lane_ + (tar_ ? 0. : .44)) * smoothstep(.16, .64, n1_ * .55 + n2_ * .45 + wall_ * .25) * near_;
      if (much_ > .004) { vec4 k_ = texture(uScatter, vec3(p / 2., 1.)), l_ = texture(uScatter, vec3(mat2(.57, -.82, .82, .57) * p / 2.6 + .37, 1.)); vec4 z_ = l_.a > k_.a ? l_ : k_; float on_ = smoothstep(-.04, .04, z_.a - 1. + much_) * (1. - smoothstep(.012, .05, px_)); col = mix(col, z_.rgb * z_.rgb * .66, on_); r = mix(r, .85, on_); }
    }
  }`;
