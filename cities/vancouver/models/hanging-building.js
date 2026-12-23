// The hanging building at 1333 West Georgia Street (1969): twelve dark glass floors that hang from cables over the top of a
// bare concrete core, high above an open plaza. Nothing but the core touches the ground, so people walk and ride below it.
// Measured in the 2016 federal laser scan: the square roof (33.4 m, 75.0 m above sea level), the core with its arches (86.8 m
// at the corners, 90.3 m in the middle, 83.5 m in the wells between), and every level of the plaza. Published (Engineering
// News-Record, 1969; Canadian Register of Historic Places): core 36 feet square, floors 108 feet, twelve storeys, six sets of
// cables over arches, dark glass. The gap below comes out at 11 m twice: from twelve floors of 12 feet, and from the
// perspective of a photo of 2012. Estimated: the soffit, the doors at the foot of the core, plants and paving.
// 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, pick, rnd } from '../../../src/world/front.js';

const concrete = { c: '#a19a8d', r: .9, finish: FINISH.concrete }, smooth = { c: '#a19a8d', r: .9, finish: FINISH.concrete }, steel = { c: '#16171a', r: .45, m: .5 }, line = { c: '#1b1b1d', r: .4, m: .5 }, band = { c: '#17181b', r: .12, m: .6 }, roofing = { c: '#9b9a94', r: .95 }, louvre = { c: '#26282a', r: .7 };
const soffit = { c: '#8a8478', r: .8, glow: .05 }, lamp = { c: '#fff0d2', r: .4, glow: 1.2 }, paving = { c: '#aca598', r: .88, finish: FINISH.slabs }, stair = { c: '#b3ac9f', r: .85 }, wall = { c: '#958e82', r: .9, finish: FINISH.concrete }, soil = { c: '#4d5a35', r: 1, finish: FINISH.meadow }, door = { c: '#2a3033', r: .08, m: .5, glow: .9 }, rail = { c: '#2b2d2f', r: .5, m: .5 };
// dark glass, no two panes quite alike; only a few rooms have their lights on
const panes = [{ c: '#2c241a', r: .07, m: .6, glow: 2.2 }, { c: '#20242a', r: .05, m: .7 }, { c: '#2b323b', r: .06, m: .7 }, { c: '#1b1e23', r: .05, m: .7 }, { c: '#2e363f', r: .07, m: .7 }, { c: '#242528', r: .05, m: .7 }];

// plan: u runs south-east along Georgia Street, v north-east towards the water, from the middle of the tower
const C = [-470.9, 490.9], U = [.7096, -.7046], pt = (u, v, z) => { const p = [C[0] + u * U[0] - v * U[1], C[1] + u * U[1] + v * U[0]]; if (z !== undefined) p.push(z); return p; };
const rect = (u0, v0, u1, v1, z) => [pt(u0, v0, z), pt(u1, v0, z), pt(u1, v1, z), pt(u0, v1, z)], sides = (r) => r.map((p, i) => frame(p, r[(i + 1) % 4]));
const HALF = 16.7, CORE = 5.55, TOP = 75, LOW = 31.05, FLOORS = 12, PLAZA = 20.12, HIGH = 21.4;

export const at = { x: C[0], y: C[1], radius: 45 };

export function build(s) { const F = new Front(s); core(s, F); floors(s, F); cables(s); plaza(s, F); F.done(); }

// The core, its four edge arches and the two that cross over the middle: the cables run over all six
function core(s, F) {
  const low = rect(-CORE, -CORE, CORE, CORE), E = 6.5, rise = (t) => 86.8 + 3.5 * (1 - Math.abs(t) ** 2.3), N = 14;
  for (const f of sides(low)) {
    const m = f.l / 2; F.hole(f, 0, PLAZA - .3, f.l, LOW, [m - 2.6, PLAZA, m + 2.6, PLAZA + 3.1], .9, { wall: concrete, side: smooth, pane: door });
    for (const u of [-2.6, -.9, .8, 2.5]) F.bar(f, m + u, PLAZA, m + u + .1, PLAZA + 3.1, -.9, -.82, line); F.bar(f, m - 2.6, PLAZA + 2.3, m + 2.6, PLAZA + 2.4, -.9, -.82, line);
    F.block(f, m - 3.1, PLAZA + 3.1, m + 3.1, PLAZA + 3.35, -.1, 1.4, steel);
  }
  s.solid(low, 90);
  const high = rect(-CORE, -CORE, CORE, CORE); sides(high).forEach((f, k) => { F.rect(f, 0, TOP, f.l, 83.4, 0, concrete); if (k === 2) F.block(f, 6.6, TOP + .4, 8.8, TOP + 3.4, 0, .12, louvre); });
  F.flat(rect(-E, -E, E, E, 83.5), roofing);
  const arch = (a, b, w, foot) => {        // a wall with a curved top between two corners
    const f = frame(a, b), L = f.l, top = Array.from({ length: N + 1 }, (_, i) => [i / N * L, rise(i / N * 2 - 1)]);
    for (let i = 0; i < N; i++) { const [p, q] = [top[i], top[i + 1]]; F.quad(f(p[0], foot, w), f(q[0], foot, w), f(...q, w), f(...p, w), smooth).quad(f(q[0], foot, -w), f(p[0], foot, -w), f(...p, -w), f(...q, -w), smooth).quad(f(...p, w), f(...q, w), f(...q, -w), f(...p, -w), smooth); }
    F.quad(f(0, foot, -w), f(L, foot, -w), f(L, foot, w), f(0, foot, w), smooth).quad(f(0, foot, -w), f(0, foot, w), f(0, top[0][1], w), f(0, top[0][1], -w), smooth).quad(f(L, foot, w), f(L, foot, -w), f(L, top[N][1], -w), f(L, top[N][1], w), smooth);
  };
  const e = E - .55, r = rect(-e, -e, e, e); r.forEach((p, i) => arch(p, r[(i + 1) % 4], .55, 82.6)); arch(r[0], r[2], .55, 83.3); arch(r[1], r[3], .55, 83.3);
  // the flare below the edge arches, and the blunt corners where the cables come out
  const a = rect(-CORE, -CORE, CORE, CORE, 81), b = rect(-E, -E, E, E, 82.62); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(a[i], a[j], b[j], b[i], smooth); }
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.prism([[0, -1.1], [1.35, 0], [1.35, 1.35], [0, 1.35], [-1.1, 0]].map(([p, q]) => pt(u * (5.7 + p), v * (5.7 + q))), 84.2, 86.95, smooth);
}

// Twelve hanging floors: a strip of dark glass over a darker one on every storey, 21 panes to a side, three bays between the hangers
function floors(s, F) {
  const box = rect(-HALF, -HALF, HALF, HALF), H = (TOP - LOW) / FLOORS, n = 21;
  sides(box).forEach((f, k) => {
    const b = f.l / n; for (let r = 0; r < FLOORS; r++) { const z = LOW + r * H; F.rect(f, 0, z, f.l, z + 1.15, 0, band); for (let i = 0; i < n; i++) F.rect(f, i * b, z + 1.15, i * b + b, z + H, 0, pick(panes, rnd(k, r, i >> 2) < .3 ? .55 : .05, k, i, r)); }
    for (let i = 1; i < n; i++) F.bar(f, i * b - .035, LOW, i * b + .035, TOP, 0, .06, line); for (let r = 0; r <= FLOORS; r++) for (const d of r && r < FLOORS ? [0, 1.15] : [0]) F.bar(f, 0, LOW + r * H + d - .04, f.l, LOW + r * H + d + .04, 0, .05, line);
    for (const u of [0, n / 3 * b, n / 1.5 * b, f.l]) F.block(f, u - .27, LOW - .5, u + .27, TOP + .25, -.1, .3, steel);
  });
  F.flat(rect(-HALF, -HALF, HALF, HALF, TOP - .02), roofing); F.cornice(box, [[0, TOP], [0, TOP + .12], [-.5, TOP + .12], [-.5, TOP - .02]], steel);
  // from below: panels between dark beams that run on from the hangers, with small lamps
  const cut = [-HALF, -CORE, CORE, HALF]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    if (i === 1 && j === 1) continue; const [u0, u1, v0, v1] = [cut[i] + .25, cut[i + 1] - .25, cut[j] + .25, cut[j + 1] - .25], q = rect(u0, v0, u1, v1, LOW + .1); F.quad(q[3], q[2], q[1], q[0], soffit);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const u = u0 + (u1 - u0) * (a + .5) / 3, v = v0 + (v1 - v0) * (b + .5) / 3, l = rect(u - .22, v - .22, u + .22, v + .22, LOW + .07); F.quad(l[3], l[2], l[1], l[0], lamp); }
  }
  for (const c of cut) for (const q of [rect(c - .28, -HALF, c + .28, HALF, LOW - .05), rect(-HALF, c - .28, HALF, c + .28, LOW - .06)]) F.quad(q[3], q[2], q[1], q[0], steel);
  box.forEach((a, i) => { const b = box[(i + 1) % 4]; s.rails.push(a[0], a[1], b[0], b[1], TOP, LOW); }); s.roofs.push(TOP, 1, 4, ...box.flat(), 0);
}

// Twelve cables in dark casings: from each corner of the core one to the corner of the roof and two to the hangers beside it
function cables(s) {
  const t = 6.6, e = HALF - .15; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const [u, v] of [[e, e], [e, CORE], [CORE, e]]) { s.rod(pt(a * t, b * t, 86.75), pt(a * u, b * v, TOP + .25), .36, steel, 6); s.prism(rect(a * u - .5, b * v - .5, a * u + .5, b * v + .5), TOP - .02, TOP + .42, steel); }
}

// The plaza lies on two levels, with steps on three sides; the ground falls away to the side street and the lane
function plaza(s, F) {
  const g = (poly, st) => s.ground(poly.map(([u, v, z]) => pt(u, v, z ?? null)), st), step = (a, b, c, d) => s.steps(pt(...a), pt(...b), pt(...c), pt(...d), stair, { rise: .16 }), P = PLAZA, H = HIGH, W = -18.4, E = 33.5;
  g([[-23, W], [-13, W], [-13, -13, P], [-23, -13, P]], paving); g([[13.6, W], [16.4, W], [16.4, -13, P], [13.6, -13, P]], paving);
  g([[-13, W], [13.6, W], [13.6, -16.9, 19.62], [-13, -16.9, 19.62]], paving); g([[-13, -16.9, 19.62], [13.6, -16.9, 19.62], [13.6, -13.6, 19.62], [-13, -13.6, 19.62]], soil); g([[-13, -13.6, 19.62], [13.6, -13.6, 19.62], [13.6, -13, P], [-13, -13, P]], paving);
  g([[-23, -13, P], [-13, -13, P], [13.6, -13, P], [16.4, -13, P], [16.4, .4, P], [-16.8, .4, P], [-23, .4, P]], paving);
  step([-16.8, .4, P], [16.4, .4, P], [-16.8, 2.6, H], [16.4, 2.6, H]); step([16.4, .4, P], [16.4, -13, P], [19.6, .4, H], [19.6, -13, H]);
  g([[16.4, W], [19.6, W], [19.6, -13, H], [16.4, -13, P]], paving); g([[19.6, W], [E, W], [E, .4, H], [19.6, .4, H], [19.6, -13, H]], paving);
  g([[-16.8, 2.6, H], [16.4, 2.6, H], [19.6, .4, H], [E, .4, H], [E, 18.2, H], [-16.8, 18.2, H]], paving); g([[16.4, .4, P], [19.6, .4, H], [16.4, 2.6, H]], stair);
  // up from the side street
  step([-29.6, -9.6], [-29.6, W], [-23, -9.6, P], [-23, W]); g([[-29.6, -9.6], [-23, -9.6, P], [-23, -8.8, P], [-29.6, -8.8, P]], stair);
  // planted beds behind concrete walls
  const beds = [[-29.4, -8.8, -24, -.6, 20.95], [-29.4, -.6, -16.8, 17.6, 21.9], [14.8, 3.6, 22, 6.6, 22.1], [24.5, 5.5, 31.5, 9.5, 22.1], [-10.5, 14.6, -1.5, 17, 22], [2.5, 14.6, 12, 17, 22]], r = .3;
  g([[-24, -8.8, P], [-23, -8.8, P], [-23, -.6, P], [-24, -.6, P]], paving); g([[-23, -.6, P], [-23, .4, P], [-16.8, .4, P], [-16.8, -.6, P]].reverse(), paving);
  const spots = []; beds.forEach(([u0, v0, u1, v1, z], k) => {
    const o = rect(u0, v0, u1, v1), i = rect(u0 + r, v0 + r, u1 - r, v1 - r); F.cornice(o, [[0, k < 2 ? 14 : 20.6], [0, z + .3], [-r, z + .3], [-r, z]], wall); F.flat(i.map((p) => [...p, z]), soil); s.solid(o, z + .3);
    const n = Math.round((u1 - u0) * (v1 - v0) / 2.6); for (let q = 0; q < n; q++) spots.push([u0 + .9 + rnd(k, q, 1) * (u1 - u0 - 1.8), v0 + .9 + rnd(k, q, 2) * (v1 - v0 - 1.8), z - .15, k === 1 ? 1 + rnd(k, q, 3) * 1.1 : .55 + rnd(k, q, 3) * .4]);
  });
  const leaf = [{ c: '#3d5230', r: 1 }, { c: '#4a6136', r: 1 }, { c: '#34482c', r: 1 }, { c: '#9a4f86', r: 1 }], G = new THREE.IcosahedronGeometry(1, 1), v = G.attributes.position; for (let i = 0; i < v.count; i++) { const m = .84 + rnd(Math.round(v.getX(i) * 50), Math.round(v.getY(i) * 50), Math.round(v.getZ(i) * 50)) * .3; v.setXYZ(i, v.getX(i) * m, v.getY(i) * m, v.getZ(i) * m); } G.computeVertexNormals();
  spots.forEach(([a, b, z, m], i) => { const p = pt(a, b), t = G.clone(); t.scale(m * 1.15, m, m * 1.15).rotateY(i * 1.7).translate(p[0], z + m * .7, -p[1]); s.raw(t.attributes.position.array, leaf[i % 11 === 5 ? 3 : i % 3]); });
  // the wall above the lane, with its rail
  const north = [pt(E, 18.2), pt(-16.8, 18.2)]; F.block(frame(north[0], north[1]), 0, 14, 50.3, H + .35, -.35, 0, wall); s.solid(north, H + .35, false); s.railing(north.map((p) => [p[0] - .1, p[1] - .1, H + .35]), .75, rail); s.ledges(wall);
  for (const [a, b, c, d] of [[-7, -9, -4, -9], [4, -9, 7, -9], [22.5, -10, 22.5, -6]]) { const f = frame(pt(a, b), pt(c, d)); F.block(f, 0, (a > 20 ? H : P) + .32, f.l, (a > 20 ? H : P) + .46, -.5, 0, smooth); for (const u of [.2, f.l - .5]) F.block(f, u, a > 20 ? H : P, u + .3, (a > 20 ? H : P) + .32, -.45, -.05, wall); }
}
