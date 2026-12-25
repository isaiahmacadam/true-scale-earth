// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How high the sea stands at any place and moment. The game asks swell() and the water shader draws the same waves from the
// same numbers, so whatever floats sits exactly on the water you see. Plain mathematics, nothing drawn here.
// A city may set its own sea in city.json: "water": { "size": 1, "toward": 0.1 }, how high the waves are against these and
// the direction they run in, in radians from east.
const G = 9.81, TAU = Math.PI * 2, OPEN = 40, RIM = 2400;   // m, a cell of the shelter map, and how far it reaches beyond the city
// length in metres, middle to crest in metres, turned away from the main direction in radians. Typical of a harbour in a light breeze.
const WAVES = [[38, .075, 0], [23, .055, .5], [14, .04, -.75], [8.7, .024, 1.15], [5.4, .014, -1.6]].map(([l, high, off], i) => ({ l, k: TAU / l, high, off, w: Math.sqrt(G * TAU / l), at: i * 2.1 }));
export const COUNT = WAVES.length, FINE = 460;               // m, how far from the viewer the water is drawn with its waves

// rough: 1 in the usual light breeze, more in stronger wind; the game sets it with breeze()
// toward: the way the waves run, base: the usual way of the city, veer: how the ripples of ruffle.js are turned and moved for that
export const sea = { t: 0, rough: 1, size: 1, toward: .1, base: .1, veer: [1, 0, 0, 0], shelter: null };
const wrap = (v) => v - Math.floor(v / TAU) * TAU, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Height above the still sea in metres. x east, y north, t seconds; left out, the moment that is on the screen.
export function swell(x, y, t = sea.t) { let h = 0; for (const w of WAVES) { const a = sea.toward + w.off; h += w.high * Math.sin((x * Math.cos(a) + y * Math.sin(a)) * w.k + w.at - w.w * t); } return h * sea.size * sea.rough * exposed(x, y); }
// mean: strength of the wind in m/s. Against the usual direction it has a shorter way over the water, so it raises less.
export function breeze(mean) { sea.rough = clamp((mean * (.8 + .2 * Math.cos(sea.toward - sea.base)) / 3.5) ** .8, .3, 2.6); }
// The wind goes round by `by` radians, and the waves with it. They turn about the place x, y: there none of them jumps.
export function veer(by, x, y) {
  for (const w of WAVES) { const at = (a) => (x * Math.cos(a) + y * Math.sin(a)) * w.k, a = sea.toward + w.off; w.at = wrap(w.at + at(a) - at(a + by)); }
  const v = sea.veer, [c, s] = v, a = (sea.toward += by) - sea.base; v[0] = Math.cos(a); v[1] = Math.sin(a); v[2] += (c - v[0]) * x + (s - v[1]) * y; v[3] += (s - v[1]) * x - (c - v[0]) * y;
}

// 0.12 in a narrow basin, 1 on open water: read from a coarse map, blended between its cells
export function exposed(x, y) {
  const s = sea.shelter; if (!s) return 1; const u = clamp((x - s.x) / OPEN - .5, 0, s.w - 1.001), v = clamp((y - s.y) / OPEN - .5, 0, s.h - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * s.w + i, q = s.map;
  return ((q[k] * (1 - a) + q[k + 1] * a) * (1 - b) + (q[k + s.w] * (1 - a) + q[k + s.w + 1] * a) * b) / 255;
}
// How wide the water is at every place: the radius in metres of the widest circle of open water that holds it. A basin of 50 m has 25 all over, while the
// edge of a wide harbour has what the harbour has. The rows of boats in a marina break the waves
// like a shore does, so it counts as many small basins; a few boats at anchor in the bay change nothing.
const CELL = 20;
export function widths(sky) {
  const x0 = sky.e[0] - CELL, y0 = sky.e[1] - CELL, w = Math.ceil((sky.e[2] - x0) / CELL) + 1, h = Math.ceil((sky.e[3] - y0) / CELL) + 1, d = new Float32Array(w * h), left = new Float32Array(w * h), moored = new Uint8Array(w * h), b = sky.man?.boats || [];
  d.fill(1e6); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) d[j * w + i] = sky.water(x0 + (i + .5) * CELL, y0 + (j + .5) * CELL) === null ? 0 : 1e6;
  for (let i = 0; i < b.length; i += 6) { const u = Math.floor((b[i] - x0) / CELL), v = Math.floor((b[i + 1] - y0) / CELL); if (u > 0 && v > 0 && u < w - 1 && v < h - 1) for (let c = -1; c < 2; c++) for (let a = -1; a < 2; a++) if (moored[(v + c) * w + u + a] < 9) moored[(v + c) * w + u + a]++; }
  for (let k = 0; k < d.length; k++) if (moored[k] > 5 && d[k]) d[k] = .5;
  // twice over the map, once forth and once back, each time looking at the four cells that were done before. Around it lies a rim of one cell
  const by = [-1, -w, -w - 1, -w + 1], long_ = [1, 1, 1.414, 1.414];
  const sweep = (see) => { for (let j = 1; j < h - 1; j++) for (let k = j * w + 1, e = k + w - 2; k < e; k++) if (d[k] > 0) see(k, 1); for (let j = h - 2; j > 0; j--) for (let k = j * w + w - 2, e = k - w + 2; k > e; k--) if (d[k] > 0) see(k, -1); };
  sweep((k, way) => { let m = d[k]; for (let q = 0; q < 4; q++) { const v = d[k + by[q] * way] + long_[q]; if (v < m) m = v; } d[k] = m; }); for (let k = 0; k < d.length; k++) if (d[k] > 9e5) d[k] = 0; else left[k] = d[k] + Math.min(d[k] * .25, 3);
  // each circle is handed on from cell to cell until its radius is used up, the wider one wins. A little further than that, or a straight open shore would lie outside of all circles
  for (let i = 0; i < 2; i++) sweep((k, way) => { for (let q = 0; q < 4; q++) { const n = k + by[q] * way; if (d[n] > d[k] && left[n] > long_[q]) { d[k] = d[n]; left[k] = left[n] - long_[q]; } } });
  return { x: x0, y: y0, w, h, cell: CELL, d };
}
// The shelter map: how far the nearest land is, for a sky (see skyline.js) that knows where the water is. room: the same cells, 0 in a small basin, 1 where the water is wide.
export function settle(sky, set = {}) {
  sea.size = set.size ?? 1; sea.toward = sea.base = set.toward ?? .1; sea.veer = [1, 0, 0, 0]; const e = sky.e, x = e[0] - RIM, y = e[1] - RIM, w = Math.ceil((e[2] - e[0] + 2 * RIM) / OPEN), h = Math.ceil((e[3] - e[1] + 2 * RIM) / OPEN), d = new Float32Array(w * h), map = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = sky.water(x + (i + .5) * OPEN, y + (j + .5) * OPEN) === null ? 0 : 1e6;
  const pass = (k, i, j, di, dj, c) => { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < w && b < h) d[k] = Math.min(d[k], d[b * w + a] + c); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; pass(k, i, j, -1, 0, 1); pass(k, i, j, 0, -1, 1); pass(k, i, j, -1, -1, 1.414); pass(k, i, j, 1, -1, 1.414); }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; pass(k, i, j, 1, 0, 1); pass(k, i, j, 0, 1, 1); pass(k, i, j, 1, 1, 1.414); pass(k, i, j, -1, 1, 1.414); map[k] = Math.round(255 * (.12 + .88 * Math.min(1, d[k] * OPEN / 700))); }
  const room = new Uint8Array(w * h).fill(255), n = widths(sky); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = Math.round((x + i * OPEN - n.x) / CELL), v = Math.round((y + j * OPEN - n.y) / CELL); let sum = 0, all = 0; if (u < 1 || v < 1 || u + 3 > n.w || v + 3 > n.h) continue;
    for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) { const r = n.d[(v + b) * n.w + u + a]; if (r > 0) { const k = clamp((r * CELL - 30) / 80, 0, 1), much = (a < 0 || a > 1 ? .4 : 1) * (b < 0 || b > 1 ? .4 : 1); sum += k * much; all += much; } } if (all) room[j * w + i] = Math.round(255 * sum / all); }
  sea.shelter = { x, y, w, h, map, room, cell: OPEN }; return sea.shelter;
}
// the waves as the shader takes them: direction times wave number (z points south there), where each one is right now, and its height
export function phases(out) { WAVES.forEach((w, i) => { const a = sea.toward + w.off; out[i].set(Math.cos(a) * w.k, -Math.sin(a) * w.k, wrap(w.at - w.w * sea.t), w.high * sea.size * sea.rough); }); }

// The water draws the wakes of this many boats. `lay` writes where they are, once a boat has been handed to trail() in wakes.js
export const WAKES = 4, wakes = { lay: null };

// p is a place as (x, z); far is its distance from the middle of the fine water, where short waves fade out first.
export const SHELTERED = /* glsl */`uniform sampler2D uShelter; uniform vec4 uShelterAt;
vec2 sheltered(vec2 p){ return texture2D(uShelter, (vec2(p.x, -p.y) - uShelterAt.xy) * uShelterAt.zw).rg; }      // how open the water is here, and how wide
`;
export const SWELL = /* glsl */`${SHELTERED}
uniform vec4 uSwell[${COUNT}]; uniform vec3 uFine;
float exposed(vec2 p){ return sheltered(p).x; }
float waveLeft(vec4 w, float far){ float l = 6.2832 / length(w.xy); return 1. - smoothstep(l * 6., min(l * 12., ${FINE}. * .97), far); }
float swell(vec2 p, float far){ float h = 0.; for (int i = 0; i < ${COUNT}; i++) h += uSwell[i].w * sin(dot(p, uSwell[i].xy) + uSwell[i].z) * waveLeft(uSwell[i], far); return h * exposed(p); }
vec2 swellSlope(vec2 p, float far){ vec2 g = vec2(0.); for (int i = 0; i < ${COUNT}; i++) g += uSwell[i].xy * uSwell[i].w * cos(dot(p, uSwell[i].xy) + uSwell[i].z) * waveLeft(uSwell[i], far); return g * exposed(p); }
`;
// The waves that run along behind a boat, after Kelvin: two arms 19.5 degrees off its course, made of short waves that lie across them,
// longer ones square to the course in between, and the churned water behind the hull. fine: how small a wave can still be told apart, in m.
// Returns the slope along x and z, and the foam.
export const WAKE = /* glsl */`uniform vec4 uBoat[${WAKES * 2}];
vec3 wake(vec2 p, float fine){
  vec3 o = vec3(0.);
  for (int i = 0; i < ${WAKES}; i++) {
    vec4 a = uBoat[i * 2], b = uBoat[i * 2 + 1]; if (b.w <= 0.) break; vec2 d = p - a.xy, r = vec2(-a.w, a.z); float v = b.x, back = -dot(d, a.zw); if (back < -b.y || back > v * 30.) continue;
    float k = 9.81 / (v * v), side = dot(d, r) + b.z * back * back * .5, s = abs(side), arm = s - b.y * .4 - max(back, 0.) * .34, wide = (arm > 0. ? 1.3 : 4. + back * k * .06) / k; if (arm > wide * 2.) continue;
    float seen = b.w * .15 * v * k / (1. + pow(fine * k, 2.)), old = back / v, on = smoothstep(-b.y, b.y, back); o.xy += seen * on * (1.5 * exp(-arm * arm / (wide * wide) - old * .11) * cos(1.5 * k * (s * .577 - back * .816)) * (a.zw * .816 + r * sign(side) * .577) - .5 * exp(-old * .18) * (1. - smoothstep(-1. / k, 0., arm)) * cos(k * back) * a.zw);
    float edge = b.y * (.5 + back * .012); o.z = max(o.z, b.w * on * exp(-old * .16) * (1. - smoothstep(edge * .3, edge * 1.25, s)) * mix(1., .5 + .5 * smoothstep(0., edge * .7, s), min(old * .4, 1.)));
  } return o;
}`;
