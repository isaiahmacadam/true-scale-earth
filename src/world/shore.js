// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Small waves that run up the beaches: they come in along the shore, break, slide up the sand as a thin sheet and drain back,
// and leave foam and dark wet sand behind. The water (water.js) draws them up to the edge, the sand (core/materials.js) from
// there on, both from the same clock, and the sound can follow each wave. Where the beaches are comes from pipeline/18_beaches.py.
import * as THREE from 'three';
export const HIGH = .34, PACE = 2.9;                              // m a full wave climbs above the still water; seconds to the shore from one metre away, growing with the root of the distance
export const REACH = 64;                                          // m; how far out waves are shaped
export const WAVES = 6;
const AHEAD = 15, GROW = 3, FADE = 2.5;                           // s: how early the next wave is ready, how long it takes to rise far out, and how long the oldest takes to leave its place to the next
const soft = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
const map = (data, w, h) => { const t = new THREE.DataTexture(data, w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
// uBeach, a map of the beaches with a dot every 4 m: how much of a beach it is, metres to the water's edge, depth of the water, metres to the lawn
export const SHORE = { uBeach: { value: map(new Uint8Array([0, 255, 255, 0]), 1, 1) }, uBeachAt: { value: new THREE.Vector4(0, 0, 1, 1) }, uSwash: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(-99, 0, 1, 0)) }, uSea: { value: 0 } };

// a wave does not reach a whole beach at once: seconds later or earlier, the same sum as in the shader
export const later = (x, y) => 1.1 * Math.sin(x * .021 + y * .013) + .7 * Math.sin(y * .037 - x * .011 + 2);
const some = (n) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5; return v - Math.floor(v); };

export class Shore {
  constructor(sea) { SHORE.uSea.value = sea; this.line = []; this.list = []; this.n = 0; this.look = 0; this.here = null; this.heard = null; }
  // the map of the beaches arrives once the ride can begin, see beach.js
  chart({ w, h, cell, x, y, px, line }) { SHORE.uBeach.value.dispose(); SHORE.uBeach.value = map(px, w, h); SHORE.uBeachAt.value.set(x - cell / 2, y - cell / 2, 1 / (w * cell), 1 / (h * cell)); this.line = line; }
  // a wave every 5 to 9 seconds, in small groups with a calmer pause between. In a gale they are half as big again, and there is no pause
  next() { const n = this.n++, wind = Math.min(1.3, Math.sqrt(this.rough)), gale = Math.min(1, Math.max(0, this.rough - 1.5)), last = this.list.at(-1), size = wind * (1 + .55 * gale) * (.45 + .15 * gale + (.55 - .15 * gale) * some(n) * (n % 5 === 3 ? 1 : .8)), up = Math.min(3.2, 1.5 + size * 1.1); this.list.push({ at: last.at + (5 + 4 * some(n + .5)) * (1 - .15 * gale) + (n % 5 === 0 ? 3.5 * (1 - gale) : 0), size, up, back: up * 2.1, id: n % 64, told: false, born: this.t }); if (this.list.length > WAVES) this.list.shift(); }
  // t: seconds, x, y: where the listener is, rough: 1 in a light breeze, more in stronger wind
  // No wave is there from one picture to the next: it rises where it is made, some 40 m out, and the last thin sheet on the sand is gone before its place is needed
  update(t, x, y, rough = 1) {
    this.rough = rough; if (!this.line.length) return; if (!this.list.length || t < this.t || t > this.list.at(-1).at + 60) { this.t = -1e9; this.list = [{ at: t - 24, size: .5, up: 2, back: 4.2, id: 63, told: true, born: this.t }]; while (this.list.at(-1).at < t + AHEAD) this.next(); } this.t = t;
    while (this.list.at(-1).at < t + AHEAD) this.next(); const left = this.list.length < WAVES ? 1 : soft((this.list.at(-1).at - t - AHEAD) / FADE);
    this.list.forEach((w, i) => SHORE.uSwash.value[i].set(t - w.at, w.size * soft((t - w.born) / GROW) * (i ? 1 : left), w.up, w.id));
    if (!this.heard) return; if (t > this.look) { this.look = t + .7; let best = 90 * 90; this.here = null; for (const o of this.line) { const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < best) { best = d; this.here = o; } } }
    if (this.here) for (const w of this.list) { const age = t - w.at - later(this.here.x, this.here.y); if (!w.told && age > -.5) { w.told = true; if (age < 1) this.heard({ x: this.here.x, y: this.here.y, size: Math.min(1, w.size * this.here.s), up: w.up + .5, back: w.back }); } }
  }
}

// uSwash: for each wave how long ago it reached the shore, how big it is, how long it climbs, and its number
export const SURF = /* glsl */`uniform sampler2D uBeach; uniform vec4 uBeachAt, uSwash[${WAVES}]; uniform float uSea;
vec4 beachAt(vec2 c){ return texture2D(uBeach, (c - uBeachAt.xy) * uBeachAt.zw) * vec4(1., 80., 5., 16.) - vec4(0., 16., 0., 8.); }      // the ranges in pipeline/18_beaches.py
float later(vec2 c){ return 1.1 * sin(c.x * .021 + c.y * .013) + .7 * sin(c.y * .037 - c.x * .011 + 2.); }
// threads of foam around open holes, torn apart as it gets less, and made of bubbles close by (grain: 1 at one's feet, 0 further off)
float grain = 0.;
float lacy(vec2 c){ vec2 q = c + vec2(hnoise(c * 1.7), hnoise(c * 1.7 + 9.)) * .5 + vec2(hnoise(c * 7.), hnoise(c * 7. + 4.)) * .10; float a = abs(hnoise(q * 3.7) - .5) * 2., b = abs(hnoise(q * 9.1 + 3.) - .5) * 2., net = 1. - min(a * 1.3, b * 1.5 + .10) - .16 * hnoise(c * 4.3 + 2.);
  if (grain > 0.) net -= grain * (.34 * hnoise(c * 31.) + .22 * hnoise(c * 74.) - .22); return net; }
// how much foam lies there, of a net that lacy() gave. The net is the same for all waves, so it is made once and not in their loop: written out for each wave it held up Windows for a minute
float lace(float net, float much){ return much < .02 ? 0. : smoothstep(1. - much, 1.22 - much * .6, net) * smoothstep(0., .4, much); }`;
// what happens to the sand at c, h metres above the still water. x: depth of the water over it, y: how wet it is, z: foam
export const SAND = /* glsl */`
vec3 swash(vec2 c, float h, float wear){
  vec3 o = vec3(0.); float off = later(c), lips = 0., much = 0., lines = 0.;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = uSwash[i]; float a = w.x - off; if (a < 0. || w.y <= 0.) continue; float top = w.y * ${HIGH} * wear * (.62 + .5 * hnoise(c * .19 + w.w * 7.) + .22 * hnoise(c * .83 + w.w * 3.)); if (h > top + .03) continue;
    float up = w.z, back = up * 2.1, reach = a < up ? sin(1.5708 * a / up) : max(0., cos(1.5708 * (a - up) / back)), deep = top * reach - h, met = up * .6366 * asin(clamp(h / top, 0., 1.)), since = a - met, gone = a - up - back * .6366 * acos(clamp(h / top, 0., 1.));
    o.x = max(o.x, deep * .55); if (since < 0.) continue;
    o.y = max(o.y, exp(-max(gone, 0.) / 14.) * (1. - smoothstep(top - .01, top + .015, h)));
    float lip = (1. - smoothstep(.004, .045, deep)) * step(-.004, deep) * (a < up ? 1. : .45), left = exp(-since / 2.8) * .68, line = (1. - smoothstep(.004, .022, abs(h - top + .01))) * smoothstep(up * .8, up, a) * exp(-(a - up) / 5.) * .8;
    lips = max(lips, lip); much = max(much, left * (deep > 0. ? 1. : .75)); lines = max(lines, line);
  }
  if (lips > 0.) o.z = lips * (.6 + .4 * hnoise(c * 9.)) * (1. - grain * .45 * hnoise(c * 43.));
  if (much >= .02) o.z = max(o.z, lace(lacy(c), much)); if (lines > 0.) o.z = max(o.z, lines * lace(lacy(c * 1.6), .85));
  return o;
}`;
// How sand looks from the lawn down to the water, inside the ground's shader: trodden and dry above, smoother and firmer on the
// slope that the tides wash, a line of weed and shells where the last ones ended, damp at the foot, and then the waves themselves.
export const SANDY = /* glsl */`
      if (m == 4 && vert < .5) {
        float h = vW.y - uSea, wear = sea_.x, sure = min(wear * 3., 1.), near_ = 1. - smoothstep(10., 45., dist), face = sure * (1. - smoothstep(1.25, 1.75, h + (macro - .5) * .5));
        col *= mix(.94, 1.06, smoothstep(.25, .75, vnoise(p * .9) * .6 + vnoise(p * 2.3 + 7.) * .4)) * mix(vec3(1.), vec3(.93, .92, .90), face); nx *= mix(1.6, .3, face) * mix(.30, 1., smoothstep(.12, .62, uSun.y));      // under a low sun every dent would throw a long dark streak
        col = mix(col, vec3(.265, .208, .146) * mix(.86, 1.12, macro * 1.05), face * .7) * .9;
        if (dist < 25.) { float g1 = vnoise(p * 170.), g2 = vnoise(p * 240. + 9.), fine_ = 1. - smoothstep(3., 25., dist); col *= 1. + ((g1 - .5) * .30 + step(.80, g2) * .22 - step(g2, .16) * .34) * fine_;
          // prints of shoes and paws one can still make out, each a pit with a raised rim that catches the light, and what lies between them: pebbles, bits of bark and dry weed
          float dry_s = 1. - face, busy_ = smoothstep(.30, .62, vnoise(p * .33 + 14.)); for (int l_ = 0; l_ < 2; l_++) { vec2 u_ = p * (l_ == 0 ? 2.1 : 2.7) + float(l_) * 31.7, i_ = floor(u_), k_ = h22(i_ + 7.), o_ = fract(u_) - .3 - .4 * k_; float a_ = k_.x * 6.283, c_ = cos(a_), n_ = sin(a_); o_ = vec2(c_ * o_.x + n_ * o_.y, c_ * o_.y - n_ * o_.x) / (l_ == 0 ? 2.1 : 2.7);
            float wide_ = .047 + .010 * sin(o_.x * 26.), e_ = length(vec2(o_.x * .36, o_.y)) / wide_, in_ = step(.35, k_.y) * busy_ * dry_s * fine_, pit_ = smoothstep(1., .55, e_), rim_ = exp(-(e_ - 1.25) * (e_ - 1.25) * 14.); vec2 out_ = normalize(o_ * vec2(.13, 1.) + 1e-5); out_ = vec2(c_ * out_.x - n_ * out_.y, n_ * out_.x + c_ * out_.y); col *= 1. - in_ * (pit_ * .20 - rim_ * .07); nx += out_ * in_ * (rim_ * .30 - smoothstep(1.1, .8, e_) * smoothstep(.4, .8, e_) * .55); }
          vec2 bit_ = floor(p * 17.), at_ = fract(p * 17.) - .5; float n1 = h21(bit_ + 2.), size_ = .12 + .30 * fract(n1 * 57.), round_ = length(at_ * vec2(1., 1. + 2.2 * step(.5, fract(n1 * 13.)))); col = mix(col, mix(vec3(.085, .060, .040), vec3(.33, .31, .28), fract(n1 * 131.)), step(.962, n1) * smoothstep(size_, size_ * .7, round_) * fine_ * .85); }
        if (wear > .02 && h < 2.6) {
          float edge_ = (fbm(p * .07) - .5) * .8 + (vnoise(p * .6) - .5) * .16, l1 = (h - 1.32 - edge_) / .11, l2 = (h - .74 - edge_ * .6) / .06, much_ = max(exp(-l1 * l1) * smoothstep(.30, .62, vnoise(p * .5 + 3.)), exp(-l2 * l2) * smoothstep(.42, .7, vnoise(p * .7 + 13.)) * .8), lie = 1. - smoothstep(0., .16, min(abs(vnoise(p * vec2(9., 21.) + vnoise(p * 6.) * 2.) - .5), abs(vnoise(p * vec2(26., 12.) + vnoise(p * 7. + 5.) * 2.) - .5))), weed = smoothstep(.30, .62, much_ * (.05 + 1.25 * vnoise(p * 1.9 + 21.)) * (.25 + .75 * lie + .55 * vnoise(p * 43.)));
          col = mix(col, mix(vec3(.030, .022, .012), vec3(.075, .060, .022), vnoise(p * 23.)), weed * .9 * sure); r = mix(r, .8, weed); vec2 s_ = floor(p * 26.); float shell = step(.985 - much_ * .06, h21(s_)) * (1. - smoothstep(.18, .42, length(fract(p * 26.) - .5))) * near_ * smoothstep(2.2, 1.1, h); col = mix(col, h21(s_ + 3.) > .45 ? vec3(.56, .53, .48) : vec3(.10, .095, .09), shell * .85);
        }
        if (h < 1.1) {
          grain = 1. - smoothstep(4., 20., dist); float rough_ = (vnoise(p * .83) - .5) * .055 + (vnoise(p * 2.6 + 5.) - .5) * .026; vec3 s = wear > .02 && dist < 260. ? swash(p, h + rough_, wear) : vec3(0.);      // small dents that no height every metre can hold: without them each wave ended along straight lines
          float damp = 1. - smoothstep(.22, .85, h + (macro - .5) * .5), wet = max(s.y, damp * .9), film = smoothstep(0., .012, s.x);
          col *= mix(vec3(1.), vec3(.40, .37, .35), wet) * mix(vec3(1.), vec3(.86, .97, .93), film); r = mix(r, mix(.42, .13, s.y), wet); r = mix(r, .05, film); nx *= 1. - .85 * max(s.y, film); if (film > 0.) nx += (vec2(vnoise(p * 6. + uTime * .9), vnoise(p * 6. - uTime * .8 + 5.)) - .5) * .12 * film;
          float white = min(s.z, 1.) * (1. - smoothstep(160., 260., dist)); col = mix(col, vec3(.86, .88, .87), white); r = mix(r, .75, white);
        }
      } else if (sea_.w > -5. && m != 2 && m != 10 && m != 31) { float blown = smoothstep(.45, .8, sea_.w * .11 + .35 + fbm(p * .6 + 5.) * .55 + (vnoise(p * 9.) - .5) * .25) * .8; col = mix(col, vec3(.335, .270, .195) * (.85 + .3 * vnoise(p * 41.)), blown); r = mix(r, .97, blown); }      // sand that feet and wind carried onto the path`;
// the wave on its way in. x: how high the water stands above its rest, y: how much it falls with every metre away from
// the shore (below 0 on the front), z: foam. d: metres from the shore, deep: metres of water. In a gale the big ones rear up, fall over where the water gets shallow, and come in as walls of white water,
// row behind row. Nothing of that on a usual day: storm is 0 up to a size of 1.2.
export const COMING = /* glsl */`
float thick = 99., bulk = 0.;      // m of water from the front of the wave to its back, at this height. bulk, m2: how broad the top of a low wave is, where light dives into the water instead of coming out at the back
vec3 coming(vec2 c, float d, float wear, float deep){
  vec3 o = vec3(0.); float off = later(c); d = max(d, 0.); float r = sqrt(d + .05), grow = wear * (1. - smoothstep(7., ${REACH}. * .8, d)) * smoothstep(0., 3.5, d), net = lacy(c);
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = uSwash[i]; if (w.y <= 0.) continue; float storm = smoothstep(1.2, 1.7, w.y), q = w.x - off + ${PACE} * r + (hnoise(c * .08 + w.w * 5.) - .5) * mix(1.1, .5, storm) * smoothstep(0., 9., d), high = w.y * .30 * grow * (1. + .5 * storm), over = storm * smoothstep(.45, .9, high / (max(deep, .03 * d) + .12) + (hnoise(c * .06 + w.w * 3.) - .55) * 1.5 + (hnoise(c * .31 + w.w) - .5) * .5);
    float wide = q < 0. ? mix(.32 + r * .05, .20 + r * .03, storm) : .75 + r * .08, e = exp(-q * q / (wide * wide)); high *= 1. - over * (.12 + .5 * hnoise(c * .8 + vec2(w.w, w.x * .7)));
    if (e * high > .4 * o.x) { float back = .75 + r * .08, m = 2. * r / ${PACE}; if (q < 0.) thick = -q * (1. + back / wide) * m; else if (storm < 1.) thick = mix(q * (1. + (.32 + r * .05) / back) * m, 99., storm); bulk = (1. - storm) * back * back * m * m; } o.x += high * e; o.y += high * e * 2. * q / (wide * wide) * ${PACE} / (2. * r);
    float broke = (1. - smoothstep(1. + 2. * w.y, 2.5 + 6.5 * w.y, d + (hnoise(c * .23 + w.w) - .5) * 5.)) * smoothstep(.12, .5, hnoise(c * .07 + w.w * 3.) + w.y * .3);
    if (q > -.5) { float lip = smoothstep(-.34, -.06, q); o.z = max(o.z, broke * wear * max(lip * exp(-max(q, 0.) * 3.) * (.45 + .55 * hnoise(c * 2.3 + q)), .6 * lace(net, .8 * exp(-max(q, 0.) / 2.2))));
      if (storm > 0.) { float n = hnoise(c * 1.3 + vec2(q * 1.7, w.w)) * .6 + hnoise(c * 4.7 - q) * .4, down = -.03 - .36 * over * over * n * 1.6; lip = smoothstep(down - .09, down + .02, q); o.z = max(o.z, wear * smoothstep(0., 1.5, d) * lip * max(over * smoothstep(-.12, .5, exp(-max(q, 0.) * 1.3) - n * .8), max(over, .5 * storm * broke) * lace(net, .95 * exp(-max(q, 0.) / 4.)))); } }
  }
  return o;
}`;
