// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 1075 West Georgia Street (1968, Arthur Erickson and Geoffrey Massey), built for a forestry company: two slabs of rough concrete, side by
// side and shifted, joined by a core. Their walls carry the floors, so they get thinner from the ground to the roof, and every window is a
// square pane set deep into them. In front a plaza below the street with four pools, behind it a low block under ivy with trees on its roof.
// Sources: the 2016 federal laser scan: outlines, roof (129.6 m), one sill every 3.503 m, how the walls lean (1.2 m over the height), grooves in the
// end walls, the hollow in the roof, pools, beams, steps, planters, trees. Read 2026-12-25: Wikipedia, MacMillan Bloedel Building: 16 and 14
// bays of ten feet, panes of 7 by 7 feet, floors 42 feet wide, walls from ten feet to one; historicplaces.ca, no. 8781: plaza, pools, paving, rough
// garage walls under vines, a black pine; Heritage Site Finder (Vancouver Heritage Foundation), 1075 W Georgia St. Photos on Wikimedia Commons, looked at
// 2026-12-25: "MacMillan Bloedel Building 1075 West Georgia Vancouver BC CA IM2 0774.JPG" and "... 0779.JPG", Unixandthings, 2012: louvres
// below a blank frieze, ivy, conifers, four entrances with slanting glass. Guessed: the core without windows, the lobby's inside, small parts of
// the roof garden, the garage gate, what a tapestry in the lobby looks like (plain here). 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, near, pick, rnd } from '../../../src/world/front.js';
import { room } from '../../../src/world/lobby.js';
import { ivy } from '../../../src/world/ivy.js';

const concrete = { c: '#918f88', r: .92, finish: FINISH.concrete }, shade = { c: '#7f7d76', r: .95, finish: FINISH.concrete }, reveal = { c: '#898780', r: .92 }, roof = { c: '#85827a', r: .95 }, louvre = { c: '#2c2b29', r: .7, finish: FINISH.slats }, gate = { c: '#4a4c4b', r: .6, finish: FINISH.slats }, steel = { c: '#b4b6b5', r: .3, m: .6 }, iron = { c: '#3a3a38', r: .6, m: .3 };
const panes = [{ c: '#8d8262', r: .1, m: .3, glow: .75 }, { c: '#26333d', r: .05, m: .5 }, { c: '#2e3d49', r: .05, m: .5 }, { c: '#202a32', r: .06, m: .5 }, { c: '#35454f', r: .06, m: .45 }], clear = { c: '#a9c4c0' }, water = { water: true, c: '#2b3d38', r: .07 }, paver = { c: '#a5a5a3', r: .8, finish: FINISH.slabs }, rough = { c: '#87847a', r: .95, finish: FINISH.pebble }, soil = { c: '#4a3b2c', r: 1 }, lawn = { c: '#5d7044', r: 1 };

// s runs along Georgia Street to the south-east, t away from it to the north-east, towards the harbour
const O = [-90, 134], CO = .70649, SI = -.70772, pt = (s, t, z) => { const p = [O[0] + s * CO - t * SI, O[1] + s * SI + t * CO]; if (z !== undefined) p.push(z); return p; };
const box = (s0, t0, s1, t1) => [pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)], wall = (s0, t0, s1, t1) => frame(pt(s0, t0), pt(s1, t1));
export const at = { x: -76, y: 155, radius: 62 };

const BAY = 3.05, PIER = .46, SILL = 36.15, UP = 3.503, ROWS = 26, PANE = 2.13, TOP = 130.35, ROOF = 129.55, LINTEL = 35, HEAD = 33.6, FLOOR = 29.35, LOW = 35.55, first = -16.9;
// how far the concrete stands out before the glass: two feet of lean over the height, and a spread foot below the first floor
const out = (z) => z > LINTEL ? .27 + (TOP - z) / (TOP - LINTEL) * 1.22 : 1.49 + (LINTEL - z) / (LINTEL - FLOOR) * .66;
// The two slabs: [s0, s1] and the planes of the glass on their long sides
const FRONT = { s: [-17.5, 32.25], t: [-15.73, -2.7] }, BACK = { s: [-29.7, 13.9], t: [4.9, 17.85] };

export function build(s) {
  const F = new Front(s).glass(clear);
  tower(s, F); block(s, F); plaza(s, F); F.done(); green(s);
}

// one long side: piers from the ground to the roof, between them bands, slanting sills and square panes. `e` is the way to the first pier
function side(F, f, e, n, id, { foot = FLOOR - 1, ground = true, back = .55 } = {}) {
  const q = F.quad.bind(F), knots = [...(ground ? [foot, LINTEL] : [foot]), TOP], opening = [];
  for (let i = 0; i <= n; i++) {
    const c = e + i * BAY, a = i ? c - PIER : 0, b = i < n ? c + PIER : f.l; if (i < n) opening.push([b, b + BAY - 2 * PIER]);
    for (let k = 0; k < knots.length - 1; k++) {
      const [z0, z1] = [knots[k], knots[k + 1]], [d0, d1] = [out(z0), out(z1)]; q(f(a, z0, d0), f(b, z0, d0), f(b, z1, d1), f(a, z1, d1), concrete);
      if (i < n) q(f(b, z0, d0), f(b, z0, 0), f(b, z1, 0), f(b, z1, d1), reveal); if (i) q(f(a, z0, 0), f(a, z0, d0), f(a, z1, d1), f(a, z1, 0), reveal);
    }
  }
  opening.forEach(([a, b], i) => {
    for (let k = 0; k <= ROWS; k++) {
      const hi = k < ROWS ? SILL + k * UP : TOP, lo = k ? SILL + (k - 1) * UP + PANE : ground ? LINTEL : LOW - .1, [d0, d1] = [out(lo), out(hi)];
      q(f(a, lo, d0), f(b, lo, d0), f(b, hi, d1), f(a, hi, d1), concrete); if (k || !ground) q(f(a, lo, 0), f(b, lo, 0), f(b, lo, d0), f(a, lo, d0), reveal); else q(f(a, HEAD, 0), f(b, HEAD, 0), f(b, lo, d0), f(a, lo, d0), reveal);
      if (k < ROWS) q(f(a, hi, d1), f(b, hi, d1), f(b, hi, 0), f(a, hi, 0), reveal).rect(f, a, hi, b, hi + PANE, k === ROWS - 1 ? .1 : 0, k === ROWS - 1 ? louvre : pick(panes, .2, id, i, k));
    }
  });
  const d = out(TOP); q(f(0, TOP, d), f(f.l, TOP, d), f(f.l, TOP, d - back), f(0, TOP, d - back), concrete).quad(f(f.l, ROOF, d - back), f(0, ROOF, d - back), f(0, TOP, d - back), f(f.l, TOP, d - back), shade);
}

// one short side, blank: two raised panels with a groove between them. It follows the lean of both long sides
function end(F, at, sign, [t0, t1], panels) {
  const f = sign > 0 ? wall(at, 0, at, 1) : wall(at, 0, at, -1), g = (t) => t * sign, cut = (z) => [g(t0 - out(z)), g(t1 + out(z))].sort((a, b) => a - b);
  for (const [z0, z1] of [[FLOOR - 3, LINTEL], [LINTEL, TOP]]) { const [a, b] = cut(z0), [c, d] = cut(z1); F.quad(f(a, z0), f(b, z0), f(d, z1), f(c, z1), concrete); }
  for (const p of panels) { const [a, b] = p.map(g).sort((x, y) => x - y); F.block(f, a, FLOOR - 3, b, TOP, 0, .37, concrete, { under: false }); }
  const [c, d] = cut(TOP); F.quad(f(c, TOP), f(d, TOP), f(d, TOP, -.5), f(c, TOP, -.5), concrete).quad(f(d, ROOF, -.5), f(c, ROOF, -.5), f(c, TOP, -.5), f(d, TOP, -.5), shade);
}

function tower(s, F) {
  const [a0, a1] = FRONT.s, [b0, b1] = BACK.s, [f0, f1] = FRONT.t, [g0, g1] = BACK.t;
  side(F, wall(a0, f0, a1, f0), first - a0, 16, 1); side(F, wall(a1, f1, 13.24, f1), a1 - 31.9, 6, 2); side(F, wall(b0, g0, -16.6, g0), .45, 4, 3); side(F, wall(b1, g1, b0, g1), .45, 14, 4, { foot: LOW - .1, ground: false });
  end(F, a1, 1, FRONT.t, [[-14.8, -10.9], [-8.2, -4.2]]); end(F, a0, -1, FRONT.t, [[-14.8, -11.3], [-8.4, -5]]); end(F, b1, 1, BACK.t, [[6.7, 10.5], [12.7, 16.6]]); end(F, b0, -1, BACK.t, [[7, 10.4], [12.6, 15.8]]);
  // plain strips where the slabs run past the core, with the same lean
  for (const [x0, y, x1] of [[-16.6, g0, -15.9], [12.3, g0, b1], [13.24, f1, 12.3], [-15.9, f1, a0]]) { const f = wall(x0, y, x1, y); for (const [z0, z1] of [[FLOOR - 3, LINTEL], [LINTEL, TOP]]) F.quad(f(0, z0, out(z0)), f(f.l, z0, out(z0)), f(f.l, z1, out(z1)), f(0, z1, out(z1)), concrete); }
  { const f = wall(b1, g1, P1 - .3, g1); F.quad(f(0, FLOOR - 3, out(FLOOR)), f(f.l, FLOOR - 3, out(FLOOR)), f(f.l, LOW, out(LOW)), f(0, LOW, out(LOW)), concrete); }
  // the core between them
  for (const [x, w] of [[12.36, wall(12.36, f1 - .5, 12.36, g0 + .5)], [-16, wall(-16, g0 + .5, -16, f1 - .5)]]) { F.rect(w, 0, FLOOR - 3, w.l, TOP, 0, concrete); const i = x > 0 ? wall(x - .55, g0, x - .55, f1) : wall(x + .55, f1, x + .55, g0); F.rect(i, 0, ROOF, i.l, TOP, 0, shade).flat(box(Math.min(x, x > 0 ? x - .55 : x + .55), f1, Math.max(x, x > 0 ? x - .55 : x + .55), g0).map((p) => [...p, TOP]), concrete); }
  // roofs, with a hollow for machines in the one at the back
  const [w0, w1, h0, h1, deep] = [-1.6, 11.6, 6, 16.9, 125.1], flat = (x0, y0, x1, y1, z = ROOF) => F.flat(box(x0, y0, x1, y1).map((p) => [...p, z]), roof);
  flat(a0, f0, a1, f1); flat(-16, f1, 12.36, g0); flat(b0, g0, w0, g1); flat(w1, g0, b1, g1); flat(w0, g0, w1, h0); flat(w0, h1, w1, g1); flat(w0, h0, w1, h1, deep);
  for (const p of [wall(w0, h1, w0, h0), wall(w1, h0, w1, h1), wall(w0, h0, w1, h0), wall(w1, h1, w0, h1)]) F.quad(p(p.l, deep), p(0, deep), p(0, ROOF), p(p.l, ROOF), shade);
  F.prism(box(3.7, 7.6, 8, 13), deep, 130.4, shade, roof).prism(box(-11, -3.4, 7.7, 5.7), ROOF, 131.82, concrete, roof);
  near(s, pt(4, 8), 330, (d) => {
    const E = new Front(d); for (const [x, y, l, w, h] of [[-.2, 8, 1.6, 2.6, 1.6], [-.2, 13.4, 1.8, 3, 1.4], [9.8, 9.6, 1.6, 4.4, 1.9]]) E.prism(box(x, y, x + l, y + w), deep, deep + h, iron, roof);
    E.prism(box(1.2, 17, 8.2, 17.25), ROOF, 132.4, iron); for (const x of [1.4, 3.6, 5.8, 8]) d.rod(pt(x, 17.5, ROOF), pt(x, 17.5, 133.6), .05, steel, 5); for (const x of [-9, -4, 1, 6]) E.prism(box(x, -1.5, x + 2, .5), 131.82, 132.1, iron, roof); E.done();
  });

  s.solid(box(a0, f0, a1, f1), TOP); s.solid(box(b0, g0, b1, g1), TOP); s.solid(box(-16, f1, 12.36, g0), TOP);
  for (let i = 0; i <= 16; i++) { const c = first + i * BAY; s.solid(box(c - PIER, f0 - out(FLOOR), c + PIER, f0), LINTEL); }
  for (let i = 0; i <= 6; i++) s.solid(box(31.9 - i * BAY - PIER, f1, 31.9 - i * BAY + PIER, f1 + out(FLOOR)), LINTEL); for (let i = 0; i <= 4; i++) s.solid(box(b0 + .45 + i * BAY - PIER, g0 - out(FLOOR), b0 + .45 + i * BAY + PIER, g0), LINTEL);

  // the lobby behind the piers, with four entrances from the bridge between the pools; the other ground floors are dark glass
  const f = wall(first, f0, 31.9, f0), doors = [3, 4, 5, 6].map((k) => (k + .5) * BAY - 1.13);
  room(F, s, f, 0, f.l, FLOOR, HEAD, { deep: 6.5, id: 5, d: 0, doors, bay: BAY, lamps: 6.1, land: () => FLOOR, rail: 2.5 });
  for (const [w, n, id] of [[wall(31.9, f1, 13.6, f1), 6, 6], [wall(b0 + .45, g0, b0 + .45 + 4 * BAY, g0), 4, 7]]) for (let i = 0; i < n; i++) F.rect(w, i * BAY + PIER, FLOOR - 1, (i + 1) * BAY - PIER, HEAD, 0, pick(panes, .4, id, i));
  near(s, pt(-1.6, -17), 120, (d) => {
    const E = new Front(d).glass(clear); for (const k of [3, 4, 5, 6]) { const a = k * BAY + PIER, b = a + PANE; E.quad(f(a, HEAD - .15, .1), f(b, HEAD - .15, .1), f(b, 31.75, 1.85), f(a, 31.75, 1.85), clear); E.quad(f(a, 31.75, 1.85), f(b, 31.75, 1.85), f(b, HEAD - .15, .1), f(a, HEAD - .15, .1), clear); E.bar(f, a, 31.7, b, 31.76, 1.82, 1.88, steel); }
    E.done();
  });
}

// the low block behind: rough walls under a climber, a garden on its roof, the garage below
const [P0, P1, Q0, Q1] = [-30.1, 11.4, 17.6, 55.2], RIM = 36.4;
function block(s, F) {
  const foot = Math.min(...box(P0, Q0, P1, Q1).map((p) => s.height(p))) - 1, W = [wall(P0, Q1, P0, Q0), wall(P1, Q0, P1, Q1)], N = wall(P1, Q1, P0, Q1), a = P1 + 6.2, b = P1 - .4, land = s.height(pt(-3, Q1 + .5));
  for (const w of W) F.rect(w, 0, foot, w.l, RIM, 0, shade);
  F.rect(N, 0, foot, P1 - .4, RIM, 0, shade).rect(N, P1 + 6.2, foot, N.l, RIM, 0, shade).hole(N, b, land - .6, a, RIM, [b + .3, land - .6, a - .3, land + 3], 1.4, { wall: shade, pane: gate });
  F.flat(box(P0, Q0, P1, Q1).map((p) => [...p, LOW]), paver); const ring = box(P0, Q0, P1, Q1); F.parapet(ring, LOW, RIM, concrete, shade, { t: .45, skip: [0] }); s.solid(box(P0, Q0 + .4, P1, Q1), RIM);
  // beds along the edges, a lawn in the middle, a hut
  const bed = (x0, y0, x1, y1, st = soil) => F.prism(box(x0, y0, x1, y1), LOW, st === lawn ? LOW + .12 : LOW + .75, concrete, st); bed(-29.6, 21.5, -21.5, 46); bed(-20.5, 46.5, 10.9, 54.7); bed(3.6, 21.5, 10.9, 45.5); bed(-17, 21.5, -6, 29.5, lawn); bed(-5, 21.5, 2.4, 45.5, lawn);
  F.prism(box(-16.8, 31.2, -7, 37.8), LOW, 39.6, concrete, roof).rect(wall(-16.8, 31.2, -7, 31.2), 3, LOW, 6.8, LOW + 2.6, .02, gate);
  near(s, pt(-9, 37), 150, (d) => { const e = .5; for (const l of [[pt(P0 + e, 19.6, RIM), pt(P0 + e, Q1 - e, RIM), pt(P1 - e, Q1 - e, RIM), pt(P1 - e, 19.6, RIM)]]) d.railing(l, .75, iron, 2.4); });
}

// Pools, beams and paths as the scan shows them. Every line of corners is shared by the pieces on both sides of it
function plaza(s, F) {
  const [f0] = FRONT.t, S = [-23.2, -20.4, -19.4, -8.2, -7.5, 3.9, 4.7, 16, 16.8, 19.2, 20, 34.2, 35.2, 37], POOL = 28.98, wet = (i) => i === 2 || i === 6 || i === 10, last = S.length - 2;
  const T = [[-32, 29.82], [-23.2, 29.62], [-17.9, FLOOR], [f0, FLOOR]], z = (i, k) => i === 0 || i === S.length - 1 ? null : T[k][1];
  for (let k = 0; k < 3; k++) for (let i = 0; i <= last; i++) {
    const c = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]; if (k === 1 && wet(i)) {
      s.ground(box(S[i], T[1][0], S[i + 1], T[2][0]).map((p) => [...p, POOL]), water); const r = box(S[i], T[1][0], S[i + 1], T[2][0]);
      r.forEach((p, j) => { const q = r[(j + 1) % 4], w = frame(q, p), h = j === 0 ? T[1][1] : FLOOR; F.rect(w, 0, POOL - .3, w.l, h, 0, concrete); }); continue;
    }
    if (k === 2 && (i < 2 || i > last - 2)) continue;                       // beside the tower the mapped ground stays
    s.ground(c.map(([a, b]) => pt(S[a], T[b][0], z(a, b))), k === 0 && i % 3 === 1 || k === 2 ? rough : paver);
  }
  s.ground(box(FRONT.s[0] + .2, f0, FRONT.s[1] - .2, f0 + 6.7).map((p) => [...p, FLOOR]), paver);      // and on into the lobby
  // concrete beams along the ends of the pools, to sit on
  for (const i of [1, 3, 5, 7, 9, 11]) { const p = box(S[i], -24, S[i + 1], -17.95); F.prism(p, 29.6, 30.27, concrete, concrete, true).prism(box(S[i] + .15, -22.9, S[i + 1] - .15, -18.2), POOL - .2, 29.6, shade); s.solid(p, 30.27); }
  // the edge to the sidewalk: steps at both sides, between them a long planter with a bench before it
  const st = (a, b) => s.steps(pt(a, -32, 29.82), pt(b, -32, 29.82), pt(a, -33.3), pt(b, -33.3), rough), sill = (a, b) => s.ground([pt(a, -36.4), pt(b, -36.4), pt(b, -33.3), pt(a, -33.3)], paver);
  st(-16.5, -5); st(23, 31); for (const [a, b] of [[-23.4, -16.5], [-16.5, -5], [-5, 23], [23, 31], [31, 36]]) sill(a, b);
  const plant = (a, b, c, d, z) => { F.prism(box(a, b, c, d), 28.8, z, concrete, concrete).flat(box(a + .3, b + .3, c - .3, d - .3).map((p) => [...p, z + .012]), soil); s.solid(box(a, b, c, d), z); };
  plant(-5, -34.9, 23, -33.1, 31.9); plant(-23.6, -34.6, -16.5, -31.6, 31.5); plant(31, -33.6, 36, -31.2, 31.05); F.prism(box(-5, -33.1, 23, -31.6), 28.8, 30.32, concrete); s.solid(box(-5, -33.1, 23, -31.6), 30.32);
  F.prism(box(32.95, -13.6, 34.2, -4.4), 28.8, 30.3, concrete); s.solid(box(32.95, -13.6, 34.2, -4.4), 30.3);
  const leaf = [.05, .1, .025]; for (let x = -4; x < 22.6; x += .85) for (const t of [-34.35, -33.7]) s.shrub(...pt(x + rnd(x, t) * .3, t), 31.85, .42 + rnd(t, x) * .16, .5 + rnd(x, 3) * .25, leaf);
  for (let i = 0; i < 14; i++) s.shrub(...pt(-23 + i % 7, i < 7 ? -34 : -32.3), 31.45, .5, .6 + rnd(i, 8) * .3, leaf); for (let i = 0; i < 5; i++) s.shrub(...pt(31.8 + i * .85, -32.4), 31, .45, .5, leaf);
}

// trees where the scan shows their tops: [s, t, height above the sea, spread]; the climber on the block
function green(s) {
  for (const [a, t, z, r] of [[7.1, 34.8, 46.2, 2.6], [9.2, 30.2, 45.7, 2.6], [3.9, 35.6, 43.6, 1.9], [-23.2, 33.3, 46.1, 2.5], [-26.8, 33.8, 44.7, 2.1], [-26.8, 29.9, 43.4, 2.1]]) s.tree(...pt(a, t), z - LOW - .7, r, 1, LOW + .7);
  for (const [a, t, z, r] of [[-8, 50, 43.8, 2.7], [-13, 53, 43.4, 2.6], [-16.8, 49.6, 43.4, 2.6], [-3, 52, 41.7, 2.3], [1.6, 48.6, 41.6, 2.4], [7.9, 48.6, 41.4, 2.5], [7.8, 43.9, 41.3, 2.2], [-26, 23.4, 41.5, 2.3], [-26.4, 42, 39.6, 1.8], [6.8, 24.4, 40, 1.9]]) s.tree(...pt(a, t), z - LOW - .7, r, 0, LOW + .7);
  s.tree(...pt(-20.6, -33.1), 9.2, 2.6, 1, 31.5);      // the pine in the planter at the corner
  const leaf = [.045, .09, .022]; for (const [x0, y0, x1, y1, n] of [[-29.2, 22, -22, 45.6, 34], [-20, 47, 10.4, 54.2, 44], [4, 22, 10.4, 45, 30]]) for (let i = 0; i < n; i++) s.shrub(...pt(x0 + rnd(i, x0) * (x1 - x0), y0 + rnd(i, y1, 5) * (y1 - y0)), LOW + .7, .5 + rnd(i, 2) * .4, .6 + rnd(i, 9) * .7, leaf);
  const w = (a, b, c, d) => wall(a, b, c, d), G = (a, b) => s.height(pt(a, b)), N = w(P1, Q1, P0, Q1), E = w(P1, Q0, P1, Q1), W = w(P0, Q1, P0, Q0), land = G(-3, Q1 + .5), hang = (z) => Math.min(1.3, .75 + (z - 27) / 14);
  ivy(s, [
    { f: N, u0: -.1, u1: N.l + .1, z0: Math.min(G(P1, Q1 + 1), G(P0, Q1 + 1)) - .1, z1: RIM + .05, holes: [[P1 - .1, land - 1, P1 + 5.9, land + 3]], cover: (u, z) => hang(z) }, { f: W, u0: -.1, u1: W.l + .1, z0: G(P0 - 1, Q1) - .1, z1: RIM + .05, cover: (u, z) => hang(z) }, { f: E, u0: 1, u1: E.l + .1, z0: G(P1 + 1, Q1) - .1, z1: RIM + .05, cover: (u, z) => hang(z) * .95, bare: 'left' },
  ], { foot: 26 });
}
