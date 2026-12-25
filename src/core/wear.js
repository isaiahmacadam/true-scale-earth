// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What age and craft leave on walls and streets, close to the eye: every brick and block its own tone, the joints between concrete
// pours, the holes of their ties, streaks where rain runs off a sill, patches and sealed cracks in the asphalt. Everything is
// worked out in metres from the place itself, so nothing repeats, and each kind of detail fades before it gets smaller than a dot.
// 3D made with: Claude Opus 5.6
export const WEAR = /* glsl */`
// 1 while something s metres large is well visible at px metres a dot, 0 when it would shimmer
float shows(float s, float px){ return 1. - smoothstep(.22, .75, px / s); }
// a line w metres wide at distance d from its middle, never thinner than a dot but paler instead
float line_(float d, float w, float px){ float r = max(w, px); return (1. - smoothstep(r * .5, r * .5 + px * .8, abs(d))) * min(w / r, 1.); }
float gap_(float x, float every){ return (fract(x / every + .5) - .5) * every; }      // distance to the nearest multiple of every
// holes in a paved road that were filled with asphalt: metres inside the edge, below zero outside
float patchwork(vec2 c, float amount){
  float best = -9.; vec2 g = vec2(7.5, 4.6), k = floor(c / g); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 i = k + vec2(x, y); if (h21(i + 3.7) > amount) continue; vec2 o = h22(i * 1.7 + 9.), z = mix(vec2(.5, .35), vec2(3.6, 1.7), h22(i + 21.) * h22(i + 5.)); vec2 d = z - abs(c - (i + .2 + .6 * o) * g); best = max(best, min(d.x, d.y)); }
  return best;
}
`;

export const WALLS = /* glsl */`
// blocks laid in courses, every other one shifted by half: number of the block, distance to its edges, which edge is near
void ashlar(vec2 p, vec2 size, out vec2 id, out vec2 d){ float r = floor(p.y / size.y), u = p.x / size.x + mod(r, 2.) * .5; id = vec2(floor(u), r); d = (fract(vec2(u, p.y / size.y)) - .5) * size; }
// q: metres along the wall and above the sea; at: place in the bay; w: its window; v: metres above the ground; top: height of the wall
void age(int st, vec2 q, vec2 at, vec4 w, float bw, float fh, float v, float top, bool blank, float seed, vec2 fw, float grime, inout vec3 c, inout vec2 nx, inout float rough){
  float px = max(fw.x, fw.y), wet = 0.;
  if (st == 3) {                                         // brick: laid as in core/surfaces.js, 9 to 28 on two metres
    vec2 p = q / 2.; float r = floor(p.y * 28.), k = floor(p.x * 9. + mod(r, 2.) * .5), a = h21(vec2(k, r) + seed), b = h21(vec2(k, r) * 1.7 + 31.), f = shows(.11, px);
    vec3 t = vec3(mix(.76, 1.20, a)); t *= b > .92 ? vec3(.50, .46, .52) : b > .80 ? vec3(1.10, 1.02, .92) : b < .10 ? vec3(.80, .72, .70) : vec3(1.); float pale = smoothstep(.16, .42, dot(c, vec3(.3, .6, .1))); c *= mix(vec3(1.), mix(t, vec3(mix(.95, 1.04, a)), pale * .85), f);      // glazed and painted bricks are all alike
    c = mix(c, vec3(.60, .58, .54), .30 * (1. - pale) * smoothstep(.62, .80, fbm(q * vec2(.55, .9) + seed)) * smoothstep(.2, .7, vnoise(q * vec2(3., 11.))));      // salt that the rain washes out
    float lay_ = line_(gap_(v, fh), .10, px); c *= 1. - .22 * lay_;
  } else if (st == 8) {                                  // stone: smooth blocks, larger and with deep joints on the ground floor
    bool base = v < fh * 1.1; vec2 size = base ? vec2(1.35, .62) : vec2(1.05, .46), id, d; ashlar(vec2(q.x, v), size, id, d); float a = h21(id + seed), b = h21(id * 1.9 + 7.), f = shows(.35, px);
    vec2 e = size * .5 - abs(d); float j = max(line_(e.x, base ? .030 : .012, px), line_(e.y, base ? .030 : .012, px)), near = shows(.05, px);
    c *= mix(vec3(1.), mix(.87, 1.11, a) * mix(vec3(1.05, 1., .93), vec3(.95, .99, 1.03), b), f); c *= 1. - (base ? .55 : .42) * j; c *= 1. + (fbm(q * vec2(2.4, 5.) + b * 40.) - .47) * .26 * shows(.2, px);
    float soft = base ? .05 : .018; nx += near * vec2(e.x < soft ? sign(d.x) * (1. - e.x / soft) : 0., e.y < soft ? sign(d.y) * (1. - e.y / soft) : 0.) * (base ? .8 : .5); wet = .5;
  } else if (st == 0 || st == 2 || st == 6 || st == 1) { // concrete: poured in panels between joints, tied through round holes
    if (st != 1) {
      vec2 e = vec2(gap_(at.x, bw), gap_(at.y, fh)); float j = max(line_(e.x, .014, px), line_(e.y, .018, px)), a = h21(floor(vec2(q.x / bw, v / fh)) + seed * 3.);
      c *= mix(.93, 1.05, a); c *= 1. - .38 * j;
      vec2 h = vec2(gap_(at.x - bw * .5, 1.2), gap_(at.y - .45, 1.2)); float hole = 1. - smoothstep(.014, .014 + max(px, .003), length(h)); c *= 1. - .55 * hole * shows(.035, px); nx += normalize(h + 1e-5) * hole * .5 * shows(.035, px);
      float air = smoothstep(.80, .90, vnoise(q * 41.)) * shows(.03, px); c *= 1. - .22 * air; c *= 1. + (fbm(q * vec2(1.1, 1.7) + seed) - .47) * .30; wet = 1.;
    }
  } else if (st == 4) { float j = line_(gap_(v, fh), .02, px); c *= 1. - .20 * j; c *= 1. + (fbm(q * 1.3 + seed) - .47) * .16; nx += (vec2(vnoise(q * 33.), vnoise(q * 33. + 50.)) - .5) * .30 * shows(.04, px); wet = .8; }
  else if (st == 7) { float rust = smoothstep(.66, .86, vnoise(vec2(q.x * 1.3, v * .25) + seed)) * smoothstep(top, top - 3., v); c = mix(c, vec3(.23, .12, .06), rust * .35); wet = .3; }
  // rain runs off the sill at both ends of a window, off the edge of the roof, and splashes the foot of the wall
  if (wet + float(st == 3) > 0. && !blank) { float under = w.y - at.y; if (under > 0.) { float ends = exp(-pow(min(abs(at.x - w.x), abs(at.x - w.z)) / .16, 2.)), run = ends * .8 + .35 * smoothstep(.45, .8, vnoise(vec2(q.x * 9., 3.))) * step(w.x, at.x) * step(at.x, w.z); c *= 1. - .30 * run * exp(-under * 1.5) * smoothstep(.25, .75, h21(floor(vec2(q.x / bw, v / fh)) + seed) + .2) * shows(.12, px); } }
  float drop = max(top - v, 0.), streak = smoothstep(.40, .85, vnoise(vec2(q.x * 2.9, v * .12) + seed)) * .6 + smoothstep(.5, .9, vnoise(vec2(q.x * 11., v * .3))) * .4 * shows(.09, px); c *= 1. - .34 * (wet * .7 + .3) * streak * exp(-drop * .45);
  c *= mix(vec3(1.), vec3(.66, .64, .58), smoothstep(.55, .0, v + (vnoise(q * vec2(3., 1.)) - .5) * .35) * .6);
}
// flat roofs: sheets with welded seams or gravel, repairs, and the marks of water that stood and dried around the drains
void flatRoof(vec2 p, float seed, float px, inout vec3 c, inout float rough){
  float a = floor(h11(seed * 3.3) * 8.) * .3927, s = sin(a), k = cos(a); vec2 q = vec2(k * p.x + s * p.y, -s * p.x + k * p.y); bool sheet = h11(seed * 5.1) < .6; float f = shows(1.6, px);
  c *= mix(vec3(.72, .73, .76), mix(vec3(1.12, 1.10, 1.05), vec3(1.05, .98, .88), h11(seed * 7.7)), h11(seed * 9.1)) * .90;
  if (sheet) { vec2 id = vec2(floor(q.x / 2.), 0.); id.y = floor(q.y / 11. + h11(id.x + seed) * 3.); float along = q.y / 11. + h11(id.x + seed) * 3.; c *= mix(1., mix(.90, 1.07, h21(id + seed)), f); c *= 1. - .30 * max(line_(gap_(q.x, 2.), .05, px), line_((fract(along + .5) - .5) * 11., .05, px)); rough = .74; }
  else c *= 1. + (vnoise(q * 9.) - .5) * .30 * shows(.11, px);
  float cut = patchwork(q * .8 + seed * 90., .13); c *= mix(1., mix(.62, 1.25, h21(floor(q * .8 / vec2(7.5, 4.6)) + seed)), smoothstep(-.02, .03 + px, cut) * f);
  float pond = fbm(p * .16 + seed * 50.), rim = smoothstep(.030, .0, abs(pond - .60)); c *= 1. - .13 * smoothstep(.57, .66, pond); c = mix(c, c * 1.12, rim * .4 * f);      // a dark floor of dust with a pale edge
  vec2 g = q / 13., e = (fract(g) - .5) * 13. - (h22(floor(g) + seed) - .5) * 5.; float l = length(e); c *= 1. - .30 * exp(-l * 1.1) * f; c = mix(c, vec3(.06), (1. - smoothstep(.13, .13 + px, l)) * shows(.2, px));
}
`;

export const STREET = /* glsl */`
// asphalt as it is after some years: repaired in patches, cracks sealed with tar, covers of sewers, polished where wheels run
// deck: the roadway of a bridge is laid in one go and has no pipes below it
void road(vec2 p, float ang, float px, float dist, bool deck, inout vec3 c, inout float r, inout vec2 nx, inout float dip){
  float a = ang, s = sin(a), k = cos(a); vec2 q = vec2(k * p.x + s * p.y, -s * p.x + k * p.y);
  c *= vec3(.60, .61, .63); c *= 1. + (fbm(p * .11 + 40.) - .47) * .5;
  if (deck) return;
  float f = shows(.5, px); if (f > 0.) {
    float cut = patchwork(q * .62 + 60., .26); if (cut > -.06) { float in_ = smoothstep(-.01, .03, cut), edge = line_(cut, .035, px); vec2 id = floor(q * .62 / vec2(7.5, 4.6)); float dark = mix(.55, 1.22, h21(id + 5.)); c = mix(c, c * dark, in_ * f); c *= 1. - .45 * edge * f; r -= edge * .25; }
    // Cracks run along the joint between two lanes or across one lane, wander a little and end. The tar in them is a hand wide.
    float where = smoothstep(.42, .60, vnoise(p * .023 + 3.)) * f; if (where > .01) {
      vec2 u = q + (vec2(vnoise(p * .7), vnoise(p * .7 + 19.)) - .5) * .55 + (vec2(vnoise(p * 3.1), vnoise(p * 3.1 + 19.)) - .5) * .16, l = vec2(floor(u.x / 3.4 + .5), floor(u.y / 15.)), x = vec2(floor(u.x / 3.4), floor(u.y / 9.));
      float t = fract(u.y / 15.), w = .035 + .04 * vnoise(p * 2.3), along = line_(u.x - l.x * 3.4, w, px) * step(h21(l + 71.), .30) * smoothstep(0., .05, t) * (1. - smoothstep(.45, .50, t - .5 * h21(l)));
      float over = line_(u.y - (x.y + .2 + .6 * h21(vec2(x.y, 5.))) * 9., w, px) * step(h21(x + 37.), .30), seal = max(along, over) * where; c = mix(c, vec3(.026, .026, .028), seal * .62); r = mix(r, .76, seal); nx *= 1. - seal; }
  }
  vec2 g = q / vec2(31., 17.), i = floor(g), o = (h22(i + 13.) - .5) * vec2(20., 8.); if (h21(i + 2.) < .55 && dist < 60.) {        // an iron cover, ribbed, with a ring of newer asphalt around it
    vec2 e = q - (i + .5) * vec2(31., 17.) - o; float l = length(e), R = .34, m = shows(.06, px), ring = smoothstep(.62, .56, l) * smoothstep(-px, px, l - R); c *= 1. - .30 * ring * f; float lid = 1. - smoothstep(R - px * .5, R + px * .5, l);
    if (lid > 0.) { vec2 t = abs(fract(e / .075) - .5); float rib = smoothstep(.16, .24, max(t.x, t.y)) * step(l, R - .035); vec3 iron = mix(vec3(.050, .046, .044), vec3(.115, .105, .098), mix(.5, rib, m)); c = mix(c, iron, lid); r = mix(r, .42, lid); nx = mix(nx, (step(.2, t) - .5) * .25 * m, lid); c *= 1. - .5 * line_(l - R, .02, px); dip += .03 * lid; }
  }
}
// slabs on a slow bend lie round its centre, which pipeline/21_slabs.py finds. Rows are 1.5 m, and each row has as many slabs as make them about as long
void bend(vec2 p, inout float way, out vec2 q){
  float b = floor(way * 81.169 + .5), high = floor(b / 16.); vec2 d = (vHub + 256. * vec2(b - 16. * high, high)) * .5; d = p - d - 2048. * floor((p - d) / 2048. + .5);
  float R = length(d), n = floor(exp2(floor(log2(floor(R / 1.5) + .5) * 2. + .5) * .5) * 6.2832 + .5); way = atan(d.y, d.x); q = vec2(way * n * .23873, -R); way += 1.5708;
}
// sidewalks: concrete poured in stretches of a few panels, each panel brushed inside a smooth border, with joints that collect dirt,
// a few newer or patched ones, lids of iron and concrete, old gum, cracks
void walk(vec2 q, vec2 slab, bool street, float px, inout vec3 c, inout float r, inout vec2 nx){
  vec2 id = floor(q / slab), e = (fract(q / slab) - .5) * slab, d = slab * .5 - abs(e); float a = h21(id + 3.), b = h21(id * 1.7 + 11.), k = h21(id + 41.), edge = min(d.x, d.y), f = shows(.6, px), n = shows(.05, px); c *= .84;
  c *= mix(1., mix(.88, 1.08, h21(floor(id / vec2(4., 2.)) + 29.)) * mix(.955, 1.045, a) * (b > .96 ? 1.17 : 1.), f); c *= 1. + (fbm(q * .5) - .47) * .34; if (f > 0.) { c *= 1. - .16 * smoothstep(.5, .8, fbm(q * vec2(2.1, 1.7) + b * 9.)) * f; nx += (h22(id) - .5) * .03 * f; }
  if (street && b < .009) {                               // on the sidewalk of a street, dug up for a pipe and filled with asphalt: smaller than the panel, with an uneven edge
    vec2 m = abs(e - (h22(id + 23.) - .5) * slab * .3) - slab * mix(vec2(.16), vec2(.32), h22(id + 31.)); float s = -max(m.x, m.y) + (vnoise(q * 7.) - .5) * .09 + (vnoise(q * 26.) - .5) * .03;
    c = mix(c, vec3(.098, .097, .095) * (.8 + .4 * vnoise(q * 60.)), f * smoothstep(-px, px, s)); c *= 1. - .3 * line_(s, .012, px) * f; }
  float trowel = smoothstep(.085, .07, edge) * n, broom = shows(.012, px); if (broom > 0.) broom *= (vnoise(vec2(q.x * 170., q.y * 3.)) - .5) * (1. - trowel); c *= 1. + broom * .14 + trowel * .075; nx.x += broom * .3; r -= trowel * .14;
  if (n > 0. && edge < .05) c *= 1. - .30 * smoothstep(.05, .0, edge) * vnoise(q * 1.3 + 7.) * n; c *= 1. - .62 * line_(edge, mod(id.x, 4.) < .5 && d.x < d.y && e.x < 0. ? .022 : .011, px);
  if (k < .055) {                                        // in the middle of a panel: a box for cables, a manhole, or the small lid of a water valve
    bool box = k < .018, big = k < .030; float l = length(e), s = box ? min(.30 - abs(e.x), .43 - abs(e.y)) : (big ? .34 : .085) - l, lid = smoothstep(-px * .5, px * .5, s), m = shows(.05, px); vec2 t = abs(fract(e / .06) - .5);
    vec3 iron = box && k < .010 ? c * .80 : mix(vec3(.060, .055, .052), vec3(.13, .12, .11), mix(.5, smoothstep(.16, .26, max(t.x, t.y)), m)); c = mix(c, iron, lid); r = mix(r, .5, lid); nx = mix(nx, (step(.2, t) - .5) * .2 * m, lid); c *= 1. - .6 * line_(s, .016, px); }
  vec2 g = q * 2.2, i = floor(g); if (h21(i + 9.) < .16) { vec2 o = h22(i + 5.); float s = length(fract(g) - .2 - o * .6), z = .018 + .03 * h21(i); c *= 1. - .42 * (1. - smoothstep(z, z + .02 + px * 2., s)) * shows(.03, px); }       // old gum
  float crack = shows(.02, px); if (a >= .86 && crack > 0.) c *= 1. - .5 * line_(abs(vnoise(q * vec2(1.9, 1.3) + b * 60.) - .5) * .45, .006, px) * crack;
}
`;
