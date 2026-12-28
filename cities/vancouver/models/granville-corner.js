// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// 710 Granville and 650 West Georgia, 1977. Source: Overture outlines, City storefront inventory (2025–26) and CanElevation,
// tile bc_092g025_3_4_2, GPS dates 28 August 2018. Two overlapping records describe one tower and the shops under it.
// The scan gives the sloping cap and setbacks between the square ends, canopy arc, roof levels and window pitch.
// The 2018 scan shows a projection about 7.5 m wide and 0.5 m deep. Omitted as unidentified and absent in the 2015 view.
// Photos in docs/HOSPITALS-AND-MALLS.md. Estimated: shop widths, doors, displays, trim depths, colours, lights, rear, blades
// and fittings on the roof. Invented names and devices.
// 3D made with: GPT Astra 6.3
import { FINISH } from '../../../src/world/site.js';
import { Front, frame, pick, rnd, walls } from '../../../src/world/front.js';
import { letters, textWidth, written } from '../../../src/world/oldfront.js';
import { onWall, pane, write } from '../../../src/world/oldshops.js';
import { later, visited } from '../../../src/world/later.js';
import { wash, sheetOn } from '../../../src/world/wash.js';
import { tubeMesh } from '../../../src/world/neon.js';
import { turned } from './parts/massing.js';

export const at = { x: 217, y: -299, radius: 53 };
// u runs down Granville towards Davie, v along Georgia towards Seymour. Heights above sea level.
const { pt, rect } = turned(447.8, 7, -134.68223), plan = (...points) => points.map(([u, v]) => pt(u, v));
const foot = plan([352.84, 29.48], [370.48, 11.89], [379.1, 11.905], [399.91, 11.94], [399.9, 54.24],
  [407.33, 54.24], [407.33, 89.82], [364.92, 89.9], [362.07, 89.14], [358.11, 86.49], [356.59, 84.53],
  [354.92, 80.3], [352.91, 74.36], [352.91, 64.22], [352.8, 34.16]);
const middle = plan([352.8, 34.16], [358.8, 34.16], [374.3, 48.76], [392.4, 34.1], [399.9, 34.1],
  [399.9, 54.24], [407.33, 54.24], [407.33, 77.15], [395.1, 77.15], [382.3, 89.86], [364.92, 89.9],
    [362.07, 89.14], [358.11, 86.49], [356.59, 84.53], [354.92, 80.3], [352.91, 74.36], [352.91, 64.22]);
// The faces of the two ends stay at v = 26.8 and u = 369.1. The diagonal between them moves back
// with height. Along its normal, u + v increases by sqrt(2) for each metre of setback.
const corner = (sum) => plan([352.84, 26.8], [sum - 26.8, 26.8], [369.1, sum - 369.1], [369.1, 11.44]);
const lower = corner(383.03), high = [...corner(385.22), ...plan([379.1, 11.44], [379.1, 16.25],
  [390.65, 27], [399.89, 27], [399.89, 34.1], [392.4, 34.1], [374.3, 48.76], [358.8, 34.16], [352.8, 34.16])];
const rim = [...corner(386.65), ...high.slice(4)];
const tower = plan([369.15, 47.99], [379.32, 47.99], [395.58, 64.22], [395.58, 74.36],
  [379.32, 90.47], [369.15, 90.47], [352.91, 74.36], [352.91, 64.22]);
const street = walls(foot), upper = walls(high), granville = upper[3], LOW = 38.34, EAST = 43.27, LEDGE = 43.52, ROOF = 168.24;
// Split the roof along the step from the Georgia side down to the curved Seymour corner.
const georgia = [...middle.slice(0, 9), ...middle.slice(15)], seymour = middle.slice(8, 16);
// The step crosses two recessed faces of the tower. Only the ends are outside.
// Find each join in both frames, so the step and the wall stop at the same point.
const step = frame(middle[8], middle[15]), setbacks = [.35, .52, .39, .55];
function join(j) {
  const f = walls(tower)[j], [x, y] = f(0, 0, -setbacks[j >> 1]), [a, b] = step(0, 0);
  const along = ((x - a) * Math.sin(f.a) - (y - b) * Math.cos(f.a)) / Math.sin(f.a - step.a);
  const [u, v] = step(along, 0);
  return { along, wall: Math.hypot(u - x, v - y) };
}
const eastJoin = join(3), westJoin = join(5);
const pale = { c: '#d3d0c9', r: .64 }, fleck = { c: '#cfcbc4', r: .84, finish: FINISH.sandstone }, smooth = { c: '#e3e0d9', r: .47 };
const seam = { c: '#484542', r: .84 }, coping = { c: '#989794', r: .61, m: .24 }, tar = { c: '#676860', r: .95 };
const bronze = { c: '#887468', r: .42, m: .12 }, web = { c: '#292730', r: .42, m: .49 }, grille = { c: '#373639', r: .58, m: .33 };
const iron = { c: '#30383a', r: .42, m: .37 }, alloy = { c: '#b6bec0', r: .31, m: .55 }, green = { c: '#405b5e', r: .45, m: .38 };
const cap = { c: '#ebeae5', r: .45, m: .14 };
const ink = { c: '#003c8e', r: .38 }, white = { c: '#e9ebeb', glow: .68 }, bulb = { c: '#fff1d9', glow: .63 }, ice = { c: '#4787ff', glow: .42 };
const red = { c: '#ba1832', r: .44, glow: .43 }, shade = { c: '#581c2b', r: .52 }, slab = { c: '#343639', r: .43 };
const cover = { c: '#83a3aa', thin: true }, panes = [{ c: '#77674f', r: .243, m: .19, glow: .48 },
  ...['#65554e', '#736059', '#685953', '#7a6a61', '#695d59'].map((c) => ({ c, r: .243, m: .09 }))];
const glass = { c: '#455050', r: .14, m: .39 }, blinds = { c: '#857a72', r: .26, m: .19 };
const lobby = [{ ...glass, glow: .48 }, glass];
const centre = (F, f, word, u, z, h, d, st) => letters(F, f, word, u - textWidth(word, h) / 2, z, h, d, st);

// Four short pale ends stand proud of the long bronze faces. Ten panes across the short end in the 2026 view.
// Six groups of five on the long faces are an estimate from the view across the station.
function offices(F, f, j) {
  const L = f.l, end = j % 2 === 0, a = end ? 1.02 : .07, b = L - a, n = end ? 10 : 30;
  const wall = end ? pale : bronze, deep = end ? .3 : .09, recess = end ? 0 : setbacks[j >> 1];
  const bottom = EAST, z0 = 51.8, pitch = 3.58, above = 159.14;
  if (!end) {
    // Only the returns stand on the outer line of the octagon.
    F.quad(f(0, bottom), f(0, bottom, -recess), f(0, 169.52, -recess), f(0, 169.52), pale);
    F.quad(f(L, bottom, -recess), f(L, bottom), f(L, 169.52), f(L, 169.52, -recess), pale);
    f = frame(f(0, 0, -recess), f(L, 0, -recess));
  }
  if (j === 3 || j === 5) {
    F.rect(f, 0, LEDGE, L, 47.94, 0, wall);
    F.rect(f, j === 3 ? eastJoin.wall : 0, EAST, j === 5 ? westJoin.wall : L, LEDGE, 0, wall);
  } else F.rect(f, 0, bottom, L, 47.94, 0, wall);
  F.hole(f, 0, 47.94, L, z0 - 1, [a, 48.12, b, 50.42], .25, { wall, pane: panes[1] });
  F.bars(f, [a, 48.12, b, 50.42], n / 2, 1, -.25, .095, web);
  const light = (i, k) => {
    const group = Math.floor(k / 5), q = rnd(j, i, group, 7);
    if (q < .11 && rnd(j, i, k, 5) < .78) return blinds;
    return pick(panes, q > .76 ? .68 : .035, i, j, k);
  };
  for (let i = 0; i < 30; i++) {
    const z = z0 + i * pitch, top = z + 2.23;
    F.hole(f, 0, z - 1, L, i === 29 ? above : z + pitch - 1, [a, z, b, top], deep, { wall, side: end ? coping : web });
    const w = (b - a) / n;
    for (let k = 0; k < n; k++) {
      const u = a + k * w;
      F.rect(f, u, z, u + w, top, -deep, light(i, k));
      if (k) {
        const m = k % 5 ? .029 : .054;
        F.rect(f, u - m, z, u + m, top, .064 - deep, web);
      }
    }
    F.bar(f, a, top - .09, b, top, -deep, .02 - deep, web);
    F.bar(f, a, z, b, z + .054, -deep, .032 - deep, web);
    if (!end) for (let k = 5; k < n; k += 5) F.rect(f, a + k * w - .027, z - 1, a + k * w + .027, z, .018, seam);
  }
  if (end) {
    F.rect(f, 0, above, L, 169.52, 0, pale).block(f, 0, 169.52, L, 170.86, -.65, 0, pale, { back: true, under: false });
    // The red sign above the last band. Two folded ribbons of our own.
    const x = L / 2;
    for (const z of [161.27, 164.01]) {
      const points = [[-2.93, 0], [0, 1.38], [2.93, 0], [2.93, 1.37], [0, 2.75], [-2.93, 1.37]].map(([u, v]) => [x + u, z + v]);
      F.shape(f, points, .01, .31, shade);
      for (const e of [-1, 1]) {
        const l = Math.min(x, x + e * 2.93), r = Math.max(x, x + e * 2.93), y = (u) => z + (u === x ? 1.38 : 0);
        F.quad(f(l, y(l), .33), f(r, y(r), .33), f(r, y(r) + 1.37, .33), f(l, y(l) + 1.37, .33), red);
      }
    }
  } else {
    F.hole(f, 0, above, L, 169.52, [.05, above + .1, L - .05, 169.31], .5, { wall: web, pane: grille });
    for (let k = 1; k < 40; k++) F.bar(f, L * k / 40 - .043, above + .1, L * k / 40 + .043, 169.31, -.5, -.29, web);
  }
}

function top(F, s) {
  for (const [j, f] of walls(tower).entries()) offices(F, f, j);
  // Only the short end towards Seymour hangs past the edge of the terrace.
  const overhang = plan([368.53, 89.88], [379.95, 89.85], [379.32, 90.47], [369.15, 90.47]);
  F.flat(overhang.map((p) => [...p, EAST]), grille, false).flat(tower.map((p) => [...p, ROOF]), tar);
  F.parapet(tower, ROOF, 169.52, coping, grille, { t: 1.18 });
  const east = plan([379.8, 73.5], [383, 70.2], [388, 69.6], [387.9, 73.6], [384.8, 76.8], [380.8, 76.4]);
  F.prism(east, ROOF, 171.34, coping, tar).prism(rect(372.4, 78.9, 377.3, 83.9), ROOF, 170.78, pale, coping);
  F.prism(plan([368, 65.55], [370.75, 62.7], [372.16, 62.7], [379.25, 69.61], [379.82, 73.27], [375.46, 73.61], [372, 70.12], [369.4, 70.12]), ROOF, 172.48, grille, coping);
  // Narrow groups of returns above the roof housings. The type of equipment is unknown.
  for (const [u, v, z, h] of [[366.9, 67.5, ROOF, 181.1], [369.45, 70.4, ROOF, 185.46], [371.5, 68.4, 172.48, 185.46],
    [373.3, 66.5, 172.48, 185.4], [375.2, 83.6, 170.78, 179.6], [387.4, 70, 171.34, 175.1]]) {
    s.rod([...pt(u, v), z], [...pt(u, v), h], .115, alloy, 6);
  }
}

// One continuous room behind the lights of each display. The survey locates the shops on the parcel, not the doors.
// Step the thresholds with the pavement. Keep a clear transom over the recessed pairs of doors.
function display(F, f, from, to, z, type, seed, doors = false, setback = doors ? .54 : .18) {
  const a = from + .18, b = to - .18, w = b - a, m = (a + b) / 2, d = -setback;
  const h = z + (doors ? .02 : .27), lintel = z + 2.65, t = 37.13, n = doors ? 4 : Math.round(w / 1.52);
  const pharmacy = type === 'pharmacy', trim = pharmacy ? alloy : iron;
  F.hole(f, from, 30, to, LOW, [a, h, b, t], -d, { wall: slab, side: trim });
  pane(F, f, a, h, b, t, d, { x: a, z, W: w, H: (t - z) / .86, type, seed });
  for (let i = 0; i <= n; i++) {
    const x = a + w * i / n, r = doors && i === 2 ? .051 : .033;
    F.bar(f, x - r, h, x + r, t, d, d + .082, trim);
  }
  F.bar(f, a, lintel - .07, b, lintel + .06, d, d + .096, iron).bar(f, a, t - .085, b, t, d, d + .105, trim);
  F.bar(f, a, h, b, h + (doors ? .18 : .08), d, d + .097, trim);
  if (!doors) {
    F.block(f, a - .045, h - .102, b + .045, h, 0, .07, coping);
    if (pharmacy) F.fine(() => {
      // A few paper specials in the glass, with the stocked shelves still visible above and beside them.
      const x = a + w / n * (seed % 2 ? 1.5 : n - 1.5), y = z + 1.07;
      F.rect(f, x - .44, y, x + .44, y + 1.15, d + .025, { ...smooth, glow: .12 });
      F.rect(f, x - .44, y + .86, x + .44, y + 1.15, d + .04, ink);
      write(F, onWall(f, x - .34, y + .9, x + .34, y + 1.12, d + .058), 'SPECIAL', '#fff9ed');
      centre(F, f, seed % 2 ? '2 FOR 5' : 'SAVE', x, y + .45, .15, d + .047, shade);
      for (const v of [.19, .24, .29]) F.rect(f, x - .25, y + v, x + .25, y + v + .017, d + .044, coping);
    });
  } else {
    F.bar(f, a, z + .94, b, z + 1.03, d, d + .093, trim);
    F.fine(() => {
      for (const side of [-1, 1]) {
        const x = m + side * .18;
        for (const y of [.88, 1.52]) F.block(f, x - .025, z + y, x + .025, z + y + .05, d, d + .19, iron);
        F.block(f, x - .027, z + .85, x + .027, z + 1.61, d + .165, d + .219, alloy, { back: true });
      }
      if (pharmacy) centre(F, f, '710', m - w / 8, lintel - .47, .23, d + .04, white);
    });
  }
}

// Approximate split of the lower frontage. The door to the upper floor is beside the café.
const leftDoor = street[0].l / 2 - 2.47, rightDoor = street[0].l - leftDoor;
const displays = [
  [street[0], 0, leftDoor, 33.16, 'pharmacy', 69], [street[0], rightDoor, street[0].l, 33.23, 'pharmacy', 71],
  [street[1], 0, street[1].l, 33.2, 'pharmacy', 72], [street[2], 0, 13.8, 33.13, 'cafe', 73],
  [street[14], 0, street[14].l, 33.07, 'pharmacy', 75]
];

function base(F) {
  for (const row of displays) display(F, ...row);
  display(F, street[0], leftDoor, rightDoor, 33.28, 'pharmacy', 70, true);
  display(F, street[2], 13.8, street[2].l, 32.94, 'lobby', 74, true);
  const back = street[4];
  F.hole(back, 0, 30, back.l, LOW, [1.63, 32.81, 7.23, 36.16], .23, { wall: fleck, pane: grille });
  F.fine(() => { for (let z = 33; z < 36.15; z += .21) F.rect(back, 1.63, z, 7.23, z + .025, -.206, coping); });
  for (const j of [3, 5]) F.rect(street[j], 0, 30, street[j].l, LOW, 0, fleck);
  for (const j of [6, 7, 8, 9, 10, 11, 12, 13]) {
    const f = street[j], L = f.l;
    if (j === 12) {
      display(F, f, 0, L, 33.03, 'lobby', 76, true, 1.38);
      F.block(f, 0, 37.25, L, LOW, 0, .17, iron);
    } else {
      const z = j === 6 ? 33.05 : 33.4;
      F.rect(f, 0, 30, L, z, 0, slab);
      F.glazing(f, 0, L, z, LOW, { bay: 1.54, list: lobby, line: alloy, lit: .12, id: j, d: 0, out: .09 });
      F.bar(f, 0, 35.82, L, 35.94, 0, .1, alloy);
    }
  }
  F.flat(foot.map((p) => [...p, LOW]), tar);
  // End the parapet where the next storey rises from the edge of the roof.
  // The two measured outlines diverge by millimetres along those shared runs.
  for (const [i, start, end] of [[2, 0, street[2].l], [3, 0, 34.1 - 11.94],
    [5, 77.15 - 54.24, street[5].l], [6, 0, 407.33 - 382.3]]) {
    const f = street[i];
    F.block(f, start, LOW, end, 39.35, -.28, 0, fleck, { back: true, under: false });
    F.bar(f, start, 39.29, end, 39.39, -.32, .05, coping);
  }
}

function terraces(F) {
  for (const [i, f] of walls(middle).entries()) {
    if (i < 4) continue;
    if (i < 9) F.rect(f, 0, LOW, f.l, i === 8 ? EAST : LEDGE, 0, fleck);
    else {
      F.rect(f, 0, LOW, f.l, 38.92, 0, smooth);
      const curved = i >= 10 && i <= 14, lintel = curved ? EAST - 1.5 : 42.76;
      F.glazing(f, 0, f.l, 38.92, lintel, { bay: 1.55, list: lobby, line: smooth, id: i, d: 0, out: .1, lit: .11 });
      F.rect(f, 0, lintel, f.l, i <= 15 ? EAST : LEDGE, 0, curved ? smooth : pale);
    }
  }
  F.rect(step, 0, EAST, eastJoin.along, LEDGE, 0, coping);
  F.rect(step, westJoin.along, EAST, step.l, LEDGE, 0, coping);
  F.flat(georgia.map((p) => [...p, LEDGE]), tar).flat(seymour.map((p) => [...p, EAST]), tar);
  podium(F, true);
}

// Use the same stepped silhouette at both distances. The end panels grow wider as the cap rises.
function podium(F, detail) {
  const bottom = LOW - .035;
  const strip = (a, z, b, h, i, st) => F.quad([...a[i], z], [...a[i + 1], z], [...b[i + 1], h], [...b[i], h], st);
  for (const i of [0, 1, 2]) {
    const wall = i === 1 ? smooth : fleck;
    strip(lower, bottom, lower, 43.78, i, wall);
    strip(lower, 43.78, high, 45.23, i, i === 1 ? cap : wall);
    strip(high, 45.23, high, 46.76, i, wall);
    strip(rim, 46.76, rim, 47.87, i, fleck);
  }
  for (let i = 3; i < upper.length; i++) {
    const f = upper[i];
    F.rect(f, 0, i >= 8 && i <= 11 ? LEDGE : bottom, f.l, 47.87, 0, fleck);
  }
  F.flat([...lower, ...high.slice(4)].map((p) => [...p, bottom]), pale, false);
  if (!detail) {
    F.flat([high[1], high[2], rim[2], rim[1]].map((p) => [...p, 46.76]), tar);
    F.flat(rim.map((p) => [...p, 47.87]), tar);
    return;
  }
  F.flat(high.map((p) => [...p, 46.76]), tar).parapet(rim, 46.76, 47.87, alloy, coping);

  for (const z of [40.54, 42.86, 45.25]) {
    const line = z < 43.78 ? lower : high;
    for (const f of [frame(line[0], line[1]), frame(line[2], line[3]), granville, upper[4], upper[12]]) {
      F.rect(f, 0, z, f.l, z + .058, .018, seam);
    }
  }
  for (let k = 1; k < 5; k++) {
    const x = granville.l * k / 5;
    F.rect(granville, x - .012, LOW, x + .012, 47.87, .017, seam);
  }
  const base = frame(lower[1], lower[2]);
  F.bar(base, 0, 43.66, base.l, 43.78, 0, .08, cap);
  F.bar(upper[1], 0, 46.62, upper[1].l, 46.76, 0, .09, seam);
  const x = base.l / 2;
  F.block(base, x - 6.23, 38.75, x + 6.23, 40.22, 0, .29, ink);
  centre(F, base, 'PARIS PHARMACY & EVERYTHING', x, 39.15, .65, .321, white);
}

// The edge of the high canopy follows a quarter circle. Its ribs run back to the straight wall, then turn
// to follow the lower, straight run. The curved webs and little lights are visible from below in July 2018.
function arm(F, inside, outside, z, light) {
  const f = frame(inside, outside), L = f.l;
  F.block(f, 0, z - .124, L - .06, z, -.052, .052, green, { back: true });
  const profile = [[0, z - .125], [0, z - .76]];
  for (let i = 0; i <= 7; i++) {
    const a = Math.PI * i / 14;
    profile.push([L * (.04 + .88 * (1 - Math.cos(a))), z - .755 + .61 * Math.sin(a)]);
  }
  F.shape(f, profile, -.038, .038, iron);
  const back = profile.map(([u, h]) => f(u, h, -.038));
  for (let i = 2; i < back.length; i++) F.tri(back[0], back[i], back[i - 1], iron);
  if (light) {
    F.block(f, L - .84, z - .27, L - .35, z - .125, -.145, .145, iron, { back: true });
    F.block(f, L - .79, z - .302, L - .4, z - .27, -.106, .106, bulb, { back: true });
  }
}

function canopy(F) {
  F.glass(cover);
  const run = (pairs, z, step) => {
    for (let i = 0; i < pairs.length; i++) {
      const [a, b] = pairs[i];
      if (i % step === 0 || i === pairs.length - 1) arm(F, a, b, z, !(i % (step * 2)));
      if (!i) continue;
      const [c, d] = pairs[i - 1], edge = frame(d, b);
      F.quad([...c, z], [...d, z], [...b, z], [...a, z], cover);
      const lip = z - (step === 1 ? .19 : .81);
      F.block(edge, 0, lip, edge.l, z + .043, -.105, .01, smooth, { back: true });
      F.bar(edge, 0, lip, edge.l, lip + .033, .01, .034, alloy);
      if (i % step) { const rib = frame(a, b); F.block(rib, 0, z - .051, rib.l - .06, z + .021, -.026, .026, green, { back: true }); }
    }
  };
  const arc = [], f = street[0];
  // Meet the two ends squarely. Over the arc, run the bars normal to the shop glass.
  const put = (u, v, x = (u - v - 323.36) / Math.SQRT2) => arc.push([f(x, 0).slice(0, 2), pt(u, v)]);
  const first = (352.13 - 20.2 - 323.36) / Math.SQRT2, last = (361.62 - 10.71 - 323.36) / Math.SQRT2;
  for (let i = 0; i < 5; i++) put(350.62 + .302 * i, 29.48 - 1.856 * i, first * i / 5);
  for (let i = 0; i <= 16; i++) put(352.13 + 9.49 * Math.sin(i * Math.PI / 32), 10.71 + 9.49 * Math.cos(i * Math.PI / 32));
  for (let i = 1; i <= 5; i++) put(361.62 + 1.772 * i, 10.71 - .218 * i, last + (f.l - last) * i / 5);
  run(arc, 38.17, 2);
  run(Array.from({ length: 23 }, (_, i) => {
    const u = 370.48 + 29.38 * i / 22;
    return [pt(u, 11.89 + .05 * i / 22), pt(u, 9.62)];
  }), 37.55, 2);
  // A separate canopy at the Georgia entrance and round the bowed Seymour end.
  const sweep = [];
  for (let i = 6; i <= 12; i++) {
    const f = street[i], start = i === 6 ? f.l - 14 : 0, n = Math.ceil((f.l - start) / 2.4);
    for (let k = 0; k < n; k++) {
      const u = start + k * (f.l - start) / n;
      sweep.push([f(u, 0).slice(0, 2), f(u, 0, 2.15).slice(0, 2)]);
    }
  }
  sweep.push([foot[13], pt(350.76, 64.22)]);
  run(sweep, 37.19, 1);
  const entry = street[12], cafe = frame(pt(380, 9.62), pt(391.9, 9.62));
  F.block(entry, 0, 36.71, entry.l, 37.52, 2.18, 2.26, iron, { back: true });
  centre(F, entry, '650', entry.l / 2, 36.85, .53, 2.282, white);
  F.block(cafe, 0, 36.76, cafe.l, 37.58, .034, .107, { c: '#006242', r: .41 });
  centre(F, cafe, 'WRONG GNOME COFFEE', cafe.l / 2, 36.84, .66, .135, { c: '#deffea', glow: .81 });
}

const amber = { c: '#ffcc4f', glow: .9 }, blade = 2, music = granville.l - 1.4;
const oval = (r) => Array.from({ length: 32 }, (_, i) => {
  const a = (i % 16) * Math.PI / 15 + (i < 16 ? 0 : Math.PI);
  return [music + r * Math.cos(a), 43.47 + (i < 16 ? 2.41 : -2.41) + r * Math.sin(a)];
});
// The blue blade stands out from the Granville end. The yellow outline farther along is nearly flush.
function blades(F) {
  const f = granville, x = blade;
  for (const z of [40.1, 43.41, 46.85]) F.block(f, x - .083, z, x + .083, z + .125, 0, .58, iron);
  F.block(f, x - .205, 39.54, x + .205, 47.48, .58, 2.14, ink, { back: true });
  for (const e of [-1, 1]) {
    const g = frame(f(x + .205 * e, 0, e < 0 ? .58 : 2.14), f(x + .205 * e, 0, e < 0 ? 2.14 : .58));
    for (const [i, c] of [...'PARISPHARMACY'].entries()) centre(F, g, c, g.l / 2, 46.84 - i * .56 - (i >= 5 ? .19 : 0), .47, .024, white);
    F.bar(f, x + e * .13 - .029, 39.67, x + e * .13 + .029, 47.35, 2.14, 2.2, ice);
    const u = e < 0 ? g.l - .11 : .11;
    F.bar(g, u - .03, 39.63, u + .03, 47.39, 0, .047, ice);
  }
  F.shape(f, oval(.81), 0, .19, web);
  for (const [i, c] of ['U', 'N', 'C', 'L', 'E', 'T', 'I', "M'", 'S'].entries()) {
    centre(F, f, c, music, 45.69 - i * .58 - (i >= 5 ? .22 : 0), .5, .232, amber);
  }
}

function lighting(s) {
  const f = granville, start = music - textWidth('MUSIC', .56) / 2;
  const runs = written('MUSIC', .56).map((line) => ({
    p: line.map(([x, z]) => f(start + x + .22 * (z - .28), 39.35 + z, .1)), c: '#86c6ff', r: .026, glow: .13, power: .8
  }));
  runs.push({ p: oval(.74).map(([u, z]) => f(u, z, .234)), closed: true, c: '#ffcb1a', r: .038, glow: .31, power: 1.1, dyed: true });
  s.extra.push(tubeMesh(runs, { lift: .09, day: .95 }));

  const light = [40.4, 42.3, 44.2, 46.1].map((z) => ({ at: f(blade, z, 1.35), power: .107, c: '#4175ff' }));
  const lip = street[0], lamps = [4, 8, 12, 16, 20].map((u) => ({ at: lip(u, 37.82, 2.43), power: .11, c: '#fff5df' }));
  for (const z of [41, 42.65, 44.3, 45.95]) for (const u of [music - .73, music + .73]) {
    light.push({ at: f(u, z, .46), power: .08, c: '#ffd543' });
  }
  // A little light in the displays stays on after the rooms close.
  const windows = displays.map(([wall, from, to, z, type]) => {
    const n = Math.round((to - from) / 2.6), c = type === 'cafe' ? '#ffd29c' : '#fff4df';
    const spots = Array.from({ length: n }, (_, k) => ({ at: wall(from + (k + .5) * (to - from) / n, z + 2.1, .76), power: .025, c }));
    return [sheetOn(wall, from + .18, z + .27, to - .18, 37.13, -.16), 2 * n, 4, spots];
  });
  wash(s, [[sheetOn(f, 0, 38.41, f.l, 47.81, .034), 24, 20, light],
    [sheetOn(lip, 0, 37.16, lip.l, LOW, .048), 36, 3, lamps], ...windows]);
}

function far(s) {
  const F = new Front(s);
  F.prism(foot, 30, LOW, glass, tar).prism(middle, LOW, LEDGE, pale, tar);
  podium(F, false);
  for (const [i, f] of walls(tower).entries()) {
    const end = i % 2 === 0;
    F.rect(f, 0, LEDGE, f.l, end ? 170.86 : 169.52, 0, end ? pale : bronze);
    if (end) {
      for (let k = 0; k < 30; k++) F.rect(f, 1, 51.8 + k * 3.58, f.l - 1, 54.03 + k * 3.58, .12, web);
      for (const z of [161.27, 164.01]) for (const e of [-1, 1]) {
        const x = f.l / 2, y = x + 2.93 * e;
        F.quad(f(x, z + 1.38, .16), f(y, z, .16), f(y, z + 1.37, .16), f(x, z + 2.75, .16), red);
      }
    } else F.rect(f, 0, 159.14, f.l, 169.52, .13, grille);
  }
  F.flat(tower.map((p) => [...p, 169.52]), tar).done();
}

export function build(s) {
  s.solid(foot, LOW).solid(georgia, LEDGE).solid(seymour, EAST);
  // A solid wall goes down to the pavement. Give the projecting upper floors a lower limit instead.
  for (const [poly, from, to] of [[high, LOW, 46.76], [tower, EAST, ROOF]]) {
    poly.forEach((a, i) => s.rails.push(...a, ...poly[(i + 1) % poly.length], to, from));
    s.roofs.push(to, 1, poly.length, ...poly.flat(), 0);
  }
  for (const u of [4, 12.5, 21]) s.lamp(...street[0](u, 37.73, 2.96), 4.5, { reach: 7, power: .52, glow: false });
  for (const u of [373.2, 378.5, 383.8, 389.2, 394.5]) s.lamp(...pt(u, 10.2), 37.22, 4.1, { reach: 6, power: .37, glow: false });
  visited(s, foot[1], 172, [lighting]);
  const draw = (site, part) => {
    const F = new Front(site, part);
    if (part === 'main') { top(F, site); terraces(F); canopy(F); blades(F); }
    base(F);
    F.done();
  };
  later(s, [{ at: [at.x, at.y, 95], r: 94, far, near: (d) => draw(d, 'main'), fine: (d) => draw(d, 'fine') }], { from: 515 });
}
