// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Neon: bent glass tubes that glow after dark, and the raised letters they run on. Knows nothing about any one building.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { U } from '../core/shared.js';

// All tubes of a building in one drawing. runs: [{ p: [[x, y, z], ...], c, r, glow, power, beat, closed, dyed }]: the line of a tube, its colour, radius,
// how far its shine reaches and how bright it is. Every tube is a ribbon that turns to the eye, far cheaper than a round one, and never thinner
// than a pixel. dyed: coloured glass, which keeps its colour by day. beat: ['blink', times per second, start from 0 to 1], ['chase', ...] for lights that run, ['worn', ...] for a tube that flickers now and then.
// Numbers of 2 bytes instead of 4, exact to a thousandth of their size: enough for all but places. By fours, for graphics cards like to read from every
// fourth byte. An older browser that doesn't know such numbers gets the long ones from three.js.
const half = (a, k) => new THREE.Float16BufferAttribute(k === 3 ? Array.from({ length: a.length / 3 * 4 }, (_, i) => i % 4 < 3 ? a[(i >> 2) * 3 + i % 4] : 0) : a, k === 3 ? 4 : k);
const BEAT = { blink: 1, chase: 2, worn: 3 };
export function tubes(s, runs, { reach = 900 } = {}) {
  const m = tubeMesh(runs), { center: c, radius } = m.geometry.boundingSphere; s.extra.push(m);
  s.moving.push((dt, w) => { m.visible = Math.hypot(w.x - c.x, w.y + c.z) < reach + radius; }); if (s.terrain) wetLight(s, runs, reach / 3); return m;
}

// For tubes carried by a moving part, let the part place them and decide when they are visible.
// The usual lift towards the eye keeps light clear of a sign. Use less where one part passes behind another.
export function tubeMesh(runs, { copies = 0, lift = .3, day = .34 } = {}) {
  const pos = [], dir = [], look = [], rib = [], beat = [], index = [], C = new THREE.Color(), sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const { p, c, r = .02, glow = .22, power = 1, beat: b = [null, 0, 0], closed = false, dyed = false } of runs) {
    const l = closed ? [...p, p[0]] : p, n = l.length, d = l.slice(1).map((q, i) => unit(sub(q, l[i]))), k = [BEAT[b[0]] || 0, b[1], b[2], dyed ? 1 : 0]; C.set(c);
    const put = (q, t) => { for (const e of [-1, 1]) { pos.push(q[0], q[2], -q[1]); dir.push(t[0], t[2], -t[1]); look.push(C.r, C.g, C.b, power); rib.push(e, r, glow); beat.push(...k); } return pos.length / 3 - 2; };
    let from = put(l[0], closed && dot(d[0], d.at(-1)) > .5 ? unit(d[0].map((v, i) => v + d.at(-1)[i])) : d[0]);
    for (let i = 1; i < n; i++) { const next = d[i] || (closed ? d[0] : null), soft = next && dot(d[i - 1], next) > .5, to = put(l[i], soft ? unit(d[i - 1].map((v, j) => v + next[j])) : d[i - 1]); index.push(from, from + 1, to + 1, from, to + 1, to); from = soft || !d[i] ? to : put(l[i], d[i]); }      // round a sharp corner two ribbons meet, round a soft one they share an edge
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['dir', dir, 3], ['look', look, 4], ['rib', rib, 3], ['beat', beat, 4]]) g.setAttribute(n, n === 'position' ? new THREE.Float32BufferAttribute(a, k) : half(a, k)); g.setIndex(index); g.computeBoundingSphere(); g.boundingSphere.radius += 1;
  const px = { value: .001 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNight: U.uNight, uTime: U.uTime, uPx: px, uLift: { value: lift }, uDay: { value: day } },
    vertexShader: `attribute vec3 dir, rib; attribute vec4 look, beat; uniform float uPx, uTime, uLift; varying vec4 vC, vR;
      void main(){ vec4 p = vec4(position, 1.); vec3 d = dir;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; d = mat3(instanceMatrix) * d;
        #endif
        p = modelViewMatrix * p; d = normalize(mat3(modelViewMatrix) * d); vec3 n = cross(d, normalize(p.xyz)); float far_ = -p.z * uPx, w = max(rib.z, far_ * 1.5), r = max(rib.y, far_ * .55);
        n /= max(length(n), .05); float t = uTime * beat.y + beat.z, on = beat.x < .5 ? 1. : beat.x < 1.5 ? step(fract(t), .5) : beat.x < 2.5 ? .25 + .75 * step(fract(t), .34) : 1. - .85 * step(.93, fract(sin(floor(t * 9.) * 12.9898) * 43758.5)) * step(.6, sin(t * .7));
        vC = vec4(look.rgb, look.a * on); vR = vec4(rib.x * w, r, w, beat.w); p.xyz += n * rib.x * w; p.xyz *= 1. - min(.04, uLift / max(1., -p.z)); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uNight, uDay; varying vec4 vC, vR;
      void main(){ float t = abs(vR.x), core = 1. - smoothstep(vR.y * .55, vR.y * 1.25, t), h = max(0., 1. - t / vR.z), on = vC.a * smoothstep(.05, .6, uNight); vec3 hot = vC.rgb * 2.6 + .22;
        gl_FragColor = vec4(hot * core * on + vC.rgb * h * h * h * .5 * on + mix(vC.rgb * .12 + uDay, vC.rgb, vR.w) * core * (1. - uNight) * .55, core * mix(.55, 1., min(1., on))); }` });
  const m = copies ? new THREE.InstancedMesh(g, mat, copies) : new THREE.Mesh(g, mat);
  g.addEventListener('dispose', () => mat.dispose());      // each set has its own material, including tubes on a building that comes and goes
  m.renderOrder = 4; m.onBeforeRender = (r, _, cam) => { px.value = 2 / (r.domElement.height * cam.projectionMatrix.elements[5]); }; return m;
}

// The ground around the tubes as a plane, in the axes of three.js: [nx, ny, nz, d]. Streets climb evenly enough for that.
export function groundPlane(runs, level) {
  let n = 0, x = 0, y = 0, z = 0, xx = 0, xy = 0, yy = 0, xz = 0, yz = 0; const spots = runs.flatMap(({ p }) => [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].map(([a, b]) => [p[0][0] + a, p[0][1] + b])), [ox, oy] = spots[0];
  for (const [a, b] of spots) { const h = level(a, b), u = a - ox, v = b - oy; n++; x += u; y += v; z += h; xx += u * u; xy += u * v; yy += v * v; xz += u * h; yz += v * h; }
  xx -= x * x / n; xy -= x * y / n; yy -= y * y / n; xz -= x * z / n; yz -= y * z / n; const det = xx * yy - xy * xy, a = (xz * yy - yz * xy) / det, b = (yz * xx - xz * xy) / det, c = (z - a * x - b * y) / n - a * ox - b * oy, l = Math.hypot(a, b, 1); return [-a / l, 1 / l, b / l, -c / l];
}
// Tubes in pieces of at most `most` metres, each as an upright soft patch: middle, half its height, half its width as a way along the ground, and how much it shines.
export function patches(runs, most = 1.6) {
  const out = []; for (const { p, c, r = .02, power = 1, beat, closed } of runs) {
    let l = [], long = 0; const done = () => { if (long > 0) { const at = (k, f) => f(...l.map((q) => q[k])), lo = [0, 1, 2].map((k) => at(k, Math.min)), hi = [0, 1, 2].map((k) => at(k, Math.max)), way = l.at(-1).map((v, k) => v - l[0][k]), turn = way[0] * way[1] < 0 || l.some((q) => (q[0] - l[0][0]) * (q[1] - l[0][1]) < -1e-6) ? -1 : 1; out.push({ at: lo.map((v, k) => (v + hi[k]) / 2), up: (hi[2] - lo[2]) / 2, side: [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2 * turn], shine: long * r * power, c, beat }); } l = [l.at(-1)]; long = 0; };
    for (const q of closed ? [...p, p[0]] : p) { if (l.length) { long += Math.hypot(...q.map((v, k) => v - l.at(-1)[k])); } l.push(q); if (l.length > 1 && Math.hypot(...[0, 1, 2].map((k) => Math.max(...l.map((a) => a[k])) - Math.min(...l.map((a) => a[k])))) > most) done(); } done();
  } return out;
}
// The shine of the tubes on wet ground. Each patch is drawn where its mirror image appears, below the street, but as deep as the spot on the
// street that mirrors it: so people, cars and walls stand in front of it. The further the light travels, the softer it gets, most of all up and down.
function wetLight(s, runs, reach) {
  const at = [], size = [], look = [], corner = [], beat = [], index = [], C = new THREE.Color(); for (const q of patches(runs)) {
    const n = at.length / 3, [k, a = 0, b = 0] = q.beat || []; C.set(q.c); for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(q.at[0], q.at[2], -q.at[1]); size.push(q.side[0], q.up, -q.side[1]); look.push(C.r, C.g, C.b, q.shine); corner.push(e, f); beat.push(BEAT[k] || 0, a, b); } index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', at, 3], ['size', size, 3], ['look', look, 4], ['corner', corner, 2], ['pulse', beat, 3]]) g.setAttribute(n, n === 'position' ? new THREE.Float32BufferAttribute(a, k) : half(a, k)); g.setIndex(index); g.computeBoundingSphere(); const { center: c, radius } = g.boundingSphere;
  const plane = groundPlane(runs, (x, y) => s.terrain.level(x, y)), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uNight: U.uNight, uWet: U.uWet, uTime: U.uTime, uPlane: { value: new THREE.Vector4(...plane) } },
    vertexShader: `attribute vec3 size, pulse; attribute vec4 look; attribute vec2 corner; uniform vec4 uPlane; uniform float uTime; varying vec4 vC; varying vec2 vE; varying vec3 vP;
      void main(){ vec3 n = uPlane.xyz, p = position - 2. * (dot(n, position) + uPlane.w) * n, v = p - cameraPosition; float far_ = length(v), eye = dot(n, cameraPosition) + uPlane.w - .3, t = eye / max(-dot(n, v), .01), soft = .12 + .035 * (1. - min(t, 1.)) * far_; v /= far_;
        vec3 a = normalize(cross(v, n)), b = cross(a, v), side = size; side.y = 0.; float w = abs(dot(side, a)) + soft, h = size.y + soft * 4.; float q = uTime * pulse.y + pulse.z, on = pulse.x < .5 ? 1. : pulse.x < 1.5 ? step(fract(q), .5) : pulse.x < 2.5 ? .5 : 1.;
        vC = vec4(look.rgb, look.a * on / (w * h)); vE = corner; p += a * corner.x * w + b * corner.y * h; vP = p; v = p - cameraPosition; t = min(eye / max(-dot(n, v), .01), 1.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        vec4 d = projectionMatrix * viewMatrix * vec4(cameraPosition + v * t, 1.); gl_Position.z = d.z / d.w * gl_Position.w; if (eye < 0.) gl_Position = vec4(0., 0., 0., -1.); }`,
    fragmentShader: `uniform vec4 uPlane; uniform float uNight, uWet; varying vec4 vC; varying vec2 vE; varying vec3 vP; float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
      void main(){ vec3 v = vP - cameraPosition; float down = -dot(uPlane.xyz, v); if (down < .02) discard; float t = (dot(uPlane.xyz, cameraPosition) + uPlane.w) / down; vec2 q = (cameraPosition + v * t).xz, e = max(1. - vE * vE, 0.); float grain = .35 + .5 * vnoise(q * 1.7) + .4 * vnoise(q * 9.) * exp(-length(v) * t * .05);
        float F = .04 + .96 * pow(1. - clamp(down / length(v), 0., 1.), 5.); gl_FragColor = vec4(vC.rgb * vC.a * e.x * e.x * e.y * e.y * grain * F * 14. * smoothstep(.05, .6, uNight) * uWet, 1.); }` }));
  m.renderOrder = 3; m.visible = false; s.extra.push(m); s.moving.push((dt, w) => { m.visible = U.uWet.value > .05 && U.uNight.value > .05 && Math.hypot(w.x - c.x, w.y + c.z) < reach + radius; }); return m;
}

// a line with its corners bent round, as glass has to be
export const bent = (p, times = 2) => { for (let k = 0; k < times; k++) p = [p[0], ...p.slice(1).flatMap((b, i) => { const a = p[i], t = (x) => a.map((v, j) => v + (b[j] - v) * x); return [t(.25), t(.75)]; }).slice(1, -1), p.at(-1)]; return p; };

// Bold letters as closed outlines in a box 1 wide and 1 high: { o: outline, h: [holes] }. `plain` ones for signs of about 1940, `slab` ones with feet for the 1920s.
const arc = (x, y, rx, ry, a, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; }), T = .27, S = .13;
export const GLYPHS = {
  plain: {
    A: { o: [[0, 0], [.28, 0], [.345, .19], [.655, .19], [.72, 0], [1, 0], [.66, 1], [.34, 1]], h: [[[.39, .32], [.61, .32], [.5, .68]]] },
    B: { o: [[0, 0], [.55, 0], ...arc(.6, .27, .4, .27, -.5, .3), ...arc(.57, .76, .38, .24, -.3, .5), [0, 1]], h: [[[T, S], ...arc(.56, .28, .17, .15, -.5, .5), [T, .43]], [[T, .57], ...arc(.54, .72, .16, .15, -.5, .5), [T, 1 - S]]] },
    C: { o: [[1, .68], [1, .75], ...arc(.5, .75, .5, .25, 0, 1).slice(1), ...arc(.5, .25, .5, .25, 1, 2), [1, .32], [1 - T, .32], ...arc(.5, .25, .5 - T, .25 - S, 2, 1), ...arc(.5, .75, .5 - T, .25 - S, 1, 0), [1 - T, .68]], h: [] },
    D: { o: [[0, 0], [.5, 0], ...arc(.5, .5, .5, .5, -.5, .5), [0, 1]], h: [[[T, S], [.46, S], ...arc(.46, .5, .54 - T, .5 - S, -.5, .5), [T, 1 - S]]] },
    E: { o: [[0, 0], [1, 0], [1, S], [T, S], [T, .435], [.86, .435], [.86, .565], [T, .565], [T, 1 - S], [1, 1 - S], [1, 1], [0, 1]], h: [] },
    F: { o: [[0, 0], [T, 0], [T, .42], [.84, .42], [.84, .55], [T, .55], [T, 1 - S], [1, 1 - S], [1, 1], [0, 1]], h: [] },
    G: { o: [[1, .66], [1, .75], ...arc(.5, .75, .5, .25, .0, 1).slice(1), ...arc(.5, .25, .5, .25, 1, 2), [1, .54], [.5, .54], [.5, .42], [1 - T, .42], ...arc(.5, .25, .5 - T, .25 - S, 2, 1), ...arc(.5, .75, .5 - T, .25 - S, 1, 0), [1 - T, .66]], h: [] },
    H: { o: [[0, 0], [T, 0], [T, .43], [1 - T, .43], [1 - T, 0], [1, 0], [1, 1], [1 - T, 1], [1 - T, .57], [T, .57], [T, 1], [0, 1]], h: [] },
    I: { o: [[.36, 0], [.64, 0], [.64, 1], [.36, 1]], h: [] },
    K: { o: [[0, 0], [T, 0], [T, .34], [.38, .46], [.69, 0], [1, 0], [.56, .62], [.97, 1], [.66, 1], [T, .6], [T, 1], [0, 1]], h: [] },
    L: { o: [[0, 0], [1, 0], [1, S], [T, S], [T, 1], [0, 1]], h: [] },
    M: { o: [[0, 0], [.22, 0], [.22, .62], [.42, .12], [.58, .12], [.78, .62], [.78, 0], [1, 0], [1, 1], [.77, 1], [.5, .38], [.23, 1], [0, 1]], h: [] },
    N: { o: [[0, 0], [T, 0], [T, .58], [1 - T, 0], [1, 0], [1, 1], [1 - T, 1], [1 - T, .42], [T, 1], [0, 1]], h: [] },
    O: { o: [...arc(.5, .25, .5, .25, 1, 2), ...arc(.5, .75, .5, .25, 0, 1)], h: [[...arc(.5, .25, .5 - T, .25 - S, 1, 2), ...arc(.5, .75, .5 - T, .25 - S, 0, 1)]] },
    P: { o: [[0, 0], [T, 0], [T, .4], [.55, .4], ...arc(.6, .7, .4, .3, -.5, .5), [0, 1]], h: [[[T, .53], ...arc(.58, .7, .4 - T * .9, .17, -.5, .5), [T, 1 - S]]] },
    R: { o: [[0, 0], [T, 0], [T, .4], [.42, .4], [.7, 0], [1, 0], [.71, .42], ...arc(.6, .71, .4, .29, -.38, .5), [0, 1]], h: [[[T, .53], ...arc(.58, .7, .4 - T * .9, .17, -.5, .5), [T, 1 - S]]] },
    S: { o: [[1, .7], [1, .75], ...arc(.5, .75, .5, .25, 0, 1).slice(1), [.03, .64], [.14, .55], [.62, .42], [.72, .34], ...arc(.5, .25, .5 - T, .25 - S, 2, 1), [T, .31], [0, .31], ...arc(.5, .25, .5, .25, 1, 2), [.97, .37], [.86, .46], [.38, .59], [.28, .67], ...arc(.5, .75, .5 - T, .25 - S, 1, 0), [1 - T, .7]], h: [] },
    T: { o: [[.36, 0], [.64, 0], [.64, 1 - S], [1, 1 - S], [1, 1], [0, 1], [0, 1 - S], [.36, 1 - S]], h: [] },
    U: { o: [[0, 1], ...arc(.5, .25, .5, .25, 1, 2), [1, 1], [1 - T, 1], ...arc(.5, .25, .5 - T, .25 - S, 2, 1), [T, 1]], h: [] },
    V: { o: [[0, 1], [.36, 0], [.64, 0], [1, 1], [.72, 1], [.5, .3], [.28, 1]], h: [] },
    X: { o: [[0, 0], [.3, 0], [.5, .33], [.7, 0], [1, 0], [.655, .5], [1, 1], [.7, 1], [.5, .67], [.3, 1], [0, 1], [.345, .5]], h: [] },
    W: { o: [[.2, 0], [.36, 0], [.5, .5], [.64, 0], [.8, 0], [1, 1], [.8, 1], [.71, .42], [.58, .9], [.42, .9], [.29, .42], [.2, 1], [0, 1]], h: [] },
    Y: { o: [[.36, 0], [.64, 0], [.64, .4], [1, 1], [.71, 1], [.5, .6], [.29, 1], [0, 1], [.36, .4]], h: [] },
    '+': { o: [[.4, .22], [.6, .22], [.6, .43], [.9, .43], [.9, .57], [.6, .57], [.6, .78], [.4, .78], [.4, .57], [.1, .57], [.1, .43], [.4, .43]], h: [] },
    '-': { o: [[.15, .43], [.85, .43], [.85, .57], [.15, .57]], h: [] },
    "'": { o: [[.42, .68], [.58, .68], [.64, 1], [.36, 1]], h: [] },
  },
  slab: {
    E: { o: [[0, 0], [1, 0], [1, .3], [.86, .3], [.86, .13], [.34, .13], [.34, .44], [.54, .44], [.54, .35], [.68, .35], [.68, .66], [.54, .66], [.54, .57], [.34, .57], [.34, .87], [.84, .87], [.84, .71], [.98, .71], [.98, 1], [0, 1], [0, .87], [.11, .87], [.11, .13], [0, .13]], h: [] },
    H: { o: [[0, 0], [.42, 0], [.42, .13], [.32, .13], [.32, .43], [.68, .43], [.68, .13], [.58, .13], [.58, 0], [1, 0], [1, .13], [.9, .13], [.9, .87], [1, .87], [1, 1], [.58, 1], [.58, .87], [.68, .87], [.68, .57], [.32, .57], [.32, .87], [.42, .87], [.42, 1], [0, 1], [0, .87], [.1, .87], [.1, .13], [0, .13]], h: [] },
    M: { o: [[0, 0], [.33, 0], [.33, .13], [.24, .13], [.24, .7], [.44, .16], [.56, .16], [.76, .7], [.76, .13], [.67, .13], [.67, 0], [1, 0], [1, .13], [.93, .13], [.93, .87], [1, .87], [1, 1], [.74, 1], [.5, .42], [.26, 1], [0, 1], [0, .87], [.07, .87], [.07, .13], [0, .13]], h: [] },
    O: { o: arc(.5, .5, .5, .5, 0, 2, 24).slice(0, -1), h: [arc(.5, .5, .28, .37, 0, 2, 24).slice(0, -1)] },
    P: { o: [[0, 0], [.46, 0], [.46, .13], [.33, .13], [.33, .39], [.62, .39], ...arc(.62, .695, .38, .305, -.5, .5), [0, 1], [0, .87], [.11, .87], [.11, .13], [0, .13]], h: [[[.33, .52], ...arc(.6, .695, .18, .175, -.5, .5), [.33, .87]]] },
    R: { o: [[0, 0], [.42, 0], [.42, .13], [.33, .13], [.33, .41], [.48, .41], [.72, 0], [1.02, 0], [1.02, .13], [.89, .13], [.72, .42], ...arc(.6, .71, .37, .29, -.33, .5), [0, 1], [0, .87], [.11, .87], [.11, .13], [0, .13]], h: [[[.33, .54], ...arc(.58, .705, .17, .165, -.5, .5), [.33, .87]]] },
    U: { o: [[0, 1], [0, .87], [.1, .87], ...arc(.5, .33, .4, .33, 1, 2), [.9, .87], [1, .87], [1, 1], [.6, 1], [.6, .87], [.69, .87], ...arc(.5, .33, .19, .2, 2, 1), [.31, .87], [.4, .87], [.4, 1]], h: [] },
  },
};
// an outline moved to its inside by d
const inner = (p, d) => p.map((q, i) => { const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], l = Math.hypot(...u) || 1, m = Math.hypot(...v) || 1, x = [-u[1] / l - v[1] / m, u[0] / l + v[0] / m], k = Math.max(.5, 1 + (u[0] * v[0] + u[1] * v[1]) / l / m); return [q[0] + x[0] / k * d, q[1] + x[1] / k * d]; });
const sized = (g, u, z, w, h) => [g.o, ...g.h.map((q) => [...q].reverse())].map((p) => p.map(([x, y]) => [u + x * w, z + y * h]));
// a letter as a box standing on a wall from depth d0 to d1, u and z its lower left corner
export function channel(F, f, g, u, z, w, h, d0, d1, front, side = front) {
  const [o, ...holes] = sized(g, u, z, w, h), V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y)), all = [o, ...holes].flat(); for (const t of THREE.ShapeUtils.triangulateShape(V(o), holes.map(V))) F.tri(...t.map((i) => f(...all[i], d1)), front);
  for (const p of [o, ...holes]) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; F.quad(f(...a, d0), f(...b, d0), f(...b, d1), f(...a, d1), side); }); return F;
}
// the tube that follows the edge of such a letter, `t` inside it; for `tubes`
export const edge = (f, g, u, z, w, h, d, t, look) => sized(g, u, z, w, h).map((p) => ({ p: inner(p, t).map(([x, y]) => f(x, y, d)), closed: true, ...look }));
