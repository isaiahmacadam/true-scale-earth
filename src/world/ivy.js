// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// A climber all over a wall, drawn by the graphics card on two thin sheets: overlapping leaves up close, a rough surface from afar.
// It follows the date in the game: young leaves in spring, green in summer, scarlet in the fall from the top down, and from
// November only the net of brown stems. Knows nothing about any one building. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { patch } from '../core/shared.js';

// Boston ivy on a mild coast, days of the year: leaves open, all open; colour begins, is full; leaves begin to drop, all down
const YEAR = { out: [108, 142], turn: [258, 290], fall: [294, 326] };
const ramp = (d, [a, b]) => { const t = Math.min(1, Math.max(0, (d - a) / (b - a))); return t * t * (3 - 2 * t); };
// leaf: share of the leaves on the wall, red: how far the colour has turned, young: how fresh the green is
export const ivyOn = (day) => ({ leaf: ramp(day, YEAR.out) * (1 - ramp(day, YEAR.fall)), red: ramp(day, YEAR.turn), young: 1 - ramp(day, [YEAR.out[0], YEAR.out[1] + 34]) });

const LOOK = /* glsl */`
  vec2 q = vIvy.xy; float shell = step(1.9, vIvy.w), cover = vIvy.w - shell * 2., edge = vIvy.z, px = max(length(dFdx(q)), length(dFdy(q))), far = smoothstep(.06, .24, px), full = uIvy.x, on = 0.; vec3 col = vec3(0.); gLeaf = vec3(0.);
  // how thickly it grows here: thin places and bare ones, runners along the edges
  float grow = cover * 1.35 - .35 + (fbm(q * vec2(.42, .26) + 11.) - .47) * 1.5 * (1.2 - cover * .7) + (vnoise(q * 2.3) - .5) * .35 - (1. - edge) * (.35 + .5 * vnoise(q * 3.1 + 5.)); if (shell > .5) grow += -.38 + (vnoise(q * 1.1 + 40.) - .5) * .5;
  float high = clamp((q.y - uFoot) / 26., 0., 1.), turned = uIvy.y * 1.75 - .5 * (1. - high) - .25 * vnoise(q * .5 + 3.);
  if (shell < .5) {      // the net of stems: strands that wander up the wall, finer ones between them, twigs that lean to both sides
    float net = 0., wood = 0.; for (int k = 0; k < 5; k++) {
      float lean = k < 2 ? 0. : k == 2 ? .15 : k == 3 ? .75 : -.65, c = k == 0 ? .95 : k == 1 ? .30 : k == 2 ? .09 : .15, wide = k == 0 ? .026 : k == 1 ? .012 : .0048; vec2 e = vec2(q.x + lean * q.y, q.y); float i = floor(e.x / c);
      for (int j = -1; j < 2; j++) {
        float n = i + float(j), y = e.y * (k < 2 ? .55 : 1.7), x = (n + .5 + (vnoise(vec2(y, n * 7.3 + float(k) * 31.)) - .5) * 1.7 + (vnoise(vec2(y * 4.3, n * 3.1)) - .5) * .35) * c, long_ = h21(vec2(n, floor(e.y / (k < 2 ? 4.7 : 1.3) + h11(n + float(k) * 9.) * 5.) + float(k) * 17.));
        if (long_ > clamp(grow * 1.15 + .12, 0., .93)) continue; float w = wide * (.55 + .9 * long_) * (k == 0 ? 1.4 - high : 1.), d = abs(e.x - x) / sqrt(1. + lean * lean); net = 1. - (1. - net) * (1. - clamp((w - d) / max(px, .004) + .5, 0., 1.) * min(1., w * 2. / max(px, .004))); }
      if (k == 1) wood = net; }
    col = mix(vec3(.058, .036, .026), vec3(.125, .088, .063), wood * (.4 + .6 * vnoise(q * vec2(40., 6.)))); on = max(net * .95, smoothstep(.1, .7, grow) * (.16 + .34 * vnoise(q * vec2(5., 1.6))) * mix(.35, 1., far));
    float dark = smoothstep(.26, .5, grow) * smoothstep(.15, .8, full); col = mix(col, mix(vec3(.012, .024, .008), vec3(.050, .010, .008), smoothstep(.2, .8, turned)), dark); on = max(on, dark); }      // under the leaves it is dark
  if (full > .01) {
    vec3 mean = vec3(0.); for (int k = 0; k < 3; k++) {      // three layers of leaves, the later ones lie on top
      vec2 cell = vec2(.17, .15) * (1. + float(k) * .12), s = q / cell + float(k) * vec2(.37, .61) + shell * 7.3; s.x += mod(floor(s.y), 2.) * .5; vec2 i = floor(s); float a = h21(i + float(k) * 31.), b = h21(i.yx + 7. + float(k) * 13.), c = h21(i + 71.);
      vec2 l = (fract(s) - .5 - (vec2(b, c) - .5) * .3) * cell / .085; l.y += .25; float turn = (c - .5) * 1.3; l = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * l;
      float r = length(l) * (1. + .22 * cos(atan(l.x, -l.y) * 3.)) * (.86 + .3 * b), leaf = (1. - smoothstep(1. - px * 7., 1. + px * 7., r)) * step(a * .75 + .1, grow) * step(b, full * 1.02 - .01);
      // green, then orange to scarlet and dark red, each leaf on its own day, the top first
      float red = smoothstep(0., .5, turned - .5 * a); vec3 green = mix(mix(vec3(.034, .085, .018), vec3(.105, .20, .040), b * b * .8 + .2 * c), vec3(.20, .32, .06), uIvy.z * .7), fall = mix(mix(vec3(.46, .15, .030), vec3(.42, .045, .020), smoothstep(.02, .32, a)), vec3(.24, .018, .020), smoothstep(.45, .95, a));
      vec3 t = mix(green, fall, red) * (.72 + .5 * c) * (1. + .22 * smoothstep(.07, .0, abs(l.x)) * (1. - far)) * (.66 + .17 * float(k)); mean += mix(vec3(.058, .122, .026), mix(vec3(.42, .06, .022), vec3(.27, .024, .020), vnoise(q * 1.7)), smoothstep(0., .5, turned - .25)) * .30; col = mix(col, t, leaf); on = max(on, leaf); if (leaf > .5) gLeaf = vec3((b - .5) * 1.1, (c - .35) * .9, 0.) * (1. - far); }
    // from afar the leaves run together
    float some = smoothstep(.08, .55, grow) * full * (1. - shell * .5); col = mix(col, mix(col, mean * (.72 + .56 * vnoise(q * 1.9)), some), far * .85); on = mix(on, max(on * .5, some), far * .85); }
  if (on < .03) discard;
  diffuseColor = vec4(col, on); rough_ = .8; float ao = skyOpen(vW); occ = ambient(ao) * mix(.85, 1., shell); occS = .3 * ao;`;

let MAT; const year = { uIvy: { value: new THREE.Vector3(1, 0, 0) }, uFoot: { value: 0 } };
export const material = () => MAT ||= patch(new THREE.MeshStandardMaterial({ roughness: .8, transparent: true, depthWrite: false }), {
  key: 'ivy', uniforms: year, shadowAt: 'vW + N * 1.2', vPars: 'attribute vec4 ivy; varying vec4 vIvy;', vMain: 'vIvy = ivy;', fPars: 'varying vec4 vIvy; uniform vec3 uIvy; uniform float uFoot; vec3 gLeaf;', fColor: LOOK,
  fNormal: 'normal = normalize(normal + (viewMatrix * vec4(normalize(vec3(N.z, 0., -N.x)) * gLeaf.x + vec3(0., gLeaf.y, 0.), 0.)).xyz * .6);',
});

// walls: [{ f, u0, u1, z0, z1, holes: [[u0, z0, u1, z1]], cover(u, z), d, bare }], f as in front.js. The climber leaves the holes free and thins
// out towards them; `bare` names the outer sides, of 'left right top bottom', where it does so too. cover is 0 for none to 1 for all over.
export function ivy(s, walls, { foot = 0, close = 140 } = {}) {
  const pos = [], nor = [], data = [], idx = [[], []];
  for (const { f, u0, u1, z0, z1, holes = [], cover, d = .07, bare = '' } of walls) {
    const M = .2, lines = (k, a, b, on) => [...new Set([a, b, ...(on[0] ? [a + M] : []), ...(on[1] ? [b - M] : []), ...holes.flatMap((h) => [h[k] - M, h[k], h[k + 2], h[k + 2] + M])].filter((v) => v >= a && v <= b).map((v) => Math.round(v * 1e3) / 1e3))].sort((x, y) => x - y).filter((v, i, l) => !i || v - l[i - 1] > .004);
    const U = lines(0, u0, u1, ['left', 'right'].map((k) => bare.includes(k))), Z = lines(1, z0, z1, ['bottom', 'top'].map((k) => bare.includes(k))), g = f(u0, z0, 0), h = f(u0, z0, 1), n = [h[0] - g[0], 0, g[1] - h[1]];
    const inner = (u, z) => holes.some((q) => u > q[0] + .002 && u < q[2] - .002 && z > q[1] + .002 && z < q[3] - .002), rim = (u, z) => holes.some((q) => u > q[0] - .005 && u < q[2] + .005 && z > q[1] - .005 && z < q[3] + .005) || bare.includes('left') && u < u0 + .005 || bare.includes('right') && u > u1 - .005 || bare.includes('bottom') && z < z0 + .005 || bare.includes('top') && z > z1 - .005;
    for (const shell of [0, 1]) {
      const at = pos.length / 3; for (const z of Z) for (const u of U) { const p = f(u, z, d + shell * .09); pos.push(p[0], p[2], -p[1]); nor.push(...n); data.push(u, z, rim(u, z) ? 0 : 1, Math.min(1.5, cover(u, z)) + shell * 2); }
      for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < U.length - 1; i++) { const u = (U[i] + U[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; if (inner(u, z) || cover(u, z) < .02) continue; const a = at + j * U.length + i, b = a + U.length; idx[shell].push(a, a + 1, b + 1, a, b + 1, b); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(nor, (v) => Math.round(v * 127)), 3, true)); g.setAttribute('ivy', new THREE.Float32BufferAttribute(data, 4)); g.setIndex([...idx[0], ...idx[1]]); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material()), c = g.boundingSphere, all = g.index.count; m.receiveShadow = true; m.userData.ivy = true;
  s.moving.push((dt, w) => { if (w.day !== undefined) { const t = ivyOn(w.day); year.uIvy.value.set(t.leaf, t.red, t.young); } year.uFoot.value = foot; if (w.x !== undefined) g.setDrawRange(0, Math.hypot(w.x - c.center.x, w.y + c.center.z) < close + c.radius ? all : idx[0].length); }); s.extra.push(m); return m;
}
