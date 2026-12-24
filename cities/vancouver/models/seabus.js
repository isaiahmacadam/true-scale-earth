// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The SeaBus: two passenger ferries that cross the harbour all day, their floating terminal, and the covered walkway that leads
// to it from Waterfront Station over the rail yard. 3D made with: Claude Opus 5.6
// Measured in the federal laser scan (2016): every roof of the terminal and of the walkway, and the two berths (16.8 m wide).
// Outlines and the route: OpenStreetMap, 2026-12. Published: catamarans that go either way without turning, 11.5 knots, 3.24 km in
// 10 to 12 minutes, one every 15 minutes (Wikipedia, "SeaBus", read 2026-12-23). From a photo of 2026: the walkway's brown steel
// lattice, its white round columns and the grey stair block. Estimated: the ferry's size (34 by 12.4 m, from the berth), its cabin
// and the inside of the terminal. The boat is our own design with no operator's marks. The terminal on the other shore isn't built.
import * as THREE from 'three';
import { Crossing } from '../../../src/life/ferry.js';
import { Kit } from '../../../src/world/kit.js';
import { swell } from '../../../src/world/swell.js';
import { FINISH } from '../../../src/world/site.js';
import { M, box, every, flight, frame, ground, mix, ring } from '../../../src/world/station.js';

const { clear, concrete, dark, floor, glow, light, steel, under } = M;
const white = { c: '#e9ecec', r: .35, m: .05 }, navy = { c: '#1d4569', r: .4 }, yellow = { c: '#e0a92f', r: .45 }, hull = { c: '#2a4a63', r: .5 }, rubber = { c: '#1a1c1e', r: .95 }, pane = { c: '#1a2329', r: .08, m: .3, glow: .55 }, deck = { c: '#8d9396', r: .8 }, metal = { c: '#8f979b', r: .55, m: .25, finish: FINISH.ribs }, brown = { c: '#5e3a30', r: .6, m: .15 }, slate = { c: '#767c80', r: .7, finish: FINISH.panels }, wet = { c: '#6d6a63', r: .95, finish: FINISH.concrete };
const SEA = .35, T = frame([830, 242], [0, 0, 41.1, 21.2]), WALK = frame([692.2, 158.4], [692.2, 158.4, 781.6, 222.9]), LONG = 110.2, BERTHS = [-13.9, 20.75];

export const at = { x: 830, y: 240, radius: 130 };

export function build(s) { terminal(s); walkway(s); ferries(s); }

// Three arms on one pontoon with two berths between them, under roofs that rise towards the boats
function terminal(s) {
  const f = T, top = .95, at = (l) => l.map(([S, t, z]) => f(S, t, z)), plate = (l, th = .28) => s.slab(at(l), th, { top: metal, edge: steel, under });
  // [from, to along the arm, then across it: low side, high side, and their heights]
  for (const [a, b, t0, t1, z0, z1] of [[10, 49.4, -31.8, -17.3, 5.35, 7.75], [10, 59.5, 2.5, -9.9, 5.3, 7.75], [10, 59.5, 2.5, 18.4, 5.3, 7.85], [10, 48.8, 39, 26.1, 5.35, 7.6]]) {
    const cut = 5; plate([[a, t0, z0], [b, t0, z0], [b, mix(t0, t1, .55), mix(z0, z1, .55)], [b - cut, t1, z1], [a, t1, z1]]);
    for (const S of every(a + 3, b - 5, 6)) { const t = mix(t0, t1, .52), z = mix(z0, z1, .52); s.rod(f(S, t, top - .1), f(S, t, z - .4), .16, steel, 8); s.solid(ring(f, S - .2, S + .2, t - .2, t + .2), 4); s.rod(f(S, t0 + (t1 - t0) * .04, z0 - .36), f(S, t1 - (t1 - t0) * .04, z1 - .36), .11, steel, 5); }
    const m = mix(t0, t1, .3); box(s, f, a + 2, b - 6, m - .07, m + .07, mix(z0, z1, .3) - .5, mix(z0, z1, .3) - .4, glow);
  }
  // the hall across the head of the berths, one wide gable with a beam towards the water
  plate([[-6, -33, 5.35], [10.2, -33, 5.35], [10.2, 3, 7.7], [-6, 3, 7.7]]); plate([[-6, 3, 7.7], [10.2, 3, 7.7], [10.2, 39.4, 5.4], [-6, 39.4, 5.4]]); for (const t of BERTHS) box(s, f, 9.9, 16.6, t - 8.6, t + 8.6, 7.8, 8.25, light);
  const wall = (a, b, z) => { s.curtain(f(...a, top - .1), f(...b, top - .1), f(...a, z(a)), f(...b, z(b)), { bay: 2.8, row: 2.4, glass: clear, frame: steel }); s.solid([f(...a, 0), f(...b, 0)], 5, false); }, gable = ([, t]) => 7.35 - Math.abs(t - 3) * .0645;
  wall([-5.2, 38.4], [-5.2, 9.2], gable); wall([-5.2, -2.4], [-5.2, -32], gable); wall([-5.2, -32], [46, -32], () => 5); wall([45, 38.8], [-5.2, 38.8], () => 5);
  for (const t of BERTHS) wall([13.4, t + 8.4], [13.4, t - 8.4], ([, q]) => gable([0, q]) + .3); for (const t of [-24, -4, 12, 30.4]) for (const S of [18, 24, 30, 36, 42]) box(s, f, S - .8, S + .8, t - .05, t + .05, top, top + 1.1, steel);
  const [x, y] = f(0, 3, 0); s.lamp?.(x, y, top, 5, { reach: 22 }); for (const S of [24, 42]) for (const t of [-27, 4, 33]) { const [p, q] = f(S, t, 0); s.lamp?.(p, q, top, 4, { reach: 13 }); }
  // from the walkway down to the pontoon: a block on the shore with stairs, then a sloping passage
  const g = ground(s, f, -50, 4) - .4; s.prism(ring(f, -55, -45, .4, 9.6), g, 14.9, slate, { solid: true, top: metal }); box(s, f, -45, -40, -.6, 8.8, g, 14.6, slate); s.solid(ring(f, -45, -40, -.6, 8.8), 14.6);
  s.slab(at([[-40, -.4, 14.6], [-29, -.4, 7.4], [-29, 8.4, 7.4], [-40, 8.4, 14.6]]), .3, { top: metal, edge: steel, under }); s.slab(at([[-29, -2.6, 7.35], [-22.6, -2.6, 7.35], [-22.6, 8.6, 7.35], [-29, 8.6, 7.35]]), .3, { top: metal, edge: steel, under }); s.slab(at([[-22.6, -2.4, 5.75], [-5.9, -2.4, 5.75], [-5.9, 9.4, 5.75], [-22.6, 9.4, 5.75]]), .3, { top: metal, edge: steel, under });
  const roof = (S) => mix(14.4, 7.2, (S + 40) / 11), low = (S) => mix(g, top - .3, (S + 40) / 11), side = (t, a, b, z0, z1) => { s.panel(f(a, t, z0(a)), f(b, t, z0(b)), f(b, t, z1(b)), f(a, t, z1(a)), slate); s.panel(f(b, t, z0(b)), f(a, t, z0(a)), f(a, t, z1(a)), f(b, t, z1(b)), slate); };
  side(8.2, -40, -29, low, roof); s.solid([f(-40, 8.2, 0), f(-29, 8.2, 0)], 7, false); const lintel = () => g + 3.3; side(-.2, -31, -29, low, roof); side(-.2, -40, -31, lintel, roof); s.solid([f(-31, -.2, 0), f(-29, -.2, 0)], 7, false); box(s, f, -40, -31, -.3, -.1, g + 3.2, g + 3.7, light);
  // the way in at street level: a ramp from the shore, which is higher on one side, down to the pontoon
  const shore = (S) => [-1.95, 8.15].map((t) => { const [x, y] = f(S, t, 0); return s.terrain.ground(x, y) + .25; }); let a = shore(-24);
  for (const [S0, S1, b] of [[-24, -18.5, shore(-18.5)], [-18.5, -7, [top + .06, top + .06]]]) {
    const A = a, z = (S, t) => mix(mix(...A, (t + 1.95) / 10.1), mix(...b, (t + 1.95) / 10.1), (S - S0) / (S1 - S0)), n = Math.round((S1 - S0) / .9), d = (S1 - S0) / n; a = b;
    s.slab([[S0, -1.95], [S1, -1.95], [S1, 8.15], [S0, 8.15]].map(([S, t]) => f(S, t, z(S, t))), .3, { top: floor, edge: steel }); for (let i = 0; i < n; i++) for (const t of [-1.95, .57, 3.1, 5.62]) s.floor(ring(f, S0 + i * d, S0 + i * d + d, t, t + 2.525), z(S0 + i * d + d / 2, t + 1.26));
  }
  for (const [t, u] of [[-2.2, -2.2], [8.9, 8.9]]) { s.curtain(f(-29, t, top - .3), f(-5.9, u, top - .3), f(-29, t, 5.5), f(-5.9, u, 5.5), { bay: 3, row: 2, glass: clear, frame: steel }); s.solid([f(-29, t, 0), f(-5.9, u, 0)], 5.5, false); } s.panel(f(-22.6, -2.4, 5.7), f(-22.6, 8.6, 5.7), f(-22.6, 8.6, 7.2), f(-22.6, -2.4, 7.2), slate);
}

// A closed bridge of brown steel lattice with a band of windows, on pairs of white columns
function walkway(s) {
  const f = WALK, w = 2.45, roof = (S) => mix(17.15, 14.85, S / LONG), foot = (S) => roof(S) - 3.7, n = 36;
  s.slab([[0, -w - .2, roof(0)], [LONG, -w - .2, roof(LONG)], [LONG, w + .2, roof(LONG)], [0, w + .2, roof(0)]].map((q) => f(...q)), .3, { top: metal, edge: brown, under }); s.slab([[0, -w, foot(0)], [LONG, -w, foot(LONG)], [LONG, w, foot(LONG)], [0, w, foot(0)]].map((q) => f(...q)), .45, { top: floor, edge: brown, under: brown });
  for (const e of [-1, 1]) {
    const t = e * w, q = (S, z) => f(S, t, z), pn = (a, b, m, target) => { for (const [A, B] of [[0, LONG], [LONG, 0]]) { if (target && A) continue; s.panel(q(A, a(A)), q(B, a(B)), q(B, b(B)), q(A, b(A)), m, target); } }; pn(foot, (S) => foot(S) + .95, brown); pn((S) => foot(S) + .95, (S) => roof(S) - .55, clear, s.glass); pn((S) => roof(S) - .55, (S) => roof(S) - .3, brown);
    for (let i = 0; i < n; i++) { const a = i / n * LONG, b = (i + 1) / n * LONG, m = (a + b) / 2, o = e * (w + .08); s.rod(f(a, o, foot(a) - .2), f(m, o, roof(m) - .4), .075, brown, 4); s.rod(f(m, o, roof(m) - .4), f(b, o, foot(b) - .2), .075, brown, 4); } s.rod(f(0, e * (w + .08), foot(0) + .95), f(LONG, e * (w + .08), foot(LONG) + .95), .06, brown, 4);
  }
  for (const S of [19, 47, 74, 97]) for (const t of [-1.7, 1.7]) { const g = ground(s, f, S, t) - .4, [x, y] = f(S, t, 0); s.rod([x, y, g], [x, y, foot(S) - .9], .42, white, 12); s.solid(ring(f, S - .4, S + .4, t - .4, t + .4), foot(S)); if (t > 0) box(s, f, S - .5, S + .5, -w, w, foot(S) - 1.1, foot(S) - .45, light); } s.slab([[1, -.45], [LONG - 1, -.45], [LONG - 1, .45], [1, .45]].map(([S, t]) => f(S, t, roof(S) - .62)), .08, { top: glow, edge: glow, under: glow });
}

// a ferry with two hulls, the same at both ends; x runs along it, y up from the water
function boat() {
  const k = new Kit(), rows = [[-17, .15], [-15.4, .8], [-12.4, 1.45], [-6, 1.6], [6, 1.6], [12.4, 1.45], [15.4, .8], [17, .15]]; for (const z of [-4.4, 4.4]) for (const e of [1, -1]) k.loft(rows.map(([x, w]) => [[x, -1.3, z + e * w * .25], [x, -.2, z + e * w * .85], [x, 1.35, z + e * w]]), hull);
  // the plan of the deck: half widths along the boat, and the cabin above it in bands [height, moved in by]
  const plan = [[-16.6, 3.6], [-15.4, 5.3], [-13.2, 6.1], [-8, 6.2], [8, 6.2], [13.2, 6.1], [15.4, 5.3], [16.6, 3.6]], band = (y0, i0, y1, i1, m) => { for (const e of [1, -1]) k.loft(plan.map(([x, w]) => [[x * (1 - i0 * .05), y0, e * (w - i0)], [x * (1 - i1 * .05), y1, e * (w - i1)]]), m); for (const e of [1, -1]) { const [x, w] = plan.at(-1); k.loft([[[e * x * (1 - i0 * .05), y0, -(w - i0)], [e * x * (1 - i1 * .05), y1, -(w - i1)]], [[e * x * (1 - i0 * .05), y0, w - i0], [e * x * (1 - i1 * .05), y1, w - i1]]], m); } }, lid = (y, i, m) => k.loft(plan.map(([x, w]) => [[x * (1 - i * .05), y, -(w - i)], [x * (1 - i * .05), y, w - i]]), m);
  lid(1.2, .1, rubber); band(1.2, .1, 1.2, -.12, rubber); band(1.2, -.12, 1.75, -.12, rubber); lid(1.75, -.12, deck); band(1.75, .25, 2.55, .25, white); band(2.52, .16, 2.68, .16, yellow); band(2.67, .25, 3.72, .32, pane); band(3.72, .3, 4.5, .42, white); band(3.9, .2, 4.2, .23, navy); lid(4.5, .42, white);
  for (const e of [1, -1]) { for (const x of [-10.4, -6.2, -2.1, 2.1, 6.2, 10.4]) { k.box(1.7, 1.98, .06, navy, x, 2.76, e * 5.93); k.box(1.3, 1.2, .06, pane, x, 2.95, e * 5.97); } for (let x = -12.4; x < 12.6; x += 2.06) k.box(.1, 1.08, .05, white, x, 3.2, e * 5.93); for (const z of [-2.4, 0, 2.4]) k.box(.05, 1.0, .1, white, e * 16.42, 3.2, z); k.box(.06, .22, .5, { c: '#f4f6ff', r: .2, glow: 1 }, e * 16.45, 2.2, 0); }
  // the bridge in the middle, with windows all round, and what stands on the roof
  k.box(6.4, .75, 5, white, 0, 4.85, 0); k.box(6.1, 1.1, 4.7, pane, 0, 5.75, 0); for (const x of [-3.1, -1.05, 1.05, 3.1]) for (const z of [-2.4, 2.4]) k.box(.12, 1.12, .12, white, x, 5.75, z); k.box(7, .2, 5.6, white, 0, 6.38, 0); k.cyl(.07, .1, 2.6, 8, white, 0, 7.7, 0); k.box(.2, .14, 1.7, white, .3, 7.5, 0); k.ball(.1, { c: '#ffffff', r: .2, glow: 1 }, 0, 9.05, 0, 8);
  for (const e of [1, -1]) { k.box(3.4, .7, 2.6, deck, e * 8.6, 4.82, 0); k.box(1.1, .9, 1.1, white, e * 12, 4.9, 1.4); for (const z of [-4.4, 4.4]) k.box(9, .05, .05, white, e * 8.5, 5.4, z); for (const z of [-4.4, 4.4]) for (const x of [4, 7, 10, 13]) k.box(.05, .9, .05, white, e * x, 4.95, z); k.box(.1, .16, .1, { c: e > 0 ? '#2ee07a' : '#ff3b30', r: .2, glow: 1 }, 0, 6.6, e * 2.8); } return k.build();
}
// the white water the ferries leave behind: two trails each that widen and fade, laid on the waves, all in one mesh
function trails(boats) {
  const n = 26, g = new THREE.BufferGeometry(), pos = new Float32Array(boats * n * 6), uv = new Float32Array(boats * n * 6), idx = []; for (let b = 0; b < boats; b++) for (let i = 0; i < n; i++) { const o = (b * n + i) * 2; uv.set([i / (n - 1), 0, 0, i / (n - 1), 1, 0], o * 3); if (i) idx.push(o - 2, o - 1, o, o, o - 1, o + 1); } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('trail', new THREE.BufferAttribute(uv, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -400, uniforms: { uC: { value: new THREE.Color() } }, vertexShader: 'attribute vec3 trail; varying vec3 vU; varying vec2 vP; void main(){ vU = trail; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 uC; varying vec3 vU; varying vec2 vP; float h(vec2 p){ return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); } float s(vec2 p){ vec2 f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(p), h(p + vec2(1., 0.)), f.x), mix(h(p + vec2(0., 1.)), h(p + 1.), f.x), f.y); } void main(){ float a = abs(vU.y - .5) * 2., n = s(vP * .9) * .6 + s(vP * 2.7) * .4, two = max(smoothstep(.1, .6, a) * (1. - smoothstep(.75, 1., a)), .8 * (1. - smoothstep(.0, .45, vU.x)) * (1. - smoothstep(.3, .9, a))), k = two * smoothstep(.12, .62, n + .3 * (1. - vU.x)) * (1. - vU.x) * smoothstep(0., .04, vU.x) * vU.z; if (k < .01) discard; gl_FragColor = vec4(uC, min(k * 1.3, .9)); }' }));
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false; return { m, lay(list, night) {
    m.visible = list.some((o) => Math.abs(o.v) > .6); if (!m.visible) return; m.material.uniforms.uC.value.setScalar(mix(.88, .08, night)); list.forEach((o, b) => { const v = Math.abs(o.v), k = v > .6 ? Math.min(1, v / 5) : 0, e = o.v < 0 ? -1 : 1, c = Math.cos(o.a) * e, q = Math.sin(o.a) * e; for (let i = 0; i < n; i++) { const d = 12 - i / (n - 1) * 95 * Math.min(1, v / 5), w = 5.6 + Math.max(0, 12 - d) * .07; for (const [j, z] of [[0, -w], [1, w]]) { const x = o.x + c * d - q * z, y = o.y + q * d + c * z, at = ((b * n + i) * 2 + j) * 3; pos.set([x, SEA + swell(x, y) + .2, -y], at); uv[at + 2] = k; } } }); g.attributes.position.needsUpdate = g.attributes.trail.needsUpdate = true;
  } };
}

function ferries(s) {
  const geo = boat(), line = (b) => { const [x0, y0] = T(32.3, BERTHS[b], 0), [x1, y1] = T(82, BERTHS[b], 0), [x2, y2] = T(150, BERTHS[b] * .6, 0); return [[x0, y0], [x1, y1], [x2, y2], [1085, 389 + b * 40], [1316, 561 + b * 40], [1685, 971 + b * 40], [2048, 1410 + b * 30], [2590, 2540 + b * 20], [2660, 2690 + b * 20]]; };
  const boats = [0, 1].map((b) => new Crossing({ line: line(b), top: 5.92, every: 900, from: 6, to: 1 })); s.instances(geo, [0, 1].map(() => ({ x: 0, y: 0, z: -90 }))); const m = s.extra.at(-1), wake = trails(2), M4 = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YZX'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), o = [{}, {}], voices = [null, null]; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = false; s.extra.push(wake.m);
  s.moving.push((dt, w) => {
    boats.forEach((c, b) => {
      const q = c.place(b, c.tick(dt, w.hour), o[b]), a = Math.cos(q.a), n = Math.sin(q.a), h = (d, e) => swell(q.x + a * d - n * e, q.y + n * d + a * e), z = (h(12, 0) + h(-12, 0) + h(0, 5) + h(0, -5)) / 4; E.set((h(0, 5) - h(0, -5)) / 30, q.a, (h(12, 0) - h(-12, 0)) / 60); P.set(q.x, SEA + z * .5, -q.y); m.setMatrixAt(b, M4.compose(P, Q.setFromEuler(E), one));
      const far = Math.hypot(w.x - q.x, w.y - q.y); if (far < 700 && !voices[b]) voices[b] = w.sound?.voice?.('seabus', { x: q.x, y: q.y, z: 2 }) ?? null; if (far > 760 && voices[b]) { voices[b].stop?.(); voices[b] = null; } voices[b]?.set?.(q.x, q.y, 2, { gain: .35 + .65 * Math.min(1, Math.abs(q.v) / 6), rate: .7 + .3 * Math.min(1, Math.abs(q.v) / 6) });
    }); m.visible = o.some((q) => Math.hypot(w.x - q.x, w.y - q.y) < 1800); wake.lay(o, w.night ?? 0); wake.m.visible &&= m.visible; m.instanceMatrix.needsUpdate = true;
  });
}
