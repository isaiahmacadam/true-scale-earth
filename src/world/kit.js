// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A tiny modelling kit: every prop, vehicle and bike part is built from code, in metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch, closer, together, ALIKE } from '../core/shared.js';
import { GLASS } from '../core/glass.js';
import { whole } from '../core/bits.js';
import { ranking } from './rank.js';
import { sizeOf } from './small.js';
import { bounds, compact } from './slim.js';

const known = new Map(), col = (c) => { if (typeof c !== 'string') return new THREE.Color(c); let k = known.get(c); if (!k) known.set(c, k = new THREE.Color(c)); return k; };      // models name the same few colours again and again
const M4 = new THREE.Matrix4(), N3 = new THREE.Matrix3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

// turn a skin right side out: most of its faces should look away from its middle
function orient(p, idx) {
  let cx = 0, cy = 0, cz = 0; const n = p.length / 3; for (let i = 0; i < p.length; i += 3) { cx += p[i] / n; cy += p[i + 1] / n; cz += p[i + 2] / n; }
  let v = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2]; v += (uy * wz - uz * wy) * (p[a] - cx) + (uz * wx - ux * wz) * (p[a + 1] - cy) + (ux * wy - uy * wx) * (p[a + 2] - cz); }
  if (v < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; return idx;
}

// notes how thick a rod, tube or beam is: long thin things disappear from afar before others of the same surface
const thin = (g, thick) => { g.userData.thick = thick; return g; };

const ROD = 1.6;      // m: a shape for afar (see afar.js) leaves everything thinner than this as it is, or a truss would lose its bars

// All parts as one shape. mergeGeometries does the same for any kind of shape, by way of long lists of numbers
const FORM = ['position', 'normal', 'color', 'kit'], MANY = 60000;      // corner numbers written before there may be a pause, see bits.js
function* join(parts) {
  if (parts.some((p) => Object.keys(p.attributes).length !== FORM.length || FORM.some((k) => !(p.attributes[k]?.array instanceof Float32Array)))) return mergeGeometries(parts, false);
  let n = 0, m = 0; for (const p of parts) { n += p.attributes.position.count; m += p.index.count; } const g = new THREE.BufferGeometry(), idx = new (n > 65535 ? Uint32Array : Uint16Array)(m);
  for (const k of FORM) { const w = parts[0].attributes[k].itemSize, a = new Float32Array(n * w); let o = 0; for (const p of parts) { a.set(p.attributes[k].array, o); o += p.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, w)); yield; }
  let v = 0, i = 0, rest = MANY; for (const p of parts) { const q = p.index.array; for (let k = 0; k < q.length; k++) idx[i++] = q[k] + v; v += p.attributes.position.count; if (i > rest) { rest = i + MANY; yield; } } g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

export class Kit {
  constructor() { this.parts = []; }

  // surface: { c colour, r roughness, m metalness, glow 0..1 lit at night, paint 1 = takes the instance colour }
  // `glow` can also be a function of the place (x east, y north, z up), for light that fades along a wall or a mast. It is
  // rounded to steps too small to see: all looks in the city share one table with 8192 places (slim.js). 182 keeps the steps off
  // .0175 and .12, where the shaders decide something
  // hand-made landmarks can also name a finish (see FINISH in site.js) and the way it runs, `run`, in radians from east
  add(geo, s, ...at) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(geo.attributes[k].array), 3)); if (geo.index) g.setIndex(new THREE.BufferAttribute(geo.index.array.slice(), 1)); g.userData = { ...geo.userData }; return this.take(g, s, ...at); }
  // the same for a shape that was made for this alone: it is changed and kept, not copied
  take(g, { c = '#888', r = .6, m = 0, glow = 0, paint = 0, finish = 0, run = 0 } = {}, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, k = col(c), a = new Float32Array(n * 3), b = new Float32Array(n * 4), last = finish ? finish + .05 + ((run / Math.PI % 1 + 1) % 1) * .9 : paint, shine = typeof glow === 'function' ? 0 : +glow || 0;
    for (let i = 0; i < n; i++) { const q = i * 3, o = i * 4; a[q] = k.r; a[q + 1] = k.g; a[q + 2] = k.b; b[o] = r; b[o + 1] = m; b[o + 2] = shine; b[o + 3] = last; }
    if (!g.index) g.setIndex(new THREE.BufferAttribute((n < 65536 ? Uint16Array : Uint32Array).from({ length: n }, (_, i) => i), 1)); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('kit', new THREE.BufferAttribute(b, 4));
    const turned = rx || ry || rz; M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), ONE); const e = M4.elements, d = N3.getNormalMatrix(M4).elements;
    for (let i = 0; i < P.length; i += 3) {
      let q = N[i], s = N[i + 1], t = N[i + 2]; if (turned) { const u = P[i], v = P[i + 1], w = P[i + 2]; P[i] = e[0] * u + e[4] * v + e[8] * w + x; P[i + 1] = e[1] * u + e[5] * v + e[9] * w + y; P[i + 2] = e[2] * u + e[6] * v + e[10] * w + z; const Q = d[0] * q + d[3] * s + d[6] * t, S = d[1] * q + d[4] * s + d[7] * t; t = d[2] * q + d[5] * s + d[8] * t; q = Q; s = S; } else { P[i] += x; P[i + 1] += y; P[i + 2] += z; }
      const l = 1 / (Math.sqrt(q * q + s * s + t * t) || 1); N[i] = q * l; N[i + 1] = s * l; N[i + 2] = t * l;
    }
    if (typeof glow === 'function') for (let i = 0; i < n; i++) b[i * 4 + 2] = Math.round(glow(P[i * 3], -P[i * 3 + 2], P[i * 3 + 1]) * 182) / 182;
    this.parts.push(g); return this;
  }
  box(w, h, d, s, ...at) { return this.take(thin(new THREE.BoxGeometry(w, h, d), w + h + d - Math.min(w, h, d) - Math.max(w, h, d)), s, ...at); }
  cyl(r0, r1, h, n, s, ...at) { return this.take(new THREE.CylinderGeometry(r1, r0, h, n), s, ...at); }
  ball(r, s, x, y, z, n = 10) { return this.take(new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), s, x, y, z); }
  torus(R, r, s, x = 0, y = 0, z = 0, rx = 0, ry = 0, arc = Math.PI * 2, n = 28) { return this.take(new THREE.TorusGeometry(R, r, 8, n, arc), s, x, y, z, rx, ry); }
  tube(pts, r, s, seg = 10, sides = 8) { return this.take(thin(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides), r * 2), s); }
  // open: without the two round ends, for the many whose ends are inside something else
  rod(a, b, r, s, sides = 8, open = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = thin(new THREE.CylinderGeometry(r, r, L, sides, 1, open), r * 2);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(.5);
    return this.take(g, s, m.x, m.y, m.z);
  }
  // skin a list of cross-sections (each an array of [x,y,z]); keep: the rows already run so that the skin looks the right way
  loft(rows, s, { closed = false, caps = false, flat = false, keep = false } = {}) {
    const n = rows[0].length, pos = [], idx = []; for (const r of rows) for (const p of r) pos.push(...p);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - (closed ? 0 : 1); j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
    if (caps) for (const [k, f] of [[0, 1], [rows.length - 1, 0]]) for (let j = 1; j < n - 1; j++) { const o = k * n; idx.push(...(f ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(keep ? idx : orient(pos, idx)); const h = flat ? g.toNonIndexed() : g; h.computeVertexNormals(); return this.take(h, s);
  }
  // one geometry with the largest parts first, so that a distant model can leave out the small ones (see small.js)
  build() { return whole(this.building()); }
  // the same with pauses, for a model that is put together while somebody rides
  *building() {
    yield* ranking(this.parts); const list = []; let seen = 0; for (const p of this.parts) { list.push([sizeOf(p), p]); if ((seen += p.index.count) > MANY / 4) { seen = 0; yield; } } list.sort((a, b) => b[0] - a[0]); yield; const g = yield* join(list.map(([, p]) => p)); this.parts = []; yield* bounds(g);
    let n = 0; const steps = g.userData.steps = [], rods = g.userData.rods = []; for (const [size, p] of list) { if (p.userData.thick < ROD) if (rods.at(-1)?.[1] === n) rods.at(-1)[1] += p.index.count; else rods.push([n, n + p.index.count]); n += p.index.count; if (steps.length && steps.at(-1)[0] <= size * 1.02) steps.at(-1)[1] = n; else steps.push([size, n]); } return g;
  }
}

// Lacquer, glass and chrome mirror the sky and the street: sharp on a car window, a coat of clear lacquer over the paint.
// The limits lie between the numbers that models use: right on one, .6 for instance, every pixel would fall on its own side.
const POLISH = /* glsl */`
#ifdef USE_INSTANCING
#define NEAR_WALL .4
#else
#define NEAR_WALL 5.
#endif
float coat = vKit.z > .0175 && pane_ < .5 ? 0. : max(1. - smoothstep(.08, .30, vKit.x), vKit.w > .5 && vKit.w < 1.5 && vKit.x < .32 ? .85 : 0.), off_ = length(vW - cameraPosition); coat *= 1. - smoothstep(110., 160., off_);
if (coat > .001) {
  vec3 v_ = (vW - cameraPosition) / off_, n_ = N * -sign(dot(v_, N) + 1e-5), r_ = reflect(v_, n_); vec3 F_ = mix(vec3(.045 + .955 * pow(1. - clamp(-dot(v_, n_), 0., 1.), 5.)), max(diffuseColor.rgb, vec3(.35)), (metal_ > .59 ? 1. : metal_) * (1. - pane_ * uNight)) * coat;
  float guess_ = uLevel < .5 || r_.y < -.25 ? 1. : smoothstep(50., 70., off_); vec3 seen_ = guess_ > 0. ? roughMirror(vW, r_, ao, 0.) : vec3(0.); if (guess_ < 1.) seen_ = mix(cityMirror(vW + n_ * NEAR_WALL + vec3(0., .2, 0.), vec3(r_.x, max(r_.y, .01), r_.z), .012 + vKit.x * .10, 14, 0), seen_, guess_);
  if (r_.y < 0.) seen_ = mix(seen_, vec3(.09) * uHorizon * ao, smoothstep(0., -.25, r_.y));       // what lies below: the street
  emi += seen_ * F_; diffuseColor.rgb *= 1. - F_; occS *= 1. - coat;
}`;

// What is special about the colouring of one kind of thing: finish and normal are pieces of its text, and vOwn is what its corners hand on to them.
// Where texts are shared (see `together` in shared.js), all plain things have one, with the pieces of every kind named here before the first is made.
const SPECIAL = new Map(); let shared = null;
export const special = (key, piece) => { SPECIAL.set(key, { n: SPECIAL.size + 1, finish: '', normal: '', ...piece }); };
function pieces({ key, finish, patch: p, indoors, always }) {
  const own = SPECIAL.get(key); if (finish || indoors || always || p?.fPars || p?.fNormal || p?.noCityShadow) return { finish };
  if (together.on) shared ||= [...SPECIAL.values()]; if (!together.on || own && !shared.includes(own)) return { ...own, pars: own ? 'varying vec4 vOwn;' : '' };
  const each = (what) => shared.filter((s) => s[what]).map((s) => `if (uKind == ${s.n}) { ${s[what]} }`).join('\n'); return { finish: each('finish'), normal: each('normal'), pars: 'varying vec4 vOwn;', fPars: `${ALIKE}uniform int uKind;`, uniforms: { uKind: { value: own?.n || 0 } } };
}

export function kitMaterial(opts = {}) {
  const own = pieces(opts), h = {
    key: 'kit' + (opts.key || ''), indoors: opts.indoors, shadowAt: 'vW + vec3(0., 1.2, 0.)',
    vPars: `${opts.slim ? '' : 'attribute vec4 kit;'}\nvarying vec4 vKit; varying vec3 vTone;\n#ifdef USE_INSTANCING\nattribute vec4 tone;\n#endif\n${own.pars || ''}${opts.vPars || ''}`,
    vMain: `vKit = vec4(mod(kit.x, 2.), kit.yzw); vTone = vec3(1.);\n#ifdef USE_INSTANCING\nvTone = mix(vec3(1.), tone.rgb, kit.w);\n#endif\n${own.pars ? 'vOwn = vec4(0.);' : ''}${opts.vMain || ''}`,
    fColor: `diffuseColor.rgb *= vTone; rough_ = mix(vKit.x, min(vKit.x, .28), uWet * step(.5, N.y + .6)); metal_ = vKit.y; float ao = wallOpen(vW + N * 2.5); occ = ambient(ao); occS = mix(.35, 1., ao); float lit_ = 1., pane_ = 0.; ${own.finish || ''} emi = diffuseColor.rgb * vKit.z * lit_ * ${opts.always ? '1.2' : 'smoothstep(.15, .6, uNight + uCover * .0) * 5.'};${POLISH}`,
    vEnd: closer('floor(kit.x * .5)'), fNormal: own.normal, ...opts.patch, uniforms: { ...own.uniforms, ...opts.patch?.uniforms }, fPars: `${own.fPars || ''}${GLASS}${opts.patch?.fPars || `varying vec4 vKit; varying vec3 vTone; ${own.pars || ''}`}`,
  };
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: 0, ...opts.std }), opts.slim ? compact(h) : h);
}
