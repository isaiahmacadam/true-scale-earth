// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The inside of a large hall that people can walk or ride through, under the real roof of a building from sheds.js. A hall has its own light:
// rows of hanging lamps that burn by day too, windows that let the day in, and soft shadows on the floor round whatever stands on it.
// `H` places it: { x, y (one corner), a (direction of its long side), W long, D wide, z (floor) }, and inside it u runs along, v across.
// Knows nothing about any one city. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { Front, frame, pick } from './front.js';
import { Kit, kitMaterial } from './kit.js';
import { FINISHES } from './site.js';
import { WILD } from './wild.js';
import { slim } from './slim.js';
import { WALLS, doorway, ground } from './sheds.js';

// two surfaces that shine by themselves, in this material only: a lamp, and a window by day
export const BULB = 2, DAY = 3;

// lamps: { u0, du, nu, v: [rows], h (above the floor), warm: colour, power }. The rows have to be the same distance apart.
export function hallMaterial(H, { u0, du, nu, v, h, warm = [1, .80, .56], power = 1 }) {
  const c = Math.cos(H.a), s = Math.sin(H.a), n = (x) => x.toFixed(4), dv = v.length > 1 ? v[1] - v[0] : 9;
  return kitMaterial({ key: `hall${H.x}${H.y}`, slim: true, indoors: true, finish: `${FINISHES}\nocc = .30; occS = .25;`, std: { side: THREE.DoubleSide }, patch: {
    fPars: `${WILD}varying vec4 vKit; varying vec3 vTone; vec3 gRel;
    vec3 hallLight(vec3 p, vec3 n){
      vec2 r = vec2(p.x - ${n(H.x)}, -p.z - ${n(H.y)}), q = vec2(dot(r, vec2(${n(c)}, ${n(s)})), dot(r, vec2(${n(-s)}, ${n(c)}))), cell = vec2(${n(du)}, ${n(dv)}), g = (q - vec2(${n(u0)}, ${n(v[0])})) / cell, i = floor(g); float up = ${n(H.z + h)} - p.y, sum = 0.;
      vec3 m = vec3(dot(vec2(n.x, -n.z), vec2(${n(c)}, ${n(s)})), n.y, dot(vec2(n.x, -n.z), vec2(${n(-s)}, ${n(c)})));
      for (int k = 0; k < 4; k++) { vec2 j = clamp(i + vec2(k & 1, k >> 1), vec2(0.), vec2(${n(nu - 1)}, ${n(v.length - 1)})), d = (j - g) * cell; vec3 to = vec3(d.x, up, d.y); float l2 = dot(to, to) + .6; sum += max(dot(m, to) / sqrt(l2), 0.) * smoothstep(-.4, .5, up) * 11. / l2; }
      return vec3(${warm.map(n)}) * (sum + .17 + .10 * max(-m.y, 0.)); }`,
    fNormal: `normal = normalize(normal + (viewMatrix * vec4(gRel, 0.)).xyz); { vec3 wn = inverseTransformDirection(normal, viewMatrix); float day = 1. - uNight;
      if (vKit.z > 2.5) emi = diffuseColor.rgb * mix(uHorizon * .85, vec3(.012, .016, .026), smoothstep(.2, .8, uNight)); else if (vKit.z > 1.5) emi = diffuseColor.rgb * 3.2; else emi += diffuseColor.rgb * (hallLight(vW, wn) * ${n(power)} * mix(.62, 1., day) + uHorizon * day * (.10 + .08 * wn.y)); }` } });
}
export const hallMesh = (kit, material) => { const m = new THREE.Mesh(slim(kit.build()), material); m.receiveShadow = true; m.castShadow = false; return m; };
export const place = ({ x, y, a }) => { const c = Math.cos(a), s = Math.sin(a); return (u, v, z) => { const p = [x + u * c - v * s, y + u * s + v * c]; if (z !== undefined) p.push(z); return p; }; };

// The floor, a little darker beside everything in `on`: [u0, v0, u1, v1, how high it is]
export function hallFloor(kit, H, on, style, cell = .75) {
  const nu = Math.round(H.W / cell), nv = Math.round(H.D / cell), at = place(H), pos = [], dark = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu * H.W, v = j / nv * H.D, [x, y] = at(u, v); pos.push(x, H.z, -y); let open = 1;
    for (const [a, b, c, d, high] of on) { const e = Math.hypot(Math.max(0, a - u, u - c), Math.max(0, b - v, v - d)); open *= 1 - .55 * Math.exp(-((e / (.35 + high * .3)) ** 2)); } dark.push(Math.max(.22, open));
    if (i < nu && j < nv) { const k = j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); g.userData.panel = true; kit.add(g, style);
  const col = kit.parts.at(-1).attributes.color.array; dark.forEach((k, i) => { for (let e = 0; e < 3; e++) col[i * 3 + e] *= k; });
}

// The inner side of the outer walls of one building of a model file, with bright windows where the outside has panes. F: a Front on the hall's own kit.
export function hallWalls(F, b, k, g, { wall, trim, panes, skip = () => false }) {
  b.w.forEach((w, i) => {
    if (!w[8] || skip(w, i) || Math.hypot(w[2] - w[0], w[3] - w[1]) < 1) return; const f = frame([w[0], w[1]], [w[2], w[3]]), l = f.l, [a, e] = [w[6], w[7]], { n, c, z, top, low, kinds } = ground(w, b.l, g, [k, i]), d = -WALLS;
    kinds.forEach((kind, j) => {
      const u = j * c, m = u + c / 2;
      if (kind === 'open') { F.hole(f, u, z - .3, u + c, top, doorway(u, u + c, z, top), 0, { wall, pane: null, d }); return; }
      if (kind !== 'pane') { F.rect(f, u, z - .3, u + c, top, d, wall); return; }
      const o = [m - c / 2 + .35, z + .8, m + c / 2 - .35, Math.min(top - .3, z + 2.95)]; F.hole(f, u, z - .3, u + c, top, o, -.02, { wall, pane: null, d }).rect(f, ...[o[0], o[1], o[2], o[3]], d + .02, pick(panes, .3, k, i, j)); const x = d - .05; for (let q = 0; q <= 3; q++) { const p = o[0] + (o[2] - o[0]) * q / 3; F.rect(f, p - .035, o[1], p + .035, o[3], x, trim); } for (const h of [o[1], (o[1] + o[3]) / 2, o[3]]) F.rect(f, o[0], h - .035, o[2], h + .035, x - .01, trim);
    });
    F.quad(f(0, top, d), f(l, top, d), f(l, Math.max(top, e), d), f(0, Math.max(top, a), d), wall);
    // a high window under a gable, as the outside has one
    if (b.l.gable && Math.abs(a - e) > 1.5 && l > 3) { const hi = Math.max(a, e) - 1, y = top + .4, up = a > e, p = up ? [[.3, y], [l - .4, y], [l - .4, Math.max(y + .2, low - .5)], [.3, hi]] : [[.4, y], [l - .3, y], [l - .3, hi], [.4, Math.max(y + .2, low - .5)]]; F.quad(...p.map(([u, h]) => f(u, h, d - .03)), panes[0]); for (let q = 0; q <= 3; q++) { const t = q / 3, u = p[0][0] + (p[1][0] - p[0][0]) * t; F.rect(f, u - .04, y, u + .04, p[3][1] + (p[2][1] - p[3][1]) * t, d - .06, trim); } F.rect(f, p[0][0], y - .05, p[1][0], y + .05, d - .06, trim); }
  });
}
// The strips of wall between a low and a high roof, seen from under the high one, with a row of bright windows
export function hallStrips(F, b, list, { wall, trim, panes }) {
  for (const i of list) { const w = b.w[i], f = frame([w[0], w[1]], [w[2], w[3]]), d = -.1, lo = w[4] - .2, hi = w[6], n = Math.round(f.l / 2.4), c = f.l / n; F.rect(f, 0, lo, f.l, hi, d, wall); for (let k = 0; k < n; k++) { F.rect(f, k * c + .2, lo + .45, k * c + c - .2, hi - .35, d - .02, panes[k % panes.length]); for (const u of [k * c + .2, k * c + c / 2, k * c + c - .2]) F.rect(f, u - .03, lo + .45, u + .03, hi - .35, d - .04, trim); } }
}
// the underside of its roof
export const hallRoof = (F, b, style, down = .16) => { for (const f of b.f) F.flat(f.map(([x, y, z]) => [x, y, z - down]), style, false); };

// Something to build with inside the hall: boxes and rods in its own measures, h above the floor. A `bare` one only notes what you bump into
const UP = new THREE.Vector3(0, 1, 0);
export class Fit {
  constructor(H, { bare = false } = {}) { Object.assign(this, { H, bare, kit: new Kit(), at: place(H), on: [], solids: [], lots: {} }); this.F = new Front({ raw: (pos, st) => this.panel(pos, st) }); }
  panel(pos, st) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.userData.panel = true; this.kit.add(g, st); }
  box(u0, v0, h0, u1, v1, h1, st) { if (this.bare) return this; const [x, y] = this.at((u0 + u1) / 2, (v0 + v1) / 2); this.kit.box(Math.abs(u1 - u0), Math.abs(h1 - h0), Math.abs(v1 - v0), st, x, this.H.z + (h0 + h1) / 2, -y, 0, this.H.a, 0); return this; }
  // a shape of three.js, turned by `turn` against the hall
  put(g, st, u, v, h, turn = 0) { const [x, y] = this.at(u, v); this.kit.add(g, st, x, this.H.z + h, -y, 0, this.H.a + turn, 0); return this; }
  drum(u, v, h0, h1, r0, r1, st, n = 12) { if (this.bare) return this; const [x, y] = this.at(u, v); this.kit.cyl(r0, r1, h1 - h0, n, st, x, this.H.z + (h0 + h1) / 2, -y); return this; }
  rod(a, b, r, st, n = 5) { if (this.bare) return this; const p = ([u, v, h]) => { const [x, y] = this.at(u, v); return [x, this.H.z + h, -y]; }; this.kit.rod(p(a), p(b), r, st, n); return this; }
  // One of very many small things, such as an apple: they share one shape and one
  // roughness and take a fraction of the memory. `size` stretches it [along u, up, along v]
  many(name, shape, { c, r = .5, glow = 0 }, u, v, h, size, turn = 0) {
    if (this.bare) return this; const [x, y] = this.at(u, v), l = this.lots[name] ||= { shape: shape(), r, glow, place: [], tone: [] }, k = new THREE.Color(c);
    l.place.push(new THREE.Matrix4().compose(new THREE.Vector3(x, this.H.z + h, -y), new THREE.Quaternion().setFromAxisAngle(UP, this.H.a + turn), new THREE.Vector3(...size))); l.tone.push(k.r, k.g, k.b, 0); return this;
  }
  // those as they are drawn, one draw call for each kind
  crowds(material) {
    return Object.values(this.lots).map(({ shape, r, glow, place: P, tone }) => { const k = new Kit(); k.add(shape, { c: '#fff', r, glow, paint: .99 }); const m = new THREE.InstancedMesh(slim(k.build()), material, P.length); m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(tone), 4)); P.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.receiveShadow = true; return m; });
  }
  // a wall frame between two spots, for flat things and letters
  frame(a, b) { return frame(this.at(...a), this.at(...b)); }
  // what you bump into, and its shadow on the floor
  solid(u0, v0, u1, v1, high) { this.solids.push([[[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => this.at(...p)), this.H.z + high]); this.on.push([u0, v0, u1, v1, high]); return this; }
}
