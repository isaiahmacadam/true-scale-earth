// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Whole buildings that you can walk through, floor by floor. Each one belongs to a hand-made landmark and is listed under "buildings" in
// cities/<city>/rooms.json; a file in cities/<city>/rooms/ builds it. From afar the landmark is closed: plain panes, and nothing behind them.
// Come near, and those panes (its part named `shut <file>`) give way to real glass with the floors behind it. Walk away, and all of it goes.
// A building is measured in metres of its own: u along its long side, v across it, h above the floor of a storey. How to add one: docs/ROOMS.md.
import * as THREE from 'three';
import { Kit, kitMaterial } from './kit.js';
import { Fit, place } from './hall.js';
import { Front } from './front.js';
import { FINISHES, clearGlass } from './site.js';
import { WILD } from './wild.js';
import { slim } from './slim.js';
import { U } from '../core/shared.js';
import { SEAT } from '../life/gait.js';
import { Inlight } from './inlight.js';

const { hypot, min, max, abs, cos, sin, PI, ceil } = Math, UP = new THREE.Vector3(0, 1, 0), n4 = (x) => (+x).toFixed(4);
const REACH = 95, GONE = 120;                             // metres from the building's edge where its inside is built and given back
const FEW = 4500, BELOW = 3, ABOVE = 2;                    // things with fewer triangles than this in all join their storey; storeys below and above the eye whose furniture is drawn
export const SLAB = .4, RAIL = 1.08, SPEED = .55, END = 1.2;         // how thick a floor is; how high a railing; metres a second of an escalator, and how far its handrails go on beyond the steps

// surfaces that only an inside has, as finish: OWN.books and so on. `run` of the steps says which way they move
export const OWN = { books: 40, carpet: 41, ceiling: 42, wood: 43, steps: 44, screen: 45, terrazzo: 46, tiles: 47 };

const SURFACE = /* glsl */`
{ int o_ = int(vKit.w); gOwn = vec3(0.); if (o_ >= 40) {
  float run_ = (fract(vKit.w) - .05) / .9, off_ = length(vW - cameraPosition), up_ = vW.y - storey(vW.y).x; bool lies = abs(N.y) > .7; vec2 q = lies ? at_(vW) : vec2(dot(vW, normalize(vec3(N.z, 0., -N.x))), up_); vec3 c = diffuseColor.rgb;
  if (o_ == 40) {      // a shelf full of books: boards every 34 cm, spines of every width, height and colour, a white label at the foot of most, gaps where some are out
    float s = (q.y - .10) / .335, r = floor(s), f = (s - r) * .335, w = fwidth(q.x), bay = floor(q.x / .92), id = h21(vec2(bay, r + floor(vW.y / 4.) * 9.)), far = smoothstep(.012, .05, w);
    float x = q.x / .036 + h11(r + 3.) * 9., i = floor(x), e = fract(x), k = h21(vec2(i, r + id)), tall = mix(.185, .275, h11(k * 37. + id)) * mix(1., .86, step(.8, id)), out_ = step(mix(.78, 1.02, h11(id * 71.)), fract(q.x / .92));
    vec3 hue = .5 + .5 * cos(6.283 * (vec3(0., .36, .62) + h11(k * 91. + floor(id * 5.)))), dull = mix(vec3(dot(hue, vec3(.3, .5, .2))), hue * hue, .46) * vec3(1.06, .96, .86), spine = mix(mix(vec3(.42, .385, .32), vec3(.050, .050, .058), step(.45, h11(k * 13.))), dull * .36, step(.42, h11(k * 57.))) * mix(.45, 1.1, h11(k * 7.));
    spine *= 1. - .55 * smoothstep(.80, 1., abs(e - .5) * 2.) * (1. - far); spine = mix(spine, vec3(.40, .385, .34), step(.03, f) * step(f, .058) * step(.25, h11(k * 23.)) * (1. - far)); spine = mix(spine, vec3(.34, .27, .14), step(.12, f) * step(f, .17) * step(.6, h11(k * 41.)) * .5 * (1. - far));
    vec3 deep_ = c * .10, books = mix(deep_, mix(spine, vec3(.135, .115, .10) * mix(.75, 1.25, id), far), step(f, tall) * (1. - out_)); float board = max(step(.31, f), 1. - step(.012, abs(fract(q.x / .92 + .5) - .5) * .92));
    diffuseColor.rgb = mix(books, c, max(board, max(step(q.y, .10), step(5.98, s)))) * mix(1., .55, smoothstep(.18, .30, f) * (1. - board)); rough_ = .7;
  } else if (o_ == 41) {      // carpet: a short dense pile, laid in squares that show only when the light is low
    float far = 1. - smoothstep(2., 9., off_), t = h21(floor(q / .61)); diffuseColor.rgb = c * mix(.90, 1.08, vnoise(q * 1.1)) * mix(1., mix(.72, 1.25, vnoise(q * 160.)), far) * mix(.97, 1.03, t) * mix(1., .87, smoothstep(.62, .75, vnoise(q * .37 + 4.)) * .6); rough_ = .97;
  } else if (o_ == 42) {      // the ceiling: pale panels, and long lamps set into it
    vec2 g = q / vec2(4.36, 4.1), e = abs(fract(g) - .5) * vec2(4.36, 4.1), p = abs(fract(q / .61) - .5) * 2.; float w = fwidth(q.x) + .004, lamp = (1. - smoothstep(.09, .09 + w, e.y)) * (1. - smoothstep(1.35, 1.35 + w, e.x)); float halo = exp(-dot(max(e - vec2(1.3, .06), 0.), max(e - vec2(1.3, .06), 0.)) * 1.6); diffuseColor.rgb = c * mix(.82, 1.5, halo) * (1. - .16 * max(smoothstep(.965, .99, p.x), smoothstep(.965, .99, p.y)) * (1. - smoothstep(5., 14., off_))); gOwn = vec3(1., .90, .72) * lamp * 1.5;
  } else if (o_ == 43) {      // oiled wood: grain along the longer way
    vec2 g = lies ? q : q.yx; float a = vnoise(vec2(g.x * 1.6, g.y * 34.)), b = vnoise(vec2(g.x * 6., g.y * 130.)); diffuseColor.rgb = c * mix(.80, 1.16, a) * mix(1., mix(.86, 1.12, b), 1. - smoothstep(2., 7., off_));
  } else if (o_ == 44) {      // the steps of an escalator, which move
    float way = run_ < .45 ? -1. : 1., s = fract(q.x / .40 + way * uTime * ${n4(SPEED / .40)}), far = 1. - smoothstep(5., 16., off_); diffuseColor.rgb = c * mix(1., mix(.25, 1.1, smoothstep(0., .10, s)) * (.85 + .15 * step(.5, fract(q.y / .018)) * (1. - smoothstep(1., 4., off_))), far); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.75, .55, .06), step(.95, s) * far);
  } else if (o_ == 45) {      // a screen that is on: a pale page with lines of text
    vec2 e = fract(q / vec2(.26, .045)); gOwn = mix(vec3(.55, .66, .78), vec3(.10, .16, .24), step(.35, e.y) * step(e.y, .7) * step(.12, e.x) * step(e.x, .3 + .6 * h11(floor(q.y / .045)))) * .55;
  } else if (o_ == 46) {      // terrazzo, ground smooth: chips of stone in fields that thin strips of metal part, and the wear of many feet
    vec2 g = q / 1.52, e = abs(fract(g) - .5); float w = fwidth(g.x) + fwidth(g.y), far = 1. - smoothstep(2.5, 9., off_), id = h21(floor(g)), chip = vnoise(q * 95.) * .6 + vnoise(q * 210. + 7.) * .4; diffuseColor.rgb = c * mix(.95, 1.05, id) * mix(.93, 1.05, vnoise(q * .55)) * mix(1., mix(.88, 1.09, smoothstep(.25, .75, chip)), far) * mix(1., .52, (1. - smoothstep(0., .004 + w, .5 - max(e.x, e.y))) * min(1., .012 / w)); rough_ = .28;
  } else if (o_ == 47) {      // a ceiling of plain square tiles, or a wall of panels as high as a storey
    vec2 g = q / (lies ? vec2(.61) : vec2(1.22, 9.)), e = abs(fract(g) - .5); float w = fwidth(g.x) + fwidth(g.y) * (lies ? 1. : 0.), m = lies ? max(e.x, e.y) : e.x; diffuseColor.rgb = c * mix(.97, 1.02, h21(floor(g))) * mix(1., .72, (1. - smoothstep(0., .008 + w, .5 - m)) * min(1., .03 / w));
  }
} }`;

// The two maps that inlight.js makes, as textures
function maps({ W, D, H, fx, fy, K }, { light, feet }) {
  const map = (t, type) => ({ value: Object.assign(t, { format: THREE.RGBAFormat, type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }) }); return { uLit: map(new THREE.Data3DTexture(light, W, D, H * 2), THREE.HalfFloatType), uFeet: map(new THREE.DataArrayTexture(feet, fx, fy, K), THREE.UnsignedByteType) };
}

// How it is lit. `shape` is the light worked out from the building (inlight.js), `lit` its uniforms; day and lamps: how strong each is.
// The rows of lamps in a ceiling (OWN.ceiling) also throw pools of light on what is right below them
const daylight = (day) => `mix(uHorizon, uZenith, .45) * ${n4(5.6 * day)} * mix(1., 1.35, uCover * uCover) + uSunCol * max(uSun.y, 0.) * (1. - uCover) * (1. - uNight) * ${n4(.36 * day)}`;
export function insideMaterial({ H, levels, shape, lit, warm = [1, .86, .69], day = 1, lamps = .68 }) {
  const c = cos(H.a), s = sin(H.a);
  return kitMaterial({ key: `inside${H.x}${H.y}`, slim: true, indoors: true, std: { side: THREE.DoubleSide }, finish: `${FINISHES}\nocc = 0.; occS = .06;\n${SURFACE}`, vMain: 'vTone = vec3(1.);', patch: {
    uniforms: lit, shadowAt: `vW + uSun * max(0., (${n4(max(...levels) + 9)} - vW.y) / max(uSun.y, .08))`,
    fPars: `${WILD}varying vec4 vKit; varying vec3 vTone; vec3 gRel, gOwn;
    vec2 at_(vec3 p){ vec2 r = vec2(p.x - ${n4(H.x)}, -p.z - ${n4(H.y)}); return vec2(dot(r, vec2(${n4(c)}, ${n4(s)})), dot(r, vec2(${n4(-s)}, ${n4(c)}))); }
    vec2 storey(float y){ vec2 z = vec2(${n4(levels[0])}, ${n4(levels[1])}); ${levels.slice(1, -1).map((l, i) => `if (y > ${n4(l - .1)}) z = vec2(${n4(l)}, ${n4(levels[i + 2])});`).join(' ')} return z; }
    ${shape.glsl()}
    vec3 insideLight(vec3 p, vec3 n){
      vec2 q = at_(p), z = storey(p.y); vec3 m = vec3(dot(vec2(n.x, -n.z), vec2(${n4(c)}, ${n4(s)})), dot(vec2(n.x, -n.z), vec2(${n4(-s)}, ${n4(c)})), n.y), sky; float lamp, pool = 1.; light_(q, p.y, m, sky, lamp); vec2 free = feet_(q, p.y - z.x, level_(p.y), m);
      ${shape.rows ? `{ vec2 cell = vec2(4.36, 4.1), g = q / cell - .5, i = floor(g); float up = max(z.y - .45 - p.y, .3), sum = 0.; for (int k = 0; k < 4; k++) { vec2 d = (i + vec2(k & 1, k >> 1) - g) * cell; d.x -= clamp(d.x, -1.2, 1.2) * .8; vec3 to = vec3(d, up); float l2 = dot(to, to); sum += max(dot(m, to) / sqrt(l2) * .85 + .15, 0.) * up / sqrt(l2) / (l2 + .5); } pool = m.z < -.5 ? 1. : mix(.62, 1.5, clamp(sum * 4.2, 0., 1.)); }` : ''}
      vec3 out_ = ${daylight(day)};
      return out_ * sky * free.x + vec3(${warm.map(n4)}) * lamp * pool * free.y * ${n4(lamps)} * mix(1., 1.1, uNight); }`,
    fNormal: 'normal = normalize(normal + (viewMatrix * vec4(gRel, 0.)).xyz); { vec3 wn = inverseTransformDirection(normal, viewMatrix); if (vKit.z > 1.5) emi = diffuseColor.rgb * 2.6; else emi = diffuseColor.rgb * (insideLight(vW, wn) + vKit.z * 1.2); emi += gOwn; }',
  } });
}

// The words, in the same light
function wordMaterial(map, { H, shape, lit, warm = [1, .86, .69], day = 1, lamps = .68 }) {
  const c = cos(H.a), s = sin(H.a), { uHorizon, uZenith, uCover, uNight, uSun, uSunCol } = U;
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { ...lit, uText: { value: map }, uHorizon, uZenith, uCover, uNight, uSun, uSunCol },
    vertexShader: 'attribute vec3 at2; attribute vec4 ink; varying vec2 vT; varying vec4 vI; varying vec3 vP, vM; void main(){ vT = at2.xy; vI = ink; vP = position; vM = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp sampler3D; varying vec2 vT; varying vec4 vI; varying vec3 vP, vM; uniform sampler2D uText; uniform vec3 uHorizon, uZenith, uSun, uSunCol; uniform float uCover, uNight; ${shape.glsl()}
    vec2 turn_(vec2 r){ return vec2(dot(r, vec2(${n4(c)}, ${n4(s)})), dot(r, vec2(${n4(-s)}, ${n4(c)}))); }
    void main(){ float a = texture(uText, vT).a, e = fwidth(a) * .7 + .04; a = smoothstep(.5 - e, .5 + e, a); if (a < .02) discard; vec3 m = normalize(vM), sky; float lamp; light_(turn_(vec2(vP.x - ${n4(H.x)}, -vP.z - ${n4(H.y)})), vP.y, vec3(turn_(vec2(m.x, -m.z)), m.y), sky, lamp); vec3 out_ = ${daylight(day)};
      gl_FragColor = vec4(pow(vI.rgb / 255., vec3(2.2)) * (out_ * sky + vec3(${warm.map(n4)}) * lamp * ${n4(lamps)} + vI.a * .012), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` });
}

// One storey: Fit from hall.js, with walls that know how low they reach
class Storey extends Fit { constructor(b, k) { super({ ...b.H, z: b.levels[k] }, { bare: b.bare }); this.b = b; this.k = k; this.head = b.levels[k + 1] - b.levels[k] - SLAB; } }

// What a building file builds with. levels: floor heights from the bottom up, and the top of the uppermost storey. Nothing here needs a
// screen; `bare` leaves out what is only looked at, for tests.
export class Inside {
  constructor({ x, y, a, levels }, { bare = false } = {}) {
    Object.assign(this, { H: { x, y, a }, levels, bare, at: place({ x, y, a }), walls: [], doors: [], floors: [], seats: [], people: [], movers: [], stairs: [], openings: [], texts: [], glass: new Kit(), kinds: new Map(), extra: [], lamps: [], gate: null, life: null });
    this.k = levels.slice(0, -1).map((_, k) => new Storey(this, k)); this.G = new Front({ raw: (pos, st) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); this.glass.add(g, st); } });
  }
  own(x, y) { const { H } = this, c = cos(H.a), s = sin(H.a), a = x - H.x, b = y - H.y; return [a * c + b * s, b * c - a * s]; }
  // --- what you bump into: a line on storey k, from `low` to `high` above its floor. Whoever walks on the storey below passes under it
  stop(k, u0, v0, u1, v1, high = 3, low = -.2) { this.walls.push([...this.at(u0, v0), ...this.at(u1, v1), this.levels[k] + high, this.levels[k] + low]); return this; }
  solid(k, u0, v0, u1, v1, high = 3) { return this.stop(k, u0, v0, u1, v0, high).stop(k, u1, v0, u1, v1, high).stop(k, u1, v1, u0, v1, high).stop(k, u0, v1, u0, v0, high); }
  // a doorway: people on foot pass, a bike doesn't
  door(k, u0, v0, u1, v1) { this.doors.push([...this.at(u0, v0), ...this.at(u1, v1), this.levels[k] + 3]); return this; }

  // --- floors. A deck is what you walk on, its edges round every opening, and the ceiling under it. Outlines are lists of [u, v]. `top` or
  // `ceiling` left out: something else draws it, such as the landmark on a roof garden. `walk: false`: a ceiling alone, and nobody stands on it
  deck(k, line, holes = [], { top, ceiling, edge, walk = true } = {}) {
    const z = this.levels[k], P = line.map((p) => this.at(...p)), O = holes.map((h) => h.map((p) => this.at(...p))); if (walk) { this.floors.push({ poly: P, z, holes: O, up: 0 }); for (const poly of O) this.openings.push({ k, poly }); } if (this.bare) return this;
    const V = (l, ccw) => { const v = l.map((p) => new THREE.Vector2(...p)); return THREE.ShapeUtils.isClockWise(v) === ccw ? v.reverse() : v; }, A = V(P, true), B = O.map((o) => V(o, false)), all = [A, ...B].flat(), D = this.k[max(0, k - 1)].F, F = this.k[k]?.F ?? D, tris = THREE.ShapeUtils.triangulateShape(A, B), c = (i, h) => [all[i].x, all[i].y, h];
    for (const [a, b, d] of tris) { if (top) F.tri(c(a, z), c(b, z), c(d, z), top); if (ceiling) D.tri(c(a, z - SLAB), c(d, z - SLAB), c(b, z - SLAB), ceiling); }
    if (edge) for (const o of B) o.forEach((p, i) => { const q = o[(i + 1) % o.length]; F.quad([p.x, p.y, z - SLAB], [q.x, q.y, z - SLAB], [q.x, q.y, z], [p.x, p.y, z], edge); }); return this;
  }
  // a pane between two places on storey k, from h0 to h1
  pane(k, u0, v0, u1, v1, h0, h1, style) { if (this.bare) return this; const z = this.levels[k], a = this.at(u0, v0), b = this.at(u1, v1); this.G.quad([...a, z + h0], [...b, z + h0], [...b, z + h1], [...a, z + h1], style); return this; }
  // a glass balustrade with a handrail along a line of places
  rail(k, line, { glass, steel, wood = steel, posts = 1.6 }) {
    const s = this.k[k]; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; this.stop(k, ...a, ...b, RAIL); if (this.bare) continue; this.pane(k, ...a, ...b, .08, RAIL - .1, glass); s.rod([...a, RAIL], [...b, RAIL], .028, wood, 6).rod([...a, .07], [...b, .07], .02, steel, 4); for (let j = 0, n = max(1, ceil(l / posts)); j < n; j++) { const t = j / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; s.rod([...p, 0], [...p, RAIL], .017, steel, 4); } } return this;
  }
  // Stairs from storey k at u0 up to storey k + 1 at u1, between v0 and v1: the slope you walk on, and its two sides. The building file draws
  // the steps, on z = rise(how far from u0). Returns `rise`
  flight(k, u0, u1, v0, v1) {
    const z0 = this.levels[k], H = this.levels[k + 1] - z0, d = Math.sign(u1 - u0), L = abs(u1 - u0), at = (t) => u0 + d * t, rise = (t) => H * min(1, max(0, t / L)), [ax, ay] = this.at(u0, v0), e = this.at(u0 + d, v0), g = [(e[0] - ax) * H / L, (e[1] - ay) * H / L], shut = L * min(1, 2.95 / H);
    this.floors.push({ poly: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => this.at(...p)), z: z0, slope: [...g, z0 - g[0] * ax - g[1] * ay], up: 0 }); this.stairs.push({ k, u0: min(u0, u1), u1: max(u0, u1), v0, v1 });
    for (const v of [v0, v1]) for (let i = 0; i < 8; i++) { const a = L * i / 8, b = L * (i + 1) / 8; this.stop(k, at(a), v, at(b), v, rise(b) + 1, a < shut ? 0 : rise(a) - 1.2); } this.stop(k, at(shut), v0, at(shut), v1, 3, 0); return rise;
  }
  // An escalator from storey k at u0 up to storey k + 1 at u1, between v0 and v1. down: it runs the other way. It carries whoever stands on it.
  // Its handrails go on for END beyond the steps at both ends, turn round there and come back into the low sides, over a landing plate of metal:
  // keep the floor free that far. Returns the opening that the floor above needs
  escalator(k, u0, u1, v0, v1, { down = false, step, side, glass, belt }) {
    const z0 = this.levels[k], H = this.levels[k + 1] - z0, d = Math.sign(u1 - u0), L = abs(u1 - u0), at = (t) => u0 + d * t, S = this.k[k], shut = L * 2.95 / H, rise = this.flight(k, u0, u1, v0, v1); this.stairs.pop();
    this.movers.push({ k, u0: min(u0, u1), u1: max(u0, u1), v0, v1, d: down ? -d : d, h: (u) => z0 + rise((u - u0) * d) }); for (const v of [v0, v1]) this.stop(k, at(-END), v, u0, v, 1, 0).stop(k + 1, u1, v, at(L + END), v, 1, 0);
    if (!this.bare) {
      const q = (t, v, h) => [...this.at(at(t), v), z0 + h], F = S.F, wide = .045, high = .16, top = .97, r = .27, turn = END - r;
      // the steps, which run level for a moment before they rise and before they end below the comb: so they are in sight from the floor above too
      const flat = END - .3, steps = { ...step, run: (down ? 0 : .8) * PI }; for (const [a, b, h, g] of [[-flat, 0, .012, .012], [0, L, .012, H + .012], [L, L + flat, H + .012, H + .012]]) F.quad(q(a, v0, h), q(a, v1, h), q(b, v1, g), q(b, v0, g), steps);
      for (const [a, b, c, h] of [[-END - .5, -flat, -flat - .14, .014], [L + flat, L + END + .5, L + flat, H + .014]]) F.quad(q(a, v0, h), q(a, v1, h), q(b, v1, h), q(b, v0, h), side).quad(q(c, v0, h + .004), q(c, v1, h + .004), q(c + .14, v1, h + .004), q(c + .14, v0, h + .004), belt);
      for (const v of [v0, v1]) {
        // the low side: along the steps, and flat on the floor at both ends, closed all round
        const foot = (t) => (t <= 0 ? 0 : t >= L ? H : t < shut ? 0 : rise(t) - .95), line = [-END, 0, shut, L, L + END]; for (const o of [-wide, wide]) for (let i = 1; i < 5; i++) { const [a, b] = [line[i - 1], line[i]], low = i === 3 ? [rise(a) - .95, H - .95] : [foot(a), i === 4 ? H : foot(b)]; F.quad(q(a, v + o, low[0]), q(b, v + o, low[1]), q(b, v + o, rise(b) + high), q(a, v + o, rise(a) + high), side); }
        for (const [a, b] of [[-END, 0], [0, L], [L, L + END]]) F.quad(q(a, v - wide, rise(a) + high), q(a, v + wide, rise(a) + high), q(b, v + wide, rise(b) + high), q(b, v - wide, rise(b) + high), side); for (const [t, h] of [[-END, 0], [L + END, H]]) F.quad(q(t, v - wide, h), q(t, v + wide, h), q(t, v + wide, h + high), q(t, v - wide, h + high), side);
        // the handrail, round at both ends, and the glass below it
        const bow = (e) => Array.from({ length: 7 }, (_, i) => { const a = PI * i / 6; return [e < 0 ? -turn - sin(a) * r : L + turn + sin(a) * r, (e < 0 ? 0 : H) + top - r + cos(a) * r]; }), ends = [bow(-1), bow(1)]; for (const [e, p] of ends.entries()) { const h = e ? H : 0, x = e ? L + turn : -turn; for (let i = 1; i < 7; i++) { S.rod([at(p[i - 1][0]), v, p[i - 1][1]], [at(p[i][0]), v, p[i][1]], .031, belt, 6); this.G.tri(q(x, v, h + top - r), q(p[i - 1][0], v, p[i - 1][1]), q(p[i][0], v, p[i][1]), glass); } S.rod([at(x), v, h + top - 2 * r], [at(x - (e ? .5 : -.5)), v, h + high - .02], .031, belt, 6); }
        const run = [[-turn, top], [-.25, top], [.35, rise(.35) + top - .02], [L - .35, rise(L - .35) + top + .02], [L + .25, H + top], [L + turn, H + top]]; for (let i = 1; i < run.length; i++) { const [a, b] = [run[i - 1], run[i]]; S.rod([at(a[0]), v, a[1]], [at(b[0]), v, b[1]], .031, belt, 6); this.G.quad(q(a[0], v, rise(a[0]) + high), q(b[0], v, rise(b[0]) + high), q(b[0], v, b[1]), q(a[0], v, a[1]), glass); }
      }
      // what closes it underneath
      F.quad(q(shut, v0, 0), q(shut, v1, 0), q(shut, v1, rise(shut) - .9), q(shut, v0, rise(shut) - .9), side).quad(q(shut, v0, rise(shut) - .95), q(L, v0, H - .95), q(L, v1, H - .95), q(shut, v1, rise(shut) - .95), side).quad(q(L, v0, H - .95), q(L, v1, H - .95), q(L, v1, H), q(L, v0, H), side);
    }
    const a = at(L * min(.5, 1.75 / H)); return [[a, v0 - .05], [u1, v0 - .05], [u1, v1 + .05], [a, v1 + .05]];
  }

  // --- things there are many of, such as chairs: `make(kit)` builds one, standing at 0, 0 (x along u, y up, z against v). One drawing for each kind
  put(k, name, make, u, v, turn = 0, h = 0, size = [1, 1, 1]) {
    if (this.bare) return this; let l = this.kinds.get(name); if (!l) { const kit = new Kit(); make(kit); this.kinds.set(name, l = { kit, place: [] }); } const [x, y] = this.at(u, v);
    l.place.push({ k, m: new THREE.Matrix4().compose(new THREE.Vector3(x, this.levels[k] + h, -y), new THREE.Quaternion().setFromAxisAngle(UP, this.H.a + turn), new THREE.Vector3(...size)) }); return this;
  }
  // a place to sit on storey k, looking along `way` (0 is along u, a quarter turn along v); up: where you stand afterwards; back: how far behind that place its back begins, if it has one; table: how high the top of a table before it is
  seat(k, u, v, high, way, up, back, table) { const [x, y] = this.at(u, v); this.seats.push({ x, y, z: this.levels[k], a: this.H.a + way, high, back, table, half: .4, up: this.at(...up), key: `${x.toFixed(1)},${y.toFixed(1)},${k}` }); return this.seats.length - 1; }
  // light from a place where the lamps themselves are hidden or too small to count, such as a cornice. power 1 lights a small room
  lamp(k, u, v, h, power = 1) { this.lamps.push([...this.at(u, v), this.levels[k] + h, power]); return this; }
  // somebody who belongs here: { k, u, v, way, clip, high (of the seat), seat (its number), hours: [from, to], role, out: true under the open sky, where nobody stays in rain or cold }
  person(p) { this.people.push(p); return this; }
  // letters on a flat place facing `way`, their middle at u, v and their foot at h
  words(k, say, u, v, h, size, way, style) { const c = cos(way + PI / 2), s = sin(way + PI / 2); return this.text({ say, f: this.k[k].frame([u, v], [u + c, v + s]), u: 0, z: this.levels[k] + h, h: size, c: style.c, glow: style.glow }); }
  // The same on a wall frame (front.js), z as in the city. h: how tall a capital is. wide: longer words are written smaller, to fit. d: how far in front
  // of the wall. up: they run upwards. font: a number of shopsigns.js. All words of a building are one drawing
  text({ say, f, u, z, h, d = 0, c = '#fff', glow = 0, wide = say.length * h * 1.2, up = false, font = 1 }) {
    if (this.bare) return this; const H = h / .52, m = z + h / 2, w = wide / 2, p = (r, s) => { const [x, y, e] = up ? f(u - s, z + r, d) : f(u + r, m + s, d); return [x, e, -y]; }; this.texts.push({ say, font, type: 0, col: c.length < 5 ? [1, 2, 3].map((i) => parseInt(c[i], 16) * 17) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), glow: min(255, glow * 100), at: [p(-w, -H / 2), p(w, -H / 2), p(w, H / 2), p(-w, H / 2)].flat() }); return this;
  }

  // the building as light meets it: its floors, walls and ceilings, and what stands on the floors
  async shade(kinds, rest) {
    const box = [1e9, 1e9, -1e9, -1e9], parts = this.k.flatMap((s) => s.kit.parts), own = (x, y) => this.own(x, y); for (const g of parts) { g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox; for (const x of [a.x, b.x]) for (const y of [-a.z, -b.z]) { const [u, v] = own(x, y); box[0] = min(box[0], u); box[1] = min(box[1], v); box[2] = max(box[2], u); box[3] = max(box[3], v); } }
    const l = new Inlight({ levels: this.levels, slab: SLAB, own, box, lamps: OWN.ceiling }); let t = performance.now(); const pause = async () => { if (performance.now() - t > 7) { await rest(); t = performance.now(); } };
    for (const g of parts) { l.read(g); await pause(); } for (const [g, P] of kinds) for (const { m } of P) { l.read(g, { at: m, things: true }); await pause(); } for (const [x, y, z, power] of this.lamps) l.lamp(...own(x, y), z, power); l.rows = l.lit.some((x) => x); return l;
  }

  // everything as it is drawn; a pause after every piece, so that no picture waits for it. What there is little of joins its storey, the
  // rest is drawn as copies, those of each storey one after the other
  // `look`: what the building file says about its light, see insideMaterial; and the worker that may work it out
  async finish(look = {}, rest = async () => {}) {
    const g = new THREE.Group(), many = [], kinds = [...this.kinds.values()].map(({ kit, place }) => [kit.build(), place]); this.copies = [];
    for (const s of this.k) s.F.done(); const { Worker, ...own } = look, shape = this.shape = await this.shade(kinds, rest), lit = maps(shape, await shape.work(rest, Worker)), material = this.material = insideMaterial({ H: this.H, levels: this.levels, shape, lit, ...own }); material.addEventListener('dispose', () => { for (const u of Object.values(lit)) u.value.dispose(); });
    for (const [one, P] of kinds) if (one.index.count / 3 * P.length > FEW) many.push([one, P]); else for (const { k, m } of P) this.k[k].kit.parts.push(one.clone().applyMatrix4(m));
    for (const s of this.k) { if (!s.kit.parts.length) continue; await rest(); const m = new THREE.Mesh(slim(s.kit.build()), material); m.receiveShadow = true; g.add(m); }
    for (const [one, P] of many) { await rest(); P.sort((a, b) => a.k - b.k); const m = new THREE.InstancedMesh(slim(one), material, P.length); P.forEach((q, i) => m.setMatrixAt(i, q.m)); m.computeBoundingSphere(); m.receiveShadow = true; g.add(m); this.copies.push({ m, all: m.instanceMatrix.array.slice(), first: [...this.levels.keys()].map((k) => { const i = P.findIndex((q) => q.k >= k); return i < 0 ? P.length : i; }) }); }
    for (const make of this.extra) g.add(make(material)); if (this.texts.length && globalThis.document) { const { signs } = await import('./shopsigns.js'); g.add(signs(this.texts, { make: (map) => wordMaterial(map, { H: this.H, shape, lit, ...own }) })); } this.G.done(); if (this.glass.parts.length) { await rest(); const m = new THREE.Mesh(slim(this.glass.build()), clearGlass()); m.renderOrder = 4; g.add(m); } for (const m of g.children) m.matrixAutoUpdate = false; return g;
  }
  // Furniture is drawn on the storeys around the eye: from below, the floor hides what stands on it. The floors themselves always are
  around(y) {
    let k = 0; while (k < this.k.length - 1 && y > this.levels[k + 1]) k++; if (this.eye === k) return; this.eye = k; const lo = max(0, k - BELOW), hi = min(this.k.length, k + ABOVE + 1);
    for (const { m, all, first } of this.copies) { const a = first[lo], b = first[hi]; m.instanceMatrix.array.set(all.subarray(a * 16, b * 16)); m.instanceMatrix.needsUpdate = true; m.count = b - a; }
  }
}

// The walls of the landmark inside its gate step aside. Returns how to close them again
function part(city, inside) {
  const was = [], { gate: G } = inside, us = G.map((p) => p[0]), vs = G.map((p) => p[1]), within = (x, y) => { const [u, v] = inside.own(x, y); let c = false; for (let i = 0, j = G.length - 1; i < G.length; j = i++) if ((G[i][1] > v) !== (G[j][1] > v) && u < (G[j][0] - G[i][0]) * (v - G[i][1]) / (G[j][1] - G[i][1]) + G[i][0]) c = !c; return c; }, seen = new Set();
  for (let u = min(...us); u < max(...us) + 8; u += 8) for (let v = min(...vs); v < max(...vs) + 8; v += 8) for (const s of city.wallsNear(...inside.at(u, v), true)) if (!seen.has(s)) { seen.add(s); if (s.id === 'model' && s.top > -1e9 && within(s.ax, s.ay) && within(s.bx, s.by)) { was.push([s, s.top]); s.top = -1e9; } }
  return () => { for (const [s, top] of was) s.top = top; };
}

export function enter(city, terrain, inside, id) {
  const back = part(city, inside), walls = city.addWalls(new Float64Array(inside.walls.flat()), id, 2), doors = city.addWalls(new Float64Array(inside.doors.flat()), id, 3), own = inside.floors.map((f) => { terrain.addFloor(f); return terrain.floors.at(-1); });
  return () => { back(); city.dropWalls([...walls, ...doors], id); terrain.floors = terrain.floors.filter((f) => !own.includes(f)); };
}

export class Insides {
  // on: the same as for Rooms, see rooms.js
  constructor(on) { Object.assign(this, on); this.wait = 0; this.here = null; this.list = this.man.insides.map((spec) => ({ spec, state: 'away' })); }
  async build(r) {
    r.state = 'comes'; const rest = () => new Promise((go) => setTimeout(go)); let g = null;
    try {
      const { build, light } = await this.man.own(`rooms/${r.spec.file}.js`)(), b = await build(rest); await rest(); g = await b.finish({ ...light, Worker: (await import('./inlight.worker.js?worker')).default }, rest); const { material } = b; this.scene.add(g); g.visible = false; g.updateMatrixWorld(true);
      g.visible = true; const p = this.renderer.compileAsync(g, this.camera, this.scene).catch(() => {}); g.visible = false; await p; if (r.state !== 'comes') return this.free(g, material);
      Object.assign(r, { state: 'here', b, g, material, folk: [], shut: enter(this.city, this.terrain, b, `inside ${r.spec.file}`) }); b.around(this.camera.position.y); g.visible = true; r.pane = this.scene.getObjectByName(`shut ${r.spec.file}`); if (r.pane) r.pane.visible = false; r.life = b.life?.({ sound: this.sound, at: (k, u, v, h = 1.2) => { const [x, y] = b.at(u, v); return { x, y, z: b.levels[k] + h }; } });
    } catch (e) { console.error('inside', r.spec.file, e); if (g) this.free(g); r.state = 'broken'; }
  }
  free(g, material) { this.scene.remove(g); for (const m of g.children) { if (m.isInstancedMesh) m.dispose(); m.geometry.dispose(); if (m.userData.map) { m.userData.map.dispose(); m.material.dispose(); } } material?.dispose(); }
  leave(r) { r.state = 'away'; if (!r.g) return; r.shut(); if (r.pane) r.pane.visible = true; for (const p of r.folk) p.gone = true; r.life?.(null); this.free(r.g, r.material); if (this.here === r) this.out(); r.g = r.b = r.material = r.pane = r.life = null; }
  out() { this.here = null; this.sound.around.room = 0; this.seats.extra = []; }

  update(dt, w) {
    if ((this.wait -= dt) < 0) { this.wait = .25; for (const r of this.list) { const { at: [x, y], r: wide } = r.spec, d = hypot(x - w.x, y - w.y) - wide; if (r.state === 'away' && d < REACH) this.build(r); else if (d > GONE && r.state !== 'away' && r.state !== 'broken') this.leave(r); if (r.state === 'here') this.host(r, w); } }
    for (const r of this.list) {
      if (r.state !== 'here') continue; r.b.around(this.camera.position.y); const { b } = r, [u, v] = b.own(w.x, w.y), k = b.level?.(u, v, w.z) ?? -1, here = this.rider.walk && k >= 0; r.life?.(dt, w, here, this.crowd()?.people); if (here && this.here !== r) { this.here = r; this.sound.around.room = 1; this.seats.extra = b.seats; } else if (!here && this.here === r) this.out();
      if (w.playing && !this.rider.walk && !r.told && abs(this.rider.v) < 4) { const door = b.walk?.find((p) => p[2] !== undefined); if (door && hypot(u - door[0], v - door[1]) < 16) { r.told = true; this.hint(`${r.spec.name} is open. ${this.touch() ? 'Tap the vehicle button to get off' : 'Press F to get off'} and walk in.`, 5000); } }
      if (here && !this.seats.on) for (const m of b.movers) if (u > m.u0 && u < m.u1 && v > m.v0 && v < m.v1 && abs(w.z - m.h(u)) < .7) { const s = m.d * SPEED * min(dt, .1); this.rider.x += cos(b.H.a) * s; this.rider.y += sin(b.H.a) * s; break; }
    }
  }
  // Who belongs here, by the clock, while you are near enough to make them out. They are drawn with everybody else on the street
  host(r, w) {
    const P = this.crowd()?.people, { b } = r; if (!P || P.level === 'none' || !P.near) { r.folk = []; return; } r.folk = r.folk.filter((p) => P.list.includes(p)); const eye = this.camera.position, hour = w.hour;
    b.people.forEach((s, i) => {
      const is = r.folk.find((p) => p.spec === i), [x, y] = b.at(s.u, s.v), z = b.levels[s.k], d = hypot(x - eye.x, -y - eye.z, (z + 1.5 - eye.y) * 2.4), on = (!s.hours || (hour >= s.hours[0] && hour < s.hours[1])) && d < (is ? 40 : 34) && !(s.out && (P.rain > .1 || P.temp < 9)); if (is && !on) is.gone = true;
      if (is || !on || (s.seat !== undefined && this.seats.on?.s.key === b.seats[s.seat].key)) return; const p = P.settled(s, x, y, z + (s.high ? s.high - SEAT : 0), b.H.a + s.way); if (!p) return; p.spec = i; p.high = s.step ?? s.high; if (s.seat !== undefined) { p.on = b.seats[s.seat]; p.key = p.on.key; p.along = 0; } r.folk.push(p);
    });
  }
}
