// Around Vancouver City Hall: the wall with the building's name and the steps on Cambie Street, two flagpoles on the lawn, the
// raised beds of the community garden, and Helena Gutteridge Plaza, an open terrace on the base of the former east annex.
// Measured in the federal laser scan (Lower Mainland 2016, tiles marked 2018) to about 10 cm: the terrace (38.5 to 38.8 m above sea
// level), its edges and parapets, the steps on its east and west sides, the ground everywhere. Outlines: Overture Maps 2026-12.
// Read from photos (Wikimedia Commons, 2010 to 2018): both lettered walls, handrails, lamps, benches, the materials.
// Guessed: the exact place and length of the wall on Cambie Street, which trees hide in the scan, where the flagpoles stand and their
// height, the size of the garden beds, what stands on the plaza, and the fronts of the parking level below it. The city's crest is a
// plain shield, the flags are plain cloth and the Olympic stone is left blank. 3D made with: Claude Opus 5.6
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, rnd } from '../../../src/world/front.js';
import { letters, textWidth } from '../../../src/world/oldfront.js';

const boards = { c: '#a19d91', r: .92, finish: FINISH.formwork }, pale = { c: '#bab7ac', r: .9, finish: FINISH.concrete }, step = { c: '#aaa79c', r: .9 }, sunk = { c: '#4b4941', r: .95 }, bronze = { c: '#4a3821', r: .4, m: .5 }, relief = { c: '#7d5f38', r: .4, m: .55 }, steel = { c: '#b8bbbb', r: .35, m: .7 }, dark = { c: '#1e2023', r: .5, m: .4 };
const rock = { c: '#48494c', r: .85, finish: FINISH.concrete }, cap = { c: '#66676a', r: .7 }, gold = { c: '#c9a24a', r: .35, m: .6, glow: .12 }, paved = { c: '#a3a097', r: .9, finish: FINISH.slabs }, granite = { c: '#8f908e', r: .8, finish: FINISH.rough }, grille = { c: '#1a1c1d', r: .7 }, slat = { c: '#5b5e60', r: .5, m: .4 }, concrete = { c: '#a8a59b', r: .9, finish: FINISH.concrete }, table = { c: '#2c5a78', r: .5 }, white = { c: '#e9ebea', r: .5 }, wood = { c: '#8a6a45', r: .9 }, soil = { c: '#4a3b2c', r: 1 }, leaf = [{ c: '#3f5f2c', r: 1 }, { c: '#567534', r: 1 }, { c: '#6d7d3a', r: 1 }], bloom = [{ c: '#b04a72', r: 1 }, { c: '#c4552c', r: 1 }], warm = { c: '#ffe2ac', r: .4, glow: 1.3 };

export const at = { x: 505, y: -2550, radius: 78 };

export function build(s) {
  const F = new Front(s), fine = []; street(s, F, fine); poles(s); garden(s); plaza(s, F, fine); F.done(); s.ledges(rock, 30);
  near(s, [450, -2553], 160, (d) => { const E = new Front(d); fine[0](E, d); E.done(); }); near(s, [550, -2560], 160, (d) => { const E = new Front(d); fine[1](E, d); E.done(); });
}

// a shrub: a few leaning lumps of different size
const bush = (s, x, y, z, r, h, style) => { for (let i = 0; i < 4; i++) { const k = rnd(i, Math.round(x * 9), Math.round(y * 9)), a = i * 1.7 + k * 2, q = i ? .52 + k * .2 : .72, d = i ? r * .5 : 0; s.kit.add(new THREE.SphereGeometry(1, 6, 4).scale(r * q, h * q * (.8 + k * .5), r * q), style, x + Math.cos(a) * d, z + h * (.25 + k * .2), -y + Math.sin(a) * d, k - .5, k * 6, .5 - k); } };
const post = (s, x, y, z) => { s.rod([x, y, z - .2], [x, y, z + 3.5], .055, dark, 8); s.kit.cyl(.16, .13, .35, 10, dark, x, z + .17, -y); s.kit.cyl(.1, .24, .42, 10, warm, x, z + 3.7, -y); s.kit.cyl(.3, .27, .06, 10, dark, x, z + 3.94, -y); s.lamp(x, y, z, 3.7, { reach: 11, power: .7 }); s.walls.push(x - .08, y, x + .08, y, z + 3.4); };
// a round steel handrail that starts and ends with a hook, as beside every flight of steps here
const hand = (s, a, b, style) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[0] - a[0]) / l * .28, (b[1] - a[1]) / l * .28], q = (p, k, z) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + z], line = [q(a, -.4, .1), q(a, -1, .78), q(a, 0, .92), q(b, 0, .92), q(b, 1, .92), q(b, 1, .02)]; for (let i = 0; i < 5; i++) { s.rod(line[i], line[i + 1], .024, style, 7); if (i) s.kit.ball(.024, style, line[i][0], line[i][2], -line[i][1], 6); } s.rod(q(a, 0, 0), q(a, 0, .92), .02, style, 6); };

// Cambie Street. The face of the wall runs from north to south along the sidewalk, the steps start where it ends.
const N = [451.62, -2541.6], M = [451.28, -2551.9], TOP = 36.08, BAND = 35.28;
function street(s, F, fine) {
  const f = frame(N, M), L = Math.hypot(M[0] - N[0], M[1] - N[1]), foot = (u) => s.height([N[0] + (M[0] - N[0]) * u / L - .3, N[1] + (M[1] - N[1]) * u / L]), quad = (u0, u1, d0, d1) => [[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => f(u, 0, d).slice(0, 2)), low = foot(0) - .5;
  // the body of rough boarded concrete, the smooth band for the name standing out a little, and higher steps behind it at the north end
  s.prism(quad(.35, L, -.42, 0), low, BAND, boards); s.prism(quad(.3, L + .04, -.42, .05), BAND, TOP, pale); s.prism(quad(-.5, .3, -.6, .1), low, 36.72, boards); s.prism(quad(.3, 4.6, -.75, -.42), low, 36.62, pale); s.prism(quad(4.6, 6.1, -.75, -.42), low, 36.34, pale); s.prism(quad(L - 1.7, L + .04, -.75, -.42), low, 36.26, pale);
  s.solid(quad(-.5, L + .04, -.75, .1), 36.3);
  // steps: four, a landing, and seven more up to the lawn
  const w = [-2551.95, -2555.55], x = [451.15, 452.35, 454.2, 456.2], A = s.height([x[0], -2553.7]), B = A + .64, T = s.height([x[3] + 1.2, -2553.7]), e = (i, z) => w.map((y) => [x[i], y, z]);
  s.ground([...e(0, A).map(([a, b]) => [a - .5, b, null]), ...e(0, A).reverse()], step); s.steps(...e(0, A), ...e(1, B), step, { rise: .16 }); s.ground([...e(1, B), ...e(2, B).reverse()], step); s.steps(...e(2, B), ...e(3, T), step, { rise: .16 }); s.ground([...e(3, T), [x[3] + 1.2, w[1], null], [x[3] + 1.2, w[0], null]], paved);
  // the walls on both sides of the steps, the one to the south with a blank stone on top
  s.coping([[M[0] + .4, w[0] + .1, T + .12], [x[3], w[0] + .1, T + .12]], .3, .16, boards, { sink: 2.4 }); s.prism([[450.9, w[1] - 1.9], [454.4, w[1] - 1.9], [454.4, w[1] - .02], [450.9, w[1] - .02]], A - .6, 35.5, boards, { solid: true }); s.prism([[450.85, w[1] - 1.95], [454.4, w[1] - 1.95], [454.4, w[1] - .01], [450.85, w[1] - .01]], 35.5, 35.86, pale); s.coping([[454.4, w[1] - .1, T + .12], [x[3], w[1] - .1, T + .12]], .3, .16, boards, { sink: 2 });
  const ring = (z, r) => Array.from({ length: 12 }, (_, i) => { const t = i / 12 * Math.PI * 2, k = r * (1 + (rnd(i, 7) - .5) * .12); return [452.6 + Math.cos(t) * k * .75, z, 2556.55 - Math.sin(t) * k * .36]; }); s.kit.loft([ring(35.8, .8), ring(36.2, 1), ring(36.75, .98), ring(37.1, .78), ring(37.28, .42)], granite, { closed: true, caps: true });
  for (let i = 0; i < 13; i++) bush(s, 457.4 + rnd(i, 3) * 1.6, -2556.3 - i * .42, s.height([458, -2557]) - .1, .34, .5, i % 3 ? leaf[i % 2] : bloom[i % 2]); for (let i = 0; i < 9; i++) bush(s, 453 + rnd(i, 5) * .9, -2542.6 - i, s.height([453.4, -2542.6 - i]) - .1, .5, .8, leaf[i % 3]);
  for (const [y, h] of [[-2543.2, 8.5], [-2548.6, 9.2]]) s.tree(454.6, y, h, 2.1);
  fine[0] = (E, d) => {
    const t = 'VANCOUVER CITY HALL', h = .37, gap = .13; let u = L - .3 - textWidth(t, h) - gap * (t.length - 1); const mid = u - .75; for (const c of t) { if (c !== ' ') letters(E, f, c, u, 35.49, h, .056, sunk); u += textWidth(c, h) + h / 4 + gap; }
    // the crest: a round bronze plate with a plain shield
    const c = f(mid, 35.68, .05), disc = (r, style, out) => d.kit.cyl(r, r, .05, 28, style, c[0] - out, c[2], -c[1], 0, 0, Math.PI / 2); disc(.36, bronze, .02); disc(.31, sunk, .03); const g = (u, z) => f(mid + u, 35.68 + z, .112); d.panel(g(-.13, -.02), g(.13, -.02), g(.13, .17), g(-.13, .17), relief); d.panel(g(-.02, -.2), g(.02, -.2), g(.13, -.02), g(-.13, -.02), relief);
    for (const y of [w[0] - .55, (w[0] + w[1]) / 2 - .6]) { hand(d, [x[0] + .15, y, A + .08], [x[1], y, B], steel); hand(d, [x[2] + .1, y - .5, B + .05], [x[3], y - .5, T], steel); }
  };
}

// Two tall white poles with cloth that hangs in folds and moves a little
function poles(s) {
  for (const [i, [x, y, c1, c2]] of [[466.7, -2584.1, '#2d4a8f', '#d9a92e'], [457.4, -2574.7, '#1f6a4c', '#e4e6e2']].entries()) {
    const z = s.height([x, y]), H = 15.5; s.kit.cyl(.1, .045, H, 10, white, x, z + H / 2 - .1, -y); s.kit.cyl(.3, .28, .3, 14, pale, x, z + .1, -y); s.kit.ball(.1, gold, x, z + H, -y, 8); s.walls.push(x - .15, y, x + .15, y, z + H, x, y - .15, x, y + .15, z + H);
    const m = s.part((k) => { for (const [a, b, c] of [[0, .5, c1], [.5, 1, c2]]) for (let j = 0; j < 5; j++) { const p = (t, v) => { const u = a + (b - a) * t; return [.06 + v * 1.5, -v * 1.1 - u * 1.35, Math.sin(v * 7 + u * 2) * .12 * v]; }, q = [p(0, j / 5), p(0, (j + 1) / 5), p(1, (j + 1) / 5), p(1, j / 5)], put = (n) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(n.flatMap((o) => q[o]), 3)); g.computeVertexNormals(); k.add(g, { c, r: .85 }); }; put([0, 2, 1, 0, 3, 2]); put([0, 1, 2, 0, 2, 3]); } });
    m.position.set(x, z + H - .25, -y); let time = i * 3; s.moving.push((dt, v) => { m.visible = Math.hypot(v.x - x, v.y - y) < 500; if (m.visible) { time += dt; m.rotation.y = .5 + Math.sin(time * .6) * .25; } });
  }
}

// The community garden: wooden boxes in rows, each planted differently
function garden(s) {
  const a = -.02; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
    const x = 488.5 + i * 3.4, y = -2520.6 - j * 3.3, k = rnd(i, j + 40); if (Math.hypot(x - 501, y + 2517) < 3 || Math.hypot(x - 509, y + 2532) < 3.4 || y < -2522 - (x - 484) * 1.02 + 2.6 || k < .1) continue;
    const z = s.height([x, y]) - .15; s.box(x, y, z - .2, 2.4, 1.15, .62, wood, a); s.box(x, y, z + .4, 2.26, 1.01, .04, soil, a); s.solid([[x - 1.2, y - .57], [x + 1.2, y - .57], [x + 1.2, y + .57], [x - 1.2, y + .57]], z + .42);
    for (let n = 0; n < 4; n++) bush(s, x - .85 + n * .57, y + (rnd(n, i * 9 + j) - .5) * .4, z + .4, .24 + k * .1, .2 + rnd(i + n, j) * .55, k > .85 && n % 2 ? bloom[n >> 1] : leaf[(i + j + (n >> 1)) % 3]);
  }
}

// Helena Gutteridge Plaza: paving 6 m above the lane in the north and level with the street in the south
const Z = 38.55, EDGE = [[531.6, -2500.8], [530.2, -2548.8], [535.5, -2548.9], [535.1, -2561.9], [526.4, -2561.7], [526.3, -2566.6], [538.7, -2566.9], [538, -2591.2], [560, -2591.8], [560.8, -2567.1], [555.3, -2567], [555.4, -2561.2], [556.2, -2561.2], [557.3, -2525.3], [562, -2525.2], [562.6, -2501.7]];
function plaza(s, F, fine) {
  s.ground(EDGE.map((p, i) => [...p, i === 7 || i === 8 ? null : Z]), paved);
  // parapets, open where steps arrive and along the level south side
  const wall = (...p) => s.coping(p.map((q) => [...q, Z]), .95, .36, rock, { sink: .3 }), E = EDGE, on = ([x, y], dx, dy) => [x + dx, y + dy]; wall(on(E[2], .2, -12.9), on(E[2], .2, -.2), on(E[1], .2, -.2), on(E[0], .2, -.2), on(E[15], -.2, -.2), on(E[14], -.2, .2), on(E[13], -.2, .2), on(E[12], -.2, .2));
  // six steps on the east side, thirteen on the west
  const y0 = -2561.25, y1 = -2566.95, foot = (y) => s.height([557.9, y]); s.steps([557.2, y1, foot(y1)], [557.2, y0, foot(y0)], [555.3, y1, Z], [555.4, y0, Z], step, { rise: .165 }); s.ground([[557.2, y1, foot(y1)], [557.2, y0, foot(y0)], [557.9, y0, null], [557.9, y1, null]], concrete);
  s.steps([526.5, -2557, null], [528.7, -2557, null], [526.4, -2561.7, Z], [528.7, -2561.75, Z], step, { rise: .165 }); for (const x of [526.35, 528.85]) s.coping([[x, -2557, s.height([x, -2557])], [x, -2561.6, Z]], .9, .28, concrete, { sink: 1.2 }); s.coping([[529, -2561.95, Z], [534.9, -2562.05, Z]], .95, .3, concrete, { sink: .2 });
  // the wall with the plaza's name faces north beside the east steps
  s.prism([[556.1, -2567.5], [561.2, -2567.65], [561.2, -2567.05], [556.1, -2566.98]], 36.6, 39.55, rock, { solid: true });
  // planting beside the west edge, with a dark stone kerb round it
  const bed = [[529.6, -2567.3], [538.1, -2567.5], [537.5, -2590.6], [529, -2590.4]], soilZ = 39.35; s.prism(bed, 37.6, soilZ + .15, rock, { solid: true, top: soil }); for (let i = 0; i < 34; i++) bush(s, 530.4 + rnd(i, 21) * 6.4, -2568.6 - rnd(i, 22) * 20.6, soilZ + .1, .5 + rnd(i, 23) * .4, .5 + rnd(i, 24) * .6, leaf[i % 3]);
  // what stands on the plaza: tables for table tennis, long blocks to sit on, boxes with plants, lamps
  const u = -.0205; for (const [x, y] of [[541, -2514], [541, -2521.5], [548.5, -2517.8]]) { s.box(x, y, Z + .7, 2.74, 1.525, .06, table, u); s.box(x, y, Z + .761, .03, 1.7, .15, steel, u); for (const e of [-.8, .8]) s.box(x + e, y, Z, .16, 1, .7, concrete, u); s.solid([[x - 1.37, y - .76], [x + 1.37, y - .76], [x + 1.37, y + .76], [x - 1.37, y + .76]], Z + .76); }
  for (const [x, y, l, w] of [[553.6, -2532, .55, 5], [553.4, -2544, .55, 5], [538.6, -2540, .55, 5], [546, -2583, 5, .55]]) { s.box(x, y, Z, l, w, .46, concrete, u); s.solid([[x - l / 2, y - w / 2], [x + l / 2, y - w / 2], [x + l / 2, y + w / 2], [x - l / 2, y + w / 2]], Z + .46); }
  for (const [x, y] of [[546, -2532], [546, -2545], [546, -2558], [552, -2575], [543, -2575]]) { s.prism([[x - 1.1, y - 1.1], [x + 1.1, y - 1.1], [x + 1.1, y + 1.1], [x - 1.1, y + 1.1]], Z - .1, Z + .6, concrete, { solid: true, top: soil }); for (const [i, [a, b]] of [[-.5, -.5], [.5, -.45], [-.45, .5], [.5, .5]].entries()) bush(s, x + a, y + b, Z + .55, .5, .4 + rnd(i, Math.round(-y)) * .5, leaf[i % 3]); }
  for (const [x, y] of [[534, -2506], [559.5, -2506], [534, -2530], [554, -2538], [537.5, -2556], [553.5, -2558.5], [557.5, -2571], [541, -2588]]) post(s, x, y, Z);
  // the parking level below: openings with bars and a door, on the north and west fronts
  const north = frame(EDGE[15], EDGE[0]), west = frame(EDGE[0], EDGE[1]); for (let i = 0; i < 6; i++) { const a = 1.6 + i * 4.9; if (i === 2) { F.block(north, a - .2, 32, a + 4.2, 35.3, 0, .1, cap); F.rect(north, a, 32, a + 4, 35.1, .12, grille); } else { F.block(north, a - .12, 34.5, a + 3.72, 36.6, 0, .08, cap); F.rect(north, a, 34.62, a + 3.6, 36.48, .1, grille); } } for (let i = 0; i < 3; i++) { F.block(west, 2.4 + i * 5.2, 36.4, 6 + i * 5.2, 37.6, 0, .08, cap); F.rect(west, 2.5 + i * 5.2, 36.5, 5.9 + i * 5.2, 37.5, .1, grille); }
  fine[1] = (E, d) => {
    const slats = (g, u0, z0, u1, z1) => { const n = Math.round((z1 - z0) / .26); for (let k = 1; k < n; k++) E.block(g, u0, z0 + k * .26 - .05, u1, z0 + k * .26 + .05, .1, .15, slat, { ends: false }); };
    for (let i = 0; i < 6; i++) { const a = 1.6 + i * 4.9; if (i === 2) slats(north, a, 32, a + 4, 35.1); else slats(north, a, 34.62, a + 3.6, 36.48); } for (let i = 0; i < 3; i++) slats(west, 2.5 + i * 5.2, 36.5, 5.9 + i * 5.2, 37.5);
    const f = frame([561.2, -2567.05], [556.1, -2566.98]), t = 'HELENA GUTTERIDGE PLAZA', h = .17; letters(E, f, t, 1.05, 38.72, h, .02, gold); E.block(f, 1.05, 37.95, 1.6, 38.5, 0, .03, bronze); for (let i = 0; i < 6; i++) E.block(f, 1.12, 38.04 + i * .065, 1.53 - (i % 3) * .05, 38.062 + i * .065, .03, .036, relief);
    hand(d, [557.05, -2566.75, foot(y1)], [555.5, -2566.75, Z], dark); hand(d, [557.05, -2561.55, foot(y0)], [555.5, -2561.55, Z], dark); hand(d, [527.6, -2557.2, s.height([527.6, -2557])], [527.6, -2561.5, Z], dark);
  };
}
