// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Evergreen Building, 1285 West Pender Street (1980): ten storeys of raw concrete and green glass that step back from the harbour. The edges
// change from floor to floor between a straight slanting line and a row of square corners, and ivy hangs over the terraces.
// Measured in the 2016 federal laser scan: outline of every storey on its grid of 7.8 m, decks 3.5 m apart from 22.9 to 50.9 m, parapets, plant
// room 56.3 m, stair tower 57.7 m, podium 13.0 m, ground.
// From photos (Flickr 2678636089, 9512353869, 9512361625, 9515145768, 104547087, 4078105396, 72002689, 9515142484, 2004 to 2013, only looked
// at): section of the concrete edges, windows, columns, where the ivy hangs, openings of the car park.
// Architect Arthur Erickson, planting Cornelia Hahn Oberlander, ten storeys, finished 1980: historicplaces.ca, place 10822, read 2026-12-24.
// Estimated: width of the panes, the lowest storey, doors, everything indoors. 3D made with: Claude Opus 5.6
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, inset, near, pick, rnd, walls } from '../../../src/world/front.js';

// a runs along West Pender Street from the west corner, b towards the harbour
const T = Math.atan2(-22.7, 50.8), C = Math.cos(T), S = Math.sin(T), pt = (a, b, z) => { const p = [-305.9 + a * C - b * S, 496.1 + a * S + b * C]; if (z !== undefined) p.push(z); return p; };
const M = 7.8, A = -.7, B = 10, END = 56.3, SOUTH = -.5, NORTH = 33.4, FRONT = 34.9, STEP = 3.5, FIRST = 19.4, ROOF = 50.9, PODIUM = 13, UP = .65, IN = .45;
export const at = { x: -272, y: 498, radius: 36 };

const concrete = { c: '#a89d8c', r: .92, finish: FINISH.concrete }, slope = { c: '#8d8273', r: .95, finish: FINISH.concrete }, deck = { c: '#8d877c', r: .95, finish: FINISH.slabs }, frameC = { c: '#b4b6b0', r: .45, m: .3 }, slot = { c: '#2a2723', r: .9 }, soffit = { c: '#8d8476', r: .95 }, shade = { c: '#191a1a', r: 1 }, door = { c: '#4b5552', r: .4, m: .3 }, lamp = { c: '#ffe9bf', r: .4, glow: 1.1 };
const ivy = [{ c: '#42602a', r: .95 }, { c: '#375022', r: .95 }, { c: '#4b6a2c', r: .95 }];
// the first is a room with the light on
const panes = [{ c: '#b3bd9c', r: .16, m: .05, glow: .17 }, { c: '#74a394', r: .07, m: .3 }, { c: '#9dc4b2', r: .13, m: .1 }, { c: '#5b8a7c', r: .07, m: .35 }, { c: '#b2d1bf', r: .15, m: .05 }, { c: '#86b3a1', r: .1, m: .2 }, { c: '#46695f', r: .06, m: .4 }], street = [{ c: '#7d7d6a', r: .16, m: .05, glow: .15 }, { c: '#33443f', r: .06, m: .45 }, { c: '#41574f', r: .06, m: .4 }, { c: '#2b3a36', r: .06, m: .45 }];

// Outlines, counter-clockwise. Straight floors run at 45 degrees across the grid and lose the corner on Pender Street; the others keep to the grid.
const straight = (j) => { const a = A + M * j, top = a + NORTH - B, e = j === 0 ? [[END, FRONT], [top + FRONT - NORTH, FRONT]] : j < 3 ? [[END, FRONT], [top + M, FRONT], [top + M, NORTH], [top, NORTH]] : [[END, NORTH], [top, NORTH]]; return [[a, SOUTH], [END - M, SOUTH], [END, SOUTH + M], ...e, [a, B]]; };
const squares = (j) => { const p = [[A + M * j, SOUTH], [END, SOUTH], [END, NORTH]]; for (let i = 3; i >= 0; i--) p.push([A + M * (i + j), B + M * i], ...(i ? [[A + M * (i + j), B + M * (i - 1)]] : [])); return p; };
const FLOORS = [[FIRST, straight(0)], ...Array.from({ length: 9 }, (_, k) => [FIRST + STEP * (k + 1), k % 2 ? squares(k >> 1) : straight(k >> 1)])];

// where the glass stands on deck k: under the edge of the floor above, as far as the deck itself goes
const room = (k) => k === 0 ? straight(0) : k % 2 ? squares(k >> 1).flatMap((q, i) => i === 1 ? [[END - M, SOUTH], [END, SOUTH + M]] : [q]) : straight(k >> 1).filter(([, b]) => b < NORTH).flatMap((q, i, l) => i === 2 ? [q, [END, NORTH], [A + M * (k >> 1) + NORTH - B, NORTH]] : [q]);

export function build(s) {
  const F = new Front(s);
  FLOORS.forEach(([z, p], k) => { const P = p.map((q) => pt(...q)); edge(F, P, z, k); if (k < 9) windows(F, inset(room(k).map((q) => pt(...q)), IN), z, k); });
  planting(s, F); roof(s, F); below(s, F); F.done(); s.solid(inset(FLOORS[0][1].map((q) => pt(...q)), 3), ROOF);
}

// the concrete edge of a floor: a leaning lower half, an upright one, and the terrace behind it
function edge(F, P, z, k) {
  F.cornice(P, [[-IN, z - .95], [0, z - .36]], slope).cornice(P, [[0, z - .36], [0, z + UP], [-.28, z + UP], [-.28, z]], concrete); F.flat(inset(P, .28).map((q) => [...q, z]), deck);
  if (k === 0 || k % 2 === 0 || k === 3 || k === 5) F.flat(inset(P, IN).map((q) => [...q, z - .95]), soffit, false);
}

// a band of windows under the next floor: panes of about 1.55 m, thin frames, a dark slot above them
function windows(F, Q, z, k) {
  walls(Q).forEach((f, i) => {
    const n = Math.max(1, Math.round(f.l / 1.55)), w = f.l / n; for (let j = 0; j < n; j++) F.rect(f, j * w, z, j * w + w, z + 2.24, 0, pick(panes, .2, k, i, j >> 1, rnd(k, j) < .8 ? 0 : 1));
    for (let j = 0; j <= n; j++) F.bar(f, j * w - .035, z + UP - .1, j * w + .035, z + 2.24, 0, .07, frameC); F.bar(f, 0, z + 2.2, f.l, z + 2.3, 0, .08, frameC).rect(f, 0, z + 2.24, f.l, z + 2.6, -.02, slot);
  });
}

// ivy over the edges towards the harbour, bushes at the ends on Pender Street, a rail on two of the terraces
function planting(s, F) {
  FLOORS.forEach(([z, p], k) => {
    if (!k) return; const P = p.map((q) => pt(...q)); walls(P).forEach((f, i) => {
      const [a, b] = [p[i], p[(i + 1) % p.length]], harbour = a[0] > b[0] && a[1] > 9.9 || a[1] > b[1] + 1 && a[0] === b[0] && b[1] > 9.9, corner = k % 2 === 0 && k < 9 && i === 0;
      if (!harbour && !corner) return; const l = corner ? 4.6 : f.l, n = Math.round(l / .62), w = l / n, y = z + UP, on = (j) => corner || rnd(k, i, j >> 3) >= .22 + (k === 9 ? .5 : 0);
      // heights and hanging lengths belong to the joints, so that one tuft runs into the next and thins out where the row ends
      const joint = (j) => { const r = rnd(k, i, j, 5), whole = j > 0 && j < n && on(j) && on(j - 1) ? 1 : .25; return [j * w, y + (.08 + r * .22) * whole, y - ((corner ? .5 : .08) + rnd(j, i, k, 2) ** 2 * (corner ? .6 : .75)) * whole, .05 + r * .1]; };
      for (let j = 0; j < n; j++) {
        if (!on(j)) continue; const r = rnd(k, i, j), h = .3, u = j * w, st = ivy[Math.floor(rnd(j >> 1, k, i) * 3)], [p0, p1] = [joint(j), joint(j + 1)], up = [p0, p1].map(([x, t, , o]) => f(x, t, o)), back = [p0, p1].map(([x, t]) => f(x, t - .03, -.34)), foot = [p0, p1].map(([x]) => f(x, y - .04, -.36));
        F.quad(f(p0[0], p0[2], .03), f(p1[0], p1[2], .03), up[1], up[0], st).quad(up[0], up[1], back[1], back[0], st).quad(foot[1], foot[0], back[0], back[1], st); if (corner || j % 2 === 0) s.shrub(...f(u + w / 2, 0, -.2).slice(0, 2), y - .12, .4 + r * .3, (corner ? .8 : .35) + h);
      }
    });
  });
  for (const k of [2, 6]) { const [z, p] = FLOORS[k], P = inset(p.map((q) => pt(...q)), .14); walls(P).forEach((f, i) => { if (p[i][1] < 9.9 || p[i][0] === END) return; s.rod(f(0, z + UP + .38), f(f.l, z + UP + .38), .022, frameC, 5); const n = Math.max(1, Math.round(f.l / 2.4)); for (let j = 0; j < n; j++) s.rod(f(j * f.l / n, z + UP), f(j * f.l / n, z + UP + .38), .018, frameC, 4); }); }
}

const box = (a0, b0, a1, b1) => [pt(a0, b0), pt(a1, b0), pt(a1, b1), pt(a0, b1)];
function roof(s, F) {
  F.prism(box(46.1, B, END - .45, 20.8), ROOF, 56.3, concrete, deck); F.prism(box(53, 10.4, END - .46, 17.6), 56.3, 57.7, concrete, deck); F.prism(box(52, 20.8, END - .5, 23.4), ROOF, 53.7, concrete, deck).prism(box(52, 7.2, END - .5, B), ROOF, 52.6, concrete, deck);
  const f = frame(pt(46.1, 20.8), pt(46.1, B)); F.rect(f, 2, ROOF, 3, ROOF + 2.1, .03, door); for (let i = 0; i < 5; i++) F.bar(f, 5 + i * .9, ROOF + 2.6, 5.7 + i * .9, ROOF + 4.4, 0, .05, slot);
}

// the lowest storey stands back behind round columns, on a podium with the car park in it
function below(s, F) {
  const base = FLOORS[0][1].map((q) => pt(...q)), G = inset(base, 3.2), Q = inset(base, 1.15), top = FIRST - .95, wall = [[3.6, 16], [1, 12], [1, 1], [55.4, 1], [55.4, 32.4], [24, 32], [5, 26.5]], P = wall.map((q) => pt(...q)), foot = 9;
  F.prism(P, foot, PODIUM, concrete, deck);
  walls(G).forEach((f, i) => { const n = Math.max(1, Math.round(f.l / 1.9)), w = f.l / n, low = PODIUM; for (let j = 0; j < n; j++) F.rect(f, j * w, low, j * w + w, top, 0, pick(street, .18, 50, i, j)); for (let j = 0; j <= n; j++) F.bar(f, j * w - .05, low, j * w + .05, top, 0, .1, frameC); F.bar(f, 0, top - .12, f.l, top, 0, .11, frameC); const g = s.height(f(f.l / 2, 0).slice(0, 2)), z = Math.max(low, g); F.bar(f, 0, z + 2.5, f.l, z + 2.6, 0, .11, frameC); if (i === 0) for (const u of [14, 15.2]) F.rect(f, u + .06, z, u + 1.14, z + 2.45, .12, door).bar(f, u + .5, z + .9, u + .7, z + 1.2, .12, .2, frameC); });
  walls(Q).forEach((f) => { const n = Math.max(1, Math.round(f.l / M)); for (let j = 0; j < n; j++) { const [x, y] = f(j * f.l / n, 0); s.rod([x, y, Math.min(PODIUM, s.height([x, y])) - .3], [x, y, top], .45, concrete, 14, true); } });
  // edges of the podium towards the harbour: a parapet with ivy, dark openings below it
  [[4, 5], [5, 6], [6, 0], [0, 1]].forEach(([i, j], n) => {
    const f = frame(P[i], P[j]), [a, b] = [0, f.l]; F.block(f, a, PODIUM - .5, b, PODIUM + .85, -.3, .12, concrete, { back: true }); const m = Math.max(1, Math.round(f.l / 6)), w = f.l / m;
    if (n < 2) for (let k = 0; k < m; k++) F.rect(f, k * w + .4, PODIUM - 1.4, k * w + w - .4, PODIUM - .55, .03, shade); for (let k = 0; k < f.l / 1.1; k++) if (rnd(k, n, 3) > .3) { const q = f((k + .5) * 1.1, 0, .05); s.shrub(q[0], q[1], PODIUM + .7, .5, .5); }
  });
  const f = frame(P[4], P[5]), g = s.height(f(6, 0, .5).slice(0, 2)); F.rect(f, 4, g, 9.5, PODIUM - .55, .05, shade); const lights = []; for (const [i, w] of walls(inset(base, 2.2)).entries()) if (w.l > 6) for (let u = 3; u < w.l - 2; u += 5.2) { const [x, y] = w(u, 0); F.flat([[-.16, -.16], [.16, -.16], [.16, .16], [-.16, .16]].map(([a, b]) => [x + a, y + b, top - .04]), lamp, false); if (i % 2 === 0) lights.push([x, y, top - .1]); }
  s.sparks(lights, { c: '#ffe2b0', size: .45 }); for (const [a, b] of [[14, 1.5], [36, 1.5], [36, 32.6]]) { const [x, y] = pt(a, b); s.lamp(x, y, s.height([x, y]), 4, { reach: 10, power: .7, glow: false }); }
}
