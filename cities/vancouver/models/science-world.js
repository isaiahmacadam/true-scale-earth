// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Science World: the silver ball in its cage of white tubes, the red drum it stands on, the masts and their stays, the east
// wing with its coloured panels, the glass entrance with its canopy, and the piles under the deck. Sizes and places are
// read from the federal LiDAR (2016), finishes from photos (2011 to 2024). The solar ornament and the sponsor's
// lettering are left out. Guessed: the rooms and doors behind the glass, the doors' places, where the garden beds stand.
// South deck return: the rim below and the ends of the white rail and stone edge in the city map.
// The turn, posts and rails between them are estimates. 3D made with: GPT Astra 6.3
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { U } from '../../../src/core/shared.js';
import { Show } from '../../../src/world/show.js';
import { Front, frame as wallOf, rnd } from '../../../src/world/front.js';
import { glassFront, room } from '../../../src/world/lobby.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';
import { visited } from '../../../src/world/later.js';
import lights from '../lights.json' with { type: 'json' };

const C = [1242.6, -1251.2], DECK = 3.75, DRUM = 14.6, BALL = 29.1, R = 21;         // middle, heights above the datum, middle and radius of the ball
const red = { c: '#b3202a', r: .55, finish: FINISH.ribs }, plain = { c: '#b3202a', r: .5 }, grey = { c: '#aab0b8', r: .5, m: .1, finish: FINISH.panels }, frame = { c: '#a3a9ae', r: .5 }, roof = { c: '#b9bbb8', r: .9 }, white = { c: '#e6e9ea', r: .35 }, tube = { c: '#dfe4e6', r: .3, m: .2 };
const pane = { c: '#2c4247', r: .07, m: .45, glow: .3 }, green = { c: '#7fa9a0' }, bar = { c: '#8d9599', r: .4, m: .4 }, dark = { c: '#14181b', r: .35, m: .3 }, black = { c: '#0e1012', r: 1 }, mirror = { c: '#d9dbda', r: .24, m: .62, glow: .006 }, smoke = { c: '#39474e', r: .06, m: .75, glow: .10 }, light = { c: '#eef4ff', r: .3, glow: .015 };
const concrete = { c: '#a39f96', r: .9, finish: FINISH.concrete }, pile = { c: '#5d5a50', r: .95 }, steel = { c: '#7c868c', r: .4, m: .5 }, clear = { c: '#9cc4bd' };
const PAINT = ['#c32a35', '#d9482f', '#b9c23a', '#3f74b5', '#d6c235', '#b3202a'], TAU = Math.PI * 2;
const h = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const on = (deg, r, z) => [C[0] + Math.cos(deg / 180 * Math.PI) * r, C[1] + Math.sin(deg / 180 * Math.PI) * r, z];

export const at = { x: C[0], y: C[1], radius: 75 };

export function build(s) { ball(s); drum(s); masts(s); const F = new Front(s); wing(s, F); entrance(s, F); F.done(); piles(s); flags(s); visited(s, [1318, -1232], 200, [garden]); }

// A globe of triangles with one corner at the top, f steps along each edge
function globe(f, r) {
  const g = new THREE.IcosahedronGeometry(1, f - 1), up = new THREE.Vector3(0, 1, 0), first = new THREE.Vector3(-1, (1 + Math.sqrt(5)) / 2, 0).normalize(); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(first, up)); const p = g.attributes.position, tri = [];
  for (let i = 0; i < p.count; i += 3) tri.push([0, 1, 2].map((k) => { const v = new THREE.Vector3().fromBufferAttribute(p, i + k).normalize().multiplyScalar(r); return [C[0] + v.x, C[1] - v.z, BALL + v.y]; })); return tri;
}
const key = (a) => a.map((v) => v.toFixed(2)).join();

function ball(s) {
  // mirror panels inside; around the middle they end in points, with dark glass between and below
  const shiny = []; for (const t of globe(4, R - 1.5)) {
    const m = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3), low = Math.min(...t.map((q) => q[2])), high = Math.max(...t.map((q) => q[2])); if (high < DRUM + 1) continue;
    const row = m[2] - BALL, points = t.filter((q) => q[2] < (low + high) / 2).length === 1; const p = t.flatMap(([x, y, z]) => [x, z, -y]), bright = row > .4 || row > -5.4 && points; s.raw(p, bright ? mirror : smoke); if (bright) shiny.push(...p);
  }
  // the cage: every edge a white tube, a small lamp at every joint, and short struts to the panels
  const seen = new Set(), joints = new Map(); for (const t of globe(8, R)) for (let k = 0; k < 3; k++) {
    const a = t[k], b = t[(k + 1) % 3]; if (a[2] < DRUM + .6 || b[2] < DRUM + .6) continue; joints.set(key(a), a); const e = [key(a), key(b)].sort().join('|'); if (seen.has(e)) continue; seen.add(e); s.rod(a, b, .062, tube, 4);
  }
  // since 2023 there are 651 lights that change colour, some of them turned inwards to the mirrors; which colours and how fast: lights.json
  const show = new Show(lights['Science World'], 'Science World').mirrored(...C, R, DRUM, .18), uC = { value: show.now }; s.sparks([...joints.values()], { c: show.now, size: 1.5 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(shiny, 3)); g.computeVertexNormals();
  const shimmer = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { uNight: U.uNight, uC }, vertexShader: 'varying vec3 vN, vP; void main(){ vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform float uNight; uniform vec3 uC; varying vec3 vN, vP; void main(){ float k = abs(dot(normalize(vP - cameraPosition), normalize(vN))); gl_FragColor = vec4(uC * uNight * (.09 + .3 * k * k * k), 1.); }' })); shimmer.renderOrder = 4; s.extra.push(shimmer);
  s.moving.push(() => { shimmer.visible = U.uNight.value > .02; show.update(U.uTime.value); });
  const inner = new Map(); for (const t of globe(4, R - 1.5)) for (const q of t) if (q[2] > DRUM + 1) inner.set(key(q), q);
  for (const q of inner.values()) for (const j of joints.values()) { const d = Math.hypot(q[0] - j[0], q[1] - j[1], q[2] - j[2]); if (d > 1.7 && d < 3.6) s.rod(q, j, .035, tube, 3); }
  s.instances(lamp(), [...joints.values()].map(([x, y, z]) => ({ x, y, z })));
  s.kit.cyl(18.6, 20.4, 3.6, 48, plain, C[0], DRUM + 1.8, -C[1]); s.kit.cyl(20.9, 20.9, .5, 48, white, C[0], DRUM + 3.6, -C[1]);              // the red collar the ball sits in
}
const lamp = () => { const g = new THREE.IcosahedronGeometry(.17, 0), n = g.attributes.position.count, k = new Float32Array(n * 4), c = new Float32Array(n * 3).fill(.9); for (let i = 0; i < n; i++) k.set([.3, .1, 1, 0], i * 4); g.setIndex([...Array(n).keys()]); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('kit', new THREE.BufferAttribute(k, 4)); return g; };

function drum(s) {
  const r = 33.2, ring = (rad, n = 60, a0 = 0, a1 = 360) => Array.from({ length: n + (a1 - a0 < 360 ? 1 : 0) }, (_, i) => { const p = on(a0 + (a1 - a0) * i / n, rad, 0); return [p[0], p[1]]; });
  s.prism(ring(r), DECK - .3, DRUM - .2, red, { top: roof }); s.solid(ring(r + .5, 40), DRUM); s.prism(ring(r + .3), DRUM - .5, DRUM, plain, { top: roof });
  // grey panels bolted over the red wall in groups, some of them coloured, with a thin striped band under them
  const board = (a0, a1, z0, z1, out, st) => { const n = Math.max(1, Math.round((a1 - a0) / 5)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; s.panel(on(a, r + out, z0), on(b, r + out, z0), on(b, r + out, z1), on(a, r + out, z1), st); if (out < .75) { s.panel(on(a, r + out, z1), on(b, r + out, z1), on(b, r, z1), on(a, r, z1), frame); s.panel(on(a, r, z0), on(b, r, z0), on(b, r + out, z0), on(a, r + out, z0), frame); } } for (const a of [a0, a1]) s.panel(on(a, r, z0), on(a, r + out, z0), on(a, r + out, z1), on(a, r, z1), frame); };
  const groups = [[27, 48], [58, 78], [82, 101], [106, 124], [129, 150], [153, 171], [207, 226], [230, 248], [252, 262], [266, 283], [287, 299], [304, 322], [328, 344]];
  groups.forEach(([a, b], g) => {
    const solar = g === 9 || g === 11; board(a, b, 6.6, DRUM - .6, .7, grey); for (let i = 0, d = a; d < b - .5; i++) { const w = 1.6 + h(g * 9 + i) * 2.6, e = Math.min(b, d + w); board(d, e, 6.15, 6.42 + .12 * (i % 2), .72, { c: PAINT[Math.floor(h(g * 5 + i * 3) * 5)], r: .5 }); d = e; }
    if (solar) { for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const w = (b - a - 3) / 4, x = a + 1.5 + i * w; board(x, x + w - .5, 7.2 + k * 2.2, 9.2 + k * 2.2, .95, dark); } return; }
    for (let i = 0; i < 3; i++) { const w = 3 + h(g + i * 7) * 3.4, x = a + (b - a - w) * h(g * 3 + i * 5 + 2), z = 7.2 + Math.floor(h(g * 7 + i) * 3) * 2.1; board(x, x + w, z, z + 1.5 + h(g + i) * 1.3, .78, { c: PAINT[Math.floor(h(g * 11 + i * 13) * 5)], r: .5 }); }
  });
  for (const a of [52, 90, 116, 250, 278, 302, 335]) { board(a - 3.4, a + 3.4, DECK, 6.0, 1.1, plain); board(a - 2.6, a + 2.6, DECK, 5.8, 1.15, a === 90 || a === 278 ? { c: '#b9bdbd', r: .5, finish: FINISH.slats } : pane); }                        // doors at deck level
  // the room on the west side, all glass under a low white roof
  const w = [[1226.5, -1242], [1212.5, -1242.6], [1210.6, -1251.4], [1212, -1260.4], [1226.5, -1261]]; s.prism(w, DECK - .3, 17.2, pane, { top: roof }); for (let i = 0; i < 4; i++) { const a = w[i], b = w[i + 1]; for (let k = 0; k <= 6; k++) { const p = mix(a, b, k / 6); s.rod([...p, DECK], [...p, 17.2], .08, white, 4); } for (const z of [7, 10.4, 13.8, 17.2]) s.rod([...a, z], [...b, z], .09, white, 4); }
  s.slab([[1209.6, -1251.4, 18.2], [1211.6, -1261.4, 18], [1227, -1262, 20.4], [1227, -1241, 20.4], [1211.8, -1241.6, 18]], .5, { top: white }); s.prism([[1213, -1243.4], [1211.2, -1251.4], [1212.8, -1259.6], [1227, -1260.2], [1227, -1242.8]], 17.2, 18, green);
  s.solid(w, 18.5);
}

// Six masts a tenth of a turn apart. Pipes run from each top out to a leg on either side and in to the collar of the ball.
function masts(s) {
  const T = [270, 306, 342, 18, 54, 90], top = 28.4; T.forEach((a, i) => {
    const m = on(a, 34.4, top); s.rod(on(a, 34.4, i === 2 || i === 3 ? DRUM : DECK), m, .30, white, 12); s.rod(m, on(a, 34.4, top + 2), .05, white, 6); s.rod(m, on(a, 20.6, DRUM + 3.4), .17, white, 8); s.rod(on(a, 34.4, DRUM + 1), on(a, 20.6, DRUM + 3.2), .12, white, 6);
    for (const e of [-1, 1]) { const g = a + e * 18, foot = on(g, 34.8, DRUM + 3.2), past = i === 2 && e > 0 || i === 3 && e < 0; s.rod(m, foot, .19, white, 8); if (past) continue; if (i === 0 && e < 0 || i === 5 && e > 0 || e > 0 && i !== 5) { s.rod(on(g, 34.8, g > 340 || g < 30 ? DRUM : DECK), foot, .27, white, 10); s.rod(foot, on(g, 21, DRUM + 3), .12, white, 6); } }
    if (i === 2 || i === 3) return;
    // white stairs that climb beside the mast in zigzags
    const at2 = (u, d, z) => { const p = on(a, 34.6 + d, z), t = (a + 90) / 180 * Math.PI; return [p[0] + Math.cos(t) * u, p[1] + Math.sin(t) * u, z]; }; const n = 4, H = (DRUM - DECK) / n;
    for (let k = 0; k < n; k++) { const z = DECK + k * H, f = k % 2 ? -1 : 1, d = k % 2 ? 1.9 : .7; for (const o of [0, 1]) { s.rod(at2(-1.9 * f, d + o, z), at2(1.9 * f, d + o, z + H), .05, white, 4); for (const y of [.55, 1.05]) s.rod(at2(-1.9 * f, d + o, z + y), at2(1.9 * f, d + o, z + H + y), .03, white, 4); }
      for (let q = 1; q < 12; q++) { const u = -1.9 * f + 3.8 * f * q / 12, y = z + H * q / 12; s.panel(at2(u - .15, d, y), at2(u - .15, d + 1, y), at2(u + .15, d + 1, y), at2(u + .15, d, y), white); }
      s.slab([at2(1.9 * f, .6, z + H), at2(1.9 * f, 3, z + H), at2(3.1 * f, 3, z + H), at2(3.1 * f, .6, z + H)], .08, { top: white }); for (const y of [.55, 1.05]) s.rod(at2(3.1 * f, .6, z + H + y), at2(3.1 * f, 3, z + H + y), .03, white, 4).rod(at2(1.9 * f, 3, z + H + y), at2(3.1 * f, 3, z + H + y), .03, white, 4); s.rod(at2(3.1 * f, 3, DECK), at2(3.1 * f, 3, z + H + 1.05), .05, white, 4); }
  });
}

// The east wing: grey panels with coloured ones among them, red bays with white crosses, glass under a thin striped band
const WING = [[1264.3, -1225.4], [1266.9, -1221.2], [1261.2, -1216.9], [1271.2, -1200.4], [1277.3, -1204.1], [1283.5, -1194.6], [1292.2, -1202.3], [1291, -1203.7], [1297.5, -1211.6], [1303.4, -1221.1], [1307, -1230.4], [1305.2, -1231.4], [1307.2, -1240.7], [1309.2, -1240.3], [1310.6, -1251.2], [1310.2, -1261.7], [1300.1, -1262], [1300.1, -1270.4], [1297.1, -1277.5], [1278.2, -1268.6], [1279.4, -1265.3], [1274.5, -1263.7]];
function wing(s, F) {
  const low = 6.9, top = 16.2, N = WING.length, area = WING.reduce((a, q, i) => { const p = WING[(i + 1) % N]; return a + q[0] * p[1] - p[0] * q[1]; }, 0); s.face(WING.map((p) => [...p, top - .5]), roof); s.solid(WING, top); s.face(WING.map((p) => [...p, low - .05]), frame, false);
  s.prism([[1281, -1262], [1296, -1268], [1303, -1252], [1300, -1232], [1290, -1212], [1276, -1212], [1270, -1222], [1277, -1236]], top - .5, 17.6, grey, { top: roof }).stand([[1281, -1262], [1296, -1268], [1303, -1252], [1300, -1232], [1290, -1212], [1276, -1212], [1270, -1222], [1277, -1236]], 17.6);
  for (let i = 0; i < N; i++) {
    let a = WING[i], b = WING[(i + 1) % N]; if (area < 0) [a, b] = [b, a]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = [u[1], -u[0]], P = (d, z, k = 0) => [a[0] + u[0] * d + o[0] * k, a[1] + u[1] * d + o[1] * k, z], box = (d0, d1, z0, z1, k, st) => s.panel(P(d0, z0, k), P(d1, z0, k), P(d1, z1, k), P(d0, z1, k), st);
    const cross = i === 10 || i === 11 || i === 6 ? 1 : 0, inside = i === 20 || i === 21 || i === 0 || i === 15 || i === 16; if (cross && L > 1.5) { box(0, L, DECK - .3, top, 0, red); if (L > 4) { for (const [p, q] of [[P(.5, low + .3, .25), P(L - .5, top - .5, .25)], [P(L - .5, low + .3, .25), P(.5, top - .5, .25)], [P(.3, low, .25), P(L - .3, low, .25)], [P(.3, top - .2, .25), P(L - .3, top - .2, .25)], [P(.3, low, .25), P(.3, top, .25)], [P(L - .3, low, .25), P(L - .3, top, .25)]]) s.rod(p, q, .19, white, 4); s.rod(P(L / 2, (low + top) / 2 - .1, .2), P(L / 2, (low + top) / 2 - .1, .5), .5, white, 12); } continue; }
    box(0, L, low, top, 0, grey); if (inside) { box(0, L, DECK - .3, low, 0, red); continue; }
    // a lit room behind the long walls; it keeps clear of the corners, where the room round the corner would show
    if (L > 10) { const f = wallOf(a, b), e = 3.3; for (const [p, q] of [[0, e], [L - e, L]]) { box(p, q, DECK - .3, low, -.9, pane); for (const u of [p, (p + q) / 2, q]) F.block(f, u - .04, DECK, u + .04, low, -.9, -.8, bar, { back: true }); }
      room(F, s, f, e, L - e, DECK + .04, low - .06, { kind: i % 3 === 1 ? 'shop' : 'lobby', id: i, d: -.9, deep: 2.4, bay: 2.2, doors: [L / 2 - 1.15], bar, land: (x, y) => s.height([x, y]) }); } else box(0, L, DECK - .3, low, -.9, pane); s.panel(P(0, low, 0), P(L, low, 0), P(L, low, -.9), P(0, low, -.9), frame); if (L <= 10) for (let d = .1; d < L; d += 2.4) s.rod(P(d, DECK, -.85), P(d, low, -.85), .05, bar, 4);
    for (let d = 0, k = 0; d < L - .05; k++) { const w = Math.min(L - d, .8 + h(i * 7 + k) * 2.2); box(d, d + w, low, low + .28, .05, { c: PAINT[Math.floor(h(i * 3 + k * 5) * 5)], r: .5 }); if (h(i + k * 9) > .5) box(d, d + w * .7, low + .28, low + .5, .05, { c: PAINT[Math.floor(h(i * 13 + k) * 5)], r: .5 }); d += w; }
    for (let k = 0; k < L / 7; k++) { const w = 1 + h(i * 17 + k) * 2, d = Math.min(L - w - .3, k * 7 + 1 + h(i * 5 + k * 3) * 3), z = low + 1 + Math.floor(h(i * 23 + k) * 3) * 2.1; if (d > .2) box(d, d + w, z, z + 1.4 + h(i + k * 2) * 2, .06, { c: PAINT[Math.floor(h(i * 29 + k * 7) * 5)], r: .5 }); if (h(i * 31 + k) > .72 && L > 9) { box(d + w + .6, d + w + 5, 9.6, 10.7, .07, pane); } }
  }
}

// The tall glass box at the southeast corner, and the long glass roof that leads to it
function entrance(s, F) {
  const q = [[1300.1, -1262], [1300.1, -1270.4], [1307.3, -1273], [1310.4, -1261.9]], top = 17.6; s.prism(q, top - 1.2, top, grey, { top: roof }); s.solid(q, top);
  const [a, b, c, d] = q; for (const [p, r] of [[b, c], [c, d]]) { s.curtain([...p, DECK - .2], [...r, DECK - .2], [...p, top - 1.2], [...r, top - 1.2], { bay: 1.5, row: 3.1, glass: clear, frame: bar }); for (const t of [p, r]) s.rod([...t, DECK - .2], [...t, top], .45, frame, 4); }
  s.panel([...a, DECK], [...d, DECK], [...d, top], [...a, top], grey); s.prism([[1301, -1263], [1301, -1269.6], [1306, -1271.4], [1308.6, -1263]], DECK - .3, top - 1.4, { c: '#6f7476', r: .8, glow: .10 });
  // doors in both glass sides, the name over them, a lit hall behind
  for (const [p, r, n] of [[b, c, 1], [c, d, 2]]) {
    const f = wallOf(p, r), w = n * 2.6; F.block(f, f.l / 2 - w / 2 - .3, DECK - .2, f.l / 2 + w / 2 + .3, DECK + 3.1, 0, .12, steel); glassFront(F, s, f, f.l / 2 - w / 2, f.l / 2 + w / 2, DECK + .03, DECK + 2.8, { d: .2, doors: Array.from({ length: n }, (_, i) => f.l / 2 - w / 2 + .15 + i * 2.6), bar: dark, land: (x, y) => s.height([x, y]) });
    const t = n === 2 ? 'SCIENCE WORLD' : 'SCIENCE', size = Math.min(.8, (f.l - 1.6) / textWidth(t, 1)); letters(F, f, t, (f.l - textWidth(t, size)) / 2, 8.6, size, .16, { c: '#f3f5f4', r: .35, glow: .6 });
  }
  // canopy: glass on steel beams, a row of thin round posts and a row of heavy square ones
  const A = [1311.4, -1265.2], B = [1335.6, -1271.4], C1 = [1337.6, -1261.4], D = [1313, -1257.8], z = 7.4, E = (t, w, k = 0) => [...mix(mix(A, B, t), mix(D, C1, t), w), z + k + w * .5];
  s.panel(E(0, 0, .3), E(1, 0, .3), E(1, 1, .3), E(0, 1, .3), clear, s.glass); for (let i = 0; i <= 12; i++) s.rod(E(i / 12, 0, .12), E(i / 12, 1, .12), .09, steel, 4); for (const w of [.04, .5, .96]) s.rod(E(0, w, -.1), E(1, w, -.1), .15, steel, 4);
  for (let i = 0; i < 6; i++) { const t = .05 + i * .18, p = E(t, .04, -.2), k = E(t, .96, -.2); s.rod([p[0], p[1], DECK], p, .1, steel, 10); s.solid([[p[0] - .1, p[1]], [p[0] + .1, p[1]]], z, false); if (i % 2 === 0) { s.rod([k[0], k[1], DECK], k, .2, dark, 4); s.solid([[k[0] - .2, k[1]], [k[0] + .2, k[1]]], z, false); } }
}

// maple leaf flags on three of the masts (photos of 2011 and 2024 show them on poles beside the ball)
function flags(s) {
  for (const a of [18, 306, 90]) { const [x, y] = on(a, 34.4, 0); s.rod([x, y, 30], [x, y, 30.9], .05, white, 6).flag('canada', x, y, 30.8, 3.4); }
}

// The garden before the east wing: raised beds of cedar with vegetables, a slatted shed and benches (photo of 2012; the places are a guess)
const cedar = { c: '#9a6238', r: .85, finish: FINISH.boards }, soil = { c: '#3d3027', r: 1 }, crops = ['#5f8a3a', '#7da04a', '#48702f', '#8f9f4c', '#7a4a5a'].map((c) => ({ c, r: .9 }));
function garden(s) {
  const F = new Front(s), D = Math.PI / 180, turn = -12 * D, o = [1316.5, -1231], q = (u, v) => [o[0] + u * Math.cos(turn) - v * Math.sin(turn), o[1] + u * Math.sin(turn) + v * Math.cos(turn)], z = (u, v) => s.height(q(u, v)), box = (u, v, l, w, z0, z1, st, top = st) => F.prism([[u, v], [u + l, v], [u + l, v + w], [u, v + w]].map((p) => q(...p)), z0, z1, st, top);
  for (const [u, v, l, w] of [[0, -12, 1.8, 4.6], [3.2, -12.6, 1.8, 4.6], [0, -5.6, 1.8, 4.6], [3.2, -6.2, 1.8, 4.6], [0, .8, 1.8, 4.6], [3.2, .2, 1.8, 4.6]]) {
    const g = z(u + l / 2, v + w / 2); box(u, v, l, w, g - .2, g + .5, cedar); box(u + .1, v + .1, l - .2, w - .2, g + .4, g + .52, soil); for (const e of [-.12, l]) box(u + e, v - .12, .12, w + .24, g - .2, g + .56, cedar);
    for (let i = 0; i < 70; i++) { const row = i % 4, a = u + .3 + row * .4 + (rnd(i, u, v) - .5) * .14, b = v + .25 + rnd(i, v, 3) * (w - .5), c = crops[(row + Math.round(v + u)) % 5 < 0 ? 0 : (row + Math.abs(Math.round(v + u))) % 5], h = .16 + rnd(i, 5, u) * .26, t = rnd(i, 7) * 3.1, [x, y] = q(a, b), dx = Math.cos(t) * .16, dy = Math.sin(t) * .16; for (const e of [1, -1]) { F.quad([x - dx * e, y - dy * e, g + .52], [x + dx * e, y + dy * e, g + .52], [x + dx * e * 1.3, y + dy * e * 1.3, g + .52 + h], [x - dx * e * 1.1, y - dy * e * 1.1, g + .52 + h * .8], c); F.quad([x + dy * e, y - dx * e, g + .52], [x - dy * e, y + dx * e, g + .52], [x - dy * e, y + dx * e, g + .52 + h * .7], [x + dy * e * 1.2, y - dx * e * 1.2, g + .52 + h], c); } }
  }
  const g = z(-3.4, -3); for (const v of [-7, -4.4, -1.8, .8]) box(-4.4, v, .14, .14, g - .3, g + 2.7, cedar); for (let k = 0; k < 9; k++) box(-4.36, -7, .05, 7.9, g + .3 + k * .27, g + .47 + k * .27, cedar); box(-4.7, -7.2, 1.7, 8.3, g + 2.7, g + 2.82, cedar); for (const v of [-7, .8]) box(-3.2, v, .14, .14, g - .3, g + 2.7, cedar);
  box(-3.9, -5.8, .5, 5.4, g + .4, g + .48, cedar); for (const v of [-5.5, -3.2, -.9]) box(-3.85, v, .4, .1, g - .2, g + .4, cedar); F.done();
}

// Below the rim of the deck: a deep pale edge beam, dark water under it, and rows of round piles
function piles(s) {
  // Carry the white rail round the tip to the first stone. The beam alone ends at foot level.
  const end = [1206.83, -1280.13], turn = [1205.95, -1279.05], stone = [1208.97, -1276.03], line = [end, turn, mix(turn, stone, .5), stone];
  for (const [i, a] of line.entries()) {
    s.rod([...a, 3.58], [...a, 4.68], .045, white, 8);
    if (!i) continue;
    const b = line[i - 1]; s.rails.push(...b, ...a, 4.73, 3.22);
    for (const h of [.14, .32, .5, .68, .86, 1.06]) s.rod([...b, 3.62 + h], [...a, 3.62 + h], h === 1.06 ? .045 : h === .14 ? .03 : .012, white, 6);
  }

  const rim = [[1261.5, -1070], [1261.5, -1135], [1257.5, -1139], [1257.5, -1206.2], [1248, -1205.6], [1238, -1205], [1225, -1207.5], [1214, -1214], [1219.5, -1222.5], [1212.5, -1231], [1208.5, -1241], [1207.2, -1251], [1208.8, -1262], [1212.5, -1272], [1205.5, -1279], [1212, -1287], [1225, -1293.5], [1240, -1296.3], [1256, -1293.8], [1266, -1288.5], [1276, -1281.5], [1297, -1281.5], [1297, -1300], [1311, -1311], [1313, -1314], [1313, -1352], [1310, -1359], [1302, -1366], [1299, -1367.5], [1277, -1367.5]];
  let run = 0; for (let i = 0; i < rim.length - 1; i++) {
    const [a, b] = [rim[i], rim[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], e = [-o[0], -o[1]], P = (t, k, z) => { const m = mix(a, b, t); return [m[0] + e[0] * -k, m[1] + e[1] * -k, z]; };
    s.panel(P(0, .55, 2.7), P(1, .55, 2.7), P(1, .55, 3.62), P(0, .55, 3.62), concrete); s.panel(P(0, .55, 3.62), P(1, .55, 3.62), P(1, -.4, 3.62), P(0, -.4, 3.62), concrete); s.panel(P(1, -.4, 2.7), P(0, -.4, 2.7), P(0, -.4, 3.62), P(1, -.4, 3.62), concrete); s.panel(P(1, .55, 2.7), P(0, .55, 2.7), P(0, 0, 2.7), P(1, 0, 2.7), black); s.panel(P(0, .16, -1), P(1, .16, -1), P(1, .16, 2.75), P(0, .16, 2.75), black);
    for (; run < L; run += 3.6) { const p = P(run / L, .36, 0); s.rod([p[0], p[1], -1], [p[0], p[1], 2.7], .2, pile, 8); } run -= L;
  }
}
