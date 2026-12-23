// Lions Gate Bridge, measured in the federal laser scan of 2018: towers, cables, supports, railings and the two lions all
// stand where the scan has them. The road itself is mapped ground (see "decks" in landmarks.json); this adds the structure.
// Sizes that agree with it: main span 473 m, towers 111 m. Colours: photos on Wikimedia Commons, 2006 to 2011.
// Guesses: how far apart the hangers are, the bracing of the trusses, how the lane lines are painted, and the supports north of 1350 m.
import * as THREE from 'three';
import { FINISH } from '../../../src/world/site.js';

const steel = { c: '#2f5e4c', r: .55, m: .1 }, dark = { c: '#28503f', r: .6, m: .1 }, cable = { c: '#4a5c55', r: .6, m: .2 }, lace = { c: '#2f5e4c', r: .55, finish: FINISH.bars };
const stone = { c: '#a9a69c', r: .92, finish: FINISH.concrete }, path = { c: '#8f9090', r: .9, finish: FINISH.concrete }, pearl = { c: '#fff3d6', r: .3, glow: 1 }, amber = { c: '#ffd9a0', r: .3, glow: 1 }, red = { c: '#ff3a2a', r: .4, glow: 1 }, black = { c: '#1d2223', r: .5 }, yellow = { c: '#c9a13c', r: .7 };

// Along the bridge: s metres north of where the road leaves the park, v metres to the left of the centre line.
const X0 = -1513.1, Y0 = 3027.9, UX = .5167363, UY = .8561446, PANEL = 8.59, CABLE = 6.1, SOUTH = 224.5, NORTH = 697;
const on = (s, v, z) => [X0 + UX * s - UY * v, Y0 + UY * s + UX * v, z];
export const at = { x: -1111, y: 3693, radius: 900 };

// height of the main cables: a curve through the scan between the towers, one down each side, then straight into the ground
function cableAt(s) {
  if (s < 30) return 51.5 + (s - 25) * .58; if (s > 884) return 56 - (s - 884) * .4594;
  if (s >= SOUTH && s <= NORTH) return 72.6 + 46 * ((s - 460.75) / 236.25) ** 2;
  const d = s < SOUTH ? SOUTH - s : s - NORTH; return s < SOUTH ? 118.6 - .5076 * d + .000895 * d * d : 118.6 - .5034 * d + .000905 * d * d;
}

export function build(site) {
  const deck = (s) => { const [x, y] = on(s, 0); return site.terrain.deck(x, y) ?? site.terrain.ground(x, y) + .15; }, ground = (s, v) => { const [x, y] = on(s, v); return site.terrain.ground(x, y); };
  // a straight beam with a flat top, w wide and h high, between two points [s, v, z]
  const beam = (a, b, w, h, style = steel) => {
    const A = on(...a), B = on(...b), d = [0, 1, 2].map((k) => B[k] - A[k]), l = Math.hypot(...d), f = Math.hypot(d[0], d[1]); let side = f > l * .05 ? [-d[1] / f, d[0] / f, 0] : [-UY, UX, 0]; const up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]].map((q) => q / l);
    const c = (P, i, j) => [0, 1, 2].map((k) => P[k] + side[k] * i * w / 2 + up[k] * j * h / 2), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    R.forEach(([i, j], k) => { const [m, n] = R[(k + 1) % 4]; site.panel(c(A, i, j), c(A, m, n), c(B, m, n), c(B, i, j), style); });
  };
  const rect = (s0, s1, v0, v1) => [[s0, v0], [s1, v0], [s1, v1], [s0, v1]].map(([s, v]) => on(s, v).slice(0, 2));
  const block = (s0, s1, v0, v1, z0, z1, style = stone, solid = true) => site.prism(rect(s0, s1, v0, v1), z0, z1, style, { solid });
  // a leg that gets thinner towards the top; each end is [s, v, z, half length, half width]
  const leg = (a, b, style = steel) => { const ring = ([s, v, z, l, w]) => [[-l, -w], [l, -w], [l, w], [-l, w]].map(([i, j]) => on(s + i, v + j, z)), A = ring(a), B = ring(b); A.forEach((p, i) => { const j = (i + 1) % 4; site.panel(p, A[j], B[j], B[i], style); }); };
  const wall = (s0, s1, v0, v1, top) => site.solid(rect(s0, s1, v0, v1), top);

  // --- towers ----------------------------------------------------------------------------------------------------------
  for (const [s, base] of [[SOUTH, -4], [NORTH, 0]]) {
    const c = (z) => 10.35 - (z - 8) * .0377, inner = (z) => c(z) - .85, X = (z0, z1) => { for (const e of [1, -1]) for (const o of [-1, 1]) beam([s + o, e * inner(z0), z0], [s + o, -e * inner(z1), z1], .35, .75); };
    block(s - 9, s + 11, -22, 22, base, 3.3); for (const e of [1, -1]) {
      block(s - 6.5, s + 7, ...[e * 5.5, e * 15.5].sort((a, b) => a - b), 3, 6); block(s - 6, s + 6.5, ...[e * 6, e * 15].sort((a, b) => a - b), 6, 7.4, stone, false);
      leg([s, e * c(7), 7, 2.9, .95], [s, e * c(60), 60, 1.75, .9]); leg([s, e * c(60), 60, 1.75, .9], [s, e * c(117), 117, 1.25, .8]); wall(s - 1.8, s + 1.8, ...[e * 7.45, e * 9.3].sort((a, b) => a - b), 118);
      leg([s, e * 6.15, 115.4, 1.9, 1.9], [s, e * 6.15, 115.8, 1.9, 1.9], dark); block(s - 1.9, s + 1.9, e * 6.15 - 1.9, e * 6.15 + 1.9, 115.4, 115.8, dark, false); block(s - 2.2, s + 2.2, e * 6.15 - .7, e * 6.15 + .7, 117, 119.2, dark, false); site.box(...on(s, e * 6.15, 119.2), .5, .5, .5, red);
    }
    X(12, 37); X(37.5, 55); X(77, 95.8); X(97.8, 114.6); for (const [z, h] of [[11.2, 1.6], [37.2, 1.2], [56, 1.5]]) beam([s, -inner(z), z], [s, inner(z), z], 2.2, h);
    // the arch over the road and the curved strut at the very top
    const N = 10, curved = (z, lo, hi) => { const w = inner(z), L = Array.from({ length: N + 1 }, (_, k) => { const t = k / N * 2 - 1; return [t * w, lo(t), hi(t)]; }); for (let k = 0; k < N; k++) { const [v0, a0, b0] = L[k], [v1, a1, b1] = L[k + 1]; for (const o of [-1.1, 1.1]) site.panel(on(s + o, v0, a0), on(s + o, v1, a1), on(s + o, v1, b1), on(s + o, v0, b0), steel); for (const [p, q] of [[a0, a1], [b0, b1]]) site.panel(on(s - 1.1, v0, p), on(s + 1.1, v0, p), on(s + 1.1, v1, q), on(s - 1.1, v1, q), steel); } };
    curved(73, (t) => 73.5 - 2.6 * Math.abs(t) ** 2.6, (t) => 75 + .75 * t * t); curved(116, () => 115.4, (t) => 117.6 - .5 * t * t); site.rod(on(s, 0, 117.6), on(s, 0, 121), .06, dark, 4); site.box(...on(s, 0, 121), .4, .4, .4, red);
    // signs over the three lanes
    beam([s - 2, -inner(67), 67.7], [s - 2, inner(67), 67.7], .3, .4, dark); for (const v of [-3.6, 0, 3.6]) site.box(...on(s - 2.1, v, 66.2), .3, 1.1, 1.1, black, Math.atan2(UY, UX));
    // paths swing out around the legs
    for (const e of [1, -1]) { beam([s - 6, e * 12.2, deck(s - 6) - .9], [s + 5.4, e * 12.2, deck(s + 5.4) - .9], .3, 1, dark); for (const o of [-5, 0, 4.6]) beam([s + o, e * 8, deck(s + o) - 2.4], [s + o, e * 12, deck(s + o) - .8], .3, .5, dark); }
  }

  // --- main cables with their lights, and the hangers ------------------------------------------------------------------
  const stops = [25]; for (let s = 30; s < SOUTH - 3; s += (SOUTH - 30) / 23) stops.push(s); for (let k = 0; k <= 55; k++) stops.push(SOUTH + k * PANEL); for (let k = 1; k <= 22; k++) stops.push(NORTH + k * 187 / 22); stops.push(921.5, 955, 988);
  for (const v of [-CABLE, CABLE]) stops.forEach((s, i) => {
    const z = cableAt(s); if (i) site.rod(on(stops[i - 1], v, cableAt(stops[i - 1])), on(s, v, z), .19, cable, 6); if (s < 34 || s > 880) return;
    const low = deck(s) - .6; if (z - low > 1.4 && Math.abs(s - SOUTH) > 3 && Math.abs(s - NORTH) > 3) site.rod(on(s, v, low), on(s, v, z), .04, cable, 3); site.kit.add(new THREE.OctahedronGeometry(.16), pearl, ...((p) => [p[0], p[2], -p[1]])(on(s, v, z + .42))); site.lamp(...on(s, v, z + .42), 9, { reach: 3, power: 0 });
  });

  // --- trusses under the hanging part, plate girders under the rest -----------------------------------------------------
  const panels = Math.round((884 - 34) / PANEL), S = (k) => 34 + k * (884 - 34) / panels;
  for (let k = 0; k < panels; k++) { const a = S(k), b = S(k + 1), za = deck(a), zb = deck(b); beam([a, -8.2, za - .85], [a, 8.2, za - .85], .3, .8, dark); for (const v of [-CABLE, CABLE]) { beam([a, v, za - .8], [b, v, zb - .8], .4, .5); if (ground(a, v) > za - 5) continue; beam([a, v, za - 4], [b, v, zb - 4], .4, .45); beam([a, v, za - 4], [a, v, za - .8], .25, .3); beam(k % 2 ? [a, v, za - 4] : [a, v, za - .8], k % 2 ? [b, v, zb - .8] : [b, v, zb - 4], .28, .3); } beam([a, -CABLE, za - 4], [a, CABLE, za - 4], .25, .3, dark); }
  for (let s = 884; s < 1536; s += 8.15) { const b = Math.min(s + 8.15, 1537), za = deck(s), zb = deck(b); for (const v of [-4.2, 5]) beam([s, v, za - 2.1], [b, v, zb - 2.1], .45, 2.4); beam([s, -7.2, za - .8], [s, 8, za - .8], .25, .7, dark); beam([s, -4.2, za - 2.9], [s, 5, za - 2.9], .2, .3, dark); }

  // --- supports of the north approach -----------------------------------------------------------------------------------
  const bent = (s, { half = 4.2, l = .5, w = .4 } = {}) => {
    const top = deck(s) - 3.3, g = Math.min(ground(s, -6), ground(s, 6)), foot = g + 2.4, out = (z) => half + (top - z) * .045, levels = Math.max(1, Math.round((top - foot) / 13)), z = (k) => foot + (top - foot) * k / levels;
    for (const e of [1, -1]) { const v = .4 + e * out(foot); block(s - 1.5, s + 1.5, v - 1.3, v + 1.3, g - 1, foot); leg([s, v, foot, l * 1.5, w * 1.2], [s, .4 + e * out(top), top, l, w]); }
    for (let k = 0; k <= levels; k++) { beam([s, .4 - out(z(k)), z(k) - .2], [s, .4 + out(z(k)), z(k) - .2], .4, .5); if (k < levels) for (const e of [1, -1]) beam([s, .4 + e * out(z(k)), z(k)], [s, .4 - e * out(z(k + 1)), z(k + 1)], .22, .3); }
    return { z, levels, out };
  };
  bent(884, { half: 6.6, l: 1, w: .6 }); for (const s of [921.5, 958.5, 1042.5, 1075, 1159, 1193, 1264, 1289, 1314, 1338.5, 1363, 1387.5, 1412, 1436.5, 1461, 1485.5, 1510]) bent(s);
  for (const [a, b] of [[990.5, 1008], [1109, 1126], [1221.5, 1235]]) { const A = bent(a), B = bent(b); for (const e of [1, -1]) for (let k = 0; k < A.levels; k++) { beam([a, .4 + e * A.out(A.z(k)), A.z(k)], [b, .4 + e * B.out(B.z(k + 1)), B.z(k + 1)], .25, .35); beam([b, .4 + e * B.out(B.z(k)), B.z(k)], [a, .4 + e * A.out(A.z(k + 1)), A.z(k + 1)], .25, .35); beam([a, .4 + e * A.out(A.z(k + 1)), A.z(k + 1)], [b, .4 + e * B.out(B.z(k + 1)), B.z(k + 1)], .35, .5); } }
  // the concrete block that holds the north end of the cables
  block(987.3, 1012.5, -10.8, 11.7, 1, 11.4); for (const [a, b, c, d] of [[987.3, 1012.5, -10.8, -10.2], [987.3, 1012.5, 11.1, 11.7], [987.3, 988, -10.8, 11.7], [1011.8, 1012.5, -10.8, 11.7]]) block(a, b, c, d, 11.4, 12.8, stone, false);

  // --- on the deck: paths, the barrier beside the road, railings, lamps -------------------------------------------------
  const around = (s) => Math.max(...[SOUTH, NORTH].map((t) => { const d = Math.max(0, t - 5.5 - s, s - t - 5); return d < 2.5 ? 1 - d / 2.5 : 0; })), edge = (s, e) => (s < 884 ? e * 8.35 : e > 0 ? 8.15 : -7.45) + e * around(s) * 3.95, inside = (s, e) => (s < 884 ? e * 5.6 : e > 0 ? 5.85 : -5.2);
  const marks = new Set([31, 1532]); for (let s = 34.4; s < 1530; s += PANEL) marks.add(s); for (const t of [SOUTH, NORTH]) for (const o of [-8, -5.5, -1.9, 1.9, 5, 7.5]) marks.add(t + o); const run = [...marks].sort((a, b) => a - b);
  for (let i = 0; i < run.length - 1; i++) for (const e of [1, -1]) {
    const a = run[i], b = run[i + 1]; if (b - a < .05) continue; const za = deck(a), zb = deck(b), E = [edge(a, e), edge(b, e)], I = [inside(a, e), inside(b, e)], q = (v0, v1, z0, z1, style, target) => site.panel(on(a, v0, za + z0), on(b, v1, zb + z0), on(b, v1, zb + z1), on(a, v0, za + z1), style, target);
    const flat = (v0, v1, w0, w1, z, style) => { const p = [on(a, v0, za + z), on(b, v1, zb + z), on(b, w1, zb + z), on(a, w0, za + z)]; site.panel(...((e > 0) ? p : p.reverse()), style); };
    flat(I[0] + e * .2, I[1] + e * .2, E[0], E[1], .045, path); q(I[0] - e * .2, I[1] - e * .2, 0, .72, steel); q(I[0] + e * .2, I[1] + e * .2, 0, .72, steel); flat(I[0] - e * .2, I[1] - e * .2, I[0] + e * .2, I[1] + e * .2, .72, steel);
    q(E[0], E[1], .1, 1.25, lace, site.lace); beam([a, E[0], za + 1.32], [b, E[1], zb + 1.32], .1, .09); q(E[0] + e * .06, E[1] + e * .06, -1.55, .1, dark); for (const [v, w, h] of [[I[0], I[1], .75], [E[0], E[1], 1.35]]) { const A = on(a, v), B = on(b, w); site.rails.push(A[0], A[1], B[0], B[1], Math.max(za, zb) + h, Math.min(za, zb) - .4); }
    const n = Math.max(1, Math.round((b - a) / 2.15)); for (let k = 0; k < n; k++) { const t = k / n, v = E[0] + (E[1] - E[0]) * t, z = za + (zb - za) * t, s = a + (b - a) * t; beam([s, v, z], [s, v, z + 1.32], .07, .1); }
  }
  // three lanes; the middle one changes direction, so both of its lines are broken yellow pairs
  for (let s = 34; s < 1530; s += 9) for (const v of [-1.95, -1.75, 1.75, 1.95]) { const a = deck(s) + .035, b = deck(s + 3) + .035, c = s < 884 ? 0 : .35; site.panel(on(s, v + c - .05, a), on(s + 3, v + c - .05, b), on(s + 3, v + c + .05, b), on(s, v + c + .05, a), yellow); }
  const lamp = (s, e) => { const v = edge(s, e) + e * .12, z = deck(s), f = [s, v - e * .35, z + 7.6]; site.rod(on(s, v, z - .6), on(...f), .075, steel, 5).rod(on(...f), on(s, v - e * 2, z + 8.1), .05, steel, 4); site.box(...on(s, v - e * 2.2, z + 7.98), .3, .75, .14, amber, Math.atan2(UY, UX)); site.lamp(...on(s, v - e * 2.2, z + 7.9), 7.9, { reach: 26, power: 1.3 }); };
  for (const e of [1, -1]) { for (let s = 60; s < 880; s += 34.4) if (around(s) < .1) lamp(s, e); for (let s = 887; s < 1530; s += 33.4) lamp(s, e); }

  // --- the park end: pylons, low walls and the two lions ----------------------------------------------------------------
  for (const e of [1, -1]) {
    const z = deck(6), g = (s, v) => ground(s, v) - 1, B = (s0, s1, v0, v1, h, style) => block(s0, s1, ...[e * v0, e * v1].sort((a, b) => a - b), g(s0, e * v0), z + h, style);
    B(5.2, 9.9, 7.4, 10.4, 6.4); B(5.5, 9.6, 7.7, 10.1, 7.3); B(5.9, 9.2, 8.1, 9.7, 8); B(9.9, 18.6, 9.4, 9.9, 2.9); B(18.6, 21.2, 6, 9.3, 3); B(21.2, 24.6, 6, 7.4, 1.35); B(1, 5.2, 7.5, 9.6, 1.05); lion(site, on(4.6, e * 8.55, z + 1.05));
  }
  site.floats(...on(SOUTH, 0).slice(0, 2), 14, 121).floats(...on(NORTH, 0).slice(0, 2), 14, 121);
}

// A lion lying down with its head up and its paws forward, facing the park; in plain blocks as the real ones are carved.
function lion(site, [x, y, z]) {
  const f = [-UX, -UY], n = [-f[1], f[0]], P = (u, w, h) => [x + f[0] * u + n[0] * w, z + h, -(y + f[1] * u + n[1] * w)], ring = (u, w, h0, h1, k = .72) => [[-w, h0], [w, h0], [w, h0 + (h1 - h0) * .6], [w * k, h1], [-w * k, h1], [-w, h0 + (h1 - h0) * .6]].map(([a, h]) => P(u, a, h)), pale = { c: '#b7b3a7', r: .9, finish: FINISH.concrete };
  const loft = (rows) => site.kit.loft(rows, pale, { closed: true, caps: true });
  loft([ring(0, .42, 0, .75), ring(.35, .62, 0, 1.12), ring(1.2, .56, 0, 1.05), ring(2, .6, 0, 1.45), ring(2.5, .62, .1, 1.75), ring(2.7, .45, .5, 1.6)]);                 // body and chest
  loft([ring(2, .42, 1.2, 2.25), ring(2.25, .72, 1, 2.6), ring(2.6, .68, 1.05, 2.62), ring(2.85, .42, 1.3, 2.45)]); loft([ring(2.8, .3, 1.5, 2.3), ring(3.1, .26, 1.5, 2.1), ring(3.25, .2, 1.55, 1.95)]);      // mane, face
  for (const e of [-1, 1]) { const paw = (u, w, h) => [[-w, 0], [w, 0], [w, h], [-w, h]].map(([a, q]) => P(u, e * .42 + a, q)); loft([paw(1.9, .2, .5), paw(3.3, .19, .36), paw(3.55, .2, .26)]); const hind = (u, h) => [[.3, 0], [.78, 0], [.72, h], [.3, h]].map(([a, q]) => P(u, e * a, q)); loft([hind(.1, .5), hind(.6, .95), hind(1.2, .6), hind(1.5, .25)]); }
}
