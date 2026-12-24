// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The logs on the beaches. Source: own design, after photos of English Bay and Kitsilano Beach. Which log is how thick is a guess.
// 3D made with: Claude Opus 5.6
import { Kit, kitMaterial } from './kit.js';

const rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const LOG_AXIS = .72;                                       // the middle of a log lies this part of its radius above the sand
// Driftwood: silver on top where sun and salt bleach it, brown on the flanks, split along the grain, orange-brown rings where it was sawn. Every log a little different
export const logMaterial = () => kitMaterial({ key: 'log', slim: true, vPars: 'varying vec4 vOwn;', vMain: 'vOwn = vec4(position.xy - vec2(0., .25), position.z, fract(instanceMatrix[3].x * .371 + instanceMatrix[3].z * .737));', patch: { fPars: 'varying vec4 vKit; varying vec3 vTone; varying vec4 vOwn;' }, finish: `
  { float seed = vOwn.w, a = atan(vOwn.y, vOwn.x), z = vOwn.z + seed * 40., far_ = length(vW - cameraPosition), near_ = 1. - smoothstep(8., 40., far_), d = length(vOwn.xy), pale_ = mix(.62, 1.12, fract(seed * 7.3)); vec3 c;
    if (vKit.w < 2.9) { float ring = sin(d * 150. + vnoise(vOwn.xy * 7. + seed * 9.) * 5.), split = smoothstep(.80, .97, vnoise(vec2(a * 4.2, seed * 30.) + d * .8)) * smoothstep(.03, .14, d);
      c = mix(vec3(.30, .165, .080), vec3(.29, .235, .170), smoothstep(.25, .85, fract(seed * 3.7) + (vnoise(vOwn.xy * 5.) - .5) * .5)) * (1. + ring * .16 * near_) * mix(1., .30, split) * mix(1., .55, smoothstep(.27, .34, d)); }
    else { float up = smoothstep(-.25, .85, N.y + (vnoise(vec2(a * 3., z * 1.3)) - .5) * .6), grain_ = vnoise(vec2(a * 15., z * .9)) * .6 + vnoise(vec2(a * 41., z * 2.3)) * .4, split = 1. - smoothstep(.0, .075, abs(vnoise(vec2(a * 5.5, z * .42)) - .5)), knot = smoothstep(.86, .95, vnoise(vec2(a * 2.6 + 5., z * 1.9)));
      c = mix(vec3(.105, .072, .046), vec3(.310, .262, .205) * pale_, up) * mix(1., .55 + .9 * grain_, mix(.55, 1., near_)) * mix(1., .28, split * .85) * mix(1., .4, knot); }
    c = mix(c, vec3(.30, .235, .165), smoothstep(-.09, -.22, vOwn.y + (vnoise(vec2(z * 2.4, a)) - .5) * .10) * .75); diffuseColor.rgb = c; }` });

// Beach logs: driftwood trunks sawn at both ends, 0.6 to 0.75 m thick, bowed, knotty and a little sunk into the sand. See logMaterial()
export function logModels() {
  const g = {}, bark = { c: '#fff', r: .95, finish: 3 }, cut = { c: '#fff', r: .9, finish: 2 };
  for (const [name, l, r, s] of [['logShort', 3.2, .37, 1], ['log', 4.8, .35, 4], ['logLong', 6.6, .33, 7]]) {
    const k = new Kit(), n = 7, bow = (rnd(s) - .5) * .16, rows = Array.from({ length: n }, (_, j) => { const t = j / (n - 1), z = (t - .5) * l, q = r * (1.1 - t * .2) * (.95 + rnd(s * 7 + j) * .1), x = Math.sin(t * Math.PI) * bow, y = r * LOG_AXIS + (rnd(s + j * 3) - .5) * .03;
      return Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, d = q * (.94 + rnd(s * 31 + i) * .1 + (rnd(s * 13 + i * 7 + j * 29) - .5) * .09); return [x + Math.cos(a) * d, y + Math.sin(a) * d, z + (j % (n - 1) ? 0 : (rnd(s + i * 5 + j) - .5) * .05)]; }); });
    k.loft(rows, bark, { closed: true }); for (const [e, far] of [[rows[0], false], [rows[n - 1], true]]) { const ring = [e, e.map(([, , z]) => [e.reduce((v, p) => v + p[0], 0) / 12, r * LOG_AXIS, z])]; k.loft(far ? ring : ring.reverse(), cut, { closed: true, flat: true, keep: true }); } g[name] = k.build();
  }
  return g;
}
